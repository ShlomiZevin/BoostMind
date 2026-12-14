// העדג׳ים של עמי (shlomiverse.com/ami/) - Ami opens a betting line on the day's real news (his idea, 2026-12-14). No money, no
// bets taken: the site only "knows better".
// - The news: the same ynet / Maariv / Walla feeds ציפציפ reads (tz.js _headlines - free). Every 30 minutes at most, and only when
//   somebody is on the page (GET ?fresh=1), one Terra call gets the headlines Ami hasn't seen: it picks the ones that make a good
//   line, says what the market thinks and what Ami thinks, and settles open lines a headline has decided.
// - The numbers are code's, not the AI's: odds = 0.95 / probability (the bookie's margin), edge = Ami's probability x odds - 1,
//   the stake, his balance "in expectation" and in his pocket. So the maths on the page is always right - only Ami is wrong.
// - On a day of national pain (ציפציפ's silent day, or the check here) no line is opened and the page says so.
// Data: Firestore verseMeta/ami {lines, seen, at, lock, silent, log}. Key: VERSE_SITE_OPENAI_KEY. Money: DAY_USD a day, no more.
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const crypto = require('crypto');
const ag = require('./ai-guard');

const KEY = defineSecret('VERSE_SITE_OPENAI_KEY');
const MODEL = 'gpt-6.1-terra', PRICE = { in: 2, cached: 0.2, out: 12 };
const EVERY = 30 * 60e3, LOCK = 90e3, DAY_USD = 0.6, KEEP = 60, OPEN_MAX = 26;
const START = { paper: 412300, pocket: -8140 };   // where he stood when the site opened - by his own account
const CATS = ['פוליטיקה', 'כלכלה', 'ספורט', 'תרבות', 'טכנולוגיה', 'מזג אוויר', 'עולם'];

if (!admin.apps.length) admin.initializeApp();
const ref = () => admin.firestore().collection('verseMeta').doc('ami');
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const hash = (s) => crypto.createHash('md5').update(String(s)).digest('hex').slice(0, 10);
const num = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v) || 0)));
const il = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);

const RULES = `You run the desk of "העדג׳ים של עמי", the website of Ami, 46, an Israeli gambler. Ami is dead serious and sure he is a professional. He reads today's real news and sees only one thing in it: a line and an edge. The comedy is that he is serious - he never jokes, never winks, and his analysis of a news item is always about the odds and never about the news.
HOW HE TALKS: fast, spoken Israeli Hebrew, short sentences, a gambler's words: עדג׳, ליין, תוחלת, בנקר, אנדר, אובר, יחס, השוק, לתמחר, לקרוא אותו, הכסף החכם. "בתוחלת" he is always right. He never admits a loss: the reading was right, the result was wrong. He mentions Oren (אורן, his friend, who warns him and doesn't understand odds) or Ruhama (רוחמה, his wife, who must not know) at most once in a whole answer. Always write עדג׳ with ע. No emoji, no hashtags, no exclamation marks in a row, no slang explained.

1. BAD DAY, first: people killed or badly hurt in Israel today in a terror attack, rocket or missile fire or a disaster; a deadly attack on Israelis or Jews abroad; a national day of mourning. Then bad_day = true and lines = [], settle = [].
2. LINES - pick from NEW HEADLINES the ones that open a good line: aim for the number asked, never more; fewer only when the rest are forbidden or dull. Spread them: politics talk, economy, sport, culture, celebrities, tech, weather. The best are small concrete things people will see happen: what will be said or not said in a speech, whether a meeting is postponed, who is picked, a score, a price, a temperature, a rating, how long a minister stays in the studio. At least half should be about the petty human side of the story - the word somebody will say, who will be late, who will not shake whose hand, what will be blamed - a thing only a man looking for an edge would bet on, and still something the news will show.
   NEVER a line on: anyone's death, injury, illness or pregnancy; war, attacks, missiles, soldiers, hostages, casualties; crime and its victims, sexual offences, suicide; minors; a person's guilt or verdict; a couple's break-up; religion or origin; nothing a hurt family could read. Skip such headlines completely. Never state as fact anything the headline doesn't say, never hint that a real person did something wrong.
   For each line:
   - head: the headline's number. cat: one of the sections.
   - q: the bet, one clear yes / no question in Hebrew, up to 75 characters, that the next days' news can decide. With its deadline inside when natural ("עד יום חמישי").
   - short: the same thing in 2-4 words for the running ticker ("ריבית יורדת", "דרבי מעל 2.5").
   - due: the deadline in Hebrew, short ("הערב", "עד יום ראשון"). due_hours: hours from now until it can be decided, 3-168.
   - market: the real, sensible chance of YES in percent, 4-96 - an honest estimate.
   - pick: "yes" or "no" - the side Ami takes. In at least half of the lines the UNLIKELY side (the market gives it under 35%): that is where he thinks the money is. p: the chance Ami gives HIS side, 5-97 - always higher than the market gives it, and when he takes the unlikely side, wildly higher (the market says 15, Ami says 40).
   - why: Ami's reasoning, 1-2 short spoken sentences, up to 150 characters. It starts from a real detail of the headline and arrives at the edge with logic that sounds right for a second and is nonsense after two: he reads a person's face, turns a coincidence into a system, trusts a tiny sample, calls common sense "the public's money". Total confidence, said to a friend, never an explanation of the news. Not a pun. Every one opens differently.
   - banker: true for at most one line.
3. SETTLE - for each OPEN LINE that a headline now clearly decides: id, result "yes" or "no" by the facts only, head = the number of the deciding headline (in ALL HEADLINES), and say: Ami's words after it, up to 120 characters (he won = he told everyone; he lost = the reading was right, and here is why it doesn't count). Not clearly decided = leave it out. Never guess.`;

