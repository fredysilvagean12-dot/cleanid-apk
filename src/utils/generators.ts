const ADJECTIVES = [
  'amber',
  'arctic',
  'breeze',
  'cedar',
  'cinder',
  'clear',
  'cobalt',
  'coral',
  'crisp',
  'drift',
  'echo',
  'fjord',
  'frost',
  'harbor',
  'hazel',
  'ivory',
  'jade',
  'linen',
  'lunar',
  'maple',
  'meadow',
  'misty',
  'nordic',
  'ochre',
  'olive',
  'orbit',
  'pebble',
  'pine',
  'prism',
  'quartz',
  'river',
  'sierra',
  'slate',
  'solar',
  'spruce',
  'stone',
  'terra',
  'tidal',
  'timber',
  'vapor',
];

const NOUNS = [
  'atlas',
  'beacon',
  'brook',
  'canyon',
  'cloud',
  'comet',
  'compass',
  'crest',
  'delta',
  'dune',
  'fern',
  'finch',
  'flora',
  'grove',
  'horizon',
  'isle',
  'lantern',
  'larch',
  'lotus',
  'mesa',
  'nova',
  'oak',
  'oasis',
  'otter',
  'path',
  'peak',
  'petal',
  'pulse',
  'ridge',
  'ripple',
  'shore',
  'spark',
  'sparrow',
  'summit',
  'trail',
  'vale',
  'wave',
  'willow',
  'wren',
  'zenith',
];

function secureRandomInt(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export function generateNeutralUsername(): string {
  const adj = ADJECTIVES[secureRandomInt(ADJECTIVES.length)];
  const noun = NOUNS[secureRandomInt(NOUNS.length)];
  const num = 100 + secureRandomInt(899);
  const sep = secureRandomInt(2) === 0 ? '_' : '.';
  return `${adj}${sep}${noun}${num}`;
}

export function generateAliasSuggestion(domain = 'alias-privado.net'): string {
  const adj = ADJECTIVES[secureRandomInt(ADJECTIVES.length)];
  const noun = NOUNS[secureRandomInt(NOUNS.length)];
  const code = (1000 + secureRandomInt(8999)).toString();
  return `${adj}.${noun}.${code}@${domain}`;
}

export function generateStrongPassword(length = 18): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%&*?-_+=';
  const all = lower + upper + digits + symbols;

  const chars: string[] = [
    lower[secureRandomInt(lower.length)],
    upper[secureRandomInt(upper.length)],
    digits[secureRandomInt(digits.length)],
    symbols[secureRandomInt(symbols.length)],
  ];

  while (chars.length < length) {
    chars.push(all[secureRandomInt(all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function generateProfileId(prefix = 'p'): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

export function generateEventId(): string {
  return `evt_${Date.now()}_${secureRandomInt(99999)}`;
}
