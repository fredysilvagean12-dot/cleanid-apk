import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';
import type { AppState, ContainerProfile, GlobalDefaults } from '../types';
import { PLATFORM_PRESETS } from '../data/platforms';
import { generateProfileId } from '../utils/generators';

const STORAGE_KEY = 'cleanid_state_v1';

export const DEFAULT_GLOBAL_SETTINGS: GlobalDefaults = {
  mode: 'ephemeral',
  shieldLevel: 'balanced',
  blockTrackers: true,
  blockThirdPartyCookies: true,
  stripUrlParams: true,
  sendDntGpc: true,
  disableGeolocation: true,
  reduceWebRtc: true,
  userAgentPreset: 'chrome',
  autoWipeOnClose: true,
  customBlockedDomains: [],
};

export function createStarterProfiles(
  defaults: GlobalDefaults
): ContainerProfile[] {
  const now = Date.now();
  const starterPlatforms = ['tiktok', 'instagram', 'x', 'discord'] as const;
  return starterPlatforms.map((platform, idx) => {
    const preset = PLATFORM_PRESETS[platform];
    return {
      id: generateProfileId(platform.slice(0, 2)),
      name: `${preset.name} Limpio`,
      platform,
      url: preset.signupUrl,
      mode: defaults.mode,
      aliasNote: '',
      usernameNote: '',
      createdAt: now - (starterPlatforms.length - idx) * 60000,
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
        userAgentPreset: defaults.userAgentPreset,
        enableJavascript: true,
      },
    };
  });
}

export function createInitialState(): AppState {
  return {
    profiles: createStarterProfiles(DEFAULT_GLOBAL_SETTINGS),
    defaults: { ...DEFAULT_GLOBAL_SETTINGS },
    localEvents: [],
    localParamsStripped: 0,
    localBytesWiped: 0,
    localSessionsLaunched: 0,
  };
}

export async function loadAppState(): Promise<AppState> {
  try {
    let raw: string | null = null;
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: STORAGE_KEY });
      raw = value;
    } else {
      raw = localStorage.getItem(STORAGE_KEY);
    }

    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults: GlobalDefaults = {
      ...DEFAULT_GLOBAL_SETTINGS,
      ...(parsed.defaults ?? {}),
      customBlockedDomains: Array.isArray(parsed.defaults?.customBlockedDomains)
        ? parsed.defaults.customBlockedDomains
        : [],
    };
    const profiles = Array.isArray(parsed.profiles) ? parsed.profiles : [];
    return {
      profiles,
      defaults,
      localEvents: Array.isArray(parsed.localEvents)
        ? parsed.localEvents.slice(0, 80)
        : [],
      localParamsStripped:
        typeof parsed.localParamsStripped === 'number'
          ? parsed.localParamsStripped
          : 0,
      localBytesWiped:
        typeof parsed.localBytesWiped === 'number' ? parsed.localBytesWiped : 0,
      localSessionsLaunched:
        typeof parsed.localSessionsLaunched === 'number'
          ? parsed.localSessionsLaunched
          : 0,
    };
  } catch {
    return createInitialState();
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  try {
    const serialized = JSON.stringify({
      ...state,
      localEvents: state.localEvents.slice(0, 80),
    });
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: STORAGE_KEY, value: serialized });
    } else {
      localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    // Non-fatal persistence error
  }
}
