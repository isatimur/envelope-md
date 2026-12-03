// Minimal: a clean grotesque, one blue accent, crop marks in the corners.
// Left-aligned and quiet. The structure does the decorating.

const BLUE = '#2338ff';
const INK = '#111214';
const n = (x) => Math.round(x * 100) / 100;

export default {
  id: 'minimal',
  label: 'Modern minimal',
  mood: 'A clean grotesque, tight spacing, one electric blue accent and crop marks. Calm and exact.',
  fonts: ['Hanken+Grotesk:wght@300;400;500;600;700'],
  deco({ w, h, addr }) {
    const mark = (x, y) => `<path d="M${n(x - 2)} ${n(y)}h4M${n(x)} ${n(y - 2)}v4" stroke="${INK}" stroke-opacity=".45" stroke-width=".18" fill="none"/>`;
    const mid = addr.y + addr.h / 2;
    return (
      mark(5, 5) + mark(w - 5, 5) + mark(5, h - 5) + mark(w - 5, h - 5) +
      `<path d="M${n(addr.x - 7)} ${n(mid - 13)}V${n(mid + 13)}" stroke="${BLUE}" stroke-width=".55" fill="none"/>` +
      `<rect x="8" y="${n(h - 10.4)}" width="1.8" height="1.8" fill="${BLUE}"/>`
    );
  },
  css: `
.theme-minimal{--paper:#f6f6f3;--ink:${INK};--accent:${BLUE};--faint:#8b8e96;--muted:#6a6d75;--rule:#dcdcd7;
  --body:"Hanken Grotesk","Helvetica Neue",Arial,"Hiragino Sans","Noto Sans JP","Geeza Pro","Noto Sans Arabic",sans-serif;
  --display:"Hanken Grotesk","Helvetica Neue",Arial,sans-serif;--mono:"Hanken Grotesk","Helvetica Neue",Arial,sans-serif;--display-weight:600;
  --addr-size:11.5pt;--ret-size:7.2pt;--label-size:9.5pt}
.theme-minimal .addr{text-align:start;font-weight:400;line-height:1.42}
.theme-minimal .l-name{font-weight:600;font-size:1.2em;letter-spacing:-.01em;margin-bottom:.28em}
.theme-minimal .l-country{margin-top:.6em;font-size:.68em;letter-spacing:.26em;font-weight:600;color:var(--accent)}
.theme-minimal .ret{text-transform:uppercase;letter-spacing:.13em;font-weight:500;line-height:1.5;color:var(--muted)}
.theme-minimal .ret .l-name{font-weight:700;color:var(--ink);margin:0 0 .2em;font-size:1em;letter-spacing:.13em}
.theme-minimal .stamp{border:.2mm solid var(--ink);color:var(--ink);font-weight:600;font-size:5.4pt;letter-spacing:.2em}
.theme-minimal .label{text-align:start}
.theme-minimal .label .l-name{font-size:1.08em}
.theme-minimal .t-title{letter-spacing:-.02em;font-size:22pt}
.theme-minimal .t-table th{color:var(--accent)}
`,
};
