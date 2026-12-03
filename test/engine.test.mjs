// Engine tests: validation, CSV, address order, rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, DOC_LIMITS, RECIPIENT_LIMITS, FROM_LIMITS, MAX_RECIPIENTS } from '../skills/envelope-md/scripts/lib/validate.mjs';
import { renderEnvelopes, renderLabels, renderTracker, renderPreview, trackerSummary } from '../skills/envelope-md/scripts/lib/render.mjs';
import { loadDoc } from '../skills/envelope-md/scripts/lib/load.mjs';
import { parseCsv, csvToRecipients } from '../skills/envelope-md/scripts/lib/csv.mjs';
import { formatAddress, resolveCountry, normalizePostcode, COUNTRY_IDS } from '../skills/envelope-md/scripts/lib/address.mjs';
import { textDir, langDir, esc } from '../skills/envelope-md/scripts/lib/text.mjs';
import { ENVELOPES, ENVELOPE_IDS, SHEET_IDS, layout } from '../skills/envelope-md/scripts/lib/sizes.mjs';
import { THEMES, THEME_IDS } from '../skills/envelope-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const base = { recipients: [{ name: 'Ada Example', line1: '1 Example Road', city: 'Exampleton', postcode: '12345' }] };
const texts = (lines) => lines.map((l) => l.text);

test('there are five examples, each valid, with fictional example data', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) {
    const { doc, rowLabels } = loadDoc(path.join(root, 'examples', f));
    assert.deepEqual(validate(doc, { rowLabels }).errors, [], f);
    assert.ok(doc.recipients.length >= 6, f);
  }
});

test('validate: recipients, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base), { errors: [], warnings: [] });
  assert.match(validate({}).errors.join(), /recipients/);
  assert.match(validate({ recipients: [] }).errors.join(), /empty/);
  assert.match(validate({ ...base, colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base, size: 'a3' }).errors.join(), /"size" is "a3"/);
  assert.match(validate({ ...base, theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base, country: 'xx' }).errors.join(), /"country"/);
  assert.match(validate({ ...base, lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base, stamp: 'yes' }).errors.join(), /"stamp" must be true or false/);
  assert.match(validate({ ...base, title: 'x'.repeat(121) }).errors.join(), /limit is 120/);
  assert.match(validate({ recipients: [{ line1: 'x' }] }).errors.join(), /"name" is required/);
  assert.match(validate({ recipients: [{ name: 'A' }] }).errors.join(), /no address/);
  assert.match(validate({ recipients: [{ name: 'A', city: 'B', rsvp: 'perhaps' }] }).errors.join(), /"rsvp"/);
  assert.match(validate({ recipients: [{ name: 'A', city: 'B', party: 0 }] }).errors.join(), /"party"/);
  assert.match(validate({ recipients: [{ name: 'A', city: 'B', zip: 1 }] }).errors.join(), /unknown field "zip"/);
  assert.match(validate({ ...base, from: { colour: 1 } }).errors.join(), /from: unknown field/);
  assert.match(validate({ ...base, labels: { sheet: 'a3', skip: 40 } }).errors.join(), /"sheet" is "a3"/);
  assert.match(validate({ recipients: Array.from({ length: MAX_RECIPIENTS + 1 }, () => base.recipients[0]) }).errors.join(), /limit is 500/);
  assert.match(validate([]).errors.join(), /one JSON object/);
});

test('validate: warnings for odd postcodes, other countries and repeats', () => {
  const w = (r, extra = {}) => validate({ recipients: [{ name: 'A', line1: 'x', city: 'y', ...r }], ...extra }).warnings.join();
  assert.match(w({ postcode: 'ABC' }, { country: 'uk' }), /does not look like a UK postcode/);
  assert.match(w({ postcode: '1234' }), /ZIP/);
  assert.equal(w({ postcode: 'zz1 2ab' }, { country: 'uk' }), '');
  assert.match(w({ postcode: '1234 AB', country: 'Netherlands' }), /generic line order/);
  assert.match(w({}), /no postcode/);
  const twice = validate({ recipients: [base.recipients[0], base.recipients[0]] }).warnings.join();
  assert.match(twice, /repeats/);
});

