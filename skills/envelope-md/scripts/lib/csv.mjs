// A small RFC 4180 CSV parser, and the step from CSV rows to recipients.
// It handles what real exports hit: a BOM, CRLF or LF or CR line ends, quoted
// commas, "" escapes, line breaks inside quotes, blank trailing lines, and the
// semicolon or tab that European spreadsheets write instead of a comma.

/** Pick the delimiter from the header line: comma unless the header holds a semicolon or tab and no comma. */
export function detectDelimiter(text) {
  const first = text.split(/\r\n|\n|\r/, 1)[0] || '';
  if (!first.includes(',') && first.includes(';')) return ';';
  if (!first.includes(',') && first.includes('\t')) return '\t';
  return ',';
}

/** Parse CSV text into an array of rows (arrays of strings). Throws on an unclosed quote. */
export function parseCsv(input, delimiter) {
  let text = String(input ?? '');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const sep = delimiter || detectDelimiter(text);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let wasQuoted = false;
  let line = 1;
  let quoteLine = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else {
        if (c === '\n') line++;
        field += c;
      }
      continue;
    }
    if (c === '"' && field === '' && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      quoteLine = line;
    } else if (c === sep) {
      row.push(field);
      field = '';
      wasQuoted = false;
    } else if (c === '\r' || c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      wasQuoted = false;
      if (c === '\r' && text[i + 1] === '\n') i++;
      line++;
    } else field += c;
  }
  if (quoted) throw new Error(`CSV: the quoted field that starts on line ${quoteLine} has no closing quote. Add the missing " or double any quote inside the text ("").`);
  if (field !== '' || wasQuoted || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop blank lines: one empty, unquoted cell.
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

/** Column names we accept, and the recipient field each one fills. */
export const COLUMNS = {
  name: ['name', 'full_name', 'guest', 'recipient', 'addressee'],
  line1: ['line1', 'address', 'address1', 'address_1', 'street', 'address_line_1'],
  line2: ['line2', 'address2', 'address_2', 'address_line_2', 'apartment', 'unit', 'building'],
  city: ['city', 'town', 'locality'],
  region: ['region', 'state', 'county', 'province', 'prefecture'],
  postcode: ['postcode', 'post_code', 'zip', 'zipcode', 'zip_code', 'postal_code', 'plz'],
  country: ['country'],
  group: ['group', 'side', 'table', 'category'],
  party: ['party', 'seats', 'party_size', 'guests', 'count'],
  rsvp: ['rsvp', 'reply', 'status'],
  note: ['note', 'notes', 'diet', 'dietary', 'comment'],
};
const ALIAS = new Map();
for (const [field, names] of Object.entries(COLUMNS)) for (const n of names) ALIAS.set(n, field);

/** "Post Code" becomes "post_code". */
export function headerKey(cell) {
  return String(cell).trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '');
}

/**
 * Turn CSV text into recipient objects. The first row is the header and must
 * have a name column. Returns { recipients, rows, warnings }; rows[i] is the
 * 1-based line number of recipients[i], for error messages.
 */
export function csvToRecipients(text, { delimiter } = {}) {
  const table = parseCsv(text, delimiter);
  if (!table.length) throw new Error('CSV: the file is empty. Add a header row with a "name" column, then one row per guest.');
  const header = table[0].map(headerKey);
  const fields = header.map((h) => ALIAS.get(h));
  if (!fields.includes('name')) {
    throw new Error(`CSV: the header row needs a "name" column (found: ${table[0].join(', ')}). Rename the column that holds the guest names.`);
  }
  const warnings = [];
  const seen = new Set();
  header.forEach((h, i) => {
    if (!h) return;
    if (!fields[i]) warnings.push(`CSV: column "${table[0][i]}" is not used. Known columns: ${Object.keys(COLUMNS).join(', ')}.`);
    else if (seen.has(fields[i])) warnings.push(`CSV: column "${table[0][i]}" repeats "${fields[i]}"; the first one wins.`);
    seen.add(fields[i]);
  });
  const recipients = [];
  const rows = [];
  table.slice(1).forEach((cells, i) => {
    const rec = {};
    fields.forEach((field, col) => {
      if (!field || field in rec) return;
      const value = (cells[col] ?? '').trim();
      if (value !== '') rec[field] = field === 'party' && /^\d+$/.test(value) ? Number(value) : value;
    });
    if (Object.keys(rec).length) {
      recipients.push(rec);
      rows.push(i + 2);
    }
  });
  return { recipients, rows, warnings };
}
