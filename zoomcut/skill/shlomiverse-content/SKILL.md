---
name: shlomiverse-content
description: How content gets onto the Shlomiverse (shlomiverse.com - the wiki, character pages, the links page, the chat) from ANY computer or session without breaking the site - videos, characters, profiles and bios, family links, portraits / profile pictures, games, sites, stories, hiding something. The site is composed only from the database; every change goes through one door (versePublish). Use whenever a session adds or changes a character, a profile, a picture of a character, a game, a video or a story, runs scripts/wiki/build.py or push.cjs, or when something on the site looks missing / broken ("all the images are gone", "who broke the site", "the video isn't on the page").
---

# Shlomiverse content - one database, one door, two computers

> **PICTURES COST HALF - his rule, 2026-12-02** ("super important to cut in half - it has lots of impact on my expenses";
> still "good quality videos"). Before making ANY picture read the `openai-leonardo` skill -> "PICTURE COSTS": LOW for
> anything blurred / small / behind something / an options round / a mockup or concept; MEDIUM only for the final piece
> seen sharp (a face, words, an end card); never HIGH; references shrunk (512 px wide for a place / style, 768 for a face);
> the smallest size sharp where it lands; options = one LOW labelled sheet. **No Leonardo** - OpenAI GPT Image direct;
> videos = Seedance through Piko. Report the $ the tools print.

**Words:** every line a visitor reads uses one vocabulary - תושבים (never דמויות), המייסדים (never "לשלומי"), a real world
(never parody / episode / fans). Read `words.md` (this folder) before writing any copy.

