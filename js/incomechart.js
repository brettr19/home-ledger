import * as S from './store.js';
import { project, summary } from './engine.js';
import { viewPlan, noPlan } from './planner.js';
import { ORDERS, settingOf } from './strategy.js';
import { esc, money, toast, firstPlanYear } from './ui.js';

const INC = [['bPen', 'Brett pension', '#2b6cb0'], ['bSupp', 'Brett FERS supplement', '#ed8936'], ['bSS', 'Brett Social Security', '#ecc94b'], ['jPen', 'Julie pension', '#38b2ac'], ['jSS', 'Julie Social Security', '#a3c93a'], ['salary', 'Pay from work', '#a0aec0']];
const DRW = [['dCash', 'cash', 'From cash', '#ec6fb0'], ['dTax', 'taxable', 'From taxable accounts', '#8b5cf6'], ['dTD', 'taxdef', 'From TSP / IRA', '#4a9d3f'], ['dRoth', 'roth', 'From Roth', '#0e7490']];
const DRWC = [['dCash', 'cash', 'From cash', '#ec6fb0'], ['dTax', 'taxable', 'From taxable accounts', '#8b5cf6'], ['dTDs', 'taxdef', 'From TSP / IRA', '#4a9d3f'], ['dRoth', 'roth', 'From Roth', '#0e7490'], ['conv', 'conv', 'Moved to Roth (not spent)', '#b7e0a5'], ['convTax', 'tax', 'Tax on the conversion', '#c0392b']];
const ORDERS_OLD = [
  ['Cash, then taxable, then TSP / IRA, then Roth', ['cash', 'taxable', 'taxdef', 'roth']],
  ['Taxable first, then cash, TSP / IRA, Roth', ['taxable', 'cash', 'taxdef', 'roth']],
  ['TSP / IRA first, then cash, taxable, Roth', ['taxdef', 'cash', 'taxable', 'roth']],
  ['Cash, then TSP / IRA, then taxable, Roth last', ['cash', 'taxdef', 'taxable', 'roth']],
];
const NAMES = { cash: 'Cash', taxable: 'Taxable accounts', taxdef: 'TSP / IRA', roth: 'Roth' };
const nice = v => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
const k = v => Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1e3) + 'k';

