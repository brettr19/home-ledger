import { money } from './ui.js';
const W = 640, H = 250, L = 62, R = 14, T = 12, B = 26;
const nice = v => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
const short = v => Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : Math.abs(v) >= 1e3 ? '$' + Math.round(v / 1e3) + 'k' : '$' + Math.round(v);
function frame(years, max, body) {
  const top = nice(max), x = i => L + (W - L - R) * (years.length < 2 ? 0 : i / (years.length - 1)), y = v => T + (H - T - B) * (1 - v / top);
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = top * k / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".12"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`; }
  years.forEach((yr, i) => { if (i % 4 === 0 || i === years.length - 1) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${yr}</text>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${g}${body(x, y)}</svg>`;
}
// stacked areas: series = [{name,color,vals}]
export function stacked(years, series) {
  const tot = years.map((_, i) => series.reduce((s, a) => s + a.vals[i], 0));
  const svg = frame(years, Math.max(...tot, 1), (x, y) => {
    let base = years.map(() => 0), out = '';
    for (const s of series) {
      const up = base.map((b, i) => b + s.vals[i]);
      const pts = up.map((v, i) => `${x(i)},${y(v)}`).concat(base.map((b, i) => `${x(years.length - 1 - i)},${y(base[years.length - 1 - i])}`));
      out += `<polygon points="${pts.join(' ')}" fill="${s.color}" opacity=".9"/>`; base = up;
    }
    return out;
  });
  return svg + `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>`;
}
export function lines(years, series) {
  const svg = frame(years, Math.max(...series.flatMap(s => s.vals), 1), (x, y) => series.map(s => `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" points="${s.vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>`).join(''));
  return svg + `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>`;
}
export const COL = { cash: '#4a90a4', taxable: '#e0a030', taxdef: '#2f7d68', roth: '#8e6bbf', inc: '#2a7a4b', exp: '#c0503f' };