His rule (2026-11-05, after a laptop build took every face but Asaf's off the site): **"I work from two computers and they
must not ruin each other. A new video, a new character, a new profile image - none of it can break the site. It
shouldn't come from git."**

## Where everything lives

| What | Lives in | Written by |
|---|---|---|
| Videos | Firestore `catalogVideos` + `catalogTranscripts`, files `gs://shlomiverse-media/wiki/v/` | versePublish `op: video` (Shlomiverse Studio's Send, `zoomcut/render/verse.mjs`, insta-to-verse, push.cjs adds missed ones) |
| Characters (page + the chat's full profile) | Firestore `catalogCharacters/<id>` | versePublish `op: sync` (push.cjs) / `op: put` (content.mjs) |
| Series (worlds) | `catalogSeries/<id>` | the same |
| Games | `catalogGames/<id>` (from each game's `game.json`) | the same |
| Sites | `catalogSites/<id>` (title, picture, about, whose, topic) | the same |
| Portraits | the FILE `gs://shlomiverse-media/wiki/img/c/<id>.jpg` - a character has a face when its file is there | `content.mjs portrait`, or push.cjs (only a newer file) |
| Stories | Firestore `stories` | `scripts/story.mjs` (verse-story skill); a video story also becomes a video |
| Every change | `catalogLog`: what, which fields, the value before, who (computer + session), when | automatically |

**Every video carries its words (his rule 2026-11-22, "super critical").** `catalogTranscripts/<id>.text` = what is said
(a speaker per line, "חני: ..."), `.onScreen` = the words on the screen - the chat's memory of the resident, the comments,
the titles and the editor all read them. versePublish refuses a NEW video without `transcript` (no speech at all =
`"(בלי דיבור - מוזיקה, והמילים על המסך)"` + `onScreen`). The Studio sends its subtitle layers (`render/verse.mjs`
sentWords) and refuses to send a project with a voice and no subtitles. Check / fill: `node scripts/verse/video-words.mjs
--check` (nothing paid) -> `--out w.json` (subtitles from the Studio project on this computer, else the sound heard, else
frames read) -> read and fix w.json -> `--post w.json`.

`wiki.json` (the site) and `wiki-brain.json` (the chat) are **composed on the server from the records** after every
change, and again every 15 minutes (`verseHeal` - anything that wrote them behind the records' back is put right).
Nobody writes them by hand, and nothing a computer has or lacks can take anything off the site.

Characters and worlds have NO files (since 2026-11-06): their records are the only copy, changed through the studio or
content.mjs. The files still in git (`scripts/wiki/copy.json` for videos' titles, `game.json`, the pages) are the
**workshop** for those - not the site; they reach it only as changes (build.py + push.cjs syncs games and sites).

## The rules the door keeps (techietech-api/content.js)

- **Nothing is ever removed by a sync.** A character, video, game, site or portrait missing on a computer stays live.
  Something leaves the site only by `hide` (and comes back by `show`).
- **Nothing is ever blanked by a sync** - an empty bio / relations / site on a computer keeps the live one. Emptying a
  field on purpose = `content.mjs put ... --clear <field>`.
- **Three-way per field.** A sync writes a field only when that computer's files changed it since the value that
  last came from files. So an edit made through `put` (from the laptop, from a session, from the API) stays until
  someone really edits that same field in the files again.
- **A computer behind git can't push** (push.cjs fetches and stops: "git pull, run build.py again, then push").
- **Files only move forward.** A video / portrait file replaces the live one only if it is different AND newer than
  it (a portrait keeps its original picture's time). An older copy on the other computer never comes back.
- **The site never goes out half-empty**: a compose that would show fewer than half of the characters stops, and the
  live file stays.

## How to do each thing

Run from `c:\workspace\BoostMind`. `git pull` first, always.

**A new character, a bio, family links, a tagline, catchphrases, a world** - straight into its record (the database is
the ONLY copy since 2026-11-06 - no character.json / profile.md / index.json anywhere, his ask: "I don't want duplication
and git stuff where we don't need it"):
- in Shlomiverse Studio's Characters page (localhost:4747 - it reads and saves the records), or
- `node scripts/verse/content.mjs put character <id> --file patch.json` - `patch.json` = `{"tagline": "...", "bio": "..."}`
  (Hebrew ALWAYS through a file - the console mangles it). A new one needs `name` (+ `world`, `role`, `brief`...); a new
  world = `put series <url-id>` with title, world (the studio's world name), name, blurb, brief. Family links go BOTH
  ways (each side's `relations`). Emptying a field = `--clear <field>`.
- Live in seconds (the site + the chat composed again). Nothing to build, push or commit for a character.
- Read one: `content.mjs profile <id> --out p.md` (the writer's profile), `content.mjs get character <id> --out c.json`
  (the whole record). `content.mjs log character <id>` = who changed what.
- Fan copy for new characters (Terra): `copy_brief.py --only-missing` -> openai.js -> `merge_copy.py <answer.md>` puts it
  onto the records.
- A NEW resident also needs their gender for the chat's Hebrew ("הצטרף/הצטרפה", "מקליד/מקלידה"): `node
  scripts/v2-design/genders.mjs` (Terra reads only the new ones -> `v2/site/verse/genders.json`), copy it to
  `public/verse/`, commit, `bash scripts/deploy.sh`. Skipped = a woman "הצטרף" (his catch 2026-11-24 on Naomi).

**A portrait / profile picture:** `node scripts/verse/content.mjs portrait <id> <image>` - cropped 4:5 from the top to
480x600, live at once. Keep the original in `zoomcut/characters/<id>/portrait.jpg` on the computer that made it (git
ignores pictures; the live face is the bucket's file, not the folder's). Changing a face = edit THAT picture, change only
what he asked (feedback_change_only_what_asked).

**A resident's private working fields** (on the record, never on the site, never in the chat - the sheet stays who they are):
`filter` = the camera filter they're filmed with (`{app, url, name, note}`); `caption` = how he writes the text caption on their
videos (POV..., "האיש ... הזה", "אף אחד:" + a description - his pattern + examples, his own text). Both show in Backstage → דמויות;
`caption` is edited there or by his ChatGPT (MCP `update_caption_style`, read in `get_character`). Read: `content.mjs get character <id>`.

**A video:** never through these files. Shlomiverse Studio's Send (or `node zoomcut/render/verse.mjs <id>`), insta-to-verse for
old reels; `POST http://localhost:4747/api/ep/<id>/site` for one that missed it. It is a record by id: calling again
never duplicates.

**A story:** `node scripts/story.mjs ...` (verse-story skill). A video story is also a video automatically.

**A game:** its `game.json` (make-verse-game skill), the page deployed (`bash scripts/deploy.sh`), then build.py + push.cjs.

**A site / a new page:** deploy the page (`bash scripts/deploy.sh`), then build.py + push.cjs (it reads the page's
title / picture), then /all/ (CLAUDE.md). A site that residents are part of (`whose`) also gets its **`cast`** - `{"<resident
id>": "what they are on it, as the page shows it"}` (owner / employee / the shop's presenter whose photos are on it / the family
whose tree it is + the facts the page says about them), in English, through `content.mjs put site <id> --file c.json`. The
residents' chat reads it (the director's "places of their life"); without it they don't know their part in the site (his
comment 2026-12-06: Hani denied אופנת חני, where she is the presenter). Never shown on the site.
**Pictures its residents can send** (since 2026-12-11): `"pics": [{"img": "/<site>/img/x.jpg", "title", "about"}]` on the site
record (the file in git under public/, a path on shlomiverse.com). The director and the writer see them under that place and
send one as `[[pic:/path]]` when seeing it answers the visitor - drawn as a picture in the verse chat and in שמועס. First:
מאפיית ברכת השפע - the עיגוליות box front / back (all the hechshers) and the "ללא" series (allergens).

**A resident's app** (2026-11-30, first Noya's): the app page deployed, then `content.mjs put site <id> --file r.json` with `topic: "app"`,
`whose: ["<resident>"]`, url, title, tagline, about, img (1200x630), host, no `in`. Its card shows on the resident's page above the games, the chat
knows it as a site, /sites leaves it out. No code. Example: scripts/releases/noya/app/site-record.json.

**A sponsored banner ("ממומן" - a sponsor from his videos, first עיגוליות, 2026-11-09):** one record in Firestore `ads/<id>`
(techietech-api/ads.js, the site's verse/ads.js). Write `scripts/verse/ads/<id>.json` (sponsor, href, places: `home` /
`c/<character>`, a wide 4:1 picture + a ~2:1 phone card, optional coupon with its code - the code reaches citizens only),
then `node scripts/verse/ads.cjs put scripts/verse/ads/<id>.json` - live within a minute, no deploy. `off <id>` / `on <id>`,
`list` (with how many citizens took the coupon). The pictures: GPT Image, in the approved slot look (scripts/v2-design/ad-slot.mjs).

**A paying customer's banner** (2026-12-13, Midrag first) = the same record + `customer: "<id>"` (`node scripts/customers/customer.mjs list`): always
shown, before our own banners, marked as paid by name, opens in its own tab. `video: ["<video id>", ...]` = a second link on a regular banner,
"לסרטון", to the first of them that is up (a thin strip has no room for it). Its phone picture is low, 1200x250; `videoAt: {"card": [x, y, w, h, 1200], "wide": [x, y, w, h, 1600]}` puts
that link inside the picture, where the picture leaves room for it (Midrag: his ask). Moving = an animated .webp. Put it with `"live": false`, then `on <id>` only after his OK of the
picture. Its data (seen / pressed / pressed to the video, per day, where, from where) is counted apart, per customer, never in the site's statistics:
`shlomiverse.com/customers/<id>/stats` (`techietech-api/custstats.js`, `verse/custhit.js`; a paid button at a video's end counts there too).

**Take something off / bring it back:** `node scripts/verse/content.mjs hide <kind> <id>` / `show <kind> <id>`
(kind: character | series | game | site; a video: `hide video <id>`).

**Look before you change:** `content.mjs get character <id> --out x.json` (read x.json with the Read tool),
`content.mjs list character`.

## When something on the site looks wrong

1. `node scripts/verse/content.mjs log --limit 50 --out log.json` - every change with the computer / session that made it
   and the value before. That answers "who broke it".
2. Put a field back: `content.mjs put <kind> <id> --file before.json` with the value from the log.
3. Faces missing = a portrait file missing from `wiki/img/c/` (`gcloud storage ls gs://shlomiverse-media/wiki/img/c/`);
   upload it with `content.mjs portrait`.
4. `content.mjs rebuild` composes the site again from the records.

## Never

- Write `wiki.json`, `base.json` or `wiki-brain.json` in the bucket yourself, or copy a whole list from one computer.
- `--allow-...` style overrides, or deleting records in Firestore - hide instead.
- Push from a computer that is behind git, or skip the `--dry` read when you changed profiles.
- Print or commit `VERSE_PUBLISH_KEY` (the scripts read it from `zoomcut/.env`, else Secret Manager).

The code: `techietech-api/content.js` (the rules), `catalog.js` (compose), `publish.js` (the door: ops `put`, `sync`,
`hide`, `get`, `list`, `log`, `uploadUrl` kind `portrait`, `rebuild`, `video`). Tests:
`techietech-api/test/content.emu.mjs` (the real data in a local database = the same site; every rule above).
