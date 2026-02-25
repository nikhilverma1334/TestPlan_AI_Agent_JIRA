import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { fetchJiraTicket } from '../services/jira-client';
import { buildSystemPrompt, buildUserPrompt, getDefaultTemplateText } from '../services/prompt-builder';
import { streamGroqTestPlan, testGroqConnection, getGroqModels } from '../services/llm-providers/groq.provider';
import { streamOllamaTestPlan, testOllamaConnection, listOllamaModels } from '../services/llm-providers/ollama.provider';
import { getDefaultTemplate, getTemplateById, getSettings, insertHistory } from '../utils/db';
import { validateTicketId, sanitizeTicketId, validateProvider } from '../utils/validators';

const router = Router();

/** POST /api/testplan/generate — Main test plan generation endpoint (SSE streaming) */
router.post('/generate', async (req: Request, res: Response) => {
    const { ticketId, templateId, provider } = req.body;

    // — Validate inputs —
    if (!ticketId || !validateTicketId(sanitizeTicketId(ticketId))) {
        return void res.status(400).json({ error: 'Valid ticketId is required.' });
    }
    if (!validateProvider(provider)) {
        return void res.status(400).json({ error: 'provider must be "groq" or "ollama".' });
    }

    const cleanTicketId = sanitizeTicketId(ticketId);

    // — Set SSE headers BEFORE any async work —
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const sendProgress = (step: string) => {
        res.write(`data: ${JSON.stringify({ progress: step })}\n\n`);
    };

    try {
        // — Step 1: Fetch JIRA ticket —
        sendProgress('Fetching JIRA ticket...');
        const ticket = await fetchJiraTicket(cleanTicketId);

        // — Step 2: Load template —
        sendProgress('Preparing template...');
        let templateText = getDefaultTemplateText();
        let resolvedTemplateId: string | null = null;

        if (templateId) {
            const tmpl = getTemplateById(templateId);
            if (tmpl?.raw_text) {
                templateText = tmpl.raw_text as string;
                resolvedTemplateId = templateId;
            }
        } else {
            const defaultTmpl = getDefaultTemplate();
            if (defaultTmpl?.raw_text) {
                templateText = defaultTmpl.raw_text as string;
                resolvedTemplateId = defaultTmpl.id as string;
            }
        }

        // — Step 3: Build prompts —
        sendProgress('Analyzing context...');
        const systemPrompt = buildSystemPrompt();
        const userPrompt = buildUserPrompt(ticket, templateText);

        // — Step 4: Stream from LLM —
        sendProgress('Generating test plan...');
        const settings = getSettings();
        const modelUsed =
            provider === 'groq'
                ? ((settings?.groq_model as string) ?? 'llama-3.3-70b-versatile')
                : ((settings?.ollama_model as string) ?? 'llama3.2');

        let fullContent = '';
        if (provider === 'groq') {
            fullContent = await streamGroqTestPlan(systemPrompt, userPrompt, res);
        } else {
            fullContent = await streamOllamaTestPlan(systemPrompt, userPrompt, res);
        }

        // — Step 5: Save to history —
        const planId = uuidv4();
        insertHistory({
            id: planId,
            ticket_id: cleanTicketId,
            ticket_data: JSON.stringify(ticket),
            plan_markdown: fullContent,
            provider,
            model_used: modelUsed,
            template_id: resolvedTemplateId,
        });

        res.write(`data: ${JSON.stringify({ done: true, planId })}\n\n`);

    } catch (err: unknown) {
        const error = err as { code?: string; message?: string };
        console.error('[Generate] Error:', error);
        res.write(`data: ${JSON.stringify({ error: error.message ?? 'Generation failed.', code: error.code })}\n\n`);
    } finally {
        res.end();
    }
});

/** POST /api/testplan/connection/groq — Test Groq connection */
router.post('/connection/groq', async (_req: Request, res: Response) => {
    const result = await testGroqConnection();
    res.json(result);
});

/** POST /api/testplan/connection/ollama — Test Ollama connection */
router.post('/connection/ollama', async (_req: Request, res: Response) => {
    const result = await testOllamaConnection();
    res.json(result);
});

/** GET /api/testplan/models/groq — List Groq models */
router.get('/models/groq', (_req: Request, res: Response) => {
    res.json({ models: getGroqModels() });
});

/** GET /api/testplan/models/ollama — List locally available Ollama models */
router.get('/models/ollama', async (_req: Request, res: Response) => {
    const models = await listOllamaModels();
    res.json({ models });
});

export default router;
