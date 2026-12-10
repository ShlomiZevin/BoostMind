// שמועס - the family group on the real chain, nothing live: the filter (techietech-api/shmues.js) + the member's answer (wiki-deep.js)
// for a few visitor messages written into the seeded group. Keys from scripts/design.env (a session's test counts as the verse's).
//   gcloud storage cp gs://shlomiverse-private/wiki-brain.json brain.json
//   node scripts/shmues/test.mjs --brain brain.json --msgs msgs.json --out report.md [--sonnet]
// msgs.json: [{"to": "group" | "<member id>", "text": "..."}]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const req = createRequire(path.join(ROOT, 'techietech-api', 'index.js'));
const wiki = req('./wiki.js'), deep = req('./wiki-deep.js'), shmues = req('./shmues.js');
const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const envf = fs.readFileSync(path.join(ROOT, 'scripts', 'design.env'), 'utf8');
const env = (k) => (envf.match(new RegExp(`^${k}=(.+)$`, 'm')) || [])[1]?.trim().replace(/^["']|["']$/g, '');
const key = env('OPENAI_API_KEY'), akey = args.includes('--sonnet') ? env('ANTHROPIC_API_KEY') : null;
const cur = wiki._fromBrain(JSON.parse(fs.readFileSync(opt('brain'), 'utf8')), 'test');
const group = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'shmues', 'copy', 'group.json'), 'utf8'));
const videos = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'shmues', 'copy', 'videos.json'), 'utf8')).map((v) => [v.id, v]));
const msgs = JSON.parse(fs.readFileSync(opt('msgs'), 'utf8'));
const seed = group.lines.filter((l) => l.who !== 'sys' && !l.held).map((l) => ({ role: 'assistant', who: l.who, content: l.text + (l.video ? `\n(סרטון: ${videos[l.video]?.title})` : '') }));

const out = []; let total = 0;
for (const m of msgs) {
  const g = m.to === 'group';
  const messages = [...(g && args.includes('--seed') ? seed.slice(-23) : []),{ role: 'user', content: m.text }];
  const body = { shmues: g ? 'friedman' : 'dm', mode: g ? 'hani' : m.to, messages };
  const sh = shmues.parse(body);
  const f = await shmues.filter({ key, cur, sh, body });
  total += f.cost;
  out.push(`## ${g ? 'group' : 'dm ' + m.to}: ${m.text}\nfilter: ${f.status} · who: ${f.who || '-'} · note: ${f.note || '-'}${f.status === 'fixed' ? `\ndelivered: ${f.text}` : ''} · $${f.cost.toFixed(4)}`);
  if (f.status === 'held') continue;
  const t0 = Date.now();
  const r = await deep.reply({ key, akey, cur, mode: f.who, turns: f.turns, scene: f.scene, typed: true });
  total += r.cost;
  out.push(`**${cur.byId[f.who].name}:** ${r.text}\n_(say: ${r.plan?.say || ''}) · (typing: ${r.plan?.typing || ''}) · ${((Date.now() - t0) / 1000).toFixed(1)}s · $${r.cost.toFixed(4)}_\n`);
  // the floor: does more of the family write (as wiki.js does)
  const L = f.lines.concat([{ who: f.who, text: r.text }]);
  while (g) {
    const n = await shmues.next({ key, cur, sh, lines: L });
    total += n.cost;
    out.push(`_floor: ${n.who || '-'} (${n.why || ''}) · $${n.cost.toFixed(4)}_`);
    if (!n.who) break;
    const st = shmues.seat(cur, shmues.GROUPS.friedman, f.members, L, n.who);
    const r2 = await deep.reply({ key, akey, cur, mode: n.who, turns: st.turns, scene: st.scene, typed: true });
    total += r2.cost;
    out.push(`**${cur.byId[n.who].name}:** ${r2.text} _· (typing: ${r2.plan?.typing || ''}) · $${r2.cost.toFixed(4)}_\n`);
    L.push({ who: n.who, text: r2.text });
  }
}
out.push(`\nTotal: $${total.toFixed(4)}`);
fs.writeFileSync(opt('out'), out.join('\n\n'));
console.log('done $' + total.toFixed(4));
