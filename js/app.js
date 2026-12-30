import * as S from './store.js';
import { renderMonth } from './month.js';
import { renderYear } from './year.js';
import { renderSettings } from './settings.js';
import { openEntry } from './entry.js';
import { esc, curMonth, shiftMonth, toast, $, MON } from './ui.js';
import { catName } from './cats.js';

const cfg0 = S.getCfg();
const st = { tab: 'month', who: cfg0.person, ym: curMonth(), cat: null, q: '', year: +curMonth().slice(0, 4), incOne: false };
let lastYear = null;

function chip() {
  const s = S.getStatus(), el = $('#chip');
  const m = { synced: ['● Synced', 'ok'], pending: ['● Saved on this device', 'mid'], syncing: ['● Syncing…', 'mid'], offline: ['● Offline', 'mid'], error: ['● Problem – tap', 'bad'], setup: ['● Not connected', 'bad'], idle: [S.isSetup() ? '● Ready' : '● Not connected', S.isSetup() ? '' : 'bad'] }[s.state] || ['', ''];
  el.textContent = m[0]; el.className = 'chip ' + m[1];
}
function render() {
  const view = $('#view');
  document.querySelectorAll('.tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === st.tab));
  const who = $('#who'); who.hidden = st.tab === 'settings';
  who.innerHTML = [['household', 'Household'], ...S.PEOPLE].map(([id, n]) => `<button type="button" data-who="${id}" class="${st.who === id ? 'on' : ''}">${esc(n)}</button>`).join('');
  let banner = '';
  if (!S.isSetup() && st.tab !== 'settings') banner = '<div class="warn">Not connected to GitHub yet. Entries are saved only on this device. Open <b>Settings</b> to connect.</div>';
  if (st.tab === 'month') renderMonth(view, st, act);
  else if (st.tab === 'year') lastYear = renderYear(view, st, act);
  else renderSettings(view, st, act);
  if (banner) view.insertAdjacentHTML('afterbegin', banner);
  chip();
}
function act(a, d) {
  if (a === 'refresh') return render();
}
document.addEventListener('click', ev => {
  const w = ev.target.closest('[data-who]'); if (w) { st.who = w.dataset.who; return render(); }
  const tb = ev.target.closest('.tabs [data-tab]'); if (tb) { st.tab = tb.dataset.tab; return render(); }
  if (ev.target.closest('#chip')) { st.tab = 'settings'; return render(); }
  if (ev.target.closest('#addbtn')) return openEntry(null, { date: (st.ym === curMonth() ? undefined : st.ym + '-01'), onDone: ym => { if (ym) st.ym = ym; if (st.tab === 'settings') st.tab = 'month'; render(); } });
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
      const d = $('#sheet'); d.innerHTML = `<div class="sheet"><h2>${esc(catName(el.dataset.t, el.dataset.c))} · ${MON[m]} ${st.year}</h2>${ns.map(n => `<div><div class="note">${esc(n.row)}</div><div style="white-space:pre-wrap">${esc(n.text)}</div></div>`).join('')}<div class="btns"><button class="btn pri" id="nx">Close</button></div></div>`;
      d.showModal(); $('#nx', d).addEventListener('click', () => d.close()); return;
    }
  }
  render();
});
$('#sheet').addEventListener('click', ev => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });
S.onStatus(() => { chip(); if (st.tab === 'settings') return; });
render();
if (S.isSetup()) S.sync().then(render).catch(() => render());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.isSetup()) { const l = S.lastSync(); if (!l || Date.now() - Date.parse(l) > 60000) S.sync().then(render).catch(() => {}); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
