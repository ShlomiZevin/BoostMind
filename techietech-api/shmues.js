// שמועס - the kosher messenger of Bnei Brak (shlomiverse.com/shmues, his idea 2026-12-10: "how do Litvish Haredim have
// WhatsApp?" - they don't, they have שמועס). The app (/shmues/app/) talks through the chat (wikiChat) with body.shmues:
//   shmues: 'friedman'  the Friedman family group - the visitor joined as a guest; one member answers each message
//   shmues: 'dm'        a private chat with one member (body.mode)
// Every visitor message first passes THE FILTER (המסנן) - the app's own kosher check, one small Terra call: it lets the message
// through, fixes a word, or holds it (gossip / לשון הרע, anything immodest or hurtful) - the sender sees what it did. In the group the
// same call decides who in the family answers (the AI decides - his rule "AI not rules"). Then that member answers through the
// chat's own chain (wiki-deep.js), with the scene: the family group on שמועס, every line labelled by who wrote it.
// A held message gets no answer (nothing more is spent). The product facts: zoomcut/episodes/_assets/haredit/shmues/FACTS.md.
const { call } = require('./wiki-deep')._parts;
const guard = require('./guard');

const GROUPS = {
  friedman: {
    name: 'משפחת פרידמן',
    // who can write in the group (Malki 3 and Shloimi 1 don't type)
    members: ['hani', 'avraham-moshe', 'shterni', 'brachi', 'chaimi', 'sruli', 'feigy', 'yanky', 'ruchami', 'shindy', 'yitzchak', 'perel'],
  },
};
const DM = new Set(GROUPS.friedman.members);
const GUEST = 'האורח/ת';
const short = (v, n) => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t; };

// the request's shmues part, checked: null = not a שמועס message
function parse(body) {
  const s = body && body.shmues;
  if (s === 'dm') return DM.has(body.mode) ? { dm: true, mode: body.mode } : null;
  if (typeof s === 'string' && GROUPS[s]) return { group: s };
  return null;
}

// the page's lines as they are: [{role, who?, content}] - who = a member's id on the family's lines
function lines(body, members) {
  return (Array.isArray(body.messages) ? body.messages : []).slice(-24)
    .filter((m) => m && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ who: m.role === 'user' ? 'guest' : members.includes(m.who) ? m.who : null, text: guard.text(m.content, 1200, true) }))
    .filter((l) => l.who && l.text);
}

const FILTER = (group, cards) => `You are המסנן - the kosher filter of שמועס, the kosher messenger of Bnei Brak (a comedy world, the Shlomiverse, played completely straight). Every message a person sends passes you before anyone sees it.
${group ? `The chat: the family group "${group.name}" - a Litvish Haredi family from Bnei Brak. A visitor from outside the family was added to it as a guest (${GUEST}). The members:\n${cards}` : `The chat: a private chat between a visitor (${GUEST}) and ${cards}.`}

Your job, for the visitor's NEW message:
1. status:
   - "ok" - almost every message: it goes through as written. You are a filter, not a censor: questions, jokes, teasing, secular words, Hebrew slang, English, emojis - all fine.
   - "fixed" - only when one or two words would really bother a Haredi family's filter: a crude or vulgar word, taking God's name in vain ("אלוהים" as an exclamation -> "השם"), a promise about the future with no "בלי נדר" when it stands out. Change only those words; the rest stays exactly as written.
   - "held" - the message does not reach the chat: לשון הרע / gossip about a real named person, anything sexual or immodest, cruelty or humiliation aimed at a member (above all the children), pressure to break Shabbat or halacha in a hurtful way, contact details sent to the children. Held is rare.
2. text - the message as delivered (the same as written when ok; with the fixed words when fixed; "" when held).
3. note - your own short line to the sender, in Hebrew, the dry official voice of a Haredi filter company (a few words): "" when ok; what you changed when fixed ("הוחלף: ... ← ..."); why it was held when held ("ההודעה עוכבה לבירור: חשש לשון הרע").
${group ? `4. who - which member answers this message in the group: the one it is addressed to (by name, nickname, role - "אמא", "סבתא", "הרב", "שטערני"); otherwise the one it would naturally pull in (a question about the kids - their mother; about learning - Avraham Moshe; about games or computers - Shindy; about a child - that child or their mother), and for a general message someone the group has not heard from in a while - the family is big, not always Hani. "" when held.` : ''}

Answer JSON only: {"status": "ok"|"fixed"|"held", "text": "...", "note": "..."${group ? ', "who": "<member id>"' : ''}}`;

