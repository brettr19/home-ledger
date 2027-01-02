// Local data + GitHub sync. Each person writes only their own monthly files, so two people never overwrite each other.
import { fraOf } from './engine.js';
import * as GH from './gh.js';

const K = { cfg: 'hl.cfg', files: 'hl.files', meta: 'hl.meta' };
const rd = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
export const PEOPLE = [['brett', 'Brett'], ['julie', 'Julie']];

export const getCfg = () => Object.assign({ owner: '', repo: 'finance-data', branch: 'main', token: '', person: 'brett' }, rd(K.cfg, {}));
export const setCfg = c => wr(K.cfg, c);
export const isSetup = () => { const c = getCfg(); return !!(c.owner && c.repo && c.token); };

let files = rd(K.files, {});          // path -> { data, sha, dirty, ver }
let meta = rd(K.meta, { last: null });
const persist = () => { if (!wr(K.files, files)) setStatus('error', 'This device is out of storage space for the app.'); wr(K.meta, meta); };

// ---- status ----
let status = { state: 'idle', msg: '' }; const subs = [];
export const onStatus = fn => subs.push(fn);
export const getStatus = () => status;
const setStatus = (state, msg) => { status = { state, msg: msg || '' }; subs.forEach(f => f(status)); };
export const lastSync = () => meta.last;

// ---- paths + shapes ----
export const mpath = (p, m) => 'data/' + m.slice(0, 4) + '/' + m.slice(5, 7) + '-' + p + '.json';
export const hpath = (y, p) => 'history/' + y + '-' + p + '.json';
const blank = (p, m) => ({ v: 1, person: p, month: m, tx: [], del: {} });
export const nowIso = () => new Date().toISOString();
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function month(p, m) { const f = files[mpath(p, m)]; return f ? f.data : blank(p, m); }
export function listTx(persons, m) {
  const out = []; for (const p of persons) for (const t of month(p, m).tx) out.push(Object.assign({ person: p }, t));
  return out.sort((a, b) => b.d.localeCompare(a.d) || (b.u || '').localeCompare(a.u || ''));
}
// Imported history kept Shopping and Gifts as one total; it is shown under its own older category since new entries split them.
const histMap = new WeakMap();
export const hist = (y, p) => {
  const f = files[hpath(y, p)]; if (!f || !f.data) return null;
  const d = f.data; let r = histMap.get(d);
  if (!r) {
    const fix = x => x && x.cat === 'shopping' ? Object.assign({}, x, { cat: 'shopping_unsplit' }) : x;
    r = Object.assign({}, d);
    if (d.expense && d.expense.shopping) { r.expense = Object.assign({}, d.expense); r.expense.shopping_unsplit = r.expense.shopping; delete r.expense.shopping; }
    if (d.notes) r.notes = d.notes.map(fix);
    if (d.onetime) r.onetime = d.onetime.map(fix);
    histMap.set(d, r);
  }
  return r;
};
export function allTags(p) {          // most-recent first, with the category last used for each
  const seen = new Map();
  const all = []; for (const [path, f] of Object.entries(files)) if (path.startsWith('data/') && f.data.person === p) all.push(...f.data.tx);
  all.sort((a, b) => (b.u || '').localeCompare(a.u || ''));
  for (const t of all) if (t.tag) { const k = t.t + '|' + t.tag.toLowerCase(); if (!seen.has(k)) seen.set(k, { tag: t.tag, t: t.t, c: t.c, pay: t.pay }); }
  return [...seen.values()];
}

// ---- merge (same person on two devices) ----
function merge(l, r) {
  const del = Object.assign({}, r.del || {}); for (const [id, u] of Object.entries(l.del || {})) if (!del[id] || del[id] < u) del[id] = u;
  const map = new Map();
  for (const t of [].concat(r.tx || [], l.tx || [])) { const o = map.get(t.id); if (!o || (t.u || '') > (o.u || '')) map.set(t.id, t); }
  for (const [id, u] of Object.entries(del)) { const t = map.get(id); if (t && (t.u || '') <= u) map.delete(id); }
  return Object.assign({}, l, { tx: [...map.values()], del });
}

