import { Router, Request, Response } from 'express';
import { fetchJiraTicket } from '../services/jira-client';
import { validateTicketId, sanitizeTicketId } from '../utils/validators';
import { getRecentTicketIds } from '../utils/db';

const router = Router();

/** POST /api/jira/fetch — Fetch a single ticket by ID */
router.post('/fetch', async (req: Request, res: Response) => {
    const { ticketId } = req.body;

    if (!ticketId || typeof ticketId !== 'string') {
        return void res.status(400).json({ error: 'ticketId is required.' });
    }

    const cleanId = sanitizeTicketId(ticketId);

    if (!validateTicketId(cleanId)) {
        return void res.status(400).json({
            error: `Invalid JIRA ticket ID format: "${cleanId}". Expected format: PROJECT-123`,
        });
    }

    try {
        const ticket = await fetchJiraTicket(cleanId);
        res.json({ ticket });
    } catch (err: unknown) {
        const error = err as { code?: string; message?: string };
        const statusMap: Record<string, number> = {
            JIRA_NOT_CONFIGURED: 503,
            JIRA_AUTH_FAILED: 401,
            JIRA_TICKET_NOT_FOUND: 404,
            JIRA_RATE_LIMITED: 429,
            JIRA_TIMEOUT: 504,
        };
        const status = statusMap[error.code ?? ''] ?? 500;
        res.status(status).json({ error: error.message ?? 'Failed to fetch ticket.', code: error.code });
    }
});

/** GET /api/jira/recent — Get last 5 fetched ticket IDs */
router.get('/recent', (_req: Request, res: Response) => {
    const recentIds = getRecentTicketIds();
    res.json({ recentTickets: recentIds });
});

export default router;
