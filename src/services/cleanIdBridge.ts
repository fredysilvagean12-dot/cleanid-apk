import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Clipboard } from '@capacitor/clipboard';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import type {
  ContainerProfile,
  NativeEnvironmentStatus,
  NativeSessionStats,
} from '../types';
import {
  USER_AGENT_PRESETS,
  pickRandomMobileUserAgent,
} from '../data/platforms';
import { sanitizeUrl } from '../utils/urlSanitizer';
import type { GuerrillaMailbox } from './mailTm';

export interface LaunchBrowserOptions {
  url: string;
  profileId: string;
  profileName: string;
  platform: string;
  userAgent: string;
  blockTrackers: boolean;
  blockThirdPartyCookies: boolean;
  stripUrlParams: boolean;
  sendDntGpc: boolean;
  disableGeolocation: boolean;
  reduceWebRtc: boolean;
  shieldLevel: 'balanced' | 'strict';
  enableJavascript: boolean;
  ephemeral: boolean;
  customBlockedDomains: string[];
  cleanBeforeLaunch: boolean;
  mailAddress: string;
  mailToken: string;
  latestOtp: string;
}

export interface WipeResult {
  success: boolean;
  bytesFreed: number;
  itemsWiped: number;
  message: string;
}

export interface CleanIdPrivacyPluginInterface {
  getEnvironmentStatus(): Promise<NativeEnvironmentStatus>;
  getSessionStats(): Promise<NativeSessionStats>;
  launchIsolatedBrowser(
    options: LaunchBrowserOptions
  ): Promise<{ launched: boolean; sessionSuffix: string }>;
  wipeSessionData(options: { profileId: string }): Promise<WipeResult>;
  wipeAllData(): Promise<WipeResult>;
  openSystemSettings(options: {
    target: 'vpn' | 'dns' | 'network' | 'location' | 'app_info';
  }): Promise<{ opened: boolean }>;
  stripTrackingParams(options: {
    url: string;
  }): Promise<{ cleanUrl: string; removedParams: string[] }>;
}

const CleanIdPrivacy = registerPlugin<CleanIdPrivacyPluginInterface>(
  'CleanIdPrivacy'
);

export const isNativeAndroid = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export async function configureNativeBars(): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#0B0F14' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Native MainActivity already enforces visible bars + WindowInsets
  }
}

export function onAppResume(callback: () => void): () => void {
  if (!Capacitor.isNativePlatform()) {
    const handler = () => {
      if (document.visibilityState === 'visible') callback();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }
  const listenerPromise = App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) callback();
  });
  return () => {
    void listenerPromise.then((h) => h.remove());
  };
}

