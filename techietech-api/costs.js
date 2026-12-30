// Backstage -> הוצאות: what the AI costs him, asked from the providers themselves (his ask, 2026-11-06: "I don't want to
// start tracking ourselves - it's a lot of work and less accurate than just asking the API key how much did you spend").
//
//   OpenAI      one project "Shlomiverse" with a key per area (studio, chat, site, design + Mind's own), "Plaxzy" its own;
//               the organization's Costs API (admin key) by key and line item -> dollars per day, per area, per kind
//               (images / text / audio / transcription). The old shared keys (Trader project: "Shlomi-Verse", "Plaxzy")
//               stay in the history under their area.
//   EvoLink     Piko's videos (piko.js): each finished job's cost as EvoLink reported it, per client, + the balance left
//               (prepaid credits - he tops up by hand, so the balance is what he watches)
//   ElevenLabs  credits per day by product (music, voices, sound effects...) and per API key, + the plan (credits only:
//               a monthly price for a pile of credits - no invented price per credit).
// Asked at most once an hour (owner/costs keeps the last answer); `fresh` asks again.
const admin = require('firebase-admin');
const { defineSecret } = require('firebase-functions/params');
const { onSchedule } = require('firebase-functions/v2/scheduler');

if (!admin.apps.length) admin.initializeApp();

const OPENAI_ADMIN = defineSecret('OPENAI_ADMIN_KEY');
const ELEVEN = defineSecret('ELEVENLABS_ADMIN_KEY');
// Anthropic's own bill (2026-11-21, his OK: "you do everything as admin on prod"): the admin key reads the organization's cost report;
// the Shlomiverse's key (the chain's) is only read to find its id there by its last characters - neither is ever logged
const AN_ADMIN = defineSecret('ANTHROPIC_ADMIN_KEY'), AN_VERSE = defineSecret('VERSE_ANTHROPIC_KEY');
const SECRETS = [OPENAI_ADMIN, ELEVEN, defineSecret('EVOLINK_API_KEY'), AN_ADMIN, AN_VERSE];
const DAYS = 90;
const HOUR = 3600e3;

// which area a key belongs to - by its project and name (new keys: name them <area>, or shlomiverse-<area>)
const AREAS = {
  syncs: 'Syncs', garden: 'הגינה', sessions: 'סשנים (בדיקות)', unassigned: 'לא משויך', studio: 'סטודיו', piko: 'פיקו', chat: 'צ\'אט', site: 'אתר', design: 'עיצוב וסשנים', 'shlomiverse-old': 'מפתח משותף ישן', mind: 'המוח', tziftzif: 'ציפציפ', charadot: 'ח24 (חרדות)', plaxzy: 'Plaxzy',
};
function areaOf(project, name) {
  const p = String(project || '').toLowerCase(), n = String(name || '').toLowerCase();
  if (p.includes('plaxzy') || n.includes('plaxzy')) return { group: 'plaxzy', area: p.includes('plaxzy') ? n.replace(/^plaxzy-?/, '') || 'plaxzy' : 'plaxzy' };
  if (n === 'mind') return { group: 'mind', area: 'mind' };
  if (p === 'shlomiverse') return { group: 'shlomiverse', area: n.replace(/^shlomiverse-/, '') };
  if (n.replace(/[^a-z]/g, '') === 'shlomiverse') return { group: 'shlomiverse', area: 'shlomiverse-old' };
  return null;   // Aspect, clients' keys... not his verse's
}
const kindOf = (item) => {
  const s = String(item || '').toLowerCase();
  if (/image/.test(s)) return 'images';
  if (/transcri|whisper/.test(s)) return 'transcription';
  if (/tts|audio|speech|realtime/.test(s)) return 'audio';
  if (/moderation/.test(s)) return 'moderation';
  return 'text';
};
const dayOf = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

