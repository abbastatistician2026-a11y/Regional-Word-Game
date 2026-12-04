// Small, crisp SVG charts (no chart library, almost no size). Each returns an SVG string.
// Colours come from CSS variables so charts follow light and dark mode.
const W = 340;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nice = (max) => {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (max <= m * p) return m * p;
  return 10 * p;
};

function frame(h, body, label) {
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">
  <defs><linearGradient id="barg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--chart-1)"/><stop offset="1" style="stop-color:var(--chart-2)"/></linearGradient></defs>${body}</svg>`;
}

/** Bar chart. items: [{ label, value }], options: { avg: number[] (line), unit } */
export function bars(items, { avg = null, unit = '', label = 'Bar chart', h = 170 } = {}) {
  const left = unit.length > 1 ? 50 : 30;
  const bottom = h - 22;
  const top = 12;
  // An even whole number, so the three scale lines read as whole numbers (0, 1, 2 — never 0, 1, 1).
  const max = Math.max(2, Math.ceil(nice(Math.max(1, ...items.map((i) => i.value), ...(avg || []))) / 2) * 2);
  const bw = (W - left - 6) / items.length;
  let body = '';
  for (const f of [0, 0.5, 1]) {
    const y = bottom - (bottom - top) * f;
    body += `<line x1="${left}" x2="${W - 4}" y1="${y}" y2="${y}" style="stroke:var(--border)" stroke-dasharray="${f ? '3 4' : ''}"/>`;
    body += `<text x="${left - 5}" y="${y + 4}" text-anchor="end" class="ax">${Math.round(max * f)}${esc(unit)}</text>`;
  }
  items.forEach((it, i) => {
    const bh = ((bottom - top) * it.value) / max;
    const x = left + i * bw + bw * 0.18;
    const w = bw * 0.64;
    if (it.value > 0) body += `<rect x="${x}" y="${bottom - bh}" width="${w}" height="${Math.max(bh, 2)}" rx="${Math.min(5, w / 2)}" fill="url(#barg)"><title>${esc(it.label)}: ${Math.round(it.value)}${esc(unit)}</title></rect>`;
    if (items.length <= 7 || i % Math.ceil(items.length / 7) === 0 || i === items.length - 1) {
      body += `<text x="${x + w / 2}" y="${h - 6}" text-anchor="middle" class="ax">${esc(it.label)}</text>`;
    }
  });
  if (avg) {
    const pts = avg.map((v, i) => `${left + i * bw + bw / 2},${bottom - ((bottom - top) * v) / max}`).join(' ');
    body += `<polyline points="${pts}" fill="none" style="stroke:var(--chart-line)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return frame(h, body, label);
}