export function renderIncomeChart(host, st, act) {
  const plan0 = S.getPlan(); if (!plan0) { host.innerHTML = noPlan(); return; }
  const root = document.createElement('div'); host.replaceChildren(root);
  const who = st.who, indiv = true, plan = viewPlan(plan0, who), g = plan.global, setting = settingOf(plan0, who);
  const thisYear = firstPlanYear(), all = project(plan), rows = all.filter(r => r.year >= thisYear);
  const sel = rows.find(r => r.year === st.cy) || rows[Math.min(1, rows.length - 1)]; st.cy = sel.year;
  const mask = r => ({ ...r, dTDs: Math.max(0, r.dTD - (r.conv || 0)), ...(who === 'brett' ? { jPen: 0, jSS: 0 } : who === 'julie' ? { bPen: 0, bSupp: 0, bSS: 0 } : {}) });
  const R = rows.map(mask), series = INC.map(([f, n, c]) => ({ f, n, c })).filter(s => R.some(r => r[f_(s)] > 0.5)).concat([]);
  function f_(s) { return s.f; }
  const drawS = DRWC.map(([f, key, n, c]) => ({ f, key, n, c })).filter(s => R.some(r => r[s.f] > 0.5));
  const stack = r => series.reduce((a, s) => a + r[s.f], 0) + drawS.reduce((a, s) => a + r[s.f], 0);
  const W = 1100, H = 400, L = 64, Rm = 12, T = 14, B = 46, top = nice(Math.max(...R.map(r => Math.max(stack(r), r.totalExp)), 1));
  const bw = (W - L - Rm) / R.length, x = i => L + bw * i, y = v => T + (H - T - B) * (1 - v / top);
  let svg = '';
  for (let q = 0; q <= 5; q++) { const v = top * q / 5; svg += `<line x1="${L}" x2="${W - Rm}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" opacity=".13"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${k(v)}</text>`; }
  R.forEach((r, i) => {
    let base = 0; const sx = x(i) + bw * 0.14, w = bw * 0.72;
    for (const s of series.concat(drawS)) { const v = r[s.f]; if (v < 0.5) continue; svg += `<rect x="${sx}" y="${y(base + v)}" width="${w}" height="${Math.max(0.5, y(base) - y(base + v))}" fill="${s.c}"/>`; base += v; }
    if (r.unfunded > 0.5) svg += `<text x="${sx + w / 2}" y="${y(base) - 6}" text-anchor="middle" style="fill:#c0392b;font-weight:700">!</text>`;
    if (i % 2 === 0 || R.length < 14) svg += `<text x="${x(i) + bw / 2}" y="${H - 28}" text-anchor="middle">${r.year}</text><text x="${x(i) + bw / 2}" y="${H - 14}" text-anchor="middle" style="font-size:10px">${who === 'julie' ? r.jAge : who === 'brett' ? r.bAge : r.bAge + '/' + r.jAge}</text>`;
    if (r.year === sel.year) svg += `<rect x="${x(i) + 1}" y="${T}" width="${bw - 2}" height="${H - T - B}" fill="none" stroke="currentColor" stroke-width="2" rx="3" opacity=".7"/>`;
  });
  svg += `<polyline fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" points="${R.map((r, i) => `${x(i) + bw / 2},${y(r.totalExp)}`).join(' ')}"/>` + R.map((r, i) => `<circle cx="${x(i) + bw / 2}" cy="${y(r.totalExp)}" r="3.4" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>`).join('');
  svg += R.map((r, i) => `<rect data-i="${i}" x="${x(i)}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent" style="cursor:pointer"/>`).join('');
  const legend = `<div class="legend"><b>Income</b>${series.map(s => `<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}<b style="margin-left:14px">Taken from savings</b>${drawS.map(s => `<span><i style="background:${s.c}"></i>${s.n}</span>`).join('')}<span style="margin-left:14px"><i style="background:var(--ink);height:4px;vertical-align:3px;width:16px"></i>Total spending</span></div>`;
  // ---- the year being decided ----
  const prevRow = all.find(r => r.year === sel.year - 1), start = plan0 && prevRow ? prevRow : null;
  const chosen = ((plan0.drawPlan || {})[who] || {})[sel.year] || null;
  const base = JSON.parse(JSON.stringify(plan0)); if (base.drawPlan && base.drawPlan[who]) delete base.drawPlan[who][sel.year];
  const withIt = summary(plan, project(plan)), without = summary(viewPlan(base, who), project(viewPlan(base, who)));
  const diff = withIt.ending - without.ending;
  const bal = { cash: start ? start.cash : 0, taxable: start ? start.taxable : 0, taxdef: start ? start.taxdef : 0, roth: start ? start.roth : 0 };
  const ageTxt = who === 'julie' ? 'Julie ' + sel.jAge : who === 'brett' ? 'Brett ' + sel.bAge : 'Brett ' + sel.bAge + ', Julie ' + sel.jAge;
  const incLines = INC.filter(([f]) => mask(sel)[f] > 0.5).map(([f, n]) => `<tr><td>${n}</td><td>${money(mask(sel)[f])}</td></tr>`).join('');
  const choose = DRW.map(([f, key, n]) => `<tr><td>${NAMES[key]}<small class="mute"> · about ${money(bal[key])} at the start of the year</small></td><td>${money(sel[f])}${key === 'taxdef' && sel.rmd > 0.5 ? `<div class="mute" style="font-size:12px">includes ${money(sel.rmd)} required</div>` : ''}</td><td><input class="pick" data-k="${key}" inputmode="decimal" placeholder="auto" value="${chosen && chosen[key] != null ? chosen[key] : ''}" style="width:120px;text-align:right"></td></tr>`).join('');
  root.innerHTML = `<div class="fil"><label class="scn">When money is needed, take it first from <select id="ord">${ORDERS.map(([n, o], i) => `<option value="${i}"${JSON.stringify(setting.order) === JSON.stringify(o) ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label class="scn" style="margin-left:14px">Move TSP / IRA money into Roth before required withdrawals begin <select id="fillr">${[[0, 'No'], [.12, 'Up to the top of the 12% bracket'], [.22, 'Up to the top of the 22% bracket'], [.24, 'Up to the top of the 24% bracket']].map(([v, n]) => `<option value="${v}"${setting.fill === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <div class="card" style="position:relative"><svg id="ic" class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Income and savings withdrawals by year, with spending line">${svg}</svg><div id="tip" class="tip" hidden></div>${legend}
    <p class="note">Each bar is one year. The light green and red pieces on top (when the Roth box is on) are not spending: light green is TSP money moved into Roth, on top of what you take for spending, and red is the tax on it, paid from cash or other savings, not from the TSP. The colors from the bottom up show where that year's money comes from: guaranteed income first, then what has to come out of savings. The black line is what you plan to spend. Where a bar rises above the line, there's more coming in than going out, and the extra is saved. A red <b style="color:#c0392b">!</b> means that year can't be covered. Click a year to look at it, and choose where its money should come from.</p></div>
  <div class="grid g2"><div class="card"><h3>${sel.year} <span class="badge">${ageTxt}</span></h3>
    <table class="tbl"><tbody><tr class="g"><td colspan="2">Coming in</td></tr>${incLines || '<tr><td>No income</td><td>–</td></tr>'}
      <tr class="tot"><td>Total income</td><td>${money(mask(sel).bPen + mask(sel).bSupp + mask(sel).bSS + mask(sel).jPen + mask(sel).jSS + sel.salary)}</td></tr>
      <tr class="g"><td colspan="2">Going out</td></tr><tr><td>Everyday living</td><td>${money(sel.living)}</td></tr><tr><td>Travel</td><td>${money(sel.travel)}</td></tr><tr><td>Medicare Part B</td><td>${money(sel.medB)}</td></tr>${sel.planned > 0.5 ? `<tr><td>One-time costs</td><td>${money(sel.planned)}</td></tr>` : ''}
      <tr class="tot"><td>Total spending</td><td>${money(sel.totalExp)}</td></tr>
      <tr class="g"><td colspan="2">${sel.gap > 0.5 ? 'Short by ' + money(sel.gap) + ': it has to come from savings' : 'Income covers spending, with ' + money(sel.surplus) + ' left to save'}</td></tr></tbody></table></div>
  <div class="card"><h3>Where ${sel.year}'s money comes from</h3>
    <table class="tbl"><thead><tr><th>Source</th><th>The plan takes</th><th>You choose</th></tr></thead><tbody>${choose}</tbody></table>
    ${sel.unfunded > 0.5 ? `<p class="bad">${money(sel.unfunded)} of ${sel.year}'s spending can't be covered.</p>` : ''}
    <p class="note">Type an amount to take that much from a source. Whatever is still needed is filled in using the order above. Leave a box on "auto" to let the plan decide. Required minimums are always taken.</p>
    ${chosen ? `<div class="btns"><button class="btn" id="clr" type="button">Go back to automatic for ${sel.year}</button></div><p class="note">With your choice, the plan ends in ${g.endYear} with ${money(withIt.ending)}, which is <b class="${diff >= 0 ? 'good' : 'bad'}">${diff >= 0 ? money(diff) + ' more' : money(-diff) + ' less'}</b> than automatic.</p>` : ''}</div></div>`;
  const q = s => root.querySelector(s), tip = q('#tip');
  q('#ord').addEventListener('change', ev => { const p = S.getPlan(); p.global.draw = p.global.draw || {}; p.global.draw[who] = Object.assign({}, settingOf(p, who), { order: ORDERS[+ev.target.value][1] }); S.savePlan(p); act('refresh'); });
  q('#fillr').addEventListener('change', ev => { const p = S.getPlan(); p.global.draw = p.global.draw || {}; p.global.draw[who] = Object.assign({}, settingOf(p, who), { fillRate: +ev.target.value, fill: 0 }); S.savePlan(p); act('refresh'); });
  q('#ic').addEventListener('click', ev => { const i = ev.target.dataset && ev.target.dataset.i; if (i != null) { st.cy = R[+i].year; act('refresh'); } });
  q('#ic').addEventListener('mousemove', ev => { const i = ev.target.dataset && ev.target.dataset.i; if (i == null) { tip.hidden = true; return; } const r = R[+i], box = q('#ic').getBoundingClientRect(), wrap = tip.parentElement.getBoundingClientRect();
    tip.innerHTML = `<b>${r.year}</b> · spending ${money(r.totalExp)}<br>` + series.filter(s => r[s.f] > 0.5).map(s => `<span><i style="background:${s.c}"></i>${s.n} ${money(r[s.f])}</span>`).join('<br>') + (drawS.some(s => r[s.f] > 0.5) ? '<hr>' + drawS.filter(s => r[s.f] > 0.5).map(s => `<span><i style="background:${s.c}"></i>${s.n} ${money(r[s.f])}</span>`).join('<br>') : '');
    tip.hidden = false; const tx = ev.clientX - wrap.left + 14; tip.style.left = Math.min(tx, wrap.width - tip.offsetWidth - 8) + 'px'; tip.style.top = Math.max(8, ev.clientY - wrap.top - tip.offsetHeight - 10) + 'px'; });
  q('#ic').addEventListener('mouseleave', () => { tip.hidden = true; });
  root.querySelectorAll('.pick').forEach(inp => inp.addEventListener('change', () => {
    const p = S.getPlan(); p.drawPlan = p.drawPlan || {}; p.drawPlan[who] = p.drawPlan[who] || {}; const cur = Object.assign({}, p.drawPlan[who][sel.year] || {});
    const v = inp.value.trim() === '' ? null : parseFloat(inp.value.replace(/[$,\s]/g, ''));
    if (v !== null && !(v >= 0)) return toast('That doesn\'t look like a number');
    if (v === null) delete cur[inp.dataset.k]; else cur[inp.dataset.k] = v;
    if (Object.keys(cur).length) p.drawPlan[who][sel.year] = cur; else delete p.drawPlan[who][sel.year];
    S.savePlan(p); act('refresh');
  }));
  const c = q('#clr'); if (c) c.addEventListener('click', () => { const p = S.getPlan(); if (p.drawPlan && p.drawPlan[who]) delete p.drawPlan[who][sel.year]; S.savePlan(p); act('refresh'); });
}
