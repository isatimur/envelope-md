// Calligraphy: a wedding envelope. A flowing script name, spaced capitals, a gold
// double frame and a hand-drawn sprig. The address block sits in the postal zone
// and is centred inside it.

const GOLD = '#a07f3d';
const n = (x) => Math.round(x * 100) / 100;

/** A leafy stem as an SVG string: leaves alternate along a quadratic curve. */
function sprig(x0, y0, x1, y1, cx, cy, leaves = 9) {
  const pt = (t) => ({
    x: (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
    y: (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
  });
  const tangent = (t) => Math.atan2(2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy), 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx));
  let out = `<path d="M${n(x0)} ${n(y0)}Q${n(cx)} ${n(cy)} ${n(x1)} ${n(y1)}" fill="none" stroke="${GOLD}" stroke-width=".35" stroke-linecap="round"/>`;
  const leaf = (p, deg, size) => {
    const rx = 3.6 * size;
    const a = (deg * Math.PI) / 180;
    const cxl = p.x + Math.cos(a) * rx * 0.95;
    const cyl = p.y + Math.sin(a) * rx * 0.95;
    return `<ellipse cx="${n(cxl)}" cy="${n(cyl)}" rx="${n(rx)}" ry="${n(1.3 * size)}" transform="rotate(${n(deg)} ${n(cxl)} ${n(cyl)})" fill="${GOLD}" fill-opacity=".2" stroke="${GOLD}" stroke-width=".2"/>`;
  };
  for (let i = 0; i < leaves; i++) {
    const t = 0.1 + (0.8 * i) / (leaves - 1);
    const side = i % 2 ? 1 : -1;
    const deg = (tangent(t) * 180) / Math.PI + side * 48;
    out += leaf(pt(t), deg, 1.05 - t * 0.45);
  }
  const tip = pt(1);
  out += leaf(tip, (tangent(1) * 180) / Math.PI, 0.7);
  for (const t of [0.34, 0.62]) {
    const p = pt(t);
    out += `<circle cx="${n(p.x)}" cy="${n(p.y)}" r=".55" fill="${GOLD}"/>`;
  }
  return out;
}

export default {
  id: 'calligraphy',
  label: 'Calligraphy wedding',
  mood: 'Script names, spaced capitals and a gold double frame. Formal, warm, made for invitations.',
  fonts: ['Pinyon+Script', 'Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500'],
  deco({ w, h, addr }) {
    const lx = Math.max(24, Math.min(58, addr.x - 28));
    const frame =
      `<rect x="4.5" y="4.5" width="${n(w - 9)}" height="${n(h - 9)}" rx="1.6" fill="none" stroke="${GOLD}" stroke-width=".3"/>` +
      `<rect x="6.2" y="6.2" width="${n(w - 12.4)}" height="${n(h - 12.4)}" rx="1" fill="none" stroke="${GOLD}" stroke-width=".12"/>`;
    const diamond = (x, y) => `<path d="M${n(x)} ${n(y - 1.5)}L${n(x + 1.5)} ${n(y)}L${n(x)} ${n(y + 1.5)}L${n(x - 1.5)} ${n(y)}Z" fill="${GOLD}"/>`;
    const dots = (x, y, dir) => `<circle cx="${n(x + dir * 3.6)}" cy="${n(y)}" r=".4" fill="${GOLD}"/><circle cx="${n(x + dir * 6)}" cy="${n(y)}" r=".25" fill="${GOLD}"/>`;
    const mid = w / 2;
    return (
      frame +
      diamond(mid, 5.35) + dots(mid, 5.35, 1) + dots(mid, 5.35, -1) +
      diamond(mid, h - 5.35) + dots(mid, h - 5.35, 1) + dots(mid, h - 5.35, -1) +
      sprig(14, h - 13, 14 + lx, h * 0.5, 14 + lx * 0.1, h * 0.58, 11)
    );
  },
  css: `
.theme-calligraphy{--paper:#fcfaf5;--ink:#2b2530;--accent:${GOLD};--faint:#c4b48c;--muted:#756c78;--rule:#e9e1d0;
  --body:"Cormorant Garamond","Iowan Old Style","Hiragino Mincho ProN","Noto Serif JP","Geeza Pro","Noto Naskh Arabic",Georgia,serif;
  --display:"Pinyon Script","Snell Roundhand","Apple Chancery","Hiragino Mincho ProN","Noto Serif JP","Geeza Pro",cursive;
  --mono:"Cormorant Garamond",Georgia,serif;--display-weight:400;--addr-size:14.5pt;--ret-size:9.5pt;--label-size:11pt}
.theme-calligraphy .addr{text-align:center}
.theme-calligraphy .l-name{font-family:var(--display);font-weight:400;font-size:2.05em;line-height:1.12;margin-bottom:.1em;color:var(--ink)}
.theme-calligraphy .l-line{font-weight:500;letter-spacing:.07em;line-height:1.38}
.theme-calligraphy .l-country{margin-top:.45em;font-size:.76em;letter-spacing:.36em;font-weight:600;color:var(--accent)}
.theme-calligraphy .ret{font-style:italic;color:var(--muted);letter-spacing:.04em;line-height:1.3}
.theme-calligraphy .ret .l-name{font-family:var(--body);font-style:italic;font-weight:600;font-size:1.12em;color:var(--ink);margin:0 0 .1em}
.theme-calligraphy .stamp{border:.25mm solid var(--faint);border-radius:.8mm;color:var(--accent);font:400 10.5pt/1 var(--display);letter-spacing:0;text-transform:none;padding-bottom:3mm}
.theme-calligraphy .label{text-align:center}
.theme-calligraphy .label .l-name{font-size:1.5em}
.theme-calligraphy .label .l-country{font-size:.7em}
.theme-calligraphy .t-title{letter-spacing:.01em;font-size:27pt;font-weight:400}
.theme-calligraphy .t-table th{color:var(--accent)}
.theme-calligraphy .t-table td.who{font-weight:600}
`,
};
