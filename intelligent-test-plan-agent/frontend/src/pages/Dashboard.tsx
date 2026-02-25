import React, { useState } from 'react';
import { useJira } from '../hooks/useJira';
import { useLLM } from '../hooks/useLLM';
import { useSettings } from '../hooks/useSettings';
import { useTemplates } from '../hooks/useTemplates';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { Search, FileText, Download, Copy, RefreshCw, AlertCircle, Paperclip, Sparkles } from 'lucide-react';
import { cn } from '../utils/cn';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard = () => {
    const [ticketId, setTicketId] = useState('');
    const { settings } = useSettings();
    const { templates } = useTemplates();
    const { loading: jiraLoading, fetchTicket, recentTickets } = useJira();
    const { generateTestPlan, generating, content, progress, error, reset: resetLLM } = useLLM();

    const [ticketData, setTicketData] = useState<any>(null);
    const [localError, setLocalError] = useState<string | null>(null);
    const [selectedTemplate, setSelectedTemplate] = useState<string>('');

    const handleFetch = async (e?: React.FormEvent, id?: string) => {
        e?.preventDefault();
        const targetId = id || ticketId;
        if (!targetId) return;

        setLocalError(null);
        resetLLM();
        setTicketData(null);

        const result = await fetchTicket(targetId);
        if (result.success) {
            setTicketData(result.ticket);
            setTicketId(targetId);
        } else {
            setLocalError(result.error);
        }
    };

    const handleGenerate = async () => {
        if (!ticketData || !settings) return;

        const provider = settings.llm.activeProvider;
        await generateTestPlan({
            ticketId: ticketData.ticketId,
            templateId: selectedTemplate || null,
            provider: provider as 'groq' | 'ollama'
        });
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(content);
    };

    const exportPdf = async () => {
        const element = document.getElementById('test-plan-content');
        if (!element) return;

        const canvas = await html2canvas(element, { scale: 2 });
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`TestPlan-${ticketData?.ticketId}.pdf`);
    };

    return (
        <div className="space-y-8 pb-12">
            {/* Search Header */}
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex flex-col gap-8"
            >
                <div className="flex flex-col gap-2">
                    <Badge variant="outline" className="w-fit border-primary/30 text-primary py-1 px-3 bg-primary/5 mb-2">
                        AI Test Generation Engine
                    </Badge>
                    <h2 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground">
                        Generate Test Plan
                    </h2>
                    <p className="text-muted-foreground text-lg max-w-2xl">
                        Input your JIRA ticket ID and let our hybrid AI model draft a comprehensive test strategy in seconds.
                    </p>
                </div>

                <div className="flex flex-col gap-4">
                    <form onSubmit={handleFetch} className="flex gap-3 max-w-3xl">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                            <Input
                                placeholder="PROJ-123"
                                className="pl-12 h-14 text-lg bg-secondary/20 border-border/50 focus:ring-primary/40 focus:border-primary/50 transition-all rounded-2xl"
                                value={ticketId}
                                onChange={(e) => setTicketId(e.target.value)}
                            />
                        </div>
                        <Button
                            type="submit"
                            size="lg"
                            className="h-14 px-10 rounded-2xl bg-primary hover:bg-primary/90 font-bold shadow-2xl shadow-primary/20"
                            loading={jiraLoading}
                        >
                            Analyze Ticket
                        </Button>
                    </form>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar ml-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] mr-2">Recent Queries</span>
                        {recentTickets.map(id => (
                            <motion.button
                                whileHover={{ scale: 1.05, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                key={id}
                                onClick={() => handleFetch(undefined, id)}
                                className="text-xs bg-secondary/30 hover:bg-secondary/60 text-foreground/80 px-3 py-1.5 rounded-full border border-border/50 transition-all whitespace-nowrap"
                            >
                                {id}
                            </motion.button>
                        ))}
                    </div>
                </div>

                <AnimatePresence>
                    {localError && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-2xl flex items-center gap-3 text-sm overflow-hidden"
                        >
                            <AlertCircle className="w-5 h-5" />
                            <span className="font-medium">{localError}</span>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            <AnimatePresence mode="wait">
                {ticketData && (
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -30 }}
                        transition={{ duration: 0.6, type: "spring" }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                    >
                        {/* Left Column: Ticket Details */}
                        <div className="lg:col-span-4 space-y-6">
                            <Card className="border-border/50 bg-secondary/5 backdrop-blur-xl rounded-3xl overflow-hidden shadow-2xl border-t border-l border-white/5">
                                <CardHeader className="pb-4 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -mr-16 -mt-16" />
                                    <div className="flex justify-between items-start relative z-10">
                                        <Badge variant="outline" className="bg-background/50 border-border/50 font-mono text-xs">{ticketData.ticketId}</Badge>
                                        <Badge className={cn(
                                            "px-3 py-1",
                                            ticketData.priority === 'Highest' || ticketData.priority === 'High' ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                        )}>
                                            {ticketData.priority}
                                        </Badge>
                                    </div>
                                    <CardTitle className="text-2xl mt-4 leading-tight font-bold tracking-tight">{ticketData.summary}</CardTitle>
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        <Badge variant="secondary" className="bg-secondary/40 text-[10px] uppercase tracking-wider font-bold">{ticketData.issueType}</Badge>
                                        <Badge variant="secondary" className="bg-secondary/40 text-[10px] uppercase tracking-wider font-bold">{ticketData.status}</Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-6 text-sm relative z-10">
                                    <div className="space-y-3">
                                        <p className="font-bold text-[10px] uppercase text-primary/70 tracking-[0.2em]">Context Summary</p>
                                        <div className="max-h-60 overflow-y-auto text-muted-foreground/90 leading-relaxed pr-2 custom-scrollbar text-[15px]">
                                            {ticketData.description || "No description provided."}
                                        </div>
                                    </div>

                                    {ticketData.acceptanceCriteria && (
                                        <div className="space-y-3 pt-6 border-t border-border/30">
                                            <p className="font-bold text-[10px] uppercase text-emerald-400/70 tracking-[0.2em]">Conditions of Satisfaction</p>
                                            <div className="text-emerald-400/80 italic bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/10">
                                                {ticketData.acceptanceCriteria}
                                            </div>
                                        </div>
                                    )}

                                    <div className="pt-6 border-t border-border/30 grid grid-cols-2 gap-6 pb-2">
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">Assignee</p>
                                            <p className="font-medium">{ticketData.assignee || 'Unassigned'}</p>
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-70">Labels</p>
                                            <div className="flex flex-wrap gap-1">
                                                {ticketData.labels.length > 0 ? ticketData.labels.map((l: string) => <span key={l} className="bg-secondary/30 px-2 py-0.5 rounded text-[10px]">{l}</span>) : 'None'}
                                            </div>
                                        </div>
                                    </div>

                                    {ticketData.attachments && ticketData.attachments.length > 0 && (
                                        <div className="pt-6 border-t border-border/30">
                                            <p className="font-bold text-[10px] uppercase text-muted-foreground tracking-[0.2em] mb-3 flex items-center gap-2">
                                                <Paperclip className="w-3.5 h-3.5 text-primary" /> Assets ({ticketData.attachments.length})
                                            </p>
                                            <div className="flex flex-col gap-2">
                                                {ticketData.attachments.slice(0, 3).map((a: any, i: number) => (
                                                    <motion.a
                                                        whileHover={{ x: 5 }}
                                                        key={i}
                                                        href={a.url}
                                                        target="_blank"
                                                        className="bg-secondary/20 p-2 rounded-xl text-[11px] text-foreground/70 truncate hover:text-primary transition-colors flex items-center gap-2"
                                                    >
                                                        <FileText className="w-3 h-3 shrink-0" /> {a.filename}
                                                    </motion.a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <div className="space-y-4 pt-2">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-[0.2em] ml-1">Behavior Template</label>
                                    <select
                                        className="flex h-12 w-full rounded-2xl border border-border/50 bg-secondary/20 px-4 py-1 text-sm shadow-sm transition-all focus-visible:ring-primary/40 focus:border-primary/50"
                                        value={selectedTemplate}
                                        onChange={(e) => setSelectedTemplate(e.target.value)}
                                    >
                                        <option value="">Standard Comprehensive</option>
                                        {templates.map(t => (
                                            <option key={t.templateId} value={t.templateId}>{t.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                    <Button
                                        className="w-full h-16 text-lg gap-3 rounded-2xl bg-gradient-to-r from-primary to-blue-500 hover:shadow-primary/30 shadow-xl transition-all font-extrabold"
                                        onClick={handleGenerate}
                                        loading={generating}
                                    >
                                        <Sparkles className="w-6 h-6 animate-pulse" />
                                        Engage AI Architect
                                    </Button>
                                </motion.div>
                            </div>
                        </div>

                        {/* Right Column: Plan Preview */}
                        <div className="lg:col-span-8 flex flex-col h-full min-h-[700px]">
                            <Card className="flex-1 flex flex-col overflow-hidden bg-secondary/5 backdrop-blur-2xl rounded-3xl border-border/50 shadow-2xl relative border-t border-l border-white/5">
                                <CardHeader className="border-b border-border/30 py-4 px-8 flex flex-row items-center justify-between shrink-0 bg-secondary/10 relative z-20">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-primary/20 p-2 rounded-xl">
                                            <FileText className="w-5 h-5 text-primary" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-base font-bold tracking-tight">Strategy Document</CardTitle>
                                            {generating && <p className="text-[10px] text-primary font-bold animate-pulse">GENERATING IN REAL-TIME</p>}
                                        </div>
                                    </div>

                                    <AnimatePresence>
                                        {(content || generating) && (
                                            <motion.div
                                                initial={{ x: 20, opacity: 0 }}
                                                animate={{ x: 0, opacity: 1 }}
                                                className="flex items-center gap-3"
                                            >
                                                <Button variant="outline" size="sm" className="h-10 px-4 rounded-xl border-border/50 bg-background/50 hover:bg-background" onClick={copyToClipboard}>
                                                    <Copy className="w-4 h-4 mr-2" /> Copy
                                                </Button>
                                                <Button variant="outline" size="sm" className="h-10 px-4 rounded-xl border-border/50 bg-background/50 hover:bg-background" onClick={exportPdf}>
                                                    <Download className="w-4 h-4 mr-2" /> PDF
                                                </Button>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </CardHeader>

                                <CardContent className="flex-1 overflow-y-auto p-0 relative custom-scrollbar z-10">
                                    <AnimatePresence mode="wait">
                                        {!content && !generating ? (
                                            <motion.div
                                                initial={{ scale: 0.9, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="h-full flex flex-col items-center justify-center p-12 text-center"
                                            >
                                                <div className="bg-secondary/30 p-8 rounded-full mb-6 relative">
                                                    <Zap className="w-16 h-16 text-muted-foreground/30" />
                                                    <div className="absolute inset-0 border-2 border-primary/20 rounded-full animate-ping" />
                                                </div>
                                                <h3 className="text-2xl font-bold tracking-tight mb-2">Architect Awaiting Orders</h3>
                                                <p className="text-muted-foreground max-w-[320px] text-base">Select a ticket and trigger the AI Architect to build your test coverage strategy.</p>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="content"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                id="test-plan-content"
                                                className="p-10 pb-20 prose prose-invert max-w-none prose-pre:bg-secondary/30 prose-pre:border prose-pre:border-white/5 prose-headings:tracking-tighter prose-a:text-primary hover:prose-a:underline"
                                            >
                                                <MarkdownRenderer content={content} />
                                                {generating && (
                                                    <div className="mt-8 flex items-center gap-4 text-primary bg-primary/5 p-4 rounded-2xl border border-primary/10">
                                                        <Loader2 className="w-5 h-5 animate-spin" />
                                                        <span className="text-sm font-bold tracking-[0.1em] uppercase">AI is drafting structural coverage...</span>
                                                    </div>
                                                )}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {generating && (
                                        <div className="sticky bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background to-transparent pointer-events-none">
                                            {/* Floating Progress Pill */}
                                            <motion.div
                                                initial={{ y: 20, opacity: 0 }}
                                                animate={{ y: 0, opacity: 1 }}
                                                className="flex items-center gap-3 py-3 px-6 bg-primary text-primary-foreground rounded-full shadow-2xl shadow-primary/40 mx-auto w-fit pointer-events-auto border border-white/20"
                                            >
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span className="text-xs font-black uppercase tracking-[0.2em]">{progress || "Constructing"}</span>
                                            </motion.div>
                                        </div>
                                    )}

                                    {generating && (
                                        <div className="absolute top-0 inset-x-0 h-1.5 bg-secondary/30 overflow-hidden z-30">
                                            <motion.div
                                                initial={{ x: "-100%" }}
                                                animate={{ x: "0%" }}
                                                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                                className="h-full w-1/3 bg-gradient-to-r from-transparent via-primary to-transparent"
                                            />
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {error && (
                                <motion.div
                                    initial={{ y: 20, opacity: 0 }}
                                    animate={{ y: 0, opacity: 1 }}
                                    className="mt-6 p-5 bg-destructive/10 border border-destructive/20 rounded-2xl flex gap-4 text-destructive shadow-lg"
                                >
                                    <AlertCircle className="w-6 h-6 shrink-0 mt-1" />
                                    <div className="space-y-2">
                                        <p className="text-base font-bold">Generation Protocol Interrupted</p>
                                        <p className="text-sm opacity-90 leading-relaxed">{error}</p>
                                        <Button variant="ghost" size="sm" className="h-auto p-0 text-xs font-bold hover:bg-transparent underline underline-offset-4" onClick={handleGenerate}>
                                            <RefreshCw className="w-3.5 h-3.5 mr-2" /> Retry Generation
                                        </Button>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

// Simple icons not imported
const Zap = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14.71 11 12l-1-7 7 7.29L10 15l1 7Z" /></svg>
);

const Loader2 = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4" /><path d="m16.2 7.8 2.9-2.9" /><path d="M18 12h4" /><path d="m16.2 16.2 2.9 2.9" /><path d="M12 18v4" /><path d="m4.9 19.1 2.9-2.9" /><path d="M2 12h4" /><path d="m4.9 4.9 2.9 2.9" /></svg>
);

export default Dashboard;
