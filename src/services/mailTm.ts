import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const MAIL_TM_BASE = 'https://api.mail.tm';
const MAILBOX_STORAGE_KEY = 'cleanid_mailtm_mailbox_v1';

export interface MailTmMailbox {
  baseUrl?: string;
  id: string;
  address: string;
  password: string;
  token: string;
  createdAt: number;
}

export interface MailTmMessage {
  id: string;
  fromAddress: string;
  fromName: string;
  subject: string;
  intro: string;
  text: string;
  createdAt: string;
  seen: boolean;
  otpCode: string | null;
}

function randomChars(alphabet: string, length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts likely 4-to-8 digit OTP verification codes from email subject/body.
 * Prioritizes numbers near verification keywords and avoids false positives like years.
 */
export function extractOtpCode(subject: string, body: string): string | null {
  const combined = `${subject}\n${body}`.replace(/\s+/g, ' ');
  if (!combined.trim()) return null;

  // 1. Contextual match near OTP keywords (highest precision)
  const keywordPatterns = [
    /(?:c[oó]digo|code|otp|pin|token|clave|verification|verificaci[oó]n|confirmaci[oó]n|passcode|security)\D{0,28}\b(\d{4,8})\b/gi,
    /\b(\d{4,8})\b\D{0,24}(?:is your|es tu|code|c[oó]digo|otp|to verify|para verificar|expires|expira)/gi,
  ];

  for (const regex of keywordPatterns) {
    const match = regex.exec(combined);
    if (match?.[1]) return match[1];
  }

  // 2. Spaced/hyphenated 6-digit codes like "123-456" or "123 456"
  const splitMatch = combined.match(/\b(\d{3})[-\s](\d{3})\b/);
  if (splitMatch) return `${splitMatch[1]}${splitMatch[2]}`;

  // 3. Fallback: standalone 5-8 digit code in subject first, then body
  const subjectMatch = subject.match(/\b(\d{4,8})\b/);
  if (subjectMatch?.[1]) {
    const n = Number(subjectMatch[1]);
    if (!(subjectMatch[1].length === 4 && n >= 1990 && n <= 2035)) {
      return subjectMatch[1];
    }
  }

  const allMatches = combined.match(/\b(\d{4,8})\b/g) ?? [];
  for (const token of allMatches) {
    const n = Number(token);
    // Skip likely calendar years unless it was matched by keywords above
    if (token.length === 4 && n >= 1990 && n <= 2035) continue;
    return token;
  }

  return null;
}

export async function saveMailbox(mailbox: MailTmMailbox): Promise<void> {
  const raw = JSON.stringify(mailbox);
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key: MAILBOX_STORAGE_KEY, value: raw });
  } else {
    localStorage.setItem(MAILBOX_STORAGE_KEY, raw);
  }
}

export async function loadMailbox(): Promise<MailTmMailbox | null> {
  try {
    const raw = Capacitor.isNativePlatform()
      ? (await Preferences.get({ key: MAILBOX_STORAGE_KEY })).value
      : localStorage.getItem(MAILBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MailTmMailbox>;
    if (!parsed.id || !parsed.address || !parsed.token) return null;
    return {
      id: parsed.id,
      address: parsed.address,
      password: parsed.password ?? '',
      token: parsed.token,
      baseUrl: parsed.baseUrl,
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export async function clearLocalMailbox(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key: MAILBOX_STORAGE_KEY });
  } else {
    localStorage.removeItem(MAILBOX_STORAGE_KEY);
  }
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      referrerPolicy: 'no-referrer',
    });
  } finally {
    window.clearTimconst PROVIDERS = ['https://mail.tm', 'https://mail.gw'];

export async function createVirginMailbox(): Promise<MailTmMailbox> {
  let lastError = 'No se pudo conectar con los servidores de correo.';

  for (const base of PROVIDERS) {
    try {
      const domRes = await fetchJsonWithTimeout(`${base}/domains?page=1`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!domRes.ok) {
        lastError = `Servidor ${base} respondió HTTP ${domRes.status}`;
        continue;
      }

      const domJson = await domRes.json();
      const rawList = Array.isArray(domJson)
        ? domJson
        : (domJson?.['hydra:member'] ?? domJson?.member ?? []);

      const domains = rawList.filter(
        (d: any) => d && d.domain && d.isActive !== false && !d.isPrivate
      );
      if (domains.length === 0) {
        lastError = `Sin dominios libres en ${base}`;
        continue;
      }

      const chosenDomain = domains[0].domain;
      const localPart = `cid_${randomChars('abcdefghijklmnopqrstuvwxyz0123456789', 10)}`;
      const address = `${localPart}@${chosenDomain}`;
      const password = `C!${randomChars('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', 16)}`;

      const accRes = await fetchJsonWithTimeout(`${base}/accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ address, password }),
      });
      if (!accRes.ok) continue;
      const accJson = (await accRes.json()) as { id: string; address: string };

      const tokRes = await fetchJsonWithTimeout(`${base}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ address: accJson.address, password }),
      });
      if (!tokRes.ok) continue;
      const tokJson = (await tokRes.json()) as { token: string };

      const mailbox: MailTmMailbox = {
        id: accJson.id,
        address: accJson.address,
        password,
        token: tokJson.token,
        createdAt: Date.now(),
        baseUrl: base,
      };
      await saveMailbox(mailbox);
      return mailbox;
    } catch (e: any) {
      lastError = e?.message || lastError;
    }
  }
  throw new Error(lastError);
}

 return mailbox;
}

