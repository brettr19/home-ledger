import { renderIncomeChart } from './incomechart.js';
import { strategyCard, conversionYears } from './strategy.js';
import { TAX_DEFAULTS } from './tax.js';
import { ledgerFor } from './inputs.js';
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

// Stress tests: the same plan under things going wrong, so you can see how much room there is
export function stressTests(plan0, who) {
  const y0 = firstPlanYear(), cases = [
    ['As planned', p => {}],
    ['Stock market falls 20% then 10% in the first two years', p => { p.global.scenarios.push({ name: 'ST', travel: 1, ret: 0, infl: 0, early: [-0.2, -0.1], earlyFrom: y0 }); }],
    ['Returns 2 points lower every year, inflation 1.5 points higher', p => { p.global.scenarios.push({ name: 'ST', travel: 1, ret: -0.02, infl: 0.015 }); }],
    ['Spending 20% higher than planned', p => { p.global.scenarios.push({ name: 'ST', travel: 1.2, ret: 0, infl: 0, living: 1.2 }); }],
    ['Travel 40% higher than planned', p => { p.global.scenarios.push({ name: 'ST', travel: 1.4, ret: 0, infl: 0 }); }],
    ['Travel 40% lower than planned', p => { p.global.scenarios.push({ name: 'ST', travel: 0.6, ret: 0, infl: 0 }); }],
    ['Lives to 100', p => { p[who].endAge = 100; }],
    ['All of those at once (crash, lower returns, higher spending, lives to 100)', p => { p.global.scenarios.push({ name: 'ST', travel: 1.2, ret: -0.02, infl: 0.015, living: 1.2, early: [-0.2, -0.1], earlyFrom: y0 }); p[who].endAge = 100; }]];
  return cases.map(([name, mod]) => {
    const p = JSON.parse(JSON.stringify(plan0)); mod(p); if (p.global.scenarios.some(s => s.name === 'ST')) p.global.scenario = 'ST';
    const v = viewPlan(p, who), rows = project(v), sm = summary(v, rows), short = rows.find(r => r.unfunded > 1);
    return { name, ending: sm.ending, min: sm.min, endYear: sm.endYear, short: short ? short.year : null, age: short ? (who === 'julie' ? short.jAge : short.bAge) : null };
  });
}
// Is the plan resting on real, current data? Each item is [level, text]; level is 'bad', 'warn' or 'ok'.
export function healthCheck(plan0, who) {
  const g = plan0.global, per = plan0[who], nm = per.name, out = [], now = Date.now(), mine = plan0.accounts.filter(a => a.owner === who);
  const yr = new Date().getFullYear(), latest = mine.reduce((m, a) => a.asOf > m ? a.asOf : m, '');
  if (latest && +latest.slice(0, 4) === g.startYear && +latest.slice(5, 7) >= 12) out.push(['bad', `The balances are dated ${latest}, but the plan starts in ${g.startYear} and replays that whole year over them. It should start in ${g.startYear + 1}.`, 'startyear']);
  const stale = mine.filter(a => !a.asOf || (now - Date.parse(a.asOf)) / 864e5 > 45);
  out.push(stale.length ? ['warn', `${stale.length} of ${nm}'s accounts haven't been updated in 45 days: ${stale.map(a => a.name).join(', ')}.`] : ['ok', 'All of the account balances are recent.']);
  const td = mine.filter(a => a.type === 'taxdef' && (a.rothPart === undefined || a.rothPart === ''));
  if (td.length) out.push(['warn', `Enter the Roth part of ${td.map(a => a.name).join(' and ')} (type 0 if there is none). Required withdrawals and conversion advice depend on it.`]);
  if (per.status !== 'final') out.push(['warn', `${nm}'s pension and Social Security numbers are still estimates. Mark them Final in Plan inputs once confirmed.`]);
  if (!per.ssFra || !per.ss70) out.push(['warn', `Enter ${nm}'s Social Security amounts at full retirement age and at 70 from the statement. The plan is estimating them.`]);
  if (who === 'julie' && !(per.lifeIns > 0)) out.push(['warn', 'Julie\'s life insurance premium is $0 here. If she keeps her coverage into retirement, enter the monthly premium.']);
  const L = ledgerFor(who);
  if (per.spendFrom === 'ledger') out.push(per.baseLive != null ? ['ok', `Everyday spending follows your ledger: ${money(per.baseLive)} a month, the average of the last 12 months.`] : ['warn', 'Everyday spending is set to follow your ledger, but it does not have 12 full months since the start month yet, so the typed number is being used.']);
  else if (L && L.months >= 3) { const diff = L.base / (per.baseMonthly || 1) - 1; out.push(Math.abs(diff) > 0.15 ? ['warn', `The ledger shows ${nm} spending ${money(L.base)} a month on everyday costs (the last ${L.months} months, one-time items left out). The plan uses ${money(per.baseMonthly)}, ${diff > 0 ? 'which is lower' : 'which is higher'} by ${Math.abs(diff * 100).toFixed(0)}%. Use the one you trust in Plan inputs.`] : ['ok', 'Everyday spending in the plan agrees with your ledger.']); }
  else out.push(['warn', 'The ledger doesn\'t have enough months yet to check the plan\'s everyday spending.']);
  if (!(plan0.planned || []).length) out.push(['warn', 'No large future costs are entered: car replacements, home improvements or repairs, a big trip, or help for family. Add them under "One-time costs" in Plan inputs.']);
  if (g.partB < 200) out.push(['warn', `Medicare Part B is set at ${money(g.partB, 2)} a month. The 2026 standard premium is $202.90.`]);
  if (g.retGrowth >= 0.07) out.push(['warn', `Investment growth is set at ${(g.retGrowth * 100).toFixed(0)}% a year before age ${g.switchAge}. That's on the hopeful side for a mix of stocks and bonds. See the stress tests below.`]);
  return out;
}
export function renderDashboard(root, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { root.innerHTML = noPlan(); return; }
  const who = st.who, plan = viewPlan(plan0, who), nm = who === 'julie' ? 'Julie' : 'Brett';
  const rows = project(plan), sm = summary(plan, rows), sc = scenarioOf(plan), snap = ledgerSnapshot([who]);
  const worst = sm.outcome.startsWith('Runs short');
  const shown = rows.filter(r => r.year >= firstPlanYear()), yrs = shown.map(r => r.year);
  root.innerHTML = `
  <p class="note" style="margin:0 0 10px"><b>${nm}'s plan on its own:</b> ${nm}'s accounts, pension${who === 'brett' ? ', supplement' : ''} and Social Security, everyday spending and Medicare, and half of the travel and one-time costs.</p>
  ${[plan0.brett, plan0.julie].some(x => x.status !== 'final') ? `<p class="note" style="margin:0 0 10px">Still estimates: ${[plan0.brett, plan0.julie].filter(x => x.status !== 'final').map(x => esc(x.name)).join(' and ')}'s retirement numbers. Mark them Final in Plan inputs once confirmed.</p>` : ''}
  <div class="grid g4" style="margin-bottom:14px">
    <div class="kpi"><small>${nm}: savings &amp; investments today</small><b>${money(sm.start)}</b><span>All of the accounts</span></div>
    <div class="kpi"><small>In ${sm.endYear}</small><b class="${worst ? 'exp' : ''}">${money(sm.ending)}</b><span>base plan</span></div>
    <div class="kpi"><small>Lowest balance on the way</small><b>${money(sm.min)}</b><span>The tightest point of the plan</span></div>
    <div class="kpi"><small>Outcome</small><b class="${worst ? 'exp' : 'inc'}" style="font-size:19px;line-height:1.5">${esc(sm.outcome)}</b><span>Inflation ${(sc.infl * 100).toFixed(1)}% · returns ${((rows[0].ret) * 100).toFixed(1)}%</span></div>
  </div>
  ${(() => { const Y = new Date().getFullYear(), left = 9 - Object.keys(((plan0.global.checklist || {})[Y]) || {}).length; return new Date().getMonth() < 2 && left > 0 ? `<p class="note" style="margin:0 0 10px"><b>It's a new year.</b> ${left} item${left > 1 ? 's' : ''} left on the yearly checklist in <b>Plan inputs</b>.</p>` : ''; })()}
  <div id="hc"></div><div id="dc"></div><div id="sc"></div>
  <div class="grid g21">
    <div>
      <div class="card"><h3>Where the money is, year by year</h3>${stacked(yrs, [['Cash', 'cash'], ['Taxable', 'taxable'], ['Tax-deferred (TSP / IRA)', 'taxdef'], ['Roth', 'roth']].map(([n, k]) => ({ name: n, color: COL[k], vals: shown.map(r => r[k]) })))}</div>
    </div>
    <div>
      <div class="card"><h3>Your ledger, average month</h3>${snap ? `<table class="tbl"><tbody><tr><td>Income</td><td class="inc">${money(snap.inc)}</td></tr><tr><td>Spending</td><td class="exp">${money(snap.exp)}</td></tr><tr class="tot"><td>Left over</td><td class="${snap.inc - snap.exp >= 0 ? 'inc' : 'exp'}">${money(snap.inc - snap.exp)}</td></tr></tbody></table><p class="note">${snap.months} months of ${snap.year}, one-time items left out.</p>` : '<p class="note">No ledger months yet.</p>'}</div>
      <div class="card"><h3>Over the whole plan (${rows[0].year}–${sm.endYear})</h3><table class="tbl"><tbody>
        <tr><td>Guaranteed income</td><td>${money(sm.guaranteed)}</td></tr><tr><td>Spending</td><td>${money(sm.expenses)}</td></tr><tr><td>Taken from savings</td><td>${money(sm.draws)}</td></tr><tr><td>Required withdrawals (RMD)</td><td>${money(sm.rmds)}</td></tr></tbody></table></div>
    </div>
  </div>`;
  const hc = healthCheck(plan0, who), bad = hc.filter(h => h[0] === 'bad').length, warn = hc.filter(h => h[0] === 'warn').length, stress = stressTests(plan0, who);
  const short = stress.filter(x => x.short).length;
  const fold = (key, head, body) => `<div class="card"><details class="fold" data-dk="${key}"${DASHOPEN[key] ? ' open' : ''}><summary><h3>${head}</h3></summary>${body}</details></div>`;
  root.querySelector('#hc').innerHTML = fold('hc', `Is the plan resting on real numbers? <span class="badge">${bad ? bad + ' to fix' : warn ? warn + ' to check' : 'all good'}</span>`, `<table class="tbl" style="margin-top:8px"><tbody>
    ${hc.map(h => `<tr><td style="width:24px">${h[0] === 'ok' ? '<span class="good">✓</span>' : h[0] === 'bad' ? '<span class="bad">✗</span>' : '<span style="color:#b7791f">!</span>'}</td><td style="text-align:left;white-space:normal">${esc(h[1])}${h[2] === 'startyear' ? ' <button class="btn pri" type="button" id="fixyear">Start the plan in ' + (plan0.global.startYear + 1) + '</button>' : ''}</td></tr>`).join('')}</tbody></table>
    <p class="note" style="margin-top:8px"><b>Not in the plan at all:</b> state income tax, Medicare income surcharges (IRMAA), tax on interest and dividends from taxable accounts, long-term care costs, and costs of helping family. A cushion for these is wise.</p>`)
    + fold('st', `Stress tests <span class="badge">${short ? short + ' of ' + stress.length + ' run short' : 'all hold up'}</span>`, `<table class="tbl" style="margin-top:8px"><thead><tr><th>If this happens</th><th>Lowest balance</th><th>In ${stress[0].endYear}</th><th style="text-align:left">Result</th></tr></thead><tbody>
    ${stress.map(s => `<tr><td style="text-align:left;white-space:normal">${esc(s.name)}</td><td>${money(s.min)}</td><td>${money(s.ending)}</td><td style="text-align:left;white-space:normal" class="${s.short ? 'bad' : 'good'}">${s.short ? 'Runs short in ' + s.short + ' at age ' + s.age : 'Holds up'}</td></tr>`).join('')}</tbody></table>
    <p class="note">The same plan with things going wrong. A plan you can count on holds up in the first few rows.</p>`);
  root.querySelectorAll('#hc details[data-dk]').forEach(d => d.addEventListener('toggle', () => { DASHOPEN[d.dataset.dk] = d.open; try { sessionStorage.setItem('hl-dash', JSON.stringify(DASHOPEN)); } catch (e) { /* fine */ } }));
  const fy = root.querySelector('#fixyear'); if (fy) fy.addEventListener('click', () => { const p = S.getPlan(); p.global.startYear += 1; S.savePlan(p); toast('The plan now starts in ' + p.global.startYear); act('refresh'); });
  renderIncomeChart(root.querySelector('#dc'), st, act);
  const sc2 = strategyCard(plan0, who, act); root.querySelector('#sc').innerHTML = sc2.html; sc2.bind(root);
}

// which dashboard cards are open; they start folded so the chart is the first thing you see, and the choice is remembered for the visit
let CENTER = null; window.addEventListener('resize', () => CENTER && CENTER());
const DASHOPEN = (() => { try { return JSON.parse(sessionStorage.getItem('hl-dash') || '{}'); } catch (e) { return {}; } })();
const GROUPS = [['inc', 'Income'], ['exp', 'Spending'], ['draw', 'Where withdrawals come from'], ['bal', 'Account balances']];
export function renderProjection(root, st) {
  const plan0 = S.getPlan(); if (!plan0) { root.innerHTML = noPlan(); return; }
  const plan = viewPlan(plan0, st.who), rows = project(plan), c = st.cols;
  const m = v => Math.abs(v) < 0.5 ? '<span class="mute">·</span>' : money(v);
  const jl = st.who === 'julie', cols = [['Year', r => r.year, 'y'], ['Age', r => jl ? r.jAge : r.bAge, 'a']];
  const add = (grp, arr) => { if (c[grp]) cols.push(...arr.map(x => x.concat(grp))); };
  add('inc', jl ? [['Pension', r => m(r.jPen)], ['Social Security', r => m(r.jSS)], ['Wages', r => m(r.salary)]] : [['Pension', r => m(r.bPen)], ['Supplement', r => m(r.bSupp)], ['Social Security', r => m(r.bSS)], ['Wages', r => m(r.salary)]]);
  cols.push(['Income', r => m(r.income), 's'], ['Total coming in', r => m(r.income + r.dCash + r.dTax + r.dTD - (r.conv || 0) + r.dRoth), 's']);   // the second is income plus everything taken out of savings that year (money moved into Roth is not coming in)
  add('exp', [['Living', r => m(r.living)], ['Travel', r => m(r.travel)], ['Medicare B', r => m(r.medB - (r.irmaa || 0))], ['Medicare surcharge', r => m(r.irmaa || 0)], ['Planned', r => m(r.planned)]]);
  cols.push(['Spending', r => m(r.totalExp), 's'], ['Short by', r => m(r.gap), 's'], ['RMD', r => m(r.rmd)]);
  add('draw', [['From cash', r => m(r.dCash)], ['From taxable', r => m(r.dTax)], ['From TSP/IRA', r => m(r.dTD)], ['From Roth', r => m(r.dRoth)]]);
  add('bal', [['Cash', r => m(r.cash)], ['Taxable', r => m(r.taxable)], ['TSP / IRA', r => m(r.taxdef)], ['Roth', r => m(r.roth)]]);
  cols.push(['Total', r => `<b>${money(r.total)}</b>`, 's'], ['Unfunded', r => (r.unfunded > 0.5 ? `<span class="bad">${money(r.unfunded)}</span>` : '<span class="mute">·</span>')]);
  const grp = x => x && GROUPS.some(g => g[0] === x[2]) ? x[2] : '', cls = (x, i) => [x[2] === 's' ? 'sum' : '', grp(x) && grp(cols[i - 1]) !== grp(x) ? 'gl' : '', grp(x) && grp(cols[i + 1]) !== grp(x) ? 'gr' : ''].filter(Boolean).join(' ');   // a line on each side of every group of columns that is turned on
  const HEAD = { inc: 'Income sources', exp: 'Spending breakdown', draw: 'Where withdrawals come from', bal: 'Account balances' };   // a heading above each group of columns that is turned on
  let gh = ''; for (let i = 0; i < cols.length;) { const g = grp(cols[i]); let n = 1; if (g) while (i + n < cols.length && grp(cols[i + n]) === g) n++; gh += g ? `<th colspan="${n}" class="gcell gl gr"><span class="gtxt">${HEAD[g]}</span></th>` : '<th class="gblank"></th>'; i += n; }
  const pick = (st.pick = st.pick || {})[st.who] = (st.pick || {})[st.who] || {};
  root.innerHTML = `<div class="fil"><span class="mute">Show columns:</span>${GROUPS.map(([k, n]) => `<label class="chk" style="align-items:center"><input type="checkbox" data-col="${k}"${c[k] ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>
  <div class="wrap"><table class="tbl yby"><thead><tr class="gh">${gh}</tr><tr class="ch">${cols.map((x, i) => `<th class="${cls(x, i)}">${x[0]}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(r => `<tr data-y="${r.year}" class="${(r.unfunded > 0.5 ? 'warn' : r.year === +curMonth().slice(0, 4) ? 'hl' : '') + (pick[r.year] ? ' pick' : '')}">${cols.map((x, i) => `<td class="${cls(x, i)}">${x[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="note"><b>Click any row to highlight it</b>, so you keep your place as you scroll across; click it again to clear. "Total coming in" is income plus everything taken out of savings that year, not counting money moved into Roth. Compare it with Spending: when it is larger, the extra is a required withdrawal you don't need for spending, and it is saved in a taxable account or used for taxes.</p>
  <p class="note">"Short by" is what spending needs beyond guaranteed income. It is paid from cash first, then taxable, then TSP/IRA (required withdrawals come first), then Roth.</p>`;
  root.querySelectorAll('[data-col]').forEach(b => b.addEventListener('change', () => { st.cols[b.dataset.col] = b.checked; renderProjection(root, st); }));
  const wrap = root.querySelector('.wrap'), centerHeads = () => {   // keep each group heading centered over the part of its group that is on screen
    if (!wrap.isConnected) return; const age = wrap.querySelector('tr.ch th:nth-child(2)'), wr = wrap.getBoundingClientRect(), left = age ? age.getBoundingClientRect().right : wr.left, right = wr.left + wrap.clientLeft + wrap.clientWidth;
    for (const th of wrap.querySelectorAll('th.gcell')) { const t = th.firstElementChild, r = th.getBoundingClientRect(); t.style.transform = ''; const w = t.offsetWidth, vl = Math.max(r.left, left), vr = Math.min(r.right, right); if (vr - vl < w + 12) continue;
      const base = (r.left + r.right) / 2 - w / 2, want = Math.min(Math.max((vl + vr) / 2 - w / 2, r.left + 6), r.right - 6 - w); t.style.transform = `translateX(${Math.round(want - base)}px)`; } };
  wrap.addEventListener('scroll', centerHeads, { passive: true }); CENTER = centerHeads; requestAnimationFrame(centerHeads);
  root.querySelector('tbody').addEventListener('click', ev => { const tr = ev.target.closest('tr[data-y]'); if (!tr || (window.getSelection && String(window.getSelection()).length)) return; const y = tr.dataset.y; if (pick[y]) delete pick[y]; else pick[y] = true; tr.classList.toggle('pick', !!pick[y]); });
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
  <p class="note">The question each year is whether the next dollar of ${nm}'s income is taxed at a lower rate now than it would be later, once required withdrawals begin. ${w.later > 0 ? `The biggest required withdrawal comes in ${w.laterYear} (${money(w.peakRmd)}), where the next dollar is taxed at about <b>${Math.round(w.later * 100)}%</b>. Convert in years where this year's rate is at least 3 points lower, filling only the brackets that are at least 3 points below the later rate.` : `${nm} isn't expected to have required withdrawals, so conversions would only matter for what's left to heirs.`}</p>
  <div class="wrap"><table class="tbl"><thead><tr><th>Year</th><th>Age</th><th>Taxable income before conversion</th><th>Tax rate now</th><th>Room under the limit</th><th class="sum">Recommendation</th><th>Tax on it</th><th style="text-align:left">Why</th></tr></thead><tbody>
  ${w.rows.map(r => `<tr class="${r.go ? 'hl' : ''}"><td>${r.year}</td><td>${r.age}</td><td>${money(r.income)}</td><td>${Math.round(r.now * 100)}%</td><td>${money(r.room)}</td><td class="sum ${r.go ? 'good' : ''}">${r.go ? 'Convert ' + money(r.amount) : 'Skip'}</td><td>${r.go ? money(r.tax) : '–'}</td><td style="text-align:left;white-space:normal">${esc(r.why)}</td></tr>`).join('') || '<tr><td colspan="8">No years in the window.</td></tr>'}</tbody></table></div>
  <p class="note">Estimates only: federal tax for a single filer, no state tax. The tax is paid out of the converted money. Converting also raises your income for Medicare premiums two years later (IRMAA), which this doesn't count. To have the Dashboard follow this plan, turn on the Roth box above its chart. Confirm the numbers with a tax professional before converting.</p>`;
  root.querySelectorAll('[data-g]').forEach(i => i.addEventListener('change', () => { const v = parseFloat(i.value.replace(/[$,\s]/g, '')); if (!(v > 0)) return toast('That doesn\'t look like a number'); const p2 = S.getPlan(); p2.global[i.dataset.g] = v; S.savePlan(p2); renderRoth(host, st, act); }));
}
