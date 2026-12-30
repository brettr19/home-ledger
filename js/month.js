import { catName, groupOf } from './cats.js';
import * as S from './store.js';
import { esc, money, monthLabel, dayLabel, shiftMonth } from './ui.js';

export function renderMonth(root, st, act) {
  const persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who];
  const me = S.getCfg().person, all = S.listTx(persons, st.ym);
  const live = all.filter(t => !t.o);
  const inc = live.filter(t => t.t === 'i').reduce((s, t) => s + t.a, 0), exp = live.filter(t => t.t === 'x').reduce((s, t) => s + t.a, 0);
  const one = all.filter(t => t.o).reduce((s, t) => s + (t.t === 'i' ? t.a : -t.a), 0), nOne = all.filter(t => t.o).length;
  const by = {}; for (const t of live) if (t.t === 'x') by[t.c] = (by[t.c] || 0) + t.a;
  const cats = Object.entries(by).sort((a, b) => b[1] - a[1]), max = cats.length ? cats[0][1] : 1;
  let list = all;
  if (st.cat) list = list.filter(t => t.c === st.cat.c && t.t === st.cat.t);
  const q = (st.q || '').trim().toLowerCase();
  if (q) list = list.filter(t => ((t.tag || '') + ' ' + (t.n || '') + ' ' + catName(t.t, t.c)).toLowerCase().includes(q));
  let h = `<div class="nav"><button data-act="prev" aria-label="Previous month">‹</button><h2>${esc(monthLabel(st.ym))}</h2><button data-act="next" aria-label="Next month">›</button></div>
  <div class="tiles"><div class="tile"><small>Income</small><b class="inc">${money(inc)}</b></div><div class="tile"><small>Spent</small><b class="exp">${money(exp)}</b></div><div class="tile"><small>Net</small><b class="${inc - exp >= 0 ? 'inc' : 'exp'}">${money(inc - exp)}</b></div></div>`;
  if (nOne) h += `<p class="note">Not counted above: ${nOne} one-time ${nOne > 1 ? 'entries' : 'entry'} (${money(one)} net).</p>`;
  if (cats.length) {
    h += `<details class="card"${cats.length <= 8 ? ' open' : ''}><summary>Where it went</summary>`;
    for (const [c, v] of cats) h += `<button class="catrow" data-act="cat" data-c="${esc(c)}" data-t="x"><span class="nm">${esc(catName('x', c))}</span><span class="bar"><i style="width:${Math.max(3, v / max * 100)}%"></i></span><span class="v">${money(v)}</span></button>`;
    h += '</details>';
  }
  h += `<div class="fil"><input type="search" id="q" placeholder="Search payee, note, category" value="${esc(st.q || '')}" aria-label="Search">${st.cat ? `<span class="pill">${esc(catName(st.cat.t, st.cat.c))}<button data-act="uncat" aria-label="Clear category filter">×</button></span>` : ''}</div>`;
  if (!all.length) h += `<div class="empty">Nothing recorded for ${esc(monthLabel(st.ym))} yet.<br>Tap the + button to add the first entry.</div>`;
  else if (!list.length) h += '<div class="empty">No entries match.</div>';
  let day = '';
  for (const t of list) {
    if (t.d !== day) { day = t.d; h += `<div class="day">${esc(dayLabel(day))}</div>`; }
    const mine = t.person === me, who = st.who === 'household' ? (S.PEOPLE.find(p => p[0] === t.person) || [0, t.person])[1] + ' · ' : '';
    const sub = [who + catName(t.t, t.c), t.n].filter(Boolean).join(' · ');
    const body = `<span class="m"><span class="t">${esc(t.tag || catName(t.t, t.c))}${t.o ? '<span class="badge">one-time</span>' : ''}</span><span class="s">${esc(sub)}</span></span><span class="a ${t.t === 'i' ? 'inc' : ''}">${t.t === 'i' ? '+' : ''}${money(t.a, 2)}</span>`;
    h += mine ? `<button class="tx" data-act="edit" data-id="${esc(t.id)}" data-m="${esc(t.d.slice(0, 7))}">${body}</button>` : `<div class="tx">${body}</div>`;
  }
  root.innerHTML = h;
  const qEl = root.querySelector('#q'); if (qEl) qEl.addEventListener('input', () => { st.q = qEl.value; const pos = qEl.selectionStart; act('refresh'); const n = document.querySelector('#q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
}
export { shiftMonth };
