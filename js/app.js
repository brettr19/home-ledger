import * as S from './store.js';
import { renderMonth } from './month.js';
import { renderYear } from './year.js';
import { renderPayee } from './payee.js';
import { renderSettings } from './settings.js';
import { renderDashboard, renderProjection, renderRoth } from './planner.js';
import { renderSSMedicare } from './retire.js';
import { renderGuide } from './guide.js';
import { renderReconcile } from './recon.js';
import { installTips } from './tips.js';
import { BUILT } from './version.js';
import { renderInputs } from './inputs.js';
import { renderWithdrawals } from './withdrawals.js';
import { openEntry } from './entry.js';
import { esc, curMonth, shiftMonth, toast, $, MON, monthLabel } from './ui.js';
import { catName } from './cats.js';

const cfg0 = S.getCfg();
const st = { tab: 'month', who: 'household', ym: curMonth(), cat: null, q: '', year: +curMonth().slice(0, 4), incOne: false, cols: { inc: false, exp: false, draw: false, bal: true }, refresh: () => render() };
if (!cfg0.person) cfg0.person = 'brett';
let lastYear = null;
const NAV = [['Ledger', null], ['Month', 'month', 'Every entry, one month at a time'], ['Year', 'year', 'Category totals by month'], ['By payee', 'payee', 'Where the money goes, store by store and bill by bill'], ['Reconcile', 'reconcile', 'Check each account against its statement'],
  ['Plan', null], ['Dashboard', 'dashboard', 'Each year: what comes in, where the rest comes from, and where the plan is headed'], ['Plan inputs', 'inputs', 'The numbers behind the plan'], ['Year by year', 'projection', 'Income, spending and balances for every year'], ['Withdrawals', 'withdrawals', 'When to take money out, required minimums and a log of what you took'], ['Social Security & Medicare', 'ss', 'When to claim Social Security, when to start Medicare Part B'], ['Roth conversions', 'roth', 'Room to convert at a lower tax rate'],
  ['Help', null], ['User guide', 'guide', 'How to use the app and what a FERS retiree needs to know'],
  ['Settings', null], ['Settings', 'settings', 'Who is using this computer and the GitHub connection']];
const PLAN_TABS = ['dashboard', 'projection', 'ss', 'roth', 'inputs', 'withdrawals'], PERSON_TABS = ['dashboard', 'projection', 'withdrawals', 'roth', 'ss', 'reconcile'], LEDGER_TABS = ['month', 'year', 'payee'];

