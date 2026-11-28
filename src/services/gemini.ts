import type { Message, AntiSlopMode } from '../types';
import { ANTI_SLOP_PROFILES } from './antiSlop';

const DEFAULT_API_KEY = (import.meta as any).env?.VITE_GEMINI_API_KEY || "";

export const AVAILABLE_MODELS = [
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', tag: 'Fast & High Quota', latency: '~220ms' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', tag: 'Ultra Responsive', latency: '~140ms' },
  { id: 'gemini-3.6-flash', name: 'Gemini 3.6 Flash', tag: 'High Precision', latency: '~280ms' },
  { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', tag: 'Latest (High Demand)', latency: '~350ms' }
];

export async function sendGeminiStream(
  messages: Message[],
  apiKey: string,
  modelName: string,
  mode: AntiSlopMode,
  temperature: number,
  onChunk: (text: string) => void
): Promise<string> {
  const effectiveKey = apiKey?.trim() || DEFAULT_API_KEY;
  const systemInstruction = ANTI_SLOP_PROFILES[mode]?.systemPrompt || ANTI_SLOP_PROFILES['high-density'].systemPrompt;

  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const payload = {
    contents,
    systemInstruction: {
      parts: [{ text: systemInstruction }]
    },
    generationConfig: {
      temperature: Math.max(0.1, Math.min(temperature, 1.0)),
      topP: 0.95,
      maxOutputTokens: 4096
    }
  };

  // Smart Fallback List: Try selected model first, then auto-fallback to responsive models if high-demand/429 occurs
  const candidateModels = Array.from(new Set([
    modelName,
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash',
    'gemini-3.8-flash'
  ])).filter(m => !m.includes('2.5') && !m.includes('2.0'));

  let lastError = '';

  for (const modelToTry of candidateModels) {
    try {
      const standardEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelToTry}:generateContent?key=${effectiveKey}`;
      const streamEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelToTry}:streamGenerateContent?alt=sse&key=${effectiveKey}`;

      // Try stream first
      let response: Response;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        response = await fetch(streamEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timeout);
      } catch {
        // Fallback to standard
        response = await fetch(standardEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }

      if (response.status === 429 || response.status === 503) {
        lastError = `Model ${modelToTry} reported ${response.status} (High demand / quota). Trying fallback...`;
        continue; // Try next responsive model
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `HTTP ${response.status}`);
      }

      // If SSE Stream
      if (response.headers.get('content-type')?.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const parsed = JSON.parse(trimmed.slice(6));
                const textPart = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
                if (textPart) {
                  accumulated += textPart;
                  onChunk(accumulated);
                }
              } catch {}
            }
          }
        }

        if (accumulated.trim()) {
          return accumulated;
        }
      }

      // Standard JSON fallback
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) {
        onChunk(text);
        return text;
      }
    } catch (err: any) {
      lastError = err?.message || 'Error communicating with model.';
    }
  }

  throw new Error(lastError || 'All models currently unavailable. Please verify API Key or quota.');
}
