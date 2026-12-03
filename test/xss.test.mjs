// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, mode and theme;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderEnvelopes, renderLabels, renderTracker, renderPreview } from '../skills/envelope-md/scripts/lib/render.mjs';
import { csvToRecipients } from '../skills/envelope-md/scripts/lib/csv.mjs';
import { THEME_IDS } from '../skills/envelope-md/scripts/themes/index.mjs';
import { ENVELOPE_IDS } from '../skills/envelope-md/scripts/lib/sizes.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];
const RECIPIENT_FIELDS = ['name', 'line1', 'line2', 'city', 'region', 'postcode', 'country', 'group', 'note'];
const FROM_FIELDS = ['name', 'line1', 'line2', 'city', 'region', 'postcode'];

/** The only <script> is the fit script; the only <svg> is a theme's own deco; no on* handlers. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  assert.equal((html.match(/<svg\b/gi) || []).length, (html.match(/<svg class="deco"/g) || []).length, `${label}: injected svg`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<b\s/i, `${label}: injected <b> with attributes`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

const person = (over = {}) => ({ name: 'N', line1: 'L', city: 'C', ...over });
const everyMode = (doc, theme, label) => {
  assertSafe(renderEnvelopes(doc, { theme, size: ENVELOPE_IDS[label.length % ENVELOPE_IDS.length] }), `envelopes/${label}`);
  assertSafe(renderLabels(doc, { theme }).html, `labels/${label}`);
  assertSafe(renderTracker(doc, { theme }).html, `tracker/${label}`);
};

test('attack strings in every recipient field, mode and theme are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of RECIPIENT_FIELDS) {
      for (const theme of THEME_IDS) everyMode({ from: { name: 'F', city: 'C' }, stamp: true, recipients: [person({ [field]: attack })] }, theme, `${field}/${theme}: ${attack}`);
    }
  }
});

test('attack strings in the return address, title and subtitle are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FROM_FIELDS) {
      for (const theme of THEME_IDS) everyMode({ stamp: true, from: { name: 'F', [field]: attack }, recipients: [person()] }, theme, `from.${field}/${theme}: ${attack}`);
    }
    for (const field of ['title', 'subtitle']) {
      for (const theme of THEME_IDS) everyMode({ [field]: attack, recipients: [person({ rsvp: 'yes' })] }, theme, `${field}/${theme}: ${attack}`);
    }
  }
});

test('the return-address monogram attribute is escaped', () => {
  const html = renderEnvelopes({ from: { name: '"><svg onload=alert(1)>', city: 'C' }, recipients: [person()] }, { theme: 'corporate' });
  assert.match(html, /data-mono="&quot;"/);
  assertSafe(html, 'monogram');
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderEnvelopes({ lang: 'en" onload="alert(1)', recipients: [person()] });
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview and CSV-sourced text are escaped too', () => {
  const doc = { from: { name: ATTACKS[0], city: ATTACKS[1] }, recipients: [person({ name: ATTACKS[2], line1: ATTACKS[3] })] };
  assertSafe(renderPreview(doc), 'preview');
  const { recipients } = csvToRecipients(`name,address,city\n"${ATTACKS[1].replace(/"/g, '""')}","${ATTACKS[2].replace(/"/g, '""')}",x\n`);
  assertSafe(renderEnvelopes({ recipients }), 'csv');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', ',', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', 'UK', 'Japan', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261203;
  const CASES = 200;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = {
      title: text(8),
      subtitle: text(8),
      stamp: r() > 0.5,
      from: { name: text(6), line1: text(6), city: text(4), postcode: text(3) },
      recipients: Array.from({ length: 1 + Math.floor(r() * 3) }, () => Object.fromEntries(RECIPIENT_FIELDS.map((f) => [f, text(6)]))),
    };
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      everyMode(doc, theme, `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
