import React from 'react';
import type { TabId } from '../types';
import {
  ShieldCheck,
  Layers,
  ListChecks,
  Activity,
  SlidersHorizontal,
} from 'lucide-react';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  profilesCount: number;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'shield', label: 'Escudo', icon: ShieldCheck },
  { id: 'profiles', label: 'Perfiles', icon: Layers },
  { id: 'wizard', label: 'Guía', icon: ListChecks },
  { id: 'audit', label: 'Auditoría', icon: Activity },
  { id: 'settings', label: 'Ajustes', icon: SlidersHorizontal },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  profilesCount,
}) => {
  return (
    <nav
      className="shrink-0 border-t border-slate-800/80 bg-[#080D16]/95 backdrop-blur-md"
      aria-label="Navegación principal"
    >
      <div className="grid grid-cols-5 px-1 py-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                isActive
                  ? 'text-emerald-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 ring-1 ring-emerald-500/35'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="tracking-tight">{label}</span>
              {id === 'profiles' && profilesCount > 0 && (
                <span className="absolute right-2.5 top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-cyan-500/20 px-1 text-[9px] font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
                  {profilesCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
