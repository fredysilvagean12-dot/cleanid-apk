import type { PlatformId, UserAgentPreset } from '../types';

export interface PlatformPreset {
  id: PlatformId;
  name: string;
  shortLabel: string;
  signupUrl: string;
  accent: string;
  badgeBg: string;
  tips: string[];
  trackerRiskNotes: string;
}

export const PLATFORM_PRESETS: Record<PlatformId, PlatformPreset> = {
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    shortLabel: 'TT',
    signupUrl: 'https://www.tiktok.com/signup',
    accent: '#22D3EE',
    badgeBg: 'rgba(34, 211, 238, 0.14)',
    tips: [
      'Usa una red diferente (datos móviles o VPN confiable) si creaste otra cuenta recientemente.',
      'Regístrate desde el navegador aislado en lugar de la app nativa para evitar compartir identificadores del dispositivo.',
      'No sincronices contactos ni vincules teléfono/correo reciclado.',
      'Completa el registro con un alias de correo único y contraseña distinta.',
    ],
    trackerRiskNotes: 'Alto uso de telemetría de dispositivo, píxeles y parámetros ttclid/share.',
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    shortLabel: 'IG',
    signupUrl: 'https://www.instagram.com/accounts/emailsignup/',
    accent: '#F472B6',
    badgeBg: 'rgba(244, 114, 182, 0.14)',
    tips: [
      'Evita abrir enlaces con ?igsh= o ?igshid= desde otras apps antes del registro.',
      'Mantén bloqueadas cookies de terceros para aislar sesiones de Meta.',
      'No uses "Continuar con Facebook" ni vincules el Centro de cuentas si buscas separación.',
      'Desactiva sugerencias y sincronización de libreta de contactos al finalizar.',
    ],
    trackerRiskNotes: 'Correlación cruzada frecuente con Meta Pixel, Facebook Login e igshid.',
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    shortLabel: 'FB',
    signupUrl: 'https://m.facebook.com/reg/',
    accent: '#60A5FA',
    badgeBg: 'rgba(96, 165, 250, 0.14)',
    tips: [
      'Elimina siempre parámetros fbclid de enlaces compartidos antes de abrirlos.',
      'Usa un contenedor efímero o exclusivo para evitar cookies c_user / datr compartidas.',
      'Verifica que DNS Privado esté activo para reducir fugas de consultas de dominio.',
      'Configura privacidad de correo/teléfono en "Solo yo" tras crear la cuenta.',
    ],
    trackerRiskNotes: 'Amplia red de rastreo mediante cookies de terceros, fbevents y fbclid.',
  },
  x: {
    id: 'x',
    name: 'X (Twitter)',
    shortLabel: 'X',
    signupUrl: 'https://x.com/i/flow/signup',
    accent: '#E2E8F0',
    badgeBg: 'rgba(226, 232, 240, 0.12)',
    tips: [
      'Mantén el modo equilibrado si algún flujo de verificación lo requiere.',
      'Usa un alias de correo dedicado y activa autenticación en dos pasos (TOTP).',
      'Evita importar tu agenda y revisa la sección "Privacidad y seguridad → Descubribilidad".',
      'Limpia el contenedor al terminar si vas a gestionar otra cuenta.',
    ],
    trackerRiskNotes: 'Rastreadores de anuncios (ads-twitter), analítica y parámetros ref_src/twclid.',
  },
  discord: {
    id: 'discord',
    name: 'Discord',
    shortLabel: 'DC',
    signupUrl: 'https://discord.com/register',
    accent: '#818CF8',
    badgeBg: 'rgba(129, 140, 248, 0.16)',
    tips: [
      'No abras invitaciones con rastreo previo desde sesiones vinculadas.',
      'En Ajustes de usuario → Privacidad y seguridad, desactiva "Usar datos para personalizar".',
      'Guarda un alias único y contraseña robusta en tu gestor de contraseñas.',
      'Evita conectar Spotify/Steam/GitHub si no deseas correlación de identidad.',
    ],
    trackerRiskNotes: 'Telemetría de uso (Sentry/analítica) y correlación por conexiones externas.',
  },
  reddit: {
    id: 'reddit',
    name: 'Reddit',
    shortLabel: 'RD',
    signupUrl: 'https://www.reddit.com/register/',
    accent: '#FB923C',
    badgeBg: 'rgba(251, 146, 60, 0.14)',
    tips: [
      'Evita registrarte mediante "Continuar con Google/Apple" para mantener independencia.',
      'Usa un contenedor dedicado y limpia rastreadores antes de iniciar.',
      'Revisa las preferencias de personalización publicitaria tras el registro.',
      'Mantén el correo verificado pero separado de tus otras cuentas personales.',
    ],
    trackerRiskNotes: 'Píxeles publicitarios y parámetros de referencia en enlaces compartidos.',
  },
  custom: {
    id: 'custom',
    name: 'Web Personalizada',
    shortLabel: 'WEB',
    signupUrl: 'https://duckduckgo.com/',
    accent: '#10B981',
    badgeBg: 'rgba(16, 185, 129, 0.14)',
    tips: [
      'Configura una URL HTTPS válida para habilitar conexión cifrada estricta.',
      'Usa modo Efímero para registros de un solo uso o pruebas limpias.',
      'Activa el bloqueo de cookies de terceros y parámetros de rastreo.',
      'Purga el contenedor al cerrar si deseas cero residuos locales.',
    ],
    trackerRiskNotes: 'Aislamiento completo por contenedor con limpieza de parámetros URL.',
  },
};