export async function fetchInboxMessages(
  mailbox: MailTmMailbox
): Promise<MailTmMessage[]> {
  const res = await fetchJsonWithTimeout(`${mailbox.baseUrl || MAIL_TM_BASE}/messages?page=1`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${mailbox.token}`,
      Accept: 'application/json',
    },
  });
  if (res.status === 401) {
    throw new Error('MAILBOX_EXPIRED');
  }
  if (!res.ok) {
    throw new Error(`Error leyendo bandeja (HTTP ${res.status})`);
  }

  const json = (await res.json()) as {
    'hydra:member'?: Array<{
      id: string;
      from?: { address?: string; name?: string };
      subject?: string;
      intro?: string;
      seen?: boolean;
      createdAt?: string;
    }>;
  };
  const items = json['hydra:member'] ?? [];

  // Fetch full body for the latest 8 messages so OTP extraction is accurate
  const enriched = await Promise.all(
    items.slice(0, 8).map(async (item): Promise<MailTmMessage> => {
      let fullText = item.intro ?? '';
      try {
        const detailRes = await fetchJsonWithTimeout(
          `${mailbox.baseUrl || MAIL_TM_BASE}/messages/${item.id}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${mailbox.token}`,
              Accept: 'application/json',
            },
          },
          7000
        );
        if (detailRes.ok) {
          const detail = (await detailRes.json()) as {
            text?: string;
            html?: string[];
            intro?: string;
          };
          const htmlJoined = Array.isArray(detail.html) ? detail.html.join(' ') : '';
          fullText =
            (detail.text && detail.text.trim()) ||
            (htmlJoined ? stripHtmlTags(htmlJoined) : '') ||
            detail.intro ||
            item.intro ||
            '';
        }
      } catch {
        // Keep intro preview if detail fetch times out
      }

      const subject = item.subject ?? '(Sin asunto)';
      return {
        id: item.id,
        fromAddress: item.from?.address ?? 'desconocido',
        fromName: item.from?.name ?? '',
        subject,
        intro: item.intro ?? '',
        text: fullText,
        createdAt: item.createdAt ?? new Date().toISOString(),
        seen: Boolean(item.seen),
        otpCode: extractOtpCode(subject, fullText),
      };
    })
  );

  return enriched;
}

export async function destroyMailbox(mailbox: MailTmMailbox | null): Promise<{
  deletedRemote: boolean;
}> {
  let deletedRemote = false;
  if (mailbox?.id && mailbox?.token) {
    try {
      const res = await fetchJsonWithTimeout(
        `${mailbox.baseUrl || MAIL_TM_BASE}/accounts/${mailbox.id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${mailbox.token}`,
            Accept: 'application/json',
          },
        },
        8000
      );
      deletedRemote = res.status === 204 || res.status === 200 || res.status === 404;
    } catch {
      deletedRemote = false;
    }
  }
  await clearLocalMailbox();
  return { deletedRemote };
}
