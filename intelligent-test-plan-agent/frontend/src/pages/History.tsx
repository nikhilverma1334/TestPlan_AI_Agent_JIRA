import React, { useState, useEffect } from 'react';
import { apiClient, type HistoryEntry } from '../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { History as HistoryIcon, Search, Trash2, Download, Copy, Calendar, Cpu, Ticket, Loader2, ChevronLeft, X, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const History = () => {
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEntry, setSelectedEntry] = useState<any>(null);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            const res = await apiClient.get('/history');
            setHistory(res.data.history);
        } catch (err) {
            console.error('Failed to fetch history', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchDetail = async (id: string) => {
        try {
            const res = await apiClient.get(`/history/${id}`);
            setSelectedEntry(res.data.entry);
        } catch (err) {
            console.error('Failed to fetch detail', err);
        }
    };

    const deleteEntry = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to delete this record?')) return;
        try {
            await apiClient.delete(`/history/${id}`);
            await fetchHistory();
        } catch (err) {
            console.error('Failed to delete', err);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const filteredHistory = history.filter(h =>
        h.ticket_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        h.model_used.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-8 pb-12">
            <motion.div
                initial={{ y: 15, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
            >
                <div className="flex flex-col gap-2">
                    <h2 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-muted-foreground">
                        Archive Explorer
                    </h2>
                    <p className="text-muted-foreground text-lg">Retrieve and manage your historically generated test strategies.</p>
                </div>

                <div className="relative w-full md:w-80 group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <input
                        className="flex h-12 w-full rounded-2xl border border-border/50 bg-secondary/20 px-4 pl-11 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:border-primary/50 transition-all shadow-inner"
                        placeholder="Filter by Ticket ID or Model..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </motion.div>

            {loading ? (
                <div className="h-96 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-4">
                        <Loader2 className="w-10 h-10 animate-spin text-primary" />
                        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Accessing Vault...</p>
                    </div>
                </div>
            ) : filteredHistory.length === 0 ? (
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="h-96 flex flex-col items-center justify-center text-center opacity-40 border-2 border-dashed border-border/50 rounded-3xl bg-secondary/5"
                >
                    <HistoryIcon className="w-20 h-20 mb-6 text-muted-foreground/30" />
                    <p className="text-xl font-bold">The archives are empty.</p>
                    <p className="text-base mt-2">Start generating test plans to see them stored here securely.</p>
                </motion.div>
            ) : (
                <motion.div
                    initial="hidden"
                    animate="show"
                    variants={{
                        hidden: { opacity: 0 },
                        show: {
                            opacity: 1,
                            transition: {
                                staggerChildren: 0.05
                            }
                        }
                    }}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                    {filteredHistory.map((item) => (
                        <motion.div
                            variants={{
                                hidden: { y: 20, opacity: 0 },
                                show: { y: 0, opacity: 1 }
                            }}
                            key={item.id}
                        >
                            <Card
                                className="cursor-pointer hover:border-primary/40 transition-all group relative overflow-hidden bg-secondary/5 backdrop-blur-xl border-border/50 rounded-3xl shadow-xl hover:shadow-primary/5 active:scale-[0.98] border-t border-l border-white/5"
                                onClick={() => fetchDetail(item.id)}
                            >
                                <div className="absolute top-0 right-0 p-4 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all z-20">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-10 w-10 text-destructive hover:bg-destructive/10 rounded-full"
                                        onClick={(e) => deleteEntry(item.id, e)}
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </Button>
                                </div>

                                <CardHeader className="pb-4 relative z-10">
                                    <div className="flex justify-between items-center mb-3">
                                        <Badge variant="outline" className="bg-background/40 border-primary/20 text-primary font-mono text-[10px] uppercase tracking-tighter">
                                            {item.ticket_id}
                                        </Badge>
                                        <ArrowRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                                    </div>
                                    <CardTitle className="text-xl font-bold tracking-tight line-clamp-1 group-hover:text-primary transition-colors">
                                        Test Strategy v1
                                    </CardTitle>
                                    <CardDescription className="flex items-center gap-2 text-xs font-medium text-muted-foreground mt-1">
                                        <Calendar className="w-3.5 h-3.5" /> {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4 relative z-10 pt-2">
                                    <div className="flex items-center gap-3 p-3 bg-background/40 rounded-2xl border border-border/30">
                                        <div className="bg-primary/10 p-2 rounded-xl">
                                            <Cpu className="w-4 h-4 text-primary" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">Inference Model</span>
                                            <span className="text-xs font-bold leading-none">{item.model_used}</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Badge className="bg-secondary/40 text-[9px] font-black uppercase tracking-widest text-foreground px-2">MDX Ready</Badge>
                                        {item.template_id && <Badge className="bg-primary/5 text-primary border border-primary/10 text-[9px] font-black uppercase tracking-widest px-2">Custom Tmpl</Badge>}
                                    </div>
                                </CardContent>

                                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors" />
                            </Card>
                        </motion.div>
                    ))}
                </motion.div>
            )}

            {/* Detail Overlay / Modal */}
            <AnimatePresence>
                {selectedEntry && (
                    <div className="fixed inset-0 z-50 flex items-center justify-end bg-background/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0"
                            onClick={() => setSelectedEntry(null)}
                        />
                        <motion.div
                            initial={{ x: "100%", opacity: 0.5 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: "100%", opacity: 0 }}
                            transition={{ type: "spring", damping: 25, stiffness: 200 }}
                            className="w-full md:w-[85%] lg:w-[65%] h-full bg-card/95 backdrop-blur-2xl border-l border-border/50 shadow-[-40px_0_80px_-20px_rgba(0,0,0,0.5)] flex flex-col relative z-[60]"
                        >
                            <div className="flex items-center justify-between p-8 border-b border-border/30 bg-secondary/10 shrink-0">
                                <div className="flex items-center gap-6">
                                    <Button variant="ghost" size="icon" className="h-12 w-12 rounded-full hover:bg-primary/10 hover:text-primary transition-all" onClick={() => setSelectedEntry(null)}>
                                        <ChevronLeft className="w-7 h-7" />
                                    </Button>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-3">
                                            <Badge className="bg-primary/10 text-primary border-primary/20 font-mono py-1 px-3 rounded-lg">{selectedEntry.ticket_id}</Badge>
                                            <h3 className="text-2xl font-black tracking-tighter">ARCHIVED STRATEGY</h3>
                                        </div>
                                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-[0.2em]">
                                            SNAPSHOT CREATED {new Date(selectedEntry.created_at).toLocaleString().toUpperCase()}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button variant="outline" className="h-11 rounded-2xl border-border/50 bg-background/50" onClick={() => navigator.clipboard.writeText(selectedEntry.plan_markdown)}>
                                        <Copy className="w-4 h-4 mr-2" /> Copy Markdown
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-11 w-11 rounded-full text-muted-foreground hover:text-foreground" onClick={() => setSelectedEntry(null)}>
                                        <X className="w-6 h-6" />
                                    </Button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-gradient-to-br from-transparent to-secondary/5">
                                <div className="max-w-4xl mx-auto prose prose-invert max-w-none prose-pre:bg-secondary/30 prose-pre:border prose-pre:border-white/5 prose-headings:tracking-tighter prose-a:text-primary hover:prose-a:underline">
                                    <MarkdownRenderer content={selectedEntry.plan_markdown} />
                                </div>
                            </div>

                            <div className="p-8 border-t border-border/30 bg-secondary/10 flex justify-between items-center shrink-0">
                                <div className="flex items-center gap-8">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black uppercase text-primary tracking-[0.3em]">Hardware</p>
                                        <div className="flex items-center gap-2 text-sm font-bold"><Cpu className="w-4 h-4 text-primary/70" /> {selectedEntry.model_used}</div>
                                    </div>
                                    <div className="w-px h-8 bg-border/50" />
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.3em]">Source</p>
                                        <div className="flex items-center gap-2 text-sm font-bold"><Ticket className="w-4 h-4 text-muted-foreground" /> {selectedEntry.ticket_id}</div>
                                    </div>
                                </div>
                                <Button className="h-12 px-8 rounded-2xl font-extrabold shadow-xl shadow-primary/20 bg-primary hover:bg-primary/90">
                                    <Download className="w-5 h-5 mr-3" /> Export to Enterprise PDF
                                </Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default History;
