import { Router, Request, Response } from 'express';
import { getSettings, updateSettings } from '../utils/db';
import { encrypt, maskSecret } from '../utils/encryption';
import { validateUrl, validateNonEmpty } from '../utils/validators';
import { testJiraConnection } from '../services/jira-client';

const router = Router();

/** GET /api/settings — Return current settings (masked secrets) */
router.get('/', (_req: Request, res: Response) => {
    const s = getSettings();
    res.json({
        jira: {
            baseUrl: s?.jira_base_url ?? '',
            email: s?.jira_email ?? '',
            apiToken: s?.jira_api_token_encrypted ? maskSecret('configured') : '',
            hasToken: !!s?.jira_api_token_encrypted,
        },
        llm: {
            activeProvider: s?.llm_active_provider ?? 'groq',
            groq: {
                hasKey: !!s?.groq_api_key_encrypted,
                model: s?.groq_model ?? 'llama-3.3-70b-versatile',
                temperature: s?.groq_temperature ?? 0.7,
            },
            ollama: {
                baseUrl: s?.ollama_base_url ?? 'http://localhost:11434',
                model: s?.ollama_model ?? 'llama3.2',
            },
        },
    });
});

/** POST /api/settings/jira — Save JIRA credentials */
router.post('/jira', (req: Request, res: Response) => {
    const { baseUrl, email, apiToken } = req.body;

    if (!validateUrl(baseUrl)) {
        return void res.status(400).json({ error: 'Invalid JIRA base URL.' });
    }
    if (!validateNonEmpty(email)) {
        return void res.status(400).json({ error: 'Email is required.' });
    }
    if (!validateNonEmpty(apiToken)) {
        return void res.status(400).json({ error: 'API token is required.' });
    }

    updateSettings({
        jira_base_url: baseUrl.trim().replace(/\/$/, ''),
        jira_email: email.trim(),
        jira_api_token_encrypted: encrypt(apiToken.trim()),
    });

    res.json({ success: true, message: 'JIRA settings saved.' });
});

/** POST /api/settings/jira/test — Test JIRA connection */
router.post('/jira/test', async (_req: Request, res: Response) => {
    const result = await testJiraConnection();
    res.json(result);
});

/** POST /api/settings/llm — Save LLM configuration */
router.post('/llm', (req: Request, res: Response) => {
    const { activeProvider, groqApiKey, groqModel, groqTemperature, ollamaBaseUrl, ollamaModel } = req.body;

    if (activeProvider !== 'groq' && activeProvider !== 'ollama') {
        return void res.status(400).json({ error: 'activeProvider must be "groq" or "ollama".' });
    }

    const fields: Record<string, unknown> = { llm_active_provider: activeProvider };

    if (groqApiKey) fields.groq_api_key_encrypted = encrypt(groqApiKey.trim());
    if (groqModel) fields.groq_model = groqModel.trim();
    if (groqTemperature !== undefined) fields.groq_temperature = parseFloat(groqTemperature);
    if (ollamaBaseUrl) {
        if (!validateUrl(ollamaBaseUrl)) {
            return void res.status(400).json({ error: 'Invalid Ollama base URL.' });
        }
        fields.ollama_base_url = ollamaBaseUrl.trim().replace(/\/$/, '');
    }
    if (ollamaModel) fields.ollama_model = ollamaModel.trim();

    updateSettings(fields);
    res.json({ success: true, message: 'LLM settings saved.' });
});

export default router;
