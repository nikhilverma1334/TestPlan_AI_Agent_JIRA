import { useState, useEffect } from 'react';
import { apiClient, type JiraTicket } from '../services/api';

export function useJira() {
    const [recentTickets, setRecentTickets] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchRecent = async () => {
        try {
            const res = await apiClient.get('/jira/recent');
            setRecentTickets(res.data.recentTickets);
        } catch (err) {
            console.error('Failed to fetch recent tickets', err);
        }
    };

    const fetchTicket = async (ticketId: string) => {
        try {
            setLoading(true);
            const res = await apiClient.post('/jira/fetch', { ticketId });
            await fetchRecent(); // Refresh list if new ticket successfully fetched
            return { success: true, ticket: res.data.ticket as JiraTicket };
        } catch (err: any) {
            return {
                success: false,
                error: err.response?.data?.message || err.response?.data?.error || 'Failed to fetch ticket'
            };
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRecent();
    }, []);

    return {
        recentTickets,
        loading,
        fetchTicket,
        refreshRecent: fetchRecent,
    };
}
