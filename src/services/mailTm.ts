import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const GUERRILLA_MAIL_BASE =
  'https://api.guerrillamail.com/ajax.php';
const MAILBOX_STORAGE_KEY = 'cleanid_guerrilla_mailbox_v1';

export interface GuerrillaMailbox {
  id: string;
  address: string;
  sidToken: string;
  createdAt: number;
}

export interface GuerrillaMessage {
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

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function extractOtpCode(subject: string, body: string): string | null {
  const combined = `${subject} ${body}`;
  const contextMatch = combined.match(/(?:c[oó]digo|code|otp|verificaci[oó]n|pin|clave)[^0-9]{0,20}(\d{4,8})/i);
  if (contextMatch) return contextMatch[1];
  const standalone = combined.match(/\b(\d{6})\b/) || combined.match(/\b(\d{4,8})\b/);
  return standalone ? standalone[1] : null;
}

async function fetchApi(params: string): Promise<any> {
  const url = `${GUERRILLA_MAIL_BASE}?${params}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Guerrilla Mail respondió HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data && data.auth === false) {
    throw new Error('MAILBOX_EXPIRED');
  }
  return data;
}

export async function saveMailbox(mailbox: GuerrillaMailbox): Promise<void> {
  const raw = JSON.stringify(mailbox);
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key: MAILBOX_STORAGE_KEY, value: raw });
  } else {
    localStorage.setItem(MAILBOX_STORAGE_KEY, raw);
  }
}

export async function loadMailbox(): Promise<GuerrillaMailbox | null> {
  try {
    let raw: string | null = null;
    if (Capacitor.isNativePlatform()) {
      const res = await Preferences.get({ key: MAILBOX_STORAGE_KEY });
      raw = res.value;
    } else {
      raw = localStorage.getItem(MAILBOX_STORAGE_KEY);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuerrillaMailbox;
    return parsed && parsed.address && parsed.sidToken ? parsed : null;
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

export async function createVirginMailbox(): Promise<GuerrillaMailbox> {
  const data = await fetchApi('f=get_email_address&lang=es&site=guerrillamail.com');
  if (!data || !data.email_addr || !data.sid_token) {
    throw new Error(
      'Guerrilla Mail no devolvió un buzón válido. Intenta de nuevo.'
    );
  }
  const mailbox: GuerrillaMailbox = {
    id: String(data.sid_token),
    address: String(data.email_addr),
    sidToken: String(data.sid_token),
    createdAt: Date.now(),
  };
  await saveMailbox(mailbox);
  return mailbox;
}

export async function fetchInboxMessages(
  mailbox: GuerrillaMailbox
): Promise<GuerrillaMessage[]> {
  const data = await fetchApi(
    `f=check_email&seq=0&sid_token=${encodeURIComponent(mailbox.sidToken)}`
  );
  const list = Array.isArray(data?.list) ? data.list : [];
  const messages: GuerrillaMessage[] = [];

  for (const item of list.slice(0, 15)) {
    let fullText = String(item.mail_excerpt || '');
    try {
      const detail = await fetchApi(
        `f=fetch_email&email_id=${encodeURIComponent(
          item.mail_id
        )}&sid_token=${encodeURIComponent(mailbox.sidToken)}`
      );
      if (detail && detail.mail_body) {
        fullText = stripHtmlTags(String(detail.mail_body));
      }
    } catch {
      // mantener extracto
    }
    const subject = String(item.mail_subject || '(Sin asunto)');
    const timestamp = Number(item.mail_timestamp);
    messages.push({
      id: String(item.mail_id),
      fromAddress: String(item.mail_from || 'desconocido'),
      fromName: String(item.mail_from || ''),
      subject,
      intro: String(item.mail_excerpt || ''),
      text: fullText,
      createdAt: Number.isFinite(timestamp) && timestamp > 0
        ? new Date(timestamp * 1000).toISOString()
        : new Date().toISOString(),
      seen: Boolean(Number(item.mail_read)),
      otpCode: extractOtpCode(subject, fullText),
    });
  }
  return messages;
}

export async function destroyMailbox(
  mailbox: GuerrillaMailbox | null
): Promise<{ deletedRemote: boolean }> {
  let deletedRemote = false;
  if (mailbox && mailbox.sidToken && mailbox.address) {
    try {
      await fetchApi(
        `f=forget_me&email_addr=${encodeURIComponent(
          mailbox.address
        )}&sid_token=${encodeURIComponent(mailbox.sidToken)}`
      );
      deletedRemote = true;
    } catch {
      deletedRemote = false;
    }
  }

  await clearLocalMailbox();
  return { deletedRemote };
}
