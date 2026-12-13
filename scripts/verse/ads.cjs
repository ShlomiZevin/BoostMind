// The verse's sponsored banners ("ממומן" - techietech-api/ads.js, the site's verse/ads.js). One record per sponsor in
// Firestore `ads/<id>`, its pictures in the media bucket (ads/<id>/<name>-<hash>.jpg - a changed picture = a new address).
// The next sponsor = a new json here + `put`; no code, no deploy. Runs with his admin login (gcloud ADC).
//   node scripts/verse/ads.cjs put scripts/verse/ads/<id>.json   upload the pictures, write the record (live)
//   node scripts/verse/ads.cjs off <id> | on <id>                take it down / put it back
//   node scripts/verse/ads.cjs list                              what's up, where, and how many citizens took the coupon
// The home's notice board (verse/board.js, 2026-11-19) uses the same records: places ["board"], look "notice", one 3:2 picture = the whole notice
// (e.g. ads/police-night-guy.json); `off <id>` takes a notice down.
// A paying customer's banner (2026-12-13, Midrag first): customer: "<id in Backstage -> לקוחות>" - always shown (before the others), marked as
// paid by name, its data counted apart: Backstage -> לקוחות -> <customer> -> סטטיסטיקות. live: false = put it without showing it (then: on <id>).
// video: ["<video id>", ...] = a second link on a regular banner, "לסרטון", to the first of them that is up on the site (none up = no link).
// videoAt: { card: [x, y, w, h, <the picture's width>], wide: [...] } = that link sits inside the picture, where the picture leaves room for it.
// json: { id, sponsor, customer, video, live, href, alt, look: "strip" (a thin ~6.4:1 banner, optional), places: ["home", "c/<character>", "board"], order, wide: <file ~7:1 strip>, card: <file 3:1 for phones>,
//         coupon: { code, title, line, fine, logo: <file>, pic: <file> } } - file paths are relative to the json, or ~/...
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const admin = require('../../techietech-api/node_modules/firebase-admin');

admin.initializeApp({ projectId: 'boostmind-b052c' });
const db = admin.firestore(), bucket = admin.storage().bucket('shlomiverse-media');
const [, , cmd, arg] = process.argv;

async function upload(id, name, file) {
  const buf = fs.readFileSync(file), h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const ext = path.extname(file).toLowerCase(), dest = `ads/${id}/${name}-${h}${ext}`;
  await bucket.file(dest).save(buf, { contentType: { '.png': 'image/png', '.webp': 'image/webp' }[ext] || 'image/jpeg', metadata: { cacheControl: 'public, max-age=31536000' } });
  return `https://storage.googleapis.com/shlomiverse-media/${dest}`;
}

(async () => {
  if (cmd === 'put') {
    const j = JSON.parse(fs.readFileSync(arg, 'utf8')), dir = path.dirname(arg), at = (f) => (f.startsWith('~/') ? path.join(require('os').homedir(), f.slice(2)) : path.resolve(dir, f));
    if (!/^[a-z0-9-]+$/.test(j.id || '')) throw new Error('id: lowercase letters, digits, -');
    const rec = { sponsor: j.sponsor, href: j.href || '', alt: j.alt || '', places: j.places || ['home'], order: j.order || 0, look: j.look || '', customer: j.customer || '', video: [].concat(j.video || []), videoAt: j.videoAt || null, live: j.live !== false,
      wide: await upload(j.id, 'wide', at(j.wide)), card: await upload(j.id, 'card', at(j.card || j.wide)), t: admin.firestore.FieldValue.serverTimestamp() };
    if (rec.customer && !(await db.collection('customers').doc(rec.customer).get()).exists) throw new Error(`no customer "${rec.customer}" (node scripts/customers/customer.mjs list)`);
    if (j.coupon) {
      rec.coupon = { code: j.coupon.code, title: j.coupon.title || '', line: j.coupon.line || '', fine: j.coupon.fine || '',
        logo: j.coupon.logo ? await upload(j.id, 'logo', at(j.coupon.logo)) : '', pic: j.coupon.pic ? await upload(j.id, 'pic', at(j.coupon.pic)) : '' };
    }
    await db.collection('ads').doc(j.id).set(rec, { merge: true });
    console.log(!rec.live ? `ad ${j.id} is saved, not shown (on ${j.id} = show it)` : `ad ${j.id} is live on ${rec.places.join(', ')} (the site shows it within a minute)`);
  } else if (cmd === 'off' || cmd === 'on') {
    await db.collection('ads').doc(arg).update({ live: cmd === 'on' });
    console.log(`ad ${arg} ${cmd === 'on' ? 'is back' : 'is down'}`);
  } else if (cmd === 'list') {
    for (const d of (await db.collection('ads').get()).docs) {
      const a = d.data();
      console.log(`${d.id}  ${a.live ? 'LIVE' : 'off '}  ${a.sponsor}  on ${(a.places || []).join(', ')}  coupons taken: ${a.took || 0}`);
    }
  } else console.log('put <json> | off <id> | on <id> | list');
})().catch((e) => { console.error(e.message); process.exit(1); });
