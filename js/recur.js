import * as S from './store.js';
import { catName } from './cats.js';
import { esc, money, shiftMonth, monthLabel, toast, $ } from './ui.js';

// Copy last month's regular bills into the month on screen.
export function openRecur(ym, onDone) {
  const me = S.getCfg().person, prev = shiftMonth(ym, -1), d = $('#sheet');
  const src = S.listTx([me], prev).filter(t => !t.o);
  if (!src.length) return toast('You have no entries in ' + monthLabel(prev) + ' to copy');
  const seen = new Set(), list = src.filter(t => { const k = t.t + t.c + (t.tag || '') + t.a; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.d.localeCompare(b.d));
  const have = new Set(S.listTx([me], ym).map(t => t.t + t.c + (t.tag || '')));
  d.innerHTML = `<div class="sheet"><h3>Copy from ${esc(monthLabel(prev))} to ${esc(monthLabel(ym))}</h3><p class="note">Pick the bills that repeat. Amounts and dates carry over, so adjust any that change. Ones already entered this month are unchecked.</p>
    <div style="max-height:46vh;overflow:auto">${list.map((t, i) => `<label class="chk" style="padding:4px 0"><input type="checkbox" data-i="${i}"${have.has(t.t + t.c + (t.tag || '')) ? '' : ' checked'}><span>${esc(t.tag || catName(t.t, t.c))} <span class="mute">· ${esc(catName(t.t, t.c))} · day ${+t.d.slice(8)}</span> <b>${money(t.a, 2)}</b></span></label>`).join('')}</div>
    <div class="btns"><button class="btn pri" id="rc-go">Copy selected</button><button class="btn" id="rc-x">Cancel</button></div></div>`;
  d.showModal(); $('#rc-x', d).addEventListener('click', () => d.close());
  $('#rc-go', d).addEventListener('click', () => {
    const last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(); let n = 0;
    d.querySelectorAll('input[data-i]:checked').forEach(c => { const t = list[+c.dataset.i], day = Math.min(+t.d.slice(8), last); S.putTx(me, Object.assign({}, t, { id: S.newId(), d: ym + '-' + String(day).padStart(2, '0') })); n++; });
    d.close(); toast(n + ' ' + (n === 1 ? 'entry' : 'entries') + ' copied'); onDone();
  });
}
