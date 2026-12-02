// pictures straight from OpenAI (gpt-image-2.6 flare / sunburst (2.5 until 2026-11-17)) - Shlomi's rule from 30 Oct 2026, no Leonardo.
//   node tools/oai-image.js --prompt-file p.txt --out art/x.png [--model flare|sunburst] [--size 1536x1024] [--quality low|medium (default medium; LOW for options / drafts / blurred / small - openai-leonardo skill "Picture costs")] [--ref a.jpg --ref b.png] [--mask m.png] [--transparent]
// with --ref the pictures go to /v1/images/edits as references (style, the same character); without - /v1/images/generations.
// --mask = a PNG the size of the FIRST --ref, transparent where it may repaint (a head, a hand); the rest keeps its pixels.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const refs = args.flatMap((a, i) => a === '--ref' ? [args[i + 1]] : []);
const MODELS = { flare: 'gpt-image-2.6-flare', sunburst: 'gpt-image-2.6-sunburst' };
const model = MODELS[arg('model', 'flare')] || arg('model'), size = arg('size', '1536x1024'), quality = arg('quality', 'medium');
const prompt = arg('prompt-file') ? fs.readFileSync(arg('prompt-file'), 'utf8') : arg('prompt');
// the key: the Shlomiverse design key (scripts/design.env) before anything in the environment, so Backstage -> הוצאות
// counts it as the verse's (it used to take Plaxzy's key and the verse's pictures showed as Plaxzy spend, 2026-11-06)
const designKey = () => { try { return (fs.readFileSync(path.join(__dirname, '..', '..', '..', '..', 'scripts', 'design.env'), 'utf8').match(/^OPENAI_API_KEY=(.+)$/m) || [])[1]?.trim(); } catch { return null; } };
const transparent = args.includes('--transparent'), out = arg('out'), mask = arg('mask'), KEY = designKey() || process.env.OPENAI_API_KEY;
if (!KEY) { console.error('no OPENAI_API_KEY - run: node scripts/design-env.mjs (in c:/workspace/BoostMind)'); process.exit(1); }
if (mask && !refs.length) { console.error('--mask needs --ref (the picture to repaint first)'); process.exit(1); }
if (!prompt || !out) { console.error('need --prompt/--prompt-file and --out'); process.exit(1); }
(async () => {
  let r;
  const H = { authorization: 'Bearer ' + KEY };
  if (refs.length) {
    const f = new FormData();
    f.append('model', model); f.append('prompt', prompt); f.append('size', size); f.append('quality', quality); if (transparent) { f.append('background', 'transparent'); f.append('output_format', 'png'); }
    for (const p of refs) f.append('image[]', new Blob([fs.readFileSync(p)], { type: p.endsWith('.png') ? 'image/png' : p.endsWith('.webp') ? 'image/webp' : 'image/jpeg' }), path.basename(p));
    if (mask) f.append('mask', new Blob([fs.readFileSync(mask)], { type: 'image/png' }), path.basename(mask));
    r = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: H, body: f });
  } else {
    r = await fetch('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ model, prompt, size, quality, ...(transparent ? { background: 'transparent', output_format: 'png' } : {}) }) });
  }
  const j = await r.json();
  if (!r.ok) { console.error('FAILED', r.status, JSON.stringify(j.error || j).slice(0, 400)); process.exit(1); }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(j.data[0].b64_json, 'base64'));
  const u = j.usage || {}, d = u.input_tokens_details || {};  // GPT Image 2.6 list price $/1M: text 5, image in 8, out 30 - costs rules: openai-leonardo skill
  const usd = ((d.text_tokens || 0) * 5 + (d.image_tokens || 0) * 8 + (u.output_tokens || 0) * 30) / 1e6;
  console.log('saved', out, model, size, quality, '$' + usd.toFixed(4), j.usage ? JSON.stringify(j.usage) : '');
})().catch((e) => { console.error('FAILED', e.message); process.exit(1); });
