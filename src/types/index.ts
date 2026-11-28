export type Role = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  stats?: {
    latencyMs?: number;
    tokensEstimated?: number;
    concisenessScore?: number; // 0-100
  };
}

export type AntiSlopMode = 'high-density' | 'executive' | 'code-first' | 'brutal-clarity' | 'balanced';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
  antiSlopMode: AntiSlopMode;
}

export interface AppSettings {
  apiKey: string;
  selectedModel: string;
  temperature: number;
  antiSlopMode: AntiSlopMode;
  codeOnlyByDefault: boolean;
  bannedWordsFilter: boolean;
}
