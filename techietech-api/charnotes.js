// Backstage → דמויות (2026-11-11, his ask: "a standalone ongoing thing I use from time to time - today 10 characters,
// tomorrow 3 more, then back to some of the 10"). Every character as it is live (the records + their videos), and his notes
// on any part of it - the profile, what makes them funny, a catchphrase, the site, a person, a video. He writes messy
// notes; a session reads the open ones (scripts/characters/notes.mjs), puts them in order into the record (content.mjs
// put) and answers under the note. What changed in a character since he last opened it is marked (catalogLog).
// Private: Firestore `charNotes` (no client rule = nobody reads it). Called only from verseOwner (his key): ops
// charList, charNotes, charNote, charNoteDone, charLove / charScore, charDone, charGreet ("איך מברך", greetvoice.js).
const admin = require('firebase-admin');
const { FieldValue } = require('firebase-admin/firestore');

const db = () => admin.firestore();
const idOk = (s) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(String(s || ''));
const clip = (s, n) => String(s ?? '').slice(0, n);
const ms = (t) => (t && t.toMillis ? t.toMillis() : null);
const pub = (u) => String(u || '').replace('https://boostmind-b052c.web.app', 'https://shlomiverse.com');
// the parts of a record shown and noted on (the rest - colour, order, questions, sources - isn't about who they are)
const FIELDS = ['filter', 'caption', 'editing', 'name', 'name_en', 'aka', 'world', 'role', 'tagline', 'brief', 'bio', 'personality', 'speech', 'behavior', 'themes', 'look',
  'comedy', 'catchphrases', 'writing_rules', 'dont', 'relations', 'site', 'hidden', 'sheet', 'love', 'viral', 'life'];

const note = (d) => ({ id: d.id, ...d.data(), t: ms(d.data().t) });
const SWAP_BUCKET = 'boostmind-drop';   // the face-swap pictures (charSwap) - the Drop's bucket, read by /drop/'s "Faces"

