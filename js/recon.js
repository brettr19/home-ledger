// Reconcile: compare each account's statement with the entries in the ledger for the month.
import * as S from './store.js';
import { PAY, catName } from './cats.js';
import { esc, money, monthLabel, MON, parseAmt, today } from './ui.js';

const METHODS = PAY.filter(p => p[0] !== 'cash' && p[0] !== 'other');
const OPEN = new Set(); let SEEN = false;
const path = p => 'recon/' + p + '.json';
const sum = (l, t) => Math.round(l.filter(x => x.t === t).reduce((s, x) => s + x.a, 0) * 100) / 100;

function doc(p) { return S.getDoc(path(p)) || { v: 1, kind: 'recon', person: p, months: {} }; }
function slot(d, ym, m) { d.months[ym] = d.months[ym] || {}; return (d.months[ym][m] = d.months[ym][m] || { spent: '', inn: '', ticks: {}, done: '' }); }

export function renderReconcile(host, st, act) {
  const root = document.createElement('div'); host.replaceChildren(root);
  const p = st.who === 'julie' ? 'julie' : 'brett', me = S.getCfg().person, mine = p === me;
  const d = doc(p), ym = st.ym, all = S.listTx([p], ym), H = S.histMonth([p], ym, false);
  const name = (S.PEOPLE.find(x => x[0] === p) || [0, p])[1];
  if (!SEEN) { SEEN = true; }
  const cards = METHODS.map(([m, label]) => {
    const list = all.filter(t => t.pay === m).sort((a, b) => a.d.localeCompare(b.d));
    const s = (d.months[ym] || {})[m] || { spent: '', inn: '', ticks: {}, done: '' };
    const appSpent = sum(list, 'x'), appIn = sum(list, 'i');
    const hasS = s.spent !== '' && s.spent != null, hasI = s.inn !== '' && s.inn != null;
    const dS = hasS ? Math.round((parseAmt(s.spent) - appSpent) * 100) / 100 : null, dI = hasI ? Math.round((parseAmt(s.inn) - appIn) * 100) / 100 : null;
    const bal = (hasS || hasI) && (!hasS || Math.abs(dS) < .005) && (!hasI || Math.abs(dI) < .005);
    const status = s.done ? '✓ Reconciled' : (!hasS && !hasI) ? (list.length ? list.length + ' entries, no statement yet' : 'Nothing this month') : bal ? '✓ Balanced' : 'Off by ' + money(Math.abs(dS != null && Math.abs(dS) >= .005 ? dS : dI), 2);
    const ticked = list.filter(t => s.ticks && s.ticks[t.id]), left = list.filter(t => !(s.ticks && s.ticks[t.id]));
    const leftSpent = sum(left, 'x'), leftIn = sum(left, 'i');
    const diff = (h, x, ap) => h ? `<div class="rc-d ${Math.abs(x) < .005 ? 'ok' : 'bad'}">${Math.abs(x) < .005 ? 'Matches the ledger' : 'Statement is ' + money(Math.abs(x), 2) + (x > 0 ? ' more' : ' less') + ' than the ledger (' + money(ap, 2) + ')'}</div>` : `<div class="note">Ledger total: ${money(ap, 2)}</div>`;
    const rows = list.map(t => `<tr${s.ticks && s.ticks[t.id] ? ' class="dim"' : ''}><td><input type="checkbox" data-tick="${esc(t.id)}" data-m="${m}"${s.ticks && s.ticks[t.id] ? ' checked' : ''}${mine ? '' : ' disabled'} aria-label="Matches the statement"></td><td>${MON[+t.d.slice(5, 7) - 1]} ${+t.d.slice(8)}</td><td>${esc(t.tag || '')}${t.n ? `<small>${esc(t.n)}</small>` : ''}</td><td>${esc(catName(t.t, t.c))}</td><td class="num">${t.t === 'i' ? '+' : ''}${money(t.a, 2)}</td></tr>`).join('');
    return `<details class="card rc" data-m="${m}"${OPEN.has(m) ? ' open' : ''}><summary><h3>${esc(label)}</h3><span class="badge ${s.done || bal ? 'ok' : ''}">${esc(status)}</span></summary>
      <div class="rc-in">
        <label>Statement total spent<input data-f="spent" data-m="${m}" inputmode="decimal" value="${esc(s.spent)}" placeholder="0.00"${mine ? '' : ' disabled'}></label>${diff(hasS, dS, appSpent)}
        <label>Statement money in<small>Refunds, rewards, deposits</small><input data-f="inn" data-m="${m}" inputmode="decimal" value="${esc(s.inn)}" placeholder="0.00"${mine ? '' : ' disabled'}></label>${diff(hasI, dI, appIn)}
      </div>
      ${list.length ? `<table class="tbl rc-t"><thead><tr><th></th><th>Date</th><th>Payee or bill</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="note">Tick each entry as you find it on the statement. ${ticked.length} of ${list.length} ticked. Not ticked yet: ${money(leftSpent, 2)} spent${leftIn ? ', ' + money(leftIn, 2) + ' in' : ''}. If those match the difference above, the unticked entries are the ones to look at.</p>` : '<p class="note">No entries paid with this account in this month.</p>'}
      ${mine ? `<div class="rc-b"><button type="button" class="btn${s.done ? '' : ' pri'}" data-done="${m}">${s.done ? 'Reopen this month' : 'Mark reconciled'}</button>${s.done ? `<span class="note">Marked reconciled on ${esc(s.done)}</span>` : ''}</div>` : ''}
    </details>`;
  }).join('');
  root.innerHTML = `<div class="nav"><button data-act="prev" aria-label="Previous month">‹</button><h3>${esc(monthLabel(ym))}</h3><button data-act="next" aria-label="Next month">›</button></div>
    <p class="note" style="margin:6px 0 10px">Check ${esc(name)}'s entries against each statement. Enter the statement's total spent and money in, as they appear on the statement. Leave out card payments and transfers between your own accounts, since the ledger does not record them.${mine ? '' : ' You are viewing ' + esc(name) + '\'s page, so it is read-only here.'}</p>
    ${H.any && !all.length ? '<div class="card empty">This month was imported from your old spreadsheet by category only, so there are no individual entries to check.</div>' : ''}
    ${cards}`;
  const save = fn => { const dd = doc(p); fn(dd); S.putDoc(path(p), dd); act('refresh'); };
  root.addEventListener('toggle', ev => { const e = ev.target; if (e.matches && e.matches('details.rc')) { e.open ? OPEN.add(e.dataset.m) : OPEN.delete(e.dataset.m); } }, true);
  root.addEventListener('change', ev => {
    const e = ev.target; if (!mine) return;
    if (e.dataset.f) save(dd => { const v = e.value.trim(); slot(dd, ym, e.dataset.m)[e.dataset.f] = v === '' ? '' : String(parseAmt(v)); });
    else if (e.dataset.tick) save(dd => { const t = slot(dd, ym, e.dataset.m).ticks; if (e.checked) t[e.dataset.tick] = 1; else delete t[e.dataset.tick]; });
  });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('[data-done]'); if (!b || !mine) return;
    save(dd => { const s = slot(dd, ym, b.dataset.done); s.done = s.done ? '' : today(); });
  });
}
