// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/envelope-md/scripts/envelope-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'envelope-md.mjs');
const ENGINE = path.join(root, 'skills', 'envelope-md', 'scripts', 'envelope-md.mjs');
const example = path.join(root, 'examples', 'wedding-guests.json');
const inline = path.join(root, 'examples', 'pen-pals.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'envelope-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const count = (html, re) => (html.match(re) || []).length;

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.match(run(['sizes']).stdout, /us10/);
  assert.ok(JSON.parse(run(['sizes', '--json']).stdout).sheets['a4-3x7']);
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid \(10 recipients\)/);
  const bad = run(['validate', write('bad.json', { theme: 'neon', recipients: [{ name: '' }], extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.equal(run(['validate', write('broken.json', '{ "title": ')]).status, 1);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"recipients":[{"name":"A","city":"B"}]}')]);
  assert.equal(bom.status, 0, bom.stderr);
  const noRows = write('norows.json', { recipientsFile: 'header-only.csv' });
  write('header-only.csv', 'name,city\n');
  assert.match(run(['validate', noRows]).stderr, /no recipients/);
});

test('validate: a bad CSV row names the file and the row', () => {
  write('rows.csv', 'name,city,rsvp\nAda,Town,yes\nBo,Town,perhaps\n');
  const r = run(['validate', write('rows.json', { recipientsFile: 'rows.csv' })]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /rows\.csv row 3: "rsvp" is "perhaps"/);
  write('open.csv', 'name,city\n"Ada,Town\n');
  assert.match(run(['validate', write('open.json', { recipientsFile: 'open.csv' })]).stderr, /no closing quote/);
  assert.match(run(['validate', write('nofile.json', { recipientsFile: 'nope.csv' })]).stderr, /no such file/);
});

test('render writes one envelope per recipient; flags apply', () => {
  const out = path.join(tmp, 'out', 'env.html');
  const r = run(['render', example, '--theme', 'kraft', '--size', 'c5', '--ink-only', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10 envelopes, theme kraft, size C5/);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal(count(html, /<article class="env /g), 10);
  assert.match(html, /theme-kraft ink-only/);
  assert.match(html, /@page\{size:229mm 162mm/);
});

test('render defaults the output next to the input; --csv adds rows', () => {
  const input = write('note.json', { recipients: [{ name: 'A', city: 'B' }] });
  write('more.csv', 'name,city\nC,D\nE,F\n');
  const r = run(['render', input, '--csv', 'more.csv']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(count(fs.readFileSync(path.join(tmp, 'note-envelopes.html'), 'utf8'), /<article class="env /g), 3);
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('labels and tracker', () => {
  const out = path.join(tmp, 'labels.html');
  const r = run(['labels', example, '--sheet', 'a4-2x8', '--skip', '3', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /10 labels on 1 sheet \(a4-2x8/);
  assert.equal(count(fs.readFileSync(out, 'utf8'), /class="label"/g), 10);
  const t = path.join(tmp, 'tracker.html');
  const tr = run(['tracker', example, '--paper', 'letter', '--out', t]);
  assert.equal(tr.status, 0, tr.stderr);
  assert.match(tr.stdout, /1 page on US Letter; 10 recipients, 15 seats, 7 coming, 1 not coming, 7 to hear from/);
});

test('preview renders the chosen themes and recipient', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', inline, '--themes', 'kraft,minimal,festive', '--recipient', '4', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  const html = fs.readFileSync(out, 'utf8');
  assert.equal(count(html, /<figure/g), 3);
  assert.match(html, /田中 美咲 様/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--size']).status, 2);
  assert.equal(run(['labels', example, '--skip', 'x']).status, 2);
  assert.equal(run(['labels', example, '--skip', '99']).status, 2);
  assert.equal(run(['preview', example, '--recipient', '99']).status, 2);
  assert.equal(run(['validate', example, '--csv']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
