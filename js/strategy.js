import * as S from './store.js';
import { project, scenarioOf } from './engine.js';
import { esc, money, toast, firstPlanYear } from './ui.js';
import { baseOrdinary, federalTax, capForRate, marginalRate, BRACKET_RATES, stateTax } from './tax.js';

export const ORDERS = [
  ['Cash, then taxable, then TSP / IRA, then Roth', ['cash', 'taxable', 'taxdef', 'roth']],
  ['Taxable, then cash, then TSP / IRA, then Roth', ['taxable', 'cash', 'taxdef', 'roth']],
  ['TSP / IRA, then cash, then taxable, then Roth', ['taxdef', 'cash', 'taxable', 'roth']],
  ['Cash, then TSP / IRA, then taxable, then Roth', ['cash', 'taxdef', 'taxable', 'roth']],
];
const GAINS = 0.4;        // share of a taxable-account withdrawal that is growth (an assumption)
const HEIR = 0.22;        // tax rate assumed on whatever TSP / IRA money is left at the end

// run every strategy on this plan and score it by what you'd keep after federal income tax
export function compare(plan0, who) {
  const out = [];
  for (const fill of [0, .12, .22, .24]) ORDERS.forEach(([name, order], oi) => {
    const p = JSON.parse(JSON.stringify(plan0)); p.only = who; p.drawPlan = {}; p.global.draw = { [who]: { order, fillRate: fill } };
    const rows = project(p), infl = scenarioOf(p).infl, last = rows[rows.length - 1];
    let tax = 0, costed = 0, g = 1; const ts = rows.map(r => federalTax(p, r.year, infl, baseOrdinary(p, r) + r.dTD, GAINS * r.dTax) + stateTax(p, r.year, infl, r, r.dTD));
    for (let i = rows.length - 1; i >= 0; i--) { tax += ts[i]; costed += Math.max(0, ts[i] - (rows[i].convTax || 0) - (rows[i].drawTax || 0)) * g; g *= 1 + rows[i].ret; }   // tax on TSP / IRA draws and conversions is already out of the balances; only capital-gains tax is counted here
    const firstRmd = rows.find(r => r.rmd > 0.5), peakRmd = Math.max(...rows.map(r => r.rmd));
    out.push({ key: oi + (fill ? 'f' + fill : ''), name, order, fill, rows, tax, costed, end: last.total, tdEnd: last.taxdef, afterTax: last.total - HEIR * last.taxdef - costed,
      min: Math.min(...rows.map(r => r.total)), unfunded: rows.reduce((s, r) => s + r.unfunded, 0), firstRmd, peakRmd, conv: rows.reduce((s, r) => s + (r.conv || 0), 0), ts });
  });
  const rank = c => c.afterTax * (c.fill ? 0.995 : 1);   // conversions must win by at least half a percent to be worth the effort and the risk of tax-law changes
  out.sort((a, b) => (a.unfunded > 1 ? 1 : 0) - (b.unfunded > 1 ? 1 : 0) || rank(b) - rank(a));
  return out;
}
export const settingOf = (plan, who) => { const d = (plan.global.draw || {})[who] || {}; return { order: d.order || ORDERS[0][1], fill: Number(d.fillRate) || (d.fill ? 0.22 : 0) }; };
export const labelOf = c => c.name + (c.fill ? `, and convert TSP / IRA to Roth up to the top of the ${Math.round(c.fill * 100)}% bracket before required withdrawals begin` : '');

