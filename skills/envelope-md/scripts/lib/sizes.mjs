// Envelope sizes, label sheets and paper, all in millimetres.
// Envelopes are laid flat with the long edge as the width (landscape). The page
// is exactly the envelope, so a print at 100% lands on the real thing.

export const ENVELOPES = {
  dl: { w: 220, h: 110, label: 'DL (220 × 110 mm)', use: 'Letters folded in three, cards, invitations.' },
  c5: { w: 229, h: 162, label: 'C5 (229 × 162 mm)', use: 'A5 cards and A4 sheets folded once.' },
  c6: { w: 162, h: 114, label: 'C6 (162 × 114 mm)', use: 'A6 greeting cards and holiday cards.' },
  us10: { w: 241.3, h: 104.8, label: 'US #10 (9½ × 4⅛ in)', use: 'US business letters and mailings.' },
  a7: { w: 184.2, h: 133.4, label: 'A7 (7¼ × 5¼ in)', use: 'US 5×7 invitations and announcements.' },
  a2: { w: 146.1, h: 111.1, label: 'A2 (5¾ × 4⅜ in)', use: 'US 4¼×5½ cards, thank-you notes, small invitations.' },
};
export const ENVELOPE_IDS = Object.keys(ENVELOPES);

/** Where each part sits on an envelope, in mm from the top-left corner. */
export function layout(sizeId) {
  const { w, h } = ENVELOPES[sizeId];
  const margin = 8; // printers cannot reach the edge; keep every mark inside this
  const stamp = { x: w - margin - 20, y: margin, w: 20, h: 24 };
  const ret = { x: margin, y: margin, w: Math.min(w * 0.4, 76), h: 28 };
  // Right of centre and a little below the middle, clear of the stamp and of the
  // bottom 14 mm that postal sorting machines keep free for their barcode.
  const top = Math.max(h * 0.36, stamp.y + stamp.h + 5);
  const x = w * 0.4;
  const addr = { x, y: top, w: w - x - 12, h: h - 14 - top };
  return { w, h, margin, stamp, ret, addr };
}

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  letter: { w: 215.9, h: 279.4, label: 'US Letter' },
};
export const PAPER_IDS = Object.keys(PAPERS);

// Label sheets. Sizes and offsets follow the common Avery layouts; check your pack.
export const SHEETS = {
  'a4-3x7': { paper: 'a4', cols: 3, rows: 7, w: 63.5, h: 38.1, left: 7.2, top: 15.15, gapX: 2.5, gapY: 0, like: 'Avery L7160 / J8160' },
  'a4-2x8': { paper: 'a4', cols: 2, rows: 8, w: 99.1, h: 33.9, left: 4.65, top: 12.9, gapX: 2.5, gapY: 0, like: 'Avery L7162 / J8162' },
  'letter-3x10': { paper: 'letter', cols: 3, rows: 10, w: 66.7, h: 25.4, left: 5.58, top: 12.7, gapX: 3.18, gapY: 0, like: 'Avery 5160' },
  'letter-2x5': { paper: 'letter', cols: 2, rows: 5, w: 101.6, h: 50.8, left: 3.97, top: 12.7, gapX: 4.76, gapY: 0, like: 'Avery 5163' },
};
export const SHEET_IDS = Object.keys(SHEETS);
export const DEFAULT_SHEET = { a4: 'a4-3x7', letter: 'letter-3x10' };

/** Default envelope: US #10 for US senders, DL for everyone else. */
export const defaultSize = (country) => (country === 'us' ? 'us10' : 'dl');
