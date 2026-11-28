import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, Terminal, User, Cpu, Clock } from 'lucide-react';
import type { Message } from '../types';

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
}

export const MessageItem: React.FC<MessageItemProps> = ({ message, isStreaming }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`group relative flex w-full transition-all duration-200 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`relative max-w-[85%] md:max-w-[78%] rounded-2xl p-4 md:p-5 shadow-sm transition-all ${
          isUser
            ? 'bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 text-white rounded-br-xs shadow-indigo-500/10'
            : 'bg-[#131722]/80 backdrop-blur-md border border-slate-800/80 text-slate-200 rounded-bl-xs hover:border-slate-700/80'
        }`}
      >
        {/* Header indicator inside message */}
        <div className="flex items-center justify-between gap-3 mb-2 pb-2 border-b border-white/10 text-xs">
          <div className="flex items-center gap-2">
            {isUser ? (
              <span className="flex items-center gap-1.5 font-medium text-indigo-100">
                <User size={13} className="text-indigo-200" /> You
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
                <Cpu size={13} className="text-emerald-400" /> Kora
                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono">
                  Zero Slop
                </span>
              </span>
            )}
            <span className="text-[10px] text-slate-400 font-mono">
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
            {message.stats?.latencyMs && (
              <span className="hidden sm:flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                <Clock size={11} />
                {(message.stats.latencyMs / 1000).toFixed(2)}s
              </span>
            )}
            <button
              onClick={handleCopy}
              title="Copy response"
              className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            >
              {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            </button>
          </div>
        </div>

        {/* Content Body */}
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed text-[15px]">{message.content}</p>
        ) : (
          <div className="prose prose-invert max-w-none text-[15px] leading-relaxed text-slate-200">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, inline, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || '');
                  const language = match ? match[1] : '';
                  const codeString = String(children).replace(/\n$/, '');

                  if (!inline && language) {
                    return <CodeBlock language={language} code={codeString} />;
                  }

                  return (
                    <code
                      className="px-1.5 py-0.5 rounded-md bg-slate-800/80 font-mono text-[13px] text-indigo-300 border border-slate-700/50"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                p({ children }) {
                  return <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>;
                },
                ul({ children }) {
                  return <ul className="my-2.5 space-y-1.5 list-disc pl-5">{children}</ul>;
                },
                ol({ children }) {
                  return <ol className="my-2.5 space-y-1.5 list-decimal pl-5">{children}</ol>;
                },
                li({ children }) {
                  return <li className="text-slate-300 marker:text-indigo-400">{children}</li>;
                },
                h1({ children }) {
                  return <h1 className="text-lg font-bold text-white mt-3 mb-2 flex items-center gap-2">{children}</h1>;
                },
                h2({ children }) {
                  return <h2 className="text-base font-semibold text-slate-100 mt-3 mb-1.5">{children}</h2>;
                },
                h3({ children }) {
                  return <h3 className="text-sm font-semibold text-slate-200 mt-2 mb-1">{children}</h3>;
                },
                blockquote({ children }) {
                  return (
                    <blockquote className="border-l-2 border-indigo-500/80 pl-3.5 my-2.5 italic text-slate-400">
                      {children}
                    </blockquote>
                  );
                }
              }}
            >
              {message.content}
            </ReactMarkdown>

            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-emerald-400 animate-pulse rounded-sm align-middle" />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface CodeBlockProps {
  language: string;
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-700/80 bg-[#090b10] shadow-md font-mono text-[13px]">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#12151e] border-b border-slate-800 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Terminal size={13} className="text-indigo-400" />
          <span className="font-semibold text-slate-300 uppercase tracking-wider">{language || 'code'}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-slate-700/50 text-slate-300 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span className="text-emerald-400 text-[11px]">Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span className="text-[11px]">Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3.5 overflow-x-auto text-slate-200">
        <pre className="m-0 leading-relaxed">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};
