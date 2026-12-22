import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const PREV_IP_KEY = 'cleanid_prev_identity_ip_v1';

export type IpTrafficStatus = 'loading' | 'clean' | 'same' | 'first' | 'error';

export interface IpCheckResult {
  status: IpTrafficStatus;
  currentIp: string | null;
  previousIp: string | null;
  checkedAt: number;
  message: string;
}

export async function loadPreviousIp(): Promise<string | null> {
  try {
    const val = Capacitor.isNativePlatform()
      ? (await Preferences.get({ key: PREV_IP_KEY })).value
      : localStorage.getItem(PREV_IP_KEY);
    return val?.trim() || null;
  } catch {
    return null;
  }
}

export async function savePreviousIp(ip: string): Promise<void> {
  const clean = ip.trim();
  if (!clean) return;
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key: PREV_IP_KEY, value: clean });
  } else {
    localStorage.setItem(PREV_IP_KEY, clean);
  }
}

async function fetchIpFrom(endpoint: string): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { ip?: string };
    if (!data.ip) throw new Error('IP vacía');
    return data.ip.trim();
  } finally {
    window.clearTimeout(timer);
  }
}

export async function evaluateIpTrafficLight(): Promise<IpCheckResult> {
  const previousIp = await loadPreviousIp();
  let currentIp: string | null = null;
  try {
    currentIp = await fetchIpFrom('https://api.ipify.org?format=json');
  } catch {
    try {
      currentIp = await fetchIpFrom('https://api64.ipify.org?format=json');
    } catch {
      return {
        status: 'error',
        currentIp: null,
        previousIp,
        checkedAt: Date.now(),
        message: 'Sin conexión o verificación bloqueada por tu red/VPN.',
      };
    }
  }

  if (!previousIp) {
    return {
      status: 'first',
      currentIp,
      previousIp: null,
      checkedAt: Date.now(),
      message:
        'IP inicial detectada. Se guardará como referencia cuando destruyas esta identidad.',
    };
  }

  if (currentIp === previousIp) {
    return {
      status: 'same',
      currentIp,
      previousIp,
      checkedAt: Date.now(),
      message:
        'Misma IP anterior: activa y desactiva Modo Avión 5 segundos para renovar.',
    };
  }

  return {
    status: 'clean',
    currentIp,
    previousIp,
    checkedAt: Date.now(),
    message: 'IP Nueva / Limpia. Red lista para una nueva identidad aislada.',
  };
}
