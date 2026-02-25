import { Router, Request, Response } from 'express';
import { getAllHistory, getHistoryById, deleteHistory } from '../utils/db';

const router = Router();

/** GET /api/history — List all history entries (summary only) */
router.get('/', (_req: Request, res: Response) => {
    const entries = getAllHistory();
    res.json({ history: entries });
});

/** GET /api/history/:id — Get full history entry with plan markdown */
router.get('/:id', (req: Request, res: Response) => {
    const entry = getHistoryById(req.params.id);
    if (!entry) {
        return void res.status(404).json({ error: 'History entry not found.' });
    }
    // Parse ticket_data JSON blob
    if (typeof entry.ticket_data === 'string') {
        try {
            entry.ticket_data = JSON.parse(entry.ticket_data);
        } catch {
            // leave as string if parse fails
        }
    }
    res.json({ entry });
});

/** DELETE /api/history/:id — Remove a history entry */
router.delete('/:id', (req: Request, res: Response) => {
    const entry = getHistoryById(req.params.id);
    if (!entry) {
        return void res.status(404).json({ error: 'History entry not found.' });
    }
    deleteHistory(req.params.id);
    res.json({ success: true });
});

export default router;