function chip() {
  const s = S.getStatus(), el = $('#chip');
  const m = { synced: ['● Synced', 'ok'], pending: ['● Saved here, syncing soon', 'mid'], syncing: ['● Syncing…', 'mid'], offline: ['● Offline', 'mid'], error: ['● Problem, click for details', 'bad'], setup: ['● Not connected', 'bad'], idle: [S.isSetup() ? '● Ready' : '● Not connected', S.isSetup() ? '' : 'bad'] }[s.state] || ['', ''];
  el.textContent = m[0]; el.className = 'chip ' + m[1];
}
function render() {
  const view = $('#view'), me = S.getCfg().person;
  $('#nav').innerHTML = NAV.map(n => n[1] ? `<button type="button" data-tab="${n[1]}" class="${st.tab === n[1] ? 'on' : ''}">${esc(n[0])}</button>` : (n[0] === 'Settings' ? '<div class="grp">&nbsp;</div>' : `<div class="grp">${esc(n[0])}</div>`)).join('');
  const cur = NAV.find(n => n[1] === st.tab);
  $('#title').textContent = st.tab === 'month' ? 'Month' : cur ? cur[0] : ''; $('#sub').textContent = cur ? cur[2] : '';
  if (PERSON_TABS.includes(st.tab) && st.who === 'household') st.who = S.getCfg().person === 'julie' ? 'julie' : 'brett';   // retirement plans are separate; Household is for the ledger only
  $('#who').hidden = !LEDGER_TABS.concat(PERSON_TABS).includes(st.tab);
  $('#who').innerHTML = [...S.PEOPLE, ...(PERSON_TABS.includes(st.tab) ? [] : [['household', 'Household']])].map(([id, n]) => `<button type="button" data-who="${id}" class="${st.who === id ? 'on' : ''}">${esc(n)}</button>`).join('');
  { const nw = $('#nw'), pl = PLAN_TABS.concat(PERSON_TABS).includes(st.tab) ? S.getPlan() : null;   // combined savings and investments, shown beside the person switch
    nw.hidden = !pl; if (pl) { const t = o => (pl.accounts || []).filter(x => x.owner === o).reduce((n, x) => n + (Number(x.balance) || 0), 0), b = t('brett'), j = t('julie'), m = n => '$' + Math.round(n).toLocaleString('en-US');
      nw.title = 'Every account on Plan inputs, both of you, at the balances you entered. Brett ' + m(b) + ', Julie ' + m(j) + '.'; nw.innerHTML = `<span>Combined savings and investments</span><b>${m(b + j)}</b>`; } }
  let banner = '';
  if (!S.isSetup() && st.tab !== 'settings') banner = '<div class="warnbox">Not connected to GitHub yet. Everything is saved only on this computer. Open <b>Settings</b> to connect.</div>';
  const root = document.createElement('div'); view.replaceChildren(root);
  if (st.tab === 'dashboard') renderDashboard(root, st, act);
  else if (st.tab === 'inputs') renderInputs(root, st);
  else if (st.tab === 'projection') renderProjection(root, st);
  else if (st.tab === 'withdrawals') renderWithdrawals(root, st, act);
  else if (st.tab === 'guide') renderGuide(root);
  else if (st.tab === 'ss') renderSSMedicare(root, st, act);
  else if (st.tab === 'roth') renderRoth(root, st, act);
  else if (st.tab === 'month') renderMonth(root, st, act);
  else if (st.tab === 'payee') renderPayee(root, st, act);
  else if (st.tab === 'reconcile') renderReconcile(root, st, act);
  else if (st.tab === 'year') lastYear = renderYear(root, st, act);
  else renderSettings(root, st, act);
  if (banner) root.insertAdjacentHTML('afterbegin', banner);
  chip();
  const who = (S.PEOPLE.find(p => p[0] === me) || [0, me])[1]; $('#as').textContent = 'Entering as ' + who;
}
function act(a) { if (a === 'refresh') render(); }
document.addEventListener('click', ev => {
  const w = ev.target.closest('[data-who]'); if (w) { st.who = w.dataset.who; return render(); }
  const tb = ev.target.closest('#nav [data-tab]'); if (tb) { st.tab = tb.dataset.tab; window.scrollTo(0, 0); return render(); }
  if (ev.target.closest('#chip')) { st.tab = 'settings'; return render(); }
  const el = ev.target.closest('#view [data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'prev') { st.ym = shiftMonth(st.ym, -1); st.cat = null; }
  else if (a === 'next') { st.ym = shiftMonth(st.ym, 1); st.cat = null; }
  else if (a === 'cat') st.cat = { c: el.dataset.c, t: el.dataset.t };
  else if (a === 'uncat') st.cat = null;
  else if (a === 'yprev') st.year--;
  else if (a === 'ynext') st.year++;
  else if (a === 'edit') {
    const t = S.month(S.getCfg().person, el.dataset.m).tx.find(x => x.id === el.dataset.id);
    if (t) return openEntry(t, { onDone: ym => { if (ym) st.ym = ym; render(); } });
  } else if (a === 'cell') {
    const m = +el.dataset.m, ym = st.year + '-' + String(m + 1).padStart(2, '0'), persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who];
    if (persons.some(p => S.month(p, ym).tx.length)) { st.tab = 'month'; st.ym = ym; st.cat = { c: el.dataset.c, t: el.dataset.t }; st.q = ''; }
    else {
      const ns = (lastYear ? lastYear.notes : []).filter(n => n.m === m + 1 && n.cat === el.dataset.c && persons.includes(n.person));
      if (!ns.length) return toast('No notes for this number');
      const d = $('#sheet'); d.innerHTML = `<div class="sheet"><h3>${esc(catName(el.dataset.t, el.dataset.c))} · ${MON[m]} ${st.year}</h3>${ns.map(n => `<div><div class="note">${esc(n.row)}</div><div style="white-space:pre-wrap">${esc(n.text)}</div></div>`).join('')}<div class="btns"><button class="btn pri" id="nx">Close</button></div></div>`;
      d.showModal(); $('#nx', d).addEventListener('click', () => d.close()); return;
    }
  }
  render();
});
$('#sheet').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });
let busy = false;
S.onStatus(() => chip());
const afterSync = () => { const a = document.activeElement; if (['#q-a', '#q-g', '#q-n', '#w-m'].some(s => { const e = $(s); return e && e.value; })) return chip();   // never redraw over a half-typed entry
  if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && $('#view').contains(a)) return chip(); render(); };
if (!S.isSetup()) st.tab = 'settings';
render();
installTips($('#view'), () => st.tab);
{ const d = new Date(BUILT); $('#ver').textContent = isNaN(d) ? '' : 'Updated ' + d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }); $('#ver').title = 'When the app software was last updated'; }
if (S.isSetup()) S.sync().then(() => afterSync()).catch(() => render());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.isSetup()) { const l = S.lastSync(); if (!l || Date.now() - Date.parse(l) > 60000) S.sync().then(afterSync).catch(() => {}); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
