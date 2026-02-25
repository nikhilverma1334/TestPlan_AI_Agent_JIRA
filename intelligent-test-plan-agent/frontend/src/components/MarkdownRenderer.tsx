import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../utils/cn';

interface MarkdownProps {
    content: string;
    className?: string;
}

const MarkdownRenderer = ({ content, className }: MarkdownProps) => {
    return (
        <div
            className={cn(
                "prose prose-sm prose-invert max-w-none break-words",
                "prose-h1:text-2xl prose-h1:font-bold prose-h1:mb-4 prose-h1:text-primary",
                "prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-6 prose-h2:mb-3 prose-h2:border-b prose-h2:border-border prose-h2:pb-1",
                "prose-h3:text-lg prose-h3:font-medium prose-h3:mt-4 prose-h3:mb-2",
                "prose-p:text-muted-foreground prose-p:leading-relaxed prose-p:mb-4",
                "prose-ul:list-disc prose-ul:ml-5 prose-ul:mb-4",
                "prose-ol:list-decimal prose-ol:ml-5 prose-ol:mb-4",
                "prose-li:text-muted-foreground prose-li:mb-1",
                "prose-table:w-full prose-table:border-collapse prose-table:my-4",
                "prose-th:border prose-th:border-border prose-th:bg-secondary/50 prose-th:p-2 prose-th:text-left",
                "prose-td:border prose-td:border-border prose-td:p-2",
                "prose-code:bg-secondary prose-code:px-1 prose-code:rounded",
                "prose-pre:bg-secondary/30 prose-pre:p-4 prose-pre:rounded-lg prose-pre:overflow-x-auto",
                className
            )}
        >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
            </ReactMarkdown>
        </div>
    );
};

export default MarkdownRenderer;
