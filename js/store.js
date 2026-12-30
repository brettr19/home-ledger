// Local data + GitHub sync. Each person writes only their own monthly files, so two people never overwrite each other.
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
export const hist = (y, p) => { const f = files[hpath(y, p)]; return f ? f.data : null; };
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
      if (r) { f.data = merge(f.data, JSON.parse(r.text)); f.sha = r.sha; } else f.sha = null;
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
      for (const path of Object.keys(files)) if (files[path].dirty && files[path].data.person === c.person) await pushFile(c, path);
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
