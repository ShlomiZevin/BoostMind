# DRAFT 1 checked by the VRM (2026-11-29): `app/draft1/vrm/notes.md` - one round of fixes before Shlomi plays it.

# GATE 1 PASSED (VRM, 2026-11-29) - build the playable draft
Art sheet `scripts/noya-games/not-precise/art/gate1.jpg`: OK. Seven shapes, loose paper, notes built in code with painted paper texture + a mark per
kind: OK (the words must stay exact). Letter limits: `app/limits.json`. Draft for the VRM to check first; the VRM sends it to Shlomi.

# SHLOMI'S OK (2026-11-29) - BUILD TO A PLAYABLE DRAFT
His words: "game concept is ready, is great, but you know, do different shapes and do different wording and things like that. But it's great,
and you need to fit. And the name is זה לא מדויק לי, or opposite, זה מדויק לי."
- **Name (VRM): "זה מדויק לי"**; the throw-away button is "זה לא מדויק לי". Both of his, and the game is about fitting. He can still flip it.
- **Different shapes** (replaces "strips only" in idea.md): torn notes of different silhouettes - strips, steps, corners, a wide note with a torn-off
  bite - of 1 to 5 cells, our own set (not the familiar set of seven). They must FIT into each other. Words stay straight: they sit on the note's longest
  run. **Turning the paper over mirrors the shape**, like real paper, and shows the other side's words and kind. Still no rotation.
- A row made of parts of shapes: the row's sentence uses each note that has a cell in it, once. The plan has to say what is left of a note when only
  part of it is cleared (its words go to the first row that uses it; the rest stays as plain torn paper).
- **Different wording:** a big, varied word bank, from Voice (`app/words.json`, see below), never the same few words. Not just the neighbour and the lift.
- **Everything goes through the VRM** (his word, 2026-11-29: "You will update me about everything ... You are the responsible for everything"):
  questions and gates come to the VRM, never to him directly. No other session is asked for anything.
- **Gates (VRM checks, then shows him):** (1) one art sheet - the page, 8 note shapes in the three kinds, her four faces - (2) the playable draft, unlisted, at
  https://shlomiverse.com/noya-games/not-precise/?solo=1 . Nothing listed, announced or linked from /hanoya/ before he says release; VRM releases.
- The sheet's `parody` field no longer names anyone (deleted on his word, 2026-11-29).
- Paid: one sheet per gate, MEDIUM; HIGH only where make-verse-game says (cover / title / hero). Running cost in every report.

