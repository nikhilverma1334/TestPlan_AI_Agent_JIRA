import { useState, useEffect } from 'react';
import { apiClient, type Settings } from '../services/api';

export function useSettings() {
    const [settings, setSettings] = useState<Settings | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchSettings = async () => {
        try {
            setLoading(true);
            const res = await apiClient.get('/settings');
            setSettings(res.data);
            setError(null);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to load settings');
        } finally {
            setLoading(false);
        }
    };

    const saveJiraSettings = async (data: { baseUrl: string; email: string; apiToken: string }) => {
        try {
            await apiClient.post('/settings/jira', data);
            await fetchSettings();
            return { success: true };
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Failed to save JIRA settings' };
        }
    };

    const saveLLMSettings = async (data: any) => {
        try {
            await apiClient.post('/settings/llm', data);
            await fetchSettings();
            return { success: true };
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Failed to save LLM settings' };
        }
    };

    const testJiraConnection = async () => {
        try {
            const res = await apiClient.post('/settings/jira/test');
            return res.data;
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Connection test failed' };
        }
    };

    const testLLMConnection = async (provider: 'groq' | 'ollama') => {
        try {
            const res = await apiClient.post(`/testplan/connection/${provider}`);
            return res.data;
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Connection test failed' };
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    return {
        settings,
        loading,
        error,
        refresh: fetchSettings,
        saveJiraSettings,
        saveLLMSettings,
        testJiraConnection,
        testLLMConnection,
    };
}
