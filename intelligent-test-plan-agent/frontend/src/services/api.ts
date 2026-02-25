import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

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

export interface Settings {
    jira: {
        baseUrl: string;
        email: string;
        apiToken: string;
        hasToken: boolean;
    };
    llm: {
        activeProvider: 'groq' | 'ollama';
        groq: {
            hasKey: boolean;
            model: string;
            temperature: number;
        };
        ollama: {
            baseUrl: string;
            model: string;
        };
    };
}

export interface Template {
    templateId: string;
    name: string;
    sections: string[];
    isDefault: boolean;
    uploadedAt: string;
}

export interface HistoryEntry {
    id: string;
    ticket_id: string;
    provider: string;
    model_used: string;
    template_id: string | null;
    created_at: string;
}
