import React, { useState } from 'react';
import {
  ShieldCheck,
  Sparkles,
  Trash2,
  Wifi,
  Signal,
  ShieldAlert,
  Globe,
  RefreshCw,
  Lock,
  Cpu,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Link2,
} from 'lucide-react';
import type {
  ContainerProfile,
  GlobalDefaults,
  NativeEnvironmentStatus,
  NativeSessionStats,
  TabId,
} from '../types';
import { computePrivacyScore, formatBytes } from '../utils/privacyScore';
import { BrandShieldLogo } from '../components/BrandShieldLogo';
import {
  checkPublicIp,
  openAndroidSettings,
} from '../services/cleanIdBridge';
import { PLATFORM_PRESETS } from '../data/platforms';

interface DashboardViewProps {
  defaults: GlobalDefaults;
  env: NativeEnvironmentStatus;
  stats: NativeSessionStats;
  profiles: ContainerProfile[];
  onRefreshEnv: () => void;
  onQuickLaunch: (profile?: ContainerProfile) => void;
  onWipeAll: () => void;
  onNavigate: (tab: TabId) => void;
  isWiping: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  defaults,
  env,
  stats,
  profiles,
  onRefreshEnv,
  onQuickLaunch,
  onWipeAll,
  onNavigate,
  isWiping,
}) => {
  const [ipState, setIpState] = useState<{
    loading: boolean;
    ip?: string;
    error?: string;
  }>({ loading: false });

  const scoreData = computePrivacyScore(defaults, env);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - scoreData.score / 100);

  const handleIpCheck = async () => {
    setIpState({ loading: true });
    const res = await checkPublicIp();
    setIpState({ loading: false, ip: res.ip, error: res.error });
  };

  const quickProfiles = profiles.slice(0, 4);

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandShieldLogo size={38} />
          <div>
            <h1 className="text-[19px] font-bold tracking-tight text-white leading-none">
              Clean<span className="text-emerald-400">ID</span>
            </h1>
            <p className="mt-1 text-[11px] font-medium text-cyan-300/80">
              Tu escudo de privacidad digital
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefreshEnv}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/70 text-slate-300 active:scale-95 transition-transform"
          title="Actualizar estado del sistema"
          aria-label="Actualizar estado"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      {/* Main Shield Score Card */}
      <section className="glass-card-strong relative overflow-hidden p-4">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="flex items-center gap-4">
          <div className="relative h-[120px] w-[120px] shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                stroke={scoreData.color}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[28px] font-extrabold leading-none text-white">
                {scoreData.score}
              </span>
              <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Índice
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: `${scoreData.color}22`,
                color: scoreData.color,
              }}
            >
              {scoreData.score >= 72 ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              {scoreData.label}
            </div>
            <h2 className="mt-2 text-[15px] font-semibold text-white leading-snug">
              Aislamiento activo entre sesiones
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-slate-400">
              Separación local de cookies, caché, WebStorage y bloqueo de
              rastreadores para reducir correlación cruzada.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onQuickLaunch()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 py-2.5 text-[12.5px] font-semibold text-slate-950 shadow-lg shadow-emerald-950/50 active:scale-[0.98] transition-transform"
          >
            <Sparkles className="h-4 w-4" />
            Sesión Limpia
          </button>
          <button
            type="button"
            onClick={onWipeAll}
            disabled={isWiping}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2.5 text-[12.5px] font-semibold text-rose-300 active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {isWiping ? 'Purgando…' : 'Purga Total'}
          </button>
        </div>
      </section>

      {/* Telemetry Counters */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="glass-card p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-medium">Rastreadores</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-[22px] font-bold text-white leading-none">
            {stats.trackersBlocked}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Bloqueados en contenedores
          </div>
        </div>
        <div className="glass-card p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-medium">URLs limpiadas</span>
            <Link2 className="h-3.5 w-3.5 text-cyan-400" />
          </div>
          <div className="mt-1.5 text-[22px] font-bold text-white leading-none">
            {stats.paramsStripped}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Parámetros de rastreo quitados
          </div>
        </div>
        <div className="glass-card p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-medium">Sesiones limpias</span>
            <Cpu className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="mt-1.5 text-[22px] font-bold text-white leading-none">
            {stats.sessionsLaunched}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            {env.isolatedDirsCount} dirs aislados en disco
          </div>
        </div>
        <div className="glass-card p-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-medium">Datos purgados</span>
            <Trash2 className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1.5 text-[22px] font-bold text-white leading-none">
            {formatBytes(stats.bytesWiped)}
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            Caché actual: {formatBytes(env.cacheBytes)}
          </div>
        </div>
      </section>

      {/* Network & System Hygiene */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[13.5px] font-semibold text-white">
            Higiene de Red y Sistema
          </h3>
          <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
            {env.isNative ? `Android ${env.androidVersion}` : 'Vista Web'}
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {/* Network Row */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {env.networkType === 'CELLULAR' ? (
                <Signal className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Wifi
                  className={`h-4 w-4 shrink-0 ${
                    env.isVpnActive ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-slate-100">
                  {env.isVpnActive
                    ? 'Túnel VPN Activo'
                    : env.networkType === 'CELLULAR'
                      ? 'Datos Móviles'
                      : env.networkType === 'WIFI'
                        ? 'Red Wi-Fi'
                        : env.networkType === 'NONE'
                          ? 'Sin conexión'
                          : 'Red detectada'}
                </div>
                <div className="text-[10.5px] text-slate-400 truncate">
                  {env.isVpnActive
                    ? 'Tráfico encapsulado por VPN del sistema'
                    : env.networkType === 'CELLULAR'
                      ? 'Mejor rotación de IP que Wi-Fi fija'
                      : 'Recomendado: activa VPN o usa datos móviles'}
                </div>
              </div>
            </div>
            {env.isNative && (
              <button
                type="button"
                onClick={() => void openAndroidSettings('vpn')}
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10.5px] font-medium text-cyan-300"
              >
                VPN
              </button>
            )}
          </div>

          {/* Private DNS Row */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Lock
                className={`h-4 w-4 shrink-0 ${
                  env.privateDnsActive ? 'text-emerald-400' : 'text-amber-400'
                }`}
              />
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-slate-100">
                  DNS Privado (DoT)
                </div>
                <div className="text-[10.5px] text-slate-400 truncate">
                  {env.privateDnsActive
                    ? env.privateDnsServer || 'Modo automático cifrado activo'
                    : 'No detectado — reduce fugas DNS activándolo'}
                </div>
              </div>
            </div>
            {env.isNative && (
              <button
                type="button"
                onClick={() => void openAndroidSettings('dns')}
                className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10.5px] font-medium text-cyan-300"
              >
                Ajustar
              </button>
            )}
          </div>

          {/* Public IP Check */}
          <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Globe className="h-4 w-4 shrink-0 text-cyan-400" />
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-slate-100">
                  IP pública actual
                </div>
                <div className="text-[10.5px] text-slate-400 truncate">
                  {ipState.loading
                    ? 'Consultando api.ipify.org…'
                    : ipState.ip
                      ? ipState.ip
                      : ipState.error ?? 'Solo se consulta si pulsas Verificar'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleIpCheck()}
              disabled={ipState.loading}
              className="shrink-0 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10.5px] font-medium text-cyan-300 disabled:opacity-50"
            >
              {ipState.loading ? '…' : 'Verificar'}
            </button>
          </div>
        </div>
      </section>

      {/* Quick Launch Profiles */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[13.5px] font-semibold text-white">
            Acceso rápido a contenedores
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('profiles')}
            className="text-[11px] font-medium text-emerald-400"
          >
            Ver todos
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {quickProfiles.map((profile) => {
            const preset = PLATFORM_PRESETS[profile.platform];
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onQuickLaunch(profile)}
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/75 p-2.5 text-left active:scale-[0.98] transition-transform"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                  style={{
                    backgroundColor: preset.badgeBg,
                    color: preset.accent,
                  }}
                >
                  {preset.shortLabel}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-semibold text-slate-100">
                    {profile.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
                    <span>{profile.mode === 'ephemeral' ? 'Efímero' : 'Aislado'}</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Score Breakdown */}
      <section className="glass-card p-4">
        <h3 className="text-[13.5px] font-semibold text-white">
          Factores del Índice CleanID
        </h3>
        <div className="mt-2.5 space-y-2">
          {scoreData.factors.map((f) => (
            <div
              key={f.id}
              className="flex items-start gap-2 rounded-lg bg-slate-900/50 px-2.5 py-2"
            >
              {f.active ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-slate-100">
                    {f.label}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-semibold text-slate-400">
                    {f.points}/{f.maxPoints}
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] text-slate-400">{f.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
