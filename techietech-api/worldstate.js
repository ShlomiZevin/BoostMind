// What the residents' world knows of the real world (his ask 2026-12-09, after Yotam named a party that no longer runs and talked as
// if the elections hadn't happened - "again a current-affairs question that doesn't get an up-to-date answer"). The models' memory
// of the world is months old, and news alone loses what doesn't change (who is prime minister makes no headline for weeks). So:
//   Israel now  the standing picture of Israel (his call: Israel only - most conversations are about it; anything grand elsewhere
//               reaches the headlines): who leads, the government (or where forming one stands), the last elections and the
//               parties as they are now, every security front, the shekel. Built only from free structured sources - Wikidata (who
//               holds which office, since when; finds the current election / Knesset / government / fronts by itself), Hebrew
//               Wikipedia (those pages), the Bank of Israel (rates) - and Terra summarizes them, only when a source changed.
//   The news    the last day's headlines (the same ynet / Walla / Maariv feeds ציפציפ reads, tz.js) - culture, sport, the world,
//               what moved today. No AI.
// The chat's director (wiki-deep.js) and the guide (wiki.js) read both as BACKGROUND - never what a resident knows: whether they
// know it, care or what they think is theirs, in their own voice (his words: "the fact that it has it doesn't mean the character
// will know or have an opinion").
// The switch (his ask: "easily switched off"): verseMeta/world.on - Backstage → שיחות → "העולם האמיתי". Off = the chat gets
// nothing and the hourly job does nothing (no cost).
// Data: Firestore verseMeta/world {on, israel: {text, built, checked, hash, cost}, news: {lines, at}, note (his corrections), log}.
const admin = require('firebase-admin');
const crypto = require('crypto');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { defineSecret } = require('firebase-functions/params');

