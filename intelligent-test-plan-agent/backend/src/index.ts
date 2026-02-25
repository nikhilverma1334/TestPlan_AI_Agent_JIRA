import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { initializeDatabase } from './utils/db';

// ─── Route Imports ─────────────────────────────────────────────────────────
import settingsRouter from './routes/settings.routes';
import jiraRouter from './routes/jira.routes';
import testplanRouter from './routes/testplan.routes';
import templatesRouter from './routes/templates.routes';
import historyRouter from './routes/history.routes';

// ─── Initialize DB ─────────────────────────────────────────────────────────
async function startServer() {
    await initializeDatabase();

    // ─── Express App ───────────────────────────────────────────────────────────
    const app = express();
    const PORT = parseInt(process.env.PORT ?? '3001', 10);

    // ─── CORS (BR-07: localhost only) ──────────────────────────────────────────
    app.use(
        cors({
            origin: [
                'http://localhost:5173',  // Vite dev server
                'http://localhost:3000',
                'http://127.0.0.1:5173',
                'http://127.0.0.1:3000',
            ],
            methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type'],
            credentials: false,
        })
    );

    // ─── Body Parsing ──────────────────────────────────────────────────────────
    app.use(express.json({ limit: '1mb' }));
    app.use(express.urlencoded({ extended: true }));

    // ─── Request Logger (dev only) ─────────────────────────────────────────────
    if (process.env.NODE_ENV !== 'production') {
        app.use((req, _res, next) => {
            console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
            next();
        });
    }

    // ─── Routes ────────────────────────────────────────────────────────────────
    app.use('/api/settings', settingsRouter);
    app.use('/api/jira', jiraRouter);
    app.use('/api/testplan', testplanRouter);
    app.use('/api/templates', templatesRouter);
    app.use('/api/history', historyRouter);

    // ─── Health Check ──────────────────────────────────────────────────────────
    app.get('/api/health', (_req, res) => {
        res.json({
            status: 'ok',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
        });
    });

    // ─── Serve frontend in production ──────────────────────────────────────────
    if (process.env.NODE_ENV === 'production') {
        const frontendDist = path.join(__dirname, '../../frontend/dist');
        app.use(express.static(frontendDist));
        app.get('*', (_req, res) => {
            res.sendFile(path.join(frontendDist, 'index.html'));
        });
    }

    // ─── Global Error Handler ──────────────────────────────────────────────────
    app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
        console.error('[Server Error]', err.message);
        res.status(500).json({ error: 'Internal server error.', message: err.message });
    });

    // ─── Start Server ──────────────────────────────────────────────────────────
    app.listen(PORT, () => {
        console.log(`\n🚀 Test Plan Generator API running at: http://localhost:${PORT}`);
        console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
        console.log(`🔧 Environment: ${process.env.NODE_ENV ?? 'development'}\n`);
    });
}

startServer().catch(err => {
    console.error('[Fatal Error] Failed to start server:', err);
});
