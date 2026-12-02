# BoostMind - the Shlomiverse | שלומי זוין

This repo and its Firebase project (`boostmind-b052c`) are **the Shlomiverse**: Shlomi's comedy world and the business
built on it - the links page (his bio link), the characters' wiki, the characters' sites, Hani's games, the stats, and
Shlomiverse Studio (`zoomcut/`, was "Sketch Studio"), the editor he makes his videos with.

**Only the Shlomiverse lives here** (since 2026-10-31). Everything else has its own repo and Firebase project, so a
Shlomiverse deploy never touches it:

| What | Repo | Project / address |
|---|---|---|
| Client proposals, the Boostart "about me" page, XPLACE outreach, the `proposal-doc` skill, old demo sources | `c:\workspace\boostart` | `boostart-pro` → https://pro.boostart.io/ |
| Wholos (the app, its server, landing page, marketing - `MARKETING.md`, `BRAND-PLAYBOOK.md`) | `c:\workspace\wholos` | `wholos-app` → wholos.com |
| The Vault, the Chavushim book, Fleet's data | `c:\workspace\shlomi-tools` | `shlomi-tools` |
| Veyra (was `findom/`) | `c:\workspace\veyra` | `veyra-queens` |
| The trip planner and its chat server | `c:\workspace\trip-planner` | `boostart-trips` |
| KiloAWeek (קילו בשבוע - the weight app) | `c:\workspace\kiloaweek` | `kiloaweek-app` → https://kiloaweek-app.web.app |

**One exception (his call, 2026-11-12):** KiloAWeek's server runs in THIS project - functions `kawApi` + `kawReminders`
(me-west1, functions codebase `kiloaweek`, deployed only from `c:\workspace\kiloaweek`; they read/write `kiloaweek-app`'s
Firestore). A `techietech-api` deploy never touches them (other codebase) - never delete them as strays.

Old links to any of them redirect from here (`firebase.json`). Work on one of them happens in its repo - read its
CLAUDE.md. Don't add anything that isn't the Shlomiverse to this repo or project.

The Shlomiverse's address is **shlomiverse.com** (same site as boostmind-b052c.web.app, so old links keep working).
Push notifications and the "add to home screen" app belong to that address.

**Until Wholos's switch is finished** its live pages (`public/wholos*`, `public/marketing*`, `public/matzav*`,
`brand-strip`, `meeting-sergio`, `trial-options`, `uploads`, `wellbeing`, `breathe`) stay in `public/` as frozen
copies, because wholos.com is still served from this site; `public/home.html` sends wholos.com to `/wholos/`. Don't
edit them here - Wholos work happens in `c:\workspace\wholos`.

## A new page or site - every session, every time

