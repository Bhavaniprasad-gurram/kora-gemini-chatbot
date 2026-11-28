import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sliders,
  Plus,
  Trash2,
  Zap,
  Bot,
  ArrowUpRight,
  CheckCircle,
  FileText
} from 'lucide-react';
import type { Message, ChatSession, AppSettings, AntiSlopMode } from './types';
import { sendGeminiStream, AVAILABLE_MODELS } from './services/gemini';
import { MessageItem } from './components/MessageItem';
import { ModeSelector } from './components/ModeSelector';
import { SettingsModal } from './components/SettingsModal';
import { ANTI_SLOP_PROFILES } from './services/antiSlop';

const STORAGE_KEY_SESSIONS = 'kora_chat_sessions_v3';
const STORAGE_KEY_SETTINGS = 'kora_chat_settings_v3';

const DEFAULT_SETTINGS: AppSettings = {
  apiKey: (import.meta as any).env?.VITE_GEMINI_API_KEY || "",
  selectedModel: 'gemini-3.5-flash',
  temperature: 0.2,
  antiSlopMode: 'high-density',
  codeOnlyByDefault: false,
  bannedWordsFilter: true
};

const SUGGESTED_PROMPTS = [
  {
    title: 'Audit a TypeScript Architecture',
    prompt: 'Review my architecture: Next.js + tRPC + Prisma + Postgres. What are the top 3 high-concurrency bottlenecks and architectural failure modes?',
    category: 'Architecture'
  },
  {
    title: 'Zero-Dependency Debounce in TS',
    prompt: 'Write a high-performance, strictly typed debounce function in TypeScript with cancel and immediate execution options. Code first, explain edge cases.',
    category: 'Code'
  },
  {
    title: 'Compare Vector DBs: Pgvector vs Pinecone vs Qdrant',
    prompt: 'Executive BLUF comparison of pgvector, Pinecone, and Qdrant across cost at 10M vectors, query p99 latency, and indexing complexity.',
    category: 'Analysis'
  },
  {
    title: 'PostgreSQL Zero-Downtime Migration',
    prompt: 'What is the battle-tested procedure to add a NOT NULL column with a default value to a 200M row table in Postgres without locking writes?',
    category: 'Database'
  }
];

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Force migration away from deprecated models
        if (!parsed.selectedModel || parsed.selectedModel.includes('2.5') || parsed.selectedModel.includes('2.0')) {
          parsed.selectedModel = 'gemini-3.8-flash';
        }
        return parsed;
      } catch {}
    }
    return DEFAULT_SETTINGS;
  });

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SESSIONS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      } catch {}
    }
    const initSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Conversation',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      antiSlopMode: 'high-density'
    };
    return [initSession];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id || '');
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  // Persist settings
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Persist sessions
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  }, [sessions]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages, streamingContent]);

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  };

  const createNewSession = (mode: AntiSlopMode = settings.antiSlopMode) => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Session',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [],
      antiSlopMode: mode
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  };

  const deleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter((s) => s.id !== id);
    if (updated.length === 0) {
      const fresh: ChatSession = {
        id: crypto.randomUUID(),
        title: 'New Session',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
        antiSlopMode: settings.antiSlopMode
      };
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
    } else {
      setSessions(updated);
      if (activeSessionId === id) {
        setActiveSessionId(updated[0].id);
      }
    }
  };

  const handleModeChange = (mode: AntiSlopMode) => {
    setSettings((prev) => ({ ...prev, antiSlopMode: mode }));
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, antiSlopMode: mode } : s))
    );
  };

  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt || isLoading) return;

    setInputText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: prompt,
      timestamp: Date.now()
    };

    const isFirstMessage = activeSession.messages.length === 0;
    const sessionTitle = isFirstMessage
      ? prompt.slice(0, 32) + (prompt.length > 32 ? '...' : '')
      : activeSession.title;

    const updatedMessages = [...activeSession.messages, userMessage];

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSessionId
          ? {
              ...s,
              title: sessionTitle,
              messages: updatedMessages,
              updatedAt: Date.now()
            }
          : s
      )
    );

    setIsLoading(true);
    setStreamingContent('');

    const startTime = Date.now();

    try {
      let finalStreamText = '';
      await sendGeminiStream(
        updatedMessages,
        settings.apiKey,
        settings.selectedModel,
        activeSession.antiSlopMode || settings.antiSlopMode,
        settings.temperature,
        (chunk) => {
          finalStreamText = chunk;
          setStreamingContent(chunk);
        }
      );

      const latencyMs = Date.now() - startTime;

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: finalStreamText,
        timestamp: Date.now(),
        stats: {
          latencyMs
        }
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                messages: [...s.messages, assistantMessage],
                updatedAt: Date.now()
              }
            : s
        )
      );
    } catch (err: any) {
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: `**API Exception:** ${err?.message || 'Failed to communicate with Gemini API. Check your network or API Key.'}`,
        timestamp: Date.now()
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, messages: [...s.messages, errorMessage] }
            : s
        )
      );
    } finally {
      setIsLoading(false);
      setStreamingContent('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0c13] text-slate-100 font-sans selection:bg-indigo-500/20">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[130px]" />
        <div className="absolute top-[40%] -right-[10%] w-[550px] h-[550px] bg-emerald-600/5 rounded-full blur-[150px]" />
        <div className="absolute -bottom-[20%] left-[25%] w-[650px] h-[650px] bg-violet-600/8 rounded-full blur-[160px]" />
      </div>

      {/* Sidebar */}
      <aside
        className={`relative z-20 flex flex-col border-r border-white/5 bg-[#0e111a]/95 backdrop-blur-xl transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'w-72' : 'w-0 -translate-x-full md:w-0'
        } shrink-0 overflow-hidden`}
      >
        <div className="flex items-center justify-between p-4 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <Zap size={16} className="text-white fill-white/20" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
                KORA <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">3.8</span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium">Pure Signal • Zero Slop</div>
            </div>
          </div>
          <button
            onClick={() => createNewSession()}
            title="Start fresh conversation"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer border border-white/5"
          >
            <Plus size={16} />
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
            Conversations
          </div>
          {sessions.map((s) => {
            const isSelected = s.id === activeSessionId;
            return (
              <div
                key={s.id}
                onClick={() => setActiveSessionId(s.id)}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600/15 text-indigo-200 border border-indigo-500/30 font-medium'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
                }`}
              >
                <div className="truncate pr-2 flex items-center gap-2">
                  <Bot size={13} className={isSelected ? 'text-indigo-400' : 'text-slate-300'} />
                  <span className="truncate">{s.title || 'Untitled Session'}</span>
                </div>
                <button
                  onClick={(e) => deleteSession(s.id, e)}
                  title="Delete chat"
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 transition-all cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/5 space-y-1 text-xs">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Sliders size={14} className="text-slate-400" />
            <span>Engine & Key Settings</span>
          </button>

          <div className="px-3 py-1.5 rounded-lg bg-black/30 border border-white/5 flex items-center justify-between text-[11px] text-slate-300 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              Gemini 3.8 Active
            </span>
            <span className="text-emerald-400 font-semibold">Ready</span>
          </div>
        </div>
      </aside>

      {/* Main Chat Interface */}
      <main className="relative z-10 flex flex-1 flex-col h-full overflow-hidden bg-gradient-to-b from-[#0b0d14]/70 to-[#0a0c12]/95 backdrop-blur-md">
        {/* Top Navbar */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0d1018]/60 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer border border-white/5"
              title="Toggle sidebar"
            >
              <FileText size={16} />
            </button>

            <div className="flex flex-col">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                <span>{activeSession.title || 'Zero-Slop Session'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono font-medium">
                  {AVAILABLE_MODELS.find((m) => m.id === settings.selectedModel)?.name || 'Gemini 3.8 Flash'}
                </span>
              </div>
              <div className="text-[11px] text-slate-300 font-normal">
                {ANTI_SLOP_PROFILES[activeSession.antiSlopMode]?.subtitle || 'Anti-Slop Engine'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => createNewSession()}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 border border-white/5 transition-all cursor-pointer font-medium"
            >
              <Plus size={13} />
              <span>New</span>
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer border border-white/5"
              title="Settings"
            >
              <Sliders size={15} />
            </button>
          </div>
        </header>

        {/* Anti-Slop Mode Selector Bar */}
        <div className="px-4 py-2 border-b border-white/5 bg-[#0b0e16]/40 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="text-[11px] uppercase tracking-wider text-slate-300 font-semibold flex items-center gap-1 shrink-0">
              <Zap size={11} className="text-amber-400" /> Mode:
            </span>
            <ModeSelector
              currentMode={activeSession.antiSlopMode}
              onSelectMode={handleModeChange}
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-300 font-mono shrink-0 whitespace-nowrap">
            <span>Temp: {settings.temperature}</span>
            <span>•</span>
            <span className="text-emerald-400 font-medium">Slop Filter: ON</span>
          </div>
        </div>

        {/* Messages Stream View */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-6">
          {activeSession.messages.length === 0 ? (
            <div className="max-w-2xl mx-auto flex flex-col items-center text-center pt-2 md:pt-6 pb-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center shadow-xl shadow-indigo-600/30 mb-4 border border-indigo-400/20 shrink-0">
                <Zap size={24} className="text-white fill-white/20" />
              </div>
              <h1 className="text-xl md:text-3xl font-extrabold tracking-tight text-white mb-2">
                Pure Signal. Unfiltered Gemini.
              </h1>
              <p className="text-xs md:text-sm text-slate-300 max-w-lg mb-5 leading-relaxed">
                Stripped of synthetic apologies, corporate fluff, patronizing warnings, and AI clichés. Directly answers your technical and strategic inquiries.
              </p>

              {/* Bento prompt cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 w-full text-left mt-1">
                {SUGGESTED_PROMPTS.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(item.prompt)}
                    className="p-3 md:p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-indigo-500/40 transition-all text-left group cursor-pointer shadow-sm hover:shadow-indigo-500/10 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 mb-1">
                        {item.category}
                      </div>
                      <div className="text-xs font-semibold text-slate-200 group-hover:text-white mb-1">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                        {item.prompt}
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-indigo-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Execute prompt</span>
                      <ArrowUpRight size={12} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {activeSession.messages.map((message) => (
                <MessageItem key={message.id} message={message} />
              ))}

              {/* Currently Streaming Message */}
              {isLoading && streamingContent && (
                <MessageItem
                  message={{
                    id: 'streaming-now',
                    role: 'assistant',
                    content: streamingContent,
                    timestamp: Date.now()
                  }}
                  isStreaming={true}
                />
              )}

              {/* Typing indicator before first token */}
              {isLoading && !streamingContent && (
                <div className="flex items-center gap-2 p-3 text-xs text-slate-400 font-mono animate-pulse">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>Synthesizing signal (no slop)...</span>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 md:p-6 border-t border-white/5 bg-[#0d1019]/80 backdrop-blur-xl">
          <div className="max-w-4xl mx-auto">
            <div className="relative rounded-2xl bg-[#121522] border border-slate-800/80 focus-within:border-indigo-500/80 focus-within:ring-1 focus-within:ring-indigo-500/30 transition-all shadow-xl shadow-black/40">
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Ask technical or strategic questions... (Enter to send)"
                rows={1}
                className="w-full resize-none bg-transparent px-4 py-3 md:py-3.5 pr-14 text-sm text-slate-100 placeholder-slate-400 focus:outline-none max-h-48 font-sans leading-relaxed min-h-[50px]"
              />

              <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim() || isLoading}
                  className={`p-2 rounded-xl transition-all cursor-pointer ${
                    inputText.trim() && !isLoading
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30'
                      : 'bg-white/5 text-slate-500 cursor-not-allowed'
                  }`}
                  title="Send (Enter)"
                >
                  <Send size={15} />
                </button>
              </div>
            </div>

            {/* Micro footer */}
            <div className="flex items-center justify-between mt-2.5 px-2 text-[11px] text-slate-300">
              <span className="flex items-center gap-1">
                <CheckCircle size={11} className="text-emerald-400" />
                Anti-Slop Directive Active: zero filler, zero AI apologetics.
              </span>
              <span className="font-mono text-[10px]">Gemini 3.8 • SSE Stream</span>
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => setSettings(newSettings)}
      />
    </div>
  );
}

export default App;