const OPENAI = defineSecret('WIKI_OPENAI_KEY');   // the chat's own key (Backstage → הוצאות counts it as the chat)
const MODEL = 'gpt-6.1-terra', PRICE = { in: 2, cached: 0.2, out: 12 };
const TZ = 'Asia/Jerusalem';
const UA = { 'user-agent': 'ShlomiverseWorldState/1.0 (https://shlomiverse.com)' };
const CHECK_EVERY = 6 * 3600e3;   // the sources are looked at every 6 hours; Terra writes only when one of them changed
const db = () => admin.firestore();
const ref = () => db().collection('verseMeta').doc('world');
const day = (d = new Date()) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
const dayHe = (d = new Date()) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
const hmHe = (t) => new Intl.DateTimeFormat('he-IL', { timeZone: TZ, day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
const hm = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(t);
const clip = (s, n) => String(s ?? '').slice(0, n);

// ---------- the sources ----------
async function sparql(q) {
  const r = await fetch('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), { headers: { ...UA, accept: 'application/sparql-results+json' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('wikidata ' + r.status);
  return (await r.json()).results.bindings;
}
const HE = (v) => `?a schema:about ${v} ; schema:isPartOf <https://he.wikipedia.org/> ; schema:name ?t .`;
// who holds the offices of Israel now (an open "position held" with a start date); the many Knesset members, deputies, judges and
// ambassadors left out - the Knesset's own page lists the factions
const OFFICE = /minister|prime|president|speaker|chief of the general staff|mossad|shin bet|security agency|attorney general|governor of the bank|opposition|police/i;
const NOT_OFFICE = /deputy|ambassador|justice of the supreme|director general|director-general|secretary|committee/i;
async function offices() {
  const rows = await sparql(`SELECT ?posLabel ?pLabel ?start WHERE { ?pos wdt:P1001 wd:Q801 . ?p p:P39 ?st . ?st ps:P39 ?pos ; pq:P580 ?start .
    FILTER NOT EXISTS { ?st pq:P582 ?e } FILTER(?start > "2010-01-01"^^xsd:dateTime)
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en,he". } }`);
  const head = await sparql(`SELECT ?k ?vLabel WHERE { VALUES ?k {wdt:P6 wdt:P35} wd:Q801 ?k ?v . SERVICE wikibase:label { bd:serviceParam wikibase:language "he,en". } }`);
  return [...head.map((b) => `${b.k.value.endsWith('P6') ? 'Head of government' : 'Head of state'}: ${b.vLabel.value}`),
    ...rows.filter((b) => OFFICE.test(b.posLabel.value) && !NOT_OFFICE.test(b.posLabel.value))
      .map((b) => `${b.posLabel.value}: ${b.pLabel.value} (since ${b.start.value.slice(0, 10)})`).sort()];
}
// the pages that hold the picture, found by Wikidata (never a fixed title - the next election / Knesset / government is found the same way)
async function pages() {
  const one = async (q) => (await sparql(q).catch(() => [])).map((b) => b.t.value);
  const [election, knesset, cabinet, fronts] = await Promise.all([
    one(`SELECT ?t WHERE { ?e wdt:P31 wd:Q24659965 ; wdt:P585 ?d . ${HE('?e')} FILTER(?d <= NOW()) } ORDER BY DESC(?d) LIMIT 1`),
    one(`SELECT ?t WHERE { ?e wdt:P31 wd:Q15238777 ; wdt:P580 ?s . ${HE('?e')} FILTER(STRSTARTS(?t, "הכנסת ה")) } ORDER BY DESC(?s) LIMIT 1`),
    one(`SELECT ?t WHERE { ?e wdt:P31 wd:Q2578249 . OPTIONAL { ?e wdt:P571 ?s } OPTIONAL { ?e wdt:P580 ?s } ${HE('?e')} FILTER(STRSTARTS(?t, "ממשלת ישראל")) } ORDER BY DESC(?s) LIMIT 1`),
    one(`SELECT DISTINCT ?t WHERE { ?e wdt:P710|wdt:P17 wd:Q801 ; wdt:P580 ?s . ?e wdt:P31/wdt:P279* wd:Q350604 . FILTER NOT EXISTS { ?e wdt:P582 ?x }
      FILTER(?s > "2023-01-01"^^xsd:dateTime) ${HE('?e')} } ORDER BY DESC(?s) LIMIT 8`),
  ]);
  const want = [...election.map((t) => [t, 3000]), ...knesset.map((t) => [t, 8000]), ...cabinet.map((t) => [t, 6000]), ...fronts.map((t) => [t, 1500])];
  // the election's results table and "after the elections" (the coalition story) - the plain text drops tables and stops long
  // before them (2026-12-09: 6 parties' seats were missing), so these two sections come as their own wikitext, found by name
  const parts = election.length ? await electionParts(election[0]).catch(() => []) : [];
  return [...parts, ...await Promise.all(want.map(async ([title, max]) => {
    const u = 'https://he.wikipedia.org/w/api.php?action=query&prop=extracts|revisions&rvprop=ids|timestamp&explaintext=1&redirects=1&format=json'
      + (max <= 1500 ? '&exintro=1' : '') + '&titles=' + encodeURIComponent(title);
    const p = Object.values((await (await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) })).json()).query.pages)[0] || {};
    return { title, rev: p.revisions?.[0]?.revid || 0, edited: p.revisions?.[0]?.timestamp || '', text: clip((p.extract || '').replace(/\n{3,}/g, '\n\n'), max) };
  }))];
}
async function electionParts(title) {
  const api = (q) => fetch('https://he.wikipedia.org/w/api.php?format=json&action=parse&redirects=1&page=' + encodeURIComponent(title) + q, { headers: UA, signal: AbortSignal.timeout(20000) }).then((r) => r.json());
  const secs = (await api('&prop=sections|revid')).parse || {};
  const pick = (secs.sections || []).filter((s) => ['תוצאות', 'לאחר הבחירות'].includes(String(s.line).trim()));
  return Promise.all(pick.map(async (s) => {
    const w = String((await api('&prop=wikitext&section=' + s.index)).parse?.wikitext?.['*'] || '')
      .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '').replace(/\{\{הערה\|[^{}]*(\{\{[^{}]*\}\}[^{}]*)*\}\}/g, '').replace(/\n{3,}/g, '\n\n');
    return { title: `${title} - ${s.line}`, rev: secs.revid || 0, edited: '', text: clip(w, 9000) };
  }));
}
async function rates() {
  const j = await (await fetch('https://boi.org.il/PublicApi/GetExchangeRates?asJson=true', { headers: UA, signal: AbortSignal.timeout(15000) })).json();
  const r = Object.fromEntries((j.exchangeRates || []).map((x) => [x.key, x]));
  return ['USD', 'EUR'].filter((k) => r[k]).map((k) => `${k} = ${r[k].currentExchangeRate} ₪ (Bank of Israel, ${String(r[k].lastUpdate).slice(0, 10)})`);
}