async function openai(key) {
  const get = async (u) => {
    const r = await fetch('https://api.openai.com/v1/organization' + u, { headers: { authorization: 'Bearer ' + key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`openai ${u.split('?')[0]}: ${j.error?.message || r.status}`);
    return j;
  };
  const projects = (await get('/projects?limit=100&include_archived=true')).data;
  const keys = {};   // key id -> {project, name}
  await Promise.all(projects.map(async (p) => {
    const ks = (await get(`/projects/${p.id}/api_keys?limit=100`)).data;
    for (const k of ks) keys[k.id] = { project: p.name, name: k.name || k.owner?.service_account?.name || k.owner?.user?.name || '' };
  }));
  const pname = Object.fromEntries(projects.map((p) => [p.id, p.name]));
  const rows = [];
  let page = '';
  const start = Math.floor(Date.now() / 1000) - DAYS * 86400;
  for (let i = 0; i < 20; i++) {
    const j = await get(`/costs?start_time=${start}&bucket_width=1d&limit=180&group_by=project_id&group_by=api_key_id&group_by=line_item${page ? '&page=' + page : ''}`);
    for (const b of j.data) for (const r of b.results || []) {
      const k = keys[r.api_key_id] || { project: pname[r.project_id] || r.project_id, name: '' };
      const a = areaOf(k.project, k.name);
      if (!a || !r.amount?.value) continue;
      rows.push({ d: dayOf(b.start_time), src: 'openai', ...a, kind: kindOf(r.line_item), usd: r.amount.value });
    }
    if (!j.has_more) break;
    page = j.next_page;
  }
  return rows;
}

// Syncs (his ask 2026-11-20: its own line, counted exactly once): meeting-fn.js keeps each meeting's spend in syncsCost/<id> (absolute,
// rewritten after every round). Meetings call OpenAI on the chat's key (WIKI_OPENAI_KEY), so OpenAI already reports that part under
// "chat": it is MOVED from chat to Syncs (a minus row on chat, a plus row on Syncs - the day's total doesn't change). The Anthropic
// part (Sonnet: the organizer, the director, the title) is in no provider report we read, so it is ADDED (src 'anthropic').
// Meetings saved before the split (2026-11-20 evening) only have a total: src 'ledger', area syncs (kind text) - part of it
// (their Terra share) is also inside chat's line, and Backstage says so.
async function syncsRows(days) {
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const snap = await admin.firestore().collection('syncsCost').where('dUTC', '>=', from).get();
  const rows = [];
  for (const x of snap.docs.map((d) => d.data())) {
    const base = { d: x.dUTC, group: 'shlomiverse' };
    if (x.openai) rows.push({ ...base, src: 'openai', area: 'syncs', kind: 'text', usd: x.openai }, { ...base, src: 'openai', area: 'chat', kind: 'text', usd: -x.openai });
    if (x.anthropic) rows.push({ ...base, src: 'anthropic', area: 'syncs', kind: 'text', usd: x.anthropic });
    if (x.unsplit) rows.push({ ...base, src: 'ledger', area: 'syncs', kind: 'text', usd: x.unsplit });
  }
  return rows;
}
// Anthropic (his ask 2026-11-20: "everything should be collected, the director too"): no Anthropic report we can read (no admin key),
// so every Sonnet / Opus call is counted from our own records, each in exactly one place, on its feature's line (src 'anthropic'):
//   chat      chat_logs steps (model + usd per step) until ai-ledger.js started counting every answer (owner/aiLedger.chatFrom), then aiSpend
//   tziftzif  aiSpend (tz.js, per post - nothing was recorded before it)
//   garden    each visit's own usage (gardeners/*/visits) priced here
//   syncs     syncsRows above
// The OpenAI side of all of them is OpenAI's own report, per key - never added here.
const AN_PRICE = { opus: { in: 4, read: 0.2, write: 5, out: 20 }, sonnet: { in: 2, read: 0.1, write: 2.5, out: 10 } };   // $ / 1M (Claude Opus 5.5, Sonnet 5.5)
const anCost = (u) => { const P = /sonnet/.test(String(u.model || '')) ? AN_PRICE.sonnet : AN_PRICE.opus;
  return ((u.input_tokens || 0) * P.in + (u.cache_read_input_tokens || 0) * P.read + (u.cache_creation_input_tokens || 0) * P.write + (u.output_tokens || 0) * P.out) / 1e6; };
async function anthropicRows(days) {
  const db = admin.firestore(), fromMs = Date.now() - days * 864e5, from = new Date(fromMs).toISOString().slice(0, 10);
  const add = {}, put = (area, d, usd) => { if (usd > 0) { const k = area + '|' + d; add[k] = (add[k] || 0) + usd; } };
  const led = (await db.collection('owner').doc('aiLedger').get()).data() || {};
  // the chat before its ledger: chat_logs (the director runs on Sonnet since 2026-11-12)
  const chatTo = led.chatFrom || Date.now() + 6e4, chatFrom = Math.max(fromMs, Date.parse('2026-11-12T00:00:00Z'));
  if (chatTo > chatFrom) {
    const q = await db.collection('chat_logs').where('t', '>=', admin.firestore.Timestamp.fromMillis(chatFrom)).where('t', '<', admin.firestore.Timestamp.fromMillis(chatTo)).select('t', 'steps').get();
    for (const x of q.docs.map((d) => d.data())) for (const st of x.steps || []) if (/^claude/.test(String(st.model || ''))) put('chat', x.t.toDate().toISOString().slice(0, 10), st.usd || 0);
  }
  (await db.collection('aiSpend').where('d', '>=', from).get()).docs.forEach((d) => { const x = d.data(); for (const [area, v] of Object.entries(x)) if (v && typeof v === 'object') put(area, x.d, v.anthropic || 0); });
  // the garden doctor: Claude looks at each photo (garden.js keeps the usage on the visit)
  for (const g of (await db.collection('gardeners').select().get()).docs) {
    const vs = await g.ref.collection('visits').where('at', '>=', admin.firestore.Timestamp.fromMillis(fromMs)).select('at', 'usage').get();
    for (const v of vs.docs.map((d) => d.data())) if (v.usage && /^claude/.test(String(v.usage.model || '')) && v.at) put('garden', v.at.toDate().toISOString().slice(0, 10), anCost(v.usage));
  }
  return Object.entries(add).map(([k, usd]) => { const [area, d] = k.split('|'); return { d, src: 'anthropic', group: 'shlomiverse', area, kind: 'text', usd }; });
}
// Anthropic's bill for the Shlomiverse's key, per UTC day (the organization's cost report). It lags 4-24 h: a day counts as in once
// the report says it was refreshed after the day ended; such a day is kept in owner/anthropicBill (asked once), the later days are
// asked again on each refresh and stay estimates. {bill: {day: usd}, final: [days], refreshed}
const nextDay = (d) => new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);
async function anthropicBill(days) {
  const ref = admin.firestore().collection('owner').doc('anthropicBill'), was = (await ref.get()).data() || {};
  const final = { ...(was.final || {}) }, today = new Date().toISOString().slice(0, 10);
  let start = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  while (start < today && final[start] != null) start = nextDay(start);
  const H = { 'x-api-key': AN_ADMIN.value(), 'anthropic-version': '2023-06-01', 'anthropic-beta': 'analytics-usage-cost-2026-08-24' };
  const get = async (u) => {
    const r = await fetch('https://api.anthropic.com/v1/organizations' + u, { headers: H });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`anthropic ${u.split('?')[0]}: ${j.error?.message || r.status}`);
    return j;
  };
  const tail = String(AN_VERSE.value() || '').slice(-4);
  const key = tail && ((await get('/api_keys?limit=100')).data || []).find((k) => String(k.partial_key_hint || '').endsWith(tail));
  if (!key) throw new Error('anthropic: the Shlomiverse key is not in the organization');
  const bill = {}, models = {};
  let refreshed = '';
  const upTo = {};   // each day's window: when the report says it was last refreshed
  // at most 31 days a request: windows from the first day not in yet to tomorrow (usually one window - the finished days are kept)
  for (let w = start; w <= today; w = new Date(Date.parse(w + 'T00:00:00Z') + 31 * 864e5).toISOString().slice(0, 10)) {
  const end = new Date(Math.min(Date.parse(w + 'T00:00:00Z') + 31 * 864e5, Date.parse(nextDay(today) + 'T00:00:00Z'))).toISOString();
  let page = '';
  for (let i = 0; i < 20; i++) {
    const q = new URLSearchParams({ starting_at: w + 'T00:00:00Z', ending_at: end, time_bucket_width: '1d', limit: '1000', order_by: 'time' });
    q.append('group_by[]', 'api_key_id'); q.append('group_by[]', 'model');
    if (page) q.set('page', page);
    const j = await get('/analytics/cost?' + q);
    const rf = j.data_refreshed_at || '';
    if (rf > refreshed) refreshed = rf;
    for (let d = w; d < end.slice(0, 10); d = nextDay(d)) upTo[d] = rf;
    for (const row of j.data || []) {
      if ((row.group || {}).api_key_id !== key.id) continue;
      const d = String(row.starting_at || '').slice(0, 10), usd = Number((row.cost || {}).amount || 0) / 100;   // cents
      bill[d] = (bill[d] || 0) + usd;
      (models[d] ||= {})[row.group.model] = ((models[d] || {})[row.group.model] || 0) + usd;
    }
    if (!j.has_more || !j.next_page) break;
    page = j.next_page;
  }
  }
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  let changed = false;
  for (let d = start; d < today; d = nextDay(d)) if (upTo[d] && Date.parse(upTo[d]) >= Date.parse(nextDay(d) + 'T00:00:00Z')) { final[d] = r6(bill[d] || 0); changed = true; }
  if (changed) await ref.set({ final, models: { ...(was.models || {}), ...Object.fromEntries(Object.keys(final).filter((d) => models[d]).map((d) => [d, models[d]])) }, key: key.id, at: Date.now() }, { merge: true });
  return { bill: { ...Object.fromEntries(Object.entries(bill).map(([d, v]) => [d, r6(v)])), ...final }, final: Object.keys(final), refreshed };
}
// the Anthropic part of each feature's line, per day: on a day Anthropic's bill is in, the bill is the total - split by our own
// records (chat, ציפציפ, Syncs, the garden, sessions' tests), what they don't cover = 'unassigned' ("לא משויך"), and if our records
// are above the bill (the bill lags) they are scaled down to it. A day without the bill yet = our records alone, an estimate.
// Syncs meetings from before the split (src 'ledger') are mostly Sonnet: on a billed day they are counted inside the bill.
function anthropicSplit(ledger, billed) {
  const out = [], by = {};
  for (const r of ledger) ((by[r.d] ||= []).push(r));
  const days = new Set([...Object.keys(by), ...(billed ? billed.final : [])]);
  for (const d of days) {
    const rows = by[d] || [];
    if (!billed || !billed.final.includes(d)) { out.push(...rows); continue; }
    const B = billed.bill[d] || 0, L = rows.reduce((a, r) => a + r.usd, 0), f = L > B && L > 0 ? B / L : 1;
    for (const r of rows) out.push({ ...r, src: 'anthropic', usd: r.usd * f });
    if (B - L > 0.0001) out.push({ d, src: 'anthropic', group: 'shlomiverse', area: 'unassigned', kind: 'text', usd: B - L });
  }
  return out;
}
// the sources that are dollars (ElevenLabs is credits)
const DOLLARS = new Set(['openai', 'evolink', 'anthropic', 'ledger']);