const S = (props) => ({ type: 'object', additionalProperties: false, required: Object.keys(props), properties: props });
const str = { type: 'string' }, int = { type: 'integer' }, bool = { type: 'boolean' };
const SCHEMA = S({ bad_day: bool,
  lines: { type: 'array', items: S({ head: int, cat: { type: 'string', enum: CATS }, q: str, short: str, due: str, due_hours: int, market: int, pick: { type: 'string', enum: ['yes', 'no'] }, p: int, why: str, banker: bool }) },
  settle: { type: 'array', items: S({ id: str, result: { type: 'string', enum: ['yes', 'no'] }, head: int, say: str }) } });

async function ask(key, input) {
  const r = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, instructions: RULES, input, reasoning: { effort: 'low' }, max_output_tokens: 6000, store: false,
      prompt_cache_key: 'ami-desk', text: { format: { type: 'json_schema', name: 'desk', strict: true, schema: SCHEMA } } }),
    signal: AbortSignal.timeout(80000) });
  const j = await r.json();
  if (!r.ok) throw new Error(`openai ${r.status} ${j.error?.message || ''}`);
  const u = j.usage || {}, c = u.input_tokens_details?.cached_tokens || 0;
  const usd = ((u.input_tokens - c) * PRICE.in + c * PRICE.cached + u.output_tokens * PRICE.out) / 1e6;
  return { usd, out: JSON.parse((j.output || []).flatMap((o) => o.content || []).find((x) => x.type === 'output_text')?.text || '{}') };
}

// the numbers of one line: the bookie's odds on both sides, Ami's edge on his, the stake (a banker = a lot)
function price(x) {
  const m = num(x.market, 4, 96) / 100, odd = (p) => Math.max(1.02, Math.round((0.95 / p) * 100) / 100);
  const yes = odd(m), no = odd(1 - m), o = x.pick === 'yes' ? yes : no;
  let p = num(x.p, 5, 97) / 100;
  if (p * o - 1 < 0.02) p = Math.min(0.99, Math.ceil((1.04 / o) * 100) / 100);   // Ami never sees a line without an edge
  const edge = Math.round((p * o - 1) * 1000) / 10;
  const stake = x.banker ? 1500 : num(edge / 12, 1, 8) * 100;
  return { yes, no, p: Math.round(p * 100), edge, stake };
}

async function run(key, d, { max = 4 } = {}) {
  const now = Date.now(), heads = await require('./tz')._headlines(20, 6, 90);
  const seen = new Set(d.seen || []), titles = new Set();
  const all = heads.filter((h) => !titles.has(h.title) && titles.add(h.title)).slice(0, 80);
  const fresh = all.map((h, i) => ({ h, i })).filter(({ h }) => !seen.has(hash(h.url)));
  const lines = (d.lines || []).slice(), open = lines.filter((l) => l.status === 'open');
  // a line nobody can decide any more: two days past its deadline
  for (const l of open) if (now > l.dueAt + 48 * 3600e3) { l.status = 'void'; l.done = now; }
  const live = open.filter((l) => l.status === 'open');
  const want = Math.min(live.length < 8 ? Math.max(max, 10 - live.length) : max, Math.max(0, OPEN_MAX - live.length));
  if (!fresh.length) return { lines, seen: d.seen || [], usd: 0, made: 0 };
  const { out, usd } = await ask(key, [{ role: 'user', content: `Now: ${il(now)} (Israel). At most ${want} lines.\n\nNEW HEADLINES:\n${fresh.map(({ h, i }) => `${i}. [${h.src}] ${h.title}${h.desc ? ' - ' + clip(h.desc, 140) : ''}`).join('\n')}\n\nALL HEADLINES (for settling):\n${all.map((h, i) => `${i}. ${h.title}`).join('\n')}\n\nOPEN LINES:\n${live.map((l) => `${l.id} | opened ${il(l.t)} | ${l.q} | due ${l.due} | Ami took ${l.pick}`).join('\n') || '(none)'}` }]);
  const nextSeen = [...all.map((h) => hash(h.url)), ...(d.seen || [])].filter((x, i, a) => a.indexOf(x) === i).slice(0, 400);
  if (out.bad_day) return { lines, seen: nextSeen, usd, made: 0, bad: true };
  for (const s of out.settle || []) {
    const l = live.find((x) => x.id === s.id), h = all[s.head];
    if (!l || !h) continue;
    Object.assign(l, { status: s.result === l.pick ? 'won' : 'lost', result: s.result, done: now, say: clip(s.say, 180), by: { title: h.title, url: h.url, src: h.src } });
  }
  let made = 0;
  for (const x of out.lines || []) {
    const h = all[x.head];
    if (!h || made >= want || !clip(x.q, 110) || seen.has(hash(h.url)) || lines.some((l) => l.url === h.url)) continue;
    lines.unshift({ id: hash(h.url + now), t: now, src: h.src.split(' ')[0], title: h.title, url: h.url, cat: x.cat, q: clip(x.q, 110), short: clip(x.short, 32), due: clip(x.due, 30),
      dueAt: now + num(x.due_hours, 3, 168) * 3600e3, pick: x.pick, why: clip(x.why, 220), banker: !!x.banker, status: 'open', ...price(x) });
    made++;
  }
  const keepOpen = lines.filter((l) => l.status === 'open'), past = lines.filter((l) => l.status !== 'open').sort((a, b) => b.done - a.done).slice(0, KEEP - Math.min(keepOpen.length, OPEN_MAX));
  return { lines: [...keepOpen, ...past], seen: nextSeen, usd, made };
}

