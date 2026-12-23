# The Shlomiverse, the links page and his channel's images

His world on the web, built 2026-10-24. Everything here is filled from the studio's own data: the characters
(`zoomcut/characters/*/character.json`) and the finished exports (`zoomcut/episodes/<id>/out/<id>.mp4`). A video you
finish in the studio is not on the site until you run the steps below.

## Addresses
| What | Where | Files |
|---|---|---|
| **Links page** - the link in ALL his social bios | https://shlomiverse.com/links/ (old: boostmind-b052c.web.app/links/ - same site) | `public/links/index.html` |
| **שלומיוורס** - the wiki of every character, every video, and a chat with each character | https://shlomiverse.com/wiki/ (old: boostmind-b052c.web.app/wiki/ - same site) | `public/wiki/index.html`, data = the database (composed into gs://shlomiverse-media/wiki/data/wiki.json on the server; no copy in git) |
| **His analytics dashboard** (private: his link with the key, or the code box - once per device) | https://shlomiverse.com/stats/ (old: boostmind-b052c.web.app/stats/ - same site) | `public/stats/index.html` |
| **Everything he runs** (private: his link / code, once per device): every page, the Vault, tools, servers | https://shlomiverse.com/all/ (old: boostmind-b052c.web.app/all/ - same site) | `scripts/all/catalog.py` -> redeploy `stats` |
| The characters' own sites | the table below | `public/<site>/` |

**Every character site** (each character's profile has it as `site.url`, each world - a series record in the
database - as `site`; the Characters page shows it; keep all three in step):