// ---- edits ----
export function putTx(p, tx, oldMonth) {
  if (oldMonth && oldMonth !== tx.d.slice(0, 7)) removeTx(p, oldMonth, tx.id, true);
  const m = tx.d.slice(0, 7), path = mpath(p, m);
  const f = files[path] || (files[path] = { data: blank(p, m), sha: null, dirty: false, ver: 0 });
  tx.u = nowIso();
  const i = f.data.tx.findIndex(x => x.id === tx.id); if (i >= 0) f.data.tx[i] = tx; else f.data.tx.push(tx);
  delete f.data.del[tx.id]; f.dirty = true; f.ver = (f.ver || 0) + 1; persist(); schedule();
}
export function removeTx(p, m, id, quiet) {
  const f = files[mpath(p, m)]; if (!f) return;
  f.data.tx = f.data.tx.filter(x => x.id !== id); f.data.del[id] = nowIso(); f.dirty = true; f.ver = (f.ver || 0) + 1; persist(); if (!quiet) schedule();
}

// ---- sync ----
let timer = null, running = null, repoOk = false;
const schedule = () => { clearTimeout(timer); setStatus('pending', 'Saved on this device'); timer = setTimeout(() => sync().catch(() => {}), 1200); };

async function guard(c) {            // never sync financial data to a public repository
  if (repoOk) return;
  const r = await GH.ghRepo(c);
  if (!r.private) throw new GH.GHError('public', 'The data repository "' + c.repo + '" is PUBLIC. Make it private in GitHub (Settings, Danger Zone) before syncing.');
  repoOk = true;
}
async function pushFile(c, path) {
  const f = files[path]; if (!f || !f.dirty) return;
  for (let i = 0; i < 4; i++) {
    const ver = f.ver || 0;
    try {
      const sha = await GH.ghPutFile(c, path, JSON.stringify(f.data, null, 0), f.sha, 'Update ' + path + ' (' + c.person + ')');
      f.sha = sha; if ((f.ver || 0) === ver) f.dirty = false; persist(); if (!f.dirty) return;
    } catch (e) {
      if (e.kind !== 'conflict') throw e;
      const r = await GH.ghGetFile(c, path);
      if (r) { if (f.data.tx) f.data = merge(f.data, JSON.parse(r.text)); f.sha = r.sha; } else f.sha = null;   // plan files: the latest edit wins
      f.ver = (f.ver || 0) + 1; persist();
    }
  }
  throw new GH.GHError('conflict', 'Could not save ' + path + ' after several tries.');
}
async function pullAll(c) {
  const tree = await GH.ghTree(c), todo = [];
  for (const [path, sha] of Object.entries(tree)) { const f = files[path]; if (!f || f.sha !== sha) todo.push(path); }
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(todo.slice(i, i + 4).map(async path => {
      const r = await GH.ghGetFile(c, path); if (!r) return;
      let data; try { data = JSON.parse(r.text); } catch (e) { return; }
      const f = files[path];
      if (f && f.dirty && data.tx) { f.data = merge(f.data, data); f.sha = r.sha; f.ver = (f.ver || 0) + 1; }
      else if (f && f.dirty) { f.sha = r.sha; }
      else files[path] = { data, sha: r.sha, dirty: false, ver: 0 };
    }));
  }
  persist();
}
export function sync() {
  if (running) return running;
  const c = getCfg(); if (!isSetup()) { setStatus('setup', 'Connect to GitHub in Settings'); return Promise.resolve(); }
  setStatus('syncing', 'Syncing…');
  running = (async () => {
    try {
      await guard(c);
      for (const path of Object.keys(files)) if (files[path].dirty && (files[path].data.person === c.person || path.startsWith('plan/'))) await pushFile(c, path);
      await pullAll(c);
      meta.last = nowIso(); persist(); setStatus('synced', '');
    } catch (e) {
      setStatus(e.kind === 'offline' ? 'offline' : 'error', e.message);
      throw e;
    } finally { running = null; }
  })();
  running.catch(() => {});
  return running;
}
export const resetLocal = () => { files = {}; meta = { last: null }; persist(); repoOk = false; };
export const testConnection = async c => { repoOk = false; const r = await GH.ghRepo(c); if (!r.private) throw new GH.GHError('public', 'That repository is public. Finance data must go in a private repository.'); repoOk = true; return r; };

