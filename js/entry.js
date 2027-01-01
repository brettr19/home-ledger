import { EXP_GROUPS, INCOME, PAY, catName, descOf } from './cats.js';
import * as S from './store.js';
import { esc, today, parseAmt, toast, $, monthLabel } from './ui.js';

const dlg = () => $('#sheet');
export const catOptions = (type, sel) => {
  if (type === 'i') return INCOME.map(([id, n]) => `<option value="${id}" title="${esc(descOf('i', id))}"${id === sel ? ' selected' : ''}>${esc(n)}</option>`).join('');
  let h = ''; for (const [g, list] of EXP_GROUPS) h += `<optgroup label="${esc(g)}">` + list.map(([id, n]) => `<option value="${id}" title="${esc(descOf('x', id))}"${id === sel ? ' selected' : ''}>${esc(n)}</option>`).join('') + '</optgroup>';
  return h;
};

// Pop-up that explains the chosen category while the pointer is over the box or it has focus.
export function catTip(sel, getType) {
  let tip = document.getElementById('cattip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'cattip'; tip.hidden = true; document.body.appendChild(tip); }
  const show = () => {
    const txt = sel.value ? descOf(getType(), sel.value) : 'Pick a category to see what belongs in it.';
    if (!txt) return hide();
    const b = sel.getBoundingClientRect();
    tip.textContent = txt; tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(b.left, innerWidth - 320)) + 'px';
    tip.style.top = (b.bottom + 6) + 'px';
  };
  const hide = () => { tip.hidden = true; };
  sel.addEventListener('mouseenter', show); sel.addEventListener('mouseleave', hide);
  sel.addEventListener('focus', show); sel.addEventListener('blur', hide);
  sel.addEventListener('change', show); sel.addEventListener('keyup', show);
}

