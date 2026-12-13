// A customer's campaign counted apart (custstats.js + verseAds?op=hit), on the local emulator:
//   cd v2 && firebase emulators:exec --project demo-shlomiverse --only firestore "node ../techietech-api/test/custstats.emu.mjs"
import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const admin = require('../node_modules/firebase-admin');
admin.initializeApp({ projectId: 'demo-shlomiverse' });
const db = admin.firestore();
const { verseAds } = require('../ads'), st = require('../custstats');
const send = (b, h = {}) => new Promise((done) => {
  const body = JSON.stringify(b), H = { origin: 'https://shlomiverse.com', 'user-agent': 'Mozilla/5.0 (iPhone) Safari', ...h };
  const res = { statusCode: 200, headersSent: false, set() { return res; }, setHeader() {}, getHeader() {}, removeHeader() {}, on() {}, end: () => done(res.code), status(c) { res.code = c; return res; }, send: () => done(res.code), json: () => done(res.code) };
  verseAds({ method: 'POST', query: { op: 'hit' }, ip: '1.2.3.4', body, rawBody: Buffer.from(body), get: (k) => H[k.toLowerCase()], header: (k) => H[k.toLowerCase()], headers: H }, res);
});
await db.collection('customers').doc('acme').set({ name: 'אקמי', aka: ['Acme'] });
await db.collection('customers').doc('beta').set({ name: 'בטא' });
await db.collection('ads').doc('acme-1').set({ sponsor: 'אקמי', customer: 'acme', live: true, alt: 'הבאנר של אקמי', card: 'x', places: ['home'], video: ['not-up-yet', 'vid-1'] });
await db.collection('ads').doc('beta-1').set({ sponsor: 'בטא', customer: 'beta', live: true });
await db.collection('ads').doc('acme-off').set({ sponsor: 'אקמי', customer: 'acme', live: false });
await db.collection('ads').doc('ksa').set({ sponsor: 'KSA', live: true });
await db.collection('catalogVideos').doc('vid-1').set({ title: 'סרטון', date: '2026-01-01', endLink: { url: 'https://x.co/', text: 'לחצו', paid: 'אקמי' } });
await db.collection('analytics_days').doc('2026-01-02').set({ d: '2026-01-02', n: { 'video|vid-1': 7, video: 9 } });
const v = (id, e, who, more = {}) => send({ k: 'ad', id, e, at: 'home', v: who, r: 'instagram', ...more });
await v('acme-1', 'view', 'aaaa1111'); await v('acme-1', 'view', 'aaaa1111'); await v('acme-1', 'view', 'bbbb2222', { at: 'c/yaniv', r: 'direct' }); await v('acme-1', 'click', 'bbbb2222'); await v('acme-1', 'play', 'aaaa1111'); await v('acme-1', 'play', 'aaaa1111');
await v('beta-1', 'view', 'aaaa1111');
await send({ k: 'end', id: 'vid-1', e: 'view', at: 'feed', v: 'aaaa1111' }); await send({ k: 'end', id: 'vid-1', e: 'click', at: 'feed', v: 'aaaa1111' });
// none of these count: not live, nobody's (ours), made up, a bot, another site, no browser id
await v('acme-off', 'view', 'cccc3333'); await v('ksa', 'view', 'cccc3333'); await v('nope', 'view', 'cccc3333'); await v('acme-1', 'view', '');
await send({ k: 'ad', id: 'acme-1', e: 'view', v: 'cccc3333' }, { 'user-agent': 'Googlebot/2.1' }); await send({ k: 'ad', id: 'acme-1', e: 'view', v: 'cccc3333' }, { origin: 'https://evil.example' });
const a = await st.read('acme'), it = (k) => a.items.find((x) => x.key === k), n = (x) => [x.view, x.viewU, x.click, x.clickU];
assert.deepEqual(n(it('ad-acme-1')), [3, 2, 1, 1]); assert.deepEqual(n(it('end-vid-1')), [1, 1, 1, 1]); assert.deepEqual(n(it('ad-acme-off')), [0, 0, 0, 0]);
assert.deepEqual([it('ad-acme-1').play, it('ad-acme-1').playU, a.days.at(-1).i['ad-acme-1'].playU], [2, 1, 1]);
assert.equal(a.items.length, 3, 'only its own'); assert.equal(it('ad-acme-1').title, 'הבאנר של אקמי');
const d = a.days.at(-1).i['ad-acme-1']; assert.deepEqual([d.view, d.viewU, d.click, d.clickU], [3, 2, 1, 1]); assert.deepEqual(d.at, { home: 2, c_yaniv: 1 }); assert.deepEqual(d.src, { instagram: 2, direct: 1 });
assert.equal(a.plays[0].days['2026-01-02'], 7);
const b = await st.read('beta'); assert.deepEqual([b.items.length, ...n(b.items[0])], [1, 1, 1, 0, 0]);
assert.equal((await db.collection('analytics_days').get()).size, 1, 'nothing goes into the site statistics');
// the banner's link to the video: the first of its videos that is up, nothing when none is
const list = () => new Promise((done) => { const res = { set() { return res; }, setHeader() {}, getHeader() {}, removeHeader() {}, on() {}, status() { return res; }, json: done, end: done, send: done }; verseAds({ method: 'GET', query: { op: 'list' }, ip: '1.2.3.4', get: () => '', header: () => '', headers: {} }, res); });
const L = (await list()).ads; assert.deepEqual(['acme-1', 'beta-1', 'ksa'].map((x) => L.find((y) => y.id === x).video), ['vid-1', '', '']);
console.log('custstats: all good'); process.exit(0);
