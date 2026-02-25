import Groq from 'groq-sdk';
import type { Response } from 'express';
import { decrypt } from '../../utils/encryption';
import { getSettings } from '../../utils/db';

// ─── Retry helper ──────────────────────────────────────────────────────────

async function retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries = 3,
    delays = [1000, 2000, 4000]
): Promise<T> {
    let lastError: unknown;
    for (let i = 0; i <= maxRetries; i++) {
        try {
            return await fn();
        } catch (err: unknown) {
            lastError = err;
            const status = (err as { status?: number })?.status;
            // Don't retry on auth or bad request errors
            if (status === 401 || status === 400 || status === 404) throw err;
            if (i < maxRetries) {
                console.warn(`[Groq] Attempt ${i + 1} failed. Retrying in ${delays[i]}ms...`);
                await new Promise(r => setTimeout(r, delays[i]));
            }
        }
    }
    throw lastError;
}

// ─── Test Connection ───────────────────────────────────────────────────────

export async function testGroqConnection(): Promise<{ success: boolean; model?: string; error?: string }> {
    try {
        const settings = getSettings();
        if (!settings?.groq_api_key_encrypted) {
            return { success: false, error: 'Groq API key not configured.' };
        }
        const apiKey = decrypt(settings.groq_api_key_encrypted as string);
        const client = new Groq({ apiKey });

        // Minimal test call
        const response = await client.chat.completions.create({
            model: (settings.groq_model as string) ?? 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: 'Reply with just: OK' }],
            max_tokens: 5,
        });

        return { success: true, model: response.model };
    } catch (err: unknown) {
        const error = err as { message?: string; status?: number };
        if (error.status === 401) return { success: false, error: 'Invalid Groq API key (401).' };
        return { success: false, error: error.message ?? 'Groq connection failed.' };
    }
}

// ─── Stream Test Plan ──────────────────────────────────────────────────────

export async function streamGroqTestPlan(
    systemPrompt: string,
    userPrompt: string,
    res: Response
): Promise<string> {
    const settings = getSettings();
    if (!settings?.groq_api_key_encrypted) {
        throw { code: 'GROQ_NOT_CONFIGURED', message: 'Groq API key not configured.' };
    }

    const apiKey = decrypt(settings.groq_api_key_encrypted as string);
    const client = new Groq({ apiKey });
    const model = (settings.groq_model as string) ?? 'llama-3.3-70b-versatile';
    const temperature = (settings.groq_temperature as number) ?? 0.7;

    let fullContent = '';

    await retryWithBackoff(async () => {
        const stream = await client.chat.completions.create(
            {
                model,
                temperature,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                stream: true,
            },
            { signal: AbortSignal.timeout(30000) } // BR-04: 30s timeout
        );

        for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? '';
            if (text) {
                fullContent += text;
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
        }
    });

    res.write('data: [DONE]\n\n');
    return fullContent;
}

// ─── List Available Groq Models ────────────────────────────────────────────

export function getGroqModels(): string[] {
    return [
        'llama-3.3-70b-versatile',
        'llama-3.1-70b-versatile',
        'llama-3.1-8b-instant',
        'llama3-70b-8192',
        'llama3-8b-8192',
        'mixtral-8x7b-32768',
        'gemma2-9b-it',
    ];
}
