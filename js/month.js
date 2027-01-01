import { catName, PAY } from './cats.js';
import * as S from './store.js';
import { catOptions, catTip, flagTips } from './entry.js';
import { openRecur } from './recur.js';
import { esc, money, monthLabel, shiftMonth, parseAmt, today, toast, MON } from './ui.js';

export function renderMonth(root, st, act) {
  const persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who];
  const me = S.getCfg().person, meName = (S.PEOPLE.find(p => p[0] === me) || [0, me])[1], all = S.listTx(persons, st.ym);
  const live = all.filter(t => !t.o), H = S.histMonth(persons, st.ym, false);
  const inc = live.filter(t => t.t === 'i').reduce((s, t) => s + t.a, 0) + H.inc, exp = live.filter(t => t.t === 'x').reduce((s, t) => s + t.a, 0) + H.exp;
  const one = all.filter(t => t.o).reduce((s, t) => s + (t.t === 'i' ? t.a : -t.a), 0), nOne = all.filter(t => t.o).length;
  const by = Object.assign({}, H.by); for (const t of live) if (t.t === 'x') by[t.c] = (by[t.c] || 0) + t.a;
  const cats = Object.entries(by).filter(e => e[1] > 0.004).sort((a, b) => b[1] - a[1]), max = cats.length ? cats[0][1] : 1;
  let list = all; if (st.cat) list = list.filter(t => t.c === st.cat.c && t.t === st.cat.t);
  const q = (st.q || '').trim().toLowerCase();
  if (q) list = list.filter(t => ((t.tag || '') + ' ' + (t.n || '') + ' ' + catName(t.t, t.c)).toLowerCase().includes(q));
  const tags = S.allTags(me), pname = id => (S.PEOPLE.find(p => p[0] === id) || [0, id])[1];
  const d0 = st.ym === today().slice(0, 7) ? today() : st.ym + '-01';
  let h = `<div class="nav"><button data-act="prev" aria-label="Previous month">‹</button><h3>${esc(monthLabel(st.ym))}</h3><button data-act="next" aria-label="Next month">›</button><button type="button" class="btn" id="recur">Copy bills from last month</button></div>
  <div class="grid g4" style="margin-bottom:12px"><div class="kpi"><small>Income</small><b class="inc">${money(inc)}</b></div><div class="kpi"><small>Spent</small><b class="exp">${money(exp)}</b></div><div class="kpi"><small>Left over</small><b class="${inc - exp >= 0 ? 'inc' : 'exp'}">${money(inc - exp)}</b></div><div class="kpi"><small>One-time items</small><b>${nOne ? money(one) : '—'}</b><span>${nOne ? nOne + ' not counted above' : 'None this month'}</span></div></div>
  <p class="note" style="margin:0 0 4px">Adding as <b>${esc(meName)}</b>. Change this in Settings.</p><form id="qf" class="card quick" autocomplete="off" novalidate>
    <label>Date<input id="q-d" type="date" value="${d0}"></label>
    <label>Type<select id="q-t"><option value="x">Expense</option><option value="i">Income</option></select></label>
    <label>Amount<input id="q-a" inputmode="decimal" placeholder="0.00" style="text-align:right"></label>
    <label>Payee or bill<input id="q-g" list="q-tags" placeholder="Ameren, Costco…"><datalist id="q-tags"></datalist></label>
    <label>Category<select id="q-c"></select></label>
    <label>Paid with<select id="q-p">${PAY.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('')}</select></label>
    <label>Note<input id="q-n" placeholder="Optional"></label>
    <div class="qact"><div class="qchk"><label class="chk"><input id="q-o" type="checkbox"><span>One-time</span></label><label class="chk"><input id="q-tr" type="checkbox"><span>Traveling</span></label></div><button class="btn pri" type="submit">Add</button></div>
    <div id="q-err" class="err" style="grid-column:1/-1;min-height:0"></div></form>`;
  if (H.any) h += `<p class="note">${esc(monthLabel(st.ym))} was imported from your old spreadsheet, so it shows by category only. Individual purchases start in 2027.${H.one ? ' One-time items (' + money(H.one) + ' net) are left out; the Year screen can include them.' : ''}</p>`;
  h += `<div class="grid g21"><div>
    <div class="fil"><input type="search" id="q" placeholder="Search payee, note or category" value="${esc(st.q || '')}" aria-label="Search">${st.cat ? `<span class="pill">${esc(catName(st.cat.t, st.cat.c))}<button data-act="uncat" aria-label="Clear filter">×</button></span>` : ''}<span class="mute">${list.length} ${list.length === 1 ? 'entry' : 'entries'}</span></div>`;
  if (!all.length) h += `<div class="card empty">${H.any ? 'No individual entries for this month.' : 'Nothing recorded for ' + esc(monthLabel(st.ym)) + ' yet. Add the first entry above.'}</div>`;
  else if (!list.length) h += '<div class="card empty">No entries match.</div>';
  else h += `<div class="wrap"><table class="tbl tx"><thead><tr><th>Date</th><th>Payee or bill</th><th>Category</th>${st.who === 'household' ? '<th>Who</th>' : ''}<th>Paid with</th><th>Note</th><th>Amount</th></tr></thead><tbody>${list.map(t => {
    const mine = t.person === me, pay = (PAY.find(p => p[0] === t.pay) || [0, ''])[1];
    return `<tr${mine ? ` data-act="edit" data-id="${esc(t.id)}" data-m="${esc(t.d.slice(0, 7))}" title="Click to edit"` : ' style="cursor:default"'}><td>${MON[+t.d.slice(5, 7) - 1]} ${+t.d.slice(8)}</td><td style="text-align:left">${esc(t.tag || '')}${t.o ? '<span class="badge">one-time</span>' : ''}</td><td style="text-align:left">${esc(catName(t.t, t.c))}</td>${st.who === 'household' ? `<td style="text-align:left">${esc(pname(t.person))}</td>` : ''}<td style="text-align:left">${esc(pay)}</td><td style="text-align:left;white-space:normal;min-width:160px">${esc(t.n || '')}</td><td class="amt ${t.t === 'i' ? 'inc' : ''}">${t.t === 'i' ? '+' : ''}${money(t.a, 2)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
  h += `</div><div>`;
  if (cats.length) h += `<div class="card"><h3>Where it went</h3>${cats.map(([c, v]) => `<button class="catrow" data-act="cat" data-c="${esc(c)}" data-t="x"><span class="nm">${esc(catName('x', c))}</span><span class="bar"><i style="width:${Math.max(3, v / max * 100)}%"></i></span><span class="v">${money(v)}</span></button>`).join('')}<p class="note">Click a category to filter the list.</p></div>`;
  if (H.notes.length) h += `<div class="card"><h3>Notes from the old spreadsheet</h3>${H.notes.map(n => `<div class="sec" style="margin-top:8px">${esc(n.row)}</div><div style="white-space:pre-wrap">${esc(n.text)}</div>`).join('')}</div>`;
  h += `</div></div>`;
  root.innerHTML = h;
  const qEl = root.querySelector('#q'); qEl.addEventListener('input', () => { st.q = qEl.value; const pos = qEl.selectionStart; act('refresh'); const n = document.querySelector('#q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  root.querySelector('#recur').addEventListener('click', () => openRecur(st.ym, () => act('refresh')));
  // ---- quick entry ----
  const $ = id => root.querySelector(id), tt = $('#q-t'), cc = $('#q-c'), gg = $('#q-g'), pp = $('#q-p'); let touched = false;
  const fill = () => { cc.innerHTML = '<option value="">Category…</option>' + catOptions(tt.value, ''); $('#q-tags').innerHTML = tags.filter(x => x.t === tt.value).slice(0, 300).map(x => `<option value="${esc(x.tag)}">`).join(''); touched = false; };
  catTip(cc, () => tt.value); flagTips(root);
  fill(); tt.addEventListener('change', fill); cc.addEventListener('change', () => { touched = true; });
  const recall = () => { const k = gg.value.trim().toLowerCase(); if (!k || touched) return; const m = tags.find(x => x.t === tt.value && x.tag.toLowerCase() === k); if (m) { cc.value = m.c; if (m.pay) pp.value = m.pay; } };
  gg.addEventListener('change', recall); gg.addEventListener('blur', recall);
  $('#qf').addEventListener('submit', ev => {
    ev.preventDefault(); const err = $('#q-err'); err.textContent = '';
    const a = parseAmt($('#q-a').value), date = $('#q-d').value;
    if (!(a > 0)) { err.textContent = 'Enter an amount greater than zero.'; $('#q-a').focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Pick a date.'; return; }
    if (!cc.value) { err.textContent = 'Choose a category.'; cc.focus(); return; }
    const rec = { id: S.newId(), d: date, a, t: tt.value, c: cc.value, pay: pp.value }, tag = gg.value.trim(), note = $('#q-n').value.trim();
    if (tag) rec.tag = tag; if (note) rec.n = note; if ($('#q-o').checked) rec.o = 1; if ($('#q-tr').checked) rec.tr = 1;
    S.putTx(me, rec); st.ym = date.slice(0, 7); st.cat = null; toast('Added to ' + monthLabel(st.ym)); st.keepDate = date; act('refresh'); setTimeout(() => { const n = document.querySelector('#q-a'); if (n) n.focus(); }, 20);
  });
  if (st.keepDate && st.keepDate.slice(0, 7) === st.ym) $('#q-d').value = st.keepDate;
}
export { shiftMonth };
