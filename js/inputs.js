import * as S from './store.js';
import { catName } from './cats.js';
import { project, summary, scenarioOf, netPension, netSupp, netSS, ACCOUNT_TYPES } from './engine.js';
import { noPlan } from './planner.js';
import { esc, money, parseAmt, toast, curMonth } from './ui.js';

const savingsNow = plan => { const t = o => plan.accounts.filter(x => x.owner === o).reduce((n, x) => n + (Number(x.balance) || 0), 0); return { brett: t('brett'), julie: t('julie') }; };
// what each person brings in right now, per month, used to split shared travel: take-home pension, the supplement and Social Security once they have started, pay and side income that is running, and pay put into the TSP
const incomeNow = plan => { const td = new Date(), ym = td.getFullYear() + '-' + String(td.getMonth() + 1).padStart(2, '0'), day = td.toISOString().slice(0, 10), out = {};
  for (const k of ['brett', 'julie']) { const p = plan[k], on = (a, z) => (!a || String(a).slice(0, 10) <= day) && (!z || String(z).slice(0, 10) >= day);
    const run = w => (!w.start || w.start <= ym) && (w.end === 'retire' ? (!p.retDate || ym <= String(p.retDate).slice(0, 7)) : (!w.end || w.end >= ym));
    let m = 0; if (p.retDate && String(p.retDate).slice(0, 10) <= day) m += netPension(p);
    if (p.suppGross && on(p.suppStart, p.suppEnd)) m += netSupp(p);
    if (p.ssStart && String(p.ssStart).slice(0, 10) <= day) m += netSS(p);
    for (const w of [...(plan.wages || []), ...(plan.saves || [])]) if (w.owner === k && run(w)) m += +w.amount || 0;
    out[k] = Math.max(0, m); }
  return out; };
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

// Every card and every section of the side-by-side table can be folded away; what is open is remembered for the visit
const OPEN = (() => { try { return JSON.parse(sessionStorage.getItem('hl-open') || '{}'); } catch (e) { return {}; } })();
const keepOpen = () => { try { sessionStorage.setItem('hl-open', JSON.stringify(OPEN)); } catch (e) { /* fine without it */ } };
function collapsible(root) {
  for (const card of root.querySelectorAll('.card:not(#live)')) {
    const h = card.querySelector(':scope > h3'); if (!h) continue;
    const key = 'c:' + h.textContent.replace(/\d+ to do|all done/, '').trim(), d = document.createElement('details'), sm = document.createElement('summary');
    d.dataset.key = key; d.className = 'fold'; d.open = OPEN[key] !== false; sm.appendChild(h); d.appendChild(sm); while (card.firstChild) d.appendChild(card.firstChild);
    card.appendChild(d);
    d.addEventListener('toggle', () => { OPEN[key] = d.open; keepOpen(); });
  }
  for (const tbl of root.querySelectorAll('table.pt')) {
    let rows = [], cur = null;
    for (const tr of tbl.querySelectorAll('tbody > tr')) { if (tr.classList.contains('g')) { cur = { head: tr, rows: [], key: 's:' + tr.textContent.trim() }; rows.push(cur); } else if (cur) cur.rows.push(tr); }
    for (const sec of rows) {
      const apply = () => { const open = OPEN[sec.key] !== false; sec.head.classList.toggle('shut', !open); for (const r of sec.rows) r.hidden = !open; };
      sec.head.addEventListener('click', () => { OPEN[sec.key] = OPEN[sec.key] === false; keepOpen(); apply(); }); apply();
    }
  }
}

export function ledgerFor(person) {
  for (let y = +curMonth().slice(0, 4); y >= 2025; y--) {
    if (!S.hasYear(y, [person])) continue;
    const T = S.yearTotals(y, [person], false), last = y === +curMonth().slice(0, 4) ? Math.max(1, +curMonth().slice(5) - 1) : 12;
    let idx = []; for (let i = 0; i < last; i++) if (Object.values(T.x).reduce((s, a) => s + a[i], 0) > 0) idx.push(i);
    idx = idx.slice(-6);          // most recent six full months, so old costs (like the house) drop out
    if (!idx.length) continue;
    const TRAVEL = S.travelShares(); let rec = 0, pay = 0; for (const i of idx) { for (const [c, a] of Object.entries(T.x)) rec += a[i] * (c in TRAVEL ? 1 - TRAVEL[c] : 1); pay += (T.i.paycheck || [])[i] || 0; }
    return { year: y, last: idx[idx.length - 1], months: idx.length, base: rec / idx.length, pay: pay / idx.length };
  }
  return null;
}

