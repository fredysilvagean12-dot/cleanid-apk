import React, { useState } from 'react';
import {
  Trash2,
  Plus,
  X,
  ExternalLink,
  ShieldCheck,
  Smartphone,
  Info,
} from 'lucide-react';
import type {
  GlobalDefaults,
  NativeEnvironmentStatus,
  UserAgentPreset,
} from '../types';
import { USER_AGENT_PRESETS } from '../data/platforms';
import { ToggleRow } from '../components/ToggleRow';
import { openAndroidSettings } from '../services/cleanIdBridge';

interface SettingsViewProps {
  defaults: GlobalDefaults;
  env: NativeEnvironmentStatus;
  onUpdateDefaults: (next: GlobalDefaults) => void;
  onWipeAll: () => void;
  onResetDefaults: () => void;
  isWiping: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  defaults,
  env,
  onUpdateDefaults,
  onWipeAll,
  onResetDefaults,
  isWiping,
}) => {
  const [newDomain, setNewDomain] = useState('');

  const update = <K extends keyof GlobalDefaults>(
    key: K,
    value: GlobalDefaults[K]
  ) => {
    onUpdateDefaults({ ...defaults, [key]: value });
  };

  const addCustomDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
    if (!cleaned || !cleaned.includes('.')) return;
    if (defaults.customBlockedDomains.includes(cleaned)) {
      setNewDomain('');
      return;
    }
    update('customBlockedDomains', [...defaults.customBlockedDomains, cleaned]);
    setNewDomain('');
  };

  const removeCustomDomain = (domain: string) => {
    update(
      'customBlockedDomains',
      defaults.customBlockedDomains.filter((d) => d !== domain)
    );
  };

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      <header>
        <h1 className="text-[19px] font-bold text-white">Ajustes del Escudo</h1>
        <p className="text-[11.5px] text-slate-400">
          Valores predeterminados para nuevos contenedores y control del sistema.
        </p>
      </header>

      {/* Default protection preset */}
      <section className="glass-card p-4">
        <h2 className="text-[13.5px] font-semibold text-white">
          Protección predeterminada
        </h2>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {(['balanced', 'strict'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => update('shieldLevel', lvl)}
              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                defaults.shieldLevel === lvl
                  ? 'border-emerald-400/70 bg-emerald-500/15'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <div className="text-[12px] font-semibold text-white">
                {lvl === 'balanced' ? 'Equilibrado' : 'Estricto'}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                {lvl === 'balanced'
                  ? 'Compatible con registros'
                  : 'Bloqueo agresivo de scripts'}
              </div>
            </button>
          ))}
        </div>

        <div className="mt-3 divide-y divide-slate-800/80">
          <ToggleRow
            label="Contenedores efímeros por defecto"
            description={
              defaults.autoWipeOnClose
                ? 'Los nuevos contenedores se purgan al cerrar. Usa "Persistente aislado" en un perfil para mantener su sesión y cuenta.'
                : 'Los nuevos contenedores mantienen su sesión y cuenta al cerrar; solo se purgan cuando tú lo decidas.'
            }
            checked={defaults.autoWipeOnClose}
            onChange={(v) => {
              onUpdateDefaults({
                ...defaults,
                autoWipeOnClose: v,
                mode: v ? 'ephemeral' : 'isolated',
              });
            }}
          />
          <ToggleRow
            label="Bloqueo de rastreadores y píxeles"
            description="Lista integrada de +110 dominios de analítica y ads."
            checked={defaults.blockTrackers}
            onChange={(v) => update('blockTrackers', v)}
          />
          <ToggleRow
            label="Bloquear cookies de terceros"
            description="Reduce correlación entre dominios y redes sociales."
            checked={defaults.blockThirdPartyCookies}
            onChange={(v) => update('blockThirdPartyCookies', v)}
          />
          <ToggleRow
            label="Limpiar parámetros de rastreo en URLs"
            description="Elimina fbclid, igshid, ttclid, gclid, utm_*."
            checked={defaults.stripUrlParams}
            onChange={(v) => update('stripUrlParams', v)}
          />
          <ToggleRow
            label="Enviar cabeceras DNT y Sec-GPC"
            description="Solicita no rastreo y Global Privacy Control."
            checked={defaults.sendDntGpc}
            onChange={(v) => update('sendDntGpc', v)}
          />
          <ToggleRow
            label="Bloquear geolocalización"
            description="Impide que las páginas pidan ubicación GPS."
            checked={defaults.disableGeolocation}
            onChange={(v) => update('disableGeolocation', v)}
          />
          <ToggleRow
            label="Protección WebRTC reducida"
            description="Limita exposición de interfaces locales."
            checked={defaults.reduceWebRtc}
            onChange={(v) => update('reduceWebRtc', v)}
          />
        </div>

        <div className="mt-3">
          <label className="text-[11.5px] font-medium text-slate-300">
            User-Agent predeterminado
          </label>
          <select
            value={defaults.userAgentPreset}
            onChange={(e) =>
              update('userAgentPreset', e.target.value as UserAgentPreset)
            }
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-[12.5px] text-white outline-none"
          >
            {(Object.keys(USER_AGENT_PRESETS) as UserAgentPreset[]).map(
              (key) => (
                <option key={key} value={key}>
                  {USER_AGENT_PRESETS[key].label}
                </option>
              )
            )}
          </select>
        </div>
      </section>

      {/* Custom Domain Blocklist */}
      <section className="glass-card p-4">
        <h2 className="text-[13.5px] font-semibold text-white">
          Lista negra personalizada
        </h2>
        <p className="mt-0.5 text-[10.5px] text-slate-400">
          Añade dominios extra para bloquear dentro de todos los contenedores.
        </p>
        <form onSubmit={addCustomDomain} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            placeholder="ej. tracker.ejemplo.com"
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            className="flex items-center justify-center rounded-xl bg-emerald-500/20 px-3 text-emerald-300 ring-1 ring-emerald-500/35"
            aria-label="Agregar dominio"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>
        {defaults.customBlockedDomains.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {defaults.customBlockedDomains.map((domain) => (
              <span
                key={domain}
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10.5px] font-mono text-slate-200"
              >
                {domain}
                <button
                  type="button"
                  onClick={() => removeCustomDomain(domain)}
                  className="text-slate-400 hover:text-rose-300"
                  aria-label={`Quitar ${domain}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Android System Shortcuts */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-cyan-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Accesos rápidos de Android
          </h2>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {[
            { target: 'vpn' as const, label: 'Ajustes VPN' },
            { target: 'dns' as const, label: 'DNS Privado / Red' },
            { target: 'location' as const, label: 'Ubicación' },
            { target: 'app_info' as const, label: 'Info de CleanID' },
          ].map((btn) => (
            <button
              key={btn.target}
              type="button"
              disabled={!env.isNative}
              onClick={() => void openAndroidSettings(btn.target)}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2.5 text-[11.5px] font-medium text-slate-200 disabled:opacity-45"
            >
              <span>{btn.label}</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
            </button>
          ))}
        </div>
      </section>

      {/* Danger Zone */}
      <section className="glass-card border-rose-500/25 p-4">
        <h2 className="text-[13.5px] font-semibold text-rose-300">
          Control total de datos
        </h2>
        <p className="mt-1 text-[11px] text-slate-400">
          Elimina inmediatamente todas las carpetas de sesión WebView, cookies,
          caché, WebStorage e historial local.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onWipeAll}
            disabled={isWiping}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 py-2.5 text-[12px] font-semibold text-rose-300 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            {isWiping ? 'Purgando…' : 'Purga Total'}
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            className="rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-[12px] font-medium text-slate-300"
          >
            Restablecer ajustes
          </button>
        </div>
      </section>

      {/* About & Privacy Manifesto */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h2 className="text-[13.5px] font-semibold text-white">
            Manifiesto de Privacidad
          </h2>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
          CleanID procesa el 100% de tus perfiles, bloqueos, registros y
          generadores de forma local en tu dispositivo (costo S/ 0, sin
          servidores propios). Las únicas llamadas externas son a{' '}
          <span className="text-slate-300">api.guerrillamail.com</span> (buzones
          vírgenes temporales) y{' '}
          <span className="text-slate-300">api.ipify.org</span> (verificación
          local de cambio de IP).
        </p>
        <div className="mt-2.5 flex items-center justify-between border-t border-slate-800 pt-2.5 text-[10.5px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Info className="h-3 w-3" />
            CleanID v1.0.0 · Capacitor + Kotlin
          </span>
          <span>com.cleanid.app</span>
        </div>
      </section>
    </div>
  );
};
