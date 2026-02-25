import { useState, useEffect } from 'react';
import { apiClient, type Template } from '../services/api';

export function useTemplates() {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchTemplates = async () => {
        try {
            setLoading(true);
            const res = await apiClient.get('/templates');
            setTemplates(res.data.templates);
        } catch (err) {
            console.error('Failed to fetch templates', err);
        } finally {
            setLoading(false);
        }
    };

    const uploadTemplate = async (file: File) => {
        const formData = new FormData();
        formData.append('template', file);

        try {
            const res = await apiClient.post('/templates/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            await fetchTemplates();
            return { success: true, template: res.data.template };
        } catch (err: any) {
            return {
                success: false,
                error: err.response?.data?.message || 'Upload failed'
            };
        }
    };

    const deleteTemplate = async (id: string) => {
        try {
            await apiClient.delete(`/templates/${id}`);
            await fetchTemplates();
            return { success: true };
        } catch (err: any) {
            return { success: false, error: 'Delete failed' };
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    return {
        templates,
        loading,
        uploadTemplate,
        deleteTemplate,
        refresh: fetchTemplates,
    };
}