const CHECK = [
  ['bal', 'Update every account balance', 'Use your January statements, then update the "Balance as of" date.', ''],
  ['ss', 'Social Security and pension raise (COLA)', 'Announced each October. Update the Social Security and pension amounts, and the inflation assumption if it has moved.', 'https://www.ssa.gov/cola/'],
  ['cpi', 'Inflation', 'Compare the latest 12-month change in the Consumer Price Index with the Inflation assumption.', 'https://www.bls.gov/cpi/'],
  ['fehb', 'Health insurance premiums', 'Enter the new-year FEHB, dental and vision premiums from your annuity statement.', 'https://www.opm.gov/healthcare-insurance/'],
  ['partb', 'Medicare Part B premium', 'The new monthly amount is announced each fall.', 'https://www.medicare.gov/basics/costs/medicare-costs'],
  ['tax', 'Tax brackets and standard deduction', 'Update them on the Roth conversions screen.', 'https://www.irs.gov/newsroom/'],
  ['year', 'Move the plan\'s first year forward', 'Under "Advanced: plan years" in the assumptions.', ''],
  ['costs', 'One-time costs and travel budget', 'Add what you know is coming, remove what has passed.', ''],
  ['rmd', 'Required withdrawals', 'If either of you is old enough, take this year\'s required amount. See the Withdrawals screen.', '']];
