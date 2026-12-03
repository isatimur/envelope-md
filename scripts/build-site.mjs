// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html   every example, every theme, as envelopes
//   site/examples/<example>-labels.html    the example as an address-label sheet
//   site/examples/<example>-tracker.html   the example as an RSVP tracker
//   site/shots/<theme>.jpg                 one envelope per theme, from its own example
//   site/shots/labels.jpg, tracker.jpg     a label sheet and a tracker page
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderEnvelopes, renderLabels, renderTracker } from '../skills/envelope-md/scripts/lib/render.mjs';
import { validate } from '../skills/envelope-md/scripts/lib/validate.mjs';
import { loadDoc } from '../skills/envelope-md/scripts/lib/load.mjs';
import { THEME_IDS } from '../skills/envelope-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/envelope-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

// The envelope each theme shows on the site: [example, recipient index].
const SHOTS = {
  calligraphy: ['wedding-guests', 0],
  minimal: ['party-invitations', 1],
  festive: ['holiday-cards', 2],
  kraft: ['pen-pals', 3],
  corporate: ['small-business', 0],
};

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const docs = {};
const pages = [];
for (const file of examples) {
  const name = path.basename(file, '.json');
  const { doc, rowLabels } = loadDoc(path.join(root, 'examples', file));
  const { errors } = validate(doc, { rowLabels });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs[name] = doc;
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderEnvelopes(doc, { theme }));
    pages.push({ out });
  }
  const labels = path.join(exDir, `${name}-labels.html`);
  writeFileSync(labels, renderLabels(doc).html);
  const tracker = path.join(exDir, `${name}-tracker.html`);
  writeFileSync(tracker, renderTracker(doc).html);
  pages.push({ out: labels }, { out: tracker });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(
  pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`),
);
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 2 });
  const shoot = async (html, selector, name) => {
    const tmp = path.join(shotDir, `.${name}.html`);
    writeFileSync(tmp, html);
    await openCard(page, tmp);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${name}: the text does not fit`);
    await page.locator(selector).screenshot({ path: path.join(shotDir, `${name}.jpg`), type: 'jpeg', quality: 88 });
    rmSync(tmp);
    console.log(`shot site/shots/${name}.jpg`);
  };
  for (const [theme, [example, index]] of Object.entries(SHOTS)) {
    await shoot(renderEnvelopes(docs[example], { theme }), `.pages > :nth-child(${index + 1})`, theme);
  }
  await shoot(renderLabels(docs['wedding-guests'], { sheet: 'a4-3x7' }).html, '.sheet', 'labels');
  await shoot(renderTracker(docs['wedding-guests'], { paper: 'a4' }).html, '.sheet', 'tracker');
  await browser.close();
}