// the filter (+ who answers, in the group). key = the chat's OpenAI key; cur = the brain (wiki.js canonNow()).
async function filter({ key, cur, sh, body }) {
  const g = sh.group ? GROUPS[sh.group] : null;
  const members = g ? g.members.filter((id) => cur.byId[id]) : [sh.mode];
  const L = lines(body, members);
  const last = L[L.length - 1];
  if (!last || last.who !== 'guest') throw new Error('shmues: the last line is not the visitor\'s');
  const name = (id) => (id === 'guest' ? GUEST : cur.byId[id]?.name || id);
  const cards = members.map((id) => `- ${cur.byId[id].name} (id ${id}) - ${short(cur.byId[id].sheet?.person || cur.byId[id].brief, 220)}`).join('\n');
  const recent = L.slice(-12, -1).map((l) => `${name(l.who)}: ${short(l.text, 300)}`).join('\n') || '(nothing yet)';
  const r = await call(key, 'talk', FILTER(g, cards), [{ role: 'user', content: `The chat so far:\n${recent}\n\nThe visitor's NEW message:\n${last.text}\n\nAnswer in JSON.` }], { max: 500 });
  const o = r.out && typeof r.out === 'object' ? r.out : {};
  const status = ['ok', 'fixed', 'held'].includes(o.status) ? o.status : 'ok';
  const text = status === 'held' ? '' : (String(o.text || '').trim() || last.text).slice(0, 1200);
  let who = g ? (members.includes(o.who) ? o.who : null) : sh.mode;
  if (g && !who && status !== 'held') {   // the model named nobody: whoever has been quiet longest
    const lastAt = (id) => { for (let i = L.length - 1; i >= 0; i--) if (L[i].who === id) return i; return -1; };
    who = members.slice().sort((a, b) => lastAt(a) - lastAt(b))[0];
  }
  const out = { status, text, note: String(o.note || '').slice(0, 200), who };
  if (status === 'held') return { ...out, cost: r.cost || 0, usage: r.usage || {} };
  const delivered = L.map((l, i) => (i === L.length - 1 ? { ...l, text } : l));
  return { ...out, ...seat(cur, g, members, delivered, who), lines: delivered, members, cost: r.cost || 0, usage: r.usage || {} };
}