export const MOBILE_USER_AGENT_POOL: string[] = [
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.107 Mobile Safari/537.36',
  'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  'Mozilla/5.0 (Linux; Android 13; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.6668.100 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.2903.87',
  'Mozilla/5.0 (Linux; Android 14; OnePlus 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.6834.79 Mobile Safari/537.36',
];

export function pickRandomMobileUserAgent(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return MOBILE_USER_AGENT_POOL[arr[0] % MOBILE_USER_AGENT_POOL.length];
}

export const USER_AGENT_PRESETS: Record<
  UserAgentPreset,
  { label: string; short: string; value: string }
> = {
  random: {
    label: 'Rotación aleatoria móvil',
    short: 'Aleatoria',
    value: '',
  },
  chrome: {
    label: 'Chrome Android (Estándar)',
    short: 'Chrome',
    value:
      'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36',
  },
  firefox: {
    label: 'Firefox Mobile (Privacidad)',
    short: 'Firefox',
    value:
      'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  },
  edge: {
    label: 'Edge Android',
    short: 'Edge',
    value:
      'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 EdgA/131.0.2903.87',
  },
  system: {
    label: 'WebView del Sistema (Nativo)',
    short: 'Sistema',
    value: '',
  },
};

export interface HygieneStep {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  weight: number;
  autoCheckKey?: 'vpnOrCellular' | 'privateDns' | 'aliasSet' | 'isolatedMode' | 'wipedRecent';
}

export const HYGIENE_CHECKLIST: HygieneStep[] = [
  {
    id: 'network_clean',
    title: 'Red fresca o VPN verificada',
    subtitle: 'Evita reutilizar la misma IP de registros anteriores.',
    detail:
      'Cambia temporalmente a Datos móviles (modo avión 10 s y reconectar) o activa una VPN de confianza antes de empezar.',
    weight: 22,
    autoCheckKey: 'vpnOrCellular',
  },
  {
    id: 'dns_private',
    title: 'DNS Privado cifrado (DoT)',
    subtitle: 'Evita fugas y filtrado de consultas en la red local.',
    detail:
      'Configura DNS Privado en Android (por ejemplo dns.quad9.net, one.one.one.one o dns.adguard-dns.com).',
    weight: 12,
    autoCheckKey: 'privateDns',
  },
  {
    id: 'wipe_previous',
    title: 'Limpieza previa de sesión',
    subtitle: 'Cero cookies, caché ni IndexedDB heredados.',
    detail:
      'Ejecuta una purga del contenedor antes de abrir el registro para garantizar almacenamiento completamente virgen.',
    weight: 18,
    autoCheckKey: 'wipedRecent',
  },
  {
    id: 'unique_alias',
    title: 'Alias de correo exclusivo',
    subtitle: 'No recicles correos vinculados a cuentas antiguas.',
    detail:
      'Usa un alias dedicado (DuckDuckGo Email, Proton Pass, SimpleLogin o Firefox Relay) y anótalo solo como referencia local.',
    weight: 16,
    autoCheckKey: 'aliasSet',
  },
  {
    id: 'clean_url',
    title: 'Enlace sin rastreadores',
    subtitle: 'Elimina fbclid, igshid, ttclid y utm_*.',
    detail:
      'No entres desde enlaces de invitaciones sucios. Usa el limpiador de CleanID o abre directamente la URL oficial de registro.',
    weight: 10,
  },
  {
    id: 'container_launch',
    title: 'Registro en contenedor aislado',
    subtitle: 'Proceso WebView independiente del navegador y apps.',
    detail:
      'Abre la plataforma dentro del Contenedor CleanID con bloqueo de cookies de terceros, DNT/GPC y rastreadores activos.',
    weight: 14,
    autoCheckKey: 'isolatedMode',
  },
  {
    id: 'post_hygiene',
    title: 'Higiene posterior al registro',
    subtitle: 'Cierra fugas de correlación tras activar la cuenta.',
    detail:
      'Desactiva sincronización de contactos, anuncios personalizados y vinculación entre apps. Luego purga la sesión si usaste modo efímero.',
    weight: 8,
  },
];
