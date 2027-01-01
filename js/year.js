import { EXP_GROUPS, INCOME, catName, groupOf } from './cats.js';
import * as S from './store.js';
import { esc, money, MON, curMonth } from './ui.js';

export function renderYear(root, st, act) {
  const persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who];
  const cy = +curMonth().slice(0, 4), years = []; for (let y = 2025; y <= cy + 1; y++) years.push(y);
  const T = S.yearTotals(st.year, persons, st.incOne);
  const sum = a => a.reduce((s, v) => s + v, 0), tot = o => Object.values(o).reduce((s, a) => s.map((v, i) => v + a[i]), Array(12).fill(0));
  const noted = new Set();       // category/month cells that carry a note (old spreadsheet notes, or a note on any entry)
  for (const n of T.notes) noted.add('x:' + n.cat + ':' + (n.m - 1)), noted.add('i:' + n.cat + ':' + (n.m - 1));
  for (let m = 1; m <= 12; m++) for (const t of S.listTx(persons, st.year + '-' + String(m).padStart(2, '0'))) if (t.n && (st.incOne || !t.o)) noted.add(t.t + ':' + t.c + ':' + (m - 1));
  const cell = (v, t, c, m) => Math.abs(v) < 0.005 ? '<td class="z">–</td>' : `<td class="c${noted.has(t + ':' + c + ':' + m) ? ' hasnote' : ''}" data-act="cell" data-t="${t}" data-c="${esc(c)}" data-m="${m}"${noted.has(t + ':' + c + ':' + m) ? ' title="Has a note"' : ''}>${money(v)}</td>`;
  const row = (t, c, arr, label) => { const s = sum(arr), n = arr.filter(v => Math.abs(v) > 0.005).length; return `<tr class="sub"><td>${esc(label)}</td>${arr.map((v, i) => cell(v, t, c, i)).join('')}<td class="sum">${money(s)}</td><td>${n ? money(s / n) : '–'}</td></tr>`; };
  const avg = (a, basis) => { const b = basis || a, k = a.filter((v, i) => Math.abs(b[i]) > 0.005).length; return `<td>${k ? money(a.reduce((s, v) => s + v, 0) / k) : '–'}</td>`; };
  const known = new Set(EXP_GROUPS.flatMap(([, l]) => l.map(x => x[0])).concat(['food_unsplit', 'shopping_unsplit', 'unsorted']));
  const groups = EXP_GROUPS.map(([g, l]) => [g, l.map(x => x[0])]);
  groups[1][1] = groups[1][1].concat(['food_unsplit']); groups.find(x => x[0] === 'Lifestyle')[1].push('shopping_unsplit'); groups.push(['Other / Unsorted', ['unsorted']]);
  let body = '';
  for (const [g, ids] of groups) {
    const have = ids.filter(c => T.x[c]); if (!have.length) continue;
    const gsum = Array(12).fill(0); have.forEach(c => T.x[c].forEach((v, i) => gsum[i] += v));
    body += `<tr class="g"><td>${esc(g)}</td>${gsum.map(v => `<td>${Math.abs(v) < .005 ? '–' : money(v)}</td>`).join('')}<td class="sum">${money(sum(gsum))}</td>${avg(gsum)}</tr>`;
    for (const c of have) body += row('x', c, T.x[c], catName('x', c));
  }
  const ex = tot(T.x), inn = tot(T.i);
  let inc = ''; for (const [c] of INCOME) if (T.i[c]) inc += row('i', c, T.i[c], catName('i', c));
  const n = a => a.map(v => `<td>${Math.abs(v) < .005 ? '–' : money(v)}</td>`).join('');
  const net = ex.map((v, i) => inn[i] - v);
  const has = S.hasYear(st.year, persons);
  root.innerHTML = `<div class="nav"><button data-act="yprev" aria-label="Previous year">‹</button><h3>${st.year}</h3><button data-act="ynext" aria-label="Next year">›</button></div>
  <div class="fil"><label class="chk"><input type="checkbox" id="inc1"${st.incOne ? ' checked' : ''}><span>Include one-time items</span></label></div>
  ${T.hist ? '<p class="note">Imported from the old spreadsheet. Click a number to see its notes or entries. An underlined number has a note.</p>' : ''}
  ${has ? `<div class="wrap"><table class="tbl"><thead><tr><th>${persons.length > 1 ? 'Household' : esc(S.PEOPLE.find(p => p[0] === persons[0])[1])}</th>${MON.map(m => `<th>${m}</th>`).join('')}<th>Total</th><th>Avg/mo</th></tr></thead><tbody>
  <tr class="big x"><td>TOTAL SPENDING</td>${n(ex)}<td class="sum">${money(sum(ex))}</td>${avg(ex)}</tr>${body}
  <tr class="big i"><td>TOTAL INCOME</td>${n(inn)}<td class="sum">${money(sum(inn))}</td>${avg(inn)}</tr>${inc}
  <tr class="net"><td>NET: income minus spending</td>${net.map(v => `<td class="${v >= 0 ? 'inc' : 'exp'}">${Math.abs(v) < .005 ? '–' : money(v)}</td>`).join('')}<td class="sum ${sum(net) >= 0 ? 'inc' : 'exp'}">${money(sum(net))}</td>${avg(net, ex.map((v, i) => Math.abs(v) + Math.abs(inn[i])))}</tr>
  </tbody></table></div>` : `<div class="empty">No data for ${st.year} yet.</div>`}`;
  const cb = root.querySelector('#inc1'); if (cb) cb.addEventListener('change', () => { st.incOne = cb.checked; act('refresh'); });
  return T;
}