// tx: existing entry (edit) or null. opts.date: default date, opts.onDone: callback(ymOfSavedEntry)
export function openEntry(tx, opts = {}) {
  const cfg = S.getCfg(), me = cfg.person, name = (S.PEOPLE.find(p => p[0] === me) || [0, me])[1];
  const edit = !!tx; const oldMonth = edit ? tx.d.slice(0, 7) : null;
  const t0 = tx || { id: S.newId(), d: opts.date || today(), a: '', t: opts.type || 'x', c: '', tag: '', n: '', pay: 'card', o: 0 };
  const tags = S.allTags(me); let touchedCat = edit, type = t0.t;
  const d = dlg();
  d.innerHTML = `<form class="sheet" id="ef" autocomplete="off" novalidate>
    <h2>${edit ? 'Edit entry' : 'Add entry'} <span class="note">· ${esc(name)}</span></h2>
    <div class="seg" role="group" aria-label="Type"><button type="button" data-t="x" class="${type === 'x' ? 'on' : ''}">Expense</button><button type="button" data-t="i" class="${type === 'i' ? 'on' : ''}">Income</button></div>
    <label class="f">Amount<input id="e-a" class="amt" inputmode="decimal" placeholder="0.00" value="${esc(t0.a === '' ? '' : Number(t0.a).toFixed(2))}"></label>
    <div class="row2">
      <label class="f">Date<input id="e-d" type="date" value="${esc(t0.d)}"></label>
      <label class="f">Paid with / received by<select id="e-p">${PAY.map(([v, n]) => `<option value="${v}"${v === (t0.pay || 'card') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    </div>
    <label class="f">Payee or bill (tag)<input id="e-g" list="e-tags" placeholder="e.g. Ameren, Costco, Netflix" value="${esc(t0.tag)}"></label>
    <datalist id="e-tags"></datalist>
    <label class="f">Category<select id="e-c"></select></label>
    <label class="f">Note<textarea id="e-n" rows="2" placeholder="What was this for? (optional)">${esc(t0.n)}</textarea></label>
    <label class="chk"><input id="e-o" type="checkbox"${t0.o ? ' checked' : ''}><span><b>One-time</b><br><span class="note">Big, unusual items (house sale, car payoff). Left out of normal totals unless you include them.</span></span></label>
    <label class="chk"><input id="e-tr" type="checkbox"${t0.tr ? ' checked' : ''}><span><b>Bought while traveling</b><br><span class="note">Food, gas, parking and so on from a trip. Later this can set how much of each category counts as travel.</span></span></label>
    <div id="e-err" class="err" role="alert"></div>
    <div class="btns">
      <button type="submit" class="btn pri" data-go="close">Save</button>
      ${edit ? '<button type="button" class="btn dng" id="e-del">Delete</button>' : '<button type="submit" class="btn" data-go="again">Save &amp; add another</button>'}
      <button type="button" class="btn" id="e-x">Cancel</button>
    </div></form>`;
  const $a = $('#e-a', d), $c = $('#e-c', d), $g = $('#e-g', d), $p = $('#e-p', d), $err = $('#e-err', d);
  catTip($c, () => type);
  const fill = () => {
    $c.innerHTML = '<option value="">Choose…</option>' + catOptions(type, t0.c);
    if (!catOptions(type, '').includes('value="' + t0.c + '"') && t0.c) $c.insertAdjacentHTML('beforeend', `<option value="${esc(t0.c)}" selected>${esc(catName(type, t0.c))} (older)</option>`);
    $c.value = t0.c || '';
    $('#e-tags', d).innerHTML = tags.filter(x => x.t === type).slice(0, 300).map(x => `<option value="${esc(x.tag)}">`).join('');
  };
  fill();
  d.querySelectorAll('.seg [data-t]').forEach(b => b.addEventListener('click', () => {
    type = b.dataset.t; t0.c = touchedCat ? '' : ''; d.querySelectorAll('.seg [data-t]').forEach(x => x.classList.toggle('on', x === b)); touchedCat = false; fill();
  }));
  $c.addEventListener('change', () => { touchedCat = true; t0.c = $c.value; });
  const recall = () => {             // same payee as before? reuse its category and payment method
    const k = $g.value.trim().toLowerCase(); if (!k || touchedCat) return;
    const m = tags.find(x => x.t === type && x.tag.toLowerCase() === k); if (m) { $c.value = m.c; t0.c = m.c; if (m.pay) $p.value = m.pay; }
  };
  $g.addEventListener('change', recall); $g.addEventListener('blur', recall);
  $('#e-x', d).addEventListener('click', () => d.close());
  if (edit) {
    const del = $('#e-del', d);
    del.addEventListener('click', () => { if (del.dataset.sure) { S.removeTx(me, oldMonth, tx.id); d.close(); opts.onDone && opts.onDone(); toast('Deleted'); } else { del.dataset.sure = 1; del.textContent = 'Tap again to delete'; } });
  }
  let go = 'close';
  d.querySelectorAll('[type=submit]').forEach(b => b.addEventListener('click', () => { go = b.dataset.go; }));
  $('#ef', d).addEventListener('submit', ev => {
    ev.preventDefault(); $err.textContent = '';
    const a = parseAmt($a.value), date = $('#e-d', d).value, cat = $c.value;
    if (!(a > 0)) { $err.textContent = 'Enter an amount greater than zero.'; $a.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $err.textContent = 'Pick a date.'; return; }
    if (!cat) { $err.textContent = 'Choose a category.'; $c.focus(); return; }
    const rec = { id: t0.id, d: date, a, t: type, c: cat, pay: $p.value };
    const tag = $g.value.trim(), note = $('#e-n', d).value.trim(); if (tag) rec.tag = tag; if (note) rec.n = note; if ($('#e-o', d).checked) rec.o = 1; if ($('#e-tr', d).checked) rec.tr = 1;
    S.putTx(me, rec, oldMonth);
    opts.onDone && opts.onDone(date.slice(0, 7));
    if (go === 'again' && !edit) {
      toast('Saved to ' + monthLabel(date.slice(0, 7)));
      t0.id = S.newId(); t0.c = ''; touchedCat = false; $a.value = ''; $g.value = ''; $('#e-n', d).value = ''; $('#e-o', d).checked = false; $c.value = ''; $a.focus();
      tags.splice(0, tags.length, ...S.allTags(me));
      $('#e-tags', d).innerHTML = tags.filter(x => x.t === type).slice(0, 300).map(x => `<option value="${esc(x.tag)}">`).join('');
    } else { d.close(); toast('Saved'); }
  });
  d.showModal(); if (!edit) setTimeout(() => $a.focus(), 30);
}