export function renderInputs(host, st) {
  let root = document.createElement('div'); host.replaceChildren(root);   // fresh node, so listeners never stack up
  const plan = S.getPlan(); if (!plan) { root.innerHTML = noPlan(); return; }
  const g = plan.global;
  const NA = '<td class="na">does not apply</td>';
  const inp = (k, f, kind) => `<td><input id="f-${k}.${f}" data-p="${k}.${f}" data-k="${kind}" ${kind === 'date' ? 'type="date"' : 'inputmode="decimal"'} value="${esc(show(plan[k][f], kind))}"></td>`;
  const LED = { brett: ledgerFor('brett'), julie: ledgerFor('julie') }, LED12 = { brett: S.ledgerBase('brett', 12), julie: S.ledgerBase('julie', 12) };
  const ROWS = [   // [label, hint, field, kind, who applies]
    ['sec', 'Basics'],
    ['Date of birth', '', 'dob', 'date', 'bj'], ['Retirement date', '', 'retDate', 'date', 'bj'],
    ['Status of these numbers', 'Switch to Final once the retirement office confirms them', 'status', 'status', 'bj'],
    ['Plan through age', '', 'endAge', 'num', 'bj'],
    ['Age required withdrawals begin', '73 if born 1951-1959, 75 if born 1960 or later', 'rmdAge', 'num', 'bj'],
    ['sec', 'Pension (monthly)'],
    ['Gross pension', '', 'grossPension', 'money2', 'bj'], ['Health insurance (FEHB)', 'Grows at the health insurance increase', 'fehb', 'money2', 'bj'], ['Dental and vision', '', 'dentalVision', 'money2', 'bj'],
    ['Tax withheld', '', 'taxWh', 'money2', 'bj'], ['Life insurance (FEGLI)', 'Taken from the pension', 'lifeIns', 'money2', 'j'],
    ['calc', 'Net pension per month', 'pen', 'bj'],
    ['sec', 'FERS supplement (monthly)'],
    ['Gross supplement', '', 'suppGross', 'money2', 'b'], ['Tax rate', '%', 'suppTax', 'pct', 'b'], ['Starts', '', 'suppStart', 'date', 'b'], ['Ends', '', 'suppEnd', 'date', 'b'],
    ['calc', 'Net supplement per month', 'supp', 'b'],
    ['sec', 'Social Security (monthly)'],
    ['Amount if claimed at 62', 'From the SSA statement', 'ssGross', 'money2', 'bj'], ['Amount at full retirement age', 'From the SSA statement', 'ssFra', 'money2', 'bj'], ['Amount at 70', 'From the SSA statement', 'ss70', 'money2', 'bj'],
    ['Starts', 'The plan starts it on this date', 'ssStart', 'date', 'bj'], ['Tax rate', '% guess for tax on benefits', 'ssTax', 'pct', 'bj'],
    ['calc', 'Net Social Security per month', 'ss', 'bj'],
    ['sec', 'Everyday life'],
    ['Everyday spending per month', 'Without travel. Used until the ledger has a full year (12 months) from the start month below.', 'baseMonthly', 'money2', 'bj'], ['Plan everyday spending from', '', 'spendFrom', 'spendsrc', 'bj'], ['ledger'],
    ['Start counting the ledger from', 'Skip months from before your retired life began', 'ledgerFrom', 'month', 'bj'],
  ];
  const peopleTable = `<table class="tbl pt"><thead><tr><th></th><th>${esc(plan.brett.name)}</th><th>${esc(plan.julie.name)}</th></tr></thead><tbody>${ROWS.map(r => {
    if (r[0] === 'sec') return `<tr class="g"><td colspan="3">${r[1]}</td></tr>`;
    if (r[0] === 'calc') return `<tr><td>${r[1]}</td>${['brett', 'julie'].map(k => r[3].includes(k[0]) ? `<td class="calc" data-calc="${k}.${r[2]}"></td>` : NA).join('')}</tr>`;
    if (r[0] === 'ledger') return `<tr><td>Your ledger says<small>Last six full months, one-time items left out</small></td>${['brett', 'julie'].map(k => { const L = LED[k]; return L ? `<td class="led">${money(L.base)} a month<br><button type="button" class="btn" data-use="${k}" data-b="${L.base.toFixed(2)}" data-n="${L.pay.toFixed(2)}">Use this</button></td>` : '<td class="na">no ledger months yet</td>'; }).join('')}</tr>`;
    if (r[3] === 'spendsrc') return `<tr><td>Plan everyday spending from<small>Follow the ledger to have it update itself</small></td>${['brett', 'julie'].map(k => { const L = LED12[k]; return `<td><select data-p="${k}.spendFrom" data-k="text"><option value="typed"${plan[k].spendFrom !== 'ledger' ? ' selected' : ''}>The number above</option><option value="ledger"${plan[k].spendFrom === 'ledger' ? ' selected' : ''}>My ledger (updates itself)</option></select>${plan[k].spendFrom === 'ledger' ? `<small style="display:block">${L && L.months >= (plan[k].ledgerMin || 12) ? 'Using ' + money(L.base) + ' a month, the average of ' + L.months + ' months (' + L.from + ' to ' + L.to + ')' : 'Not enough ledger months yet (' + (L ? L.months : 0) + ' of 12 since ' + (plan[k].ledgerFrom || '2027-01') + '), so the number above is used'}</small>` : ''}</td>`; }).join('')}</tr>`;
    const [label, hint, f, kind, who] = r;
    return `<tr><td>${label}${hint ? `<small>${hint}</small>` : ''}</td>${['brett', 'julie'].map(k => !who.includes(k[0]) ? NA : kind === 'month' ? `<td><input type="month" data-p="${k}.ledgerFrom" data-k="text" value="${esc(plan[k].ledgerFrom || '2027-01')}"></td>` : kind === 'status' ? `<td><select data-p="${k}.status" data-k="text"><option value="estimate"${plan[k].status !== 'final' ? ' selected' : ''}>Estimate</option><option value="final"${plan[k].status === 'final' ? ' selected' : ''}>Final</option></select></td>` : inp(k, f, kind)).join('')}</tr>`;
  }).join('')}</tbody></table>`;
  const stale = a => !a.asOf || (Date.now() - Date.parse(a.asOf)) / 864e5 > 45;
  const accRows = plan.accounts.map((a, i) => `<tr data-row="${i}"><td class="grip" draggable="true" data-grip="${i}" title="Drag to move this account up or down (within the same person's accounts)">⠿</td><td><select data-arr="accounts" data-i="${i}" data-f="owner"><option value="brett"${a.owner === 'brett' ? ' selected' : ''}>Brett</option><option value="julie"${a.owner === 'julie' ? ' selected' : ''}>Julie</option></select></td><td><input data-arr="accounts" data-i="${i}" data-f="name" data-k="text" value="${esc(a.name)}" style="width:100%;text-align:left"></td><td><select data-arr="accounts" data-i="${i}" data-f="type">${ACCOUNT_TYPES.map(([n, v]) => `<option value="${v}"${a.type === v ? ' selected' : ''}>${n}</option>`).join('')}</select></td><td><input data-arr="accounts" data-i="${i}" data-f="balance" data-k="money" inputmode="decimal" value="${esc(show(a.balance, 'money'))}" style="width:104px"></td><td>${a.type === 'taxdef' ? `<input data-arr="accounts" data-i="${i}" data-f="rothPart" data-k="money" inputmode="decimal" value="${esc(show(a.rothPart || 0, 'money'))}" style="width:84px" title="How much of this account is Roth">` : '<span class="mute">–</span>'}</td><td><input data-arr="accounts" data-i="${i}" data-f="growth" data-k="num" inputmode="decimal" value="${esc(show(a.growth, 'num'))}" placeholder="plan" style="width:62px" title="Leave blank to use the plan's rate for this kind of account"></td><td${stale(a) ? ' class="stale"' : ''}><input type="date" data-arr="accounts" data-i="${i}" data-f="asOf" data-k="date" value="${esc(a.asOf || '')}" style="width:124px;text-align:left">${stale(a) ? '<small>Out of date</small>' : ''}</td><td><button type="button" class="btn dng" data-del="accounts" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const wgRows = (plan.wages || []).map((w, i) => `<tr><td><select data-arr="wages" data-i="${i}" data-f="owner">${['brett', 'julie'].map(k => `<option value="${k}"${w.owner === k ? ' selected' : ''}>${esc(plan[k].name)}</option>`).join('')}</select></td><td><input data-arr="wages" data-i="${i}" data-f="label" data-k="text" value="${esc(w.label || '')}" placeholder="Rover, part-time job…" style="width:100%;text-align:left"></td><td><input data-arr="wages" data-i="${i}" data-f="amount" data-k="money" inputmode="decimal" value="${esc(show(w.amount, 'money'))}" style="width:100px"></td><td><input type="month" data-arr="wages" data-i="${i}" data-f="start" data-k="text" value="${esc(w.start || '')}"></td><td>${w.end === 'retire' ? '<span class="note">at retirement</span>' : `<input type="month" data-arr="wages" data-i="${i}" data-f="end" data-k="text" value="${esc(w.end || '')}">`}</td><td style="text-align:center"><input type="checkbox" data-arr="wages" data-i="${i}" data-f="paye"${w.paye ? ' checked' : ''} aria-label="Tax already taken out"></td><td><button type="button" class="btn dng" data-del="wages" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const svRows = (plan.saves || []).map((w, i) => `<tr><td><select data-arr="saves" data-i="${i}" data-f="owner">${['brett', 'julie'].map(k => `<option value="${k}"${w.owner === k ? ' selected' : ''}>${esc(plan[k].name)}</option>`).join('')}</select></td><td><input data-arr="saves" data-i="${i}" data-f="label" data-k="text" value="${esc(w.label || '')}" placeholder="TSP Roth, TSP catch-up…" style="width:100%;text-align:left"></td><td><input data-arr="saves" data-i="${i}" data-f="amount" data-k="money" inputmode="decimal" value="${esc(show(w.amount, 'money'))}" style="width:100px"></td><td><select data-arr="saves" data-i="${i}" data-f="into"><option value="roth"${w.into !== 'taxdef' ? ' selected' : ''}>Roth</option><option value="taxdef"${w.into === 'taxdef' ? ' selected' : ''}>Traditional (pre-tax)</option></select></td><td><input type="month" data-arr="saves" data-i="${i}" data-f="start" data-k="text" value="${esc(w.start || '')}"></td><td>${w.end === 'retire' ? '<span class="note">at retirement</span>' : `<input type="month" data-arr="saves" data-i="${i}" data-f="end" data-k="text" value="${esc(w.end || '')}">`}</td><td><button type="button" class="btn dng" data-del="saves" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const plRows = (plan.planned || []).map((a, i) => `<tr><td><input data-arr="planned" data-i="${i}" data-f="year" data-k="num" value="${esc(a.year)}" style="width:70px"></td><td><input data-arr="planned" data-i="${i}" data-f="amount" data-k="money" inputmode="decimal" value="${esc(show(a.amount, 'money'))}" style="width:110px"></td><td><input data-arr="planned" data-i="${i}" data-f="label" data-k="text" value="${esc(a.label || '')}" style="width:100%;text-align:left"></td><td><select data-arr="planned" data-i="${i}" data-f="who">${[['both', 'Both'], ['brett', 'Brett'], ['julie', 'Julie']].map(([v, n]) => `<option value="${v}"${(a.who || 'both') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></td><td><input data-arr="planned" data-i="${i}" data-f="every" data-k="num" value="${a.every || ''}" placeholder="once" style="width:70px"></td><td><button type="button" class="btn dng" data-del="planned" data-i="${i}" aria-label="Remove">×</button></td></tr>`).join('');
  const acYears = Object.keys(plan.actuals || {}).sort();
  const acRows = acYears.map(y => `<tr><td>${y}</td>${['cash', 'taxable', 'taxdef', 'roth', 'expenses'].map(f => `<td><input data-act="${y}" data-f="${f}" data-k="money" inputmode="decimal" value="${esc(show(plan.actuals[y][f], 'money'))}" style="width:110px"></td>`).join('')}<td><button type="button" class="btn" data-ledgersp="${y}">Use ledger spending</button></td><td><button type="button" class="btn dng" data-delact="${y}" aria-label="Remove">×</button></td></tr>`).join('');
  const CY = new Date().getFullYear(), done = ((g.checklist || {})[CY]) || {}, left = CHECK.filter(c => !done[c[0]]).length;
  const checklist = `<div class="card"><h3>Yearly checklist for ${CY} <span class="badge">${left ? left + ' to do' : 'all done'}</span></h3><p class="note">Once a year, bring these up to date.</p><table class="tbl"><tbody>${CHECK.map(([id, t, d, u]) => `<tr><td style="width:30px"><input type="checkbox" data-chk="${id}"${done[id] ? ' checked' : ''}></td><td style="text-align:left;white-space:normal"><b>${t}</b><small style="display:block">${d}${u ? ` <a href="${u}" target="_blank" rel="noopener">Look it up</a>` : ''}</small></td></tr>`).join('')}</tbody></table></div>`;
  root.innerHTML = `<div class="grid g21"><div>
    ${checklist}
    <div class="card"><h3>Assumptions for the whole plan</h3><div class="form">
      <div><h4 class="fhead">Growth and inflation</h4>${F('Inflation', 'global.inflation', 'pct', '% a year', plan)}${F('Investment growth', 'global.retGrowth', 'pct', '% a year, early on', plan)}${F('Growth once more conservative', 'global.retConserv', 'pct', '% a year', plan)}${F('Switch to conservative at age', 'global.switchAge', 'num', 'Each person\'s own age', plan)}${F('Cash and savings growth', 'global.cashGrowth', 'pct', '% a year on savings, money market and checking. Blank uses 3%.', plan)}${F('Taxable accounts: yearly income', 'global.taxableYield', 'pct', '% of balance paid out as dividends and interest, taxed every year. Blank uses 2%.', plan)}</div>
      <div><h4 class="fhead">Costs</h4>${F('Health insurance increase', 'global.fehbInc', 'pct', '% a year', plan)}${F('Medicare Part B', 'global.partB', 'money2', 'Per month, per person, from 65', plan)}${F('Travel budget', 'global.travelBudget', 'money', 'Per year, today\'s dollars (about ' + money((g.travelBudget || 0) / 12) + ' a month)', plan)}<div class="frow"><label for="f-tb">Brett pays this share of travel<small>Julie pays the rest (percent)</small></label><input id="f-tb" data-p="global.travelBrett" data-k="pct" inputmode="decimal" value="${esc(show(g.travelBrett == null ? 0.5 : g.travelBrett, 'pct'))}"></div><div class="frow"><label>Or split by savings<small>Uses what each of you has in accounts today: Brett ${money(savingsNow(plan).brett)}, Julie ${money(savingsNow(plan).julie)}. Press it again when balances change.</small></label><button type="button" class="btn" data-fillsplit="1">Fill in from savings</button></div><div class="frow"><label>Or split by income<small>Uses what each of you brings in today: Brett ${money(incomeNow(plan).brett)}, Julie ${money(incomeNow(plan).julie)} a month. Press it again when things change.</small></label><button type="button" class="btn" data-fillsplit="income">Fill in from income</button></div></div></div>
      <details style="margin-top:10px"><summary>Advanced: how much of each ledger category counts as travel</summary><p class="note">When everyday spending comes from the ledger, this share of each category is treated as trip spending, because the travel budget already covers it. The Travel category itself always counts 100%.</p><div class="form">${[['food', 'Groceries and dining out'], ['entertainment', 'Entertainment'], ['transportation', 'Transportation (gas, charging, tolls)']].map(([k, n]) => `<div class="frow"><label for="ts-${k}">${n}<small>percent counted as travel</small></label><input id="ts-${k}" data-ts="${k}" inputmode="decimal" value="${esc(show((g.travelShares || {})[k] ?? S.TRAVEL_DEFAULTS[k], 'pct'))}"></div>`).join('')}</div></details>
      <details style="margin-top:10px"><summary>Advanced: plan years</summary><div class="form" style="margin-top:8px"><div>${F('First year of the plan', 'global.startYear', 'num', 'Move forward each January', plan)}</div></div><p class="note">The last year of each plan comes from the "Plan through age" you enter for each person in the table below (${plan.brett.dob ? +plan.brett.dob.slice(0, 4) + (+plan.brett.endAge || 0) : '?'} for ${esc(plan.brett.name)}, ${plan.julie.dob ? +plan.julie.dob.slice(0, 4) + (+plan.julie.endAge || 0) : '?'} for ${esc(plan.julie.name)}).</p></details></div>
    <div class="card"><h3>Brett and Julie, side by side</h3>${peopleTable}</div>
    <div class="card"><h3>How everyday spending is worked out</h3><p class="note">Ledger average, minus the part that is travel (your travel budget already covers it). Yearly bills such as insurance and taxes only show up when they are paid, so the plan waits for 12 full months from the start month before it follows the ledger. Until then it uses the typed number.</p>
    <div class="grid g2">${['brett', 'julie'].map(k => { let L = LED12[k], pre = false; if (!L) { L = S.ledgerBase(k, 12, { ignoreFrom: true }); pre = true; } if (!L) return `<div><b>${esc(plan[k].name)}</b><p class="note">No ledger months yet.</p></div>`; const ok = !pre && L.months >= (plan[k].ledgerMin || 12);
      return `<div><b>${esc(plan[k].name)}</b><p class="note">${pre ? 'Preview only: your most recent ' + L.months + ' months (' + L.from + ' to ' + L.to + '), because none are on or after the start month yet.' : L.months + ' months, ' + L.from + ' to ' + L.to + (ok ? '. This is what the plan uses.' : '. Not used yet: needs 12.')}</p>
      <table class="tbl"><thead><tr><th>Category</th><th>A month</th><th>Travel</th><th>Everyday</th></tr></thead><tbody>${L.rows.map(r => `<tr><td>${esc(catName('x', r.cat))}</td><td>${money(r.avg)}</td><td>${r.travel ? money(r.travel) : '-'}</td><td>${money(r.keep)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${money(L.raw)}</td><td>${money(L.raw - L.base)}</td><td><b>${money(L.base)}</b></td></tr></tbody></table></div>`; }).join('')}</div></div>
    <div class="card"><h3>Accounts</h3><table class="tbl acc"><thead><tr><th></th><th>Owner</th><th>Account</th><th>Kind</th><th>Balance</th><th>Roth part</th><th>Growth rate</th><th>Balance as of</th><th></th></tr></thead><tbody>${accRows}</tbody></table>
      <p class="note"><b>Roth part</b> is for a TSP or IRA that has a Roth slice inside it: enter that slice's balance and the plan treats it as Roth (no required withdrawals, no tax on withdrawals). <b>Cash</b> = checking and savings. <b>Taxable</b> = investment accounts and annuities. <b>Tax-deferred</b> = TSP and traditional IRAs. <b>Roth</b> = Roth IRA.</p><div class="btns"><button type="button" class="btn" data-add="accounts">+ Add account</button></div></div>
    <div class="card"><h3>Wages and side income</h3>${wgRows ? `<table class="tbl"><thead><tr><th>Whose</th><th>What</th><th>Per month</th><th>Starts</th><th>Ends</th><th>Tax taken out</th><th></th></tr></thead><tbody>${wgRows}</tbody></table><p class="note">Enter pay while you are still working, or any job or side income you expect in retirement, such as Rover. Tick "Tax taken out" for a paycheck, where the amount is what you take home. Leave it unticked for income with no tax withheld, where the amount is what you earn before tax: the plan then pays federal, Missouri and self-employment tax on it. Leave "Ends" empty if it has no end date. Amounts rise with inflation.</p>` : '<p class="note">None yet. Add pay you are still earning, a part-time job, or side income such as Rover.</p>'}<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-add="wages">+ Add income</button></div></div>
    <div class="card"><h3>Payroll savings into TSP or IRA</h3>${svRows ? `<table class="tbl"><thead><tr><th>Whose</th><th>What</th><th>Per month</th><th>Goes into</th><th>Starts</th><th>Ends</th><th></th></tr></thead><tbody>${svRows}</tbody></table><p class="note">Money taken out of a paycheck and put into a retirement account, such as a heavy TSP Roth contribution in your last months of work. Your take-home pay in the list above is already after this money, so the plan pays your spending from savings for the gap and adds this amount to the account, and your total savings do not drop. Include any employer match if you want it counted. Only months after the latest balance date on your tax-deferred and Roth accounts are added, so updating a balance never counts a month twice.</p>` : '<p class="note">None. Add this if part of your pay goes into a TSP or IRA while you are still working.</p>'}<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-add="saves">+ Add savings</button></div></div>
    <div class="card"><h3>One-time costs you're planning</h3>${plRows ? `<table class="tbl"><thead><tr><th>First year</th><th>Amount, today's dollars</th><th>What for</th><th>Whose</th><th>Repeats every (years)</th><th></th></tr></thead><tbody>${plRows}</tbody></table><p class="note">Amounts are in today's prices, and the plan raises them for inflation. "Both" splits the cost in each of your own plans. Leave "repeats" empty for a one-time cost, or enter 10 for something like a car every ten years.</p>` : '<p class="note">None yet. Examples: a new car every ten years, home improvements such as finishing the basement, a family trip, help for the kids.</p>'}<div class="btns" style="margin-top:8px"><button type="button" class="btn" data-add="planned">+ Add a cost</button></div></div>
  </div>
  <aside style="position:sticky;top:12px;align-self:start"><div class="card" id="live"></div></aside></div>`;
  if (OPEN['c:Yearly checklist for ' + CY] === undefined) OPEN['c:Yearly checklist for ' + CY] = !!(left && new Date().getMonth() < 2);
  collapsible(root);
  const live = () => {
    const rows = project(plan), sm = summary(plan, rows), sc = scenarioOf(plan);
    const one = k => { const p = Object.assign({}, plan, { only: k, actuals: {} }), r = project(p), s = summary(p, r); return `<div class="kpi" style="border:0;padding:0;box-shadow:none;margin-bottom:6px"><small>${plan[k].name} · in ${s.endYear}</small><b class="${s.outcome.startsWith('Runs') ? 'exp' : ''}">${money(s.ending)}</b></div><p class="${s.outcome.startsWith('Runs') ? 'bad' : 'good'}" style="margin:0 0 12px">${esc(s.outcome)}</p>`; };
    root.querySelector('#live').innerHTML = `<h3>Where this leaves you</h3><p class="note" style="margin-top:0">Each of your plans, updated as you type.</p>${one('brett')}${one('julie')}<p class="note">Inflation ${(sc.infl * 100).toFixed(1)}%, pension raise ${(sc.cola * 100).toFixed(1)}%. Changes save automatically and sync to both of you.</p>`;
    for (const [id, f] of [['brett.pen', () => netPension(plan.brett)], ['julie.pen', () => netPension(plan.julie)], ['brett.supp', () => netSupp(plan.brett)], ['brett.ss', () => netSS(plan.brett)], ['julie.ss', () => netSS(plan.julie)]]) { const e = root.querySelector(`[data-calc="${id}"]`); if (e) e.textContent = money(f(), 2); }
  };
  live();
  const commit = () => { S.savePlan(plan); live(); };
  // drag an account by its handle to reorder it (within one person's accounts)
  let dragFrom = -1;
  const rowOf = ev => ev.target.closest && ev.target.closest('tr[data-row]');
  root.addEventListener('dragstart', ev => { const g = ev.target.closest && ev.target.closest('[data-grip]'); if (!g) return; dragFrom = +g.dataset.grip; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', String(dragFrom)); const tr = g.closest('tr'); ev.dataTransfer.setDragImage(tr, 12, 12); tr.classList.add('dragging'); });
  root.addEventListener('dragend', () => { dragFrom = -1; root.querySelectorAll('tr.dragging,tr.dropat').forEach(t => t.classList.remove('dragging', 'dropat')); });
  root.addEventListener('dragover', ev => { const tr = rowOf(ev); if (!tr || dragFrom < 0) return; const to = +tr.dataset.row; if (plan.accounts[to].owner !== plan.accounts[dragFrom].owner) return; ev.preventDefault(); root.querySelectorAll('tr.dropat').forEach(t => t !== tr && t.classList.remove('dropat')); tr.classList.add('dropat'); });
  root.addEventListener('drop', ev => { const tr = rowOf(ev); if (!tr || dragFrom < 0) return; ev.preventDefault(); const to = +tr.dataset.row, from = dragFrom; dragFrom = -1; if (to === from || plan.accounts[to].owner !== plan.accounts[from].owner) return; const [x] = plan.accounts.splice(from, 1); plan.accounts.splice(to, 0, x); commit(); st.refresh(); });
  root.addEventListener('change', ev => {
    const el = ev.target; if (!el.dataset) return;
    const bad = () => { toast('That doesn\'t look like a number'); };
    if (el.dataset.p) { const v = read(el.value, el.dataset.k); if (v === undefined) return bad(); set(plan, el.dataset.p, el.dataset.k === 'text' ? el.value : v); if (el.dataset.p.endsWith('.status') || el.dataset.p.endsWith('.spendFrom')) { return commit(), st.refresh(); } return commit(); }
    if (el.dataset.ts) { const v = read(el.value, 'pct'); if (v === undefined || v === null || v < 0 || v > 1) return bad(); g.travelShares = Object.assign({}, S.TRAVEL_DEFAULTS, g.travelShares, { [el.dataset.ts]: v }); return commit(); }
    if (el.dataset.arr) { const v = el.type === 'checkbox' ? el.checked : el.dataset.f === 'owner' || el.dataset.f === 'type' || el.dataset.f === 'who' || el.dataset.f === 'into' ? el.value : read(el.value, el.dataset.k || 'text'); if (v === undefined) return bad(); const arr = el.dataset.arr === 'scenarios' ? g.scenarios : plan[el.dataset.arr]; const old = arr[+el.dataset.i].name; arr[+el.dataset.i][el.dataset.f] = v; if (el.dataset.arr === 'scenarios' && el.dataset.f === 'name' && g.scenario === old) g.scenario = v; commit(); if (el.dataset.f === 'type' || (el.dataset.arr === 'scenarios' && el.dataset.f === 'name')) st.refresh(); return; }
    if (el.dataset.chk) { const y = new Date().getFullYear(); g.checklist = g.checklist || {}; g.checklist[y] = g.checklist[y] || {}; if (el.checked) g.checklist[y][el.dataset.chk] = true; else delete g.checklist[y][el.dataset.chk]; commit(); return st.refresh(); }
    if (el.dataset.act) { const v = read(el.value, 'money'); if (v === undefined) return bad(); const a = plan.actuals[el.dataset.act]; if (v === null) delete a[el.dataset.f]; else a[el.dataset.f] = v; return commit(); }
  });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.fillsplit === 'income') { const n = incomeNow(plan); if (n.brett + n.julie <= 0) return toast('Enter pensions and income first'); g.travelBrett = Math.round(n.brett / (n.brett + n.julie) * 1000) / 1000; commit(); toast('By income today: Brett ' + Math.round(g.travelBrett * 100) + '% / Julie ' + Math.round((1 - g.travelBrett) * 100) + '%'); return st.refresh(); }
    if (b.dataset.fillsplit) { const t = o => plan.accounts.filter(x => x.owner === o).reduce((n, x) => n + (Number(x.balance) || 0), 0), bt = t('brett'), jt = t('julie'); if (bt + jt <= 0) return toast('Enter account balances first'); g.travelBrett = Math.round(bt / (bt + jt) * 1000) / 1000; commit(); toast('Brett ' + Math.round(g.travelBrett * 100) + '% / Julie ' + Math.round((1 - g.travelBrett) * 100) + '%'); return st.refresh(); }
    if (b.dataset.use) { const k = b.dataset.use; plan[k].baseMonthly = +b.dataset.b; commit(); return st.refresh(); }
    if (b.dataset.del) { plan[b.dataset.del].splice(+b.dataset.i, 1); commit(); return st.refresh(); }
    if (b.dataset.add === 'accounts') plan.accounts.push({ id: 'a' + Date.now().toString(36), owner: S.getCfg().person, name: 'New account', type: 'cash', balance: 0, asOf: new Date().toISOString().slice(0, 10) });
    else if (b.dataset.add === 'wages') (plan.wages = plan.wages || []).push({ id: 'w' + Date.now().toString(36), owner: S.getCfg().person, label: '', amount: 0, start: '', end: '', paye: false });
    else if (b.dataset.add === 'saves') (plan.saves = plan.saves || []).push({ id: 's' + Date.now().toString(36), owner: S.getCfg().person, label: '', amount: 0, into: 'roth', start: '', end: '' });
    else if (b.dataset.add === 'planned') (plan.planned = plan.planned || []).push({ year: g.startYear + 1, amount: 0, label: '', who: 'both' });
    else return;
    commit(); st.refresh();
  });
}
