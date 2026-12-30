import { EXP_GROUPS, INCOME, catName, groupOf } from './cats.js';
import * as S from './store.js';
import { esc, money, MON, curMonth } from './ui.js';

export function renderYear(root, st, act) {
  const persons = st.who === 'household' ? S.PEOPLE.map(p => p[0]) : [st.who];
  const cy = +curMonth().slice(0, 4), years = []; for (let y = 2025; y <= cy + 1; y++) years.push(y);
  const T = S.yearTotals(st.year, persons, st.incOne);
  const sum = a => a.reduce((s, v) => s + v, 0), tot = o => Object.values(o).reduce((s, a) => s.map((v, i) => v + a[i]), Array(12).fill(0));
  const cell = (v, t, c, m) => Math.abs(v) < 0.005 ? '<td class="z">·</td>' : `<td class="c" data-act="cell" data-t="${t}" data-c="${esc(c)}" data-m="${m}">${money(v)}</td>`;
  const row = (t, c, arr, label) => { const s = sum(arr), n = arr.filter(v => Math.abs(v) > 0.005).length; return `<tr><td>${esc(label)}</td>${arr.map((v, i) => cell(v, t, c, i)).join('')}<td class="sum">${money(s)}</td><td>${n ? money(s / n) : ''}</td></tr>`; };
  const known = new Set(EXP_GROUPS.flatMap(([, l]) => l.map(x => x[0])).concat(['food_unsplit', 'unsorted']));
  const groups = EXP_GROUPS.map(([g, l]) => [g, l.map(x => x[0])]);
  groups[1][1] = groups[1][1].concat(['food_unsplit']); groups.push(['Other / Unsorted', ['unsorted']]);
  let body = '';
  for (const [g, ids] of groups) {
    const have = ids.filter(c => T.x[c]); if (!have.length) continue;
    const gsum = Array(12).fill(0); have.forEach(c => T.x[c].forEach((v, i) => gsum[i] += v));
    body += `<tr class="g"><td>${esc(g)}</td>${gsum.map(v => `<td>${Math.abs(v) < .005 ? '' : money(v)}</td>`).join('')}<td class="sum">${money(sum(gsum))}</td><td></td></tr>`;
    for (const c of have) body += row('x', c, T.x[c], catName('x', c));
  }
  const ex = tot(T.x), inn = tot(T.i);
  let inc = ''; for (const [c] of INCOME) if (T.i[c]) inc += row('i', c, T.i[c], catName('i', c));
  const n = a => a.map(v => `<td>${Math.abs(v) < .005 ? '' : money(v)}</td>`).join('');
  const net = ex.map((v, i) => inn[i] - v);
  const has = S.hasYear(st.year, persons);
  root.innerHTML = `<div class="nav"><button data-act="yprev" aria-label="Previous year">‹</button><h2>${st.year}</h2><button data-act="ynext" aria-label="Next year">›</button></div>
  <div class="fil"><label class="chk" style="flex:1"><input type="checkbox" id="inc1"${st.incOne ? ' checked' : ''}><span>Include one-time items</span></label></div>
  ${T.hist ? '<p class="note">Imported from the old spreadsheet. Tap a number to see its notes.</p>' : ''}
  <p class="note">Swipe the table sideways to see more months.</p>
  ${has ? `<div class="wrap"><table><thead><tr><th>${persons.length > 1 ? 'Household' : esc(S.PEOPLE.find(p => p[0] === persons[0])[1])}</th>${MON.map(m => `<th>${m}</th>`).join('')}<th>Total</th><th>Avg/mo</th></tr></thead><tbody>
  <tr class="g"><td>Spending</td>${n(ex)}<td class="sum">${money(sum(ex))}</td><td></td></tr>${body}
  <tr class="g"><td>Income</td>${n(inn)}<td class="sum">${money(sum(inn))}</td><td></td></tr>${inc}
  <tr class="tot"><td>Net (income − spending)</td>${net.map(v => `<td class="${v >= 0 ? 'inc' : 'exp'}">${Math.abs(v) < .005 ? '' : money(v)}</td>`).join('')}<td class="sum ${sum(net) >= 0 ? 'inc' : 'exp'}">${money(sum(net))}</td><td></td></tr>
  </tbody></table></div>` : `<div class="empty">No data for ${st.year} yet.</div>`}`;
  const cb = root.querySelector('#inc1'); if (cb) cb.addEventListener('change', () => { st.incOne = cb.checked; act('refresh'); });
  return T;
}