export async function triggerHaptic(
  style: ImpactStyle = ImpactStyle.Light
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({ style });
  } catch {
    // Ignore unsupported devices
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Clipboard.write({ string: text });
      return true;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function getEnvironmentStatus(): Promise<NativeEnvironmentStatus> {
  if (isNativeAndroid()) {
    try {
      return await CleanIdPrivacy.getEnvironmentStatus();
    } catch {
      // Fallback below
    }
  }
  return {
    isNative: false,
    platform: 'web-preview',
    androidVersion: 'Vista previa web',
    apiLevel: 0,
    networkType: navigator.onLine ? 'WIFI' : 'NONE',
    isVpnActive: false,
    privateDnsActive: false,
    privateDnsServer: '',
    locale: navigator.language || 'es-ES',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    webViewVersion: 'Navegador local',
    supportsMultiProcess: false,
    cacheBytes: 0,
    isolatedDirsCount: 0,
    activeSessionSuffix: 'preview',
    screenDensity: window.devicePixelRatio || 1,
  };
}

export async function getNativeSessionStats(): Promise<NativeSessionStats | null> {
  if (!isNativeAndroid()) return null;
  try {
    return await CleanIdPrivacy.getSessionStats();
  } catch {
    return null;
  }
}

export async function launchProfileContainer(
  profile: ContainerProfile,
  customBlockedDomains: string[],
  options?: {
    mailbox?: GuerrillaMailbox | null;
    latestOtp?: string | null;
    cleanBeforeLaunch?: boolean;
  }
): Promise<{ ok: boolean; message: string; cleanUrl: string; userAgent: string }> {
  const sanitized = profile.settings.stripUrlParams
    ? sanitizeUrl(profile.url)
    : { cleanUrl: profile.url, removedParams: [], valid: true };
  const targetUrl = sanitized.cleanUrl || profile.url;
  const userAgent =
    profile.settings.userAgentPreset === 'random'
      ? pickRandomMobileUserAgent()
      : USER_AGENT_PRESETS[profile.settings.userAgentPreset]?.value ?? '';

  if (isNativeAndroid()) {
    try {
      const res = await CleanIdPrivacy.launchIsolatedBrowser({
        url: targetUrl,
        profileId: profile.id,
        profileName: profile.name,
        platform: profile.platform,
        userAgent,
        blockTrackers: profile.settings.blockTrackers,
        blockThirdPartyCookies: profile.settings.blockThirdPartyCookies,
        stripUrlParams: profile.settings.stripUrlParams,
        sendDntGpc: profile.settings.sendDntGpc,
        disableGeolocation: profile.settings.disableGeolocation,
        reduceWebRtc: profile.settings.reduceWebRtc,
        shieldLevel: profile.settings.shieldLevel,
        enableJavascript: profile.settings.enableJavascript,
        ephemeral: profile.mode === 'ephemeral',
        customBlockedDomains,
        cleanBeforeLaunch: options?.cleanBeforeLaunch ?? profile.mode === 'ephemeral',
        mailAddress: options?.mailbox?.address ?? '',
        mailToken: options?.mailbox?.sidToken ?? '',
        latestOtp: options?.latestOtp ?? '',
      });
      return {
        ok: res.launched,
        message: `Contenedor "${res.sessionSuffix}" iniciado con UA rotado y limpieza previa.`,
        cleanUrl: targetUrl,
        userAgent,
      };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar el contenedor aislado.',
        cleanUrl: targetUrl,
        userAgent,
      };
    }
  }

  return {
    ok: true,
    message:
      'Modo vista previa web: instala el APK en Android para abrir el WebView aislado nativo.',
    cleanUrl: targetUrl,
    userAgent,
  };
}

export async function wipeProfileStorage(
  profileId: string
): Promise<WipeResult> {
  if (isNativeAndroid()) {
    try {
      return await CleanIdPrivacy.wipeSessionData({ profileId });
    } catch (err) {
      return {
        success: false,
        bytesFreed: 0,
        itemsWiped: 0,
        message:
          err instanceof Error ? err.message : 'Error al purgar el perfil.',
      };
    }
  }
  return {
    success: true,
    bytesFreed: 0,
    itemsWiped: 1,
    message: 'Simulación web: almacenamiento del perfil marcado como limpio.',
  };
}

export async function wipeAllStorage(): Promise<WipeResult> {
  if (isNativeAndroid()) {
    try {
      return await CleanIdPrivacy.wipeAllData();
    } catch (err) {
      return {
        success: false,
        bytesFreed: 0,
        itemsWiped: 0,
        message:
          err instanceof Error ? err.message : 'Error en purga total nativa.',
      };
    }
  }
  return {
    success: true,
    bytesFreed: 0,
    itemsWiped: 1,
    message: 'Simulación web: cookies, caché y registros locales purgados.',
  };
}

export async function openAndroidSettings(
  target: 'vpn' | 'dns' | 'network' | 'location' | 'app_info'
): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  try {
    const res = await CleanIdPrivacy.openSystemSettings({ target });
    return res.opened;
  } catch {
    return false;
  }
}

export async function checkPublicIp(): Promise<{
  ok: boolean;
  ip?: string;
  error?: string;
}> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch('https://api.ipify.org?format=json', {
      signal: controller.signal,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { ip?: string };
    if (!data.ip) throw new Error('Respuesta sin IP');
    return { ok: true, ip: data.ip };
  } catch {
    return {
      ok: false,
      error: 'Sin conexión o bloqueado por VPN/red.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
