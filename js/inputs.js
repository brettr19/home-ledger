import * as S from './store.js';
import { project, summary, scenarioOf, netPension, netSupp, netSS, ACCOUNT_TYPES } from './engine.js';
import { noPlan } from './planner.js';
import { esc, money, parseAmt, toast, curMonth } from './ui.js';

const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, p, v) => { const ks = p.split('.'), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
const show = (v, kind) => v == null || v === '' ? '' : kind === 'pct' ? +(v * 100).toFixed(3) : kind === 'money2' ? Number(v).toFixed(2) : kind === 'num' ? +Number(v).toFixed(4) : kind === 'money' ? Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }) : v;
const read = (s, kind) => {
  if (kind === 'date' || kind === 'text') return s;
  if (s === '') return null;
  const n = Number(String(s).replace(/[$,%\s]/g, '')); if (!Number.isFinite(n)) return undefined;
  return kind === 'pct' ? Math.round(n * 1e5) / 1e7 : n;
};
const F = (label, path, kind, hint, plan) => `<div class="frow"><label for="f-${path}">${label}${hint ? `<small>${hint}</small>` : ''}</label><input id="f-${path}" data-p="${path}" data-k="${kind}" ${kind === 'date' ? 'type="date"' : 'inputmode="decimal"'} value="${esc(show(get(plan, path), kind))}"></div>`;
const CALC = (label, id) => `<div class="frow"><label>${label}</label><div class="calc" data-calc="${id}"></div></div>`;

const TRAVEL = { groceries: .82, dining: .82, food_unsplit: .82, entertainment: .35, travel: 0, transportation: .15 };
function ledgerFor(person) {
  for (let y = +curMonth().slice(0, 4); y >= 2025; y--) {
    if (!S.hasYear(y, [person])) continue;
    const T = S.yearTotals(y, [person], false), last = y === +curMonth().slice(0, 4) ? Math.max(1, +curMonth().slice(5) - 1) : 12;
    let idx = []; for (let i = 0; i < last; i++) if (Object.values(T.x).reduce((s, a) => s + a[i], 0) > 0) idx.push(i);
    idx = idx.slice(-6);          // most recent six full months, so old costs (like the house) drop out
    if (!idx.length) continue;
    let rec = 0, pay = 0; for (const i of idx) { for (const [c, a] of Object.entries(T.x)) rec += a[i] * (c in TRAVEL ? 1 - TRAVEL[c] : 1); pay += (T.i.paycheck || [])[i] || 0; }
    return { year: y, last: idx[idx.length - 1], months: idx.length, base: rec / idx.length, pay: pay / idx.length };
  }
  return null;
}