Shlomi found new sites missing from his lists because some sessions never added them. **A new page under
`public/` (or a site elsewhere) is not done until it is listed:**
- **/all/** - his private index of everything: `python scripts/all/catalog.py`, then
  `firebase deploy --only functions:stats` from `techietech-api/`.
- **A character's site / part of his comedy world (the Shlomiverse):** also the sites strip of the links page
  (`public/links/index.html`), the character's record (`site`, through Shlomiverse Studio or `content.mjs put`) and
  its world (a series record), and the sites table in `zoomcut/skill/edit-video/wiki.md`.
- **A form that sends anything** (an order, a booking, a question, a CV) needs a Google account first - his rule,
  so every sender's email reaches /backstage/ (אנשים): load `/verse/site-signin.js`, `await SiteSignIn.ensure('<site>')`,
  send its token as `authorization: Bearer`; add the site to `SITE_NAMES` in `techietech-api/index.js` and `SITES` in
  `public/backstage/index.html`.
- **A game for a character** (Hani's playhouse or anyone in the verse): load the `make-verse-game` skill
  (`zoomcut/skill/make-verse-game/`) - games live at /hani-games/<slug>/ or /<character>-games/<slug>/ (on the character's wiki page), never on Plaxzy.
- **A finished video** reaches the wiki and the links page by itself when it is published from Shlomiverse Studio
  (a "Shlomiverse" job, through the Shlomiverse's publish API - the list of videos lives in the database since
  2026-11-05); one that missed it: `POST http://localhost:4747/api/ep/<id>/site`, or `node zoomcut/render/verse.mjs <id>`.

## AI keys - every call is counted on Backstage → הוצאות (his rule, 2026-11-06)

Backstage shows what the AI costs by asking OpenAI / ElevenLabs what each key spent - nothing is counted by us, so a
call made with the wrong key is spent but never seen (or shows as someone else's). **Any OpenAI call a session makes
for the Shlomiverse - an image, a mockup, copy, Terra (always Terra - never SOL), a transcript, a script you write yourself - uses the
design key: `OPENAI_API_KEY` in `scripts/design.env`** (git-ignored; missing on a computer → `node scripts/design-env.mjs`
writes it from Secret Manager). Read it from that file inside your script; never print it.
- Never the Aspect key (`aspect-agent-server/.env`), never Plaxzy's (`~/.plaxzy/openai-env.sh`), never `BoostMind/.env`
  (revoked) - their spend doesn't show as the verse's.
- The studio's own code and its tools (`zoomcut/tools/leonardo.mjs`, `elevenlabs_music.mjs`) use `zoomcut/.env` - the
  studio's OpenAI + ElevenLabs keys; that counts as the studio. ElevenLabs from a session = that same key.
- The live site's features use their Secret Manager keys (`VERSE_SITE_OPENAI_KEY`, `WIKI_OPENAI_KEY` for the chat,
  `MIND_OPENAI_KEY`); a new live feature takes the site key, or a new key named `shlomiverse-<area>` in the OpenAI
  project "Shlomiverse" (costs.js reads the area from the name).
- **Piko** (shlomiverse.com/piko/, `techietech-api/piko.js`, API: `techietech-api/piko-api.md`, online at https://shlomiverse.com/piko/api/docs) - his own picture + video
  maker: OpenAI on `VERSE_PIKO_OPENAI_KEY` (key `shlomiverse-piko`), videos on EvoLink (`EVOLINK_API_KEY`, Seedance 2.0 Mini -
  takes real faces, ~5x cheaper than Leonardo). Other tools call the same API with their own key (`scripts/piko/client.mjs`).
- Already wired: `openai.js` - the OpenAI helper, any model (the openai-leonardo skill, in `zoomcut/skill/openai-leonardo`; a computer installs it once with `node zoomcut/skill/openai-leonardo/install.mjs`; inside this folder it always takes the design key), `oai-image.js` (stories, games),
  `clean-words.mjs`, `build.py`, `reel.py` and the design scripts under `scripts/`.
- **Pictures cost half - his rule, 2026-12-02** ("super important to cut in half - lots of impact on my expenses"; still good
  quality): before ANY picture read the `openai-leonardo` skill -> "PICTURE COSTS". LOW for anything blurred / small / an
  options round / a mockup; MEDIUM only for the final piece seen sharp (a face, words); never HIGH; references shrunk (512 px
  for a place / style, 768 for a face); a video set = `zoomcut/tools/leonardo.mjs set` (~$0.023). **No more Leonardo** -
  pictures on OpenAI direct, videos = Seedance through Piko.
- **A function never binds `studio-keys` (`secrets: [...]`)** - read it at the moment it's needed, version `latest` (as
  `techietech-api/page.js` `studioKeys()` does). A bound secret pins the version live at deploy, and the Studio replaces
  `studio-keys` and destroys the old versions on every key change (`zoomcut/render/cloud/keys.mjs`: any edit to `zoomcut/.env`,
  its own Instagram / TikTok token renewals). 2026-11-19: adding the Twilio keys to `zoomcut/.env` destroyed the version
  `versePage` was pinned to, and every /v/, /c/ and /play/ link was a 500 for ~11 hours. A function's own secret that only
  gets a new version by hand: after changing it, redeploy every function that uses it (`grep -l "<name>" techietech-api/*.js`).

## Plans for his approval - Backstage → תוכניות (since 2026-11-06)

**Never ask him for his owner key** (his rule, 2026-11-17): the Backstage tools (plan.mjs, event.mjs, story.mjs, notes.mjs,
chat-notes.mjs) find it by themselves - `scripts/owner-key.mjs` reads `OWNER_KEY` from `scripts/design.env` (git-ignored; never in
git, the repo is public). He says "put it in Backstage" -> you publish it.

A plan, brief, draft or set of mockups for something new in the Shlomiverse goes to **Backstage → תוכניות**, not to
a loose file: he reads it there, comments on any part (a heading, a mockup, a table row) and approves or asks for changes.
A plan = a folder with `index.html` (mockups as `<img src="img/NAME">`) + `img/` - **start from `scripts/plans/template/`**
(mobile first: he reads it on his phone; check it at 360px, no sideways scroll). Mockups by GPT Image (his rule), at LOW quality (drafts - "PICTURE COSTS" above).
`node scripts/plans/plan.mjs publish <folder> --id <plan-id> --title-file t.txt --summary-file s.txt`
(Hebrew through files), `... comments <plan-id> --out c.md` (read it before building), `... reply <plan-id> --file r.txt --to <comment id>`.
Re-publishing the same id = a new version, back to "waiting for him". Private: Firestore `plans` + the private bucket
`shlomiverse-studio/plans/` (techietech-api/plans.js). Build only what he approved.

## His comments on the chat - Backstage → שיחות → הערות (since 2026-11-12)

He reviews the characters' conversations from time to time and comments (what he didn't like, a question) on a whole
conversation or one answer. When he says "read my comments": `node scripts/wiki/chat-notes.mjs open --out c.md`
(each comment + its whole conversation + what the chain's steps decided), then **discuss with him first** - what each
needs (an engine / architecture change in the chain `techietech-api/wiki-deep.js`, a prompt, or character-specific only
when nothing else works) - handle what you agreed, and answer under the comment (`reply <id> --file r.txt`).
The chain (since 2026-11-12, his rule: at most 4 steps): direct (the strategy) -> search -> history -> talk (Terra writes the
Hebrew). The character page (Backstage → דמויות, the record's `sheet`) is the ONLY truth about a character - never feed the chain
other record fields; a profile problem goes to him. The director runs on Sonnet once `DIRECTOR_SONNET = true` in
`techietech-api/wiki.js` + the secret `WIKI_ANTHROPIC_KEY`; test first: `node scripts/wiki/director_test.mjs --brain b.json --out r.md [--sonnet]`.

## Content - the database, never git (his rule, 2026-11-05)

He works from two computers; **nothing either one has or lacks may break the site.** Everything the Shlomiverse shows -
videos, characters, profiles, family links, portraits, games, sites, stories - lives in the database (one record each;
portraits = files in the bucket), and the site + the chat are composed from it on the server. **Characters and worlds
have no files at all since 2026-11-06** (no character.json / profile.md / index.json): Shlomiverse Studio and
`content.mjs put | profile` read and write the records. One door (versePublish):
`node scripts/wiki/push.cjs` after build.py (sends only what this computer's files changed; never removes, never blanks,
stops when behind git) or `node scripts/verse/content.mjs put | portrait | hide | log` from anywhere. **Read the
`shlomiverse-content` skill** (zoomcut/skill/shlomiverse-content) before adding or changing any content;
`content.mjs log` answers "who changed what".

## Online play (Shlomiverse Online, since 2026-11-12)

Two-player games in the verse talk through ONE platform, never their own sockets: the game calls `window.VerseNet`
(`/verse/game-frame.js`), the verse page holds the connection + the shared lobby (`v2/site/verse/net/` - README there).
Transport now = Firebase **Realtime Database** `boostmind-b052c-default-rtdb` (europe-west1) behind a seam (`net/rtdb.js`;
`net/ws.js` = a Cloud Run relay later, if a game is a hit). No function per move - the regular `verse` server sees
nothing. Locks: `database.rules.json` (signed-in, own slot, turns, size caps, one open room per user) - deploy with
`firebase deploy --only database --project boostmind-b052c`. Kill switch: `/net/open` (false = no new rooms). Cleaner:
`verseNetSweep` (`techietech-api/net.js`, every 15 min). Cost: per GB downloaded (10 GB/month free; a match is ~30-150 KB) -
Firebase console -> Realtime Database -> Usage. First games: the meetings hub's Callio + online Meetly / Teamz / Zoomba
(`public/techytech-games/meetings/`, tests `scripts/techytech-games/meetings/tools/t4-online.js`, `t5-races.js`).

## Log what you ship - the events log (his ask, 2026-11-16)

He reads the stats as "before / after" a change: Backstage → סקירה shows a marker on every day chart and an "אירועים" card (7 days
before vs 7 days from). **Anything that could move the numbers is logged the day it goes live**: a release or a visible change, a mail
to everyone, a new game, a marketing push, an outage. `node scripts/stats/event.mjs add --day YYYY-MM-DD --kind
release|mail|content|marketing|incident|other --title-file t.txt [--note-file n.txt] [--link URL] [--at HH:MM] [--counts video,view]` (Hebrew through files; `list`, `edit <id>`, `del <id>`).
`--at` = the time it went live (Backstage's "since the event" button starts there); `--counts` = numbers your change counts differently
from now on (a new player counting plays its own way) - Backstage then won't compare them across it.
Data: Firestore `siteEvents` (techietech-api/siteevents.js, verseOwner ops `events`/`eventAdd`/`eventEdit`/`eventDel`).

## SMS from "Shlomiverse" (since 2026-11-19)

Any session can text a person from the sender name **Shlomiverse** (Twilio, his paid account; keys found by themselves -
env, `zoomcut/.env`, else Secret Manager; never print them). `scripts/greetings/sms.cjs`:
- a greeting: `node scripts/greetings/greet.cjs send <id> --yes` mails AND texts the requester by itself; a greeting already
  sent without one: `node scripts/greetings/sms.cjs greeting <greeting id> --yes` (his own embassy text, the requester's first
  name, תושב/תושבת by the resident's gender).
- any other text: `node scripts/greetings/sms.cjs send <phone> --file msg.txt --yes` (Hebrew ONLY through a file).
Rules: **only where we have a mobile number** on record (a request's `phone`, else a `contact` that is a number) - no number =
no SMS, never guess or look one up; **only after his OK for that exact message** (`--yes` = he approved it); one-way - a reply
to the SMS reaches nobody, so put the link in the text and never ask them to answer; Israeli 05x numbers become +972 by
themselves. Test to himself: `sms.cjs test 0545567213`.

## Deploy

```bash
bash scripts/deploy.sh
```

**The live site is exactly what is pushed to git** (his rule, 2026-11-12, after a deploy from the other computer took ~850
files off the site). Everything the site serves is in git - pictures, videos, sounds, every game (Hani's too: no more
releasing onto live from outside git). Before every hosting deploy (this script, a bare `firebase deploy`, either
computer) `firebase.json` "predeploy" runs `scripts/deploy_check.py`: it stops the deploy when this computer is behind or
ahead of `origin/main`, or when `public/` has anything not committed. So: commit -> `git pull --rebase` -> `git push` ->
`bash scripts/deploy.sh`. A draft on a preview channel: `SITE_PREVIEW=1 firebase hosting:channel:deploy <name>`.

Other sessions deploy this same folder, so a draft waiting for Shlomi's approval stays out of `public/` (an uncommitted file there stops every deploy).
