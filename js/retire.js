import * as S from './store.js';
import { project, summary, benefitAt, ssOptimizer } from './engine.js';
import { viewPlan, noPlan } from './planner.js';
import { esc, money, toast } from './ui.js';

const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = s => String(s).split('-').map(Number);
const clone = o => JSON.parse(JSON.stringify(o));
// first day of the birth month at a given age, but not before the month after retirement
function startDate(p, age) {
  const [by, bm] = parts(p.dob), [ry, rm] = parts(p.retDate); let y = by + Math.floor(age), m = bm + Math.round((age % 1) * 12); if (m > 12) { y++; m -= 12; }
  let s = `${y}-${String(m).padStart(2, '0')}-01`; const after = rm === 12 ? `${ry + 1}-01-01` : `${ry}-${String(rm + 1).padStart(2, '0')}-01`;
  return s < after ? after : s;
}
function ssRows(plan0, who) {
  const per = plan0[who], out = [];
  for (let a = 62; a <= 70; a++) {
    const p = clone(plan0); p[who].ssAge = a; p[who].ssStart = startDate(per, a); const v = viewPlan(p, who), rows = project(v), sm = summary(v, rows);
    out.push({ age: a, start: p[who].ssStart, monthly: benefitAt(per, a), ending: sm.ending, min: sm.min, short: rows.reduce((s, r) => s + r.unfunded, 0) > 1, got: rows.reduce((s, r) => s + (who === 'julie' ? r.jSS : r.bSS), 0) });
  }
  return out;
}
function partBRows(plan0, who) {
  const per = plan0[who], out = [], base = plan0.global.partB;
  for (const at of [65, 66, 67, 68, 70, 0]) {
    const p = clone(plan0); p[who].partBAge = at; const v = viewPlan(p, who), rows = project(v), sm = summary(v, rows);
    out.push({ at, ending: sm.ending, cost: rows.reduce((s, r) => s + r.medB, 0), pen: at > 65 ? 10 * (at - 65) : 0, min: sm.min, short: rows.reduce((s, r) => s + r.unfunded, 0) > 1 });
  }
  return out;
}

