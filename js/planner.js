import { renderIncomeChart } from './incomechart.js';
import { strategyCard, conversionYears } from './strategy.js';
import { TAX_DEFAULTS } from './tax.js';
import * as S from './store.js';
import { project, summary, ssOptimizer, rothWindow, scenarioOf, netPension, netSupp, netSS, startBalances } from './engine.js';
import { stacked, lines, COL } from './charts.js';
import { esc, money, curMonth, toast, firstPlanYear } from './ui.js';

export const noPlan = () => `<div class="card"><h3>The plan isn't in your data repository yet</h3><p>Upload the <b>plan</b> folder from <b>finance-data-plan.zip</b> to the <b>finance-data</b> repository (same way as the history folder), then press <b>Sync now</b> in Settings.</p></div>`;
export const viewPlan = (plan, who) => (who === 'brett' || who === 'julie') ? Object.assign({}, plan, { only: who, actuals: {} }) : plan;
const withScenario = (plan, name) => { const p = Object.assign({}, plan, { global: Object.assign({}, plan.global, { scenario: name }) }); return p; };

function ledgerSnapshot(ppl = S.PEOPLE.map(p => p[0])) {   // average month from the ledger, one-time items left out
  for (let y = +curMonth().slice(0, 4); y >= 2025; y--) {
    if (!S.hasYear(y, ppl)) continue;
    const T = S.yearTotals(y, ppl, false), tot = o => Object.values(o).reduce((s, a) => s.map((v, i) => v + a[i]), Array(12).fill(0));
    const ex = tot(T.x), inn = tot(T.i), last = y === +curMonth().slice(0, 4) ? +curMonth().slice(5) - 1 : 12;
    const idx = ex.map((v, i) => (v > 0 && i < Math.max(1, last) ? i : -1)).filter(i => i >= 0);
    if (!idx.length) continue;
    const e = idx.reduce((s, i) => s + ex[i], 0) / idx.length, n = idx.reduce((s, i) => s + inn[i], 0) / idx.length;
    return { year: y, months: idx.length, exp: e, inc: n };
  }
  return null;
}

