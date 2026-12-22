import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppState,
  AuditEvent,
  ContainerProfile,
  GlobalDefaults,
  NativeEnvironmentStatus,
  NativeSessionStats,
  PlatformId,
  TabId,
} from './types';
import {
  DEFAULT_GLOBAL_SETTINGS,
  createInitialState,
  loadAppState,
  saveAppState,
} from './services/storage';
import {
  configureNativeBars,
  getEnvironmentStatus,
  getNativeSessionStats,
  launchProfileContainer,
  onAppResume,
  triggerHaptic,
  wipeAllStorage,
  wipeProfileStorage,
} from './services/cleanIdBridge';
import { generateEventId, generateProfileId } from './utils/generators';
import { PLATFORM_PRESETS } from './data/platforms';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './views/DashboardView';
import { ProfilesView } from './views/ProfilesView';
import { WizardView } from './views/WizardView';
import { AuditView } from './views/AuditView';
import { SettingsView } from './views/SettingsView';
import { ImpactStyle } from '@capacitor/haptics';

const INITIAL_ENV: NativeEnvironmentStatus = {
  isNative: false,
  platform: 'loading',
  androidVersion: '...',
  apiLevel: 0,
  networkType: 'UNKNOWN',
  isVpnActive: false,
  privateDnsActive: false,
  privateDnsServer: '',
  locale: 'es',
  timezone: 'UTC',
  webViewVersion: '...',
  supportsMultiProcess: false,
  cacheBytes: 0,
  isolatedDirsCount: 0,
  activeSessionSuffix: '',
  screenDensity: 1,
};

const EMPTY_NATIVE_STATS: NativeSessionStats = {
  trackersBlocked: 0,
  paramsStripped: 0,
  bytesWiped: 0,
  sessionsLaunched: 0,
  recentEvents: [],
  blockedDomainsSample: [],
};

