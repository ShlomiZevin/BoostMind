// The hottest residents right now (his ask 2026-12-14, for the collab page's "מי גר כאן": faces, a name, a short line, a few -
// always the hottest). Nothing is picked by hand: what visitors did in the last 7 days (analytics_days) decides.
//   GET -> { list: [{ id, name, line, img }], residents, videos, games }   no visitor numbers go out, only the order
// Names, lines and portraits come from the composed content (wiki.json), so a changed portrait or tagline follows by itself.
const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

const DATA = 'https://storage.googleapis.com/shlomiverse-media/wiki/data/wiki.json';
const CORS = [/^https:\/\/boostmind-b052c(--[\w-]+)?\.web\.app$/, /^https:\/\/(www\.)?shlomiverse\.com$/, /^http:\/\/localhost(:\d+)?$/];
const DAYS = 7, HOW_MANY = 6, KEEP = 3600e3;
// impressions of real people: this list stands on a page for brands, which shows only residents who are his own invention
const REAL = new Set(['feiglin', 'bennett', 'eisenkot', 'mordechai-david', 'yinon-magal', 'yoram-shaftel', 'yotam-zamri', 'lior-slime', 'yuval', 'omer-koli', 'oded', 'naor-zion', 'alex-daniel']);
// residents he keeps off the brands' page (2026-12-14)
const NOT_HERE = new Set(['night-guy', 'demokratovich']);
// what each action says about interest: opening their page or a chat is a choice, a video in the feed less so
const ON_CHARACTER = { character: 3, chat_open: 3, follow: 10, wall: 5 };
const ON_VIDEO = { video: 1, feed: 1, share: 5, like: 5, comment: 5, download: 5, sticker_create: 5 };

// days = the analytics_days records, w = wiki.json -> the residents, hottest first
function rank(days, w) {
  const who = new Map(w.characters.filter((c) => c.img && !REAL.has(c.id) && !NOT_HERE.has(c.id)).map((c) => [c.id, c]));
  const cast = new Map(w.videos.map((v) => [v.id, (v.cast || [])]));
  const score = {};
  const add = (id, n) => { if (who.has(id)) score[id] = (score[id] || 0) + n; };
  for (const d of days) for (const [k, n] of Object.entries(d.n || {})) {
    const i = k.indexOf('|');
    if (i < 0 || !(n > 0)) continue;
    const e = k.slice(0, i), x = k.slice(i + 1);
    if (ON_CHARACTER[e]) add(x, n * ON_CHARACTER[e]);
    else if (ON_VIDEO[e] && cast.has(x)) { const c = cast.get(x); c.forEach((id) => add(id, n * ON_VIDEO[e] / c.length)); }   // a team sketch is shared between its people
  }
  return [...who.values()].map((c) => ({ c, s: score[c.id] || 0 })).sort((a, b) => b.s - a.s);
}

// the short name under a face: the record's own shortest name that starts the same, when the full one is long
function shortName(c) {
  if (c.name.length <= 14) return c.name;
  const w = c.name.split(' ');
  if (/^(ד״ר|פרופ׳)$/.test(w[0])) return w[0] + ' ' + w[1].split('־').slice(0, 2).join('־');   // ד״ר נעמי־ציפורה
  const first = c.name.split(/[ ־]/)[0];
  const aka = (c.aka || []).filter((a) => a.length >= 3 && a.length <= 14 && a.startsWith(first)).sort((a, b) => b.length - a.length)[0];
  return aka || c.name;
}

let kept = null, at = 0;
async function hot() {
  if (kept && Date.now() - at < KEEP) return kept;
  const [w, q] = await Promise.all([
    fetch(DATA).then((r) => { if (!r.ok) throw new Error('wiki.json ' + r.status); return r.json(); }),
    admin.firestore().collection('analytics_days').orderBy('d', 'desc').limit(DAYS).get(),
  ]);
  kept = {
    list: rank(q.docs.map((d) => d.data()), w).slice(0, HOW_MANY).map(({ c }) => ({ id: c.id, name: shortName(c), line: c.tagline || '', img: c.img })),
    residents: w.characters.length, videos: w.videos.length, games: (w.games || []).length,
  };
  at = Date.now();
  return kept;
}

exports.verseHot = onRequest({ region: 'europe-west1', cors: CORS, maxInstances: 2, concurrency: 80, memory: '256MiB', timeoutSeconds: 20 }, async (req, res) => {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    res.set('Cache-Control', 'public, max-age=600').json(await hot());
  } catch (e) {
    console.error('verseHot', e.message);
    if (kept) return res.json(kept);   // yesterday's order is better than none
    res.status(503).json({ error: 'later' });
  }
});
exports._hot = { rank, shortName };