// ---- aggregation for the Year view ----
export function yearTotals(year, persons, incOne) {
  const out = { i: {}, x: {}, notes: [], hist: false };
  const add = (t, c, m, a) => { (out[t][c] = out[t][c] || Array(12).fill(0))[m] += a; };
  for (const p of persons) {
    const h = hist(year, p);
    if (h) {
      out.hist = true;
      for (const [t, k] of [['i', 'income'], ['x', 'expense']]) for (const [c, arr] of Object.entries(h[k] || {})) arr.forEach((v, i) => add(t, c, i, v));
      if (!incOne) for (const o of h.onetime || []) add(o.type === 'income' ? 'i' : 'x', o.cat, o.m - 1, -o.amt);
      for (const n of h.notes || []) out.notes.push(Object.assign({ person: p }, n));
    }
    for (let m = 1; m <= 12; m++) {
      const f = files[mpath(p, year + '-' + String(m).padStart(2, '0'))]; if (!f) continue;
      for (const t of f.data.tx) { if (t.o && !incOne) continue; add(t.t, t.c, m - 1, t.a); }
    }
  }
  return out;
}
export const hasYear = (year, persons) => persons.some(p => hist(year, p) || Object.keys(files).some(k => k.startsWith('data/' + year + '/') && files[k].data.person === p));

// Imported history is stored as monthly category totals. This gives the Month screen the same numbers.
export function histMonth(persons, ym, incOne) {
  const y = +ym.slice(0, 4), mi = +ym.slice(5, 7) - 1, out = { inc: 0, exp: 0, one: 0, by: {}, notes: [], any: false };
  for (const p of persons) {
    const h = hist(y, p); if (!h) continue;
    for (const [c, a] of Object.entries(h.expense || {})) if (a[mi]) { out.any = true; out.exp += a[mi]; out.by[c] = (out.by[c] || 0) + a[mi]; }
    for (const a of Object.values(h.income || {})) if (a[mi]) { out.any = true; out.inc += a[mi]; }
    for (const o of h.onetime || []) if (o.m - 1 === mi) { out.one += o.type === 'income' ? o.amt : -o.amt; if (!incOne) { if (o.type === 'income') out.inc -= o.amt; else { out.exp -= o.amt; out.by[o.cat] = (out.by[o.cat] || 0) - o.amt; } } }
    for (const n of h.notes || []) if (n.m - 1 === mi) out.notes.push(Object.assign({ person: p }, n));
  }
  return out;
}

