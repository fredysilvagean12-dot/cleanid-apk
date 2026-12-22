import React from 'react';

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const ToggleRow: React.FC<ToggleRowProps> = ({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`flex w-full items-center justify-between gap-3 py-2.5 text-left transition-opacity ${
      disabled ? 'opacity-50' : 'active:opacity-80'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="text-[13px] font-medium text-slate-100">{label}</div>
      {description && (
        <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
          {description}
        </div>
      )}
    </div>
    <span
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        checked
          ? 'border-emerald-400/50 bg-emerald-500/90'
          : 'border-slate-700 bg-slate-800'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);
