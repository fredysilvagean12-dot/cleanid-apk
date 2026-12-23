import React from 'react';
import {
  ShieldCheck,
  Mail,
  Copy,
  RefreshCw,
  Trash2,
  Plus,
  KeyRound,
  ExternalLink,
  Wifi,
  Signal,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import type {
  ContainerProfile,
  GlobalDefaults,
  NativeEnvironmentStatus,
  NativeSessionStats,
  PlatformId,
  TabId,
} from '../types';
import type { IpCheckResult } from '../services/ipCheck';
import type { GuerrillaMailbox } from '../services/mailTm';
import { computePrivacyScore, formatBytes } from '../utils/privacyScore';
import { BrandShieldLogo } from '../components/BrandShieldLogo';
import { copyToClipboard, openAndroidSettings } from '../services/cleanIdBridge';
import { PLATFORM_PRESETS } from '../data/platforms';

interface DashboardViewProps {
  defaults: GlobalDefaults;
  env: NativeEnvironmentStatus;
  stats: NativeSessionStats;
  profiles: ContainerProfile[];
  ipResult: IpCheckResult;
  mailbox: GuerrillaMailbox | null;
  latestOtp: string | null;
  isCreatingMail: boolean;
  isDestroying: boolean;
  onRefreshIp: () => void;
  onCreateMailbox: () => void;
  onDestroyAndReset: () => void;
  onQuickLaunchPlatform: (platform: PlatformId) => void;
  onNavigate: (tab: TabId) => void;
  onNotify: (msg: string) => void;
}

const SOCIAL_LAUNCH_LIST: PlatformId[] = [
  'tiktok',
  'instagram',
  'facebook',
  'x',
  'discord',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  defaults,
  env,
  stats,
  ipResult,
  mailbox,
  latestOtp,
  isCreatingMail,
  isDestroying,
  onRefreshIp,
  onCreateMailbox,
  onDestroyAndReset,
  onQuickLaunchPlatform,
  onNavigate,
  onNotify,
}) => {
  const scoreData = computePrivacyScore(defaults, env);

  const ipBadge = (() => {
    switch (ipResult.status) {
      case 'clean':
        return {
          title: 'IP Nueva / Limpia',
          color: 'text-emerald-300',
          border: 'border-emerald-500/45',
          bg: 'bg-emerald-500/12',
          dot: 'bg-emerald-400',
        };
      case 'same':
        return {
          title: 'Misma IP anterior',
          color: 'text-amber-300',
          border: 'border-amber-500/45',
          bg: 'bg-amber-500/12',
          dot: 'bg-amber-400',
        };
      case 'first':
        return {
          title: 'IP Base Registrada',
          color: 'text-cyan-300',
          border: 'border-cyan-500/40',
          bg: 'bg-cyan-500/10',
          dot: 'bg-cyan-400',
        };
      case 'error':
        return {
          title: 'Sin verificación IP',
          color: 'text-rose-300',
          border: 'border-rose-500/35',
          bg: 'bg-rose-500/10',
          dot: 'bg-rose-400',
        };
      default:
        return {
          title: 'Verificando IP…',
          color: 'text-slate-300',
          border: 'border-slate-700',
          bg: 'bg-slate-800/60',
          dot: 'bg-slate-400',
        };
    }
  })();

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyToClipboard(text);
    onNotify(ok ? `${label} copiado.` : 'No se pudo copiar.');
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandShieldLogo size={40} />
          <div>
            <h1 className="text-[20px] font-extrabold tracking-tight text-white leading-none">
              Clean<span className="text-emerald-400">ID</span>
            </h1>
            <p className="mt-1 text-[11px] font-medium text-cyan-300/85">
              Tu escudo de privacidad digital
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {scoreData.score}/100
          </span>
          <span className="mt-0.5 text-[9.5px] text-slate-400">
            100% local · S/ 0
          </span>
        </div>
      </header>

      {/* Module 2: Semáforo Anti-Rastreo IP */}
      <section className={`rounded-2xl border p-4 ${ipBadge.border} ${ipBadge.bg}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`h-3 w-3 shrink-0 rounded-full ${ipBadge.dot}`} />
            <h2 className={`text-[14px] font-bold truncate ${ipBadge.color}`}>
              {ipBadge.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefreshIp}
            disabled={ipResult.status === 'loading'}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-[#0B0F14]/75 px-3 py-1.5 text-[11px] font-semibold text-white active:scale-95 transition-transform disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                ipResult.status === 'loading' ? 'animate-spin' : ''
              }`}
            />
            Recargar IP
          </button>
        </div>

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[17px] font-extrabold text-white tracking-tight">
            {ipResult.currentIp ?? '— . — . — . —'}
          </span>
          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-300">
            {env.networkType === 'CELLULAR' ? (
              <Signal className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-cyan-400" />
            )}
            {env.isVpnActive
              ? 'VPN'
              : env.networkType === 'CELLULAR'
                ? 'Datos'
                : env.networkType === 'WIFI'
                  ? 'Wi-Fi'
                  : 'Red'}
          </span>
        </div>

        <p className="mt-1.5 text-[11.5px] leading-snug text-slate-200/90">
          {ipResult.status === 'same' ? (
            <span className="inline-flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>{ipResult.message}</span>
            </span>
          ) : ipResult.status === 'clean' ? (
            <span className="inline-flex items-start gap-1.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <span>{ipResult.message}</span>
            </span>
          ) : (
            ipResult.message
          )}
        </p>

        {ipResult.previousIp && (
          <div className="mt-2 text-[10px] text-slate-400 font-mono">
            IP anterior: {ipResult.previousIp}
          </div>
        )}
      </section>

      {/* Module 1: Correo Virgen Guerrilla Mail + OTP Quick Access */}
      <section className="glass-card-strong p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-emerald-400" />
            <h2 className="text-[14px] font-bold text-white">
              Identidad Guerrilla Mail
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mail')}
            className="text-[11px] font-semibold text-cyan-300"
          >
            Ver bandeja →
          </button>
        </div>

        {!mailbox ? (
          <div className="mt-3">
            <p className="text-[11.5px] text-slate-400">
              Crea un correo virgen real en un toque para recibir códigos OTP sin
              exponer tu correo personal.
            </p>
            <button
              type="button"
              onClick={onCreateMailbox}
              disabled={isCreatingMail}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-[13px] font-bold text-slate-950 active:scale-[0.98] transition-transform disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {isCreatingMail ? 'Generando buzón…' : 'Generar Correo Virgen'}
            </button>
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B0F14] px-3 py-2.5">
              <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] font-semibold text-cyan-200">
                {mailbox.address}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy(mailbox.address, 'Correo virgen')}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-cyan-500/18 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300"
              >
                <Copy className="h-3.5 w-3.5" />
                Copiar
              </button>
            </div>

            {latestOtp && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/14 px-3 py-2.5">
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase text-emerald-300">
                    <KeyRound className="h-3 w-3" />
                    OTP listo
                  </div>
                  <div className="font-mono text-[22px] font-extrabold tracking-widest text-white leading-none mt-0.5">
                    {latestOtp}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(latestOtp, `Código ${latestOtp}`)}
                  className="rounded-xl bg-emerald-500 px-3.5 py-2.5 text-[12px] font-extrabold text-slate-950"
                >
                  Copiar código
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onDestroyAndReset}
              disabled={isDestroying}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/12 py-2.5 text-[12px] font-bold text-rose-300 active:scale-[0.98] transition-transform disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              {isDestroying
                ? 'Destruyendo y purgando…'
                : 'Destruir Identidad y Reiniciar'}
            </button>
          </div>
        )}
      </section>

      {/* Module 3: Contenedor Web Aislado (Mobile Web Launchers) */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[14px] font-bold text-white">
              Contenedor Web Aislado
            </h2>
            <p className="text-[10.5px] text-slate-400">
              Purga cookies/caché, rota User-Agent y muestra barra Correo + OTP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profiles')}
            className="text-[11px] font-medium text-emerald-400"
          >
            Perfiles
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {SOCIAL_LAUNCH_LIST.map((pid) => {
            const preset = PLATFORM_PRESETS[pid];
            return (
              <button
                key={pid}
                type="button"
                onClick={() => onQuickLaunchPlatform(pid)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0B0F14]/90 p-2.5 text-left active:scale-[0.98] transition-transform"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11.5px] font-bold"
                  style={{
                    backgroundColor: preset.badgeBg,
                    color: preset.accent,
                  }}
                >
                  {preset.shortLabel}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold text-white">
                    {preset.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <span>Web móvil</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Telemetry & System Hygiene */}
      <section className="grid grid-cols-3 gap-2">
        <div className="glass-card p-2.5 text-center">
          <div className="text-[17px] font-bold text-emerald-400 leading-none">
            {stats.trackersBlocked}
          </div>
          <div className="mt-1 text-[9.5px] text-slate-400">Rastreadores</div>
        </div>
        <div className="glass-card p-2.5 text-center">
          <div className="text-[17px] font-bold text-cyan-400 leading-none">
            {stats.paramsStripped}
          </div>
          <div className="mt-1 text-[9.5px] text-slate-400">URLs limpias</div>
        </div>
        <div className="glass-card p-2.5 text-center">
          <div className="text-[17px] font-bold text-white leading-none">
            {formatBytes(stats.bytesWiped)}
          </div>
          <div className="mt-1 text-[9.5px] text-slate-400">Purgados</div>
        </div>
      </section>

      {/* Quick DNS/VPN shortcuts */}
      {env.isNative && (
        <section className="glass-card flex items-center justify-between gap-2 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-[11.5px] text-slate-300">
            <Lock
              className={`h-4 w-4 ${
                env.privateDnsActive ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <span>
              DNS Privado: {env.privateDnsActive ? 'Activo' : 'Desactivado'}
            </span>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void openAndroidSettings('dns')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10.5px] font-medium text-cyan-300"
            >
              DNS
            </button>
            <button
              type="button"
              onClick={() => void openAndroidSettings('vpn')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10.5px] font-medium text-emerald-300"
            >
              VPN
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
