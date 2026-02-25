import axios, { AxiosError } from 'axios';
import { decrypt } from '../utils/encryption';
import { getSettings } from '../utils/db';

// ─── Types ─────────────────────────────────────────────────────────────────

export interface JiraTicket {
    ticketId: string;
    summary: string;
    description: string;
    issueType: string;
    priority: string;
    status: string;
    assignee: string | null;
    reporter: string | null;
    labels: string[];
    components: string[];
    acceptanceCriteria: string;
    attachments: Array<{ filename: string; url: string; mimeType: string }>;
    fetchedAt: string;
}

// ─── ADF (Atlassian Document Format) → Plain Text ──────────────────────────

function adfToPlainText(node: Record<string, unknown>): string {
    if (!node) return '';

    // Text leaf node
    if (node.type === 'text') {
        return (node.text as string) ?? '';
    }
    // Paragraph / other nodes with content array
    if (Array.isArray(node.content)) {
        const children = (node.content as Record<string, unknown>[])
            .map(adfToPlainText)
            .join('');
        // Add line break after block-level nodes
        const blockNodes = ['paragraph', 'heading', 'bulletList', 'orderedList', 'listItem', 'blockquote'];
        return blockNodes.includes(node.type as string) ? children + '\n' : children;
    }
    return '';
}

function extractAcceptanceCriteria(text: string): string {
    // Try to find AC section by common headings
    const acPattern =
        /(?:acceptance criteria|ac|definition of done)[:\s\n]+([\s\S]+?)(?=\n\n[A-Z]|\n#|\n\d\.|$)/i;
    const match = text.match(acPattern);
    return match ? match[1].trim() : '';
}

// ─── JIRA Credential Helpers ───────────────────────────────────────────────

function getJiraCredentials() {
    const settings = getSettings();
    if (!settings?.jira_base_url || !settings?.jira_email || !settings?.jira_api_token_encrypted) {
        throw { code: 'JIRA_NOT_CONFIGURED', message: 'JIRA is not configured. Go to Settings.' };
    }
    const token = decrypt(settings.jira_api_token_encrypted as string);
    const auth = Buffer.from(`${settings.jira_email}:${token}`).toString('base64');
    return {
        baseUrl: (settings.jira_base_url as string).replace(/\/$/, ''),
        auth,
    };
}

// ─── Fetch Single Ticket ───────────────────────────────────────────────────

export async function fetchJiraTicket(ticketId: string): Promise<JiraTicket> {
    const { baseUrl, auth } = getJiraCredentials();

    const fields = [
        'summary', 'description', 'issuetype', 'priority', 'status',
        'assignee', 'reporter', 'labels', 'components', 'attachment',
        'comment', 'customfield_10014', // Acceptance Criteria custom field
    ].join(',');

    try {
        const response = await axios.get(
            `${baseUrl}/rest/api/3/issue/${ticketId}?fields=${fields}`,
            {
                headers: {
                    Authorization: `Basic ${auth}`,
                    Accept: 'application/json',
                },
                timeout: 30000, // BR-04: 30s timeout
            }
        );

        const { key, fields: f } = response.data;

        // Convert ADF description to plain text
        let descriptionText = '';
        if (f.description && typeof f.description === 'object') {
            descriptionText = adfToPlainText(f.description as Record<string, unknown>).trim();
        } else if (typeof f.description === 'string') {
            descriptionText = f.description;
        }

        // Extract acceptance criteria
        const acFromCustomField = f.customfield_10014 ?? '';
        const acFromDescription = extractAcceptanceCriteria(descriptionText);
        const acceptanceCriteria = acFromCustomField || acFromDescription || '';

        return {
            ticketId: key,
            summary: f.summary ?? '',
            description: descriptionText,
            issueType: f.issuetype?.name ?? 'Unknown',
            priority: f.priority?.name ?? 'Medium',
            status: f.status?.name ?? 'Unknown',
            assignee: f.assignee?.displayName ?? null,
            reporter: f.reporter?.displayName ?? null,
            labels: f.labels ?? [],
            components: (f.components ?? []).map((c: { name: string }) => c.name),
            acceptanceCriteria,
            attachments: (f.attachment ?? []).map((a: { filename: string; content: string; mimeType: string }) => ({
                filename: a.filename,
                url: a.content,
                mimeType: a.mimeType,
            })),
            fetchedAt: new Date().toISOString(),
        };

    } catch (err) {
        if (err && typeof err === 'object' && 'code' in err) throw err; // Re-throw our custom errors

        const axiosErr = err as AxiosError;
        const status = axiosErr.response?.status;

        if (status === 401) throw { code: 'JIRA_AUTH_FAILED', message: 'Invalid JIRA credentials. Please check Settings.' };
        if (status === 404) throw { code: 'JIRA_TICKET_NOT_FOUND', message: `Ticket "${ticketId}" not found.` };
        if (status === 429) throw { code: 'JIRA_RATE_LIMITED', message: 'JIRA rate limit reached. Please wait and try again.' };
        if (axiosErr.code === 'ECONNABORTED') throw { code: 'JIRA_TIMEOUT', message: 'JIRA request timed out. Check your connection.' };

        throw { code: 'JIRA_ERROR', message: axiosErr.message ?? 'Unknown JIRA error.' };
    }
}

// ─── Test Connection ───────────────────────────────────────────────────────

export async function testJiraConnection(): Promise<{ success: boolean; user?: string; error?: string }> {
    try {
        const { baseUrl, auth } = getJiraCredentials();
        const response = await axios.get(`${baseUrl}/rest/api/3/myself`, {
            headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
            timeout: 10000,
        });
        return { success: true, user: response.data.displayName ?? response.data.emailAddress };
    } catch (err) {
        const axiosErr = err as AxiosError;
        const status = axiosErr.response?.status;
        if (status === 401) return { success: false, error: 'Invalid credentials (401)' };
        if (err && typeof err === 'object' && 'message' in err) {
            return { success: false, error: (err as { message: string }).message };
        }
        return { success: false, error: 'Connection failed' };
    }
}
