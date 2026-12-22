import React, { useMemo, useState } from 'react';
import {
  Activity,
  ShieldCheck,
  Trash2,
  Cpu,
  Eye,
  RefreshCw,
} from 'lucide-react';
import type {
  AuditEvent,
  NativeEnvironmentStatus,
  NativeSessionStats,
} from '../types';
import { formatRelativeTime } from '../utils/privacyScore';

interface AuditViewProps {
  events: AuditEvent[];
  stats: NativeSessionStats;
  env: NativeEnvironmentStatus;
  onRefresh: () => void;
  onClearLog: () => void;
}

export const AuditView: React.FC<AuditViewProps> = ({
  events,
  stats,
  env,
  onRefresh,
  onClearLog,
}) => {
  const [diagNonce, setDiagNonce] = useState(0);

  const exposureChecks = useMemo(() => {
    void diagNonce;
    const nav = navigator as Navigator & {
      globalPrivacyControl?: boolean;
      doNotTrack?: string;
      deviceMemory?: number;
      hardwareConcurrency?: number;
    };
    const dntEnabled =
      nav.doNotTrack === '1' ||
      (window as unknown as { doNotTrack?: string }).doNotTrack === '1';
    const gpcEnabled = nav.globalPrivacyControl === true;

    return [
      {
        label: 'Aislamiento WebView (API 28+)',
        value: env.supportsMultiProcess ? 'Multiproceso activo' : env.isNative ? 'Purga lógica' : 'Web preview',
        good: env.supportsMultiProcess || env.isNative,
      },
      {
        label: 'Idioma reportado',
        value: env.locale || nav.language || 'Desconocido',
        good: true,
      },
      {
        label: 'Zona horaria',
        value: env.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
        good: true,
      },
      {
        label: 'Resolución CSS / Densidad',
        value: `${window.screen.width}×${window.screen.height} @${env.screenDensity.toFixed(1)}x`,
        good: true,
      },
      {
        label: 'Núcleos CPU / Memoria',
        value: `${nav.hardwareConcurrency ?? '—'} núcleos${nav.deviceMemory ? ` · ${nav.deviceMemory} GB` : ''}`,
        good: true,
      },
      {
        label: 'Señales DNT / GPC (host)',
        value: dntEnabled || gpcEnabled ? 'Activas' : 'Aplicadas dentro del Contenedor',
        good: true,
      },
      {
        label: 'WebView del sistema',
        value: env.webViewVersion || 'N/D',
        good: true,
      },
    ];
  }, [env, diagNonce]);

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-[19px] font-bold text-white">Auditoría Local</h1>
          <p className="text-[11.5px] text-slate-400">
            Registro local de bloqueos, limpiezas y diagnóstico.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onRefresh();
            setDiagNonce((n) => n + 1);
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300"
          aria-label="Actualizar auditoría"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      {/* Top blocked domains */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Rastreadores bloqueados recientemente
          </h2>
        </div>
        {stats.blockedDomainsSample.length === 0 ? (
          <p className="mt-2.5 text-[11.5px] text-slate-400">
            Aún no hay dominios interceptados. Cuando navegues dentro de un
            Contenedor CleanID aparecerán aquí.
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {stats.blockedDomainsSample.slice(0, 10).map((item) => (
              <div
                key={item.domain}
                className="flex items-center justify-between rounded-lg bg-slate-900/70 px-3 py-2"
              >
                <span className="truncate font-mono text-[11px] text-slate-200">
                  {item.domain}
                </span>
                <span className="ml-2 shrink-0 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                  ×{item.count}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Local exposure diagnostic */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-cyan-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Diagnóstico de Superficie Local
          </h2>
        </div>
        <p className="mt-1 text-[10.5px] text-slate-400">
          Información que cualquier sitio web suele leer. CleanID aísla cookies,
          almacenamiento y bloquea scripts de rastreo para evitar correlación.
        </p>
        <div className="mt-3 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/50">
          {exposureChecks.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-2 px-3 py-2"
            >
              <span className="text-[11px] text-slate-400">{row.label}</span>
              <span className="truncate text-right font-mono text-[10.5px] text-slate-200">
                {row.value}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-slate-900/60 p-2.5 text-[10.5px] text-slate-400">
          <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>
            Nota técnica: CleanID no promete anonimato mágico ni evasión ilegal;
            combina aislamiento real por contenedor, bloqueo de telemetría,
            limpieza de URLs e higiene de red para proteger tu privacidad.
          </span>
        </div>
      </section>

      {/* Activity timeline */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="text-[13.5px] font-semibold text-white">
              Historial de Actividad
            </h2>
          </div>
          {events.length > 0 && (
            <button
              type="button"
              onClick={onClearLog}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300"
            >
              <Trash2 className="h-3 w-3" />
              Limpiar
            </button>
          )}
        </div>

        {events.length === 0 ? (
          <p className="mt-3 text-[11.5px] text-slate-400">
            Sin eventos registrados todavía.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {events.slice(0, 30).map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-800/80 bg-slate-900/60 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-slate-100">
                    {ev.title}
                  </span>
                  <span className="shrink-0 text-[9.5px] text-slate-500">
                    {formatRelativeTime(ev.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-[10.5px] text-slate-400 break-words">
                  {ev.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
