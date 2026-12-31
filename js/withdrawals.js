import * as S from './store.js';
import { project, rmdAgeOf, RMD_TABLE, ACCOUNT_TYPES } from './engine.js';
import { viewPlan, noPlan } from './planner.js';
import { compare, labelOf } from './strategy.js';
import { esc, money, toast, today } from './ui.js';

const ORD0 = ['cash', 'taxable', 'taxdef', 'roth'];
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dparts = s => String(s).slice(0, 10).split('-').map(Number);
function atAge(dob, yrs) {                      // the month someone reaches an age
  const [y, m] = dparts(dob), tot = (y * 12 + (m - 1)) + Math.round(yrs * 12), yy = Math.floor(tot / 12), mm = tot % 12;
  return { y: yy, m: mm, label: MN[mm] + ' ' + yy, n: yy * 12 + mm };
}
const when = a => { const now = new Date(), nn = now.getFullYear() * 12 + now.getMonth(), diff = a.n - nn; return diff <= 0 ? 'already passed' : diff < 12 ? 'in ' + diff + ' months' : 'in ' + (diff / 12).toFixed(1).replace('.0', '') + ' years'; };
const nm = (plan, k) => plan[k].name;

export function renderWithdrawals(host, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { host.innerHTML = noPlan(); return; }
  let root = document.createElement('div'); host.replaceChildren(root);
  const plan = plan0, rows = project(plan), yr = st.wyear || Math.max(plan.global.startYear, new Date().getFullYear() + (new Date().getMonth() > 10 ? 1 : 0));
  const row = rows.find(r => r.year === yr) || rows[0], log = plan.withdrawals || [];
  const ppl = ['brett', 'julie'];
  const ages = [['Penalty-free withdrawals from TSP / IRA (age 59½)', 59.5, null], ['Earliest Social Security (62)', 62, null], ['Medicare (65)', 65, null], ['Full retirement age (Social Security)', null, 'fra'], ['Latest useful Social Security start (70)', 70, null], ['Required withdrawals begin', null, 'rmd']];
  const ageTbl = `<table class="tbl"><thead><tr><th>Milestone</th>${ppl.map(k => `<th>${esc(nm(plan, k))}</th>`).join('')}</tr></thead><tbody>${ages.map(([lab, yrs, kind]) => `<tr><td>${lab}</td>${ppl.map(k => { const y = kind === 'fra' ? plan[k].fra : kind === 'rmd' ? rmdAgeOf(plan[k]) : yrs, a = atAge(plan[k].dob, y); return `<td><b>${a.label}</b> <span class="mute">· age ${(+y).toFixed(2).replace(/\.?0+$/, '')} · ${when(a)}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
  const taken = (k, y) => log.filter(w => w.owner === k && w.date.slice(0, 4) === String(y) && w.type === 'taxdef').reduce((s, w) => s + w.amount, 0);
  const age = (k, y) => y - dparts(plan[k].dob)[0];
  const rmdCard = `<div class="grid g2">${ppl.map(k => {
    const a = age(k, yr), start = rmdAgeOf(plan[k]), req = k === 'brett' ? row.rmdB : row.rmdJ, got = taken(k, yr);
    if (a < start) { const first = dparts(plan[k].dob)[0] + start; return `<div class="card"><h3>${esc(nm(plan, k))}, ${yr}</h3><p>No required withdrawal yet. They begin in <b>${first}</b>, the year ${esc(nm(plan, k))} turns ${start}.</p><p class="note">Until then, any TSP or IRA withdrawal is by choice.</p></div>`; }
    const left = Math.max(0, req - got);
    return `<div class="card"><h3>${esc(nm(plan, k))}'s required minimum, ${yr}</h3><div class="grid g3"><div class="kpi"><small>Required (estimate)</small><b>${money(req)}</b></div><div class="kpi"><small>Taken so far</small><b>${money(got)}</b></div><div class="kpi"><small>Still to take</small><b class="${left > 0 ? 'exp' : 'inc'}">${money(left)}</b></div></div>
      <p class="note">Take it by <b>Dec 31, ${yr}</b> (your very first one can wait until April 1 of the next year). Exact amount = your Dec 31, ${yr - 1} tax-deferred balance ÷ ${(RMD_TABLE[Math.min(Math.max(a, 73), 95)] || 9.5)}.</p>
      <div class="frow"><label>Your actual Dec 31, ${yr - 1} balance<small>From your year-end statements, all tax-deferred accounts</small></label><input data-calc-bal="${k}" inputmode="decimal" placeholder="optional"></div><div class="calc" data-exact="${k}" data-div="${RMD_TABLE[Math.min(Math.max(a, 73), 95)] || 9.5}"></div></div>`;
  }).join('')}</div>`;
  const sched = rows.filter(r => r.year >= plan.global.startYear).map(r => `<tr class="${r.year === yr ? 'hl' : ''}"><td>${r.year}</td><td>${r.bAge} / ${r.jAge}</td><td>${money(r.gap)}</td><td>${r.rmd > 0.5 ? money(r.rmd) : '–'}</td><td>${r.dCash > .5 ? money(r.dCash) : '–'}</td><td>${r.dTax > .5 ? money(r.dTax) : '–'}</td><td class="sum">${r.dTD > .5 ? money(r.dTD) : '–'}</td><td>${r.dRoth > .5 ? money(r.dRoth) : '–'}</td></tr>`).join('');
  const accts = k => plan.accounts.filter(a => a.owner === k);
  const me = S.getCfg().person;
  const logRows = [...log].sort((a, b) => b.date.localeCompare(a.date)).map(w => `<tr><td>${w.date}</td><td style="text-align:left">${esc(nm(plan, w.owner))}</td><td style="text-align:left">${esc(w.acct)} <span class="badge">${esc((ACCOUNT_TYPES.find(t => t[1] === w.type) || ['', w.type])[0])}</span></td><td style="text-align:left;white-space:normal">${esc(w.note || '')}</td><td class="sum">${money(w.amount, 2)}</td><td><button class="btn dng" type="button" data-wdel="${esc(w.id)}" aria-label="Delete">×</button></td></tr>`).join('');
  const cands = compare(plan), best = cands[0], base = cands.find(c => c.key === '0'), cur = cands.find(c => (c.fill === !!plan.global.fillRothBracket) && JSON.stringify(c.order) === JSON.stringify(plan.global.drawOrder || ORD0)) || base;
  const thisY = new Date().getFullYear(), nextRow = best.rows.find(r => r.year >= thisY + (new Date().getMonth() > 10 ? 1 : 0)) || best.rows[0];
  const dTax = base.ts.reduce((s, v) => s + v, 0) - best.tax;
  const why = best === base ? 'The simplest approach comes out on top for your numbers.' : `${best.fill ? `Converting some TSP / IRA money to Roth each year before required withdrawals begin keeps ${money(Math.max(0, base.peakRmd - best.peakRmd))} a year less in required withdrawals at the peak and ` : ''}leaves you about <b>${money(best.afterTax - base.afterTax)} more after tax</b> by ${plan.global.endYear} than the simple order above (estimated federal tax over the plan: ${money(best.tax)} versus ${money(base.tax)}).`;
  const stratCard = `<div class="card"><h3>Recommended order of withdrawals</h3>
    <p style="font-size:15.5px;margin:4px 0 8px"><b>${esc(labelOf(best))}.</b></p><p>${why}</p>
    <p class="note">${nextRow.year}: under this strategy the plan takes ${money(nextRow.dCash)} from cash, ${money(nextRow.dTax)} from taxable accounts, ${money(nextRow.dTD)} from TSP / IRA${nextRow.conv > 0.5 ? ` (${money(nextRow.conv)} of it moved into Roth)` : ''}, and ${money(nextRow.dRoth)} from Roth.</p>
    <div class="btns">${cur === best ? '<span class="badge" style="margin:0">This is the strategy the plan is using now</span>' : '<button class="btn pri" id="use-strat" type="button">Use this strategy</button>'}</div>
    <details style="margin-top:10px"><summary>Compare all ${cands.length} strategies</summary><div class="wrap" style="margin-top:8px;max-height:none"><table class="tbl"><thead><tr><th>Strategy</th><th>Keeps after tax</th><th>Federal tax over the plan (est.)</th><th>Biggest required withdrawal</th><th>Moved to Roth</th><th>Lowest balance</th></tr></thead><tbody>
    ${cands.map(c => `<tr class="${c === best ? 'hl' : ''}"><td style="text-align:left;white-space:normal;min-width:300px">${esc(labelOf(c))}${c === cur ? ' <span class="badge">in use</span>' : ''}</td><td class="sum">${money(c.afterTax)}</td><td>${money(c.tax)}</td><td>${money(c.peakRmd)}</td><td>${c.conv > 0.5 ? money(c.conv) : '–'}</td><td>${money(c.min)}${c.unfunded > 1 ? ' <span class="bad">short</span>' : ''}</td></tr>`).join('')}</tbody></table></div></details>
    <p class="note" style="margin-top:8px"><b>How this is figured.</b> Each strategy is run through your whole plan: your balances, ages, pensions, supplement, Social Security, spending, inflation, growth rates, and required-withdrawal ages. Each year's federal income tax is estimated (married filing jointly, current brackets rising with inflation, no state tax, ${Math.round(0.4 * 100)}% of taxable-account withdrawals treated as growth). "Keeps after tax" is your balance at the end, less tax on the TSP / IRA money still left (assumed ${Math.round(0.22 * 100)}%), less all the tax paid along the way, counted with the growth that money could have earned. It leaves out Medicare premium surcharges, state tax, and tax law changes. It's a way to compare approaches, not tax advice. Review it with a tax professional before converting money to Roth.</p></div>`;
  root.innerHTML = `
  ${stratCard}
  <div class="nav"><button data-w="-1" aria-label="Earlier year">‹</button><h3>${yr}</h3><button data-w="1" aria-label="Later year">›</button></div>
  ${rmdCard}
  <div class="card"><h3>Key ages</h3>${ageTbl}</div>
    <div class="card"><h3>Withdrawal log</h3><p class="note">Record each withdrawal when you take it. This is a record only. After a withdrawal, update the account balances in Plan inputs.</p>
      <form id="wf" class="quick" style="grid-template-columns:130px 110px minmax(0,1fr) 130px minmax(0,1fr) auto" autocomplete="off"><label>Date<input id="w-d" type="date" value="${today()}"></label><label>Whose<select id="w-o">${ppl.map(k => `<option value="${k}"${k === me ? ' selected' : ''}>${esc(nm(plan, k))}</option>`).join('')}</select></label><label>From account<select id="w-a"></select></label><label>Amount<input id="w-m" inputmode="decimal" placeholder="0.00" style="text-align:right"></label><label>Note<input id="w-n" placeholder="Optional"></label><button class="btn pri" type="submit">Add</button></form><div id="w-err" class="err"></div>
      ${logRows ? `<table class="tbl" style="margin-top:8px"><thead><tr><th>Date</th><th>Whose</th><th>Account</th><th>Note</th><th class="sum">Amount</th><th></th></tr></thead><tbody>${logRows}</tbody></table>` : '<p class="note">Nothing logged yet.</p>'}</div>
  <div class="card"><h3>The plan's withdrawals, year by year</h3><p class="note">Where the plan expects to take money from. It spends cash first, then taxable accounts, then TSP / IRA, then Roth. Required minimums are always taken first, even when they exceed what's needed. Confirm timing with a tax professional.</p>
    <div class="wrap" style="max-height:420px"><table class="tbl"><thead><tr><th>Year</th><th>Ages (B / J)</th><th>Spending beyond income</th><th>Required minimums</th><th>From cash</th><th>From taxable</th><th class="sum">From TSP / IRA</th><th>From Roth</th></tr></thead><tbody>${sched}</tbody></table></div></div>`;
  const q = s => root.querySelector(s);
  const us = q('#use-strat'); if (us) us.addEventListener('click', () => { const p = S.getPlan(); p.global.drawOrder = best.order; p.global.fillRothBracket = best.fill; S.savePlan(p); toast('Strategy updated'); act('refresh'); });
  root.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { st.wyear = yr + +b.dataset.w; act('refresh'); }));
  const fillAcc = () => { q('#w-a').innerHTML = accts(q('#w-o').value).map((a, i) => `<option value="${i}">${esc(a.name)} (${(ACCOUNT_TYPES.find(t => t[1] === a.type) || [''])[0]})</option>`).join(''); }; fillAcc(); q('#w-o').addEventListener('change', fillAcc);
  root.querySelectorAll('[data-calc-bal]').forEach(i => i.addEventListener('input', () => { const k = i.dataset.calcBal, e = root.querySelector(`[data-exact="${k}"]`), v = parseFloat(i.value.replace(/[$,\s]/g, '')); e.textContent = v > 0 ? 'Exact required minimum: ' + money(v / +e.dataset.div, 2) : ''; }));
  q('#wf').addEventListener('submit', ev => {
    ev.preventDefault(); const err = q('#w-err'); err.textContent = '';
    const amt = parseFloat(q('#w-m').value.replace(/[$,\s]/g, '')), list = accts(q('#w-o').value), a = list[+q('#w-a').value];
    if (!(amt > 0)) { err.textContent = 'Enter an amount greater than zero.'; return; }
    if (!a) { err.textContent = 'That person has no accounts yet. Add one in Plan inputs.'; return; }
    const p = S.getPlan(); (p.withdrawals = p.withdrawals || []).push({ id: S.newId(), owner: q('#w-o').value, date: q('#w-d').value, acct: a.name, type: a.type, amount: Math.round(amt * 100) / 100, note: q('#w-n').value.trim() });
    S.savePlan(p); toast('Logged'); st.wyear = +q('#w-d').value.slice(0, 4) || yr; act('refresh');
  });
  root.querySelectorAll('[data-wdel]').forEach(b => b.addEventListener('click', () => { const p = S.getPlan(); p.withdrawals = (p.withdrawals || []).filter(w => w.id !== b.dataset.wdel); S.savePlan(p); act('refresh'); }));
}
