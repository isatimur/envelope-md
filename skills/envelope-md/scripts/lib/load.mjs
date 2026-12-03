// Read a document file and merge its CSV recipients into one list.

import fs from 'node:fs';
import path from 'node:path';
import { csvToRecipients } from './csv.mjs';

function readText(file, what) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${what} ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
}

/**
 * Load a document. The CSV comes from `csv` (the --csv flag) or the document's
 * "recipientsFile", resolved next to the JSON file. People from the JSON list
 * come first, then the CSV rows. Returns { doc, rowLabels, warnings }.
 */
export function loadDoc(file, { csv } = {}) {
  const text = readText(file, 'the file');
  let doc;
  try {
    doc = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
  const warnings = [];
  const rowLabels = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { doc, rowLabels, warnings };

  const csvPath = csv || (typeof doc.recipientsFile === 'string' ? path.resolve(path.dirname(file), doc.recipientsFile) : null);
  if (csvPath) {
    let parsed;
    try {
      parsed = csvToRecipients(readText(csvPath, 'the CSV file'));
    } catch (e) {
      throw new Error(`${path.basename(csvPath)}: ${e.message.replace(/^CSV: /, '')}`);
    }
    const own = Array.isArray(doc.recipients) ? doc.recipients : [];
    own.forEach(() => rowLabels.push(undefined));
    doc = { ...doc, recipients: [...own, ...parsed.recipients] };
    parsed.rows.forEach((row) => rowLabels.push(`${path.basename(csvPath)} row ${row}`));
    warnings.push(...parsed.warnings);
  }
  return { doc, rowLabels, warnings };
}