// ---- plan documents (plan/shared.json, plan/brett.json, plan/julie.json) ----
export const PLAN_PATHS = ['plan/shared.json', 'plan/brett.json', 'plan/julie.json'];
export const getDoc = path => (files[path] ? files[path].data : null);
export function putDoc(path, data) {
  data.updated = nowIso();
  const f = files[path] || (files[path] = { data, sha: null, dirty: false, ver: 0 });
  f.data = data; f.dirty = true; f.ver = (f.ver || 0) + 1; persist(); schedule();
}
// Everyday spending (travel left out) averaged over the most recent full months in the ledger, one-time items excluded.
export const TRAVEL_DEFAULTS = { food: .3, entertainment: .3, transportation: .5 };
// how much of each ledger category is counted as trip spending (so it comes out of everyday spending); the travel category is always 100%
export function travelShares() { const d = getDoc('plan/shared.json'), t = Object.assign({}, TRAVEL_DEFAULTS, d && d.global && d.global.travelShares); return { groceries: t.food, dining: t.food, food_unsplit: t.food, entertainment: t.entertainment, travel: 0, transportation: t.transportation }; }
export function ledgerBase(person, want = 12, opt = {}) {
  const now = new Date(), cy = now.getFullYear(), cm = now.getMonth();   // cm = months completed this year
  const doc = getDoc('plan/' + person + '.json'), from = opt.ignoreFrom ? '' : ((doc && doc.info && doc.info.ledgerFrom) || '2027-01');
  const mons = [];   // every full month with spending, oldest first, one-time items left out
  for (let y = 2025; y <= cy; y++) {
    if (!hasYear(y, [person])) continue;
    const T = yearTotals(y, [person], false), last = y === cy ? Math.max(0, cm) : 12;
    for (let i = 0; i < last; i++) { const ym = y + '-' + String(i + 1).padStart(2, '0'); if (ym < from) continue; const c = {}; let sum = 0; for (const [k, a] of Object.entries(T.x)) { c[k] = a[i]; sum += a[i]; } if (sum > 0) mons.push({ ym, c }); }
  }
  const take = mons.slice(-want); if (!take.length) return null;
  const TS = travelShares(), cats = {}; let rec = 0;
  for (const m of take) for (const [k, a] of Object.entries(m.c)) { cats[k] = (cats[k] || 0) + a / take.length; rec += a * (k in TS ? 1 - TS[k] : 1) / take.length; }
  const rows = Object.entries(cats).filter(([, a]) => Math.abs(a) > 0.5).map(([k, a]) => ({ cat: k, avg: a, travel: a * (TS[k] || 0), keep: a * (1 - (TS[k] || 0)) })).sort((a, b) => b.avg - a.avg);
  return { year: +take[take.length - 1].ym.slice(0, 4), months: take.length, base: rec, from: take[0].ym, to: take[take.length - 1].ym, rows, raw: Object.values(cats).reduce((n, a) => n + a, 0) };
}
export function getPlan() {
  const cl = o => (o == null ? o : JSON.parse(JSON.stringify(o)));     // a copy, so edits are compared against what's saved
  const sh = getDoc('plan/shared.json'), b = getDoc('plan/brett.json'), j = getDoc('plan/julie.json');
  if (!sh || !b || !j) return null;
  const plan = cl({ v: 1, global: Object.assign({}, sh.global, { scenario: 'Base' }), survivor: sh.survivor, planned: sh.planned || [], actuals: sh.actuals || {}, drawPlan: sh.drawPlan || {},
    brett: b.info, julie: j.info, accounts: [].concat(b.accounts || [], j.accounts || []), withdrawals: [].concat(b.withdrawals || [], j.withdrawals || []), wages: [].concat(b.wages || [], j.wages || []), saves: [].concat(b.saves || [], j.saves || []) });
  for (const k of ['brett', 'julie']) if (plan[k].netSalary > 0) { if (!plan.wages.some(w => w.id === 'w-pay-' + k)) plan.wages.push({ id: 'w-pay-' + k, owner: k, label: 'Pay while working', amount: +plan[k].netSalary, start: '', end: 'retire', paye: true, grow: false }); delete plan[k].netSalary; }   // the old take-home pay box becomes an ordinary pay item
  for (const k of ['brett', 'julie']) { if (plan[k].dob) plan[k].fra = fraOf(plan[k].dob);   // set by the birth year, not typed
    if (plan[k].dob && plan[k].ssStart) { const [by, bm] = plan[k].dob.split('-').map(Number), [sy, sm] = plan[k].ssStart.split('-').map(Number), age = ((sy - by) * 12 + (sm - bm)) / 12; plan[k].ssAge = age < 62.17 ? 62 : Math.min(70, Math.round(age * 12) / 12); }   // the start date decides the claim age, so the two can never disagree
    if (plan[k].spendFrom === 'ledger') { const L = ledgerBase(k, 12); if (L && L.months >= (plan[k].ledgerMin || 12)) plan[k].baseLive = L.base; } }
  return plan;
}
export function savePlan(plan) {         // split the assembled plan back into its three files
  plan = Object.assign({}, plan, { brett: Object.assign({}, plan.brett), julie: Object.assign({}, plan.julie) }); delete plan.brett.baseLive; delete plan.julie.baseLive;   // the live ledger figure is never saved
  const sh = { v: 1, kind: 'shared', global: plan.global, survivor: plan.survivor, planned: plan.planned, actuals: plan.actuals, drawPlan: plan.drawPlan || {} };
  const b = { v: 1, kind: 'person', person: 'brett', info: plan.brett, accounts: plan.accounts.filter(a => a.owner === 'brett'), withdrawals: (plan.withdrawals || []).filter(w => w.owner === 'brett'), wages: (plan.wages || []).filter(w => w.owner === 'brett'), saves: (plan.saves || []).filter(w => w.owner === 'brett') };
  const j = { v: 1, kind: 'person', person: 'julie', info: plan.julie, accounts: plan.accounts.filter(a => a.owner === 'julie'), withdrawals: (plan.withdrawals || []).filter(w => w.owner === 'julie'), wages: (plan.wages || []).filter(w => w.owner === 'julie'), saves: (plan.saves || []).filter(w => w.owner === 'julie') };
  const same = (path, d) => JSON.stringify(Object.assign({}, getDoc(path), { updated: 0 })) === JSON.stringify(Object.assign({}, d, { updated: 0 }));
  if (!same('plan/shared.json', sh)) putDoc('plan/shared.json', sh);
  if (!same('plan/brett.json', b)) putDoc('plan/brett.json', b);
  if (!same('plan/julie.json', j)) putDoc('plan/julie.json', j);
}
