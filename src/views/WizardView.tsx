import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Link2,
  Copy,
  KeyRound,
  RefreshCw,
  ExternalLink,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import type {
  ContainerProfile,
  NativeEnvironmentStatus,
  PlatformId,
} from '../types';
import { HYGIENE_CHECKLIST, PLATFORM_PRESETS } from '../data/platforms';
import { sanitizeUrl } from '../utils/urlSanitizer';
import {
  generateAliasSuggestion,
  generateNeutralUsername,
  generateStrongPassword,
} from '../utils/generators';
import { copyToClipboard } from '../services/cleanIdBridge';

interface WizardViewProps {
  profiles: ContainerProfile[];
  env: NativeEnvironmentStatus;
  onToggleChecklist: (profileId: string, stepId: string) => void;
  onRecordUrlClean: (removedCount: number, host: string) => void;
  onLaunchUrl: (url: string, platform: PlatformId) => void;
  onNotify: (msg: string) => void;
}

export const WizardView: React.FC<WizardViewProps> = ({
  profiles,
  env,
  onToggleChecklist,
  onRecordUrlClean,
  onLaunchUrl,
  onNotify,
}) => {
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    profiles[0]?.id ?? ''
  );
  const [dirtyUrl, setDirtyUrl] = useState('');
  const [cleanedPreview, setCleanedPreview] = useState<ReturnType<
    typeof sanitizeUrl
  > | null>(null);
  const [username, setUsername] = useState(() => generateNeutralUsername());
  const [alias, setAlias] = useState(() => generateAliasSuggestion());
  const [password, setPassword] = useState(() => generateStrongPassword(18));

  const activeProfile =
    profiles.find((p) => p.id === selectedProfileId) ?? profiles[0] ?? null;

  const preset = activeProfile
    ? PLATFORM_PRESETS[activeProfile.platform]
    : PLATFORM_PRESETS.tiktok;

  const autoChecks = useMemo(() => {
    return {
      vpnOrCellular: env.isVpnActive || env.networkType === 'CELLULAR',
      privateDns: env.privateDnsActive,
      aliasSet: Boolean(activeProfile?.aliasNote?.trim()),
      isolatedMode: activeProfile?.mode === 'ephemeral' || env.supportsMultiProcess,
      wipedRecent: Boolean(activeProfile?.lastWipedAt),
    };
  }, [env, activeProfile]);

  const completedWeight = useMemo(() => {
    if (!activeProfile) return 0;
    return HYGIENE_CHECKLIST.reduce((acc, step) => {
      const manual = activeProfile.checklistDoneIds.includes(step.id);
      const auto = step.autoCheckKey ? autoChecks[step.autoCheckKey] : false;
      return acc + (manual || auto ? step.weight : 0);
    }, 0);
  }, [activeProfile, autoChecks]);

  const handleCleanUrl = () => {
    if (!dirtyUrl.trim()) return;
    const result = sanitizeUrl(dirtyUrl);
    setCleanedPreview(result);
    if (result.valid) {
      let host = result.cleanUrl;
      try {
        host = new URL(result.cleanUrl).hostname;
      } catch {
        // ignore
      }
      onRecordUrlClean(result.removedParams.length, host);
    }
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      <header>
        <h1 className="text-[19px] font-bold text-white">Guía de Cuenta Limpia</h1>
        <p className="text-[11.5px] text-slate-400">
          Protocolo práctico para minimizar el rastreo cruzado entre sesiones.
        </p>
      </header>

      {/* Profile Picker + Progress */}
      {activeProfile && (
        <section className="glass-card-strong p-4">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11.5px] font-medium text-slate-300">
              Perfil activo
            </label>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
              {completedWeight}% preparado
            </span>
          </div>
          <select
            value={activeProfile.id}
            onChange={(e) => setSelectedProfileId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[13px] text-white outline-none focus:border-emerald-400"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({PLATFORM_PRESETS[p.platform].name})
              </option>
            ))}
          </select>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
              style={{ width: `${completedWeight}%` }}
            />
          </div>

          <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 text-[11px] text-slate-300">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Riesgo en {preset.name}
            </div>
            <p className="mt-1 text-slate-400 leading-relaxed">
              {preset.trackerRiskNotes}
            </p>
          </div>
        </section>
      )}

      {/* Checklist */}
      <section className="glass-card p-4">
        <h2 className="text-[13.5px] font-semibold text-white">
          Lista de verificación (7 pasos)
        </h2>
        <div className="mt-3 space-y-2">
          {HYGIENE_CHECKLIST.map((step) => {
            const manual =
              activeProfile?.checklistDoneIds.includes(step.id) ?? false;
            const auto = step.autoCheckKey
              ? autoChecks[step.autoCheckKey]
              : false;
            const done = manual || auto;
            return (
              <button
                key={step.id}
                type="button"
                disabled={!activeProfile}
                onClick={() =>
                  activeProfile && onToggleChecklist(activeProfile.id, step.id)
                }
                className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors ${
                  done
                    ? 'border-emerald-500/35 bg-emerald-500/8'
                    : 'border-slate-800 bg-slate-900/65'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-slate-100">
                      {step.title}
                    </span>
                    <span className="shrink-0 text-[10px] font-medium text-slate-400">
                      {auto ? 'Auto ✓' : `+${step.weight}%`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-300">
                    {step.subtitle}
                  </p>
                  <p className="mt-1 text-[10.5px] leading-snug text-slate-500">
                    {step.detail}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Platform-specific tips */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Recomendaciones para {preset.name}
          </h2>
        </div>
        <ul className="mt-2.5 space-y-2">
          {preset.tips.map((tip, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-[11.5px] leading-relaxed text-slate-300"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-800 text-[9.5px] font-bold text-emerald-300">
                {idx + 1}
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* URL Sanitizer */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-cyan-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Limpiador de Enlaces
          </h2>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          Elimina <code className="text-cyan-300">fbclid</code>,{' '}
          <code className="text-cyan-300">igshid</code>,{' '}
          <code className="text-cyan-300">ttclid</code>,{' '}
          <code className="text-cyan-300">gclid</code> y{' '}
          <code className="text-cyan-300">utm_*</code> antes de abrir.
        </p>
        <textarea
          value={dirtyUrl}
          onChange={(e) => setDirtyUrl(e.target.value)}
          rows={2}
          placeholder="Pega aquí un enlace con rastreadores..."
          className="mt-2.5 w-full resize-none rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-cyan-400"
        />
        <button
          type="button"
          onClick={handleCleanUrl}
          className="mt-2 w-full rounded-xl bg-cyan-500/20 py-2 text-[12.5px] font-semibold text-cyan-300 ring-1 ring-cyan-500/35 active:scale-[0.98] transition-transform"
        >
          Limpiar enlace
        </button>

        {cleanedPreview && cleanedPreview.valid && (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-slate-950/75 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold text-emerald-400">
                {cleanedPreview.removedParams.length > 0
                  ? `${cleanedPreview.removedParams.length} rastreadores eliminados`
                  : 'Enlace ya estaba limpio'}
              </span>
              {cleanedPreview.upgradedToHttps && (
                <span className="text-[10px] text-cyan-300">HTTPS forzado</span>
              )}
            </div>
            <p className="mt-1.5 break-all text-[11.5px] text-slate-200">
              {cleanedPreview.cleanUrl}
            </p>
            {cleanedPreview.removedParams.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {cleanedPreview.removedParams.map((p, i) => (
                  <span
                    key={`${p}-${i}`}
                    className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-[9.5px] font-mono text-rose-300"
                  >
                    -{p}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(cleanedPreview.cleanUrl);
                  onNotify(ok ? 'Enlace limpio copiado.' : 'No se pudo copiar.');
                }}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-[11.5px] font-medium text-slate-200"
              >
                <Copy className="h-3.5 w-3.5" />
                Copiar
              </button>
              <button
                type="button"
                onClick={() =>
                  onLaunchUrl(
                    cleanedPreview.cleanUrl,
                    activeProfile?.platform ?? 'custom'
                  )
                }
                className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500/20 py-1.5 text-[11.5px] font-medium text-emerald-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir limpio
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Secure Credentials Generator */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400" />
            <h2 className="text-[13.5px] font-semibold text-white">
              Generador Local Seguro
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setUsername(generateNeutralUsername());
              setAlias(generateAliasSuggestion());
              setPassword(generateStrongPassword(18));
            }}
            className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10.5px] font-medium text-slate-300"
          >
            <RefreshCw className="h-3 w-3" />
            Regenerar
          </button>
        </div>
        <p className="mt-1 text-[10.5px] text-slate-400">
          Generado con <code className="text-emerald-300">crypto.getRandomValues</code>{' '}
          en tu dispositivo. Sin enviar datos a servidores.
        </p>

        <div className="mt-3 space-y-2">
          {[
            { label: 'Usuario neutral', value: username },
            { label: 'Patrón de alias (referencia)', value: alias },
            { label: 'Contraseña fuerte (18 car.)', value: password },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/75 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="text-[10px] text-slate-400">{item.label}</div>
                <div className="truncate font-mono text-[12px] text-slate-100">
                  {item.value}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(item.value);
                  onNotify(ok ? `${item.label} copiado.` : 'No se pudo copiar.');
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-cyan-300"
                aria-label={`Copiar ${item.label}`}
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
