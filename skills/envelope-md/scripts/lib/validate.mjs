// Validate an envelope document. Zero dependencies: this mirrors
// schema/envelope-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { ENVELOPE_IDS, SHEETS, SHEET_IDS } from './sizes.mjs';
import { COUNTRY_IDS, resolveCountry, postcodeProblem } from './address.mjs';
import { charCount } from './text.mjs';

export const DOC_LIMITS = { title: 120, subtitle: 160 };
export const FROM_LIMITS = { name: 80, line1: 80, line2: 80, city: 60, region: 40, postcode: 20 };
export const RECIPIENT_LIMITS = { name: 80, line1: 80, line2: 80, city: 60, region: 40, postcode: 20, country: 60, group: 40, note: 120 };
export const MAX_RECIPIENTS = 500;
export const RSVP_VALUES = ['yes', 'no', 'maybe', 'pending'];
export const FIELDS = ['$schema', 'title', 'subtitle', 'size', 'theme', 'lang', 'country', 'from', 'stamp', 'ornament', 'inkOnly', 'recipients', 'recipientsFile', 'labels'];
export const FROM_FIELDS = Object.keys(FROM_LIMITS);
export const RECIPIENT_FIELDS = [...Object.keys(RECIPIENT_LIMITS), 'party', 'rsvp'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

function checkTexts(obj, limits, where, errors) {
  for (const [key, max] of Object.entries(limits)) {
    const v = obj[key];
    if (v === undefined) continue;
    if (typeof v !== 'string') errors.push(`${where}: "${key}" must be text`);
    else if (charCount(v) > max) errors.push(`${where}: "${key}" has ${charCount(v)} characters; the limit is ${max}`);
  }
}

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc, { rowLabels = [] } = {}) {
  const errors = [];
  const warnings = [];
  if (!isObject(doc)) return { errors: ['the file must hold one JSON object'], warnings };
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['$schema', 'title', 'subtitle', 'size', 'theme', 'lang', 'country', 'recipientsFile']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const key of ['stamp', 'ornament', 'inkOnly']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'boolean') errors.push(`"${key}" must be true or false`);
  }
  for (const [key, max] of Object.entries(DOC_LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  if (typeof doc.size === 'string' && !ENVELOPE_IDS.includes(doc.size)) errors.push(`"size" is "${doc.size}"; use one of: ${ENVELOPE_IDS.join(', ')}`);
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (typeof doc.country === 'string' && !COUNTRY_IDS.includes(doc.country)) {
    errors.push(`"country" is "${doc.country}"; the sender's country must be one of: ${COUNTRY_IDS.join(', ')}`);
  }

  if (doc.from !== undefined) {
    if (!isObject(doc.from)) errors.push('"from" must be an object with name, line1, city and so on');
    else {
      for (const key of Object.keys(doc.from)) if (!FROM_FIELDS.includes(key)) errors.push(`from: unknown field "${key}" (allowed: ${FROM_FIELDS.join(', ')})`);
      checkTexts(doc.from, FROM_LIMITS, 'from', errors);
      if (!doc.from.line1 && !doc.from.city && !doc.from.name) errors.push('from: give at least a name, line1 or city, or remove "from"');
    }
  }

  if (doc.labels !== undefined) {
    if (!isObject(doc.labels)) errors.push('"labels" must be an object with "sheet" and "skip"');
    else {
      for (const key of Object.keys(doc.labels)) if (!['sheet', 'skip'].includes(key)) errors.push(`labels: unknown field "${key}" (allowed: sheet, skip)`);
      const { sheet, skip } = doc.labels;
      if (sheet !== undefined && !SHEET_IDS.includes(sheet)) errors.push(`labels: "sheet" is "${sheet}"; use one of: ${SHEET_IDS.join(', ')}`);
      if (skip !== undefined) {
        const per = SHEETS[sheet || 'a4-3x7'];
        if (!Number.isInteger(skip) || skip < 0 || (per && skip >= per.cols * per.rows)) {
          errors.push(`labels: "skip" must be a whole number from 0 to ${per ? per.cols * per.rows - 1 : 'the labels on a sheet minus 1'}`);
        }
      }
    }
  }

  if (doc.recipients === undefined && doc.recipientsFile === undefined) {
    errors.push('add "recipients" (a list of people) or "recipientsFile" (a CSV file)');
  }
  if (doc.recipients !== undefined) {
    if (!Array.isArray(doc.recipients)) errors.push('"recipients" must be a list of people');
    else {
      if (doc.recipients.length === 0 && doc.recipientsFile === undefined) errors.push('"recipients" is empty; add at least one person');
      if (doc.recipients.length > MAX_RECIPIENTS) errors.push(`"recipients" has ${doc.recipients.length} people; the limit is ${MAX_RECIPIENTS}. Split the list into batches.`);
      const names = new Map();
      doc.recipients.forEach((r, i) => {
        const where = rowLabels[i] || `recipients[${i}]${isObject(r) && typeof r.name === 'string' ? ` "${r.name.slice(0, 30)}"` : ''}`;
        if (!isObject(r)) return void errors.push(`${where}: each person must be an object`);
        for (const key of Object.keys(r)) if (!RECIPIENT_FIELDS.includes(key)) errors.push(`${where}: unknown field "${key}" (allowed: ${RECIPIENT_FIELDS.join(', ')})`);
        if (typeof r.name !== 'string' || r.name.trim() === '') errors.push(`${where}: "name" is required and must be non-empty text`);
        checkTexts(r, RECIPIENT_LIMITS, where, errors);
        if (r.party !== undefined && (!Number.isInteger(r.party) || r.party < 1 || r.party > 99)) errors.push(`${where}: "party" must be a whole number from 1 to 99`);
        if (r.rsvp !== undefined && !RSVP_VALUES.includes(r.rsvp)) errors.push(`${where}: "rsvp" is "${r.rsvp}"; use one of: ${RSVP_VALUES.join(', ')}`);
        if (typeof r.name === 'string' && !r.line1 && !r.city && !r.postcode) {
          errors.push(`${where}: no address. Add "line1" and "city", or at least one of them.`);
        }
        const home = doc.country || 'us';
        const id = resolveCountry(r.country) || (r.country ? null : home);
        if (typeof r.country === 'string' && r.country.trim() && !id) {
          warnings.push(`${where}: "${r.country}" is not one of the five formatted countries (${COUNTRY_IDS.join(', ')}); a generic line order is used.`);
        }
        if (id && typeof r.postcode === 'string') {
          const hint = postcodeProblem(id, r.postcode);
          if (hint) warnings.push(`${where}: ${hint}.`);
        }
        if (id && !r.postcode && r.line1) warnings.push(`${where}: no postcode. Post offices sort faster with one.`);
        if (typeof r.name === 'string') {
          const key = `${r.name.trim().toLowerCase()}|${String(r.line1 || '').trim().toLowerCase()}`;
          if (names.has(key)) warnings.push(`${where}: repeats ${names.get(key)} (same name and street). Remove one if you do not want two envelopes.`);
          else names.set(key, where);
        }
      });
    }
  }
  return { errors, warnings };
}
