import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
}

function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('/')
  );
}

const KEYWORD_SET = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'async',
  'await',
  'import',
  'export',
  'from',
  'default',
  'type',
  'interface',
  'class',
  'new',
  'try',
  'catch',
  'throw',
  'def',
  'in',
  'and',
  'or',
  'not',
  'true',
  'false',
  'null',
  'None',
  'True',
  'False',
  'SELECT',
  'FROM',
  'WHERE',
  'JOIN',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'TABLE',
]);

function highlightLine(line: string, lineIndex: number): ReactNode[] {
  const tokenRegex =
    /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${lineIndex}-${keyCounter++}`;

    if (token.startsWith('//') || token.startsWith('#')) {
      nodes.push(
        <span key={key} className="text-slate-500 italic">
          {token}
        </span>,
      );
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`')
    ) {
      nodes.push(
        <span key={key} className="text-emerald-300">
          {token}
        </span>,
      );
    } else if (/^\d/.test(token)) {
      nodes.push(
        <span key={key} className="text-amber-300">
          {token}
        </span>,
      );
    } else if (KEYWORD_SET.has(token)) {
      nodes.push(
        <span key={key} className="text-[#A78BFA] font-medium">
          {token}
        </span>,
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const lines = code.split('\n');
  const shouldHighlight = language.toLowerCase() !== 'text' && lines.length <= 250;

  return (
    <div className="my-3.5 rounded-xl border border-[#253247] overflow-hidden bg-[#0B1120] text-slate-100 shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#253247] bg-[#111827] text-xs text-slate-400">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-slate-100">
        <code>
          {shouldHighlight
            ? lines.map((line, idx) => (
                <span key={idx}>
                  {highlightLine(line, idx)}
                  {idx < lines.length - 1 ? '\n' : ''}
                </span>
              ))
            : code}
        </code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="markdown-body text-sm text-[#0F172A] dark:text-slate-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a({ href, children }) {
            if (!isSafeUrl(href)) {
              return <span className="underline decoration-dotted">{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4F46E5] dark:text-[#818CF8] underline underline-offset-2 hover:text-[#4338CA] dark:hover:text-[#A5B4FC]"
              >
                {children}
              </a>
            );
          },
          pre({ children }) {
            return <>{children}</>;
          },
          code({ className, children }) {
            const match = /language-([\w-]+)/.exec(className || '');
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');

            if (isBlock) {
              return <CodeBlock language={match?.[1] || 'text'} code={text} />;
            }

            return (
              <code className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[#4F46E5] dark:text-[#A5B4FC] font-mono text-[12.5px]">
                {children as ReactNode}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
