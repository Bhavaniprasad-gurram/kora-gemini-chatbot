import React from 'react';
import type { AntiSlopMode } from '../types';
import { ANTI_SLOP_PROFILES } from '../services/antiSlop';
import { Zap, Briefcase, Terminal, ShieldAlert, Compass } from 'lucide-react';

interface ModeSelectorProps {
  currentMode: AntiSlopMode;
  onSelectMode: (mode: AntiSlopMode) => void;
}

const icons: Record<string, React.ReactNode> = {
  Zap: <Zap size={14} className="text-amber-400" />,
  Briefcase: <Briefcase size={14} className="text-blue-400" />,
  Terminal: <Terminal size={14} className="text-emerald-400" />,
  ShieldAlert: <ShieldAlert size={14} className="text-rose-400" />,
  Compass: <Compass size={14} className="text-violet-400" />
};

export const ModeSelector: React.FC<ModeSelectorProps> = ({ currentMode, onSelectMode }) => {
  return (
    <div className="flex items-center flex-wrap gap-1.5 py-0.5">
      {(Object.keys(ANTI_SLOP_PROFILES) as AntiSlopMode[]).map((modeKey) => {
        const item = ANTI_SLOP_PROFILES[modeKey];
        const isSelected = currentMode === modeKey;

        return (
          <button
            key={modeKey}
            onClick={() => onSelectMode(modeKey)}
            title={item.subtitle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
              isSelected
                ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/50 shadow-sm shadow-indigo-500/20 font-semibold'
                : 'bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10 hover:text-slate-200'
            }`}
          >
            {icons[item.icon]}
            <span>{item.title}</span>
          </button>
        );
      })}
    </div>
  );
};
