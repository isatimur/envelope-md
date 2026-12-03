// Kraft: rustic brown paper and typewriter ink. A grain texture, a stitched
// border and a wavy rubber postmark. The texture is a filter on one layer, so
// "ink only" mode (for real kraft envelopes) drops it and keeps the ink.

const INK = '#2a1c10';
const n = (x) => Math.round(x * 100) / 100;

function postmark(cx, cy, maxX) {
  let star = '';
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 ? 2.3 : 5.4;
    star += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * rad)} ${n(cy + Math.sin(a) * rad)}`;
  }
  let waves = '';
  const x0 = cx + 14;
  const len = Math.max(10, Math.min(34, maxX - x0));
  for (let k = -2; k <= 2; k++) {
    const y = cy + k * 3.3;
    let d = `M${n(x0)} ${n(y)}`;
    for (let s = 0; s < len; s += 5) d += `q1.25 ${k % 2 ? 1.8 : -1.8} 2.5 0t2.5 0`;
    waves += `<path d="${d}" fill="none" stroke="${INK}" stroke-width=".42" stroke-linecap="round"/>`;
  }
  return (
    `<g opacity=".5" transform="rotate(-7 ${n(cx)} ${n(cy)})">` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="11.5" fill="none" stroke="${INK}" stroke-width=".7"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="9.4" fill="none" stroke="${INK}" stroke-width=".25"/>` +
    `<path d="${star}Z" fill="none" stroke="${INK}" stroke-width=".4" stroke-linejoin="round"/>${waves}</g>`
  );
}

export default {
  id: 'kraft',
  label: 'Kraft rustic',
  mood: 'Typewriter ink on brown kraft paper, with a stitched border and a wavy rubber postmark.',
  fonts: ['Special+Elite'],
  deco({ w, h, addr }) {
    const texture =
      '<defs><filter id="kraft-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="7"/>' +
      '<feColorMatrix values="0 0 0 0 .25  0 0 0 0 .16  0 0 0 0 .08  0 0 0 .9 -.28"/></filter>' +
      '<radialGradient id="kraft-glow" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#4a2c10" stop-opacity=".26"/></radialGradient></defs>' +
      `<g class="tex"><rect width="${w}" height="${h}" filter="url(#kraft-grain)" opacity=".55"/><rect width="${w}" height="${h}" fill="url(#kraft-glow)"/></g>`;
    const stitch = `<rect x="4.6" y="4.6" width="${n(w - 9.2)}" height="${n(h - 9.2)}" rx="1.2" fill="none" stroke="${INK}" stroke-width=".45" stroke-dasharray="2.4 1.5" stroke-linecap="round" opacity=".7"/>`;
    const px = Math.min(addr.x * 0.52, 44);
    return texture + stitch + postmark(Math.max(20, px), h * 0.66, addr.x - 12);
  },
  css: `
.theme-kraft{--paper:#c8a272;--ink:${INK};--accent:#6b3f1d;--faint:#5a3d22;--muted:#4a3320;--rule:#a98657;
  --body:"Special Elite","American Typewriter","Courier New","Hiragino Mincho ProN","Noto Serif JP","Geeza Pro",monospace;
  --display:"Special Elite","American Typewriter","Courier New",monospace;--mono:"Special Elite","Courier New",monospace;--display-weight:400;
  --addr-size:12.5pt;--ret-size:7.8pt;--label-size:9.5pt}
.theme-kraft .addr{text-align:start;line-height:1.42;letter-spacing:.03em}
.theme-kraft .l-name{font-size:1.28em;text-transform:uppercase;letter-spacing:.07em;margin-bottom:.4em;padding-bottom:.18em;border-bottom:.35mm solid var(--ink);width:fit-content;max-width:100%}
.theme-kraft .l-country{margin-top:.55em;letter-spacing:.34em;font-size:.82em}
.theme-kraft .ret{text-transform:uppercase;letter-spacing:.09em;line-height:1.4}
.theme-kraft .ret .l-name{font-size:1.05em;border:0;padding:0;margin:0 0 .15em;letter-spacing:.09em}
.theme-kraft .stamp{border:.5mm dashed var(--faint);color:var(--faint);font-size:6pt;letter-spacing:.18em;border-radius:.6mm}
.theme-kraft .label{text-align:start}
.theme-kraft .label .l-name{font-size:1.1em;margin-bottom:.2em}
.theme-kraft .t-title{text-transform:uppercase;letter-spacing:.05em;font-size:18pt;font-weight:400}
.theme-kraft .t-table{font-family:var(--body)}
.theme-kraft .t-table th{color:var(--accent)}
.theme-kraft .t-table td.who{font-weight:400}
.theme-kraft.ink-only .tex{display:none}
`,
};
