import React from 'react';
import type { TabId } from '../types';
import {
  ShieldCheck,
  Mail,
  Layers,
  ListChecks,
  SlidersHorizontal,
} from 'lucide-react';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  hasOtp: boolean;
  unreadCount: number;
}

const NAV_ITEMS: {
  id: TabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'shield', label: 'Escudo', icon: ShieldCheck },
  { id: 'mail', label: 'Correo', icon: Mail },
  { id: 'profiles', label: 'Perfiles', icon: Layers },
  { id: 'wizard', label: 'Guía', icon: ListChecks },
  { id: 'settings', label: 'Ajustes', icon: SlidersHorizontal },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChange,
  hasOtp,
  unreadCount,
}) => {
  return (
    <nav
      className="shrink-0 border-t border-slate-800/80 bg-[#0B0F14]/96 backdrop-blur-md"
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
                    ? 'bg-emerald-500/18 ring-1 ring-emerald-500/40'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="tracking-tight">{label}</span>
              {id === 'mail' && (hasOtp || unreadCount > 0) && (
                <span
                  className={`absolute right-2.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                    hasOtp
                      ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/60'
                      : 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-500/40'
                  }`}
                >
                  {hasOtp ? 'OTP' : unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
