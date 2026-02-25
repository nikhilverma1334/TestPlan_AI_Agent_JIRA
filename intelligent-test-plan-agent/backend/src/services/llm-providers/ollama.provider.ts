import { Ollama } from 'ollama';
import type { Response } from 'express';
import { getSettings } from '../../utils/db';

// ─── Get Ollama client from current settings ───────────────────────────────

function getOllamaClient() {
    const settings = getSettings();
    const host = (settings?.ollama_base_url as string) ?? 'http://localhost:11434';
    return { client: new Ollama({ host }), host, model: (settings?.ollama_model as string) ?? 'llama3.2' };
}

// ─── Test Connection ───────────────────────────────────────────────────────

export async function testOllamaConnection(): Promise<{
    success: boolean;
    models?: string[];
    error?: string;
}> {
    try {
        const { client } = getOllamaClient();
        const response = await client.list();
        const models = response.models.map((m: { name: string }) => m.name);
        return { success: true, models };
    } catch (err: unknown) {
        const error = err as { message?: string; code?: string };
        if (error.code === 'ECONNREFUSED') {
            return {
                success: false,
                error: 'Ollama is not running. Start Ollama with: ollama serve',
            };
        }
        return { success: false, error: error.message ?? 'Ollama connection failed.' };
    }
}

// ─── List Available Models ─────────────────────────────────────────────────

export async function listOllamaModels(): Promise<string[]> {
    try {
        const { client } = getOllamaClient();
        const response = await client.list();
        return response.models.map((m: { name: string }) => m.name);
    } catch {
        return [];
    }
}

// ─── Stream Test Plan ──────────────────────────────────────────────────────

export async function streamOllamaTestPlan(
    systemPrompt: string,
    userPrompt: string,
    res: Response
): Promise<string> {
    const { client, model } = getOllamaClient();

    let fullContent = '';
    let timedOut = false;

    const controller = new AbortController();
    // BR-04: 120s timeout for Ollama
    const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 120000);

    try {
        const stream = await client.chat({
            model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt },
            ],
            stream: true,
        });

        for await (const part of stream) {
            if (controller.signal.aborted) break;
            const text = part.message?.content ?? '';
            if (text) {
                fullContent += text;
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
        }
    } catch (err: unknown) {
        clearTimeout(timeoutId);
        if (timedOut) {
            res.write(`data: ${JSON.stringify({ error: 'OLLAMA_TIMEOUT' })}\n\n`);
            throw { code: 'OLLAMA_TIMEOUT', message: 'Ollama timed out after 120 seconds.' };
        }
        const error = err as { message?: string; code?: string };
        if (error.code === 'ECONNREFUSED') {
            throw { code: 'OLLAMA_NOT_AVAILABLE', message: 'Ollama is not running.' };
        }
        throw { code: 'OLLAMA_ERROR', message: error.message ?? 'Ollama error.' };
    }

    clearTimeout(timeoutId);
    res.write('data: [DONE]\n\n');
    return fullContent;
}
