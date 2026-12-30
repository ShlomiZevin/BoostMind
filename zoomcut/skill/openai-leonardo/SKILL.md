---
name: openai-leonardo
description: The OpenAI helper - ask Terra (GPT-6.1 Terra - the only model he uses) for wording, Hebrew copy, naming, positioning or a second opinion, and generate images DIRECTLY on OpenAI GPT Image (no Leonardo since 2026-12-02; videos = Seedance through Piko) - and the PICTURE COSTS rules every session follows before making any picture. Use whenever the user says "ask Terra", "consult Terra", "תתייעץ עם טרה" (an old "consult SOL" / "שאל את סול" also means Terra now), asks for a second opinion from OpenAI/GPT, wants Hebrew copy or naming polished, or asks for images, illustrations, artwork, backgrounds, hero shots, posters, icons or slide visuals to be generated — including for a deck, a brochure, a landing page or a React project. Also use before writing marketing or presentation copy in Hebrew.
---

# OpenAI + Leonardo (was "SOL + Leonardo" / sol.js until 2026-11-06)

**NO MORE LEONARDO** (his rule, 2026-12-02: "no more Leonardo - we are working directly with OpenAI or Seedance (see our Piko tool)"): pictures = OpenAI GPT Image 2.6 direct, videos = Seedance through Piko (`scripts/piko/client.mjs`, `techietech-api/piko-api.md`). Terra writes the words and the art brief, GPT Image renders it. `openai.js` is the OpenAI helper - any model, picked with `--model` (the old `sol.js` still works and runs the same thing). The OpenAI key: **inside `C:\workspace\BoostMind` (the Shlomiverse) `openai.js` always takes its design key, `scripts\design.env`** (Backstage → הוצאות counts it; missing → `node scripts/design-env.mjs`; 2026-11-06) - don't pass `--env` there. Elsewhere: the folder's own `.env` (cwd, then its parent - inside the aspect repo that is Aspect's key), else the design key again (`C:\workspace\BoostMind\scripts\design.env`) - never aspect-agent-server's `.env` from outside it (2026-12-30: a session in `C:\tmp` spent on the deleted "Aspect" key that way). **The Leonardo key is his official account's, in `C:\workspace\BoostMind\zoomcut\.env` (`LEONARDO_API_KEY`, 2026-10-26) - `leo.js` picks the key by project: inside `C:\workspace\BoostMind` only that key; anywhere else (aspect) that project's own `.env`, then aspect-agent-server's. The two projects never share a Leonardo key (his ask, 2026-10-27).** The scripts find both automatically.

Scripts are at `~/.claude/skills/openai-leonardo/scripts/` (the skill lives in the repo, `c:/workspace/BoostMind/zoomcut/skill/openai-leonardo`; a computer gets it with `node zoomcut/skill/openai-leonardo/install.mjs`). Both are standalone Node — no install, no project dependency.

---

## For a Sketch Studio video: the editor's library (his rule, 2026-11-02)
An image, icon, sound or music made for one of his videos (anything that ends up in Sketch Studio) is made with
`c:/workspace/BoostMind/zoomcut/tools/leonardo.mjs` / `tools/elevenlabs_music.mjs` and labelled on the spot:
`--about "<what it is, for which video>" --tags "<mood, place, use, character, style>" --project <id>` - it goes into
the editor's asset library (the studio's Assets page) at once. A file made another way: `node tools/library_add.mjs
<file> --about ... --tags ...`. Decks, landing pages and other projects' images stay as they are.

## SAFE MARGINS ON EVERY VERTICAL POSTER (his rule, 2026-12-13)
A poster / end card / picture with words for a video or a story: on 1080x1920 **no word or face above y = 250 or below
y = 1500** (13% - 78% of the height), sides >= 60 px. The apps' tabs hide the top, the post text hides the bottom. Put it
in the brief and check the finished picture with the two bands laid over it before showing him. (edit-video -> "SAFE MARGINS".)

