import type { GlobalDefaults, NativeEnvironmentStatus } from '../types';

export interface ScoreFactor {
  id: string;
  label: string;
  points: number;
  maxPoints: number;
  active: boolean;
  hint: string;
}

export interface PrivacyScoreResult {
  score: number;
  label: string;
  color: string;
  factors: ScoreFactor[];
}

export function computePrivacyScore(
  defaults: GlobalDefaults,
  env: NativeEnvironmentStatus
): PrivacyScoreResult {
  const factors: ScoreFactor[] = [
    {
      id: 'isolation',
      label: 'Aislamiento de proceso WebView',
      points: env.supportsMultiProcess ? 20 : env.isNative ? 14 : 10,
      maxPoints: 20,
      active: env.supportsMultiProcess || env.isNative,
      hint: env.supportsMultiProcess
        ? 'Directorios independientes por perfil activos (Android 9+).'
        : env.isNative
          ? 'Aislamiento lógico + purga de cookies/almacenamiento.'
          : 'Vista previa web; la app Android activa proceso aislado.',
    },
    {
      id: 'trackers',
      label: 'Escudo anti-rastreadores',
      points: defaults.blockTrackers ? 18 : 0,
      maxPoints: 18,
      active: defaults.blockTrackers,
      hint: defaults.blockTrackers
        ? 'Bloqueo nativo de analítica, píxeles y telemetría.'
        : 'Activa el bloqueo de rastreadores en Ajustes.',
    },
    {
      id: 'cookies',
      label: 'Cookies de terceros bloqueadas',
      points: defaults.blockThirdPartyCookies ? 14 : 0,
      maxPoints: 14,
      active: defaults.blockThirdPartyCookies,
      hint: defaults.blockThirdPartyCookies
        ? 'Impide correlación entre dominios y redes.'
        : 'Desactívalas para evitar seguimiento cruzado.',
    },
    {
      id: 'url_clean',
      label: 'Limpieza de parámetros URL',
      points: defaults.stripUrlParams ? 10 : 0,
      maxPoints: 10,
      active: defaults.stripUrlParams,
      hint: 'Elimina fbclid, igshid, ttclid y utm_* automáticamente.',
    },
    {
      id: 'vpn',
      label: 'Red protegida (VPN o datos móviles)',
      points: env.isVpnActive ? 16 : env.networkType === 'CELLULAR' ? 11 : 0,
      maxPoints: 16,
      active: env.isVpnActive || env.networkType === 'CELLULAR',
      hint: env.isVpnActive
        ? 'Túnel VPN activo detectado en el sistema.'
        : env.networkType === 'CELLULAR'
          ? 'Datos móviles detectados (mejor rotación que Wi-Fi fija).'
          : 'Conectado por Wi-Fi sin VPN detectada.',
    },
    {
      id: 'dns',
      label: 'DNS Privado (DoT)',
      points: env.privateDnsActive ? 8 : 0,
      maxPoints: 8,
      active: env.privateDnsActive,
      hint: env.privateDnsActive
        ? `Cifrado activo${env.privateDnsServer ? ` (${env.privateDnsServer})` : ''}.`
        : 'Activa DNS Privado en Ajustes de Android.',
    },
    {
      id: 'geo_webrtc',
      label: 'Geolocalización off + WebRTC reducido',
      points:
        (defaults.disableGeolocation ? 4 : 0) + (defaults.reduceWebRtc ? 4 : 0),
      maxPoints: 8,
      active: defaults.disableGeolocation && defaults.reduceWebRtc,
      hint: 'Evita fugas de ubicación precisa y exposición WebRTC.',
    },
    {
      id: 'dnt_ephemeral',
      label: 'DNT/GPC + Purga automática',
      points:
        (defaults.sendDntGpc ? 3 : 0) + (defaults.autoWipeOnClose ? 3 : 0),
      maxPoints: 6,
      active: defaults.sendDntGpc && defaults.autoWipeOnClose,
      hint: 'Cabeceras de privacidad y borrado al cerrar contenedor.',
    },
  ];

  const total = factors.reduce((acc, f) => acc + f.points, 0);
  const max = factors.reduce((acc, f) => acc + f.maxPoints, 0);
  const score = Math.round((total / max) * 100);

  if (score >= 90) {
    return {
      score,
      label: 'Protección Óptima',
      color: '#10B981',
      factors,
    };
  }
  if (score >= 72) {
    return {
      score,
      label: 'Protección Alta',
      color: '#06B6D4',
      factors,
    };
  }
  if (score >= 50) {
    return {
      score,
      label: 'Protección Media',
      color: '#F59E0B',
      factors,
    };
  }
  return {
    score,
    label: 'Exposición Elevada',
    color: '#EF4444',
    factors,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return 'Nunca';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 10) return 'Ahora';
  if (diffSec < 60) return `Hace ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Hace ${diffDays} d`;
}