export function renderDashboard(root, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { root.innerHTML = noPlan(); return; }
  const who = st.who, plan = viewPlan(plan0, who), nm = who === 'julie' ? 'Julie' : 'Brett';
  const rows = project(plan), sm = summary(plan, rows), sc = scenarioOf(plan), snap = ledgerSnapshot([who]);
  const worst = sm.outcome.startsWith('Runs short');
  const scn = plan.global.scenarios.map(s => { const r = project(withScenario(plan, s.name)), q = summary(plan, r); return { name: s.name, end: q.ending, min: q.min, out: q.outcome, cur: s.name === plan.global.scenario }; });
  const shown = rows.filter(r => r.year >= firstPlanYear()), yrs = shown.map(r => r.year);
  root.innerHTML = `
  <p class="note" style="margin:0 0 10px"><b>${nm}'s plan on its own:</b> ${nm}'s accounts, pension${who === 'brett' ? ', supplement' : ''} and Social Security, everyday spending and Medicare, and half of the travel and one-time costs.</p>
  ${[plan0.brett, plan0.julie].some(x => x.status !== 'final') ? `<p class="note" style="margin:0 0 10px">Still estimates: ${[plan0.brett, plan0.julie].filter(x => x.status !== 'final').map(x => esc(x.name)).join(' and ')}'s retirement numbers. Mark them Final in Plan inputs once confirmed.</p>` : ''}
  <div class="grid g4" style="margin-bottom:14px">
    <div class="kpi"><small>${nm}: savings &amp; investments today</small><b>${money(sm.start)}</b><span>All accounts plus leave payouts</span></div>
    <div class="kpi"><small>In ${sm.endYear}</small><b class="${worst ? 'exp' : ''}">${money(sm.ending)}</b><span>${esc(plan.global.scenario)} scenario</span></div>
    <div class="kpi"><small>Lowest balance on the way</small><b>${money(sm.min)}</b><span>The tightest point of the plan</span></div>
    <div class="kpi"><small>Outcome</small><b class="${worst ? 'exp' : 'inc'}" style="font-size:19px;line-height:1.5">${esc(sm.outcome)}</b><span>Inflation ${(sc.infl * 100).toFixed(1)}% · returns ${((rows[0].ret) * 100).toFixed(1)}%</span></div>
  </div>
  ${(() => { const Y = new Date().getFullYear(), left = 9 - Object.keys(((plan0.global.checklist || {})[Y]) || {}).length; return new Date().getMonth() < 2 && left > 0 ? `<p class="note" style="margin:0 0 10px"><b>It's a new year.</b> ${left} item${left > 1 ? 's' : ''} left on the yearly checklist in <b>Plan inputs</b>.</p>` : ''; })()}
  <div id="dc"></div><div id="sc"></div>
  <div class="grid g21">
    <div>
      <div class="card"><h3>Where the money is, year by year</h3>${stacked(yrs, [['Cash', 'cash'], ['Taxable', 'taxable'], ['Tax-deferred (TSP / IRA)', 'taxdef'], ['Roth', 'roth']].map(([n, k]) => ({ name: n, color: COL[k], vals: shown.map(r => r[k]) })))}</div>
    </div>
    <div>
      <div class="card"><h3>What-if scenarios</h3><table class="tbl"><thead><tr><th>Scenario</th><th>In ${sm.endYear}</th><th>Lowest</th></tr></thead><tbody>
        ${scn.map(s => `<tr class="${s.cur ? 'hl' : ''}"><td>${esc(s.name)}</td><td class="${s.out.startsWith('Runs') ? 'bad' : ''}">${money(s.end)}</td><td>${money(s.min)}</td></tr>`).join('')}</tbody></table>
        <p class="note">Change the scenario in the top-right corner.</p></div>
      <div class="card"><h3>Your ledger, average month</h3>${snap ? `<table class="tbl"><tbody><tr><td>Income</td><td class="inc">${money(snap.inc)}</td></tr><tr><td>Spending</td><td class="exp">${money(snap.exp)}</td></tr><tr class="tot"><td>Left over</td><td class="${snap.inc - snap.exp >= 0 ? 'inc' : 'exp'}">${money(snap.inc - snap.exp)}</td></tr></tbody></table><p class="note">${snap.months} months of ${snap.year}, one-time items left out.</p>` : '<p class="note">No ledger months yet.</p>'}</div>
      <div class="card"><h3>Over the whole plan (${rows[0].year}–${sm.endYear})</h3><table class="tbl"><tbody>
        <tr><td>Guaranteed income</td><td>${money(sm.guaranteed)}</td></tr><tr><td>Spending</td><td>${money(sm.expenses)}</td></tr><tr><td>Taken from savings</td><td>${money(sm.draws)}</td></tr><tr><td>Required withdrawals (RMD)</td><td>${money(sm.rmds)}</td></tr></tbody></table></div>
    </div>
  </div>`;
  renderIncomeChart(root.querySelector('#dc'), st, act);
  const sc2 = strategyCard(plan0, who, act); root.querySelector('#sc').innerHTML = sc2.html; sc2.bind(root);
}

const GROUPS = [['inc', 'Income'], ['exp', 'Spending'], ['draw', 'Where withdrawals come from'], ['bal', 'Account balances']];
export function renderProjection(root, st) {
  const plan0 = S.getPlan(); if (!plan0) { root.innerHTML = noPlan(); return; }
  const plan = viewPlan(plan0, st.who), rows = project(plan), c = st.cols;
  const m = v => Math.abs(v) < 0.5 ? '<span class="mute">·</span>' : money(v);
  const cols = [['Year', r => r.year, 'y'], ['Brett', r => r.bAge, 'a'], ['Julie', r => r.jAge, 'a']];
  const add = (grp, arr) => { if (c[grp]) cols.push(...arr.map(x => x.concat(grp))); };
  add('inc', [['Brett pension', r => m(r.bPen)], ['Supplement', r => m(r.bSupp)], ['Brett SS', r => m(r.bSS)], ['Julie pension', r => m(r.jPen)], ['Julie SS', r => m(r.jSS)], ['Pay', r => m(r.salary)]]);
  cols.push(['Income', r => m(r.income), 's']);
  add('exp', [['Living', r => m(r.living)], ['Travel', r => m(r.travel)], ['Medicare B', r => m(r.medB)], ['Planned', r => m(r.planned)]]);
  cols.push(['Spending', r => m(r.totalExp), 's'], ['Short by', r => m(r.gap), 's'], ['RMD', r => m(r.rmd)]);
  add('draw', [['From cash', r => m(r.dCash)], ['From taxable', r => m(r.dTax)], ['From TSP/IRA', r => m(r.dTD)], ['From Roth', r => m(r.dRoth)]]);
  add('bal', [['Cash', r => m(r.cash)], ['Taxable', r => m(r.taxable)], ['TSP / IRA', r => m(r.taxdef)], ['Roth', r => m(r.roth)]]);
  cols.push(['Total', r => `<b>${money(r.total)}</b>`, 's'], ['Unfunded', r => (r.unfunded > 0.5 ? `<span class="bad">${money(r.unfunded)}</span>` : '<span class="mute">·</span>')]);
  root.innerHTML = `<div class="fil"><span class="mute">Show columns:</span>${GROUPS.map(([k, n]) => `<label class="chk" style="align-items:center"><input type="checkbox" data-col="${k}"${c[k] ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>
  <div class="wrap"><table class="tbl"><thead><tr>${cols.map(x => `<th class="${x[2] === 's' ? 'sum' : ''}">${x[0]}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r => `<tr class="${r.unfunded > 0.5 ? 'warn' : r.year === +curMonth().slice(0, 4) ? 'hl' : ''}">${cols.map(x => `<td class="${x[2] === 's' ? 'sum' : ''}">${x[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note">"Short by" is what spending needs beyond guaranteed income. It is paid from cash first, then taxable, then TSP/IRA (required withdrawals come first), then Roth.</p>`;
  root.querySelectorAll('[data-col]').forEach(b => b.addEventListener('change', () => { st.cols[b.dataset.col] = b.checked; renderProjection(root, st); }));
}

export function renderSS(root) {
  const plan = S.getPlan(); if (!plan) { root.innerHTML = noPlan(); return; }
  const card = k => {
    const p = plan[k], o = ssOptimizer(p, p.fra || 67);
    return `<div class="card"><h3>${esc(p.name)} <span class="badge">full retirement age ${Math.floor(o.fra)}${o.fra % 1 ? ' and ' + Math.round((o.fra % 1) * 12) + ' months' : ''}</span></h3>
    <table class="tbl"><thead><tr><th>Claim at</th><th>Monthly</th><th>Yearly</th><th>Total by 85</th><th>Total by 90</th></tr></thead><tbody>
    ${o.options.map((x, i) => `<tr><td>${i === 0 ? '62 (earliest)' : i === 1 ? 'Full age ' + (+x.age).toFixed(2).replace(/\.?0+$/, '') : '70 (latest)'}</td><td>${money(x.monthly, 2)}</td><td>${money(x.annual)}</td><td>${money(x.by85)}</td><td>${money(x.by90)}</td></tr>`).join('')}</tbody></table>
    <p class="note">Waiting from 62 to full age pays about ${(((o.atFra / p.ssGross) - 1) * 100).toFixed(0)}% more each month. Waiting to 70 adds 8% for every year after that.</p>
    <p>Waiting until full age beats claiming at 62 if you live past <b>${o.breakevenFra.toFixed(1)}</b>. Waiting until 70 beats 62 past <b>${o.breakeven70.toFixed(1)}</b>.</p>
    <p class="note">The monthly amount at 62 is the figure entered under Plan inputs (${money(p.ssGross, 2)}). The plan currently starts ${esc(p.name)}'s benefit on ${esc(p.ssStart)}.</p></div>`;
  };
  root.innerHTML = `<div class="grid g2">${card('brett')}${card('julie')}</div>`;
}

export function renderRoth(host, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { host.innerHTML = noPlan(); return; }
  const root = document.createElement('div'); host.replaceChildren(root);
  const who = st.who === 'julie' ? 'julie' : 'brett', nm = who === 'julie' ? 'Julie' : 'Brett', w = conversionYears(plan0, who), g = plan0.global, T = TAX_DEFAULTS, tv = k => g[k] > 0 ? g[k] : T[k];
  const total = w.rows.reduce((s, r) => s + r.amount, 0), taxTotal = w.rows.reduce((s, r) => s + r.tax, 0), yes = w.rows.filter(r => r.go);
  root.innerHTML = `<div class="card"><h3>Tax numbers used here</h3><p class="note" style="margin-top:0">You each file as single, so every figure on this screen is for one person.</p><div class="form"><div class="frow"><label for="r-sd">Standard deduction<small>Single, in the year below's dollars</small></label><input id="r-sd" data-g="stdSingle" inputmode="decimal" value="${tv('stdSingle')}"></div><div class="frow"><label for="r-bt">Top of the 22% bracket<small>Taxable income, single</small></label><input id="r-bt" data-g="top22Single" inputmode="decimal" value="${tv('top22Single')}"></div><div class="frow"><label for="r-by">Those figures are for<small>The year the two amounts come from</small></label><input id="r-by" data-g="taxBase" inputmode="numeric" value="${tv('taxBase')}"></div></div></div>
  <div class="grid g3" style="margin:14px 0"><div class="kpi"><small>${nm}: years worth converting</small><b>${yes.length}</b><span>${yes.length ? yes[0].year + (yes.length > 1 ? ' to ' + yes[yes.length - 1].year : '') : 'None right now'}</span></div><div class="kpi"><small>Recommended in total</small><b>${money(total)}</b><span>Moved from TSP / IRA to Roth</span></div><div class="kpi"><small>Estimated tax on it</small><b>${money(taxTotal)}</b><span>${total > 0 ? 'About ' + (taxTotal / total * 100).toFixed(0) + '% on average' : ''}</span></div></div>
  <p class="note">The question each year is whether the next dollar of ${nm}'s income is taxed at a lower rate now than it would be later, once required withdrawals begin. ${w.later > 0 ? `The biggest required withdrawal comes in ${w.laterYear} (${money(w.peakRmd)}), where the next dollar is taxed at about <b>${Math.round(w.later * 100)}%</b>. Years with a lower rate than that are worth converting, up to the top of the 22% bracket.` : `${nm} isn't expected to have required withdrawals, so conversions would only matter for what's left to heirs.`}</p>
  <div class="wrap"><table class="tbl"><thead><tr><th>Year</th><th>Age</th><th>Taxable income before conversion</th><th>Tax rate now</th><th>Room to the 22% limit</th><th class="sum">Recommendation</th><th>Tax on it</th><th style="text-align:left">Why</th></tr></thead><tbody>
  ${w.rows.map(r => `<tr class="${r.go ? 'hl' : ''}"><td>${r.year}</td><td>${r.age}</td><td>${money(r.income)}</td><td>${Math.round(r.now * 100)}%</td><td>${money(r.room)}</td><td class="sum ${r.go ? 'good' : ''}">${r.go ? 'Convert ' + money(r.amount) : 'Skip'}</td><td>${r.go ? money(r.tax) : '–'}</td><td style="text-align:left;white-space:normal">${esc(r.why)}</td></tr>`).join('') || '<tr><td colspan="8">No years in the window.</td></tr>'}</tbody></table></div>
  <p class="note">Estimates only: federal tax for a single filer, no state tax. The tax is paid out of the converted money. Converting also raises your income for Medicare premiums two years later (IRMAA), which this doesn't count. To have the Dashboard follow this plan, turn on the Roth box above its chart. Confirm the numbers with a tax professional before converting.</p>`;
  root.querySelectorAll('[data-g]').forEach(i => i.addEventListener('change', () => { const v = parseFloat(i.value.replace(/[$,\s]/g, '')); if (!(v > 0)) return toast('That doesn\'t look like a number'); const p2 = S.getPlan(); p2.global[i.dataset.g] = v; S.savePlan(p2); renderRoth(host, st, act); }));
}
