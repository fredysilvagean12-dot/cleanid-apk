export type PlatformId =
  | 'tiktok'
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'discord'
  | 'reddit'
  | 'custom';

export type SessionMode = 'ephemeral' | 'isolated';

export type UserAgentPreset = 'chrome' | 'firefox' | 'edge' | 'random' | 'system';

export type ShieldLevel = 'balanced' | 'strict';

export interface ProfileSettings {
  blockTrackers: boolean;
  blockThirdPartyCookies: boolean;
  stripUrlParams: boolean;
  sendDntGpc: boolean;
  disableGeolocation: boolean;
  reduceWebRtc: boolean;
  shieldLevel: ShieldLevel;
  userAgentPreset: UserAgentPreset;
  enableJavascript: boolean;
}

export interface ContainerProfile {
  id: string;
  name: string;
  platform: PlatformId;
  url: string;
  mode: SessionMode;
  aliasNote: string;
  usernameNote: string;
  createdAt: number;
  lastUsedAt?: number;
  lastWipedAt?: number;
  sessionsCount: number;
  checklistDoneIds: string[];
  settings: ProfileSettings;
}

export interface AuditEvent {
  id: string;
  timestamp: number;
  type:
    | 'tracker_blocked'
    | 'param_stripped'
    | 'session_started'
    | 'session_wiped'
    | 'all_wiped'
    | 'url_cleaned'
    | 'settings_changed'
    | 'mailbox_created'
    | 'identity_destroyed';
  title: string;
  detail: string;
  profileId?: string;
}

export interface NativeEnvironmentStatus {
  isNative: boolean;
  platform: string;
  androidVersion: string;
  apiLevel: number;
  networkType: 'WIFI' | 'CELLULAR' | 'ETHERNET' | 'VPN' | 'NONE' | 'UNKNOWN';
  isVpnActive: boolean;
  privateDnsActive: boolean;
  privateDnsServer: string;
  locale: string;
  timezone: string;
  webViewVersion: string;
  supportsMultiProcess: boolean;
  cacheBytes: number;
  isolatedDirsCount: number;
  activeSessionSuffix: string;
  screenDensity: number;
}

export interface NativeSessionStats {
  trackersBlocked: number;
  paramsStripped: number;
  bytesWiped: number;
  sessionsLaunched: number;
  recentEvents: AuditEvent[];
  blockedDomainsSample: { domain: string; count: number; lastSeen: number }[];
}

export interface GlobalDefaults {
  mode: SessionMode;
  shieldLevel: ShieldLevel;
  blockTrackers: boolean;
  blockThirdPartyCookies: boolean;
  stripUrlParams: boolean;
  sendDntGpc: boolean;
  disableGeolocation: boolean;
  reduceWebRtc: boolean;
  userAgentPreset: UserAgentPreset;
  autoWipeOnClose: boolean;
  customBlockedDomains: string[];
}

export interface AppState {
  profiles: ContainerProfile[];
  defaults: GlobalDefaults;
  localEvents: AuditEvent[];
  localParamsStripped: number;
  localBytesWiped: number;
  localSessionsLaunched: number;
}

export type TabId = 'shield' | 'mail' | 'profiles' | 'wizard' | 'settings';