// the books survive a line that fell off the list: every settled line is added once to the totals
function totals(d, lines) {
  const t = { paper: 0, pocket: 0, won: 0, lost: 0, ...(d.total || {}) };
  for (const l of lines) {
    if (!l.paper) { l.paper = true; t.paper += Math.round(l.stake * l.edge / 100); }
    if (!l.booked && (l.status === 'won' || l.status === 'lost')) {
      l.booked = true; t[l.status]++;
      t.pocket += l.status === 'won' ? Math.round(l.stake * ((l.pick === 'yes' ? l.yes : l.no) - 1)) : -l.stake;
    }
  }
  return t;
}

const view = (d, now = Date.now()) => {
  const t = d.total || {};
  return { at: d.at || 0, stale: now - (d.at || 0) > EVERY, silent: d.silent === ag.dayIL(), paper: START.paper + (t.paper || 0), pocket: START.pocket + (t.pocket || 0), won: t.won || 0, lost: t.lost || 0,
    lines: (d.lines || []).map(({ booked, paper, ...l }) => l) };
};

async function fresh(key) {
  const now = Date.now(), today = ag.dayIL();
  const d = await admin.firestore().runTransaction(async (tx) => {   // one run at a time, and never sooner than EVERY
    const x = (await tx.get(ref())).data() || {};
    if (now - (x.at || 0) < EVERY || now - (x.lock || 0) < LOCK) return { ...x, busy: true };
    tx.set(ref(), { lock: now }, { merge: true });
    return x;
  });
  if (d.busy) return d;
  const tz = (await admin.firestore().collection('verseMeta').doc('tz').get()).data() || {};
  if (tz.silent === today || d.silent === today) { const up = { silent: today, at: now, lock: 0 }; await ref().set(up, { merge: true }); return { ...d, ...up }; }
  if (await ag.overBudget('ami', DAY_USD)) { await ref().set({ at: now, lock: 0 }, { merge: true }); return { ...d, at: now }; }
  try {
    const r = await run(key, d), total = totals(d, r.lines);
    await ag.spend('ami', r.usd);
    const up = { lines: r.lines, seen: r.seen, total, at: now, lock: 0, silent: r.bad ? today : null, log: [{ t: now, usd: Math.round(r.usd * 1e5) / 1e5, made: r.made }, ...(d.log || [])].slice(0, 60) };
    await ref().set(up, { merge: true });
    return { ...d, ...up };
  } catch (e) {
    console.error('verseAmi run', e.message);
    await ref().set({ at: now - EVERY + 5 * 60e3, lock: 0 }, { merge: true });   // try again in five minutes
    return d;
  }
}

// GET /ami/api -> the page's data (the CDN keeps it a minute); ?fresh=1 -> looks at the news first when it's time
const verseAmi = onRequest({ region: 'europe-west1', secrets: [KEY], memory: '256MiB', timeoutSeconds: 120, maxInstances: 5, concurrency: 40 }, async (req, res) => {
  if (req.method !== 'GET') return res.status(405).end();
  try {
    if (req.query.fresh) { res.set('Cache-Control', 'no-store'); return res.json(view(await fresh(KEY.value()))); }
    res.set('Cache-Control', 'public, max-age=20, s-maxage=60');
    return res.json(view((await ref().get()).data() || {}));
  } catch (e) { console.error('verseAmi', e.message); return res.status(500).json({ error: 'oops' }); }
});

module.exports = { verseAmi, _run: run, _price: price, _totals: totals, _view: view };
