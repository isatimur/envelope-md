// Prove the print layout. For every example and theme:
//   envelopes  all six sizes, one PDF page per recipient
//   labels     A4 3x7 and Letter 3x10, the number of sheets the list needs
//   tracker    A4 and Letter, the number of pages the list needs
// Each is printed to PDF in Chromium. The page count must match, the text must
// fit its box, and the fit script must not have shrunk it below a readable size.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderEnvelopes, renderLabels, renderTracker } from '../skills/envelope-md/scripts/lib/render.mjs';
import { validate } from '../skills/envelope-md/scripts/lib/validate.mjs';
import { loadDoc } from '../skills/envelope-md/scripts/lib/load.mjs';
import { ENVELOPE_IDS } from '../skills/envelope-md/scripts/lib/sizes.mjs';
import { THEME_IDS } from '../skills/envelope-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the text too far to read.
const MIN_SCALE = 0.7;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;

async function check(name, html, expected) {
  const file = path.join(outDir, `${name}.html`);
  writeFileSync(file, html);
  await openCard(page, file);
  await page.emulateMedia({ media: 'print' });
  const fit = await page.evaluate(() => ({
    fit: document.documentElement.dataset.fit,
    scale: Number(document.documentElement.dataset.minScale || 0),
  }));
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const ok = pages === expected && fit.fit === 'ok' && fit.scale >= MIN_SCALE;
  total++;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} of ${expected} page${expected === 1 ? '' : 's'}, fit=${fit.fit}, scale=${fit.scale}`);
}

for (const file of examples) {
  const base = path.basename(file, '.json');
  const { doc, rowLabels } = loadDoc(path.join(root, 'examples', file));
  const { errors } = validate(doc, { rowLabels });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const n = doc.recipients.length;
  for (const theme of THEME_IDS) {
    for (const size of ENVELOPE_IDS) await check(`${base}-${theme}-${size}`, renderEnvelopes(doc, { theme, size }), n);
    for (const sheet of ['a4-3x7', 'letter-3x10']) {
      const r = renderLabels(doc, { theme, sheet });
      await check(`${base}-${theme}-labels-${sheet}`, r.html, r.sheets);
    }
    for (const paper of ['a4', 'letter']) {
      const r = renderTracker(doc, { theme, paper });
      await check(`${base}-${theme}-tracker-${paper}`, r.html, r.pages);
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print on the expected pages at a readable size (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
