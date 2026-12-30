import * as S from './store.js';
import { esc, toast, $, monthLabel } from './ui.js';
import { catName } from './cats.js';

export function renderSettings(root, st, act) {
  const c = S.getCfg(), last = S.lastSync(), s = S.getStatus();
  root.innerHTML = `<div class="grid g2"><div><div class="card kv"><h3>Who is using this computer?</h3>
    <div class="seg" id="s-who">${S.PEOPLE.map(([id, n]) => `<button type="button" data-p="${id}" class="${c.person === id ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>
    <p class="note">New entries are saved to this person's own files. You can view everyone's numbers, but only edit your own.</p></div>
  <div class="card kv"><h3>Your data</h3>
    <div class="btns"><button class="btn" type="button" id="s-csv">Export ledger (CSV)</button><button class="btn" type="button" id="s-plan">Back up the plan (file)</button><button class="btn dng" type="button" id="s-clr">Clear this device's copy</button></div>
    <p class="note">Clearing only removes the copy on this device. Anything already synced stays safe in GitHub. Unsynced entries would be lost.</p></div></div><form class="card kv" id="s-form" autocomplete="off"><h3>GitHub connection</h3>
    <label class="f">GitHub username<input id="s-o" value="${esc(c.owner)}" autocapitalize="none" placeholder="brettr19"></label>
    <label class="f">Data repository (must be private)<input id="s-r" value="${esc(c.repo)}" autocapitalize="none"></label>
    <label class="f">Branch<input id="s-b" value="${esc(c.branch)}" autocapitalize="none"></label>
    <label class="f">Access token<input id="s-t" type="password" value="${esc(c.token)}" autocapitalize="none" placeholder="github_pat_…"></label>
    <p class="note">The token stays in this browser and is only sent to api.github.com.</p>
    <div id="s-msg" class="${s.state === 'error' ? 'err' : 'note'}">${esc(s.msg || (last ? 'Last synced ' + new Date(last).toLocaleString() : ''))}</div>
    <div class="btns"><button class="btn pri" type="submit">Save &amp; connect</button><button class="btn" type="button" id="s-sync">Sync now</button></div></form></div>`;
  root.querySelectorAll('#s-who [data-p]').forEach(b => b.addEventListener('click', () => { const n = S.getCfg(); n.person = b.dataset.p; S.setCfg(n); st.who = b.dataset.p; act('refresh'); }));
  $('#s-form', root).addEventListener('submit', async ev => {
    ev.preventDefault(); const n = Object.assign(S.getCfg(), { owner: $('#s-o', root).value.trim(), repo: $('#s-r', root).value.trim(), branch: $('#s-b', root).value.trim() || 'main', token: $('#s-t', root).value.trim() });
    const m = $('#s-msg', root); m.className = 'note'; m.textContent = 'Checking…';
    try { await S.testConnection(n); S.setCfg(n); m.textContent = 'Connected. Syncing…'; await S.sync(); toast('Connected'); st.tab = 'month'; act('refresh'); }
    catch (e) { m.className = 'err'; m.textContent = e.message; }
  });
  $('#s-sync', root).addEventListener('click', async () => { const m = $('#s-msg', root); m.className = 'note'; m.textContent = 'Syncing…'; try { await S.sync(); toast('Synced'); act('refresh'); } catch (e) { m.className = 'err'; m.textContent = e.message; } });
  $('#s-csv', root).addEventListener('click', () => {
    const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', rows = [['person', 'date', 'type', 'category', 'payee', 'note', 'paid_with', 'one_time', 'amount'].join(',')];
    const months = new Set(); for (let y = 2025; y <= 2040; y++) for (let m = 1; m <= 12; m++) months.add(y + '-' + String(m).padStart(2, '0'));
    for (const m of months) for (const t of S.listTx(S.PEOPLE.map(p => p[0]), m).reverse()) rows.push([t.person, t.d, t.t === 'i' ? 'income' : 'expense', catName(t.t, t.c), t.tag, t.n, t.pay, t.o ? 'yes' : '', t.a.toFixed(2)].map(q).join(','));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'home-ledger-export.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  $('#s-plan', root).addEventListener('click', () => { const p = S.getPlan(); if (!p) return toast('No plan loaded yet'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' })); a.download = 'home-ledger-plan-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
  const clr = $('#s-clr', root); clr.addEventListener('click', () => { if (clr.dataset.s) { S.resetLocal(); toast('Cleared'); act('refresh'); } else { clr.dataset.s = 1; clr.textContent = 'Click again to confirm'; } });
}