# CONCEPT 2 - THE CURRENT ONE (2026-11-29). Everything below about typing, the five-day place and "זה לא קטן" is OFF.
Shlomi on concept 1: "I don't see it, it's too hard to see ... both with her thoughts, but also interactive ... some sort of a game, with
mechanics that work ... maybe like זה לא מדויק לי, and it will be Tetris or something like this. ... None [reminders] in the first version."
The five-day place: "whatever you think" -> VRM: not in v1. Daily reminders: none in v1.
**The app = today's note + a falling-notes game, "זה לא מדויק לי".** Pictures: `app/mock/concept.jpg` (3 screens) - shown to him, waiting for his OK.
1. **הפתק של היום** (Voice's note) and one button: "לסדר לי את המחשבות".
2. **The game:** Noya's thoughts fall as torn paper notes into her open journal. Move / turn them to fill a row. A full row becomes ONE SENTENCE - an
   insight of Noya's made of that row's words; she is moved by it ("זה מטורף. זה מטורף."). The button "זה לא מדויק לי" throws a note away -
   limited, and it comes back later bigger. The page full = she has too much insight for one day.
   Three kinds of notes (the moment / the leap / the landing = blush / burgundy / gold): a row with all three = a sentence that really reads,
   worth more. That is the thinking; the rows must read well whatever the order (Voice writes the word bank).
3. **The end:** the best sentence as a page to share, signed by Noya. Sign-in = like every verse game (save the best), nothing more.
**Our own game:** falling-block puzzle as a genre, with our own pieces (paper notes), page, art, sounds, rules and name. No existing game's name,
pieces, colours, music or look.
Nobody types anything, so there is no private text, no distress screen and no AI on visitors.
Still design only, until his OK on the pictures. Then: the plan (`idea.md`) -> a playable draft on shlomiverse.com (unlisted).

**Plan = `app/idea.md` (app session), accepted by the VRM 2026-11-29:** two-sided paper strips (tap turns the note over, never rotates), a full row is
edited by Noya into moment -> leap -> landing, colour = kind only. Folder `public/noya-games/not-precise/`. Waits for Shlomi's OK on the pictures.
Cost so far: 36 concept-1 pictures, about $2 (the session's estimate) + 3 concept-2 pictures $0.14.

---
# App brief - Noya's app (release `noya`)
From: the Video Release Manager (VRM, session `boostmind-d1`). To: the app session ("Hanoya app for Shlomi verse").
Status: **design stage. Nothing is approved yet: no code, no page in `public/`, no deploy, until Shlomi OKs the concept and the mockups.**

## What Shlomi asked (2026-11-29, his words)
"I want to create now an app. Now, not a game, maybe a game, but more like an app for Noya, how she is managing her thoughts and
maybe the daily notes, like what she gives to her audience, things like that. Okay, so let's design it, prepare it. You are the
release manager, you have the session to work on it, but you need to coordinate all of the sites, character, voice, and so on."

## Who does what
- **The app session (you):** the concept's design, the mockups, then (after his OK) the build and the tests. Load
  `shlomiverse-game-creator` (the position) and `make-verse-game` (the craft) - it is an app, so take from them the makers, the
  phone rules, the draft rules and the tests, not the game mechanics. Design questions: ask Shlomi directly.
- **VRM (me):** the concept, the gate on every piece, the site (`/hanoya/` gets the app's card and menu line), the listings, the
  release, the stories and the marketing. If he says "release it" in your session, tell me; you never release or announce.
- **Voice** ("Shlomiverse Voice"): how Noya writes a note and talks inside the app - the copy goes through it.
- **Conversion** ("Shlomiverse Conversion"): the reason to come back tomorrow and when a Google sign-in is asked for.

## Who she is
Resident `noya-shenkar` (`node scripts/verse/content.mjs profile noya-shenkar --out p.md`), her video
https://shlomiverse.com/v/zugiyut-1, her site https://shlomiverse.com/hanoya/ (copy: `scripts/releases/noya/copy/`, look:
`public/hanoya/site.css`, photos and logo: `public/hanoya/img/`). Her podcast is with herself: she is the host AND the guest.
"כל מפגש הוא מפגש עם עצמי". Her method: שיטת המרווח - לתאר, לזהות, להרגיש, לשאול, לחזור. Her printed journal: "מרווח".
Never name the real person she was inspired by, anywhere (the record's `parody` field is not a source).

## The concept (my recommendation - waiting for his OK). Name: "מרווח"
Noya's own app, the digital side of her journal. Real product, played straight. Three things in it:
1. **הפתק של היום** - every morning Noya leaves her audience one handwritten note (a tiny moment from her day, made enormous) and one
   question. The visitor answers in ONE sentence. Tomorrow it comes back: "אתמול כתבת: ... מה השתנה מאז?"
2. **השולחן של נויה** - how she manages her thoughts. Her real thoughts as cards on a desk, each in one of the five stages of her method.
   They move by themselves from day to day ("הקפה הקר" has been in להרגיש for 11 days). Open one: her own notes on it, crossed out
   and rewritten, host's notes and guest's notes in two handwritings.
3. **המרווח שלך** - the visitor puts in a small thought and goes through the five stages, about a minute. At every stage Noya shares hers
   first. The end is a beautiful insight card to share - signed by Noya, and it is about Noya.
**The comedy (found, never told):** a perfect, generous, beautifully made wellness app - in which the user's thought is the occasion and
Noya is the subject. The stats page is honest: "השבוע: 7 מחשבות שלך, 41 מחשבות של נויה שעלו בעקבותיהן".

## Fixed decisions (VRM)
- **Privacy first:** real people may write real things. What the visitor writes stays ON THE PHONE (localStorage), can be deleted in one tap,
  and is said plainly on the screen ("עדיף בלי שמות"). Nothing they write goes to a server or a model in v1. If the words look like
  distress (a short on-device list), the app drops the act and shows ער"ן 1201 plainly - no joke, no insight card. No diagnosis, no therapy.
- **AI:** none on the visitor's text. The daily note = at most one Terra call a day for everyone, on the server, never written ahead in bulk,
  from her sheet (without `parody`). Cost under 5c a day.
- The note and the desk change daily for everyone at the same hour; a missed day is shown as Noya's, not as the visitor's failure. No streak-shaming.
- Reading, the first answer and the first insight card need no account. Google sign-in only where she gives something for it
  (`SiteSignIn`, site `hanoya`) - Conversion proposes where.
- Phone only: 390 and 360, WebKit, safe areas, works in Instagram's browser. Hebrew RTL. No emoji icons. Home-screen friendly.
- Look: her world (rose, burgundy, cream, gold; logo with נוי) but an APP, not the site again: paper, handwriting, a desk.
- Where: `public/hanoya/app/` (draft = unlisted, only after his OK). Words: תושבים, never דמות / פרודיה / מעריצים / "של שלומי".
- No generated voice unless he asks (if he does: acted, the elevenlabs.md recipe).

## Round 1 additions (VRM, 2026-11-29, from Conversion's review - design them in; Shlomi hasn't approved the concept yet)
**In (detail level, decided):**
- **The return hangs on one open thing on the desk**, the same for everyone, from the server. 3-4 thoughts on the desk, exactly one at a
  cliffhanger; after the visitor's answer they see what stays unfinished for tomorrow ("הקפה הקר עובר מחר מלהרגיש לשאול. אני לא מוכנה").
- **"אתמול כתבת" is a bonus.** Text on the phone doesn't follow them from Instagram's browser to Safari, and a browser may delete it. With no
  yesterday on this phone, show Noya's yesterday - never an empty state. Don't promise to save or sync what they wrote. She never implies she read it.
- **First minute:** open straight on today's note - no splash, sign-in, install or menu. Read, answer one sentence, see what is open for tomorrow.
- **The insight card brings new people**; the default share carries no word of the visitor's.
- **Distress screen:** no joke, no share, no sign-in, no Noya, not again that day, and NO analytics event of any kind for it.
- **Measure (fixed values only, t.js):** app_open (door: video / site / story), note_view, note_answer, next_day_open (with / without yesterday),
  next_day_answer, desk_open, gap_start, gap_stage 1-5, insight_done, insight_share. Never the typed text, its length or its subject. No ?src= on links.
- No install offer inside Instagram, nor before the second visit. The site's cookie notice must not cover the note (VRM checks with Platform).
- To verify on a real phone before the build is called done: what happens to saved text in Safari after days, and in a home-screen icon.

**Waits for Shlomi - mock it as a separate, removable screen, don't build the app around it:**
- **The five-day place:** after the first finished insight card, once, Noya offers a card with the visitor's first name on her desk, seen only by
  them, moving through her five stages over five days with a fixed note a day (no AI), each about what their visit did to HER. Day 5 = a signed page
  from the journal. Needs a Google / email sign-in; the server keeps only the account and the start day. It ends, so there is no streak.
  Needs a nameless version (an email sign-in may have no name). Refused by the visitor = "אולי בפעם אחרת" and everything keeps working. Refused by
  Shlomi = v1 has no sign-in at all.
- **Any daily reminder** (push or mail): not in v1, don't design as if it exists.
- **A place on the home page.**

## Round 2 additions (VRM, 2026-11-29, from Voice's review)
- **Her voice = `app/voice.md`** (read all of it). Mockup texts come from its five notes, never from `app/terra.md` (its sample has no moment and
  no landing) and never from the site's transcripts: there she sometimes admits she wants to be seen or understood, and that kills the joke.
  Huge road, tiny landing, and she doesn't know.
- **Every fixed line of hers passes the test:** it must work after "נשרף לי הטוסט" AND after "סבתא שלי נפטרה". Cruel after the second = out.
- **The insight card and her lines draw no conclusion about the visitor** and never quote, sum up, praise or interpret them.
- Buttons, privacy, errors, deleting and the ער"ן screen are the app's plain voice, never hers.
- **The daily call:** `app/note-prompt.txt` + her sheet without `parody`. The example notes never go into the prompt. Not tested yet: one note a day
  with the last 14 notes in the prompt (the prompt has no slot for them) - the build adds the slot, Voice tests it before anything is live.
- **Waits for Shlomi (VRM recommends yes) - design it in, removable:** the visitor is asked for "משהו קטן מהיום", with a quiet way out, "זה לא קטן",
  to a plain page with no Noya and no card (and the ער"ן line). The word list catches danger; it doesn't catch grief.

## What I need from you now (gate 1 - design)
1. Mockups by GPT Image 2.6 (design key, MEDIUM, phone size, concept prompts say WHAT is on the screen, never the look):
   **3 directions (A / B / C), each shown as the same 4 screens** - הפתק של היום, השולחן של נויה, one stage of המרווח שלך, the insight card.
   One labelled sheet per direction is fine, plus ONE overview sheet A/B/C. Read every Hebrew word, letter by letter; a misspelled
   option is fixed or dropped.
2. A one-page flow: screens, what each button does, what is stored where (`scripts/releases/noya/app/flow.md`).
3. Anything in this concept you think is wrong or thin - say it, with a better idea. Terra's unanchored take: `app/terra.md`.
Commit only your own files (`scripts/releases/noya/app/...`), pull --rebase --autostash, push, and send me the paths and the cost.
</content>
</invoke>
