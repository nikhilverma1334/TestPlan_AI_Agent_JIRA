import { useState } from 'react';

export function useLLM() {
    const [generating, setGenerating] = useState(false);
    const [content, setContent] = useState('');
    const [progress, setProgress] = useState('');
    const [error, setError] = useState<string | null>(null);

    const generateTestPlan = async (params: {
        ticketId: string;
        templateId: string | null;
        provider: 'groq' | 'ollama';
    }) => {
        setGenerating(true);
        setContent('');
        setProgress('Starting...');
        setError(null);

        try {
            const response = await fetch('http://localhost:3001/api/testplan/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(params),
            });

            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.message || 'Generation failed');
            }

            const reader = response.body?.getReader();
            if (!reader) throw new Error('Response body is null');

            const decoder = new TextDecoder();
            let done = false;

            while (!done) {
                const { value, done: readerDone } = await reader.read();
                done = readerDone;
                if (value) {
                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n');

                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const dataStr = line.slice(6);
                            if (dataStr === '[DONE]') {
                                done = true;
                                break;
                            }

                            try {
                                const data = JSON.parse(dataStr);
                                if (data.progress) {
                                    setProgress(data.progress);
                                } else if (data.text) {
                                    setContent((prev) => prev + data.text);
                                } else if (data.error) {
                                    throw new Error(data.message || data.error);
                                } else if (data.done) {
                                    done = true;
                                }
                            } catch (e) {
                                // Ignore parse errors for incomplete chunks
                            }
                        }
                    }
                }
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred during generation');
        } finally {
            setGenerating(false);
            setProgress('');
        }
    };

    return {
        generateTestPlan,
        generating,
        content,
        progress,
        error,
        reset: () => {
            setContent('');
            setProgress('');
            setError(null);
        },
    };
}
