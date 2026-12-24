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
import {
  type GuerrillaMailbox,
  type GuerrillaMessage,
  createVirginMailbox,
  destroyMailbox,
  fetchInboxMessages,
  loadMailbox,
} from './services/mailTm';
import {
  type IpCheckResult,
  evaluateIpTrafficLight,
  savePreviousIp,
} from './services/ipCheck';
import { generateEventId, generateProfileId } from './utils/generators';
import { PLATFORM_PRESETS } from './data/platforms';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './views/DashboardView';
import { MailView } from './views/MailView';
import { ProfilesView } from './views/ProfilesView';
import { WizardView } from './views/WizardView';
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

const INITIAL_IP: IpCheckResult = {
  status: 'loading',
  currentIp: null,
  previousIp: null,
  checkedAt: 0,
  message: 'Consultando IP pública actual…',
};

const REFRESH_INTERVAL_SEC = 8;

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

  // Module 1: Guerrilla Mail Virgin Mailbox
  const [mailbox, setMailbox] = useState<GuerrillaMailbox | null>(null);
  const [messages, setMessages] = useState<GuerrillaMessage[]>([]);
  const [isCreatingMail, setIsCreatingMail] = useState(false);
  const [isRefreshingMail, setIsRefreshingMail] = useState(false);
  const [isDestroying, setIsDestroying] = useState(false);
  const [mailError, setMailError] = useState<string | null>(null);
  const [secondsToRefresh, setSecondsToRefresh] = useState(REFRESH_INTERVAL_SEC);
  const lastAnnouncedOtpRef = useRef<string | null>(null);

  // Module 2: IP Anti-Tracking Traffic Light
  const [ipResult, setIpResult] = useState<IpCheckResult>(INITIAL_IP);

  const latestOtp = useMemo(() => {
    for (const m of messages) {
      if (m.otpCode) return m.otpCode;
    }
    return null;
  }, [messages]);

  const unreadCount = useMemo(
    () => messages.filter((m) => !m.seen).length,
    [messages]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const appendEvent = useCallback(
    (event: Omit<AuditEvent, 'id' | 'timestamp'>) => {
      setState((prev) => ({
        ...prev,
        localEvents: [
          { ...event, id: generateEventId(), timestamp: Date.now() },
          ...prev.localEvents,
        ].slice(0, 80),
      }));
    },
    []
  );

  const refreshNativeData = useCallback(async () => {
    const [nextEnv, nextStats] = await Promise.all([
      getEnvironmentStatus(),
      getNativeSessionStats(),
    ]);
    setEnv(nextEnv);
    if (nextStats) setNativeStats(nextStats);
  }, []);

  const refreshIp = useCallback(async () => {
    setIpResult((prev) => ({ ...prev, status: 'loading' }));
    const res = await evaluateIpTrafficLight();
    setIpResult(res);
  }, []);

  const refreshInbox = useCallback(
    async (targetMailbox?: GuerrillaMailbox | null) => {
      const box = targetMailbox ?? mailbox;
      if (!box) return;
      setIsRefreshingMail(true);
      setMailError(null);
      try {
        const list = await fetchInboxMessages(box);
        setMessages(list);
        const firstOtp = list.find((m) => m.otpCode)?.otpCode ?? null;
        if (firstOtp && firstOtp !== lastAnnouncedOtpRef.current) {
          lastAnnouncedOtpRef.current = firstOtp;
          void triggerHaptic(ImpactStyle.Heavy);
          showToast(`Nuevo código OTP detectado: ${firstOtp}`);
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'MAILBOX_EXPIRED') {
          setMailError(
            'La sesión del buzón expiró en Guerrilla Mail. Destruye y genera uno nuevo.'
          );
        } else {
          setMailError(
            'No se pudo actualizar la bandeja. Reintentando automáticamente.'
          );
        }
      } finally {
        setIsRefreshingMail(false);
        setSecondsToRefresh(REFRESH_INTERVAL_SEC);
      }
    },
    [mailbox, showToast]
  );

  const handleCreateMailbox = useCallback(async () => {
    setIsCreatingMail(true);
    setMailError(null);
    void triggerHaptic(ImpactStyle.Medium);
    try {
      const created = await createVirginMailbox();
      setMailbox(created);
      setMessages([]);
      lastAnnouncedOtpRef.current = null;
      setSecondsToRefresh(REFRESH_INTERVAL_SEC);
      appendEvent({
        type: 'mailbox_created',
        title: 'Correo virgen generado',
        detail: created.address,
      });
      showToast('Correo virgen listo para usar.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al conectar con Guerrilla Mail.';
      setMailError(msg);
      showToast(msg);
    } finally {
      setIsCreatingMail(false);
    }
  }, [appendEvent, showToast]);

  const handleDestroyAndReset = useCallback(async () => {
    setIsDestroying(true);
    void triggerHaptic(ImpactStyle.Heavy);
    try {
      // Save current IP so the traffic light immediately warns if unchanged
      if (ipResult.currentIp) {
        await savePreviousIp(ipResult.currentIp);
      }
      const oldAddr = mailbox?.address ?? 'sin buzón';
      const del = await destroyMailbox(mailbox);
      setMailbox(null);
      setMessages([]);
      lastAnnouncedOtpRef.current = null;
      setMailError(null);

      // Deep native storage wipe
      await wipeAllStorage();

      appendEvent({
        type: 'identity_destroyed',
        title: 'Identidad destruida y purgada',
        detail: `${oldAddr} (${del.deletedRemote ? 'eliminado en Guerrilla Mail' : 'limpiado local'})`,
      });

      await Promise.all([refreshNativeData(), refreshIp()]);
      showToast('Identidad destruida. Purga total completada.');
    } finally {
      setIsDestroying(false);
    }
  }, [ipResult.currentIp, mailbox, appendEvent, refreshNativeData, refreshIp, showToast]);

  // Initial load
  useEffect(() => {
    void configureNativeBars();
    void loadAppState().then((saved) => {
      setState(saved);
      setLoaded(true);
    });
    void loadMailbox().then((savedBox) => {
      if (savedBox) {
        setMailbox(savedBox);
        void refreshInbox(savedBox);
      }
    });
    void refreshNativeData();
    void refreshIp();
    const unsubscribe = onAppResume(() => {
      void refreshNativeData();
      void refreshIp();
    });
    return () => {
      unsubscribe();
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  // Save app state on changes
  useEffect(() => {
    if (!loaded) return;
    void saveAppState(state);
  }, [state, loaded]);

  // 8-second real-time Guerrilla Mail inbox auto-refresh
  useEffect(() => {
    if (!mailbox) {
      setSecondsToRefresh(REFRESH_INTERVAL_SEC);
      return;
    }
    const tick = window.setInterval(() => {
      setSecondsToRefresh((prev) => {
        if (prev <= 1) {
          void refreshInbox(mailbox);
          return REFRESH_INTERVAL_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(tick);
  }, [mailbox, refreshInbox]);

  const handleLaunchProfile = useCallback(
    async (profile?: ContainerProfile, cleanBeforeLaunch = true) => {
      void triggerHaptic(ImpactStyle.Medium);
      const targetProfile: ContainerProfile = profile ?? {
        id: generateProfileId('ef'),
        name: 'Sesión Efímera Rápida',
        platform: 'custom',
        url: 'https://duckduckgo.com/',
        mode: 'ephemeral',
        aliasNote: mailbox?.address ?? '',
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
        state.defaults.customBlockedDomains,
        {
          mailbox,
          latestOtp,
          cleanBeforeLaunch,
        }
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
    [state.defaults, mailbox, latestOtp, showToast, refreshNativeData]
  );

  const handleQuickLaunchPlatform = useCallback(
    async (platform: PlatformId) => {
      const existing = state.profiles.find((p) => p.platform === platform);
      if (existing) {
        // Un perfil aislado/persistente no se limpia al abrir para que la sesión
        // (cookies, cuenta iniciada) se mantenga. Solo los efímeros se limpian.
        await handleLaunchProfile(existing, existing.mode === 'ephemeral');
        return;
      }
      const preset = PLATFORM_PRESETS[platform];
      const tempProfile: ContainerProfile = {
        id: generateProfileId(platform.slice(0, 2)),
        name: `${preset.name} Limpio`,
        platform,
        url: preset.signupUrl,
        mode: 'ephemeral',
        aliasNote: mailbox?.address ?? '',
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
          userAgentPreset: 'random',
          enableJavascript: true,
        },
      };
      await handleLaunchProfile(tempProfile, tempProfile.mode === 'ephemeral');
    },
    [state.profiles, state.defaults, mailbox, handleLaunchProfile]
  );

  const handleLaunchCustomUrl = useCallback(
    async (url: string, platform: PlatformId) => {
      const tempProfile: ContainerProfile = {
        id: generateProfileId('url'),
        name: `${PLATFORM_PRESETS[platform].name} Limpio`,
        platform,
        url,
        mode: 'ephemeral',
        aliasNote: mailbox?.address ?? '',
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
          userAgentPreset: 'random',
          enableJavascript: true,
        },
      };
      await handleLaunchProfile(tempProfile, tempProfile.mode === 'ephemeral');
    },
    [state.defaults, mailbox, handleLaunchProfile]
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
      paramsStripped: nativeStats.paramsStripped + state.localParamsStripped,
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

  return (
    <div className="safe-app-shell">
      <main className="scroll-container">
        {activeTab === 'shield' && (
          <DashboardView
            defaults={state.defaults}
            env={env}
            stats={combinedStats}
            profiles={state.profiles}
            ipResult={ipResult}
            mailbox={mailbox}
            latestOtp={latestOtp}
            isCreatingMail={isCreatingMail}
            isDestroying={isDestroying}
            onRefreshIp={() => void refreshIp()}
            onCreateMailbox={() => void handleCreateMailbox()}
            onDestroyAndReset={() => void handleDestroyAndReset()}
            onQuickLaunchPlatform={(plat) => void handleQuickLaunchPlatform(plat)}
            onNavigate={setActiveTab}
            onNotify={showToast}
          />
        )}
        {activeTab === 'mail' && (
          <MailView
            mailbox={mailbox}
            messages={messages}
            latestOtp={latestOtp}
            secondsToRefresh={secondsToRefresh}
            isCreating={isCreatingMail}
            isRefreshing={isRefreshingMail}
            isDestroying={isDestroying}
            mailError={mailError}
            onCreateMailbox={() => void handleCreateMailbox()}
            onRefreshInbox={() => void refreshInbox(mailbox)}
            onDestroyAndReset={() => void handleDestroyAndReset()}
            onNotify={showToast}
          />
        )}
        {activeTab === 'profiles' && (
          <ProfilesView
            profiles={state.profiles}
            defaults={state.defaults}
            onAddProfile={handleAddProfile}
            onUpdateProfile={handleUpdateProfile}
            onDeleteProfile={handleDeleteProfile}
            onLaunchProfile={(p) => void handleLaunchProfile(p, p.mode === 'ephemeral')}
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
          className="pointer-events-none fixed bottom-[calc(5rem+var(--safe-bottom))] left-1/2 z-50 w-[90%] max-w-sm -translate-x-1/2 rounded-xl border border-emerald-500/40 bg-[#0D161E]/96 px-3.5 py-2.5 text-center text-[12px] font-medium text-emerald-100 shadow-xl backdrop-blur-md"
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
        hasOtp={Boolean(latestOtp)}
        unreadCount={unreadCount}
      />
    </div>
  );
}

export default App;
