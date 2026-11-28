import React from 'react';
import { X, Key, Cpu, Sliders, ShieldCheck } from 'lucide-react';
import type { AppSettings } from '../types';
import { AVAILABLE_MODELS } from '../services/gemini';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (settings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings
}) => {
  if (!isOpen) return null;

  const [form, setForm] = React.useState<AppSettings>({ ...settings });

  const handleSave = () => {
    onSaveSettings(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md rounded-2xl bg-[#11141e] border border-slate-800 p-6 shadow-2xl shadow-indigo-950/40">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="text-indigo-400" size={18} />
            <h2 className="text-base font-semibold text-white">Engine Configuration</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          {/* Gemini API Key */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Key size={13} className="text-indigo-400" /> Gemini API Key
            </label>
            <input
              type="password"
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder="Paste custom key or use default..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090b10] border border-slate-800 focus:border-indigo-500 focus:outline-none text-slate-200 text-xs font-mono"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Pre-configured with your active Gemini key. You can swap or update at any time.
            </p>
          </div>

          {/* Model Selection */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Cpu size={13} className="text-indigo-400" /> Active Model
            </label>
            <select
              value={form.selectedModel}
              onChange={(e) => setForm({ ...form, selectedModel: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#090b10] border border-slate-800 focus:border-indigo-500 focus:outline-none text-slate-200 text-xs font-medium cursor-pointer"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.tag}
                </option>
              ))}
            </select>
          </div>

          {/* Temperature slider */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Temperature / Entropy
              </label>
              <span className="text-xs font-mono text-indigo-400">{form.temperature}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={form.temperature}
              onChange={(e) => setForm({ ...form, temperature: parseFloat(e.target.value) })}
              className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>0.1 (Strict & Deterministic)</span>
              <span>1.0 (Creative Exploratory)</span>
            </div>
          </div>

          {/* Anti-Slop Strict Filter Toggle */}
          <div className="pt-2 border-t border-slate-800/80">
            <label className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-400" />
                <div>
                  <div className="text-xs font-medium text-slate-200">Strict Anti-Slop Enforcement</div>
                  <div className="text-[11px] text-slate-400">Purges AI conversational filler & passive apologies</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={form.bannedWordsFilter}
                onChange={(e) => setForm({ ...form, bannedWordsFilter: e.target.checked })}
                className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-slate-700 focus:ring-0 focus:ring-offset-0 cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
