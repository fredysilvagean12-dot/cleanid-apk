import React, { useState } from 'react';
import {
  Plus,
  Play,
  Trash2,
  SlidersHorizontal,
  Shield,
  X,
  Clock,
  Mail,
  AtSign,
  Copy,
} from 'lucide-react';
import type {
  ContainerProfile,
  GlobalDefaults,
  PlatformId,
  ProfileSettings,
  SessionMode,
  UserAgentPreset,
} from '../types';
import {
  HYGIENE_CHECKLIST,
  PLATFORM_PRESETS,
  USER_AGENT_PRESETS,
} from '../data/platforms';
import { generateProfileId } from '../utils/generators';
import { formatRelativeTime } from '../utils/privacyScore';
import { normalizeUrlInput } from '../utils/urlSanitizer';
import { ToggleRow } from '../components/ToggleRow';
import { copyToClipboard } from '../services/cleanIdBridge';

interface ProfilesViewProps {
  profiles: ContainerProfile[];
  defaults: GlobalDefaults;
  onAddProfile: (profile: ContainerProfile) => void;
  onUpdateProfile: (profile: ContainerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onLaunchProfile: (profile: ContainerProfile) => void;
  onWipeProfile: (profile: ContainerProfile) => void;
  onNotify: (msg: string) => void;
}

const PLATFORM_LIST: PlatformId[] = [
  'tiktok',
  'instagram',
  'facebook',
  'x',
  'discord',
  'reddit',
  'custom',
];

export const ProfilesView: React.FC<ProfilesViewProps> = ({
  profiles,
  defaults,
  onAddProfile,
  onUpdateProfile,
  onDeleteProfile,
  onLaunchProfile,
  onWipeProfile,
  onNotify,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ContainerProfile | null>(
    null
  );
  const [filterPlatform, setFilterPlatform] = useState<PlatformId | 'all'>(
    'all'
  );

  // Create form state
  const [platform, setPlatform] = useState<PlatformId>('tiktok');
  const [name, setName] = useState('TikTok Limpio');
  const [url, setUrl] = useState(PLATFORM_PRESETS.tiktok.signupUrl);
  const [mode, setMode] = useState<SessionMode>(defaults.mode);
  const [aliasNote, setAliasNote] = useState('');
  const [usernameNote, setUsernameNote] = useState('');
  const [uaPreset, setUaPreset] = useState<UserAgentPreset>(
    defaults.userAgentPreset
  );

  const selectCreatePlatform = (id: PlatformId) => {
    setPlatform(id);
    const preset = PLATFORM_PRESETS[id];
    setName(id === 'custom' ? 'Contenedor Web' : `${preset.name} Nuevo`);
    setUrl(preset.signupUrl);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrlInput(url) || PLATFORM_PRESETS[platform].signupUrl;
    const newProfile: ContainerProfile = {
      id: generateProfileId(platform.slice(0, 2)),
      name: name.trim() || `${PLATFORM_PRESETS[platform].name} Limpio`,
      platform,
      url: safeUrl,
      mode,
      aliasNote: aliasNote.trim(),
      usernameNote: usernameNote.trim(),
      createdAt: Date.now(),
      sessionsCount: 0,
      checklistDoneIds: [],
      settings: {
        blockTrackers: defaults.blockTrackers,
        blockThirdPartyCookies: defaults.blockThirdPartyCookies,
        stripUrlParams: defaults.stripUrlParams,
        sendDntGpc: defaults.sendDntGpc,
        disableGeolocation: defaults.disableGeolocation,
        reduceWebRtc: defaults.reduceWebRtc,
        shieldLevel: defaults.shieldLevel,
        userAgentPreset: uaPreset,
        enableJavascript: true,
      },
    };
    onAddProfile(newProfile);
    setShowCreate(false);
    setAliasNote('');
    setUsernameNote('');
  };

  const handleLaunch = (profile: ContainerProfile) => {
    if (profile.mode === 'ephemeral') {
      onNotify(
        'Sesión efímera: al cerrar este contenedor se purgarán cookies, caché y la cuenta iniciada. Para mantener la sesión abierta, edita el perfil y elige "Persistente aislado"; la purga solo la harás tú cuando decidas.'
      );
    }
    onLaunchProfile(profile);
  };

  const updateEditingSettings = <K extends keyof ProfileSettings>(
    key: K,
    value: ProfileSettings[K]
  ) => {
    if (!editingProfile) return;
    const next: ContainerProfile = {
      ...editingProfile,
      settings: { ...editingProfile.settings, [key]: value },
    };
    setEditingProfile(next);
    onUpdateProfile(next);
  };

  const visibleProfiles =
    filterPlatform === 'all'
      ? profiles
      : profiles.filter((p) => p.platform === filterPlatform);

  return (
    <div className="space-y-4 px-4 pb-6 pt-3 animate-fade-up">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[19px] font-bold text-white">Contenedores</h1>
          <p className="text-[11.5px] text-slate-400">
            Cada perfil usa almacenamiento WebView aislado.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 py-2 text-[12px] font-semibold text-slate-950 active:scale-95 transition-transform"
        >
          <Plus className="h-4 w-4" />
          Nuevo
        </button>
      </header>

      {/* Platform Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterPlatform('all')}
          className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
            filterPlatform === 'all'
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-800 bg-slate-900/70 text-slate-400'
          }`}
        >
          Todos ({profiles.length})
        </button>
        {PLATFORM_LIST.map((pid) => {
          const count = profiles.filter((p) => p.platform === pid).length;
          if (count === 0) return null;
          return (
            <button
              key={pid}
              type="button"
              onClick={() => setFilterPlatform(pid)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors ${
                filterPlatform === pid
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400'
              }`}
            >
              {PLATFORM_PRESETS[pid].name} ({count})
            </button>
          );
        })}
      </div>

      {/* Profiles List */}
      {visibleProfiles.length === 0 ? (
        <div className="glass-card p-6 text-center">
          <Shield className="mx-auto h-9 w-9 text-slate-600" />
          <p className="mt-2 text-[13.5px] font-medium text-slate-300">
            No hay contenedores en esta categoría
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            Crea un perfil aislado para iniciar tu sesión limpia.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProfiles.map((profile) => {
            const preset = PLATFORM_PRESETS[profile.platform];
            const checklistPct = Math.round(
              (profile.checklistDoneIds.length / HYGIENE_CHECKLIST.length) * 100
            );
            return (
              <article key={profile.id} className="glass-card p-3.5">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold"
                    style={{
                      backgroundColor: preset.badgeBg,
                      color: preset.accent,
                    }}
                  >
                    {preset.shortLabel}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-[14px] font-semibold text-white">
                        {profile.name}
                      </h2>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          profile.mode === 'ephemeral'
                            ? 'bg-cyan-500/15 text-cyan-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {profile.mode === 'ephemeral' ? 'Efímero' : 'Aislado'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {profile.url}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-500" />
                        {profile.lastUsedAt
                          ? formatRelativeTime(profile.lastUsedAt)
                          : 'Sin abrir'}
                      </span>
                      <span>
                        UA: {USER_AGENT_PRESETS[profile.settings.userAgentPreset].short}
                      </span>
                      <span>
                        Escudo:{' '}
                        {profile.settings.shieldLevel === 'strict'
                          ? 'Estricto'
                          : 'Equilibrado'}
                      </span>
                      <span>Guía: {checklistPct}%</span>
                    </div>
                    {(profile.aliasNote || profile.usernameNote) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {profile.aliasNote && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyToClipboard(profile.aliasNote);
                              onNotify(ok ? 'Alias copiado.' : 'No se pudo copiar.');
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900/90 px-2 py-0.5 text-[10px] text-slate-300 border border-slate-800"
                          >
                            <Mail className="h-2.5 w-2.5 text-cyan-400" />
                            <span className="max-w-[140px] truncate">
                              {profile.aliasNote}
                            </span>
                            <Copy className="h-2.5 w-2.5 text-slate-500" />
                          </button>
                        )}
                        {profile.usernameNote && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyToClipboard(profile.usernameNote);
                              onNotify(ok ? 'Usuario copiado.' : 'No se pudo copiar.');
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-900/90 px-2 py-0.5 text-[10px] text-slate-300 border border-slate-800"
                          >
                            <AtSign className="h-2.5 w-2.5 text-emerald-400" />
                            <span>{profile.usernameNote}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => handleLaunch(profile)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/18 px-3 py-2 text-[12px] font-semibold text-emerald-300 ring-1 ring-emerald-500/35 active:scale-[0.98] transition-transform"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Abrir Contenedor
                  </button>
                  <button
                    type="button"
                    onClick={() => onWipeProfile(profile)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 active:scale-95 transition-transform"
                    title="Purgar datos del perfil"
                    aria-label="Purgar perfil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProfile(profile)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 active:scale-95 transition-transform"
                    title="Configurar contenedor"
                    aria-label="Configurar perfil"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Profile Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-slate-700 bg-[#0D1626] p-5 pb-8">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-bold text-white">
                Nuevo Contenedor Aislado
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div>
                <label className="text-[11.5px] font-medium text-slate-300">
                  Plataforma
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {PLATFORM_LIST.map((pid) => {
                    const p = PLATFORM_PRESETS[pid];
                    const selected = platform === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => selectCreatePlatform(pid)}
                        className={`rounded-xl border px-2 py-2 text-[11px] font-semibold transition-colors ${
                          selected
                            ? 'border-emerald-400/70 bg-emerald-500/18 text-emerald-200'
                            : 'border-slate-800 bg-slate-900/80 text-slate-400'
                        }`}
                      >
                        {p.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11.5px] font-medium text-slate-300">
                  Nombre del contenedor
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-[13px] text-white outline-none focus:border-emerald-400"
                  placeholder="Ej. Instagram Creador 2"
                />
              </div>

              <div>
                <label className="text-[11.5px] font-medium text-slate-300">
                  URL de inicio (HTTPS)
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-[13px] text-white outline-none focus:border-emerald-400"
                  placeholder="https://..."
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setMode('ephemeral')}
                  className={`rounded-xl border p-2.5 text-left ${
                    mode === 'ephemeral'
                      ? 'border-cyan-400/70 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div className="text-[12px] font-semibold text-white">
                    Efímero
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Borra cookies y caché al cerrar.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('isolated')}
                  className={`rounded-xl border p-2.5 text-left ${
                    mode === 'isolated'
                      ? 'border-emerald-400/70 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-900/70'
                  }`}
                >
                  <div className="text-[12px] font-semibold text-white">
                    Persistente aislado
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Mantiene su propia carpeta separada.
                  </div>
                </button>
              </div>

              {mode === 'ephemeral' ? (
                <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[11px] text-amber-200 leading-snug">
                  <span className="font-semibold">Modo efímero:</span> esta sesión
                  se purga sola al cerrar (cookies, caché y cuenta iniciada). Si
                  vas a crear una cuenta y quieres que la sesión se mantenga,
                  elige{' '}
                  <span className="font-semibold text-emerald-300">
                    Persistente aislado
                  </span>
                  . La purga solo la harás tú cuando decidas (botón purgar del
                  perfil o Purga Total).
                </div>
              ) : (
                <div className="mt-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-[11px] text-emerald-200 leading-snug">
                  <span className="font-semibold">Sesión persistente:</span> la
                  cuenta y las cookies se mantienen al cerrar el contenedor. Solo
                  se purgarán cuando tú lo decidas (botón purgar del perfil o
                  Purga Total).
                </div>
              )}

              <div>
                <label className="text-[11.5px] font-medium text-slate-300">
                  User-Agent del navegador
                </label>
                <select
                  value={uaPreset}
                  onChange={(e) => setUaPreset(e.target.value as UserAgentPreset)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-[13px] text-white outline-none focus:border-emerald-400"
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

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11.5px] font-medium text-slate-300">
                    Alias correo (nota)
                  </label>
                  <input
                    type="text"
                    value={aliasNote}
                    onChange={(e) => setAliasNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-emerald-400"
                    placeholder="opcional"
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-medium text-slate-300">
                    Usuario (nota)
                  </label>
                  <input
                    type="text"
                    value={usernameNote}
                    onChange={(e) => setUsernameNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-emerald-400"
                    placeholder="opcional"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 py-3 text-[13.5px] font-bold text-slate-950"
              >
                Crear Contenedor
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Profile Sheet */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-slate-700 bg-[#0D1626] p-5 pb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-white">
                  {editingProfile.name}
                </h2>
                <p className="text-[10.5px] text-slate-400">
                  ID de almacenamiento: cleanid_{editingProfile.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProfile(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editingProfile.aliasNote}
                  onChange={(e) => {
                    const next = { ...editingProfile, aliasNote: e.target.value };
                    setEditingProfile(next);
                    onUpdateProfile(next);
                  }}
                  placeholder="Nota alias de correo"
                  className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-emerald-400"
                />
                <input
                  type="text"
                  value={editingProfile.usernameNote}
                  onChange={(e) => {
                    const next = {
                      ...editingProfile,
                      usernameNote: e.target.value,
                    };
                    setEditingProfile(next);
                    onUpdateProfile(next);
                  }}
                  placeholder="Nota usuario"
                  className="rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-[12px] text-white outline-none focus:border-emerald-400"
                />
              </div>

              <select
                value={editingProfile.settings.userAgentPreset}
                onChange={(e) =>
                  updateEditingSettings(
                    'userAgentPreset',
                    e.target.value as UserAgentPreset
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2.5 text-[12.5px] text-white outline-none"
              >
                {(Object.keys(USER_AGENT_PRESETS) as UserAgentPreset[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {USER_AGENT_PRESETS[key].label}
                    </option>
                  )
                )}
              </select>

              <div className="grid grid-cols-2 gap-2">
                {(['balanced', 'strict'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateEditingSettings('shieldLevel', lvl)}
                    className={`rounded-xl border py-2 text-[12px] font-semibold ${
                      editingProfile.settings.shieldLevel === lvl
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {lvl === 'balanced' ? 'Escudo Equilibrado' : 'Escudo Estricto'}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-800/80 rounded-2xl border border-slate-800 bg-slate-900/50 px-3">
                <ToggleRow
                  label="Modo efímero"
                  description="Borra datos del contenedor al cerrarlo."
                  checked={editingProfile.mode === 'ephemeral'}
                  onChange={(checked) => {
                    const next: ContainerProfile = {
                      ...editingProfile,
                      mode: checked ? 'ephemeral' : 'isolated',
                    };
                    setEditingProfile(next);
                    onUpdateProfile(next);
                  }}
                />
                <ToggleRow
                  label="Bloqueo de rastreadores"
                  description="Intercepta analítica, píxeles y telemetría."
                  checked={editingProfile.settings.blockTrackers}
                  onChange={(v) => updateEditingSettings('blockTrackers', v)}
                />
                <ToggleRow
                  label="Bloquear cookies de terceros"
                  description="Evita seguimiento entre redes y dominios."
                  checked={editingProfile.settings.blockThirdPartyCookies}
                  onChange={(v) =>
                    updateEditingSettings('blockThirdPartyCookies', v)
                  }
                />
                <ToggleRow
                  label="Limpiar parámetros URL"
                  description="Quita fbclid, igshid, ttclid y utm_*."
                  checked={editingProfile.settings.stripUrlParams}
                  onChange={(v) => updateEditingSettings('stripUrlParams', v)}
                />
                <ToggleRow
                  label="Cabeceras DNT + GPC"
                  description="Envía Do Not Track y Global Privacy Control."
                  checked={editingProfile.settings.sendDntGpc}
                  onChange={(v) => updateEditingSettings('sendDntGpc', v)}
                />
                <ToggleRow
                  label="Geolocalización desactivada"
                  description="Impide solicitudes de ubicación GPS."
                  checked={editingProfile.settings.disableGeolocation}
                  onChange={(v) =>
                    updateEditingSettings('disableGeolocation', v)
                  }
                />
                <ToggleRow
                  label="Reducir fuga WebRTC"
                  description="Limita exposición innecesaria de red local."
                  checked={editingProfile.settings.reduceWebRtc}
                  onChange={(v) => updateEditingSettings('reduceWebRtc', v)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  onDeleteProfile(editingProfile.id);
                  setEditingProfile(null);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/12 py-2.5 text-[12.5px] font-semibold text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                Eliminar Contenedor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
