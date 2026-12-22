const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'msclkid',
  'ttclid',
  'twclid',
  'igshid',
  'igsh',
  'yclid',
  'wickedid',
  'mc_cid',
  'mc_eid',
  '_hsenc',
  '_hsmi',
  'hsctatracking',
  'mkt_tok',
  'oly_anon_id',
  'oly_enc_id',
  'rb_clickid',
  's_kwcid',
  'vero_conv',
  'vero_id',
  'ref',
  'ref_src',
  'ref_url',
  'si',
  'spm',
  'share_id',
  'is_from_webapp',
  'sender_device',
  'sender_web_id',
  'enter_from',
  'enter_method',
  '_r',
  'feature',
  'fb_action_ids',
  'fb_action_types',
  'fb_ref',
  'fb_source',
  'epik',
  'scid',
  'sr_share',
  'wt_zmc',
  '__twitter_impression',
]);

const TRACKING_PREFIXES = ['utm_', 'pk_', 'mtm_', 'matomo_', 'hsa_', 'ga_', 'ic_'];

export interface SanitizeResult {
  originalUrl: string;
  cleanUrl: string;
  removedParams: string[];
  upgradedToHttps: boolean;
  valid: boolean;
}

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function sanitizeUrl(raw: string): SanitizeResult {
  const normalized = normalizeUrlInput(raw);
  if (!normalized) {
    return {
      originalUrl: raw,
      cleanUrl: '',
      removedParams: [],
      upgradedToHttps: false,
      valid: false,
    };
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        originalUrl: raw,
        cleanUrl: normalized,
        removedParams: [],
        upgradedToHttps: false,
        valid: false,
      };
    }

    let upgradedToHttps = false;
    if (parsed.protocol === 'http:') {
      parsed.protocol = 'https:';
      upgradedToHttps = true;
    }

    const removedParams: string[] = [];
    const keys = Array.from(parsed.searchParams.keys());
    for (const key of keys) {
      const lower = key.toLowerCase();
      const isTracked =
        TRACKING_PARAMS.has(lower) ||
        TRACKING_PREFIXES.some((prefix) => lower.startsWith(prefix));
      if (isTracked) {
        parsed.searchParams.delete(key);
        removedParams.push(key);
      }
    }

    return {
      originalUrl: raw,
      cleanUrl: parsed.toString(),
      removedParams,
      upgradedToHttps,
      valid: true,
    };
  } catch {
    return {
      originalUrl: raw,
      cleanUrl: normalized,
      removedParams: [],
      upgradedToHttps: false,
      valid: false,
    };
  }
}

export function extractDomain(raw: string): string {
  try {
    return new URL(normalizeUrlInput(raw)).hostname.replace(/^www\./, '');
  } catch {
    return raw;
  }
}