export function App() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [loaded, setLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('shield');
  const [env, setEnv] = useState<NativeEnvironmentStatus>(INITIAL_ENV);
  const [nativeStats, setNativeStats] =
    useState<NativeSessionStats>(EMPTY_NATIVE_STATS);
  const [isWiping, setIsWiping] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshNativeData = useCallback(async () => {
    const [nextEnv, nextStats] = await Promise.all([
      getEnvironmentStatus(),
      getNativeSessionStats(),
    ]);
    setEnv(nextEnv);
    if (nextStats) setNativeStats(nextStats);
  }, []);

  useEffect(() => {
    void configureNativeBars();
    void loadAppState().then((saved) => {
      setState(saved);
      setLoaded(true);
    });
    void refreshNativeData();
    const unsubscribe = onAppResume(() => {
      void refreshNativeData();
    });
    return () => {
      unsubscribe();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, [refreshNativeData]);

  useEffect(() => {
    if (!loaded) return;
    void saveAppState(state);
  }, [state, loaded]);

  const appendEvent = useCallback((event: Omit<AuditEvent, 'id' | 'timestamp'>) => {
    setState((prev) => ({
      ...prev,
      localEvents: [
        { ...event, id: generateEventId(), timestamp: Date.now() },
        ...prev.localEvents,
      ].slice(0, 80),
    }));
  }, []);

  const handleLaunchProfile = useCallback(
    async (profile?: ContainerProfile) => {
      void triggerHaptic(ImpactStyle.Medium);
      const targetProfile: ContainerProfile = profile ?? {
        id: generateProfileId('ef'),
        name: 'Sesión Efímera Rápida',
        platform: 'custom',
        url: 'https://duckduckgo.com/',
        mode: 'ephemeral',
        aliasNote: '',
        usernameNote: '',
        createdAt: Date.now(),
        sessionsCount: 0,
        checklistDoneIds: [],
        settings: {
          blockTrackers: state.defaults.blockTrackers,
          blockThirdPartyCookies: state.defaults.blockThirdPartyCookies,
          stripUrlParams: state.defaults.stripUrlParams,
          sendDntGpc: state.defaults.sendDntGpc,
          disableGeolocation: state.defaults.disableGeolocation,
          reduceWebRtc: state.defaults.reduceWebRtc,
          shieldLevel: state.defaults.shieldLevel,
          userAgentPreset: state.defaults.userAgentPreset,
          enableJavascript: true,
        },
      };

      const res = await launchProfileContainer(
        targetProfile,
        state.defaults.customBlockedDomains
      );

      setState((prev) => ({
        ...prev,
        localSessionsLaunched: prev.localSessionsLaunched + 1,
        profiles: prev.profiles.map((p) =>
          p.id === targetProfile.id
            ? {
                ...p,
                lastUsedAt: Date.now(),
                sessionsCount: p.sessionsCount + 1,
              }
            : p
        ),
        localEvents: [
          {
            id: generateEventId(),
            timestamp: Date.now(),
            type: 'session_started' as const,
            title: `Contenedor abierto: ${targetProfile.name}`,
            detail: res.cleanUrl,
            profileId: targetProfile.id,
          },
          ...prev.localEvents,
        ].slice(0, 80),
      }));
      showToast(res.message);
      void refreshNativeData();
    },
    [state.defaults, showToast, refreshNativeData]
  );

  const handleLaunchCustomUrl = useCallback(
    async (url: string, platform: PlatformId) => {
      const tempProfile: ContainerProfile = {
        id: generateProfileId('url'),
        name: `${PLATFORM_PRESETS[platform].name} Limpio`,
        platform,
        url,
        mode: 'ephemeral',
        aliasNote: '',
        usernameNote: '',
        createdAt: Date.now(),
        sessionsCount: 0,
        checklistDoneIds: [],
        settings: {
          blockTrackers: state.defaults.blockTrackers,
          blockThirdPartyCookies: state.defaults.blockThirdPartyCookies,
          stripUrlParams: true,
          sendDntGpc: state.defaults.sendDntGpc,
          disableGeolocation: state.defaults.disableGeolocation,
          reduceWebRtc: state.defaults.reduceWebRtc,
          shieldLevel: state.defaults.shieldLevel,
          userAgentPreset: state.defaults.userAgentPreset,
          enableJavascript: true,
        },
      };
      await handleLaunchProfile(tempProfile);
    },
    [state.defaults, handleLaunchProfile]
  );

  const handleWipeProfile = useCallback(
    async (profile: ContainerProfile) => {
      void triggerHaptic(ImpactStyle.Medium);
      const res = await wipeProfileStorage(profile.id);
      setState((prev) => ({
        ...prev,
        localBytesWiped: prev.localBytesWiped + res.bytesFreed,
        profiles: prev.profiles.map((p) =>
          p.id === profile.id ? { ...p, lastWipedAt: Date.now() } : p
        ),
        localEvents: [
          {
            id: generateEventId(),
            timestamp: Date.now(),
            type: 'session_wiped' as const,
            title: `Perfil purgado: ${profile.name}`,
            detail: res.message,
            profileId: profile.id,
          },
          ...prev.localEvents,
        ].slice(0, 80),
      }));
      showToast(res.message);
      void refreshNativeData();
    },
    [showToast, refreshNativeData]
  );

  const handleWipeAll = useCallback(async () => {
    setIsWiping(true);
    void triggerHaptic(ImpactStyle.Heavy);
    try {
      const res = await wipeAllStorage();
      setState((prev) => ({
        ...prev,
        localBytesWiped: prev.localBytesWiped + res.bytesFreed,
        profiles: prev.profiles.map((p) => ({
          ...p,
          lastWipedAt: Date.now(),
        })),
        localEvents: [
          {
            id: generateEventId(),
            timestamp: Date.now(),
            type: 'all_wiped' as const,
            title: 'Purga total ejecutada',
            detail: res.message,
          },
          ...prev.localEvents,
        ].slice(0, 80),
      }));
      showToast(res.message);
      await refreshNativeData();
    } finally {
      setIsWiping(false);
    }
  }, [showToast, refreshNativeData]);

  const handleAddProfile = useCallback(
    (profile: ContainerProfile) => {
      setState((prev) => ({
        ...prev,
        profiles: [profile, ...prev.profiles],
      }));
      appendEvent({
        type: 'settings_changed',
        title: `Nuevo contenedor: ${profile.name}`,
        detail: `${PLATFORM_PRESETS[profile.platform].name} · ${
          profile.mode === 'ephemeral' ? 'Efímero' : 'Persistente aislado'
        }`,
        profileId: profile.id,
      });
      showToast('Contenedor creado.');
    },
    [appendEvent, showToast]
  );

  const handleUpdateProfile = useCallback((updated: ContainerProfile) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
    }));
  }, []);

  const handleDeleteProfile = useCallback(
    (id: string) => {
      void wipeProfileStorage(id);
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.filter((p) => p.id !== id),
      }));
      showToast('Contenedor eliminado y purgado.');
    },
    [showToast]
  );

  const handleToggleChecklist = useCallback(
    (profileId: string, stepId: string) => {
      void triggerHaptic(ImpactStyle.Light);
      setState((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) => {
          if (p.id !== profileId) return p;
          const exists = p.checklistDoneIds.includes(stepId);
          return {
            ...p,
            checklistDoneIds: exists
              ? p.checklistDoneIds.filter((s) => s !== stepId)
              : [...p.checklistDoneIds, stepId],
          };
        }),
      }));
    },
    []
  );

  const handleRecordUrlClean = useCallback(
    (removedCount: number, host: string) => {
      setState((prev) => ({
        ...prev,
        localParamsStripped: prev.localParamsStripped + removedCount,
        localEvents: [
          {
            id: generateEventId(),
            timestamp: Date.now(),
            type: 'url_cleaned' as const,
            title:
              removedCount > 0
                ? `${removedCount} parámetro(s) eliminados`
                : 'URL verificada limpia',
            detail: host,
          },
          ...prev.localEvents,
        ].slice(0, 80),
      }));
    },
    []
  );

  const handleUpdateDefaults = useCallback((next: GlobalDefaults) => {
    setState((prev) => ({ ...prev, defaults: next }));
  }, []);

  const handleResetDefaults = useCallback(() => {
    setState((prev) => ({
      ...prev,
      defaults: { ...DEFAULT_GLOBAL_SETTINGS },
    }));
    showToast('Ajustes predeterminados restablecidos.');
  }, [showToast]);

  const combinedStats = useMemo<NativeSessionStats>(
    () => ({
      trackersBlocked: nativeStats.trackersBlocked,
      paramsStripped:
        nativeStats.paramsStripped + state.localParamsStripped,
      bytesWiped: Math.max(nativeStats.bytesWiped, state.localBytesWiped),
      sessionsLaunched: Math.max(
        nativeStats.sessionsLaunched,
        state.localSessionsLaunched
      ),
      recentEvents: nativeStats.recentEvents,
      blockedDomainsSample: nativeStats.blockedDomainsSample,
    }),
    [nativeStats, state]
  );

  const combinedEvents = useMemo(() => {
    const merged = [...nativeStats.recentEvents, ...state.localEvents];
    const seen = new Set<string>();
    return merged
      .filter((e) => {
        if (seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 60);
  }, [nativeStats.recentEvents, state.localEvents]);

  return (
    <div className="safe-app-shell">
      <main className="scroll-container">
        {activeTab === 'shield' && (
          <DashboardView
            defaults={state.defaults}
            env={env}
            stats={combinedStats}
            profiles={state.profiles}
            onRefreshEnv={() => {
              void refreshNativeData();
              showToast('Estado actualizado.');
            }}
            onQuickLaunch={(p) => void handleLaunchProfile(p)}
            onWipeAll={() => void handleWipeAll()}
            onNavigate={setActiveTab}
            isWiping={isWiping}
          />
        )}
        {activeTab === 'profiles' && (
          <ProfilesView
            profiles={state.profiles}
            defaults={state.defaults}
            onAddProfile={handleAddProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
            onLaunchProfile={(p) => void handleLaunchProfile(p)}
            onWipeProfile={(p) => void handleWipeProfile(p)}
            onNotify={showToast}
          />
        )}
        {activeTab === 'wizard' && (
          <WizardView
            profiles={state.profiles}
            env={env}
            onToggleChecklist={handleToggleChecklist}
            onRecordUrlClean={handleRecordUrlClean}
            onLaunchUrl={(u, plat) => void handleLaunchCustomUrl(u, plat)}
            onNotify={showToast}
          />
        )}
        {activeTab === 'audit' && (
          <AuditView
            events={combinedEvents}
            stats={combinedStats}
            env={env}
            onRefresh={() => void refreshNativeData()}
            onClearLog={() => {
              setState((prev) => ({ ...prev, localEvents: [] }));
              showToast('Historial local limpiado.');
            }}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsView
            defaults={state.defaults}
            env={env}
            onUpdateDefaults={handleUpdateDefaults}
            onWipeAll={() => void handleWipeAll()}
            onResetDefaults={handleResetDefaults}
            isWiping={isWiping}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-20 left-1/2 z-50 w-[90%] max-w-sm -translate-x-1/2 rounded-xl border border-emerald-500/35 bg-[#0D1A2B]/95 px-3.5 py-2.5 text-center text-[12px] font-medium text-emerald-100 shadow-xl backdrop-blur-md"
        >
          {toast}
        </div>
      )}

      <BottomNav
        activeTab={activeTab}
        onChange={(tab) => {
          void triggerHaptic(ImpactStyle.Light);
          setActiveTab(tab);
        }}
        profilesCount={state.profiles.length}
      />
    </div>
  );
}

export default App;
