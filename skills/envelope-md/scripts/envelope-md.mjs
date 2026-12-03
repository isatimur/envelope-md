#!/usr/bin/env node
// envelope-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { loadDoc } from './lib/load.mjs';
import { renderEnvelopes, renderLabels, renderTracker, renderPreview, trackerSummary } from './lib/render.mjs';
import { ENVELOPES, ENVELOPE_IDS, SHEETS, SHEET_IDS, PAPER_IDS, PAPERS, defaultSize } from './lib/sizes.mjs';
import { COUNTRIES } from './lib/address.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `envelope-md ${VERSION}: an address list to printed envelopes

Usage:
  envelope-md validate <guests.json> [--csv list.csv]
  envelope-md render   <guests.json> [--theme <id>] [--size <id>] [--ink-only] [--out envelopes.html]
  envelope-md labels   <guests.json> [--theme <id>] [--sheet <id>] [--skip <n>] [--out labels.html]
  envelope-md tracker  <guests.json> [--theme <id>] [--paper a4|letter] [--out tracker.html]
  envelope-md preview  <guests.json> [--themes a,b,c] [--size <id>] [--recipient <n>] [--out previews.html]
  envelope-md pdf      <file.html> [--out file.pdf]      (needs Playwright)
  envelope-md themes | sizes
  envelope-md help | --version

Themes:    ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Envelopes: ${ENVELOPE_IDS.join(', ')}
Sheets:    ${SHEET_IDS.join(', ')}
Options:
  --csv <file>    Add recipients from a CSV file (also set "recipientsFile" in the JSON).
  --ink-only      Print no paper colour: for real coloured envelopes.
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'ink-only']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Load, validate, print warnings; throw with every error listed. */
function checked(file, args) {
  if (!file) throw new UsageError('Missing the guest list JSON file.');
  if (args.csv === true) throw new UsageError('--csv needs a file name.');
  const { doc, rowLabels, warnings: loadWarnings } = loadDoc(file, { csv: args.csv });
  const { errors, warnings } = validate(doc, { rowLabels });
  for (const w of [...loadWarnings, ...warnings]) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  if (!doc.recipients?.length) throw new Error(`${file}: no recipients. Add people to "recipients", or point "recipientsFile" at a CSV with rows.`);
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: guests.json -> guests-envelopes.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

function count(value, name) {
  if (value === undefined) return undefined;
  if (value === true || !/^\d+$/.test(String(value))) throw new UsageError(`--${name} needs a whole number.`);
  return Number(value);
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file, args);
      process.stdout.write(`ok: ${file} is valid (${plural(doc.recipients.length, 'recipient')})\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, args);
      const theme = option(args.theme, THEME_IDS, 'theme');
      const size = option(args.size, ENVELOPE_IDS, 'size');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-envelopes.html');
      const inkOnly = args['ink-only'] ? true : undefined;
      write(out, renderEnvelopes(doc, { theme, size, webfonts, inkOnly }));
      process.stdout.write(`wrote ${out}: ${plural(doc.recipients.length, 'envelope')}, theme ${theme || doc.theme || DEFAULT_THEME}, size ${ENVELOPES[size || doc.size || defaultSize(doc.country || 'us')].label}\n`);
      return;
    }
    case 'labels': {
      const doc = checked(file, args);
      const theme = option(args.theme, THEME_IDS, 'theme');
      const sheet = option(args.sheet, SHEET_IDS, 'sheet');
      const skip = count(args.skip, 'skip');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-labels.html');
      const r = renderLabels(doc, { theme, sheet, skip, webfonts });
      if (skip !== undefined && skip >= r.sheet.per) throw new UsageError(`--skip must be less than ${r.sheet.per}, the labels on one ${r.sheet.id} sheet.`);
      write(out, r.html);
      process.stdout.write(`wrote ${out}: ${plural(doc.recipients.length, 'label')} on ${plural(r.sheets, 'sheet')} (${r.sheet.id}, ${r.sheet.cols}×${r.sheet.rows} on ${r.sheet.paperSize.label}, like ${r.sheet.like})\n`);
      return;
    }
    case 'tracker': {
      const doc = checked(file, args);
      const theme = option(args.theme, THEME_IDS, 'theme');
      const paper = option(args.paper, PAPER_IDS, 'paper');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-tracker.html');
      const r = renderTracker(doc, { theme, paper, webfonts });
      write(out, r.html);
      const s = trackerSummary(doc);
      process.stdout.write(`wrote ${out}: ${plural(r.pages, 'page')} on ${PAPERS[r.paper].label}; ${plural(s.envelopes, 'recipient')}, ${plural(s.seats, 'seat')}, ${s.yes} coming, ${s.no} not coming, ${s.maybe + s.waiting} to hear from\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file, args);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS;
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const size = option(args.size, ENVELOPE_IDS, 'size');
      const n = count(args.recipient, 'recipient');
      if (n !== undefined && (n < 1 || n > doc.recipients.length)) throw new UsageError(`--recipient needs a number from 1 to ${doc.recipients.length}.`);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, size, index: n ? n - 1 : 0, webfonts, inkOnly: args['ink-only'] ? true : undefined }));
      process.stdout.write(`wrote ${out}: ${plural(themes.length, 'theme preview')} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${plural(pages, 'page')}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(12)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    case 'sizes': {
      if (args.json) {
        process.stdout.write(JSON.stringify({ envelopes: ENVELOPES, sheets: SHEETS, countries: Object.keys(COUNTRIES) }, null, 2) + '\n');
      } else {
        process.stdout.write('Envelopes (printed at true size, landscape):\n');
        for (const id of ENVELOPE_IDS) process.stdout.write(`  ${id.padEnd(5)} ${ENVELOPES[id].label}: ${ENVELOPES[id].use}\n`);
        process.stdout.write('Label sheets:\n');
        for (const id of SHEET_IDS) {
          const s = SHEETS[id];
          process.stdout.write(`  ${id.padEnd(12)} ${s.cols}×${s.rows} on ${PAPERS[s.paper].label}, ${s.w} × ${s.h} mm, like ${s.like}\n`);
        }
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