export function renderSSMedicare(host, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { host.innerHTML = noPlan(); return; }
  const root = document.createElement('div'); host.replaceChildren(root);
  const who = st.who === 'julie' ? 'julie' : 'brett', per = plan0[who], nm = per.name || (who === 'julie' ? 'Julie' : 'Brett'), g = plan0.global;
  const o = ssOptimizer(per, per.fra || 67), by = parts(per.dob)[0], endAge = per.endAge || 90;
  const rows = ssRows(plan0, who), ok = rows.filter(r => !r.short), best = (ok.length ? ok : rows).reduce((m, r) => r.ending > m.ending ? r : m), cur = rows.find(r => r.age === Math.round(per.ssAge > 62 ? per.ssAge : 62)), w62 = rows[0];
  const irmRows = project(viewPlan(plan0, who)).filter(r => r.irmaa > 0), irmTotal = irmRows.reduce((n, r) => n + r.irmaa, 0);
  const pb = partBRows(plan0, who), pbOk = pb.filter(r => !r.short), pbBest = (pbOk.length ? pbOk : pb).reduce((m, r) => r.ending > m.ending ? r : m), pb65 = pb[0];
  const bY = by + 65, bm = parts(per.dob)[1], iep0 = bm - 3 <= 0 ? [bY - 1, bm + 9] : [bY, bm - 3], iep1 = bm + 3 > 12 ? [bY + 1, bm - 9] : [bY, bm + 3];
  const extra = per.noPartBExtra != null && per.noPartBExtra !== '' ? per.noPartBExtra : 2000;
  const lab = a => a === 0 ? 'Never' : a === 65 ? 'At 65' : 'At ' + a + ` (+${(a - 65) * 10}% for life)`;
  root.innerHTML = `
  <div class="card"><h3>${esc(nm)}: when to start Social Security</h3>
    <p style="font-size:15.5px;margin:4px 0 8px">${best.age === (cur || w62).age ? `Claiming at <b>${best.age}</b>, as the plan has it now, comes out best.` : `The plan finishes with the most if ${esc(nm)} claims at <b>${best.age}</b>: <b>${money(best.ending - (cur || w62).ending)} more</b> in ${g.endYear} than claiming at ${(cur || w62).age}.`}</p>
    <div class="btns">${Math.round(per.ssAge || 62) === best.age && Math.abs((per.ssAge || 62) - best.age) < 0.5 ? '<span class="badge" style="margin:0">The plan uses this now</span>' : `<button class="btn pri" type="button" data-ssage="${best.age}">Use age ${best.age} in the plan</button>`}</div>
    <div class="wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Claim at</th><th>Starts</th><th>Monthly, in today's dollars</th><th>Total received by ${endAge}</th><th>Lowest balance</th><th class="sum">Balance in ${g.endYear}</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="${r.age === best.age ? 'hl' : ''}"><td>${r.age}${r.age === (per.fra || 67) ? ' (full age)' : ''}${r.age === Math.round(per.ssAge > 62 ? per.ssAge : 62) ? ' <span class="badge">in the plan</span>' : ''}</td><td>${MON[+r.start.slice(5, 7) - 1].slice(0, 3)} ${r.start.slice(0, 4)}</td><td>${money(r.monthly, 2)}</td><td>${money(r.got)}</td><td>${money(r.min)}${r.short ? ' <span class="bad">short</span>' : ''}</td><td class="sum">${money(r.ending)}</td></tr>`).join('')}</tbody></table></div>
    <p class="note"><b>How this is worked out.</b> Each claim age is run through ${esc(nm)}'s whole plan: the larger or smaller checks, the savings drawn down while waiting, taxes, and inflation. The best age is the one that leaves the most at the end without running short. Waiting beats claiming at 62 if ${esc(nm)} lives past <b>${o.breakevenFra.toFixed(1)}</b> (full age) or <b>${o.breakeven70.toFixed(1)}</b> (age 70); the plan assumes ${esc(nm)} lives to ${endAge}. Benefit amounts come from the statement figures in Plan inputs. Social Security keeps up with inflation, so a larger check is protection against living a long time. Spouse and survivor benefits aren't counted, since you each file on your own. Between 62 and full retirement age, earnings above the annual limit reduce benefits if you're still working.</p></div>
  <div class="card"><h3>${esc(nm)}: Medicare and Part B</h3>
    <p><b>Part A (hospital)</b> costs nothing with enough work credits, which federal service gives you. Sign up when you turn 65. <b>Part B (doctors and outpatient)</b> costs ${money(g.partB, 2)} a month now, more with higher income, and rises each year.</p>
    <div class="warnbox" style="margin-top:10px">${irmRows.length ? `<b>Higher-income Medicare surcharge (IRMAA):</b> Medicare charges more for Part B when income from two years earlier is high (2026 single-filer limit: $109,000). In this plan that happens in ${irmRows.length} year${irmRows.length === 1 ? '' : 's'}, starting in ${irmRows[0].year}, adding about ${money(irmTotal)} in total. It is already in the numbers above. Big Roth conversions or required withdrawals are what trigger it.` : 'Income surcharge: this plan never goes over the $109,000 limit (2026 single filer), so no Part B surcharge applies.'}</div>
    <p>${esc(nm)} turns 65 in <b>${MON[bm - 1]} ${bY}</b>. The best window to enroll runs from <b>${MON[iep0[1] - 1]} ${iep0[0]}</b> to <b>${MON[iep1[1] - 1]} ${iep1[0]}</b>. Sign up in the first three months of that window and Part B starts the month ${esc(nm)} turns 65.</p>
    <p class="${pbBest.at === 65 ? 'good' : ''}" style="font-size:15.5px"><b>${pbBest.at === 65 ? 'Taking Part B at 65 comes out cheapest' : pbBest.at === 0 ? `Skipping Part B comes out ${money(pbBest.ending - pb65.ending)} ahead in ${g.endYear} on these numbers` : `Waiting until ${pbBest.at} comes out ${money(pbBest.ending - pb65.ending)} ahead in ${g.endYear}`}</b>${pbBest.at === 65 ? '' : ', but it is a one-way door. Read the note below before choosing.'}</p>
    <div class="form" style="margin:6px 0 10px"><div class="frow"><label for="pbx">Extra medical cost a year without Part B<small>Today's dollars, until Part B starts. Check your health plan's brochure.</small></label><input id="pbx" inputmode="decimal" value="${extra}"></div></div>
    <div class="wrap"><table class="tbl"><thead><tr><th>Start Part B</th><th>Premiums and late penalty paid</th><th class="sum">Balance in ${g.endYear}</th><th>Compared with at 65</th></tr></thead><tbody>
    ${pb.map(r => `<tr class="${r.at === pbBest.at ? 'hl' : ''}"><td>${lab(r.at)}${r.at === (per.partBAge == null ? 65 : per.partBAge) ? ' <span class="badge">in the plan</span>' : ''}</td><td>${money(r.cost)}</td><td class="sum">${money(r.ending)}</td><td class="${r.ending - pb65.ending >= 0 ? 'good' : 'bad'}">${r.at === 65 ? '–' : (r.ending - pb65.ending >= 0 ? '+' : '−') + money(Math.abs(r.ending - pb65.ending))}</td></tr>`).join('')}</tbody></table></div>
    <div class="btns" style="margin-top:8px">${pbBest.at === (per.partBAge == null ? 65 : per.partBAge) ? '' : `<button class="btn" type="button" data-pbage="${pbBest.at}">Use "${lab(pbBest.at)}" in the plan</button>`}${per.partBAge != null && per.partBAge !== 65 ? '<button class="btn" type="button" data-pbage="65">Go back to Part B at 65</button>' : ''}</div>
    <p class="note"><b>What the numbers can't know.</b> Without Part B, your federal health plan pays first and you pay its deductibles and co-pays, up to the plan's yearly out-of-pocket limit (about $6,000 to $7,500 on the big 2026 plans). With Part B, many plans cover most of that, and some Medicare-based plans refund part of the Part B premium. The table uses the extra cost you entered above as an average, but one bad year could cost several times the premium.</p>
    <p class="note"><b>The one-way door.</b> Federal retiree health coverage does not let you enroll later without a penalty: each full year you wait adds 10% to the Part B premium for as long as you have it, and outside your first window you can only sign up from January to March, with coverage starting the month after. Skipping is easy to do and hard to undo. Your drug coverage through the federal plan counts as creditable, so you don't need Part D. Higher income raises the Part B premium (IRMAA), which Roth conversions can trigger two years later. This isn't advice. Confirm with your plan's brochure and <a href="https://www.opm.gov/healthcare-insurance/medicare/annuitant/" target="_blank" rel="noopener">OPM's guide for annuitants</a>.</p></div>`;
  const save = fn => { const p = S.getPlan(); fn(p); S.savePlan(p); act('refresh'); };
  root.querySelectorAll('[data-ssage]').forEach(b => b.addEventListener('click', () => save(p => { const a = +b.dataset.ssage; p[who].ssAge = a; p[who].ssStart = startDate(p[who], a); toast('Plan updated'); })));
  root.querySelectorAll('[data-pbage]').forEach(b => b.addEventListener('click', () => save(p => { const a = +b.dataset.pbage; if (a === 65) delete p[who].partBAge; else p[who].partBAge = a; toast('Plan updated'); })));
  root.querySelector('#pbx').addEventListener('change', ev => { const v = parseFloat(ev.target.value.replace(/[$,\s]/g, '')); if (!(v >= 0)) return toast('That doesn\'t look like a number'); save(p => { p[who].noPartBExtra = v; }); });
}
