// Corporate: a navy monogram, a teal rule and a serif name on a sans address.
// Built for mailings: a company mark top left, the address in its own ruled lane.

const NAVY = '#14253d';
const TEAL = '#0b8a7a';
const n = (x) => Math.round(x * 100) / 100;

export default {
  id: 'corporate',
  label: 'Corporate',
  mood: 'A navy monogram, a teal rule and a serif name over a plain sans address. Orderly and credible.',
  fonts: ['IBM+Plex+Sans:wght@400;500;600', 'IBM+Plex+Serif:wght@500;600'],
  deco({ w, h, addr, ret }) {
    const ruleY = ret.y + ret.h + 0.5;
    return (
      `<path d="M8 ${n(ruleY)}H${n(8 + ret.w)}" stroke="${TEAL}" stroke-width=".35" fill="none"/>` +
      `<rect x="8" y="${n(h - 10.4)}" width="22" height="1.2" fill="${NAVY}"/>` +
      `<rect x="31.4" y="${n(h - 10.4)}" width="10" height="1.2" fill="${TEAL}"/>`
    );
  },
  css: `
.theme-corporate{--paper:#fdfdfc;--ink:${NAVY};--accent:${TEAL};--faint:#9aa5b4;--muted:#5b6778;--rule:#dde2e8;
  --body:"IBM Plex Sans","Helvetica Neue",Arial,"Hiragino Sans","Noto Sans JP","Geeza Pro","Noto Sans Arabic",sans-serif;
  --display:"IBM Plex Serif",Georgia,"Hiragino Mincho ProN",serif;--mono:"IBM Plex Sans","Helvetica Neue",Arial,sans-serif;--display-weight:600;
  --addr-size:11.8pt;--ret-size:7.6pt;--label-size:9.6pt}
.theme-corporate .addr{text-align:start;border-inline-start:.55mm solid var(--accent);padding-inline-start:5mm;line-height:1.42}
.theme-corporate .l-name{font-family:var(--display);font-weight:600;font-size:1.24em;margin-bottom:.22em;letter-spacing:-.005em}
.theme-corporate .l-line{font-weight:400}
.theme-corporate .l-country{margin-top:.55em;font-size:.7em;letter-spacing:.24em;font-weight:600;color:var(--accent)}
.theme-corporate .ret{padding-inline-start:12.5mm;line-height:1.42;color:var(--muted)}
.theme-corporate .ret::before{content:attr(data-mono);position:absolute;inset-inline-start:0;top:0;width:9mm;height:9mm;background:var(--ink);color:#fff;
  display:grid;place-items:center;font:600 13pt/1 var(--display);text-transform:uppercase}
.theme-corporate .ret .l-name{font-family:var(--body);font-size:1.05em;font-weight:600;color:var(--ink);margin:0 0 .1em;letter-spacing:0}
.theme-corporate .stamp{border:.25mm solid var(--faint);color:var(--faint);font-weight:500;font-size:5.6pt;letter-spacing:.2em}
.theme-corporate .label{text-align:start}
.theme-corporate .label .l-name{font-size:1.1em}
.theme-corporate .t-title{font-size:20pt}
.theme-corporate .t-head{border-bottom-color:var(--ink)}
.theme-corporate .t-table th{color:var(--accent)}
`,
};
