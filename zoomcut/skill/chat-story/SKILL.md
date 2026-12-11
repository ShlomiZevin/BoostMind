---
name: chat-story
description: Turn a good real conversation a visitor had with a Shlomiverse resident (the wiki / app chat) into story posters - or, for a long chat, a story video with fast typing in numbered parts (under a minute) - find the recent good chats, pick with Shlomi, clean out anything personal, draw them as chat bubbles (1080x1920, the date on it) and hand him the clean posters. Use whenever he says a story from a conversation / from the chat, "find good chats with <resident>", שיחה לסטורי, סטורי משיחה, or wants to show what people talk about with the residents, or says a chat is long / make a movie / video of a chat.
argument-hint: "[resident id] [days]"
---

# chat-story - a real conversation with a resident, as a story

> **PICTURES COST HALF - his rule, 2026-12-02** ("super important to cut in half - it has lots of impact on my expenses";
> still "good quality videos"). Before making ANY picture read the `openai-leonardo` skill -> "PICTURE COSTS": LOW for
> anything blurred / small / behind something / an options round / a mockup or concept; MEDIUM only for the final piece
> seen sharp (a face, words, an end card); never HIGH; references shrunk (512 px wide for a place / style, 768 for a face);
> the smallest size sharp where it lands; options = one LOW labelled sheet. **No Leonardo** - OpenAI GPT Image direct;
> videos = Seedance through Piko. Report the $ the tools print.

His idea (2026-11-18): from time to time, find good conversations people had with the residents and make stories of
them. First one: three posters of Hani's chats. Reply in English; the posters are Hebrew.

## The flow
0. **His picks first** (since 2026-11-20): in Backstage he marks a conversation "לסטורי" (the button in an open chat,
   the filter "לסטורי" in שיחות). The server keeps a copy (Firestore storyPicks - chat_logs expire). Start with
   `node scripts/stories/chat-find.cjs --picked --out <scratch>/picked.md` - those are already chosen by him: skip step 2's
   asking, clean and draw them (long = the typing video). When a story is made: `node scripts/stories/chat-find.cjs
   --done <key>` (Backstage then shows "סטורי נעשה"). No picks and he asks for a story = the search below.
   **Syncs meetings** (since 2026-11-20) come in the same list: key `m:<meetingId>`, tagged `KIND: SYNCS MEETING`, with
   the room, the visitor {name, title}, the full log (lines, `cut` = muted mid-sentence, left, silence) and the recap.
   A meeting is a GROUP chat: several residents, each bubble with its own name + face, the mute cut / someone leaving /
   the visitor's silence as small system lines, the recap as the closing card. chat-poster / chat-video draw a GROUP
   (since 2026-12-11): `"cast": { "<id>": { "name", "portrait", "g": "m"|"f" } }` + a line `{ "who": "c", "as": "<id>" }` -
   its own face and the name above the bubble (system lines for a meeting are still to add). The visitor's made-up title from Amir is part of
   the joke and may stay; their real name never (the cleaning rules below).
1. **Find** - `node scripts/stories/chat-find.cjs <resident id> --days 2 --out <scratch>/chats.md` (his rule: only
   recent ones - the last 2 days unless he says otherwise; every conversation shows its date, Israel time). It lists every
   conversation with 2+ exchanges (at least 2 ping-pongs = 4 messages), longest first.
