import React, { useState } from 'react';
import { useSettings } from '../hooks/useSettings';
import { useTemplates } from '../hooks/useTemplates';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Database, Cpu, FileText, XCircle, Loader2, Trash2, Upload, Terminal, ShieldCheck, Zap, ExternalLink } from 'lucide-react';
import { cn } from '../utils/cn';
import { motion, AnimatePresence } from 'framer-motion';

const Settings = () => {
    const { settings, loading, saveJiraSettings, saveLLMSettings, testJiraConnection } = useSettings();
    const { templates, uploadTemplate, deleteTemplate, loading: templatesLoading } = useTemplates();
    const [activeTab, setActiveTab] = useState<'jira' | 'llm' | 'templates'>('jira');

    // States for JIRA form
    const [jiraUrl, setJiraUrl] = useState('');
    const [jiraEmail, setJiraEmail] = useState('');
    const [jiraToken, setJiraToken] = useState('');
    const [jiraTestResult, setJiraTestResult] = useState<{ success: boolean; message: string } | null>(null);

    // States for LLM form
    const [llmProvider, setLlmProvider] = useState<'groq' | 'ollama'>('groq');
    const [groqKey, setGroqKey] = useState('');
    const [groqModel, setGroqModel] = useState('llama-3.3-70b-versatile');
    const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
    const [ollamaModel, setOllamaModel] = useState('llama3.2');

    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);

    // Sync state when settings load
    React.useEffect(() => {
        if (settings) {
            setJiraUrl(settings.jira.baseUrl);
            setJiraEmail(settings.jira.email);
            setLlmProvider(settings.llm.activeProvider);
            setGroqModel(settings.llm.groq.model);
            setOllamaUrl(settings.llm.ollama.baseUrl);
            setOllamaModel(settings.llm.ollama.model);
        }
    }, [settings]);

    const handleJiraSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        await saveJiraSettings({ baseUrl: jiraUrl, email: jiraEmail, apiToken: jiraToken });
        setSaving(false);
    };

    const handleLlmSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        await saveLLMSettings({
            activeProvider: llmProvider,
            groqApiKey: groqKey,
            groqModel,
            ollamaBaseUrl: ollamaUrl,
            ollamaModel
        });
        setSaving(false);
    };

    const handleTestJira = async () => {
        setTesting(true);
        const res = await testJiraConnection();
        setJiraTestResult({ success: res.success, message: res.success ? `Connected as: ${res.user}` : res.error });
        setTesting(false);
    };

    const tabs = [
        { id: 'jira', label: 'JIRA Cloud', icon: Database, color: 'text-blue-400' },
        { id: 'llm', label: 'LLM Engine', icon: Cpu, color: 'text-purple-400' },
        { id: 'templates', label: 'PDF Templates', icon: FileText, color: 'text-amber-400' },
    ];

    if (loading) return (
        <div className="h-full flex flex-col items-center justify-center gap-4">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Loading Configuration</p>
        </div>
    );

    return (
        <div className="space-y-10 pb-12">
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex flex-col gap-2"
            >
                <h2 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground">
                    System Control
                </h2>
                <p className="text-muted-foreground text-lg">Configure your environment, integrations, and logic providers.</p>
            </motion.div>

            <div className="flex gap-2 p-1.5 bg-secondary/20 backdrop-blur-md rounded-2xl w-fit border border-border/50">
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={cn(
                            "flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-bold transition-all relative",
                            activeTab === tab.id
                                ? "text-foreground"
                                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                        )}
                    >
                        {activeTab === tab.id && (
                            <motion.div
                                layoutId="activeTabBg"
                                className="absolute inset-0 bg-background shadow-lg rounded-xl z-0 border border-border/40"
                            />
                        )}
                        <tab.icon className={cn("w-4.5 h-4.5 relative z-10", activeTab === tab.id ? tab.color : "opacity-50")} />
                        <span className="relative z-10">{tab.label}</span>
                    </button>
                ))}
            </div>

            <div className="max-w-4xl">
                <AnimatePresence mode="wait">
                    {activeTab === 'jira' && (
                        <motion.form
                            key="jira"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            onSubmit={handleJiraSave}
                            className="space-y-6"
                        >
                            <Card className="border-border/50 bg-secondary/5 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl relative border-t border-l border-white/5">
                                <CardHeader className="pb-8">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="bg-blue-500/10 p-2 rounded-xl border border-blue-500/20">
                                            <Database className="w-5 h-5 text-blue-400" />
                                        </div>
                                        <CardTitle className="text-2xl font-bold">Atlassian Connectivity</CardTitle>
                                    </div>
                                    <CardDescription className="text-base">
                                        Securely bridge your workspace to JIRA Cloud. We use industry-standard encryption for your sensitive API tokens.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2.5">
                                            <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Site Instance URL</label>
                                            <Input
                                                placeholder="https://acme.atlassian.net"
                                                className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-blue-500/30"
                                                value={jiraUrl}
                                                onChange={(e) => setJiraUrl(e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2.5">
                                            <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Admin Email</label>
                                            <Input
                                                type="email"
                                                placeholder="engineering@acme.com"
                                                className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-blue-500/30"
                                                value={jiraEmail}
                                                onChange={(e) => setJiraEmail(e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em]">Secret API Token</label>
                                            <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" className="text-[10px] font-bold text-blue-400 hover:underline flex items-center gap-1">
                                                Generate Token <ExternalLink className="w-2.5 h-2.5" />
                                            </a>
                                        </div>
                                        <Input
                                            type="password"
                                            placeholder={settings?.jira.hasToken ? "••••••••••••••••••••••••" : "Paste your Atlassian API token here"}
                                            className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-blue-500/30"
                                            value={jiraToken}
                                            onChange={(e) => setJiraToken(e.target.value)}
                                        />
                                    </div>

                                    <AnimatePresence>
                                        {jiraTestResult && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: "auto", opacity: 1 }}
                                                className={cn(
                                                    "p-4 rounded-2xl flex items-center gap-4 text-sm font-medium border overflow-hidden",
                                                    jiraTestResult.success
                                                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                                        : "bg-destructive/10 text-destructive border-destructive/20"
                                                )}
                                            >
                                                {jiraTestResult.success ? <ShieldCheck className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
                                                {jiraTestResult.message}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </CardContent>
                                <CardFooter className="flex justify-between border-t border-border/30 mt-4 bg-secondary/10 p-6">
                                    <Button type="button" variant="outline" className="h-12 rounded-xl px-6 border-border/50 hover:bg-background" onClick={handleTestJira} loading={testing}>
                                        Test Ping
                                    </Button>
                                    <Button type="submit" className="h-12 rounded-xl px-8 bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/20" loading={saving}>
                                        Verify & Save
                                    </Button>
                                </CardFooter>
                            </Card>
                        </motion.form>
                    )}

                    {activeTab === 'llm' && (
                        <motion.form
                            key="llm"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            onSubmit={handleLlmSave}
                            className="space-y-6"
                        >
                            <Card className="border-border/50 bg-secondary/5 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl relative border-t border-l border-white/5">
                                <CardHeader className="pb-8">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-purple-500/10 p-2 rounded-xl border border-purple-500/20">
                                                <Cpu className="w-5 h-5 text-purple-400" />
                                            </div>
                                            <CardTitle className="text-2xl font-bold">Neural Core Configuration</CardTitle>
                                        </div>
                                        <Badge className={cn(
                                            "px-3 py-1 font-bold",
                                            llmProvider === 'groq' ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                        )}>
                                            {llmProvider === 'groq' ? 'CLOUD ENGINE' : 'LOCAL INSTANCE'}
                                        </Badge>
                                    </div>
                                    <CardDescription className="text-base mt-2">
                                        Switch between hyper-fast Cloud inference or privacy-first local processing via Ollama.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-8">
                                    <div className="flex p-1.5 bg-secondary/30 rounded-2xl w-fit border border-border/50">
                                        <button
                                            type="button"
                                            onClick={() => setLlmProvider('groq')}
                                            className={cn(
                                                "px-6 py-2.5 rounded-xl text-sm font-black transition-all relative uppercase tracking-widest",
                                                llmProvider === 'groq' ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            {llmProvider === 'groq' && (
                                                <motion.div layoutId="llmMode" className="absolute inset-0 bg-background shadow-lg rounded-xl z-0 border border-border/40" />
                                            )}
                                            <span className="relative z-10 flex items-center gap-2">
                                                <Zap className={cn("w-3.5 h-3.5", llmProvider === 'groq' ? "text-purple-400 fill-current" : "")} />
                                                Groq Cloud
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setLlmProvider('ollama')}
                                            className={cn(
                                                "px-6 py-2.5 rounded-xl text-sm font-black transition-all relative uppercase tracking-widest",
                                                llmProvider === 'ollama' ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            {llmProvider === 'ollama' && (
                                                <motion.div layoutId="llmMode" className="absolute inset-0 bg-background shadow-lg rounded-xl z-0 border border-border/40" />
                                            )}
                                            <span className="relative z-10 flex items-center gap-2">
                                                <Terminal className={cn("w-3.5 h-3.5", llmProvider === 'ollama' ? "text-emerald-400" : "")} />
                                                Local Node
                                            </span>
                                        </button>
                                    </div>

                                    <AnimatePresence mode="wait">
                                        {llmProvider === 'groq' ? (
                                            <motion.div
                                                key="groq"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="space-y-6"
                                            >
                                                <div className="space-y-2.5">
                                                    <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Cloud API Key</label>
                                                    <Input
                                                        type="password"
                                                        placeholder={settings?.llm.groq.hasKey ? "••••••••••••••••••••••••" : "gsk_..."}
                                                        className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-purple-500/30"
                                                        value={groqKey}
                                                        onChange={(e) => setGroqKey(e.target.value)}
                                                    />
                                                </div>
                                                <div className="space-y-2.5">
                                                    <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Production Model</label>
                                                    <select
                                                        className="flex h-12 w-full rounded-xl border border-border/50 bg-background/40 px-4 py-1 text-sm shadow-sm transition-all focus-visible:ring-purple-500/30"
                                                        value={groqModel}
                                                        onChange={(e) => setGroqModel(e.target.value)}
                                                    >
                                                        <option value="llama-3.3-70b-versatile">Llama 3.3 70B (State of the Art)</option>
                                                        <option value="llama-3.1-70b-versatile">Llama 3.1 70B</option>
                                                        <option value="mixtral-8x7b-32768">Mixtral 8x7B</option>
                                                    </select>
                                                </div>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key="ollama"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="space-y-6"
                                            >
                                                <div className="space-y-2.5">
                                                    <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Instance Endpoint</label>
                                                    <Input
                                                        placeholder="http://localhost:11434"
                                                        className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-emerald-500/30"
                                                        value={ollamaUrl}
                                                        onChange={(e) => setOllamaUrl(e.target.value)}
                                                    />
                                                </div>
                                                <div className="space-y-2.5">
                                                    <label className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em] ml-1">Active Pull</label>
                                                    <Input
                                                        placeholder="llama3.2"
                                                        className="h-12 bg-background/40 border-border/50 rounded-xl focus:ring-emerald-500/30"
                                                        value={ollamaModel}
                                                        onChange={(e) => setOllamaModel(e.target.value)}
                                                    />
                                                    <p className="text-[10px] font-bold text-amber-500/80 bg-amber-500/5 px-3 py-1 rounded-lg w-fit border border-amber-500/10 mt-2">
                                                        System must have 'ollama pull {ollamaModel}' already executed.
                                                    </p>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </CardContent>
                                <CardFooter className="flex justify-end border-t border-border/30 mt-4 bg-secondary/10 p-6">
                                    <Button type="submit" className="h-12 rounded-xl px-10 bg-purple-600 hover:bg-purple-500 shadow-lg shadow-purple-600/20 font-bold" loading={saving}>
                                        Sync Engine
                                    </Button>
                                </CardFooter>
                            </Card>
                        </motion.form>
                    )}

                    {activeTab === 'templates' && (
                        <motion.div
                            key="templates"
                            initial={{ x: 20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            exit={{ x: -20, opacity: 0 }}
                            className="space-y-6"
                        >
                            <Card className="border-border/50 bg-secondary/5 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-2xl relative border-t border-l border-white/5">
                                <CardHeader className="pb-8">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-amber-500/10 p-2 rounded-xl border border-amber-500/20">
                                                <FileText className="w-5 h-5 text-amber-400" />
                                            </div>
                                            <CardTitle className="text-2xl font-bold">Strategy Blueprints</CardTitle>
                                        </div>
                                        <Button variant="outline" size="sm" className="relative h-10 px-6 rounded-xl border-border/50 bg-background/50 hover:bg-background font-bold transition-all hover:scale-105 active:scale-95">
                                            <Upload className="w-4 h-4 mr-2 text-amber-400" />
                                            Upload Schema
                                            <input
                                                type="file"
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                                accept=".pdf"
                                                onChange={async (e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) await uploadTemplate(file);
                                                }}
                                            />
                                        </Button>
                                    </div>
                                    <CardDescription className="text-base mt-2">
                                        Define the structural output of the AI by uploading organization-specific PDF templates.
                                    </CardDescription>Section
                                </CardHeader>
                                <CardContent className="min-h-[300px]">
                                    {templatesLoading ? (
                                        <div className="py-20 flex flex-col items-center gap-4">
                                            <Loader2 className="w-10 h-10 animate-spin text-amber-500/50" />
                                            <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Scanning Catalog</p>
                                        </div>
                                    ) : templates.length === 0 ? (
                                        <motion.div
                                            initial={{ scale: 0.9, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            className="text-center py-20 border-2 border-dashed border-border/50 rounded-3xl bg-secondary/10 flex flex-col items-center"
                                        >
                                            <div className="bg-background/40 p-6 rounded-full border border-border/50 mb-6">
                                                <FileText className="w-12 h-12 text-muted-foreground/30" />
                                            </div>
                                            <p className="text-xl font-bold">Catalog is Empty</p>
                                            <p className="text-muted-foreground max-w-sm mt-2">The system will default to the standard industrial test strategy template if no custom schema is provided.</p>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            initial="hidden"
                                            animate="show"
                                            variants={{
                                                hidden: { opacity: 0 },
                                                show: { opacity: 1, transition: { staggerChildren: 0.1 } }
                                            }}
                                            className="grid grid-cols-1 gap-4"
                                        >
                                            {templates.map((tmpl) => (
                                                <motion.div
                                                    variants={{ hidden: { x: 10, opacity: 0 }, show: { x: 0, opacity: 1 } }}
                                                    key={tmpl.templateId}
                                                    className="flex items-center justify-between p-5 rounded-2xl border border-border/30 bg-background/30 group hover:border-amber-500/30 transition-all hover:shadow-lg hover:shadow-amber-500/5"
                                                >
                                                    <div className="flex items-center gap-4">
                                                        <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/10 group-hover:scale-110 transition-transform">
                                                            <FileText className="w-5 h-5 text-amber-400" />
                                                        </div>
                                                        <div>
                                                            <p className="text-base font-bold tracking-tight">{tmpl.name}</p>
                                                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
                                                                {tmpl.sections.length} Structural Blocks • Indexed {new Date(tmpl.uploadedAt).toLocaleDateString()}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        {tmpl.isDefault && <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-black tracking-widest text-[9px]">PRIMARY</Badge>}
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-all"
                                                            onClick={() => deleteTemplate(tmpl.templateId)}
                                                        >
                                                            <Trash2 className="w-4.5 h-4.5" />
                                                        </Button>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </motion.div>
                                    )}
                                </CardContent>
                            </Card>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default Settings;
