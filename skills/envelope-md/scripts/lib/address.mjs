// Country-aware address lines for five countries: UK, US, DE, FR and JP.
// This is layout only. It orders the lines the way each post office asks, and
// it warns when a postcode looks wrong. It never looks an address up.
// Every other country gets one generic order: street, postcode and city, country.

export const COUNTRIES = {
  uk: {
    label: 'United Kingdom',
    english: 'UNITED KINGDOM',
    stamp: 'Stamp',
    aliases: ['uk', 'gb', 'gbr', 'u.k.', 'united kingdom', 'great britain', 'britain', 'england', 'scotland', 'wales', 'northern ireland'],
    shape: /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/,
    hint: 'a UK postcode such as "AB1 2CD"',
  },
  us: {
    label: 'United States',
    english: 'UNITED STATES',
    stamp: 'Stamp',
    aliases: ['us', 'usa', 'u.s.', 'u.s.a.', 'united states', 'united states of america', 'america'],
    shape: /^\d{5}(-\d{4})?$/,
    hint: 'a ZIP code such as "12345" or "12345-6789"',
  },
  de: {
    label: 'Germany',
    english: 'GERMANY',
    stamp: 'Briefmarke',
    aliases: ['de', 'deu', 'germany', 'deutschland'],
    shape: /^\d{5}$/,
    hint: 'a five-digit Postleitzahl such as "12345"',
  },
  fr: {
    label: 'France',
    english: 'FRANCE',
    stamp: 'Timbre',
    aliases: ['fr', 'fra', 'france'],
    shape: /^\d{5}$/,
    hint: 'a five-digit code postal such as "12345"',
  },
  jp: {
    label: 'Japan',
    english: 'JAPAN',
    stamp: '切手',
    aliases: ['jp', 'jpn', 'japan', 'nippon', '日本'],
    shape: /^\d{3}-\d{4}$/,
    hint: 'a seven-digit postal code such as "123-4567"',
  },
};
export const COUNTRY_IDS = Object.keys(COUNTRIES);

const ALIAS = new Map();
for (const [id, c] of Object.entries(COUNTRIES)) for (const a of c.aliases) ALIAS.set(a, id);

/** "United Kingdom", "UK" or "gb" gives "uk". Null when the text names no supported country. */
export function resolveCountry(text) {
  if (text == null) return null;
  return ALIAS.get(String(text).trim().toLowerCase()) || null;
}

/** Tidy a postcode for printing. Keeps what the user wrote unless the country has a firm shape. */
export function normalizePostcode(id, raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  if (id === 'uk') {
    const t = s.replace(/\s+/g, '').toUpperCase();
    return t.length > 3 ? `${t.slice(0, -3)} ${t.slice(-3)}` : t;
  }
  if (id === 'jp') {
    const d = s.replace(/[〒\s-]/g, '');
    return /^\d{7}$/.test(d) ? `${d.slice(0, 3)}-${d.slice(3)}` : s;
  }
  return s;
}

/** A hint when the postcode does not fit the country's shape; null when it fits or the country is not one of the five. */
export function postcodeProblem(id, raw) {
  const c = COUNTRIES[id];
  const s = normalizePostcode(id, raw);
  if (!c || !s) return null;
  return c.shape.test(s) ? null : `the postcode "${raw}" does not look like ${c.hint}`;
}

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const HONORIFIC = /(様|殿|御中|先生)$/;
const clean = (v) => String(v ?? '').trim();

/**
 * Lay out one address as lines: [{ kind: 'name' | 'line' | 'country', text }].
 * `home` is the sender's country id. A recipient in another country gets the
 * destination country in capitals as the last line, as the UPU advises.
 */
export function formatAddress(p, home = 'us') {
  const id = resolveCountry(p.country) || (clean(p.country) ? null : home);
  const name = clean(p.name);
  const line1 = clean(p.line1);
  const line2 = clean(p.line2);
  const city = clean(p.city);
  const region = clean(p.region);
  const zip = normalizePostcode(id, p.postcode);
  const lines = [];
  const add = (kind, text) => {
    if (clean(text)) lines.push({ kind, text: clean(text) });
  };
  const join = (...parts) => parts.map(clean).filter(Boolean).join(' ');

  switch (id) {
    case 'uk':
      add('name', name);
      add('line', line1);
      add('line', line2);
      add('line', city.toUpperCase());
      add('line', region);
      add('line', zip);
      break;
    case 'us':
      add('name', name);
      add('line', line1);
      add('line', line2);
      add('line', join(city && region ? `${city},` : city, region, zip));
      break;
    case 'de':
      add('name', name);
      add('line', line1);
      add('line', line2);
      add('line', join(zip, city));
      break;
    case 'fr':
      add('name', name);
      add('line', line1);
      add('line', line2);
      add('line', join(zip, city.toUpperCase()));
      break;
    case 'jp': {
      // Largest to smallest, name last, as on a horizontal Japanese envelope.
      add('line', zip && `〒${zip}`);
      const place = [region, city, line1];
      add('line', place.some((s) => CJK.test(s)) ? place.join('') : join(...place));
      add('line', line2);
      add('name', name && CJK.test(name) && !HONORIFIC.test(name) ? `${name} 様` : name);
      break;
    }
    default:
      add('name', name);
      add('line', line1);
      add('line', line2);
      add('line', join(zip, city));
      add('line', region);
  }
  if (id !== home && (id || clean(p.country))) {
    add('country', id ? COUNTRIES[id].english : clean(p.country).toUpperCase());
  }
  return lines;
}

/** The word for a stamp, in the sender's country. */
export const stampWord = (home) => COUNTRIES[home]?.stamp || 'Stamp';
