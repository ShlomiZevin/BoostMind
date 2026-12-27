// His creation pages on shlomiverse.com (/studio/, /drop/, /shoot/) - his Google account only (his rule, 2026-11-03).
// The sign-in is the verse's own Firebase Auth; the files go straight into the Drop's bucket (boostmind-drop) through
// Firebase Storage - storage.rules lets in only shlomi@boostart.io, so the gate here is the door and the rules are
// the lock. No server: the studio on his PC pulls the files down (render/drop.mjs) and pushes the scripts up.
//   const O = await import('/studio/owner.js');
//   await O.gate();                       // the sign-in card until he is in (another account: refused)
//   const { folders } = await O.drop.list();
const SDK = 'https://www.gstatic.com/firebasejs/12.4.0';
const OWNER = 'shlomi@boostart.io';
// boostmind-b052c's web app (a web API key is public by design) - the same as public/verse/fb.js
const CONFIG = { apiKey: 'AIzaSyB90ncysHNU-fqHfe9dEudVR2sweXQGM90', authDomain: 'boostmind-b052c.firebaseapp.com', projectId: 'boostmind-b052c', appId: '1:463727469066:web:fe01da10c04d395d55f5f3' };

const [{ initializeApp, getApps }, A, S] = await Promise.all([
  import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-storage.js`)]);
const app = getApps()[0] || initializeApp(CONFIG);
// a shelf video, full quality, as a File for the share sheet (2026-12-27, asaf-2: getBytes on a 107 MB export sat on "Getting…"
// on his iPhone - one silent request, the whole file in one buffer). Now: streamed from its link, piece by piece into a Blob (Safari keeps a
// Blob off the page's memory), the progress reported, and a stall (no bytes for 40 s) is an error instead of a button stuck forever.
async function shelfFile(path, name, onProgress) {
  const url = await S.getDownloadURL(R(path));
  const ctl = new AbortController();
  let timer = setTimeout(() => ctl.abort(), 40000);
  const r = await fetch(url, { cache: 'no-store', signal: ctl.signal });
  if (!r.ok) { clearTimeout(timer); throw new Error('download ' + r.status); }
  const total = +r.headers.get('content-length') || 0;
  const rd = r.body.getReader();
  let blob = new Blob([], { type: 'video/mp4' }), parts = [], inParts = 0, got = 0;
  try {
    for (;;) {
      const { done, value } = await rd.read();
      clearTimeout(timer);
      if (done) break;
      timer = setTimeout(() => ctl.abort(), 40000);
      parts.push(value); inParts += value.length; got += value.length;
      if (inParts > 8 * 1048576) { blob = new Blob([blob, ...parts], { type: 'video/mp4' }); parts = []; inParts = 0; }
      if (onProgress) { try { onProgress(got, total); } catch {} }
    }
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'the download stopped (no data for 40 s) - try again on Wi-Fi' : e.message); }
  if (total && got < total) throw new Error(`only ${Math.round(got / 1048576)} of ${Math.round(total / 1048576)} MB arrived - try again`);
  return new File([blob, ...parts], name, { type: 'video/mp4' });
}

export const auth = A.getAuth(app);
const st = S.getStorage(app, 'gs://boostmind-drop');
st.maxUploadRetryTime = 2 * 3600e3;    // (a long take on a weak connection: keep trying for two hours)
st.maxOperationRetryTime = 10 * 60e3;
await A.getRedirectResult(auth).catch(() => {});
await auth.authStateReady();

const isOwner = (u) => !!u && u.emailVerified && (u.email || '').toLowerCase() === OWNER;
export const user = () => (isOwner(auth.currentUser) ? auth.currentUser : null);

// ---- the gate: a card over the page until he is signed in ----
const css = `.og-back{position:fixed;inset:0;z-index:2147483000;background:#131211;display:grid;place-items:center;padding:20px;font-family:Inter,-apple-system,system-ui,sans-serif}
.og-card{width:min(360px,100%);background:#1a1918;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:28px 22px 22px;text-align:center;color:#f2f0ed}
.og-card b{display:block;font-size:20px;margin:0 0 6px}.og-card p{margin:0 0 20px;color:#a8a39c;font-size:14px;line-height:1.5}
.og-g{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:50px;border:0;border-radius:10px;background:#ff6b57;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}
.og-g[disabled]{opacity:.6}.og-out{margin-top:12px;background:none;border:0;color:#a8a39c;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer}
.og-err{color:#ff8a7a!important;margin:12px 0 0!important;font-size:13px!important}`;
let gating = null;
export function gate() {
  if (user()) return Promise.resolve(user());
  return (gating ||= new Promise((ok) => {
    const sty = document.createElement("style"); sty.textContent = css; document.head.appendChild(sty);
    const back = document.createElement('div'); back.className = 'og-back';
    const draw = () => {
      const other = auth.currentUser && !isOwner(auth.currentUser);
      back.innerHTML = `<div class="og-card"><b>Shlomi's studio</b>
        <p>${other ? `${auth.currentUser.email} can't open this - it's Shlomi's own.` : 'Sign in with your Google account.'}</p>
        <button class="og-g">${other ? 'Use another account' : 'Sign in with Google'}</button>
        ${other ? '<button class="og-out">Sign out</button>' : ''}<p class="og-err" hidden></p></div>`;
      const btn = back.querySelector('.og-g'), err = back.querySelector('.og-err');
      btn.onclick = async () => {
        btn.disabled = true;
        const p = new A.GoogleAuthProvider();
        p.setCustomParameters({ prompt: 'select_account', login_hint: OWNER });
        try { await A.signInWithPopup(auth, p); }
        catch (e) {
          if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return A.signInWithRedirect(auth, p);
          if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') { err.hidden = false; err.textContent = e.message; }
        }
        btn.disabled = false;
      };
      back.querySelector('.og-out')?.addEventListener('click', () => A.signOut(auth));
    };
    draw();
    (document.body || document.documentElement).appendChild(back);
    A.onAuthStateChanged(auth, (u) => {
      if (isOwner(u)) { back.remove(); sty.remove(); ok(u); } else draw();
    });
  }));
}

// ---- the Drop: projects (folders) and their files, straight in the bucket ----
const R = (p) => S.ref(st, p);
const missing = (e) => e?.code === 'storage/object-not-found';
const quiet = (p) => p.catch((e) => { if (!missing(e)) throw e; });
// a folder / file name as it lands in the bucket and on the PC: letters (Hebrew too), digits, - _ . and spaces
export const clean = (s, max = 120) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{N}\-_. ]+/gu, '-').replace(/^[-. ]+|[-. ]+$/g, '').slice(0, max);
const exists = (p) => S.getMetadata(R(p)).then(() => true, (e) => { if (missing(e)) return false; throw e; });
const urls = {};
const forget = (path) => { try { const m = JSON.parse(localStorage.getItem('drop-meta') || '{}'); delete m[path]; localStorage.setItem('drop-meta', JSON.stringify(m)); } catch {} };

const OWNER_API = 'https://europe-west1-boostmind-b052c.cloudfunctions.net/verseOwner';
async function own(op, body) {
  const u = await gate();
  const r = await fetch(`${OWNER_API}?op=${op}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await u.getIdToken() }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}

export const drop = {
  // every project with its files, newest first ("_name" folders are the studio's own, never his projects).
  // A file's size / date never change once it is up (names are unique), so they are kept on this device
  // (localStorage "drop-meta") and only new files are asked for - 2026-11-26: ~430 files = ~430 requests on every
  // open made the page slow
  async list() {
    await gate();
    let memo = {};
    try { memo = JSON.parse(localStorage.getItem('drop-meta') || '{}'); } catch {}
    const seen = {};
    const meta = async (it) => {
      const k = it.fullPath;
      if (!memo[k]) {
        const m = await S.getMetadata(it).catch(() => null);
        if (!m) return null;
        memo[k] = { size: +m.size, updated: m.updated, contentType: m.contentType || '' };
      }
      return (seen[k] = memo[k]);
    };
    const top = await S.listAll(R(''));
    const folders = await Promise.all(top.prefixes.filter((p) => !p.name.startsWith('_')).map(async (pre) => {
      const fo = { name: pre.name, files: [], bytes: 0, updated: '' };
      const l = await S.listAll(pre);
      const thumbsRef = l.prefixes.find((p) => p.name === '.thumbs');
      const thumbs = new Set(thumbsRef ? (await S.listAll(thumbsRef)).items.map((i) => i.name.slice(0, -4)) : []);
      await Promise.all(l.items.map(async (it) => {
        const m = await meta(it);
        if (!m) return;
        if (m.updated > fo.updated) fo.updated = m.updated;
        if (it.name.startsWith('.')) return;  // (".keep": a project made before its first file)
        fo.files.push({ name: it.name, size: +m.size, updated: m.updated, type: m.contentType || '', thumb: thumbs.has(it.name) });
        fo.bytes += +m.size;
      }));
      return fo;
    }));
    try { localStorage.setItem('drop-meta', JSON.stringify(seen)); } catch {}  // (only what is still there)
    return { folders: folders.sort((a, b) => (b.updated > a.updated ? 1 : -1)) };
  },
  async mkdir({ folder }) {  // a new project: a placeholder so it shows before its first file
    await gate();
    const f = clean(folder, 60);
    if (!f) throw new Error('Give it a name');
    await S.uploadString(R(`${f}/.keep`), '', 'raw', { contentType: 'text/plain' });
    forget(`${f}/.keep`);
    return { folder: f };
  },
  // one file, resumable (the SDK sends it in pieces and picks up after a dropped connection). unique: a name that is
  // there already gets -2, -3. onProgress(bytes sent). Resolves { name } once it is all there
  // meta: the take's own facts kept on the object (customMetadata, strings) - recordedAt, pickIndex... (drop.json on the PC)
  async upload({ folder, name, file, type, unique, onProgress, meta }) {
    await gate();
    const f = clean(folder, 60);
    let n = clean(name) || 'video';
    if (!f) throw new Error('folder');
    if (unique) {
      const i = n.lastIndexOf('.'), [base, dot] = i > 0 ? [n.slice(0, i), n.slice(i)] : [n, ''];
      for (let k = 2; await exists(`${f}/${n}`); k++) n = `${base}-${k}${dot}`;
    }
    const customMetadata = meta ? Object.fromEntries(Object.entries(meta).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v).slice(0, 200)])) : undefined;
    const task = S.uploadBytesResumable(R(`${f}/${n}`), file, { contentType: type || file.type || 'application/octet-stream', ...(customMetadata ? { customMetadata } : {}) });
    await new Promise((ok, fail) => task.on('state_changed', (s) => onProgress?.(s.bytesTransferred), fail, ok));
    forget(`${f}/${n}`);  // (a name written over: its size / date asked for again)
    return { name: n };
  },
  // off the Drop - and a marker (<folder>/.gone/<size>~<name>), so the studio deletes the copy it already pulled too
  async delete({ folder, name, size }) {
    await gate();
    const m = await S.getMetadata(R(`${folder}/${name}`)).catch(() => null);
    const sz = m ? +m.size : Number(size) || 0;
    if (sz > 0) await S.uploadString(R(`${folder}/.gone/${sz}~${name}`), '', 'raw', { contentType: 'text/plain' });
    await quiet(S.deleteObject(R(`${folder}/${name}`)));
    await quiet(S.deleteObject(R(`${folder}/.thumbs/${name}.jpg`)));
    return { ok: true };
  },
  async thumb({ folder, name, data }) {  // a file's small picture (a JPEG drawn by the page), kept beside it in .thumbs/
    await gate();
    await S.uploadString(R(`${folder}/.thumbs/${name}.jpg`), data, 'data_url');
    return { ok: true };
  },
  async rmdir({ folder }) {  // a whole project
    await gate();
    const all = [];
    const walk = async (r) => { const l = await S.listAll(r); all.push(...l.items); for (const p of l.prefixes) await walk(p); };
    await walk(R(clean(folder, 60)));
    await Promise.all(all.map((it) => quiet(S.deleteObject(it))));
    return { removed: all.length };
  },
  // a file's own link (an <img>, a <video>, a download)
  async url(path) {
    await gate();
    return (urls[path] ||= await S.getDownloadURL(R(path)));
  },
  // the face-swap pictures (his ask 2026-12-08): _faceswap/<resident id>.jpg (or x-<time>.jpg: a face with just a name, no
  // resident - his ask 2026-12-27), the name in the file's own metadata - the
  // Drop's "Faces" album, and Backstage → דמויות saves them too (techietech-api/charnotes.js charSwap). The studio on his PC never
  // pulls "_" folders, so none of this reaches his projects
  async faces() {
    await gate();
    const l = await S.listAll(R('_faceswap'));
    const all = await Promise.all(l.items.filter((it) => it.name.endsWith('.jpg')).map(async (it) => {
      const m = await S.getMetadata(it).catch(() => null);
      if (!m) return null;
      const id = it.name.slice(0, -4);
      return { id, name: m.customMetadata?.name || id, updated: m.updated, url: await S.getDownloadURL(it) };
    }));
    return { faces: all.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, 'he')) };
  },
  async faceUp({ id, name, blob }) {   // a JPEG for a resident - a new one replaces theirs
    await gate();
    if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(String(id))) throw new Error('id');
    await S.uploadBytes(R(`_faceswap/${id}.jpg`), blob, { contentType: 'image/jpeg', cacheControl: 'no-cache', customMetadata: { name: String(name || id).slice(0, 80), id } });
    return { ok: true };
  },
  // the residents' camera filters (his ask 2026-12-08) - on each resident's record (not the bucket), through verseOwner with his
  // Google sign-in (verse.js DROP_OPS opens only these two ops to it)
  async filters() { return own('charFilters', {}); },
  async filterPut({ id, filter, clear }) { return own('charFilter', { id, filter, clear: !!clear }); },
  // the released videos (his ask, gym-3 2026-12-18): the clean file each publish sent to the socials - _released/<id>.mp4 + index.json,
  // written by the studio (zoomcut/render/publish.mjs released) - for the Drop's "Released" window (Save to Photos, then Facebook)
  async released() {
    await gate();
    try { const l = JSON.parse(new TextDecoder().decode(await S.getBytes(R('_released/index.json')))); return { list: Array.isArray(l) ? l : [] }; }
    catch (e) { if (missing(e)) return { list: [] }; throw e; }
  },
  async releasedFile({ id, onProgress }) {
    await gate();
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(String(id))) throw new Error('id');
    return shelfFile(`_released/${id}.mp4`, `${id}.mp4`, onProgress);
  },
  // Pre-release (his ask, 2026-12-20): a version to look at before it is published - _prerelease/<id>.mp4 + index.json, put there by
  // the studio's Send -> "Drop (pre-release)" (zoomcut/render/dropshelf.mjs) instead of an email; shown on top of the Released window
  async prerelease() {
    await gate();
    try { const l = JSON.parse(new TextDecoder().decode(await S.getBytes(R('_prerelease/index.json')))); return { list: Array.isArray(l) ? l : [] }; }
    catch (e) { if (missing(e)) return { list: [] }; throw e; }
  },
  async prereleaseFile({ id, onProgress }) {
    await gate();
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(String(id))) throw new Error('id');
    return shelfFile(`_prerelease/${id}.mp4`, `${id}.mp4`, onProgress);
  },
  // delete a line from a shelf (his ask, 2026-12-20: "let me delete things from Released and Pre-release"): out of the shelf's
  // index.json, and its file goes. The studio only writes these shelves (dropshelf.mjs reads the index fresh each time), so nothing comes back
  async shelfDelete({ shelf, id }) {
    await gate();
    const f = { pre: '_prerelease', rel: '_released' }[shelf];
    if (!f || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(String(id))) throw new Error('id');
    let l = [];
    try { l = JSON.parse(new TextDecoder().decode(await S.getBytes(R(`${f}/index.json`)))); } catch (e) { if (!missing(e)) throw e; }
    l = (Array.isArray(l) ? l : []).filter((x) => x.id !== id);
    await S.uploadString(R(`${f}/index.json`), JSON.stringify(l), 'raw', { contentType: 'application/json', cacheControl: 'no-cache' });
    await quiet(S.deleteObject(R(`${f}/${id}.mp4`)));
    return { ok: true };
  },
  // "this is the one" (his ask, poland-guide 2026-12-23: "let me watch the video in the Drop, then mark it as the one I want to
  // release"): `picked` (when) on that VERSION's line of the shelf - a new version under the same id is a new line, so the mark goes
  // with the version he watched. A session reads it from <shelf>/index.json (editor.md "Released"). pick false = the mark is taken off
  async shelfPick({ shelf, id, at, pick }) {
    await gate();
    const f = { pre: '_prerelease', rel: '_released' }[shelf];
    if (!f || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/.test(String(id))) throw new Error('id');
    let l = [];
    try { l = JSON.parse(new TextDecoder().decode(await S.getBytes(R(`${f}/index.json`)))); } catch (e) { if (!missing(e)) throw e; }
    l = Array.isArray(l) ? l : [];
    const v = l.find((x) => x.id === id && x.at === at);
    if (!v) throw new Error('This version is not on the shelf any more - refresh');
    if (pick) v.picked = Date.now(); else delete v.picked;
    await S.uploadString(R(`${f}/index.json`), JSON.stringify(l), 'raw', { contentType: 'application/json', cacheControl: 'no-cache' });
    return { ok: true, picked: v.picked || null };
  },
  // the scripts for Shoot's prompter - the studio keeps them up to date under _scripts/ (render/drop.mjs pushScripts)
  async scripts() {
    await gate();
    try { return { scripts: JSON.parse(new TextDecoder().decode(await S.getBytes(R('_scripts/index.json')))) }; }
    catch (e) { if (missing(e)) return { scripts: [] }; throw e; }
  },
  async script({ id }) {
    await gate();
    if (!/^[se]\/[^/]+$/.test(String(id)) || String(id).includes('..')) throw new Error('id');
    return { text: new TextDecoder().decode(await S.getBytes(R(`_scripts/${id}.txt`))) };
  },
};