## PICTURE COSTS - READ BEFORE MAKING ANY PICTURE (his rule, 2026-12-02)
His words: "it's super important to cut in half - it has lots of impact on my expenses" - and in the same breath "I want
good quality videos". So: the cheapest picture that is good enough WHERE IT IS SEEN. Every session, every role.

**How OpenAI bills GPT Image 2.6** (flare and sunburst alike, list price per 1M tokens): text in $5, image in (your
references) $8, **output $30**. Measured 2026-12-02 on one set from one reference (vova-tokens):
| what | output tok | ref tok | $ |
|---|---|---|---|
| 1024x1536 MEDIUM, 1024x1536 reference | 1132 | 1536 | 0.048 |
| 768x1152 MEDIUM, same reference | 915 | 1536 | 0.042 (44% fewer pixels = only 13% cheaper) |
| 768x1152 LOW, same reference | 534 | 1536 | 0.030 |
| **768x1152 LOW, reference shrunk to 512x768** | 534 | 704 | **0.023 - half, and good enough under a blur** |
So the levers, biggest first: **quality** (LOW = ~58% of MEDIUM's output), **the reference's size** (a 1024x1536 reference
alone = $0.012 on every call), then pixels. A text-only LOW picture is ~$0.005 (Piko's default).

**The rules:**
1. **Quality by how it is SEEN.** LOW for anything blurred, small, behind something or still being chosen: video sets /
   backgrounds, an options round, concept sketches, plan mockups for Backstage, thumbnails, icons and game tiles shown
   small, mood pictures. MEDIUM only for the final piece seen sharp, where a face or letters must hold: a portrait / face
   seen big, a poster / story with words, an end card, a logo. **Never HIGH** unless he asks.
2. **Shrink references before sending.** A place / style / colour reference: 512 px wide. A face to keep: 768 px wide
   (lower is untested for faces - test before going smaller). Never send a 2K phone photo as is.
3. **The smallest size that is sharp where it lands** (multiples of 16): a blurred video set 768x1152; a phone story /
   poster 864x1536 (Piko's `story`); 1024+ only when it is shown big AND sharp.
4. **Options: one round, LOW, one labelled sheet** (A, B, C - his rule); only the picked one is made again at MEDIUM, and
   only if it is seen sharp.
5. **No paying for luck.** A wrong result = fix the brief, then make it again - never re-roll the same brief. (A
   reference command with a "keep the person" line put a man into all 3 empty rooms - $0.14 thrown away; the studio's
   `set` command now has the "no people" line built in.)
6. **Report the cost** - the tools print $ per picture; the hand-over gives the total.
7. **Seedance video (Piko):** `mini` 480p unless faces must be kept exactly (`fast`, ~3x); the shortest duration that
   works; 720p only when he asks.

**Which tool:** a video's set = `zoomcut/tools/leonardo.mjs set <ref|-> <prompt.txt> <out.jpg>` (768x1152 LOW, the
reference shrunk, no people, ~$0.023; the name is historical - it is OpenAI direct); other studio pictures = its
`image` / `portrait` with `LOW` and a size per rule 3; stories / games / posters = `oai-image.js` (`--quality low` per
rule 1; it prints the $); his own app / other tools = Piko (`scripts/piko/client.mjs`, LOW + `story` by default).

## The one rule that breaks everything: never put Hebrew through the console

On this machine (Windows, Git Bash) Hebrew is mangled in **both** directions:
- A Hebrew prompt in a shell heredoc arrives as broken bytes → the API rejects the JSON.
- A Hebrew answer printed to stdout comes back as `?????` even when the response is perfect.

So: **write the prompt to a file, read the answer from a file with the Read tool.** Never `cat` a Hebrew result, never `echo` a Hebrew prompt, never `python -c print(...)` it. This is not a style preference — it costs a full round trip every time it is forgotten.

---

## Asking GPT - always Terra (his rule, 2026-11-14)

**Terra for everything - never SOL** (his words: "Sol is too expensive and sometimes overcomplicates stuff. We use
Terra for anything."). `openai.js` defaults to Terra and switches a `--model gpt-5.6-sol` to Terra by itself.

```bash
node ~/.claude/skills/openai-leonardo/scripts/openai.js --in brief.txt --out answer.md
node ~/.claude/skills/openai-leonardo/scripts/openai.js --in brief.txt --out answer.md --model gpt-6.1-terra --effort medium
node ~/.claude/skills/openai-leonardo/scripts/openai.js --models      # what this key can actually reach
node ~/.claude/skills/openai-leonardo/scripts/openai.js --in brief.txt --out answer.md --image home.png --image ideas.png   # Terra looks at screenshots (design critique)
```

Then read `answer.md` with the **Read** tool.

### Which model
| model | for |
|---|---|
| `gpt-6.1-terra` | **the only one - default and everything**: wording, naming, Hebrew copy, positioning, second opinions, analysis, critique. |
| `gpt-5.6-sol` | **never** (his rule, 2026-11-14 - too expensive, overcomplicates). |
| any `-pro`, luna, any other model | **never** (his rule, 2026-11-29: "don't ever use Pro... Terra with medium thinking, that's it" - one gpt-5.5-pro call burned 23K tokens). Not through the helper, not straight through the API. |

Run `--models` rather than assuming — the roster on this key changes.

### Writing a brief that gets a usable answer
An open question returns filler. Structure that works:

1. **Role + register**, one line: `אתה יועץ ניסוח ומיתוג בעברית. תשובות קצרות וחדות. בלי הקדמות.`
2. **Context** — who the audience is and what they fear or want. This is what makes the answer specific rather than generic.
3. **Numbered tasks**, each with an exact output shape (`6 הצעות, כל אחת בשורה אחת, ואז שורה אחת עם ההמלצה שלך`).
4. **What to avoid** — name the clichés explicitly, or you will get them.

Ask for a recommendation *plus* the alternatives, never only the alternatives — a list without a pick is work handed back.

### Judging what comes back
Terra is a consultant, not an authority. Disagree in the report when its pick is weaker; say why. The user asked for a second opinion, not a second decision-maker.

---

## Leonardo — RETIRED (his rule, 2026-12-02: no more Leonardo)

**Not used any more** - pictures go to OpenAI direct ("Picture costs" above), videos to Piko. `leo.js` stays only as
history; what follows is kept for its prompting lessons (style spine, the shipping test, text in images), not its tools.

```bash
node ~/.claude/skills/openai-leonardo/scripts/leo.js --balance
node ~/.claude/skills/openai-leonardo/scripts/leo.js --prompt-file brief.txt --out hero.jpg --size wide
node ~/.claude/skills/openai-leonardo/scripts/leo.js --batch slides.json --out-dir ./public/img
node ~/.claude/skills/openai-leonardo/scripts/leo.js --batch slides.json --out-dir ./public/img --only hero,foundations
```

`slides.json` is `[{ "key": "hero", "prompt": "...", "model": "...", "size": "..." }, ...]`. Files land as `<out-dir>/<key>.jpg`. Run `--balance` first on any batch — it prints credits, the model table and the legal sizes.

### Models
| model | ~$ | honours aspect? | Hebrew type | for |
|---|---|---|---|---|
| **`gpt-image-2`** | 0.097 | ✅ | **best** | **The default.** Clean, graphic, and the strongest Hebrew typography of the set. |
| `nano-banana-pro` | 0.209 | ❌ always square | very good | Second choice for type. Richest rendering. 20–40s, sometimes 90. |
| `flux-pro-2.0` | 0.042 | ✅ | untested | Cheap drafts of a non-square frame. Strong geometry. |
| `nano-banana-2` | 0.039 | ❌ always square | good | Cheap square drafts. |
| `lucid-origin` | 0.030 | untested | untested | Cheapest. Flat vector and simple marks. |

**`gpt-image-2` is genuinely excellent at set text — good enough to hand it a whole brochure's copy and have it lay the piece out.** That is a real option, not a stunt. It is still not the right route when the wording must be *exact and repeatable* (see below).

### ASPECT RATIO — the expensive one
**The two Gemini-backed models silently ignore the requested dimensions and return 2048×2048.** The API echoes back the size you *asked for*, so nothing looks wrong until the image lands in a 16:9 slot. Measured 2026-09-10 on all four: `gpt-image-2` and `flux-pro-2.0` honoured 2048×1152; both nano-bananas returned square.

So: **anything non-square goes to `gpt-image-2` or `flux-pro-2.0`.** Reach for a nano-banana only when the frame is square or when Hebrew text inside the image is the priority. `leo.js` measures the real bytes and prints a `WARNING` when a model ignored the request — trust that line over the `OK` line above it.

### Sizes
Both axes must come from the API's list, or the request fails with a truncated `VALIDATION_ERROR`. Named pairs: `square` 1024×1024 · `portrait` 1024×1536 · `story` 768×1376 · `story_hd` 1536×2752 · `poster` 1696×2528 · `wide` 2048×1152 (exact 16:9) · `wide_sm` 1344×768 · `banner` 2048×768. `leo.js` validates before spending and names the nearest legal value.

### Format
Leonardo serves **JPEG**, whatever you call the destination. `leo.js` rewrites a `.png` target to `.jpg` rather than writing JPEG bytes into a file some tools then refuse to open.

Draft on `flux-pro-2.0` (cheap, honours aspect), final on `gpt-image-2`.

### Text in images — it works, and it is a first-class route
The old guidance that "Leonardo cannot do typography" is wrong. All three of `gpt-image-2`, `nano-banana-pro` and `nano-banana-2` render a Hebrew headline **and** a Hebrew sub-line correctly. `gpt-image-2` is the strongest by a clear margin — it will set a full page of Hebrew copy, not just a headline.

**But judge it at full size.** Small Hebrew looks misspelled in a downscaled preview — it looked equally "misspelled" in an HTML render that provably held the right string. Do not reject a model from a thumbnail.

Render text in HTML over a text-free background instead when it must be **exact and repeatable**: a logo, a URL, a price, legal wording, or the same template thirty times.

### Prompts that produce pictures rather than CSS
An earlier project asked for "flat geometric shapes in the deck's colours" and got exactly that — a bar, a wedge, a rectangle — which read on the page as more CSS than image. The user's reaction was *"I don't see any image."*

**Scenes, not diagrams.** A photographic or illustrative situation with a subject, a light source and a mood.

- Reserve dead space for type **inside the photograph** (e.g. "the left 36% of the frame is quiet and unlit") rather than painting a scrim over it afterwards.
- Ban any colour that competes with a signal colour used in the design.
- Keep one style spine across a whole set — same light, same lens, same palette — or the images will not read as a family.

**The shipping test:** hide the type, show the image for two seconds. If the viewer names a generic category ("warehouse photo") instead of the idea the image is meant to carry, regenerate.

### Reference images
`--reference logo.png` uploads a brand cue. Strength is `LOW` on purpose — `MID` and above make the model try to redraw the reference instead of taking colour from it.

---

## Working together

The strong pattern, and the reason these live in one skill:

1. Ask **Terra** for the art brief in the target language and register — it writes better scene descriptions than a bare prompt, and catches clichés.
2. Feed that brief to **Leonardo** as `--prompt-file`.
3. Review at full size, then iterate the brief, not the model.

---

## Gotchas already paid for

- `public: false` is **required** in the request body — omitting it returns a bare `VALIDATION_ERROR` on several models.
- `nano-banana-pro` maps to the API id `gemini-image-2`. The scripts handle this; hand-rolled calls do not.
- The response reports the **requested** dimensions, never the produced ones. Only measuring the bytes tells the truth — see ASPECT RATIO above.
- Poll `v1/generations/:id`. `v2` only queues.
- Downloads need a browser User-Agent (the CDN 403s Node's default) and a re-encoded path (an em-dash in a prompt becomes a filename that returns an 87-byte error page). The scripts check the byte size to catch it.
- Generate **sequentially**. A parallel burst queues behind itself and makes failures impossible to attribute.
- A `FAILED` generation may still be charged — Leonardo quotes the price at queue time. The error message carries the quoted cost; report it rather than silently retrying.