// ElevenLabs: credits per key per day; dollars = credits x what a credit costs on his plan
async function eleven(key) {
  const get = async (u) => {
    const r = await fetch('https://api.elevenlabs.io' + u, { headers: { 'xi-api-key': key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`elevenlabs ${u.split('?')[0]}: ${j.detail?.message || j.detail?.status || r.status}`);
    return j;
  };
  const sub = await get('/v1/user/subscription');
  const end = Date.now(), start = end - DAYS * 864e5;
  const stats = (bt) => get(`/v1/usage/character-stats?start_unix=${start}&end_unix=${end}&breakdown_type=${bt}&aggregation_interval=day&include_workspace_metrics=true`);
  const [byKey, byProduct] = await Promise.all([stats('api_keys'), stats('product_type')]);
  // credits, not dollars: his plan is a monthly price for a pile of credits - no invented price per credit
  // (by product: music / TTS / STS / sound effects...; by key: once each area has its own key - the old one isn't counted per key)
  const rows = [];
  for (const [kind, list] of Object.entries(byProduct.usage || {}))
    (byProduct.time || []).forEach((t, i) => { const c = list[i] || 0; if (c) rows.push({ d: new Date(t).toISOString().slice(0, 10), src: 'elevenlabs', group: 'shlomiverse', area: 'all', kind, credits: c }); });
  const keys = [];
  for (const [name, list] of Object.entries(byKey.usage || {})) {
    const a = areaOf(/plaxzy/i.test(name) ? 'plaxzy' : 'shlomiverse', name) || { group: 'shlomiverse', area: name };
    (byKey.time || []).forEach((t, i) => { const c = list[i] || 0; if (c) keys.push({ d: new Date(t).toISOString().slice(0, 10), ...a, credits: c }); });
  }
  return { rows, keys, plan: { tier: sub.tier, used: sub.character_count, limit: sub.character_limit, resets: sub.next_character_count_reset_unix, period: sub.billing_period } };
}

async function owner(op, b) {
  if (op !== 'costs') return null;
  const db = admin.firestore(), ref = db.collection('owner').doc('costs'), was = (await ref.get()).data();
  if (was && !b.fresh && Date.now() - was.at < (b.maxAge || HOUR)) return was;
  const out = { at: Date.now(), days: DAYS, areas: AREAS, rows: [], errors: [] };
  const [oa, el, pk, sy, an, bl] = await Promise.allSettled([openai(OPENAI_ADMIN.value()), eleven(ELEVEN.value()), require('./piko').costRows(DAYS), syncsRows(DAYS), anthropicRows(DAYS), anthropicBill(DAYS)]);
  if (oa.status === 'fulfilled') out.rows.push(...oa.value); else out.errors.push(String(oa.reason?.message || oa.reason));
  if (el.status === 'fulfilled') { out.rows.push(...el.value.rows); out.eleven = { ...el.value.plan, keys: el.value.keys }; } else out.errors.push(String(el.reason?.message || el.reason));
  if (pk.status === 'fulfilled') { out.rows.push(...pk.value.rows); out.evolink = pk.value.balance; } else out.errors.push('evolink: ' + String(pk.reason?.message || pk.reason));
  // Syncs moves its OpenAI part out of chat - only when OpenAI itself answered (else the minus rows would stand alone)
  // (its Anthropic part goes with the other Anthropic records into the split below)
  const syn = sy.status === 'fulfilled' ? sy.value : [];
  if (sy.status !== 'fulfilled') out.errors.push('syncs: ' + String(sy.reason?.message || sy.reason));
  out.rows.push(...syn.filter((r) => r.src === 'openai' && oa.status === 'fulfilled'));
  if (an.status !== 'fulfilled') out.errors.push('anthropic: ' + String(an.reason?.message || an.reason));
  if (bl.status !== 'fulfilled') out.errors.push('anthropic bill: ' + String(bl.reason?.message || bl.reason));
  const billed = bl.status === 'fulfilled' ? bl.value : null;
  out.rows.push(...anthropicSplit([...(an.status === 'fulfilled' ? an.value : []), ...syn.filter((r) => r.src !== 'openai')], billed));
  // which days carry Anthropic's own bill and which are still our estimate (Backstage says so)
  out.anthropic = billed ? { bill: billed.bill, final: billed.final, refreshed: billed.refreshed } : null;
  // one row per day / source / group / area / kind (/ client - Piko's jobs know who made them)
  const sum = {};
  for (const r of out.rows) {
    const k = [r.d, r.src, r.group, r.area, r.kind, r.client || ''].join('|');
    const s = (sum[k] ||= { d: r.d, src: r.src, group: r.group, area: r.area, kind: r.kind, ...(r.client ? { client: r.client } : {}), usd: 0, credits: 0 });
    s.usd += r.usd || 0; s.credits += r.credits || 0;
  }
  out.rows = Object.values(sum).map((s) => ({ ...s, usd: Math.round(s.usd * 10000) / 10000 }));
  await ref.set(out);
  return out;
}

// ---------- the daily alert (his ask, 2026-11-08: "a cost monitor per day which sends me an email once the daily reaches
// 10$. Only sends me an email.") ----------
// Every hour: today's total - the same "סה"כ AI" Backstage shows on top (OpenAI + EvoLink in dollars, every group: the
// Shlomiverse, Plaxzy, the Mind; ElevenLabs is credits, not dollars, so not in it). Today = the providers' day, UTC
// (OpenAI's buckets are UTC days). Each level crossed = ONE mail to him that day (owner/costAlert {day, level}):
// $10 a heads-up, $30 a big warning (his ask, 2026-11-08: "On $30, I want you to send a big warning email").
// Since 2026-12-30 the total also has every OTHER key on his accounts (otherToday) - a leaked / forgotten key shows up the same day.
const LEVELS = [10, 30];
const ALERT_USD = LEVELS[0];
const ALERT_TO = 'shlomi@boostart.io';
const BACKSTAGE = 'https://shlomiverse.com/backstage/#costs';
const money = (v) => '$' + v.toFixed(2);
const areaName = (r) => (r.group === 'plaxzy' ? (r.area && r.area !== 'plaxzy' ? `Plaxzy (${r.area})` : 'Plaxzy') : AREAS[r.area] || r.area);
const KINDS = { images: 'תמונות', video: 'וידאו', text: 'טקסט', audio: 'קול', transcription: 'תמלול', moderation: 'סינון' };

// rows (costs.owner's answer) -> today's total and its lines by key / area, biggest first (each with its kinds)
function dayTotal(rows, day) {
  const lines = {};
  let total = 0;
  for (const r of rows || []) {
    if (r.d !== day || !DOLLARS.has(r.src) || !r.usd) continue;
    total += r.usd;
    const name = areaName(r), l = (lines[name] ||= { name, usd: 0, kinds: {} });
    l.usd += r.usd; l.kinds[r.kind] = (l.kinds[r.kind] || 0) + r.usd;
  }
  return { day, total, lines: Object.values(lines).sort((a, b) => b.usd - a.usd) };
}

function alertMail({ day, total, lines }, errors = [], level = ALERT_USD) {
  const big = level >= LEVELS[LEVELS.length - 1];
  const warn = 'אזהרה: זה הרבה מעבר ליום רגיל. כדאי לבדוק עכשיו מה רץ.';
  const rule = `מייל אחד לכל רף ביום (${LEVELS.map(money).join(', ')}). היום לפי UTC (מתחיל ב-02:00 שעון ישראל).`;
  const top = lines.slice(0, 5).map((l) => {
    const ks = Object.entries(l.kinds).filter(([, v]) => v >= 0.01).sort((a, b) => b[1] - a[1]);
    return `${l.name}: ${money(l.usd)}${ks.length > 1 ? ` (${ks.map(([k, v]) => `${KINDS[k] || k} ${money(v)}`).join(', ')})` : ''}`;
  });
  const text = [
    ...(big ? ['!!! ' + warn, ''] : []),
    `ההוצאה על AI היום (${day}) הגיעה ל-${money(total)} - עברה את ${money(level)}.`,
    '',
    'הכי הרבה:',
    ...top.map((t) => '• ' + t),
    ...(errors.length ? ['', `(לא נטען: ${errors.join('; ')} - הסכום אולי חלקי)`] : []),
    '',
    `הכל ב-Backstage → הוצאות: ${BACKSTAGE}`,
    rule,
  ].join('\n');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
${big ? `<div style="background:#c62828;color:#fff;padding:18px 20px;border-radius:10px;margin-bottom:16px">
<div style="font-size:28px;font-weight:800;line-height:1.2">אזהרה: ${money(total)} על AI היום</div>
<div style="font-size:16px;margin-top:6px">${esc(warn)}</div></div>` : ''}
<p>ההוצאה על AI היום (${day}) הגיעה ל-<b>${money(total)}</b> - עברה את ${money(level)}.</p>
<p style="margin-bottom:4px">הכי הרבה:</p><ul style="margin-top:0">${top.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
${errors.length ? `<p style="color:#a33">(לא נטען: ${esc(errors.join('; '))} - הסכום אולי חלקי)</p>` : ''}
<p><a href="${BACKSTAGE}">הכל ב-Backstage → הוצאות</a></p>
<p style="color:#777;font-size:12px">${rule}</p></div>`;
  const subject = big ? `אזהרה: הוצאות AI היום ${money(total)} - עבר את ${money(level)}` : `הוצאות AI היום: ${money(total)} (עבר את ${money(level)})`;
  return { subject, text, html };
}

// every OTHER key on his personal accounts (his ask, 2026-12-30, after a leaked Anthropic key and a stolen OpenAI key spent ~$100 with
// no alert): Backstage counts only the verse's keys (areaOf), so the alert also adds today's spend of every key areaOf skips -
// OpenAI (every project: Trader, Mystic AI, Default...) and Anthropic (every key but the verse's, already in the bill above).
// Alert only - Backstage's numbers don't change. One line per key: "מפתח אחר: <project> / <key name>".
async function otherToday(day) {
  const lines = {}, errors = [], add = (name, usd, kind) => {
    if (!(usd > 0)) return;
    const l = (lines[name] ||= { name, usd: 0, kinds: {} });
    l.usd += usd; l.kinds[kind] = (l.kinds[kind] || 0) + usd;
  };
  const t0 = Math.floor(Date.parse(day + 'T00:00:00Z') / 1000);
  try {
    const get = async (u) => {
      const r = await fetch('https://api.openai.com/v1/organization' + u, { headers: { authorization: 'Bearer ' + OPENAI_ADMIN.value() } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`openai ${u.split('?')[0]}: ${j.error?.message || r.status}`);
      return j;
    };
    const projects = (await get('/projects?limit=100&include_archived=true')).data, keys = {};
    await Promise.all(projects.map(async (p) => {
      for (const k of (await get(`/projects/${p.id}/api_keys?limit=100`)).data) keys[k.id] = { project: p.name, name: k.name || k.owner?.service_account?.name || k.owner?.user?.name || '' };
    }));
    const pname = Object.fromEntries(projects.map((p) => [p.id, p.name]));
    const j = await get(`/costs?start_time=${t0}&end_time=${t0 + 86400}&bucket_width=1d&limit=1&group_by=project_id&group_by=api_key_id&group_by=line_item`);
    for (const b of j.data || []) for (const r of b.results || []) {
      const k = keys[r.api_key_id] || { project: pname[r.project_id] || r.project_id || '?', name: r.api_key_id ? 'מפתח שנמחק' : '' };
      if (areaOf(k.project, k.name)) continue;   // already in the verse's total
      add(`מפתח אחר (OpenAI): ${k.project}${k.name ? ' / ' + k.name : ''}`, r.amount?.value || 0, kindOf(r.line_item));
    }
  } catch (e) { errors.push(e.message); }
  try {
    const H = { 'x-api-key': AN_ADMIN.value(), 'anthropic-version': '2023-06-01', 'anthropic-beta': 'analytics-usage-cost-2026-08-24' };
    const get = async (u) => {
      const r = await fetch('https://api.anthropic.com/v1/organizations' + u, { headers: H });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`anthropic ${u.split('?')[0]}: ${j.error?.message || r.status}`);
      return j;
    };
    const ks = (await get('/api_keys?limit=100')).data || [], tail = String(AN_VERSE.value() || '').slice(-4);
    const verse = ks.find((k) => String(k.partial_key_hint || '').endsWith(tail)), name = Object.fromEntries(ks.map((k) => [k.id, k.name]));
    const q = new URLSearchParams({ starting_at: day + 'T00:00:00Z', ending_at: nextDay(day) + 'T00:00:00Z', time_bucket_width: '1d', limit: '1000', order_by: 'time' });
    q.append('group_by[]', 'api_key_id');
    for (const row of (await get('/analytics/cost?' + q)).data || []) {
      const id = (row.group || {}).api_key_id;
      if (verse && id === verse.id) continue;   // the verse's key is in the bill already
      add(`מפתח אחר (Anthropic): ${name[id] || (id ? 'מפתח שנמחק' : 'Console / Claude Code')}`, Number((row.cost || {}).amount || 0) / 100, 'text');
    }
  } catch (e) { errors.push(e.message); }
  return { lines: Object.values(lines), errors };
}

// one run: ask (at most 20 minutes old), and mail him when the day passes a level not mailed yet today (only the highest
// one crossed, if two at once). dry = say what it would send, send nothing.
async function alert({ now = Date.now(), dry = false } = {}) {
  const day = new Date(now).toISOString().slice(0, 10);
  const ref = admin.firestore().collection('owner').doc('costAlert');
  const sent = (await ref.get()).data();
  const done = sent?.day === day ? sent.level || ALERT_USD : 0;   // a record from before levels = the $10 mail
  if (done >= LEVELS[LEVELS.length - 1] && !dry) return { day, sent: true };
  const c = await owner('costs', { maxAge: 20 * 60e3 });
  const t = dayTotal(c.rows, day);
  const o = await otherToday(day);
  for (const l of o.lines) t.total += l.usd;
  t.lines = [...t.lines, ...o.lines].sort((a, b) => b.usd - a.usd);
  c.errors = [...(c.errors || []), ...o.errors];
  if (c.errors.length) console.error('costAlert: providers not answering', c.errors);
  const level = LEVELS.filter((l) => t.total >= l).pop() || 0;
  const out = { day, total: Math.round(t.total * 100) / 100, level, over: level > (dry ? 0 : done) };
  if (!out.over) return out;
  const m = alertMail(t, c.errors || [], level);
  if (dry) return { ...out, mail: m };
  const ok = await require('./mailer').deliver({ to: ALERT_TO, kind: 'costAlert', m, fromName: 'הוצאות AI', meta: { day, total: out.total, level } });
  if (ok) await ref.set({ day, level, total: out.total, at: Date.now() });   // a failed send tries again next hour
  return { ...out, mailed: ok };
}

const costAlert = onSchedule({ schedule: '0 * * * *', timeZone: 'Asia/Jerusalem', region: 'europe-west1',
  secrets: [...SECRETS, ...require('./mailer').MAIL_SECRETS], memory: '512MiB', timeoutSeconds: 120 }, async () => {
  console.log('costAlert', JSON.stringify(await alert()));
});

module.exports = { owner, SECRETS, areaOf, kindOf, costAlert, alert, otherToday, dayTotal, alertMail, ALERT_USD, LEVELS, syncsRows, anthropicRows, anthropicBill, anthropicSplit, DOLLARS };
