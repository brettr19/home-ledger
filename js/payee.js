import * as S from './store.js';
import { catName } from './cats.js';
import { esc, money, MON } from './ui.js';

export function renderPayee(root, st, act) {
  const persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who], type = st.ptype || 'x', q = (st.pq || '').trim().toLowerCase();
  const map = new Map();
  for (let m = 1; m <= 12; m++) for (const t of S.listTx(persons, st.year + '-' + String(m).padStart(2, '0'))) {
    if (t.t !== type || (t.o && !st.incOne)) continue;
    const name = (t.tag || '').trim() || '(no payee)', k = name.toLowerCase(), e = map.get(k) || { name, tot: 0, n: 0, cats: {}, last: '', rows: [], mo: Array(12).fill(0) };
    e.tot += t.a; e.n++; e.cats[t.c] = (e.cats[t.c] || 0) + t.a; if (t.d > e.last) e.last = t.d; e.rows.push(t); e.mo[m - 1] += t.a; map.set(k, e);
  }
  let list = [...map.values()].filter(e => !q || e.name.toLowerCase().includes(q) || Object.keys(e.cats).some(c => catName(type, c).toLowerCase().includes(q))).sort((a, b) => b.tot - a.tot);
  const grand = list.reduce((s, e) => s + e.tot, 0), open = st.popen || {};
  const topCat = e => Object.entries(e.cats).sort((a, b) => b[1] - a[1])[0][0];
  let rows = '';
  for (const e of list) {
    const k = e.name.toLowerCase(), isOpen = !!open[k];
    rows += `<tr class="pr" data-pay="${esc(k)}" style="cursor:pointer"><td style="text-align:left">${isOpen ? '▾' : '▸'} ${esc(e.name)}</td><td style="text-align:left">${esc(catName(type, topCat(e)))}${Object.keys(e.cats).length > 1 ? ' <span class="badge">+' + (Object.keys(e.cats).length - 1) + ' more</span>' : ''}</td><td>${e.n}</td><td class="sum">${money(e.tot, 2)}</td><td>${money(e.tot / e.n, 2)}</td><td>${grand ? (e.tot / grand * 100).toFixed(1) : 0}%</td><td>${MON[+e.last.slice(5, 7) - 1]} ${+e.last.slice(8)}</td></tr>`;
    if (isOpen) for (const t of e.rows.sort((a, b) => b.d.localeCompare(a.d))) rows += `<tr class="sub"><td style="text-align:left">${MON[+t.d.slice(5, 7) - 1]} ${+t.d.slice(8)}${t.o ? '<span class="badge">one-time</span>' : ''}</td><td style="text-align:left">${esc(catName(type, t.c))}</td><td></td><td colspan="2" style="text-align:left;white-space:normal">${esc(t.n || '')}</td><td></td><td>${money(t.a, 2)}</td></tr>`;
  }
  const hasData = list.length > 0;
  root.innerHTML = `<div class="nav"><button data-act="yprev" aria-label="Previous year">‹</button><h3>${st.year}</h3><button data-act="ynext" aria-label="Next year">›</button></div>
  <div class="fil"><div class="seg" id="ptype"><button type="button" data-pt="x" class="${type === 'x' ? 'on' : ''}">Spending</button><button type="button" data-pt="i" class="${type === 'i' ? 'on' : ''}">Income</button></div>
    <input type="search" id="pq" placeholder="Search payee or category" value="${esc(st.pq || '')}" aria-label="Search"><label class="chk" style="align-items:center"><input type="checkbox" id="inc1"${st.incOne ? ' checked' : ''}><span>Include one-time items</span></label><span class="mute">${list.length} payees · ${money(grand, 2)}</span></div>
  ${hasData ? `<div class="wrap"><table class="tbl"><thead><tr><th>Payee or bill</th><th>Main category</th><th>Entries</th><th class="sum">Total</th><th>Average</th><th>Share</th><th>Last</th></tr></thead><tbody>${rows}</tbody></table></div><p class="note">Click a payee to see each entry. Payees are grouped without regard to capital letters, so "Costco" and "costco" count together.</p>`
    : `<div class="card empty">No individual entries for ${st.year}${q ? ' that match' : ''}.<br>Payee totals come from entries made in the app; the old spreadsheet history (2025–2026) only has category totals.</div>`}`;
  root.querySelectorAll('[data-pt]').forEach(b => b.addEventListener('click', () => { st.ptype = b.dataset.pt; act('refresh'); }));
  root.querySelectorAll('[data-pay]').forEach(r => r.addEventListener('click', () => { st.popen = st.popen || {}; st.popen[r.dataset.pay] = !st.popen[r.dataset.pay]; act('refresh'); }));
  root.querySelector('#inc1').addEventListener('change', ev => { st.incOne = ev.target.checked; act('refresh'); });
  const qe = root.querySelector('#pq'); qe.addEventListener('input', () => { st.pq = qe.value; const pos = qe.selectionStart; act('refresh'); const n = document.querySelector('#pq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
}