test('limits count characters, not UTF-16 units', () => {
  const r = (name) => ({ recipients: [{ name, city: 'x' }] });
  assert.deepEqual(validate(r('🌱'.repeat(80))).errors, []);
  assert.equal(validate(r('🌱'.repeat(81))).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/envelope-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/envelope-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/envelope-md.schema.json to skills/envelope-md/schema.json');
  const s = JSON.parse(a);
  assert.deepEqual(s.properties.theme.enum, THEME_IDS);
  assert.deepEqual(s.properties.size.enum, ENVELOPE_IDS);
  assert.deepEqual(s.properties.country.enum, COUNTRY_IDS);
  assert.deepEqual(s.properties.labels.properties.sheet.enum, SHEET_IDS);
  assert.equal(s.properties.recipients.maxItems, MAX_RECIPIENTS);
  for (const [k, max] of Object.entries(DOC_LIMITS)) assert.equal(s.properties[k].maxLength, max, k);
  for (const [k, max] of Object.entries(FROM_LIMITS)) assert.equal(s.properties.from.properties[k].maxLength, max, k);
  const item = s.properties.recipients.items.properties;
  for (const [k, max] of Object.entries(RECIPIENT_LIMITS)) assert.equal(item[k].maxLength, max, k);
});

test('CSV: RFC 4180 quoting, CRLF, BOM, embedded newlines and blank lines', () => {
  const text = '﻿name,line1,city\r\n"Smith, Jo","1 ""Quoted"" Way",Town\r\n\r\n"Two\nLines",2 Road,Other\r\n';
  assert.deepEqual(parseCsv(text), [
    ['name', 'line1', 'city'],
    ['Smith, Jo', '1 "Quoted" Way', 'Town'],
    ['Two\nLines', '2 Road', 'Other'],
  ]);
  assert.deepEqual(parseCsv('a;b\n1;2'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseCsv('a,b\r1,2'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseCsv('a,b\n1,'), [['a', 'b'], ['1', '']]);
  assert.throws(() => parseCsv('a,b\n"open,1'), /no closing quote/);
});

test('CSV: headers become recipient fields; errors say how to fix', () => {
  const r = csvToRecipients('Full Name,Address,Town,ZIP,Seats,Mood\nAda,1 Road,Town,12345,3,happy\n,,,,,\n');
  assert.deepEqual(r.recipients, [{ name: 'Ada', line1: '1 Road', city: 'Town', postcode: '12345', party: 3 }]);
  assert.deepEqual(r.rows, [2]);
  assert.match(r.warnings.join(), /"Mood" is not used/);
  assert.throws(() => csvToRecipients('city\nX'), /needs a "name" column/);
  assert.throws(() => csvToRecipients(''), /empty/);
});

test('loadDoc merges the CSV after the JSON list and labels CSV rows', () => {
  const { doc, rowLabels } = loadDoc(path.join(root, 'examples', 'wedding-guests.json'));
  assert.equal(doc.recipients.length, 10);
  assert.equal(rowLabels[0], 'wedding-guests.csv row 2');
  assert.equal(doc.recipients[1].name, 'Dr Priya Venkataraman');
  assert.equal(doc.recipients[1].line1, 'Flat 5, 22 Placeholder Court');
});

test('address order: UK, US, DE, FR and JP, plus a generic fallback', () => {
  const p = { name: 'N', line1: 'L1', line2: 'L2', city: 'Town', region: 'ST', postcode: '12345' };
  assert.deepEqual(texts(formatAddress({ ...p, region: '', postcode: 'ab1 2cd' }, 'uk')), ['N', 'L1', 'L2', 'TOWN', 'AB1 2CD']);
  assert.deepEqual(texts(formatAddress(p, 'us')), ['N', 'L1', 'L2', 'Town, ST 12345']);
  assert.deepEqual(texts(formatAddress({ ...p, region: '' }, 'de')), ['N', 'L1', 'L2', '12345 Town']);
  assert.deepEqual(texts(formatAddress({ ...p, region: '' }, 'fr')), ['N', 'L1', 'L2', '12345 TOWN']);
  assert.deepEqual(texts(formatAddress({ name: '田中 美咲', line1: '見本町1-2-3', city: '例示市', region: '架空県', postcode: '1234567' }, 'jp')), ['〒123-4567', '架空県例示市見本町1-2-3', '田中 美咲 様']);
  assert.deepEqual(texts(formatAddress({ name: 'N', line1: 'L1', city: 'T', postcode: 'P', country: 'Egypt' }, 'uk')), ['N', 'L1', 'P T', 'EGYPT']);
});

test('address: the destination country is added only when it differs from home', () => {
  const p = { name: 'N', line1: 'L1', city: 'T', postcode: '12345' };
  assert.equal(formatAddress(p, 'us').some((l) => l.kind === 'country'), false);
  assert.equal(formatAddress({ ...p, country: 'USA' }, 'us').some((l) => l.kind === 'country'), false);
  const abroad = formatAddress({ ...p, country: 'Germany' }, 'uk');
  assert.deepEqual(abroad.at(-1), { kind: 'country', text: 'GERMANY' });
  assert.equal(resolveCountry('United Kingdom'), 'uk');
  assert.equal(resolveCountry('日本'), 'jp');
  assert.equal(resolveCountry('Narnia'), null);
  assert.equal(normalizePostcode('jp', '〒1234567'), '123-4567');
});

test('envelope layout keeps every part inside the print-safe margin', () => {
  for (const id of ENVELOPE_IDS) {
    const L = layout(id);
    const s = ENVELOPES[id];
    for (const box of [L.stamp, L.ret, L.addr]) {
      assert.ok(box.x >= 8 - 1e-9 && box.y >= 8 - 1e-9 || box === L.addr, id);
      assert.ok(box.x + box.w <= s.w - 8 + 1e-9 || box === L.addr, id);
      assert.ok(box.y + box.h <= s.h - 8, id);
    }
    assert.ok(L.addr.y + L.addr.h <= s.h - 14 + 1e-9, `${id}: bottom clear zone`);
    assert.ok(L.addr.y >= L.stamp.y + L.stamp.h, `${id}: address below the stamp`);
    assert.ok(L.addr.x + L.addr.w <= s.w - 12 + 1e-9, id);
  }
});

test('render: one envelope per recipient at the true page size', () => {
  const doc = { ...base, recipients: [base.recipients[0], { ...base.recipients[0], name: 'Bo' }, { ...base.recipients[0], name: 'Cy' }] };
  for (const theme of THEME_IDS) {
    for (const size of ENVELOPE_IDS) {
      const html = renderEnvelopes(doc, { theme, size });
      const s = ENVELOPES[size];
      assert.match(html, new RegExp(`@page\\{size:${s.w}mm ${s.h}mm;margin:0\\}`));
      assert.equal((html.match(/<article class="env /g) || []).length, 3);
      assert.match(html, new RegExp(`theme-${theme}`));
    }
  }
});

test('render: stamp, return address, ornament and ink-only are options', () => {
  const doc = { ...base, from: { name: 'Sender', city: 'Town' }, stamp: true };
  const html = renderEnvelopes(doc);
  assert.match(html, /class="stamp"/);
  assert.match(html, /class="ret"/);
  assert.match(html, /class="deco"/);
  const bare = renderEnvelopes({ ...base, ornament: false });
  assert.doesNotMatch(bare, /class="stamp"|class="ret"|class="deco"/);
  assert.match(renderEnvelopes(base, { inkOnly: true }), /class="env theme-minimal ink-only"/);
  assert.match(renderEnvelopes({ ...base, country: 'us' }), /@page\{size:241.3mm 104.8mm/, 'US sender defaults to #10');
  assert.match(renderEnvelopes(base, { size: 'dl' }), /@page\{size:220mm 110mm/);
  assert.throws(() => renderEnvelopes(base, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderEnvelopes(base, { size: 'a3' }), /unknown size/);
  assert.doesNotMatch(renderEnvelopes(base, { webfonts: false }), /fonts\.googleapis/);
});

test('labels: sheets, positions and skip', () => {
  const people = Array.from({ length: 22 }, (_, i) => ({ name: `P${i}`, city: 'T' }));
  const r = renderLabels({ recipients: people, country: 'uk' }, { sheet: 'a4-3x7' });
  assert.equal(r.sheets, 2);
  assert.equal((r.html.match(/class="label"/g) || []).length, 22);
  assert.equal((r.html.match(/class="label empty"/g) || []).length, 20);
  assert.match(r.html, /@page\{size:210mm 297mm/);
  assert.equal(renderLabels({ recipients: people, country: 'uk' }, { sheet: 'a4-3x7', skip: 20 }).sheets, 2);
  assert.match(renderLabels({ recipients: people }).html, /@page\{size:215.9mm 279.4mm/, 'US sender defaults to Letter');
  assert.throws(() => renderLabels({ recipients: people }, { sheet: 'a3' }), /unknown sheet/);
});

test('tracker: pages, rows and counts come from the list', () => {
  const people = Array.from({ length: 30 }, (_, i) => ({ name: `P${i}`, city: 'T', party: 2, rsvp: i < 5 ? 'yes' : i < 8 ? 'no' : i < 10 ? 'maybe' : undefined }));
  const doc = { recipients: people, country: 'uk', title: 'List' };
  assert.deepEqual(trackerSummary(doc), { envelopes: 30, seats: 60, yes: 10, no: 6, maybe: 4, waiting: 40 });
  const r = renderTracker(doc);
  assert.equal(r.pages, 2);
  assert.equal(r.paper, 'a4');
  assert.equal((r.html.match(/<tr><td class="idx">/g) || []).length, 30);
  assert.equal((r.html.match(/class="t-sum"/g) || []).length, 1);
  assert.equal(renderTracker({ ...doc, country: 'us' }).paper, 'letter');
});

test('preview: one envelope per theme, with labels', () => {
  const html = renderPreview(base);
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base, { themes: ['kraft'] }).match(/<figure/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  const doc = { lang: 'ar', recipients: [{ name: 'ليلى حسن', line1: '٧ شارع المثال', city: 'القاهرة', country: 'Egypt' }] };
  assert.deepEqual(validate(doc).errors, []);
  const html = renderEnvelopes(doc);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<p class="l-name" dir="auto">ليلى حسن<\/p>/);
  const jp = renderEnvelopes({ recipients: [{ name: '田中 美咲', line1: '見本町1-2-3', city: '例示市', country: 'Japan' }] });
  assert.match(jp, /田中 美咲 様/);
  assert.match(jp, /JAPAN/);
  const cy = renderEnvelopes({ recipients: [{ name: 'Дарья Иванова', line1: 'ул. Примера 5', city: 'Пример' }] });
  assert.match(cy, /Дарья Иванова/);
});

test('every theme has an id, label, mood, fonts, deco and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length);
    assert.equal(typeof t.deco, 'function');
    assert.match(t.deco(layout('dl')), /^</, `${id}: deco returns SVG`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
});