// ---------- the page ----------
const WRITE = (today, note) => `Today is ${today}. Write "Israel now": the standing picture of Israel that a well-informed Israeli has in their head. It is background for the residents of a comedy world who live in Israel, so nothing they say about the real Israel is wrong by accident.
Only from the sources below (Wikidata, Hebrew Wikipedia, the Bank of Israel, today's headlines) - never from your own memory, which is months old. Where they disagree, the newer wins; an office holder listed with an old start date may be stale data - the Wikipedia pages and the headlines win over it.
Cover:
- Who leads: the prime minister, the president, the key ministers (defense, finance, foreign, justice, national security), the Knesset speaker, the opposition leader, the Chief of Staff, the heads of the Mossad and the Shin Bet, the attorney general, the governor of the Bank of Israel. If a new government is being formed now, say exactly where that stands: the transitional government, who was tasked, with whom they negotiate.
- The last elections: the date, the results - EVERY party that entered the Knesset with its seats (none left out), the parties as they are now and who leads each. The next elections.
- Security: every front - active or over, since when, where it stands now.
- Money: the dollar and the euro in shekels.
Short factual lines under headings. No opinions, no jokes. What the sources don't say, leave out - silently: never write where a fact comes from or what a source doesn't say ("לפי המקורות", "לפי כותרות הבוקר", "אינו מופיע") - just the facts, as true statements. Write it in HEBREW - plain Israeli Hebrew, the way a news summary says it (the residents talk Hebrew; an English page would pull them towards English - his rule 2026-12-09). Headings as "## ", lines starting with "- ". At most 650 words.${note ? `\nThe owner's corrections - true unless a source clearly shows it changed since:\n${note}` : ''}`;

