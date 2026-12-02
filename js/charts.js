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
  const max = nice(Math.max(1, ...items.map((i) => i.value), ...(avg || [])));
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

/** Dots for each level's time, with a soft trend line. values: seconds per level (oldest first). */
export function dots(values, trend, { label = 'Level times', unit = 's', h = 170 } = {}) {
  const left = 34;
  const bottom = h - 22;
  const top = 12;
  const max = nice(Math.max(...values) * 1.1);
  const step = (W - left - 10) / Math.max(1, values.length - 1);
  let body = '';
  for (const f of [0, 0.5, 1]) {
    const y = bottom - (bottom - top) * f;
    body += `<line x1="${left}" x2="${W - 4}" y1="${y}" y2="${y}" style="stroke:var(--border)" stroke-dasharray="${f ? '3 4' : ''}"/>`;
    body += `<text x="${left - 5}" y="${y + 4}" text-anchor="end" class="ax">${Math.round(max * f)}${unit}</text>`;
  }
  values.forEach((v, i) => {
    body += `<circle cx="${left + i * step}" cy="${bottom - ((bottom - top) * v) / max}" r="4" style="fill:var(--chart-2)" opacity=".85"><title>Level ${i + 1}: ${v}${unit}</title></circle>`;
  });
  if (trend) {
    const y = (x) => bottom - ((bottom - top) * Math.max(0, trend.intercept + trend.slope * x)) / max;
    body += `<line x1="${left}" y1="${y(0)}" x2="${left + (values.length - 1) * step}" y2="${y(values.length - 1)}" style="stroke:var(--chart-line)" stroke-width="3" stroke-linecap="round"/>`;
  }
  body += `<text x="${left}" y="${h - 6}" class="ax">older levels</text><text x="${W - 4}" y="${h - 6}" text-anchor="end" class="ax">latest</text>`;
  return frame(h, body, label);
}

/** "What if" chart: a soft band for the likely range and a line for the middle estimate. */
export function fan(points, { start = 0, label = 'Projection', h = 190 } = {}) {
  const left = 34;
  const bottom = h - 22;
  const top = 14;
  const max = nice(Math.max(start, ...points.map((p) => p.high)) * 1.05);
  const n = points.length;
  const x = (i) => left + ((W - left - 8) * i) / n;
  const y = (v) => bottom - ((bottom - top) * v) / max;
  let body = '';
  for (const f of [0, 0.5, 1]) {
    body += `<line x1="${left}" x2="${W - 4}" y1="${y(max * f)}" y2="${y(max * f)}" style="stroke:var(--border)" stroke-dasharray="${f ? '3 4' : ''}"/>`;
    body += `<text x="${left - 5}" y="${y(max * f) + 4}" text-anchor="end" class="ax">${Math.round(max * f)}</text>`;
  }
  const hi = [[0, start], ...points.map((p, i) => [i + 1, p.high])];
  const lo = [[0, start], ...points.map((p, i) => [i + 1, p.low])].reverse();
  body += `<polygon points="${[...hi, ...lo].map(([i, v]) => `${x(i)},${y(v)}`).join(' ')}" style="fill:var(--chart-band)"/>`;
  body += `<polyline points="${[[0, start], ...points.map((p, i) => [i + 1, p.mid])].map(([i, v]) => `${x(i)},${y(v)}`).join(' ')}" fill="none" style="stroke:var(--chart-line)" stroke-width="3" stroke-linecap="round"/>`;
  body += `<circle cx="${x(0)}" cy="${y(start)}" r="5" style="fill:var(--chart-line)"/>`;
  body += `<text x="${x(0)}" y="${h - 6}" class="ax">today</text><text x="${W - 4}" y="${h - 6}" text-anchor="end" class="ax">day ${n}</text>`;
  return frame(h, body, label);
}

/** Ring chart. parts: [{ value, label, color }] */
export function ring(parts, { centre = '', sub = '', label = 'Ring chart' } = {}) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 52;
  const c = 2 * Math.PI * r;
  let off = 0;
  let body = `<circle cx="70" cy="70" r="${r}" fill="none" style="stroke:var(--border)" stroke-width="16"/>`;
  for (const p of parts) {
    const len = (c * p.value) / total;
    if (len > 0) body += `<circle cx="70" cy="70" r="${r}" fill="none" style="stroke:${p.color}" stroke-width="16" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" stroke-linecap="butt"/>`;
    off += len;
  }
  body += `<text x="70" y="70" text-anchor="middle" class="ring-big">${esc(centre)}</text><text x="70" y="90" text-anchor="middle" class="ax">${esc(sub)}</text>`;
  const legend = parts.map((p, i) => `<g transform="translate(160 ${34 + i * 28})"><rect width="14" height="14" rx="4" style="fill:${p.color}"/><text x="22" y="12" class="lg">${esc(p.label)}: ${p.value}</text></g>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} 140" role="img" aria-label="${esc(label)}">${body}${legend}</svg>`;
}