async function owner(op, b) {
  const notes = db().collection('charNotes');
  // everything the tab needs in one call: the characters, their videos (from the chat's brain - the same one the chat
  // answers from), the sites, every note, and when each field of each character last changed
  // slim (Backstage's menu number, 2026-11-20): only what says "something new for him" - each character's id / hidden, when each
  // field last changed, and the sessions' answers' times; a few KB instead of the whole tab (~600 KB)
  if (op === 'charList' && b.slim) {
    const [chars, ns, log] = await Promise.all([
      db().collection('catalogCharacters').select('hidden').get(),
      notes.where('by', '==', 'claude').select('char', 't').get(),
      db().collection('catalogLog').orderBy('t', 'desc').limit(1500).get(),
    ]);
    const changed = {};
    for (const d of log.docs) {
      const x = d.data();
      if (x.kind !== 'character' || !x.id) continue;
      const t = ms(x.t), m = (changed[x.id] = changed[x.id] || {});
      for (const f of x.fields || []) if (['sheet', 'life', 'love', 'viral'].includes(f) && !m[f]) m[f] = t;
    }
    return { slim: true, chars: chars.docs.map((d) => ({ id: d.id, ...(d.get('hidden') ? { hidden: true } : {}) })), changed,
      notes: ns.docs.map((d) => ({ id: d.id, char: d.get('char'), by: 'claude', t: ms(d.get('t')) })) };
  }
  if (op === 'charList') {
    const [chars, brainBuf, sites, ns, log] = await Promise.all([
      db().collection('catalogCharacters').get(),
      admin.storage().bucket('shlomiverse-private').file('wiki-brain.json').download().then(([x]) => x).catch(() => null),
      db().collection('catalogSites').get().catch(() => ({ docs: [] })),
      notes.orderBy('t', 'asc').limit(3000).get(),
      db().collection('catalogLog').orderBy('t', 'desc').limit(1500).get(),
    ]);
    const brain = brainBuf ? JSON.parse(brainBuf.toString('utf8')) : { characters: [], videos: [], worlds: [] };
    const order = brain.characters.map((c) => c.id);
    const own = Object.fromEntries(brain.characters.map((c) => [c.id, c.videos || []]));
    const changed = {};
    for (const d of log.docs) {
      const x = d.data();
      if (x.kind !== 'character' || !x.id) continue;
      const t = ms(x.t), m = (changed[x.id] = changed[x.id] || {});
      for (const f of x.fields || []) if (!m[f]) m[f] = t;   // newest first: the first time a field is seen = its last change
    }
    const list = chars.docs.map((d) => {
      const x = d.data(), c = { id: d.id };
      for (const f of FIELDS) if (x[f] != null) c[f] = f === 'site' ? pub(typeof x[f] === 'string' ? x[f] : x[f]?.url) : x[f];
      c.videos = own[d.id] || [];
      c.updated = ms(x.updated);
      return c;
    }).sort((a, b) => ((order.indexOf(a.id) + 1) || 999) - ((order.indexOf(b.id) + 1) || 999));
    const videos = Object.fromEntries(brain.videos.map((v) => [v.id, { title: v.title, date: v.date || '', card: (v.card || v.teaser || '').replace(/\s+/g, ' '), tr: !!v.transcript }]));
    const done = ((await db().collection('owner').doc('charsDone').get()).data() || {}).ids || {};
    const greet = await require('./greetvoice').all().catch(() => ({}));   // "איך מברך" - his own area, never in the chat (greetvoice.js)
    for (const c of list) if (greet[c.id]) c.greet = greet[c.id];
    const [swaps] = await admin.storage().bucket(SWAP_BUCKET).getFiles({ prefix: '_faceswap/' }).catch(() => [[]]);   // the face-swap pictures (charSwap)
    for (const f of swaps) { const c = list.find((x) => `_faceswap/${x.id}.jpg` === f.name); if (c) c.swap = { t: Date.parse(f.metadata.updated) || 0 }; }
    return {
      chars: list, videos, changed, done,
      worlds: Object.fromEntries((brain.worlds || []).map((w) => [w.title, w.brief || w.blurb || ''])),
      sites: sites.docs.map((d) => d.data()).filter((s) => !s.hidden).map((s) => ({ title: s.title, url: pub(s.url), about: s.about || '', whose: s.whose || [] })),
      notes: ns.docs.map(note),
    };
  }
  // the notes of one character, or every open note (a session reading what he asked for)
  if (op === 'charNotes') {
    if (b.char && !idOk(b.char)) return { error: 'char' };
    const snap = b.char ? await notes.where('char', '==', b.char).get() : await notes.where('done', '==', false).get();
    return { notes: snap.docs.map(note).sort((x, y) => (x.t || 0) - (y.t || 0)) };
  }
  // a note on a part of a character (anchor: 'field' or 'field:index'; '' = the character as a whole). by: 'shlomi' (Backstage)
  // | 'claude' (a session's answer - never open; answering a note closes it)
  if (op === 'charNote') {
    if (!idOk(b.char)) return { error: 'char' };
    const text = clip(String(b.text || '').trim(), 6000);
    if (!text) return { error: 'empty' };
    const by = b.by === 'claude' ? 'claude' : 'shlomi';
    const ref = await notes.add({ char: b.char, anchor: clip(b.anchor, 80), label: clip(b.label, 300), text, by, reply: clip(b.reply, 40) || null,
      t: FieldValue.serverTimestamp(), done: by === 'claude' });
    if (by === 'claude' && b.reply && idOk(String(b.reply).toLowerCase())) await notes.doc(b.reply).update({ done: true }).catch(() => {});
    return { ok: true, id: ref.id };
  }
  // how loveable a character is, 1-10 (his click; a first guess came from how many videos they have) - into the record,
  // through the content door so it is logged like any change
  // and how viral right now (viral), the same way - two scores: a character can be much loved and not taking off now
  if (op === 'charLove' || op === 'charScore') {
    const field = op === 'charLove' ? 'love' : b.field, v = Math.round(Number(op === 'charLove' ? b.love : b.value));
    if (!idOk(b.id) || !['love', 'viral'].includes(field) || !(v >= 1 && v <= 10)) return { error: 'score' };
    const r = await require('./content').put({ kind: 'character', id: b.id, [field]: v }, 'backstage');
    return r.error ? r : { ok: true, [field]: v };
  }
  // "I'm done with this character" (his ask 2026-11-11: to see which ones he already went over) - {id: when}, kept in
  // owner/charsDone; on: false takes the mark off
  if (op === 'charDone') {
    if (!idOk(b.id)) return { error: 'id' };
    await db().collection('owner').doc('charsDone').set({ ids: { [b.id]: b.on === false ? FieldValue.delete() : Date.now() } }, { merge: true });
    return { ok: true };
  }
  // "איך מברך" - the resident's technique for a personal video, his own text (greetvoice.js; not part of the record, not in the chat)
  if (op === 'charGreet') {
    if (!idOk(b.id)) return { error: 'id' };
    return require('./greetvoice').put(b.id, b.text, 'backstage');
  }
  // how he writes the caption on this resident's videos (his ask 2026-12-04) - his own text, on the record (content.js 'caption');
  // empty = cleared on purpose
  if (op === 'charCaption') {
    if (!idOk(b.id)) return { error: 'id' };
    const text = clip(b.text, 4000).trim();
    const r = await require('./content').put(text ? { kind: 'character', id: b.id, caption: text } : { kind: 'character', id: b.id, clear: ['caption'] }, 'backstage');
    return r.error ? r : { ok: true, caption: text };
  }
  // "הנחיות עריכה" (his ask 2026-12-17): how this resident's videos are edited (a fixed voice pitch, a speed...) - his own text,
  // on the record (content.js 'editing'); the editor sessions read it before editing. Empty = cleared on purpose
  if (op === 'charEditing') {
    if (!idOk(b.id)) return { error: 'id' };
    const text = clip(b.text, 4000).trim();
    const r = await require('./content').put(text ? { kind: 'character', id: b.id, editing: text } : { kind: 'character', id: b.id, clear: ['editing'] }, 'backstage');
    return r.error ? r : { ok: true, editing: text };
  }
  // the face-swap picture (his ask 2026-12-08): for a resident he films with a face-swap filter, the face he swaps in. Kept in the
  // Drop's bucket (his account only) so the Drop's "Faces" album lists them all on his phone, a tap saves one as the latest photo for
  // the filter. The bucket is the one truth: the Drop adds them too (straight, his account); charList reads which are there.
  // data: a JPEG data URL (Backstage shrinks it); clear: take it off
  if (op === 'charSwap' || op === 'charSwapImg') {
    if (!idOk(b.id)) return { error: 'id' };
    const file = admin.storage().bucket(SWAP_BUCKET).file(`_faceswap/${b.id}.jpg`);
    if (op === 'charSwapImg') {
      const [buf] = await file.download().catch(() => [null]);
      return buf ? { data: 'data:image/jpeg;base64,' + buf.toString('base64') } : { data: null };
    }
    if (b.clear) { await file.delete().catch(() => {}); return { ok: true }; }
    const m = String(b.data || '').match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    const buf = m ? Buffer.from(m[1], 'base64') : null;
    if (!buf || buf.length < 2000 || buf.length > 7e6) return { error: 'image' };
    const c = (await db().collection('catalogCharacters').doc(b.id).get()).data();
    if (!c) return { error: 'char' };
    await file.save(buf, { contentType: 'image/jpeg', metadata: { cacheControl: 'no-cache', metadata: { name: clip(c.name || b.id, 80), id: b.id } } });
    return { ok: true, swap: { t: Date.now() } };
  }
  // the camera filters (his ask 2026-12-08: in the Drop, every resident with the filter he films them with, and a quick add) - the
  // record's own `filter` field ({app, url, name, note}, content.js), so the studio and his ChatGPT keep reading the same one. Opened
  // to the Drop by his Google sign-in (verse.js DROP_OPS). charFilters: every resident (name + filter); charFilter: set one, clear: off
  if (op === 'charFilters') {
    const s = await db().collection('catalogCharacters').select('name', 'filter', 'hidden').get();
    return { chars: s.docs.map((d) => ({ id: d.id, name: d.get('name') || d.id, filter: d.get('filter') || null, hidden: !!d.get('hidden') }))
      .filter((c) => !c.hidden || c.filter) };
  }
  if (op === 'charFilter') {
    if (!idOk(b.id)) return { error: 'id' };
    if (b.clear) { const r = await require('./content').put({ kind: 'character', id: b.id, clear: ['filter'] }, 'drop'); return r.error ? r : { ok: true, filter: null }; }
    const f = b.filter || {}, url = clip(String(f.url || '').trim(), 500), name = clip(String(f.name || '').trim(), 120), note = clip(String(f.note || '').trim(), 600);
    if (url && !/^https:\/\/[^\s"'<>]+$/i.test(url)) return { error: 'url' };
    if (!url && !name) return { error: 'empty' };   // a TikTok filter has no link - its name is enough
    const host = url ? new URL(url).hostname : '';
    const app = /snapchat\.com$|snap\.com$/.test(host) ? 'snapchat' : /tiktok\.com$/.test(host) ? 'tiktok' : /instagram\.com$/.test(host) ? 'instagram'
      : ['snapchat', 'tiktok', 'instagram', 'other'].includes(f.app) ? f.app : 'other';
    const filter = { app, ...(url ? { url } : {}), ...(name ? { name } : {}), ...(note ? { note } : {}) };
    const r = await require('./content').put({ kind: 'character', id: b.id, filter }, 'drop');
    return r.error ? r : { ok: true, filter };
  }
  if (op === 'charNoteDone') {   // handled, or open again (his "not yet")
    if (!idOk(String(b.id || '').toLowerCase())) return { error: 'id' };
    await notes.doc(b.id).update({ done: b.done !== false });
    return { ok: true };
  }
  return null;
}

module.exports = { owner };