async function build(key, { force = false, by = 'schedule' } = {}) {
  const was = (await ref().get()).data() || {};
  const [off, pg, fx, news] = await Promise.all([offices(), pages(), rates().catch(() => []), require('./tz')._headlines(24, 4, 60).catch(() => [])]);
  const hash = crypto.createHash('md5').update(JSON.stringify([off, pg.map((p) => [p.title, p.rev]), fx.map((x) => x.replace(/ \(.*$/, '').replace(/(\d+\.\d)\d+/, '$1')), was.note || ''])).digest('hex');
  const israel = was.israel || {};
  if (!force && israel.hash === hash && israel.text) {
    await ref().set({ israel: { ...israel, checked: Date.now() } }, { merge: true });
    return { ok: true, same: true };
  }
  const input = `# Wikidata - who holds the offices of Israel (open terms)\n${off.join('\n')}\n\n# The Bank of Israel\n${fx.join('\n') || '(no answer)'}\n\n`
    + pg.map((p) => `# Hebrew Wikipedia: ${p.title} (last edited ${p.edited.slice(0, 10)})\n${p.text}`).join('\n\n')
    + `\n\n# Today's headlines (Israeli news sites)\n${news.map((n) => `- ${hm(n.when)} | ${n.src} | ${n.title}`).join('\n')}`;
  const res = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, instructions: WRITE(day(), was.note || ''), input, reasoning: { effort: 'low' }, max_output_tokens: 4000, store: false }),
    signal: AbortSignal.timeout(240000),
  });
  if (!res.ok) throw new Error(`israel now ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  const text = (j.output || []).filter((o) => o.type === 'message').flatMap((o) => o.content).filter((c) => c.type === 'output_text').map((c) => c.text).join('').trim().replace(/^#\s[^\n]*\n+/, '');   // (its own title line - the block has one)
  if (text.length < 300) throw new Error('israel now: too short');
  const u = j.usage || {}, cached = u.input_tokens_details?.cached_tokens || 0;
  const cost = ((u.input_tokens - cached) * PRICE.in + cached * PRICE.cached + u.output_tokens * PRICE.out) / 1e6;
  const now = Date.now();
  await ref().set({ israel: { text: clip(text, 9000), built: now, checked: now, hash, cost, sources: pg.map((p) => p.title) },
    log: [{ t: now, by, cost }, ...(was.log || [])].slice(0, 40) }, { merge: true });
  memo = null;
  return { ok: true, cost, sources: pg.map((p) => p.title) };
}
async function refreshNews() {
  const news = await require('./tz')._headlines(24, 4, 60).catch(() => []);
  if (!news.length) return 0;
  const seen = new Set();
  news.splice(0, news.length, ...news.filter((n) => !seen.has(n.title) && seen.add(n.title)));   // (one story in two sections of a site)
  await ref().set({ news: { lines: news.slice(0, 45).map((n) => ({ t: n.when, src: n.src, title: clip(n.title, 200) })), at: Date.now() } }, { merge: true });
  memo = null;
  return news.length;
}

// the hourly job: the news every hour; Israel's sources every 6 hours (Terra only when one changed). Off = nothing.
const verseWorld = onSchedule({ schedule: '10 * * * *', timeZone: TZ, region: 'europe-west1', secrets: [OPENAI], memory: '512MiB', timeoutSeconds: 300 }, async () => {
  const w = (await ref().get()).data() || {};
  if (w.on === false) return;
  await refreshNews();
  if (w.force || !w.israel || Date.now() - (w.israel.checked || 0) > CHECK_EVERY) {
    await build(OPENAI.value(), { force: !!w.force, by: w.force ? 'shlomi' : 'schedule' }).catch((e) => console.error('verseWorld israel', e.message));
    if (w.force) await ref().set({ force: false }, { merge: true });
  }
});

// the block the chat reads (10 minutes in memory); '' when switched off or empty
let memo = null;
async function text() {
  if (memo && Date.now() - memo.at < 10 * 60e3) return memo.text;
  const w = (await ref().get().catch(() => null))?.data() || {};
  let t = '';
  if (w.on !== false) {
    // (Hebrew, his rule 2026-12-09: the chat is Hebrew - an English block would pull the residents towards English)
    if (w.israel?.text) t += `### ישראל עכשיו (נבדק ${dayHe(new Date(w.israel.checked || w.israel.built))})\n${w.israel.text}\n`;
    if (w.note) t += `\n### תיקונים\n${w.note}\n`;
    if (w.news?.lines?.length) t += `\n### החדשות - כותרות אתרי החדשות ב-24 השעות האחרונות, מהחדש לישן\n${w.news.lines.map((n) => `- ${hmHe(n.t)} · ${n.title}`).join('\n')}\n`;
  }
  memo = { at: Date.now(), text: t.trim() };
  return memo.text;
}

// Backstage: see it, switch it on / off, his corrections, rebuild at the next hour
async function owner(op, b) {
  if (op === 'world') return { world: (await ref().get()).data() || { on: true } };
  if (op === 'worldOn') { await ref().set({ on: b.on !== false }, { merge: true }); memo = null; return { ok: true, on: b.on !== false }; }
  if (op === 'worldNote') { await ref().set({ note: clip(String(b.note || '').trim(), 3000), force: true }, { merge: true }); memo = null; return { ok: true }; }
  if (op === 'worldForce') { await ref().set({ force: true }, { merge: true }); return { ok: true }; }
  return null;
}

module.exports = { verseWorld, build, refreshNews, text, owner };
