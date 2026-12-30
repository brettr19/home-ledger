// Minimal GitHub "contents" API client. Talks only to api.github.com.
const API = 'https://api.github.com';
export class GHError extends Error { constructor(kind, msg, status) { super(msg); this.kind = kind; this.status = status; } }

const b64 = s => { const b = new TextEncoder().encode(s); let t = ''; for (let i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(t); };
const unb64 = s => { const t = atob(s.replace(/\s/g, '')); const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return new TextDecoder().decode(b); };

async function ask(cfg, method, path, body) {
  if (!cfg || !cfg.token || !cfg.owner || !cfg.repo) throw new GHError('setup', 'Connect to GitHub in Settings first.');
  let res;
  try {
    res = await fetch(API + path, { method, cache: 'no-store',
      headers: Object.assign({ Authorization: 'Bearer ' + cfg.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined });
  } catch (e) { throw new GHError('offline', 'No connection right now. Changes are saved on this device and will sync later.'); }
  if (res.ok) return res.status === 204 ? null : res.json();
  let msg = ''; try { msg = (await res.json()).message || ''; } catch (e) {}
  if (res.status === 401) throw new GHError('auth', 'GitHub did not accept the token. It may be wrong or expired.', 401);
  if (res.status === 403 || res.status === 429) {
    if (/rate limit/i.test(msg)) throw new GHError('limit', 'GitHub asked us to slow down. Try again in a few minutes.', res.status);
    throw new GHError('auth', 'The token is not allowed to do that. It needs Contents: Read and write on the data repository.', res.status);
  }
  if (res.status === 404) throw new GHError('none', 'Not found.', 404);
  if (res.status === 409 || res.status === 422) throw new GHError('conflict', msg || 'Conflict', res.status);
  throw new GHError('other', msg || ('GitHub error ' + res.status), res.status);
}
const enc = p => p.split('/').map(encodeURIComponent).join('/');
const base = c => '/repos/' + encodeURIComponent(c.owner) + '/' + encodeURIComponent(c.repo);

export const ghRepo = c => ask(c, 'GET', base(c));
export async function ghGetFile(c, path) {
  try {
    const r = await ask(c, 'GET', base(c) + '/contents/' + enc(path) + '?ref=' + encodeURIComponent(c.branch || 'main'));
    if (r.content === undefined || r.encoding !== 'base64') throw new GHError('other', 'File too large or unreadable: ' + path);
    return { sha: r.sha, text: unb64(r.content) };
  } catch (e) { if (e.kind === 'none') return null; throw e; }
}
export async function ghPutFile(c, path, text, sha, message) {
  const r = await ask(c, 'PUT', base(c) + '/contents/' + enc(path), { message, content: b64(text), branch: c.branch || 'main', ...(sha ? { sha } : {}) });
  return r.content.sha;
}
// {path: sha} for every file under data/ and history/
export async function ghTree(c) {
  let r; try { r = await ask(c, 'GET', base(c) + '/git/trees/' + encodeURIComponent(c.branch || 'main') + '?recursive=1'); }
  catch (e) { if (e.kind === 'none' || e.kind === 'conflict') return {}; throw e; }   // empty repository
  const out = {}; for (const t of r.tree || []) if (t.type === 'blob' && /^(data|history|plan)\//.test(t.path)) out[t.path] = t.sha; return out;
}