export function renderInputs(host, st) {
  let root = document.createElement('div'); host.replaceChildren(root);   // fresh node, so listeners never stack up
  const plan = S.getPlan(); if (!plan) { root.innerHTML = noPlan(); return; }
  const g = plan.global, person = k => {
    const p = plan[k], L = ledgerFor(k);
    return `<div class="card"><h3>${esc(p.name)}'s retirement <span class="badge">${p.status === 'final' ? 'Numbers are final' : 'Numbers are estimates'}</span></h3>
    <div class="frow"><label>Status of these numbers<small>Switch to Final once the retirement office confirms them</small></label><select data-p="${k}.status" data-k="text"><option value="estimate"${p.status !== 'final' ? ' selected' : ''}>Estimate</option><option value="final"${p.status === 'final' ? ' selected' : ''}>Final</option></select></div>
    ${F('Date of birth', k + '.dob', 'date', '', plan)}${F('Retirement date', k + '.retDate', 'date', '', plan)}
    <div class="sec" style="margin-top:12px">Pension (monthly)</div>
    ${F('Gross pension', k + '.grossPension', 'money2', '', plan)}${F('Health insurance (FEHB)', k + '.fehb', 'money2', '', plan)}${F('Dental / vision', k + '.dentalVision', 'money2', '', plan)}${F('Tax withheld', k + '.taxWh', 'money2', '', plan)}${F('Life insurance', k + '.lifeIns', 'money2', '', plan)}${CALC('Net pension per month', k + '.pen')}
    ${k === 'brett' ? `<div class="sec" style="margin-top:12px">FERS supplement (monthly)</div>${F('Gross supplement', 'brett.suppGross', 'money2', '', plan)}${F('Tax rate', 'brett.suppTax', 'pct', '%', plan)}${F('Starts', 'brett.suppStart', 'date', '', plan)}${F('Ends', 'brett.suppEnd', 'date', '', plan)}${CALC('Net supplement per month', 'brett.supp')}` : ''}
    <div class="sec" style="margin-top:12px">Social Security (monthly)</div>
    ${F('Amount if claimed at 62', k + '.ssGross', 'money2', 'From your SSA statement', plan)}${F('Tax rate', k + '.ssTax', 'pct', '%', plan)}${F('Starts', k + '.ssStart', 'date', '', plan)}${F('Full retirement age', k + '.fra', 'num', 'years, e.g. 66.83', plan)}${F('Amount at full retirement age', k + '.ssFra', 'money2', 'From SSA statement (optional)', plan)}${F('Amount at 70', k + '.ss70', 'money2', 'From SSA statement (optional)', plan)}${CALC('Net Social Security per month', k + '.ss')}
    <div class="sec" style="margin-top:12px">Living costs and pay</div>
    ${F('Everyday spending per month', k + '.baseMonthly', 'money2', 'Without travel', plan)}${F('Take-home pay while working', k + '.netSalary', 'money2', 'Per month', plan)}${F('Plan through age', k + '.endAge', 'num', '', plan)}${F('Annual leave hours', k + '.alHours', 'num', 'Paid out at retirement', plan)}${F('Pay per hour', k + '.alRate', 'money2', '', plan)}
    ${L ? `<div class="note" id="sug-${k}" style="margin-top:8px">From your ledger (last ${L.months} full months, through ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][L.last]} ${L.year}): everyday spending about <b>${money(L.base)}</b> a month${L.pay ? ', take-home pay about <b>' + money(L.pay) + '</b>' : ''}. <button type="button" class="btn" data-use="${k}" data-b="${L.base.toFixed(2)}" data-n="${L.pay.toFixed(2)}">Use these</button></div>` : ''}</div>`;
  };
  const accRows = plan.accounts.map((a, i) => `<tr><td><select data-arr="accounts" data-i="${i}" data-f="owner"><option value="brett"${a.owner === 'brett' ? ' selected' : ''}>Brett</option><option value="julie"${a.owner === 'julie' ? ' selected' : ''}>Julie</option></select></td><td><input data-arr="accounts" data-i="${i}" data-f="name" data-k="text" value="${esc(a.name)}" style="width:100%;text-align:left"></td><td><select data-arr="accounts" data-i="${i}" data-f="type">${ACCOUNT_TYPES.map(([n, v]) => `<option value="${v}"${a.type === v ? ' selected' : ''}>${n}</option>`).join('')}</select></td><td><input data-arr="accounts" data-i="${i}" data-f="balance" data-k="money" inputmode="decimal" value="${esc(show(a.balance, 'money'))}" style="width:130px"></td><td><button type="button" class="btn dng" data-del="accounts" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const plRows = (plan.planned || []).map((a, i) => `<tr><td><input data-arr="planned" data-i="${i}" data-f="year" data-k="num" value="${esc(a.year)}" style="width:80px"></td><td><input data-arr="planned" data-i="${i}" data-f="amount" data-k="money" inputmode="decimal" value="${esc(show(a.amount, 'money'))}" style="width:120px"></td><td><input data-arr="planned" data-i="${i}" data-f="label" data-k="text" value="${esc(a.label || '')}" style="width:100%;text-align:left"></td><td><button type="button" class="btn dng" data-del="planned" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const acYears = Object.keys(plan.actuals || {}).sort();
  const acRows = acYears.map(y => `<tr><td>${y}</td>${['cash', 'taxable', 'taxdef', 'roth', 'expenses'].map(f => `<td><input data-act="${y}" data-f="${f}" data-k="money" inputmode="decimal" value="${esc(show(plan.actuals[y][f], 'money'))}" style="width:110px"></td>`).join('')}<td><button type="button" class="btn" data-ledgersp="${y}">Use ledger spending</button></td><td><button type="button" class="btn dng" data-delact="${y}" aria-label="Remove">×</button></td></tr>`).join('');
  const scRows = g.scenarios.map((s, i) => `<tr><td><input data-arr="scenarios" data-i="${i}" data-f="name" data-k="text" value="${esc(s.name)}" style="width:100%;text-align:left"></td><td><input data-arr="scenarios" data-i="${i}" data-f="travel" data-k="num" value="${s.travel}" style="width:70px"></td><td><input data-arr="scenarios" data-i="${i}" data-f="ret" data-k="pct" value="${show(s.ret, 'pct')}" style="width:70px"></td><td><input data-arr="scenarios" data-i="${i}" data-f="infl" data-k="pct" value="${show(s.infl, 'pct')}" style="width:70px"></td></tr>`).join('');
  root.innerHTML = `<div class="grid g21"><div>
    <div class="card"><h3>Assumptions for the whole plan</h3><div class="form">
      <div>${F('First year of the plan', 'global.startYear', 'num', '', plan)}${F('Last year of the plan', 'global.endYear', 'num', '', plan)}${F('Inflation', 'global.inflation', 'pct', '% a year', plan)}${F('Investment growth', 'global.retGrowth', 'pct', '% a year, until the switch age', plan)}${F('Growth once more conservative', 'global.retConserv', 'pct', '% a year', plan)}${F('Switch age (Julie)', 'global.switchAge', 'num', '', plan)}</div>
      <div>${F('Travel budget', 'global.travelBudget', 'money', 'Per year, today\'s dollars', plan)}${F('Medicare Part B', 'global.partB', 'money2', 'Per month, per person', plan)}${F('Health insurance increase', 'global.fehbInc', 'pct', '% a year', plan)}${F('Pay raise while working', 'global.salaryRaise', 'pct', '% a year', plan)}${F('Standard deduction', 'global.stdDed', 'money', 'For the Roth window', plan)}${F('Top of 22% bracket', 'global.bracketTop', 'money', 'Taxable income', plan)}</div></div></div>
    <div class="grid g2">${person('brett')}${person('julie')}</div>
    <div class="card"><h3>Accounts</h3><table class="tbl"><thead><tr><th>Owner</th><th>Account</th><th>Kind</th><th>Balance</th><th></th></tr></thead><tbody>${accRows}</tbody></table>
      <p class="note"><b>Cash</b> = checking and savings. <b>Taxable</b> = investment accounts and annuities. <b>Tax-deferred</b> = TSP and traditional IRAs. <b>Roth</b> = Roth IRA.</p><div class="btns"><button type="button" class="btn" data-add="accounts">+ Add account</button></div></div>
    <div class="card"><h3>One-time costs you're planning</h3>${plRows ? `<table class="tbl"><thead><tr><th>Year</th><th>Amount</th><th>What for</th><th></th></tr></thead><tbody>${plRows}</tbody></table>` : '<p class="note">None yet. Examples: a new car, a roof, a family trip.</p>'}<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-add="planned">+ Add a cost</button></div></div>
    <div class="card"><h3>Year-end check-in</h3><p class="note">Your ledger tracks money coming in and going out, not what your accounts are worth. Each January, enter the real year-end balances here (from your statements) and the plan will start from those instead of its own estimate. Spending can come straight from the ledger.</p>${acRows ? `<table class="tbl"><thead><tr><th>Year</th><th>Cash</th><th>Taxable</th><th>TSP / IRA</th><th>Roth</th><th>Spending</th><th></th><th></th></tr></thead><tbody>${acRows}</tbody></table>` : ''}<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-add="actuals">+ Add a year</button></div></div>
    <div class="card"><h3>What-if scenarios</h3><table class="tbl"><thead><tr><th>Name</th><th>Travel ×</th><th>Returns +/−</th><th>Inflation +/−</th></tr></thead><tbody>${scRows}</tbody></table><p class="note">Travel × multiplies the travel budget. Returns and inflation are added to the assumptions above (percent points).</p></div>
    <div class="card"><h3>If one of you passes away</h3><div class="form"><div>${F('Pension the survivor keeps', 'survivor.pct', 'pct', '% of the other pension', plan)}</div><div>${F('Spending factor', 'survivor.factor', 'num', '1 = same as now, .75 = 75%', plan)}</div></div></div>
  </div>
  <aside style="position:sticky;top:12px;align-self:start"><div class="card" id="live"></div></aside></div>`;
  const live = () => {
    const rows = project(plan), sm = summary(plan, rows), sc = scenarioOf(plan);
    root.querySelector('#live').innerHTML = `<h3>What this does</h3><div class="kpi" style="border:0;padding:0;box-shadow:none"><small>${esc(g.scenario)} · in ${sm.endYear}</small><b class="${sm.outcome.startsWith('Runs') ? 'exp' : ''}">${money(sm.ending)}</b></div>
      <p class="${sm.outcome.startsWith('Runs') ? 'bad' : 'good'}">${esc(sm.outcome)}</p><table class="tbl"><tbody><tr><td>Starting savings</td><td>${money(sm.start)}</td></tr><tr><td>Lowest point</td><td>${money(sm.min)}</td></tr><tr><td>Inflation / pension COLA</td><td>${(sc.infl * 100).toFixed(1)}% / ${(sc.cola * 100).toFixed(1)}%</td></tr></tbody></table><p class="note">Changes save automatically and sync to both of you.</p>`;
    for (const [id, f] of [['brett.pen', () => netPension(plan.brett)], ['julie.pen', () => netPension(plan.julie)], ['brett.supp', () => netSupp(plan.brett)], ['brett.ss', () => netSS(plan.brett)], ['julie.ss', () => netSS(plan.julie)]]) { const e = root.querySelector(`[data-calc="${id}"]`); if (e) e.textContent = money(f(), 2); }
  };
  live();
  const commit = () => { S.savePlan(plan); live(); };
  root.addEventListener('change', ev => {
    const el = ev.target; if (!el.dataset) return;
    const bad = () => { toast('That doesn\'t look like a number'); };
    if (el.dataset.p) { const v = read(el.value, el.dataset.k); if (v === undefined) return bad(); set(plan, el.dataset.p, el.dataset.k === 'text' ? el.value : v); if (el.dataset.p.endsWith('.status')) { return commit(), st.refresh(); } return commit(); }
    if (el.dataset.arr) { const v = el.dataset.f === 'owner' || el.dataset.f === 'type' ? el.value : read(el.value, el.dataset.k || 'text'); if (v === undefined) return bad(); const arr = el.dataset.arr === 'scenarios' ? g.scenarios : plan[el.dataset.arr]; const old = arr[+el.dataset.i].name; arr[+el.dataset.i][el.dataset.f] = v; if (el.dataset.arr === 'scenarios' && el.dataset.f === 'name' && g.scenario === old) g.scenario = v; return commit(), el.dataset.arr === 'scenarios' && el.dataset.f === 'name' ? st.refresh() : 0; }
    if (el.dataset.act) { const v = read(el.value, 'money'); if (v === undefined) return bad(); const a = plan.actuals[el.dataset.act]; if (v === null) delete a[el.dataset.f]; else a[el.dataset.f] = v; return commit(); }
  });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.use) { const k = b.dataset.use; plan[k].baseMonthly = +b.dataset.b; if (+b.dataset.n) plan[k].netSalary = +b.dataset.n; commit(); return st.refresh(); }
    if (b.dataset.del) { plan[b.dataset.del].splice(+b.dataset.i, 1); commit(); return st.refresh(); }
    if (b.dataset.ledgersp) { const y = +b.dataset.ledgersp, T = S.yearTotals(y, S.PEOPLE.map(p => p[0]), true), tot = Object.values(T.x).reduce((s, a) => s + a.reduce((q, v) => q + v, 0), 0); if (!(tot > 0)) return toast('No ledger spending for ' + y + ' yet'); plan.actuals[y].expenses = Math.round(tot * 100) / 100; commit(); return st.refresh(); }
    if (b.dataset.delact) { delete plan.actuals[b.dataset.delact]; commit(); return st.refresh(); }
    if (b.dataset.add === 'accounts') plan.accounts.push({ id: 'a' + Date.now().toString(36), owner: S.getCfg().person, name: 'New account', type: 'cash', balance: 0 });
    else if (b.dataset.add === 'planned') (plan.planned = plan.planned || []).push({ year: g.startYear + 1, amount: 0, label: '' });
    else if (b.dataset.add === 'actuals') { plan.actuals = plan.actuals || {}; let y = g.startYear; while (plan.actuals[y]) y++; plan.actuals[y] = {}; }
    else return;
    commit(); st.refresh();
  });
}
