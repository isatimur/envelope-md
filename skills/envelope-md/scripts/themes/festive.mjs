// Festive: holiday cards. A soft, wonky serif in deep green and berry red, a
// candy-stripe border, a holly sprig and a few snowflakes.

const RED = '#b3202f';
const GREEN = '#1f5a3d';
const n = (x) => Math.round(x * 100) / 100;

/** A spiky holly leaf, drawn from the origin along +x, rotated into place. */
function hollyLeaf(x, y, deg, len = 11) {
  const pts = [];
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const spike = i % 2 === 0 ? 1 : 0.74;
    pts.push(`${n((Math.cos(a) * 0.5 + 0.5) * len * spike)} ${n(Math.sin(a) * len * 0.26 * spike)}`);
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${deg})"><path d="M${pts.join('L')}Z" fill="${GREEN}"/>` +
    `<path d="M0 0L${n(len * 0.95)} 0" stroke="#fbfcf8" stroke-opacity=".55" stroke-width=".25"/></g>`
  );
}

function snowflake(x, y, r) {
  let d = '';
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    d += `M${n(x - dx)} ${n(y - dy)}L${n(x + dx)} ${n(y + dy)}`;
    for (const s of [-1, 1]) {
      const bx = x + dx * 0.6 * s;
      const by = y + dy * 0.6 * s;
      const t = r * 0.28;
      d += `M${n(bx)} ${n(by)}l${n(Math.cos(a + 2.1) * t)} ${n(Math.sin(a + 2.1) * t)}M${n(bx)} ${n(by)}l${n(Math.cos(a - 2.1) * t)} ${n(Math.sin(a - 2.1) * t)}`;
    }
  }
  return `<path d="${d}" stroke="${GREEN}" stroke-opacity=".7" stroke-width=".22" stroke-linecap="round" fill="none"/>`;
}

export default {
  id: 'festive',
  label: 'Holiday festive',
  mood: 'A soft, wonky serif in deep green and berry red, with a candy-stripe border and a holly sprig.',
  fonts: ['Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,500;1,9..144,600'],
  deco({ w, h, addr }) {
    const r = (stroke, off) =>
      `<rect x="5" y="5" width="${n(w - 10)}" height="${n(h - 10)}" rx="2.2" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-dasharray="3.4 3.4" stroke-dashoffset="${off}"/>`;
    const border =
      r(RED, 0) + r(GREEN, -3.4) +
      `<rect x="3.2" y="3.2" width="${n(w - 6.4)}" height="${n(h - 6.4)}" rx="3" fill="none" stroke="${GREEN}" stroke-width=".18"/>` +
      `<rect x="6.8" y="6.8" width="${n(w - 13.6)}" height="${n(h - 13.6)}" rx="1.6" fill="none" stroke="${GREEN}" stroke-width=".18"/>`;
    const hx = Math.max(26, Math.min(36, addr.x * 0.45));
    const hy = h - 22;
    const holly =
      hollyLeaf(hx, hy, -155, 16) + hollyLeaf(hx, hy, -20, 16) + hollyLeaf(hx, hy, 100, 12) +
      [[-1.9, -0.6], [1.3, -1.6], [0.2, 1.7]].map(([dx, dy]) => `<circle cx="${n(hx + dx)}" cy="${n(hy + dy)}" r="1.75" fill="${RED}"/><circle cx="${n(hx + dx - 0.55)}" cy="${n(hy + dy - 0.6)}" r=".42" fill="#fff" fill-opacity=".85"/>`).join('');
    const flakes = snowflake(addr.x * 0.74, h * 0.56, 4.2) + snowflake(addr.x * 0.34, h * 0.5, 2.8) + snowflake(addr.x * 0.5, h * 0.33, 2.2);
    return border + flakes + holly;
  },
  css: `
.theme-festive{--paper:#fbfcf8;--ink:#17372b;--accent:${RED};--faint:#9db5a6;--muted:#52695d;--rule:#d9e3dc;
  --body:"Fraunces","Iowan Old Style","Hiragino Mincho ProN","Noto Serif JP","Geeza Pro",Georgia,serif;
  --display:"Fraunces","Iowan Old Style","Hiragino Mincho ProN",Georgia,serif;--mono:"Fraunces",Georgia,serif;--display-weight:600;
  --addr-size:12.5pt;--ret-size:8.4pt;--label-size:10pt}
.theme-festive .addr{text-align:center}
.theme-festive .l-name{font-weight:600;font-style:italic;font-size:1.55em;line-height:1.15;color:var(--accent);margin-bottom:.2em;font-variation-settings:"opsz" 72,"SOFT" 100,"WONK" 1}
.theme-festive .l-line{font-weight:400;line-height:1.4}
.theme-festive .l-country{margin-top:.5em;font-size:.72em;letter-spacing:.3em;font-weight:600;color:var(--ink)}
.theme-festive .ret{font-style:italic;color:var(--muted);line-height:1.32}
.theme-festive .ret .l-name{font-size:1.1em;color:var(--ink);font-weight:600;margin:0 0 .1em}
.theme-festive .stamp{border:.4mm dashed var(--accent);color:var(--accent);font-style:italic;font-weight:600;font-size:7pt;letter-spacing:.06em;text-transform:none;border-radius:1mm}
.theme-festive .label{text-align:center}
.theme-festive .label .l-name{font-size:1.3em}
.theme-festive .t-title{font-style:italic;font-size:23pt}
.theme-festive .t-head{border-bottom-color:var(--accent)}
.theme-festive .t-table th{color:var(--accent)}
`,
};
