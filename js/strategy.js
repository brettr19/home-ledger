import { project, scenarioOf } from './engine.js';
import { baseOrdinary, federalTax } from './tax.js';

export const ORDERS = [
  ['Cash, then taxable, then TSP / IRA, then Roth', ['cash', 'taxable', 'taxdef', 'roth']],
  ['Taxable, then cash, then TSP / IRA, then Roth', ['taxable', 'cash', 'taxdef', 'roth']],
  ['TSP / IRA, then cash, then taxable, then Roth', ['taxdef', 'cash', 'taxable', 'roth']],
  ['Cash, then TSP / IRA, then taxable, then Roth', ['cash', 'taxdef', 'taxable', 'roth']],
];
const GAINS = 0.4;        // share of a taxable-account withdrawal that is growth (an assumption)
const HEIR = 0.22;        // tax rate assumed on whatever TSP / IRA money is left at the end

// run every strategy on this plan and score it by what you'd keep after federal income tax
export function compare(plan0) {
  const out = [];
  for (const fill of [false, true]) ORDERS.forEach(([name, order], oi) => {
    const p = JSON.parse(JSON.stringify(plan0)); p.only = undefined; p.drawPlan = {}; p.global.drawOrder = order; p.global.fillRothBracket = fill;
    const rows = project(p), infl = scenarioOf(p).infl, last = rows[rows.length - 1];
    let tax = 0, costed = 0, g = 1; const ts = rows.map(r => federalTax(p, r.year, infl, baseOrdinary(p, r) + r.dTD, GAINS * r.dTax));
    for (let i = rows.length - 1; i >= 0; i--) { tax += ts[i]; costed += ts[i] * g; g *= 1 + rows[i].ret; }
    const firstRmd = rows.find(r => r.rmd > 0.5), peakRmd = Math.max(...rows.map(r => r.rmd));
    out.push({ key: oi + (fill ? 'f' : ''), name, order, fill, rows, tax, costed, end: last.total, tdEnd: last.taxdef, afterTax: last.total - HEIR * last.taxdef - costed,
      min: Math.min(...rows.map(r => r.total)), unfunded: rows.reduce((s, r) => s + r.unfunded, 0), firstRmd, peakRmd, conv: rows.reduce((s, r) => s + (r.conv || 0), 0), ts });
  });
  out.sort((a, b) => (a.unfunded > 1 ? 1 : 0) - (b.unfunded > 1 ? 1 : 0) || b.afterTax - a.afterTax);
  return out;
}
export const labelOf = c => c.name + (c.fill ? ', and convert TSP / IRA to Roth up to the 22% bracket before required withdrawals begin' : '');