// the turns + the scene for the member who writes next: their own lines are theirs (assistant); everyone else's - the visitor's and
// the family's - come in as the "user" side, each line labelled by who wrote it (in a private chat: the visitor's words as they are)
function seat(cur, g, members, L, who) {
  const name = (id) => (id === 'guest' ? GUEST : cur.byId[id]?.name || id);
  const turns = [];
  for (const l of L) {
    const mine = l.who === who;
    const content = mine ? l.text : g ? `${name(l.who)}: ${l.text}` : l.text;
    const role = mine ? 'assistant' : 'user';
    const prev = turns[turns.length - 1];
    if (prev && prev.role === role) prev.content += '\n' + content; else turns.push({ role, content });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  const c = cur.byId[who];
  const after = g && L.length && L[L.length - 1].who !== 'guest';   // someone in the family already answered the visitor
  // who each member is to the writer (his note 2026-12-10: "they have to know they are talking with family") - the family links on
  // the records: the writer's own, else the other side's (as it is written there); the situation, never how to behave
  const rel = (id) => {
    const own = (c.relations || []).find((r) => r.id === id)?.relation;
    if (own) return `${cur.byId[id].name} (${own})`;
    const back = (cur.byId[id].relations || []).find((r) => r.id === who)?.relation;
    return back ? `${cur.byId[id].name} (to ${cur.byId[id].name}, ${c.name} is: ${back})` : cur.byId[id].name;
  };
  const scene = g
    ? `WHERE THIS HAPPENS: the family's group chat "${g.name}" on שמועס, the kosher messenger of Bnei Brak (it reaches the family through filtered work computers, Saba's computer and a phone line - a family's own group, not a public place). In the group - ${c.name}'s own family; who each one is to ${c.name}: ${members.filter((id) => id !== who).map(rel).join('; ')}; and ${GUEST} - a visitor from outside the family whom Hani added to the group as a guest. The other side's lines are labelled by who wrote each one ("${GUEST}: ..." is the visitor, "<a family member's name>: ..." is that member); ${c.name} writes the next message in the group - a real family-group message: short (one to three short lines), the way ${c.name} writes in the family group, ${after ? `chiming in right after ${name(L[L.length - 1].who)}'s message - reacting to the visitor's last line and to what the family just wrote (adding, correcting, teasing, agreeing) - never repeating what was already said` : "reacting to the visitor's last line"}. Never put your own name in front of your message.`
    : `WHERE THIS HAPPENS: a private chat on שמועס, the kosher messenger of Bnei Brak (it reaches ${c.name} through a filtered computer or a phone line). Write a short chat message, the way ${c.name} writes in a chat.`;
  return { turns, scene };
}

// THE FLOOR (his ask 2026-12-10: "like our Zoom" - meeting.js's organizer, made for a family group): after a member's message, does
// someone else in the family write now? The AI decides (his rule "AI not rules"); the server caps it (MAX_FAMILY lines a message).
const MAX_FAMILY = 3;
const FLOOR = (g, cards) => `You watch the family group chat "${g.name}" on שמועס, the kosher messenger of Bnei Brak (a comedy world, the Shlomiverse, played completely straight: a Litvish Haredi family from Bnei Brak; a visitor from outside the family, ${GUEST}, was added as a guest). You never write anyone's message: you only decide whether another family member writes right now, after the last message.
The members:
${cards}

How a real family group goes: often one person answers and that's it; quite often a second one chimes in at once - a mother correcting a child, a sister teasing, Saba's blessing, a child's excited line, someone answering a question that was really for them, a reaction to something the last one wrote; a third only when the thing really pulls the family in. Nobody writes just to agree with nothing to add. Never the one who just wrote, and never the visitor.

Answer JSON only: {"who": "<member id>" or "", "why": "a few words"}`;

async function next({ key, cur, sh, lines: L }) {
  const g = sh.group ? GROUPS[sh.group] : null;
  if (!g) return { who: '', cost: 0 };
  const members = g.members.filter((id) => cur.byId[id]);
  const name = (id) => (id === 'guest' ? GUEST : cur.byId[id]?.name || id);
  const cards = members.map((id) => `- ${cur.byId[id].name} (id ${id}) - ${short(cur.byId[id].sheet?.person || cur.byId[id].brief, 160)}`).join('\n');
  let v = L.length - 1; while (v >= 0 && L[v].who !== 'guest') v--;
  const said = L.slice(v + 1).length;
  if (said >= MAX_FAMILY) return { who: '', cost: 0 };
  const chat = L.slice(-12).map((l) => `${name(l.who)}: ${short(l.text, 300)}`).join('\n');
  const r = await call(key, 'talk', FLOOR(g, cards), [{ role: 'user', content: `The chat (the last lines):\n${chat}\n\nSince the visitor's last message ${said} family member(s) wrote. Does anyone else write now? Answer in JSON.` }], { max: 200 });
  const o = r.out && typeof r.out === 'object' ? r.out : {};
  const last = L[L.length - 1]?.who;
  const who = members.includes(o.who) && o.who !== last ? o.who : '';
  return { who, why: String(o.why || '').slice(0, 120), cost: r.cost || 0, usage: r.usage || {} };
}

module.exports = { GROUPS, MAX_FAMILY, parse, filter, next, seat, lines };
