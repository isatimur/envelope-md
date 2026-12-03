// Render an envelope document to one self-contained HTML file.
// Three kinds of page:
//   envelopes  one page per recipient, the page is the envelope at true size
//   labels     address labels on A4 or US Letter sheets
//   tracker    an RSVP list, one row per recipient
// The page carries a small inline script that shrinks an address until it fits
// its box (data-fit="ok" on <html>) and runs again before printing.

import { esc, langDir } from './text.mjs';
import { formatAddress, resolveCountry, stampWord } from './address.mjs';
import { ENVELOPES, ENVELOPE_IDS, layout, PAPERS, SHEETS, DEFAULT_SHEET, defaultSize } from './sizes.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#cfd1d0;min-height:100vh;padding:40px 16px}
.pages{display:flex;flex-direction:column;align-items:center;gap:28px}
.pages.grid{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:44px 36px}
.env,.sheet{position:relative;flex:none;overflow:hidden;background:var(--paper);color:var(--ink);font-family:var(--body);
  box-shadow:0 1px 2px rgba(0,0,0,.12),0 18px 40px rgba(0,0,0,.2);overflow-wrap:anywhere}
.sheet{background:#fff}
.env.ink-only{background:none !important;box-shadow:0 0 0 .3mm rgba(0,0,0,.25)}
.deco{position:absolute;left:0;top:0;display:block;pointer-events:none}
.ret,.addr,.label{position:absolute}
.ret{font-size:calc(var(--scale,1)*var(--ret-size,8pt));line-height:1.35;overflow:hidden}
.addr{display:flex;flex-direction:column;justify-content:center;font-size:calc(var(--scale,1)*var(--addr-size,12pt));line-height:1.35;overflow:hidden}
.lines{width:100%}
.lines p{margin:0}
.stamp{position:absolute;display:flex;align-items:flex-end;justify-content:center;padding-bottom:1.6mm;
  border:.3mm dashed var(--faint);color:var(--faint);font:500 6pt/1 var(--body);letter-spacing:.14em;text-transform:uppercase}
.labels-grid{position:absolute;display:grid}
.label{position:relative;display:flex;flex-direction:column;justify-content:center;padding:2.4mm 4mm;overflow:hidden;
  font-size:calc(var(--scale,1)*var(--label-size,9.5pt));line-height:1.3;outline:.2mm dashed rgba(0,0,0,.16);outline-offset:-.1mm}
.label.empty{outline-color:rgba(0,0,0,.07)}
.tracker{display:flex;flex-direction:column;padding:14mm 12mm 12mm}
.t-head{display:flex;align-items:flex-end;justify-content:space-between;gap:8mm;padding-bottom:3.5mm;margin-bottom:3mm;border-bottom:.5mm solid var(--ink)}
.t-title{font-family:var(--display);font-size:20pt;line-height:1.1;font-weight:var(--display-weight,600)}
.t-sub{font-size:9pt;color:var(--muted);margin-top:1.2mm}
.t-page{font:500 7.5pt/1 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.t-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8.6pt}
.t-table th{font:600 6.6pt/1 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted);text-align:start;padding:0 1.5mm 2mm;border-bottom:.25mm solid var(--ink)}
.t-table td{height:9.4mm;padding:0 1.5mm;border-bottom:.2mm solid var(--rule);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.t-table td.num,.t-table th.num{text-align:center}
.t-table td.idx{font-family:var(--mono);font-size:7pt;color:var(--muted)}
.t-table td.who{font-weight:600}
.t-table td.note{color:var(--muted);font-size:8pt}
.box{display:inline-block;width:2.9mm;height:2.9mm;border:.3mm solid var(--ink);margin-inline-end:1mm;vertical-align:-.5mm;position:relative}
.box.on{background:var(--accent);border-color:var(--accent)}
.box.on::after{content:"";position:absolute;left:.7mm;top:.15mm;width:.8mm;height:1.5mm;border:solid #fff;border-width:0 .3mm .3mm 0;transform:rotate(45deg)}
.rs{margin-inline-end:2.2mm}
.rs.maybe{font-style:italic;color:var(--muted)}
.t-sum{margin-top:auto;padding-top:4mm;display:flex;flex-wrap:wrap;gap:2mm 7mm;font:500 7.6pt/1.2 var(--mono);color:var(--ink);border-top:.5mm solid var(--ink)}
.t-sum b{font-weight:700;font-size:11pt;margin-inline-end:1mm;font-family:var(--display)}
.preview{display:flex;flex-direction:column;align-items:center;gap:12px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
@media print{
  html,body{background:none;padding:0;margin:0;min-height:0}
  .pages{display:block}
  .env,.sheet{box-shadow:none;margin:0;break-after:page;page-break-after:always}
  .env.ink-only{box-shadow:none}
  .pages>:last-child{break-after:auto;page-break-after:auto}
  .label,.label.empty{outline:none}
}`;

// Shrink an address in small steps until it fits its box. Runs again after web
// fonts load and before printing. Sets data-fit and data-min-scale on <html>.
const FIT_SCRIPT = `(function(){function fit(){var bad=0,min=1;document.querySelectorAll('.addr,.ret,.label').forEach(function(b){var inner=b.firstElementChild;if(!inner)return;var cs=getComputedStyle(b);function over(){var h=b.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);var w=b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);return inner.offsetHeight>h+1||inner.scrollWidth>w+1;}var s=1;b.style.setProperty('--scale','1');while(over()&&s>0.5){s=Math.round((s-0.04)*100)/100;b.style.setProperty('--scale',String(s));}if(over())bad++;if(s<min)min=s;});document.documentElement.setAttribute('data-min-scale',String(min));document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
document.addEventListener('DOMContentLoaded',fit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit);})();`;

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickSize(id) {
  const size = ENVELOPES[id];
  if (!size) throw new Error(`unknown size "${id}"; use one of: ${ENVELOPE_IDS.join(', ')}`);
  return size;
}

function fontLink(themes) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const mm = (n) => `${Math.round(n * 100) / 100}mm`;
const box = ({ x, y, w, h }) => `left:${mm(x)};top:${mm(y)};width:${mm(w)};height:${mm(h)}`;
export const homeOf = (doc) => doc.country || 'us';

/** Address lines as paragraphs. The text is escaped here. */
function linesHtml(lines) {
  return `<div class="lines">${lines.map((l) => `<p class="l-${l.kind}" dir="auto">${esc(l.text)}</p>`).join('')}</div>`;
}

function page({ doc, themes, css, body, webfonts }) {
  const lang = doc.lang || 'en';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title || 'Envelopes')}</title>
${webfonts ? fontLink(themes) : ''}
<style>
${css}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
<script>${FIT_SCRIPT}</script>
</head>
<body>
${body}
</body>
</html>
`;
}

/** One envelope for one recipient, at true size. */
function envelope(doc, theme, sizeId, person, { deco = true, ink = false } = {}) {
  const home = homeOf(doc);
  const L = layout(sizeId);
  const addr = formatAddress(person, home);
  const from = doc.from ? formatAddress({ ...doc.from, country: undefined }, home) : [];
  const mono = doc.from?.name ? [...doc.from.name.trim()][0] || '' : '';
  const art = deco !== false && theme.deco ? `<svg class="deco" viewBox="0 0 ${L.w} ${L.h}" width="${mm(L.w)}" height="${mm(L.h)}" aria-hidden="true" focusable="false">${theme.deco(L)}</svg>` : '';
  return `<article class="env theme-${theme.id}${ink ? ' ink-only' : ''}" style="width:${mm(L.w)};height:${mm(L.h)}">
${art}${from.length ? `<div class="ret" data-mono="${esc(mono)}" style="${box(L.ret)}">${linesHtml(from)}</div>` : ''}
${doc.stamp ? `<div class="stamp" style="${box(L.stamp)}"><span>${esc(stampWord(home))}</span></div>` : ''}
<div class="addr" style="${box(L.addr)}">${linesHtml(addr)}</div>
</article>`;
}

/** Choose the envelope size: option, then document, then the sender's country. */
function sizeFor(doc, size) {
  const id = size || doc.size || defaultSize(homeOf(doc));
  pickSize(id);
  return id;
}

/** Render one print-ready envelope per recipient. */
export function renderEnvelopes(doc, { theme, size, webfonts = true, inkOnly } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const sizeId = sizeFor(doc, size);
  const s = ENVELOPES[sizeId];
  const ink = inkOnly ?? doc.inkOnly === true;
  const body = `<main class="pages">\n${doc.recipients.map((p) => envelope(doc, t, sizeId, p, { deco: doc.ornament !== false, ink })).join('\n')}\n</main>`;
  return page({ doc, themes: [t], css: `@page{size:${mm(s.w)} ${mm(s.h)};margin:0}`, body, webfonts });
}

/** Render the first recipient (or one chosen by index) in several themes, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, size, index = 0, webfonts = true, inkOnly } = {}) {
  const list = themes.map(pickTheme);
  const sizeId = sizeFor(doc, size);
  const s = ENVELOPES[sizeId];
  const person = doc.recipients[Math.min(Math.max(index, 0), doc.recipients.length - 1)];
  const ink = inkOnly ?? doc.inkOnly === true;
  const body = `<main class="pages grid">\n${list
    .map((t) => `<figure class="preview">${envelope(doc, t, sizeId, person, { deco: doc.ornament !== false, ink })}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n')}\n</main>`;
  return page({ doc, themes: list, css: `@page{size:${mm(s.w)} ${mm(s.h)};margin:0}`, body, webfonts });
}

/** The sheet for a label job: the preset, the paper and the labels per sheet. */
export function sheetFor(doc, sheet) {
  const id = sheet || doc.labels?.sheet || (homeOf(doc) === 'us' ? DEFAULT_SHEET.letter : DEFAULT_SHEET.a4);
  const s = SHEETS[id];
  if (!s) throw new Error(`unknown sheet "${id}"; use one of: ${Object.keys(SHEETS).join(', ')}`);
  return { id, ...s, paperSize: PAPERS[s.paper], per: s.cols * s.rows };
}

/** Render address labels, sheet after sheet. `skip` leaves the first labels blank on a part-used sheet. */
export function renderLabels(doc, { theme, sheet, skip, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const sh = sheetFor(doc, sheet);
  const home = homeOf(doc);
  const lead = skip ?? doc.labels?.skip ?? 0;
  const cells = [...Array(lead).fill(null), ...doc.recipients];
  const sheets = [];
  for (let i = 0; i < cells.length; i += sh.per) sheets.push(cells.slice(i, i + sh.per));
  const body = `<main class="pages">\n${sheets
    .map((chunk) => {
      const labels = Array.from({ length: sh.per }, (_, i) => {
        const p = chunk[i];
        return p ? `<div class="label"><div class="lines-wrap">${linesHtml(formatAddress(p, home))}</div></div>` : '<div class="label empty"></div>';
      }).join('');
      return `<section class="sheet labels theme-${t.id}" style="width:${mm(sh.paperSize.w)};height:${mm(sh.paperSize.h)}"><div class="labels-grid" style="left:${mm(sh.left)};top:${mm(sh.top)};grid-template-columns:repeat(${sh.cols},${mm(sh.w)});grid-auto-rows:${mm(sh.h)};column-gap:${mm(sh.gapX)};row-gap:${mm(sh.gapY)}">${labels}</div></section>`;
    })
    .join('\n')}\n</main>`;
  const css = `@page{size:${mm(sh.paperSize.w)} ${mm(sh.paperSize.h)};margin:0}`;
  return { html: page({ doc, themes: [t], css, body, webfonts }), sheets: sheets.length, sheet: sh };
}

const RSVP_LABEL = { yes: 'Yes', no: 'No' };
export const ROWS_PER_PAGE = { a4: 22, letter: 20 };

/** Count invitations and seats by reply. Every number comes from the list. */
export function trackerSummary(doc) {
  const sum = { envelopes: doc.recipients.length, seats: 0, yes: 0, no: 0, maybe: 0, waiting: 0 };
  for (const p of doc.recipients) {
    const seats = Number.isInteger(p.party) ? p.party : 1;
    sum.seats += seats;
    if (p.rsvp === 'yes') sum.yes += seats;
    else if (p.rsvp === 'no') sum.no += seats;
    else if (p.rsvp === 'maybe') sum.maybe += seats;
    else sum.waiting += seats;
  }
  return sum;
}

function trackerRow(p, i, home) {
  const country = p.country && resolveCountry(p.country) !== home ? p.country : '';
  const where = [p.city, country].filter(Boolean).join(', ');
  const seats = Number.isInteger(p.party) ? p.party : 1;
  let reply;
  if (p.rsvp === 'maybe') reply = '<span class="rs maybe">Maybe</span>';
  else reply = ['yes', 'no'].map((k) => `<span class="rs"><i class="box${p.rsvp === k ? ' on' : ''}"></i>${RSVP_LABEL[k]}</span>`).join('');
  return `<tr><td class="idx">${String(i + 1).padStart(2, '0')}</td><td class="who" dir="auto">${esc(p.name)}</td><td dir="auto">${esc(where)}</td><td dir="auto">${esc(p.group || '')}</td><td class="num">${seats}</td><td>${reply}</td><td class="note" dir="auto">${esc(p.note || '')}</td></tr>`;
}

/** Render the RSVP tracker: a ruled list with a tick box per reply. */
export function renderTracker(doc, { theme, paper, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const home = homeOf(doc);
  const paperId = paper || (home === 'us' ? 'letter' : 'a4');
  const p = PAPERS[paperId];
  if (!p) throw new Error(`unknown paper "${paperId}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  const per = ROWS_PER_PAGE[paperId];
  const pages = [];
  for (let i = 0; i < doc.recipients.length; i += per) pages.push(doc.recipients.slice(i, i + per));
  const s = trackerSummary(doc);
  const summary = `<footer class="t-sum"><span><b>${s.envelopes}</b>envelopes</span><span><b>${s.seats}</b>seats</span><span><b>${s.yes}</b>coming</span><span><b>${s.no}</b>not coming</span><span><b>${s.maybe}</b>maybe</span><span><b>${s.waiting}</b>waiting</span></footer>`;
  const body = `<main class="pages">\n${pages
    .map(
      (rows, n) => `<section class="sheet tracker theme-${t.id}" style="width:${mm(p.w)};height:${mm(p.h)}">
<header class="t-head"><div><h1 class="t-title" dir="auto">${esc(doc.title || 'Guest list')}</h1>${doc.subtitle ? `<p class="t-sub" dir="auto">${esc(doc.subtitle)}</p>` : ''}</div><p class="t-page">Page ${n + 1} of ${pages.length}</p></header>
<table class="t-table"><colgroup><col style="width:5%"><col style="width:29%"><col style="width:15%"><col style="width:12%"><col style="width:6%"><col style="width:16%"><col style="width:17%"></colgroup>
<thead><tr><th>No.</th><th>Name</th><th>Where</th><th>Group</th><th class="num">Seats</th><th>Reply</th><th>Notes</th></tr></thead>
<tbody>${rows.map((r, i) => trackerRow(r, n * per + i, home)).join('')}</tbody></table>
${n === pages.length - 1 ? summary : ''}
</section>`,
    )
    .join('\n')}\n</main>`;
  const css = `@page{size:${mm(p.w)} ${mm(p.h)};margin:0}`;
  return { html: page({ doc, themes: [t], css, body, webfonts }), pages: pages.length, paper: paperId };
}