2. **Pick, then ASK HIM** - read them all and offer him the best 2-3, quoted in full with their dates. A good one: the
   resident is funny in character (Hani's ניסי ניסים about an ER parking spot), the visitor plays along, it has a turn.
   Nothing goes on a poster before he says which, and how much of it (he may want the start of a conversation too).
3. **Clean** (below) - the text he approved, made safe.
4. **Draw** - one JSON per poster, then `node scripts/stories/chat-poster.cjs spec.json out.jpg`:
   ```json
   { "name": "חנה פרידמן", "first": "חנה", "portrait": "public/techietech/team/hani.jpg", "color": "#1f3a5f",
     "date": "16.11.2026", "msgs": [ { "who": "v", "t": "..." }, { "who": "c", "t": "..." } ] }
   ```
   `portrait` = the resident's record (`content.mjs get character <id>`). The letters shrink by themselves
   to fit; it prints the size - under 30px = too much text: shorten the answers (cut, never rewrite) or split into two
   posters. **The verse's branding, never the resident's colour** (his rule, 2026-11-18): the app chat's own look - visitor
   bubbles orange #ff6a1f beside the anonymous visitor's picture (scripts/stories/art/visitor.jpg - someone from our world
   peeking in through the portal, his pick 2026-11-18), the resident's dark glass #1f1f24 beside a face in an orange ring, Heebo,
   the planet logo in the header, an orange pill "דברו עם <first> בשלומיוורס" + shlomiverse.com at the bottom.
   **A long chat** (more than one poster's worth) = a typing VIDEO, not a pile of posters - see "Long chats" below.
5. **Look** at every poster yourself at full size (nothing touching, nothing cut, Hebrew + English mixed lines right),
   then send him ONLY the clean posters (SendUserFile). He posts them himself; posting to the verse = the verse-story
   skill, only when he asks.

## Cleaning - what may go on a poster
The conversations are real people's words. The chat box says so since 2026-11-18 ("...ושיחות טובות עשויות להופיע בסטורי, בלי שמות" - the cx-note in
v2/site/wiki/index.html) - "without names" is the promise, so a poster carries nothing that points at a person:
- **No name of the visitor** - not their message's signature ("אני שירלי"), not the resident calling them by name
  (Hani's "שירלי," / "ירדן,"), not the chat's handle. The visitor is just the grey bubble.
- **Nothing about the visitor's life** - their health, family, work, where they live, a phone / mail / link, a photo.
- **Skip a conversation altogether** when the visitor talks about sex, their own illness or a crisis, a minor's details,
  insults at a real person, or anything they would not want seen. When unsure - don't.
- **Real public people** the visitor names (a TV host, a politician) - fine only when the resident says nothing about
  them (Hani: "אני לא מכירה"); never a resident's opinion on a real person or politics.
- **The resident's side** follows words.md (shlomiverse-content): never a word about Shlomi / שלומי זווין, a creator,
  "characters" - skip an answer that has one.
- Keep the visitor's own spelling (their typos are part of the charm); cut the resident's sign-offs and the sign-in
  wall ("[[signin]]", an answer cut mid-word, the "המשך" that followed it) - never invent a word.

## Long chats - a typing video (his format, 2026-11-19; the Amir chat "went out great")
When the chat needs more than one poster (5+ exchanges), make ONE vertical video instead:
1. **Spec** = the poster spec with `"parts"` instead of `"msgs"`: `"parts": [[4 msgs], [4 msgs], ...]` - 2 exchanges
   (visitor + resident, twice) a part, so the letters stay 40px+. Same cleaning as above (watch for the visitor's chat
   handle inside the resident's first line - "היי Zero," became "היי,").
2. **Render** - `node scripts/stories/chat-video.cjs spec.json out.mp4 [--max 55]` (~3 min to render; prints each part's
   letter size and the final length). What it makes: the poster look, "1/5 ... 5/5" beside the date, every bubble
   TYPED fast with a cursor (speed is set so the whole video fits --max), a short beat after each bubble, 2 s hold at
   the end. **Like a real chat, with WhatsApp sounds** (his ask, 2026-12-11 - "you see someone typing"): before every
   resident bubble the header pill becomes "<name> מקליד/ה..." (spec `"g": "f"` / the cast's `g` = מקלידה) and the
   bubble shows three moving dots (0.8 s); the sounds come from the Studio library (`zoomcut/library/sounds/`): keyboard
   clicks (`typing.mp3`) while the visitor types, the send pop (`whatsapp-sent.wav`) when it is sent, the incoming ding
   (the first ding of `whatsapp received.mp3`) when a resident's bubble arrives. `--silent` = the old silent track. He still
   adds music in Instagram on top. ~35-47 s for 3-7 exchanges; letters 41-46px.
   **Anything that happens in שמועס = שמועס's look, exactly like its launch ad** (his rule, 2026-12-11 - never the verse's
   orange look for it): `node scripts/stories/shmues-video.mjs spec.json out.mp4` - the ad's navy art + Suez headline (white +
   gold, the gold rule), the REAL app recorded inside the ad's phone (its own dots + "X מקליד/ה..."), the cream
   shlomiverse.com/shmues pill, the WhatsApp sounds, and the ad's end card (`launch/frames/end-fine.png`). Spec: `{ "h", "h2",
   "turns": [ { "v": "<guest line>", "replies": [ { "who": "<member id from public/shmues/app/data.js>", "t": "..." } ] } ] }`.
   The headline = the story's hook in the ad's voice ("אורח נכנס לקבוצה / והתחזה לאמא!"). ~54 s for 6 guest lines.
   `"chat": "dm:hani"` = a private chat with one member (default the family group `g:friedman`; dms in data.js) - a
   conversation he liked from the verse chat with one of the family can be shown there ("שאלו את חנה", 2026-12-11; women's
   faces stay hidden in the app - that's its own design). Two headers, the phone is ALWAYS the ad's big one (700x1256 at
   y 418 - a smaller phone to fit a logo above "looked terrible", his note 2026-12-11): default = the ad's centred 108px head
   alone; `"layout": "side"` = one row - the head smaller (`hSize`, 78) on the right, the Shlomiverse logo in שמועס blue on
   the left, the kosher stamp "נבדק ✓ שמועס" on the phone's top-left corner. Never stack the logo above the head.
   **The structure he approved (2026-12-11, both stories): hook → chat → end card.** `"hook": { "img": ... }` opens on
   2.8 s: a gold "מהנעשה בשמועס" label + the story's head over a marketing photo of Hani with a kosher flip phone (NOT a
   frame from her videos - his rule; `_assets/haredit/shmues/hani-phone/` A/B/C, also in the Studio library), the
   Shlomiverse logo small on top, a slow push-in, and the kashrut stamp landing with a thud (`kosher-stamp-paper.png` - a
   round red "כשר למהדרין · בהשגחת ועד הדיבור הכשר · בני ברק" stamp on a cream label, made by
   `scripts/stories/kosher-stamp.mjs [--paper]`; red ink alone is lost on a dark picture). Then the chat in the default
   ad header (`adSize` shrinks a long head so it stays on two lines), then the end card. **Show him frames first** (the
   hook + a chat frame + the end, on Telegram) before rendering whole videos - his rule.
   **Reading a שמועס chat from the log** (mode `shmues`, the first one 2026-12-11): the log has no speaker per line - tell them
   from the text and the typing style (Perel: ",," + emoji + "חנהל׳ה"); the visitor's message in the log repeats the whole
   group transcript - rebuild the real order from `vq` (the visitor's own line) and the answers. (chat-video's group mode -
   `cast` + `as` - is for a group in the VERSE's look, e.g. a Syncs meeting; a שמועס chat in the verse's orange look was
   rejected - his first שמועס story, 2026-12-11.)
3. **His rules for it**: never over 60 s (a story clip) - his first note was "much, much faster", slow reading-time
   pacing was rejected; typing, not bubbles popping in; numbered parts.
4. **Look** - pull 3-4 stills (`ffmpeg -ss <t> -i out.mp4 -frames:v 1 x.jpg`) and check them like posters (one with the
   dots + "מקליד/ה" in the header, the header pill on ONE line), then **send it to his Telegram** (his ask, 2026-12-11 - he
   posts the story from his phone): `node roles/shlomiverse-marketing/tools/tg-file.js <file.mp4> "<caption>"` (as a
   document = full quality), and `chat-find.cjs --done <key>`.
5. **A cover at the end** (his Yotam story, 2026-11-20): `"outro": { "img": "cover.jpg", "sec": 3.5 }` in the spec - the
   chat types, then a 1080x1920 cover holds (his pick: a painted GTA-style panel cover of the resident, our own title, no
   game logo). Draw the resident from frames of THEIR VIDEOS (zoomcut/episodes/*/out, catalog videos) - a studio portrait
   can look younger / softer than the real character (Yotam came out like a kid). Works for a short chat too (one part,
   no "1/1").
6. **Music** - offer 2-3 ideas in one line when you send it. Office scheming / politics: Game of Thrones theme was his
   pick for Amir (epic music on a petty fight = the joke); Succession theme for "real", Pink Panther for sneaky-light.