// the "Recommended order of withdrawals" card for one person; returns html and a function that wires its button
export function strategyCard(plan0, who, act) {
  const nm = who === 'brett' ? 'Brett' : 'Julie', cands = compare(plan0, who), best = cands[0], base = cands.find(c => c.key === '0');
  const st = settingOf(plan0, who), cur = cands.find(c => c.fill === st.fill && JSON.stringify(c.order) === JSON.stringify(st.order)) || base;
  const endY = plan0.global.endYear, nextRow = best.rows.find(r => r.year >= new Date().getFullYear() + (new Date().getMonth() > 10 ? 1 : 0)) || best.rows[0];
  const why = best === base ? 'The simplest approach comes out on top for these numbers.' : `${best.fill ? `Converting some TSP / IRA money to Roth each year before required withdrawals begin brings the biggest required withdrawal down from ${money(base.peakRmd)} to ${money(best.peakRmd)}, and ` : ''}leaves about <b>${money(best.afterTax - base.afterTax)} more after tax</b> by ${endY} than the simple order (estimated federal tax over the plan: ${money(best.tax)} versus ${money(base.tax)}).`;
  const html = `<div class="card"><h3>Recommended order of withdrawals for ${nm}</h3>
    <p style="font-size:15.5px;margin:4px 0 8px"><b>${esc(labelOf(best))}.</b></p><p>${why}</p>
    <p class="note">${nextRow.year}: this strategy takes ${money(nextRow.dCash)} from cash, ${money(nextRow.dTax)} from taxable accounts, ${money(nextRow.dTD)} from TSP / IRA${nextRow.conv > 0.5 ? ` (${money(nextRow.conv)} of it moved into Roth, with ${money(nextRow.convTax)} of tax paid from cash or other savings)` : ''}, and ${money(nextRow.dRoth)} from Roth.</p>
    <div class="btns">${cur === best ? '<span class="badge" style="margin:0">This is the strategy the plan is using now</span>' : '<button class="btn pri" id="use-strat" type="button">Use this strategy</button>'}</div>
    <details style="margin-top:10px"><summary>Compare all ${cands.length} strategies</summary><div class="wrap" style="margin-top:8px;max-height:none"><table class="tbl"><thead><tr><th>Strategy</th><th>Keeps after tax</th><th>Federal tax over the plan (est.)</th><th>Biggest required withdrawal</th><th>Moved to Roth</th><th>Lowest balance</th></tr></thead><tbody>
    ${cands.map(c => `<tr class="${c === best ? 'hl' : ''}"><td style="text-align:left;white-space:normal;min-width:300px">${esc(labelOf(c))}${c === cur ? ' <span class="badge">in use</span>' : ''}</td><td class="sum">${money(c.afterTax)}</td><td>${money(c.tax)}</td><td>${money(c.peakRmd)}</td><td>${c.conv > 0.5 ? money(c.conv) : '–'}</td><td>${money(c.min)}${c.unfunded > 1 ? ' <span class="bad">short</span>' : ''}</td></tr>`).join('')}</tbody></table></div></details>
    <p class="note" style="margin-top:8px"><b>How this is figured.</b> Each strategy is run through ${nm}'s own plan: ${nm}'s accounts, ages, pension, Social Security, spending, inflation, growth and required-withdrawal age. Each year's federal income tax is estimated (half of a joint return, current brackets rising with inflation, no state tax, ${Math.round(GAINS * 100)}% of taxable-account withdrawals treated as growth). "Keeps after tax" is the ending balance, less tax on the TSP / IRA money still left (assumed ${Math.round(HEIR * 100)}%), less all the tax paid along the way, counted with the growth that money could have earned. It leaves out Medicare premium surcharges, state tax and tax law changes. It's a way to compare approaches, not tax advice. Review it with a tax professional before converting money to Roth.</p></div>`;
  const bind = root => { const b = root.querySelector('#use-strat'); if (b) b.addEventListener('click', () => { const p = S.getPlan(); p.global.draw = p.global.draw || {}; p.global.draw[who] = { order: best.order, fillRate: best.fill }; S.savePlan(p); toast('Strategy updated'); act('refresh'); }); };
  return { html, bind };
}

// Year by year: should this person convert TSP / IRA money to Roth, and how much?
// Compares the tax rate paid on the next dollar this year with the rate those dollars would face later as required withdrawals.
export function conversionYears(plan0, who) {
  const mk = fill => { const p = JSON.parse(JSON.stringify(plan0)); p.only = who; p.drawPlan = {}; p.global.draw = { [who]: { order: settingOf(plan0, who).order, fillRate: fill } }; return { p, rows: project(p) }; };
  const a = mk(0), p0 = a.p, infl = scenarioOf(p0).infl, per = p0[who], bY = +String(per.dob).slice(0, 4), first = +String(per.retDate).slice(0, 4) + 1;
  const rmdAge = per.rmdAge || 75, last = bY + rmdAge - 1;
  const ord0 = r => baseOrdinary(p0, r) + r.dTD;
  const peak = a.rows.reduce((m, r) => r.rmd > m.rmd ? r : m, a.rows[0]);
  const later = peak.rmd > 0.5 ? marginalRate(p0, peak.year, infl, ord0(peak)) : 0, laterYear = peak.year;
  const rate = BRACKET_RATES.filter(x => x <= later - 0.03 + 1e-9).pop() || 0;
  // the table describes the plan run the way you would follow it: the recommended bracket filled every year, tax paid from cash, so cash runs out sooner and later years shift
  const b = rate ? mk(rate) : a, p = b.p;
  const out = b.rows.filter(r => r.year >= first && r.year <= last && r.year >= firstPlanYear()).map(r => {
    const conv = r.conv || 0, o = baseOrdinary(p, r) + r.dTD - conv, cap = rate ? capForRate(p, r.year, infl, rate) : 0, now = marginalRate(p, r.year, infl, o), bal = r.taxdef + conv;
    const room = conv, go = rate > 0 && conv > 500 && now <= rate, tax = go ? r.convTax : 0;   // a gap of less than 3 points isn't worth the risks (Medicare premiums, tax law changes)
    let why;
    if (bal < 500) why = 'No TSP / IRA money left to convert';
    else if (!(later > 0)) why = 'No required withdrawals expected, so there is nothing to get ahead of';
    else if (!rate || now > rate) why = later > now ? `Taxed at ${Math.round(now * 100)}% now versus about ${Math.round(later * 100)}% later: too close to be worth it` : `Taxed at ${Math.round(now * 100)}% now, and about ${Math.round(later * 100)}% later, so waiting costs no more`;
    else if (room <= 500) why = `This year's income already fills the ${Math.round(rate * 100)}% bracket`;
    else why = `Taxed at ${Math.round(now * 100)}% now versus about ${Math.round(later * 100)}% later. Converts up to the top of the ${Math.round(rate * 100)}% bracket`;
    return { year: r.year, age: who === 'julie' ? r.jAge : r.bAge, income: o, now, later, room, amount: go ? room : 0, tax, go, why, bal };
  });
  return { rows: out, later, laterYear, peakRmd: peak.rmd };
}