| Site | Whose | Files / deploy |
|---|---|---|
| https://techytech.web.app (+ the same at /techietech/) | Techy-Tech: Amir, Ofer, Ronit, Gilad, Daniel, Erez, Hani, Ido, Lior, Osnat, Rami, Sagi, Tamir, Tzvika, Vova, Yaniv, Dr. Yoav | `public/techietech/` - BOTH: `sh techietech-site/deploy.sh` and `firebase deploy --only hosting` |
| /yotamverse/ | Yotam (works at Techy-Tech, his own multiverse site) | `public/yotamverse/` |
| /ayelet/ | Ayelet Hashachar (תדר) | `public/ayelet/` |
| /demokratovich/ | Rabbi Demokratovich + the Rabbanit (קהילת שערי בג״ץ) | `public/demokratovich/` |
| /dorit/ | Dorit Mercury (astrology) | `public/dorit/` |
| /avi-balloons/ | אבי בלונים ואירועים - the gym guy's (Avi's) balloon business, "סוגרים קשת, סוגרים פינה". The no-helium package (149 ₪, hung from the ceiling down - "אותו דבר בדיוק") is the star; "30 בלוני הליום" 200 (only 10 with helium - "בלון הליום זה סוג הבלון") / 400 / Full Helium 800 (gym-3, 2026-12-17). Since gym-3 (Midrag): a "בלוני הליום ≠ בלונים עם הליום" section, his low Midrag rating in Midrag's look (#midrag, 3.92, made-up reviews) and a Midrag strip + ad to the agent (wa.me, track midrag-agent:*). Quote -> siteLead `avi-balloons` (2026-11-01) | `public/avi-balloons/` |
| /neve-tidhar/ | המקיף נווה תדהר ("לומדים באחריות, צומחים יחד.") - a HIGH SCHOOL (תיכון, his correction 2026-11-10) - the school of Teacher Rosenblum (math, מחנך יא'2, 36 years), Principal Esther and Teacher Reut (the gifted class), built as the school's own straight in-house site (2026-11-10, his approved plan): today's notices (the protected-room drill, the ball found in the shelter, "שחר מכיתה יא'2 - נא לחזור לכיתה", parents' evening), Esther's letter ("דממה. לא צליל ולא תזוזה"), quick links, achievements (יא'2 "מתקדמת בהתמדה בשאלה 4"), staff (Esther, Rosenblum, Reut - math, the gifted class; a new one = copy one `<article class="person">`), the drill rules from rosenblum-1 (a commented spot for the drill video). Richer since 2026-11-10 (his ask "a real high school"): news, about + numbers, majors, school-life photos on the home; /neve-tidhar/staff/ (16 cards by department - 13 invented teachers with GPT Image staff photos in img/staff/, one "תמונת AI" note - + 8 more homeroom teachers as a list), /classes/ (י'-י"ב, each class's מחנך/ת, Reut's יא' מחוננים), /alumni/ (one class photo per מחזור: 1988, 1995, 2003, 2012, 2019 - no student portraits or names). Shared style.css / icons.svg / site.js. פנייה למזכירות -> siteLead `neve-tidhar` (Google sign-in) | `public/neve-tidhar/` (esther.jpg, rosenblum.jpg, reut.jpg, og.jpg = his face, git-ignored) |
| /ofnat-hani/ | אופנת חני - a modest-fashion shop on Rabbi Akiva, Bnei Brak. NOT Hani's shop: Hani Friedman is its presenter and model - she wears every mitpachat and outfit, very modestly (his correction, 2026-10-26). Order for pickup -> siteLead `ofnat-hani` | `public/ofnat-hani/` |
| /shefa-ad/ | שפע עד - the discount supermarket of Hani Friedman's world (haredit-2: the עיגוליות ברכת השפע she eats, the אבני בניין "לגו זה לגו-יים"); its weekly booklet, branches, hours to 16:20. The stories' end card points here | `public/shefa-ad/` (ads + end card: `zoomcut/episodes/_assets/haredit/ads/`) |
| /birkat-hashefa/ | מאפיית ברכת השפע - the bakery behind the עיגוליות (and גלגליות, challah, cakes); every product "נמכר בשפע עד" and links to /shefa-ad/ (and back). Its "collaboration" with Hani is super modest: she is never pictured - her husband Avraham Moshe holds the box "בשמה", a footnote says her photo is withheld for modesty. Packaging = Leonardo portrait mode with the עיגוליות box as the reference (same brand, new product), refStrength 0.5. **Products in his world never carry a real product's name** (his catch, 2026-10-28: "ערגליות" is a real product -> renamed גלגליות; check a name is invented before it goes on a package) | `public/birkat-hashefa/` (sources, collab poster + video end card: `zoomcut/episodes/_assets/haredit/bakery/`, `collab/`) |
| /friedman/ | משפחת פרידמן - Hani's family tree as Shterni's REAL bat-mitzvah roots project (his words, 2026-10-28: "keep it real" - no Shlomiverse links, no meta; a first page of cards was "terrible"). The page = ONE poster + her few words. The poster: Leonardo paints the tree from my layout sketch (`tree/layout.py` -> layout.png with 21 white frames, portrait mode refStrength 0.75 - it kept every frame in place), `frames.json` = the frames measured back (white blobs, cv2), the faces + name tags composed in `poster.html`, rendered at 2x. The verse (Psalm 1:3), once, big, in Ashkenazi STaM (`fonts/StamAshkenazCLM.ttf`, Culmus from Debian's fonts-culmus, GPL + font exception). LITVISH family (his call): fedoras, side-locks tucked, women in sheitels. Both grandparent couples (Friedman, Bnei Brak / Berger, Jerusalem), uncles/aunts יוסי+רחלי, אסתי+מנחם קליין, נחמן+פנינה ברגר, nine children (חיימי 9, פייגי 7 added; no studio profile yet). Leonardo made every child's portrait this time (one child, a sibling's portrait as the reference) | `public/friedman/` (all jpgs git-ignored; sources + prompts `zoomcut/episodes/_assets/haredit/tree/`) |
| /hani-games/ | המשחקייה של חני - Hani's kosher games corner (his ask, 2026-10-29): built by her sister-in-law פנינה ברגר (Hani's brother נחמן's wife, on the family tree) as her final project in a seminary track that trains Haredi women developers, and Hani reviewed every line (his story idea, 2026-10-29; launch story = `games/story.py`, Instagram + TikTok versions); a seal "כשר למהדרין · בהשגחה פרטית" (invented - never a real kashrut authority), a תקנון הכשרות (no ads, no chat, niggunim only, no links out, 20 minutes then תהילים), and it KEEPS SHABBAT: Friday sunset - 30 min to Saturday sunset + 40 min (Bnei Brak, computed in the page) it shows only a שבת שלום screen with a countdown; `?preview` opens it anyway. The games are built by OTHER sessions, each in its own folder (`ketoret/` = אבני בניין: מזבח הקטורת, `nisei-nissim/` = ניסי ניסים!) with a `game.json` the page reads for the card (title, tagline, status live/soon, cover.jpg 1200x900, badges, best.key = localStorage best score shown on the card). A new game = a folder + game.json + its slug in GAMES in the page. The song section "זוט חני" (his ask): the purple poster + the karaoke chorus (only the words "זוט חני" sung) on repeat from the first tap, framed as the song her Techy-Tech friends made her, with his note that the voice is AI, not a real woman, "בהיתר ובהסכמת הרב" (the site's own rule is no women's singing). Sound pack for the games: /hani-games/sounds/ (`games/sounds.py`). Analytics: site `hani-games`; events game_open (card click), game_start / game_over (the games report them, x = slug), song (x = zot-hani); /stats/ has a משחקים box | `public/hani-games/` (hero/og/icon jpgs git-ignored; sources `zoomcut/episodes/_assets/haredit/games/`) |
| /shmues/ (+ /shmues/app/) | שמועס - the kosher messenger of Bnei Brak (his idea, 2026-12-10): the in-world answer to "how do Litvish Haredim from Bnei Brak have WhatsApp?" - they don't, they have שמועס. A Bnei Brak company (no founder character - his call), looks and works like the green messenger but navy (logo: a speech bubble wearing a black Litvish fedora) - never the real app's name or logo. Invented supervision "ועד הדיבור הכשר · בני ברק". Company page (ways in: the filtered work computer, Saba's computer, the phone line *3070, a filtered phone with a letter; the filter; the video check + stamp; Shabbat; plans; the vaad's letter) + the APP: the visitor reads the Friedman family group, joins as a guest (sign-in, site id `shmues`) and writes - every message passes THE FILTER (ok / fixed / held - "חשש לשון הרע"), which also picks which family member answers; then that member answers through the chat's own chain (wikiChat with body.shmues, `techietech-api/shmues.js`, wiki-deep.js `scene`). Private chats with Hani, Avraham Moshe, Shindy, Perel, Saba Yitzchak, Shterni. Hani's videos are in the group's media, stamped "נבדק ✓ שמועס". Women's pictures hidden from the guest (outside the family). Keeps Shabbat. Facts: `zoomcut/episodes/_assets/haredit/shmues/FACTS.md`; launch ad (sufganiyot-ad method): `.../shmues/ad/shmues-ad.mp4` | `public/shmues/` built by `scripts/shmues/build.mjs` from `scripts/shmues/copy/*.json` (app code `public/shmues/app/app.js` by hand); test the chain: `scripts/shmues/test.mjs` |
| /aidentity/ | A-Identity. - the party of משה פ-AI-גלין, Feiglin as an AI agent (feiglin-agent-1, 2026-12-08). Immersive phone page in the video's "rise of the machines" look: a signal-hijack boot (the tap turns on the sound - the video's D1 bed looped, glitch + boom, synth blips), the cyborg poster as hero, the manifesto (6 principles, decrypting on scroll), the identity test (5 questions -> a rank -> an "agent ID card" canvas the visitor saves / shares), a ticker of agents joining, join = sign-in + siteLead `aidentity` (agent / human supporter), reply from פ-AI-גלין (replies.json). Copy by Terra from his speech; the video section shows itself once `v/aidentity.mp4` is there. Analytics site `aidentity`: enter, manifesto, quiz_start / quiz_done (x = rank), card_made / card_save / card_share, join_view / join_try / join_sent, video_play. noindex | `public/aidentity/` (sources `zoomcut/episodes/_assets/feiglin-agent/`, copy + og `scripts/aidentity/`) |
| /hindsight/ | Nahor (Zion) Minuf (HINDSIGHT VIP) | `public/hindsight/` |
| /homo-useless/ | Yuval (Kise) Noah Harari | `public/homo-useless/` |
| /ksa/ | KAPLAN STRATEGIC AI GROUP - Ronen Kaplan's boutique AI-strategy firm (the external consultant Techy-Tech brought in, the-consultant, 2026-11-18). Serious premium consulting site; the humour only in details (the KSA Framework™ has no Build stage, every client is a "very large global company", Discovery workshops are the flagship). Copy by Terra (scratchpad brief: facts + no's), fictional client wordmarks only. Contact form -> siteLead `ksa` (sign-in), reply from Ronen (replies.json) | `public/ksa/` |
| /hanoya/ | נויה שנקר - "הנויה", her podcast with herself (2026-11-29, the zugiyut-1 release). 21 pages played straight: 9 episodes, each with notes + a transcript of Noya interviewing Noya, the method, services, the journal, 4 texts, "התארחתי ב...", press. Built by `scripts/releases/noya/build.py` from `copy/*.json`. Form -> siteLead `hanoya` (sign-in) | `public/hanoya/` |
| /hanoya/app/ | Noya's app (2026-11-29): four tabs - the daily insight, the vision board, the episodes, saved insights - and the way into her game. Built by `scripts/hanoya-app/build.py` from `scripts/releases/noya/app/v3/app.json` | `public/hanoya/app/` |
| /noya-games/not-precise/ | Noya's game "זה מדויק לי" (2026-11-29): notes falling onto a page, a full row = an insight. Opens in the verse at /play/noya-games-not-precise | `public/noya-games/not-precise/` |
| /gil/ | גיל נווה – חיים מיטביים - Gil Naveh's longevity practice (2026-12-09, the gil release; short catchy URL - his rule). Multi-page like /hanoya/: home (numbers dashboard, live "עכשיו אצל גיל", testimonials, form), /gil/test/ (the freedom test - 10 q, % + bio-age, share), /gil/protocol/ (05:20-21:15 day + live now marker, stack, method מרחב חופשי), /gil/services/ (90-day 4,800 ₪, workshop, group walk, corporate talk; ?s=), /gil/journal/ (6 articles), /gil/about/ (timeline, media, FAQ). Night mode 19:00-05:20 (red light). Copy by Terra + his video lines. Built by `python scripts/releases/gil/build.py` from `scripts/releases/gil/src/` (edit there, not public/). Form -> siteLead `gil` (sign-in) | `public/gil/` |
| /poland/ | ואנחנו לאוטובוסים - Amnon Halperin's school journeys to Poland (2026-12-23, from the poland-guide videos). Multi-page: home (hero in the Krakow square, facts strip, live Poland clock + next 05:30 wake-up, 3 pillars, route preview, founder + numbers, quotes, form), /poland/route/ (8 days: real history + each day's logistics line from his videos + the schedule), /poland/amnon/ (the guide, 3 principles, link to /c/amnon-halperin), /poland/prepare/ (packing checklist kept on the phone, 6 rules, parents' FAQ). Built by `python scripts/releases/amnon/build.py` from `scripts/releases/amnon/src/` (edit there, not public/). Form -> siteLead `poland` (sign-in) | `public/poland/` |
| /alla/ | אלה רומנובה קלימנקו (record `alla`) - the older Russian music teacher's lessons page (2026-12-12, for the organ-teacher video). One simple page that looks like a student's father built it in 2003: lessons, a minute-by-minute lesson, a five-note exam on a small keyboard (she checks the notes AND the beat), repertoire (Bach and Ofer Levi treated alike), rules, prices, sign-up. Her picture by the piano = `img/alla.jpg` (GPT Image from his take, approved 2026-12-12; originals in `zoomcut/characters/alla/`). Form -> siteLead `alla` (sign-in), her reply in replies.json | `public/alla/` |
| /ami/ | העדג׳ים של עמי (record `ami`, 2026-12-14, his idea) - Ami's cheap-looking odds portal: a running ticker and betting lines opened on the day's REAL headlines (ynet, Walla, Maariv), with odds, an edge and Ami's reasoning that sounds right for a second. Visitors go with / against Ami (a slip kept on their phone), an edge calculator, his open tab; the red button "רוחמה נכנסה לחדר" turns the whole site into "נגרות ביתית עם אורן". Engine: `techietech-api/ami.js` (function `verseAmi`, `/ami/api`) - Terra at most once per 30 min and only while someone is on the page, $0.6/day cap, silent on a national-tragedy day; data `verseMeta/ami`. No real betting, no form. His picture = `img/ami.webp`, cut from his portrait (`zoomcut/characters/ami/`) | `public/ami/` |
| /dr-naomi/ | ד״ר נעמי־ציפורה בן־נון־פרידמן־שטרנבך - her clinic site "המחוג שבלב" (2026-11-22, the naomi release; his pick: mockup A, clinic first). A full-depth therapist-author site played straight: career timeline, the 5-stage method with durations, clinic process + Ramat HaSharon address + hours + price list, the NEW organisations program מאונבורדינג לבונדינג (12 weeks, two tracks, numbers, case study) behind a 'חדש' bar at the top, the book (cover B, 3D mockup, details, contents, praise, signed copy), podcast/radio/lectures linked to her live reels, DoulaSense AI waitlist, FAQ. Logo = scripts/releases/naomi/logo (pick in zoomcut/episodes/_assets/naomi/logo/PICK.txt). Copy by Terra. Form -> siteLead `dr-naomi` (sign-in). Her portraits + og.jpg git-ignored (his face) | `public/dr-naomi/` |
| **The chat knows a site only through a profile** | build.py `site_cards()` collects every site from a world's `site`, a character's `site` and their `links` (any shlomiverse.com / techytech URL) + every subfolder with a live `game.json`, into wiki.json `sites` (chat cards [[site:ID]]) / `site_list` (the page's sites row) and the brain's `sites` (the chat's map). A new site = put it in the character's `links` (or `site`), then build.py + push.cjs - no deploy (2026-11-01: the chat missed Hani's games) | |
| - (none yet) | Gen Z cashier, the gym guy + Sigal, the news anchor | a site of their own is welcome - ask him |

His own pages (not characters): /links/, /wiki/, /stats/, /all/ (above); the studio's public pages (still named Sketch Studio - the name the apps were registered with)
/sketch-studio/ (+ terms, privacy - for the social apps); /karaoke/. /micro-comedy/ is obsolete - never link it.

**A NEW site (a character's, or any page of his) is not done until it is in every list:** the character's profile
`site` (`POST /api/characters/<id> {patch: {site: {url, notes}}}`) and its world's `site` (`node
scripts/verse/content.mjs put series <id> --set site=<url>`) · this
table · the sites strip of the links page (`public/links/index.html`) · his private index /all/ (`python
scripts/all/catalog.py`, then `firebase deploy --only functions:stats` from techietech-api/) · `/t.js` analytics
(below). Then deploy - and say what else rides along (other sessions' unfinished pages, step 12).

Deep links into the wiki (use them in posts, end cards, the links page):
`/c/<character-id>` a character's page · `/v/<video-id>` plays a video ·
`/chat?with=<character-id>&ask=<question>` opens a chat with that character, already asking.

His socials (link all of them wherever socials appear): TikTok https://www.tiktok.com/@shlomizevin · Instagram
https://www.instagram.com/shlomizevin · YouTube https://www.youtube.com/@shlomizevin · Facebook
https://www.facebook.com/shazbak/ · X https://x.com/ShlomiZevin

## His channel's images
| What | Link | Size |
|---|---|---|
| Profile photo - studio, wigs on the shelf behind him (the links page uses it) | https://boostmind-b052c.web.app/links/shlomi.jpg | 880x880 |
| Older profile photo | https://boostmind-b052c.web.app/links/profile.jpg | 540x540 |
| Facebook cover - his character portraits fanned out + "שלומיוורס" | https://boostmind-b052c.web.app/links/img/fb-cover.jpg | 1640x624 |
| Facebook cover, sharp | https://boostmind-b052c.web.app/links/img/fb-cover-2x.jpg | 3280x1248 |
The cover is HTML with the real portraits (`scripts/wiki/fb-cover.html`, rendered by `node scripts/wiki/fb-cover.mjs`
into `scripts/wiki/work/`, then copied to `public/links/img/`). To change who is on it, edit the `ids` list in the HTML.
Keep the words in the middle: Facebook crops the sides on phones and the profile photo covers a bottom corner.

## A finished video -> the Shlomiverse (step 11 of the workflow)

**The content is live without a deploy (his ask, 2026-10-31: "adding videos will be without deploy, no code stuff").**
The wiki's videos, posters, portraits and `wiki.json` live in the bucket **gs://shlomiverse-media/wiki/** (public),
the chat's brain in **gs://shlomiverse-private/wiki-brain.json**. The wiki, the links page and the stats page read
`https://storage.googleapis.com/shlomiverse-media/wiki/data/wiki.json` - always, also on localhost (no copy in git or
on the hosting since 2026-12-18, his rule: everything comes from the database), and wikiChat reloads its brain from the bucket every 3 minutes. **Since
2026-11-05 both are composed on the server ONLY from the database** (characters, series, games, sites, videos - one
record each; portraits = files in the bucket) - **read the `shlomiverse-content` skill** (zoomcut/skill/shlomiverse-content).
A profile / copy change = `python scripts/wiki/build.py` + **`node scripts/wiki/push.cjs`** (`--dry` first: it lists
exactly which records and fields this computer changed; it never removes or blanks anything, and stops if this
computer is behind git), or `node scripts/verse/content.mjs put|portrait|hide ...` from any computer. No `deploy.sh`,
no wikiChat deploy. Deploy only when the CODE of a page or of wikiChat changes.

**UPLOADING A VIDEO TO THE VERSE - THE ONE PATH** (his ask, 2026-10-31: "super clear to the editor skill and zoomcut")
1. The video's project is finished and has its full export (`zoomcut/episodes/<id>/out/<id>.mp4`), and every character
   in it lists the episode in their studio profile's `videos`, or the project's `characters` has them (that is how the
   verse knows the cast). **Every video on the Shlomiverse is on at least one character's page** (his rule, 2026-11-05):
   Send shows "On the Shlomiverse" - who's in it, with a "Who's in this video?" pick when nobody is known (kept in
   publish.json `cast`; a video already up gets the change at once). Sent with no cast, the API's AI picks from the words
   and the job says so (`!` - check it there).
2. **He presses Publish** in the studio -> the studio queues a **"site" job** by itself (Jobs panel "Shlomiverse").
   No publish (an old video, a socials-only miss)? **`POST http://localhost:4747/api/ep/<id>/site`** - the queue keeps
   jobs one at a time. Only with the studio down: `node zoomcut/render/verse.mjs <id>` from BoostMind.
3. The job (`render/verse.mjs`, since 2026-11-05) sends it through the **Shlomiverse's publish API** (`versePublish`,
   techietech-api/publish.js): the web copy + poster made here, uploaded, the record in the database (`catalogVideos` -
   the list of videos lives there now, not in files on one computer) with its cast and words; the API's Terra writes the
   title / teaser the first time and a new cut keeps them. The wiki, the links page and the chat read the database. A
   character born in the video first gets its page (`publish_site.py --characters`: Terra's copy, build, push).
   Hide / show a video: /backstage/ סרטונים (the only way one leaves the site). Before 2026-11-05 this was
   build.py + push.cjs from this computer - a PC missing exports took 20 videos off the site.
4. It then checks **every other place** each character must reach and prints one `  !` line per gap: no portrait,
   a Techy-Tech person with no card on the company site, a character site with no links-page button, a character
   site that shows videos but not this one. **Act on every `!` line** (SKILL.md step 12): a wiki/profile fix = build.py
   + push.cjs; a page of his own site (the company site, a character site) = `bash scripts/deploy.sh`. The same lines
   reach his Telegram.
5. **A video is published only at `✔ on the Shlomiverse: <link>`** - give him that link.
Never deploy with a bare `firebase deploy --only hosting`: it can put old Hani game files back.
The verse is moving to **https://shlomiverse.com** (same site, same paths - every old link keeps working).

**Publishing a video = publishing it to his sites too** (his words, 2026-10-25: "this is part of publishing a video -
it should go to my site... everything just one direction"). ONE command does all of it, from `c:\workspace\BoostMind`:
`node zoomcut/render/verse.mjs <episode-id>` - marks the project done, web copy + poster, the record through the publish
API (Terra's title for a new video, a new character's page), checks the site lists it
(`✔ on the Shlomiverse: <link>`), and warns (`!`) for every place a character hasn't reached yet (see the one path above).
**The studio runs it by itself after every Publish** (since 2026-10-25, commit 72d08ff): a publish with any platform
out queues a "site" job (Jobs panel "Shlomiverse", one at a time - each deploys the whole site), Telegram with the ✔
link and any "!" warning, or the last log lines on failure. **By hand: `POST /api/ep/<id>/site`** (needs
`out/<id>.mp4`) - never the script straight from a session while the studio is up: the queue keeps deploys one at a
time. After a publish, check the Jobs panel's Shlomiverse job ended ✔ and act on any "!" (a Techy-Tech card).
Keep the script's `✔ on the Shlomiverse:` and `  !` line prefixes - the Telegram reads them. Three videos (dorit-1
and two Demokratovich) missed the site because their sessions stopped at the socials - a video is not published
until the ✔.
The steps it runs, for when one fails:
1. **Web copy + poster:** `sh scripts/wiki/encode.sh <episode-id>` (720p, ~10 MB, into `public/wiki/v/`).
2. **Fan copy** (the title and one-line teaser people see; a new character also gets a tagline, bio and 3 questions):
   `python scripts/wiki/copy_brief.py --only-missing`, then
   `node ~/.claude/skills/openai-leonardo/scripts/openai.js --in scripts/wiki/work/copy-brief.txt --out scripts/wiki/work/copy-answer.md --model gpt-6.1-terra` (from the repo: it takes the design key, which Backstage counts),
   read the answer, then `python scripts/wiki/merge_copy.py`. **Terra, never SOL** (his call - for everything, 2026-11-14). The copy lives in
   `scripts/wiki/copy.json` - fix a line there by hand any time.
3. **Build:** `python scripts/wiki/build.py` - it lists anything still MISSING (an encode, a copy line).
4. **Push:** `node scripts/wiki/push.cjs` (from BoostMind) - the wiki, the links page and the chat have it within
   seconds / 3 minutes. No deploy.
5. Check the video on the wiki (the character's page and the videos page) and tell him its link
   (`/v/<episode-id>`).
**Old videos are history, not news (his rule, 2026-10-31):** the wiki home's "סרטונים אחרונים" row, its characters grid
(newest videos first) and the links page's latest row are for what he makes NOW. Every video carries its real `date`
(an editor export: its export time; an old reel: its Instagram date) and the wiki sorts by it. His old Instagram reels
come in through the **insta-to-verse** skill (`scripts/insta/`, subtitles burned in) into `scripts/wiki/reels.json`
with `archive: true` - they sit on the character's page and the videos page at their own date and never in a
'latest' row (`fresh()` in public/wiki/index.html, `!v.archive` in public/links/index.html). Keep it that way in any
redesign. (`scripts/wiki/clips.json` - a link-only TikTok/Instagram video - is the older route; prefer the import.)

## The fan copy - how the wiki talks about the characters
- Inside the wiki the characters are **real people**: a fan wiki written from inside their world. Never "parody",
  "sketch", "character played by", never who plays them, never explain the joke - the facts themselves are funny.
- The profile's `brief` / `comedy` explain the joke (for us); the wiki's bio translates them into facts from their world.
- Modest: he didn't want to sound proud ("שלומיוורס" is the name he chose; no superlatives about him).
- **The characters in the studio are not his main ones** - he has many more, more successful characters with no videos
  here yet. Never frame the current cast as the core; a new character = a profile in the studio, then build.

## The chat (each character in their own voice)
- `techietech-api/wiki.js` - OpenAI **gpt-6.1-terra** (his choice over Claude), key in Secret Manager as
  `WIKI_OPENAI_KEY` (the project's `OPENAI_API_KEY` secret belongs to something else - never overwrite it).
- It knows the brain (full profiles + transcripts) the server composes from the database records (since 2026-11-05),
  read from gs://shlomiverse-private/wiki-brain.json every 3 minutes - **push.cjs after every build**, no redeploy (the bundled
  copy is only the fallback; redeploy wikiChat only when wiki.js itself changes).
- **The chain (2026-10-31, his ask - cheaper and smarter):** a question no longer carries the whole brain. The
  instructions = the rules + a short **map** (one line per character, an AI-written **card** per video - build.py writes
  the cards into `scripts/wiki/cards.json`, Luna, once per video). **One call that decides by itself (2026-11-01):**
  the answer call (Terra) gets what is already in hand (a character: themself + own videos; the guide: what the talk
  was about) and a `look_up` tool. Small talk is answered at once; a question about someone / what happened in a video
  makes it call look_up (by meaning - "the whispering teacher", "a video about an elevator", follow-ups) and a second
  call answers with their full profiles + transcripts. (Before, a router call ran before EVERY answer - "היי" waited
  1.1-1.8 s for nothing; now 0.6-1.0 s to the first word; questions ~2 s, as before.) Code:
  `techietech-api/wiki-chain.js` (base / lookupTool / merge); log lines `wikiChat one call` / `wikiChat look_up`.
  Timing test: `node scripts/wiki/speed_test.cjs`. Was ~1.3¢ a question cached / ~11¢ after a push and growing
  with every video; now ~0.4-0.75¢ a question live (~4¢ the first after a push), nearly flat as the wiki grows.
  **Who knows whom (his rule):** the guide knows everyone and keeps what the talk was about (Rosenblum, then Yotam -
  both answered). A character speaks only in their own voice and knows only their world (all of Techy-Tech know each
  other) and the people linked in `relations`; anyone else "I don't know them personally". Side-by-side test vs the old
  full-brain chat: `node scripts/wiki/chain_test.cjs` (~$1-3). Past ~400 videos: add embeddings as a first filter.
- In a reply, `[[video:id]]` plays that video inside the bubble; `[[char:id]]` offers "bring them into the chat".
- Safety it keeps: real distress / medication / money / law -> out of the joke, kindly, ERAN 1201. Ayelet and Nahor
  never give harmful advice to a real person.
- Local test with a working chat: `node scripts/wiki/dev.mjs` -> http://localhost:5180/wiki/ (kill it after).

## The links page - his rules
- It stays the hub (fast in the TikTok / Instagram in-app browser): the Shlomiverse first (on desktop a full-width
  hero with the wiki's walls of faces + "מי עונה?"), collaborations (WhatsApp + email, one tap), latest videos, the
  characters' sites. The faces and videos come from `wiki.json` by themselves.
- **No emoji as icons** - make the icon with Leonardo (3D clay, on the card's solid colour; `public/links/img/`).
- No "נעים להכיר", no "בין השאר" line. His photo is never stretched or covered (his face looked low).
- **The spotlight** (`<section class="spot">`, right under his socials on the phone, a banner above the hero on
  desktop): ONE slot for whatever he is pushing now (first: Hani's playhouse). His focus moves between characters, so
  it is a slot, never a permanent favourite: to move it, replace that section (picture, pill, title, line, links, the
  row of five) and set `--spot` to that world's own colour; small images go in `public/links/img/spot/`. The pill
  always says "עכשיו בשלומיוורס" (his pick) - never describe the content ("חדש · 4 משחקים" was wrong; "עכשיו בפוקוס" dumb). Clicks count as `site` and as
  `click` `spotlight:<data-spot>` in /stats/.
- **The wordmark is two-tone everywhere:** שלומי in the text colour, וורס in orange (`שלומי<b>וורס</b>`), like the
  FB cover and the YouTube banner. Never one colour.

## His analytics (own, not Google Analytics)
- `public/t.js` on every page; the wiki and links page add their moments with `window.track(event, target)`.
  A new page of his needs `<script src="/t.js" data-site="<id>" defer></script>` (add the id to SITES in
  `techietech-api/analytics.js`). Write that tag with an editor or Python - Git Bash turned `/t.js` into
  `C:/Program Files/Git/t.js` once.
- Counted: views, characters opened, chats / messages / switches, videos played, the question box, searches, links out
  (WhatsApp, mail, socials, the sites), source (TikTok / Instagram / ...) and device. **Not stored:** IP, cookies,
  what people write to the characters. Events auto-delete after 90 days; daily totals stay.
- His own devices don't count (opening /stats/ signed in, or `?notrack=1`). Tests: a normal user agent (headless is
  dropped), then remove them: `node scripts/wiki/analytics_forget.js <visitorId>`; read the log with
  `node scripts/wiki/analytics_check.js`.
- Tag bio links per network for exact sources: `/links/?src=tiktok`, `?src=instagram`.
