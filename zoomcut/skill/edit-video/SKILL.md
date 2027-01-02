---
name: edit-video
description: Edit Shlomi's TikTok comedy footage into a finished vertical video with Shlomiverse Studio (c:\workspace\BoostMind\zoomcut) - one editor where every element is a layer (each take, each character's background, subtitles, texts, images, voices, music, filters) and one export. Projects, never templates; recipes per kind of video (Zoom-call sketch, monologue - rabbi / guru / news anchor / keynote, a person with an off-screen voice, Gen Z thoughts, a "quick edit" of short phone takes). Use for /edit-video, "quick edit" / עריכה מהירה, and whenever Shlomi says he recorded a sketch / has new footage / uploaded through the Drop / a folder in Downloads / wants a video edited, mentions zoomcut, Shlomiverse Studio, the editor at localhost:4747, Amir/Ofer/Daniel/Ronit/Gilad, POV text, or asks to export/send a video to email or Telegram.
argument-hint: "[footage folder in Downloads or the Drop] [what the sketch is]"
---

# /edit-video - Shlomiverse Studio

> **PICTURES COST HALF - his rule, 2026-12-02** ("super important to cut in half - it has lots of impact on my expenses";
> still "good quality videos"). Before making ANY picture read the `openai-leonardo` skill -> "PICTURE COSTS": LOW for
> anything blurred / small / behind something / an options round / a mockup or concept; MEDIUM only for the final piece
> seen sharp (a face, words, an end card); never HIGH; references shrunk (512 px wide for a place / style, 768 for a face);
> the smallest size sharp where it lands; options = one LOW labelled sheet. **No Leonardo** - OpenAI GPT Image direct;
> videos = Seedance through Piko. Report the $ the tools print.
(Was "Sketch Studio" until 2026-11-06 - renamed at his ask: everything is on the Shlomiverse, from production to live to backstage. Same folder, same address: zoomcut/, localhost:4747.)

Shlomi runs a 40K-follower Hebrew comedy TikTok. He records every character himself (wigs, face filters) and wants a
finished vertical 1080x1920 MP4. **You make the first edit; he fine-tunes it himself in the editor
(http://localhost:4747) and exports.** Everything is in `c:\workspace\BoostMind\zoomcut`; it runs locally.
Reply to him in English; Hebrew only inside the video.

## THE EDITOR IS THE TOOL. YOU FILL IT - YOU DON'T CHANGE IT. (his words, 2026-10-22)
"When an editor is working, he doesn't change the tool almost never. He is mainly spilling things into the tool."
"We need to have a tool which can have layers ... zoom is a great example of a very complex layered composition ...
any AI code tool can work with and spill things into it without changing it. The skill should say what to do."

**A video is a list of layers: `episodes/<id>/project.json`.** Read `layers.md` (the format) before you touch one.
- Layer kinds: video (footage in a window, cut-out), backdrop (the photo behind a cut-out person), image, text
  (styles: pov, plain, tag, toast, pill...), subtitles, shape, audio (voices, effects, music - with RNNoise / clarity /
  speech levelling), effect. Every item has `from` / `dur` in frames; the editor shows each layer as a lane he controls.
- **You fill it, three ways - all through the studio, never by editing files behind the editor:**
  1. a **builder** turns footage + script into layers: Zoom grid = Re-analyze (`POST /api/p/<id>/build {action:
     "analyze"}`; a new Zoom project: analyze, then `{action: "layers"}` once). Line fixes: `{action: "line", n, fix}`.
     A rebuild never touches what he changed by hand (pipeline/project.py merge);
  2. **ops** for everything else: `POST /api/p/<id>/ops {rev, ops: [...]}` - add a text / picture / sound layer, move
     an item, set a background, a voice filter, a speed (examples in `layers.md`);
  3. **files** into Media: `POST /api/p/<id>/assets?name=<file>` (raw body), then use the asset id in a layer.
- A look the tool doesn't have (a new text style, a new layer kind) = tool work: one generic addition (a style in
  `render/src/layers/styles.tsx`, documented in `layers.md`), on its own, tested on a `_` copy - never a one-video hack.
  If you notice you are about to edit `render/`, `pipeline/` or the engines while making a video - stop, tell him in
  one line, treat it as its own task.
- Export = the one exporter (`pipeline/export_layers.py`): what the editor shows is what the file gets.
- **One editor for every project** (his call, 2026-10-22: "I just want one editor"): every project has a
  project.json and opens in the layered editor. Zoom projects get it from every analysis; one-camera projects from
  the solo builder (`pipeline/to_layers_solo.py`). The older screens are not used any more. Deleting project.json
  brings a project back to its older screen (its episode.json / captions / corrections are never touched).


**Projects travel through the cloud, never through git** (his rule, 2026-11-02): commit code only - never files under
`zoomcut/episodes/<id>/`. Moving a project to his other computer = he opens it there; the studio brings it.

## EVERYTHING IS LIVE - NOTHING REBUILDS (his words, 2026-10-22: "as in CapCut exactly")
"When I'm changing something, it should be live." Every change in the editor shows at once - a filter, a voice
setting, noise cleaning, pitch, speed, the set, the cut-out's edge, a text, a drag of any clip. The only real jobs are
new content: **Analyze** (new footage) and **Make eye contact**; the cut-out engine (fast / quality / hybrid) is chosen
at Analyze. A builder that must re-plan after a drag does it quietly in the background - the edit already shows.
If you find something that makes him wait, it's a tool bug: fix it generically (a live prop + the same math in the
export), never "press Re-analyze".

There is ONE kind of project: layers. Never talk about "Zoom videos" vs "regular videos" - a grid of people is just
layers a builder made; the editor and the export don't know or care which builder.

## READ FIRST - how we work (his rules; each one cost him a round)

**This skill is EDITING - no marketing by default** (his words, 2026-11-24: "We don't need stories. If it says
automatically to do stories, it's not good. The editor skill is about editing. We have now a release manager ... and
then he can do some marketing, but you don't need by default to create marketing"). Story posters, story clips, verse
stories, teasers, new character sites, promo pictures = the Video Release Manager (roles/shlomiverse-video-release) and
the Marketing session - made by this skill ONLY when he (or the VRM's brief) asks for that piece. The how-to notes for
them below stay as reference for when he asks.

0. **Report the bottom line only** (his words, 2026-11-18: "I don't want these long summaries - what I did, what went
   wrong, what I fixed. I just want the bottom line, and if you need something from me"). A hand-over is a few lines:
   it's ready / where to look (a link), and the decision or thing you need from him. No lists of what you did, no
   bugs you hit and fixed, no step-by-step. Example of the right size: "The first cut is ready in the editor
   (F5). Ronen's site is live and in /all/. I need one decision: where the socials drop the connection - after his
   question, or mid Ofer's answer?" Details only when he asks.

1. **No templates. Only projects.** A new video is a new project. Learn from earlier projects and copy their look and
   feel (a Zoom grid, office backgrounds, the POV band, an end poster, a voice setting) - but it is a project, never a
   "template". Never say or show "template" to him. (2026-10-22: "We don't need templates. We just need projects.")
   **The caption text on the video** (the POV band / hook line) follows how he captions THAT resident - their record's
   `caption` field (`node scripts/verse/content.mjs get character <id> --out c.json`; Backstage → דמויות, since 2026-12-04).
   Empty = ask him, never invent a pattern.
   **The resident's editing guidelines = their record's `editing` field** (Backstage → דמויות → "הנחיות עריכה", since 2026-12-17 -
   his ask on gym-3: "remember his pitch must be -0.5, write it on his page under editing guidelines"). Read it before every video of
   that resident and apply it (Avi: his voice rows fx `pitch` -0.5). A fixed setting he makes by hand on a resident = write it there
   (`content.mjs put character <id> --file` with `{"editing": "..."}`, Hebrew through a file; keep what is already written).
   **No full stop at the end of any text written on the video** - the hook / POV band, labels, cards (his rule, ami-polymarket
   2026-12-15: "don't put a period at the end - text on the video is without a period"; he deleted it himself). A question
   mark or an exclamation mark stays.
2. **Everything is a layer he can change himself.** Each take's picture, **each character's background / set**, **the
   subtitles**, every text, every picture (end card, poster, sticker), **every voice with its own filters and volume**,
   the music, every filter - each one visible on the timeline with its own controls. Nothing is baked into another
   layer's pixels or audio. A setting you add for one video becomes a generic control, never a hand edit.
   - **Before you build:** check the engine shows every element as a layer. If it can't, tell him in one line first;
     the fix is a layer in the editor, never a one-video workaround that bakes it in.
   - **Before you hand over:** open the project in the editor and confirm every layer is there; name any that is not.
   - *What went wrong (gilad-joins, 2026-10-22):* the Zoom engine baked the office backgrounds into the takes, had no
     subtitles layer and one mixed voice track - the edit was "very, very good", but he could not show the whisky in
     Gilad's room or play with Daniel's voice himself. "It has to be layers." Bringing them to the editor is the work.
3. **Every scripted line is accounted for.** After each build read `matched X/Y · N to check · N missing` and run the
   audit. The recogniser drops short phrases ("חד משמעית", "נכון", "מצוין", "טוב, תודה"), so a "missing" line is often
   there: measure the voice (dB per 10 ms) and transcribe that span alone before you call it missing. If a line is
   really not in his takes, **tell him**: who, the exact line, where it falls. Never patch it silently - and **never
   complete his words at all** (his rule, security-deck 2026-12-03: "don't ever complete my words - just use whatever I
   talked"): no word or line borrowed from another take to fill a gap; the video and the subtitles carry exactly what he
   said, the missing words are left out. Offering to fill one in is also wrong - just say they aren't there. What
   matters most to him: **a whole clip / line missing that changes the video** - always tell him that; a missed word =
   a short mention only ("you missed this word").
3b. **A LINE THAT ENDS ONE CLIP AND OPENS THE NEXT = TAKE IT FROM THE NEXT CLIP** (his rule, security-deck 2026-12-03 -
   "this is something which keeps returning": he films a clip, something goes wrong, he stops - so the last sentence of
   that clip is usually the wrong one - and he starts the next clip from that same sentence). Every video, every kind
   (Zoom, dialogue, monologue, one long recording): when the same sentence (or its start) is at the END of clip N and the
   START of clip N+1, cut it out of clip N (end clip N on the sentence before it) and play it from clip N+1. "Almost
   always" - the later one wins unless it is plainly broken; say so when you keep the earlier one. Order the clips by
   recording time first (random iPhone names: the creation time / the script order), then compare each clip's last
   sentence with the next clip's first. Inside one clip the same rule holds for a restart without stopping (the
   vova-tokens note below). fast_cut finds retakes by itself - check its report against this rule.
   **A recording with "no words" is never silent until you transcribed it ALONE** (ami-boxot, 2026-12-16): Whisper over the
   whole take skipped two recordings at its end, I took them for silent "walk to the door" tries and put one at the start -
   they were the last line said again while walking out, the scene's real ending ("it's at the end, you idiot"; then "parts
   repeat themselves" - his lips said the line twice). Cut every TikTok recording out (the scdet joins) and transcribe each one.
3b2. **A word edge he notes twice = find it by transcribing SLICES, not by the loudness map** (hani-kitchen-midrag, 2026-12-17 - three
   rounds on "זה מספיק" / "אבל" and "עיקר עיסוקו" / "לא אחד": whisper's word times ran ~0.3 s early in some takes and the soft
   "ספיק" / "קו" looked like silence on the meter, so each guess either clipped the word or let the dropped retake's first word in).
   Cut the take's audio at a few candidate ends (a..5.77, a..5.87, a..5.93), transcribe each slice alone with the Hebrew model, and the
   edge is where the next word first appears - then the picture AND the voice end there (no tail into the retake). Worked code:
   `episodes/hani-kitchen-midrag/work/slices.py`.
3c. **One character = one background in every shot of his** (ami-boxot, 2026-12-16: "Ami's backgrounds must stay identical").
   A set per camera angle (sofa / corridor / door) read as a jumble; pick the one set that fits his camera and keep it.
4. **A real conversation.** Normal turns: lines land on each other, no dead air (he called this "perfect"). **Cut-offs:
   the one cutting in starts while the other is still clearly talking** (0.5-1 s of both voices), the cut-off voice
   keeps going underneath, then stops. **The cutting-in voice enters on a WORD BOUNDARY - the cut-off person finishes
   the word he is on** (security-deck 2026-12-03: "let him finish להיצמד, then start Amir", "let him finish the word אני
   אחכה"): the interrupter's first word starts ~0.03 s before the end of the cut-off one's last scripted word, and
   only his NEXT words run underneath. Entering mid-word was heard as "started too early". A line said over someone ("זה סדר הגודל" over "תקשיב ×3") plays in full on top,
   and the view switches between them. Start each line on its first word (no breath, no tail of the line before) and
   end on its last word (no gasp after).
   **Film / series editing of dialogue** (his words, 2026-11-08, haredit-5): the picture cut and the sound cut are not at the
   same moment - J-cuts (hear the next speaker while still seeing the one who finished) and L-cuts (see the next one /
   a reaction while the first finishes), mixed with straight cuts; cut away to the listener during long runs. Details:
   `recipes/hani.md` → haredit-5.
   **A dialogue is built as a row per character + the "What we see" strip** (his approved model, 2026-11-09 -
   `layers.md` → "Dialogue"): a group of rows per character - video, background (its own row), voice, its pictures -
   every one a row he sees and changes (a background hidden inside the clip was rejected); clips with handles; the strip
   says who is seen when, so he makes the J / L cuts himself by dragging a line - nothing rebuilds, nothing pushes.
   Build it that way from the first cut (fill the strip by the rules above); an older one-row cut becomes a dialogue
   copy with `tools/to_dialogue.py`.
   **Levels in a dialogue** (his rule, haredit-7, 2026-12-01: "in dialogues, where we do the effect that the talk runs on, keep
   the sound level; when someone talks WHILE someone else does - mum sings - it should be heard in the background"): a J / L
   cut never changes a voice's level, even when its speaker is off screen. Lower a voice (gain ~.5, the clip split there)
   only when two really sound at the same time and one is the background (singing, praying, a tv, a call behind).
4b. **EVERY CUT BETWEEN TWO CLIPS - his method, in every video** (taught on haredit-6, 2026-11-15; he called the result
   "perfect" and asked for it in this skill: "the drag before and after the sound between cuts works perfectly - that was
   the magic"):
   - **The picture: cut right in the middle, tight.** The left clip ends on its last word, the right clip starts on its
     first word ("I like it when something just ended and then the next is starting") - no pause, no breath, no silence.
   - **The voices: overlap the cut.** The LEFT clip's voice runs a little longer than its picture (~0.25 s), the RIGHT
     clip's voice starts a little earlier than its picture (~0.3 s) - "even if something is missing in the video, we
     will still hear it", "even if it will be one on top of another". A soft first word or a last syllable the picture
     edge misses is heard anyway.
   - **THE SAME BREATH NEVER PLAYS TWICE** (tadar-7, 2027-01-02 - "loads of breaths that repeat", "something really weird with the sound"): at a
     cut inside one take the left tail + the right head must not reach the same seconds of the take (x.in + x.dur/30 <= y.in, check every
     neighbour pair). In a short pause: head ~0.07 s, tail = the word's own decay only, stopped where the level turns up again (the breath).
     0.25-0.3 s handles only where the pause has room for both. Don't split small pauses ("too many close cuts").
     **Never take a breath out of the voice alone** - I did, and it left dead holes in the talk ("why is there silence here?") and ate the first
     letter of "אדושם". The voice rows together have NO hole: a long pause is cut in picture + sound, a short one stays as recorded.
     Sound = the Podcast setup with `clean: off` when he filmed into a real mic: `nn` swallowed first words, `fft` + holes sounded odd to him.
   - **A monologue where he breathes between sentences = NO handles at all** (tadar-7, 2027-01-02: "no need to pull here, it mainly adds the
     breaths" + "make it tighter"): one voice row, voice = exactly the picture's range. Each clip starts ~0.03 s before its first word's sound and
     ends where the last word has decayed into the room level (+0.02 s). Cut ONLY between sentences / at a comma, never inside a phrase ("הוא | אחד":
     "why did you cut here, it's really dumb"); a small pause inside a phrase stays as recorded.
   - **Two voice rows, alternating** (`voice` / `voice.2`, same settings): the overlapping voices never sit on one row,
     and he can drag each handle himself. Every voice keeps its picture's `link` (the group) - only its from / dur /
     `in` reach past the picture.
   - **The handles stop before another loud word of the same take** (a re-said line must not leak in) and inside the
     recording's first 0.3 s / last 0.25 s (no record tap). A voice that would overlap on both rows: end the earlier
     tail where the next begins.
   - **THE WORD ALWAYS ENDS - extend the sound over the next clip, by default, at every join** (alla-argov, 2026-12-31, he had to ask
     for it 4 times: "the simplest is to extend the sound over the next one, and then she surely finishes the word ... you keep
     missing this"). Every clip's voice tail = 0.25-0.3 s past the picture (the soft last syllable, -30..-40 dB, is part of the word),
     shortened ONLY where another loud word of the same take comes. A 0.05-0.14 s tail with a fade on it eats the ending. A played
     chord / a word over music gets longer (0.5 s+). Pulling the next clip in early never shortens the tail. A short loud burst after a
     ~0.1 s dip is usually the word's LAST SYLLABLE, not a gasp (alla-argov: the "יה" of "אינטונציה", pitched, -11 dB, was cut as a
     "breath" and he heard the word broken): check its pitch, and transcribe with and without it - the word must come out whole.
   - **Where to cut**: the picture edge on the LOUD speech (peak -22 dB, walked out a few hundredths over the soft
     sound); a pause = a gap between loud runs at a word boundary - a breath (-37..-44 dB) is a pause, cut it; never a
     cut that saves under ~0.12 s (a tiny jump inside one take plays the picture off the sound). Never start a picture
     on a "quiet word" search - it finds noise and opens silence.
   - **A retake: no handle into the try you dropped** (alla-brel, 2026-12-14 - "you see the word לקחת twice"): the clip before a
     re-done line ends on its last word and its voice gets NO tail there - the 0.14 s tail carried the first "לק..." in.
   - **Fast talk + a song / music he performs in one video: the project's speed = the SONG's (1-1.1), the talk groups get their own
     faster pace** (`tools/pace.mjs --from 0 --to <talk end> --pace 1.3`). Never the other way round (project 1.3, the song slowed
     back to 1): the clip gets `rate` < 1, every ~3rd frame is doubled, and it looks like slow motion although its length is right.
   - **A passage he calls strong** (a joke building to a laugh) stays one continuous clip - no cuts inside it.
   - Worked code: `recipes/call-from-takes.example.py` (`pieces()` = where to cut, `handles()` + `hani_piece()` = the
     voice overlap on two rows).
5. **The editor is the tool; this skill uses it.** Making a video = setting up a project's layers with the tool as it
   is, then he (or you, on his word) changes them. A video session does not change the tool. Something the tool can't
   do = a deliberate, generic tool improvement (a layer kind / control every project gets, written in `editor.md`) -
   never a one-video patch. See `editor.md` → "The tool and the skill".
6. **This skill learns.** Anything you learn about how he wants it - cutting, rhythm, sound, looks, how he works -
   goes into this skill (here, the recipe, or `reference.md`) the same session, with the date and his words. A lesson
   that stays only in the conversation is lost.
7. **First cut fast, then his notes.** Never let him review a half-built state ("wait, building" - then say it's ready).
   His timestamps are the editor's time at 1x speed. When he says "you do it", make the call yourself.
8. **You don't export - he does.** Exporting is HIS step (the Send window), not part of your hand-over (his words,
   2026-10-25: "I hate it when he exports, especially the full quality"). If YOU want to check your work, use the live
   preview and stills (single frames). **No export of any kind - not even the fast test export** (his words, 2026-11-16:
   "I don't want you to export anymore as part of building the first editor - I will always review and comment and
   check"). He exports from the Send window.
   **Stills = `node tools/stills.mjs <ep> <outdir> <frame,frame,...> [--png]`** (or `import { renderStills }` from it) -
   never your own bundle + renderStill loop: Remotion leaves ~120 MB in %TEMP% per run on Windows and that filled his C:
   drive (69 GB, 2026-12-15). The helper gives the run its own temp folder and deletes it (editor.md → "Temp folders").
9. **The socials ending ("signal lost") - offer it on every video with a cliffhanger** (his concept, 2026-11-17: "make
   sure ... any editor will know to add it"). The socials version "loses reception" at the most gripping moment, and
   the ending is only on the Shlomiverse. When a video has a natural cliffhanger (the answer, the reveal, the punch
   still to come), tell him in one line where you'd drop it. On his word: put the playhead there -> **✂ Socials end
   here** -> **+ Ending** (two glitches + sound, the picture freezes into blocks and goes dark, then the error box
   "בעיית קליטה / הקשר עם יקום שלומיוורס נותק / לסיום המלא – מוזמנים לטוס לביקור / shlomiverse.com"; his rule, 2026-11-18:
   the pill people type says `shlomiverse.com/videos`, a tappable link - caption, stories - is `shlomiverse.com/v/<id>`). Every part is a
   layer he can change; never build it by hand. The drop may cut in the middle of a sentence. The best drops are
   funny inside the scene (a call dropping just as someone says "stay on the line"). The script may mark the place
   already: a line `[עד כאן ברשתות]`. Check the Socials view in the editor (the timeline's Shlomiverse / Socials
   switch); the export makes both files. Recipe: `layers.md` -> split -> "The ending = signal lost". **On the
   Shlomiverse** (live since 2026-11-17): a signed-out viewer gets the same drop over the full video, with a sign-in
   button that brings the reception back ("השידור ממשיך בשלומיוורס"; `v2/site/verse/signal-lost.js`). The drop's
   time travels by itself: publishing from the studio sends `version.js` `dropOf` -> the video's `drop` on the site.
   **After publishing a video with a drop:** `node scripts/verse/drop-frames.mjs <video id>` - 4 frames from before the
   drop (no spoiler) for the home's live strip (shown 7 days for every drop video); without them the strip falls back
   to the poster.
   **Every socials end asks its question out loud** (his rule, 2026-11-30: "let's make it clearer ... on every end we should have a
   poster saying want to know what she answered me, and then people will understand" - viewers kept asking him what happened): one
   full-screen GPT picture instead of the error box (he authorised changing the ending's time and look, 2026-11-30, 'but design it with GPT
   images'): the two glitches, the frozen picture breaking up for 0.6 s, a glitch, then the poster for 4 s (`ending.one`, `only: 'social'`;
   the box's rows stay hidden). On it: the no-signal icon + "הקשר עם יקום שלומיוורס נותק" small, ONE big
   question about exactly what was cut ("רוצים לדעת מה היא ענתה לי?"), "לסיום המלא – מוזמנים לטוס לביקור", the `shlomiverse.com/videos` button above
   the bottom 20%. GPT Image makes the whole picture (the resident's nice look, pick the best yourself, check every letter);
   first made: `scripts/releases/noya/end/answer/`, rows by `episodes/zugiyut-2/work/answer3.py`. His next note (2026-11-30): "people don't
   understand it's real and don't know to go check - it must be super clear ... leave it longer": poster 2.8 s, a glitch, then the same poster
   with a torn-paper banner in his words "אני רציני. הסיומת שם." 9.8 s (he cut "אל תשאלו" and asked for 5 more seconds). Printed letters - GPT's Hebrew handwriting comes out wrong. The line before the drop has to make
   the question clear by itself - the voice asking it is never the quietest one.
   **Why it works - every video is a live broadcast** (his framing, 2026-11-18: "each video is like we are
   broadcasting something that happens live now in the verse - that is why our break-connection ending ... makes so
   much sense"). The Shlomiverse is a real parallel world; a video is a broadcast from it, happening right now. The
   socials pick up that broadcast until the reception drops; only inside the verse does the broadcast go on. So the
   drop is never "the end of a teaser" - it is the signal from another world cutting out. Pick the drop, the glitch
   sounds and any words with that in mind (קליטה, שידור, the connection - never "locked", "premium", "subscribe",
   "continued"). No LIVE / "שידור חי" tag in the app for now (his call, 2026-11-18). The words: the
   `shlomiverse-content` skill's `words.md`.

## A FULL-SCREEN WORDS VIDEO IS MADE SAFE BEFORE IT GOES OUT (his rule, hani-kitchen-chat 2026-12-17)
A video whose words fill the whole frame (a WhatsApp chat, a screenshot, a document) loses its sides and bottom under the
socials' buttons, name and caption - "we must learn this for the skill". Before it goes anywhere: `python tools/safe_frame.py
<in.mp4> <out.mp4> [--bg-at <s>]` - the video shrunk proportionally to 80% (864x1536 at y 190; 70% was "too careful"), rounded
corners + a soft shadow, over a STILL blurred frame of itself (a moving blurred copy behind was "annoying - make it fixed"),
the sound copied as is. Show him a still HERE first (not on Telegram - "show it to me here"). That version is the video
everywhere - the verse too (same record, no duplicate). Instagram has no drafts from outside - TikTok drafts or his Telegram.

## PUBLISHING EVERYWHERE - THE PROTOCOL (his ask, the-consultant 2026-11-18: "deploy it to the verse, to all the social, the signed-out and signed-in version, the site of the new guy, the story - all of that" / "you need first to make sure the verse is updated")
**In a release** (he opened the Video Release Manager - roles/shlomiverse-video-release) the VRM session runs this list and
adds the resident's world and the marketing around it; the editor makes the video and follows the VRM's brief.
When he approves the video and says to put it out, do ALL of it, in this order, and check each step before the next
(when he says it in his own words, as here, you run Publish yourself - otherwise rule 8 / step 9: his button).
1. **The cast is the verse's real ids.** `node scripts/verse/content.mjs list character` - a new character may already
   exist under another id (he makes characters himself through his ChatGPT MCP: Ronen was `ronen-kaplan`, I had made a
   second `ronen`). His record wins: move what yours added (site, colour, links, portrait) onto it, fix the other
   characters' `relations`, the site record's `whose` / `mainOf`, `techietech-api/replies.json` `char`, then `hide` yours.
   Cast = `POST /api/ep/<id>/cast` + project `characters`; check the chips say `fixed`.
2. **The words go with it** - every video carries its transcript (his rule 2026-11-22, "super critical"): the Send takes the project's
   subtitle layers as the video's transcript (a speaker per line, from the take each line is linked to) and refuses a
   project with a voice and no subtitles. So every spoken line has a subtitle, and the right one (it is the chat's memory
   of the resident). After it is up: `content.mjs get video <id>` / `node scripts/verse/video-words.mjs --check`.
3. **The verse FIRST** (the socials' caption points at it): `POST /api/ep/<id>/done {done:true}`, then
   `POST /api/ep/<id>/site` -> "✔ on the Shlomiverse". Check the record: `content.mjs get video <id>` has `drop.at`
   (= split.at / fps / speed) - the signed-out viewer gets the drop there, signed-in the whole video. Then
   `node scripts/verse/drop-frames.mjs <id>` (the frames for the home's live strip).
4. **The socials** - the file he approved: `POST /api/ep/<id>/publish {platforms, caption, title, options, useLast:true}`
   (the socials' version goes by itself when there is a split). High-tech = exactly the four hashtags; `options.x.text`
   without the link and with NO hashtags (his rule, 2026-11-26). Wait for every platform's `done` + link; TikTok's caption reaches his Telegram by itself.
5. **A new character's site** - live, in /all/, the links page's sites strip, the record's `site`, wiki.md's table
   (CLAUDE.md "A new page or site"). Check, don't redo.
6. **The stories - only in a release / when he asks** (not this skill's default, 2026-11-24): a verse story from the
   character (verse-story skill) + the Instagram story poster - the VRM / Marketing session's job.
7. **Log it**: `node scripts/stats/event.mjs add --kind release ...` (the day it went live, `--at` the time).
8. **Tell the other sessions what is live** (`ListAgents` / SendMessage): the one that prepared a release waiting
   for this video (the live strip + a banner waited for the-consultant), Studio Dialoug.
9. **Hand-over** = the links - **the CLEAN save-to-Photos link FIRST, on its own line** (the Drop's `_released/<id>.mp4` token link - editor.md "Released"; Photos, never Files: he posts it to Facebook himself; the /v/ page's download adds the logo - his ask, gym-3 2026-12-18), then the verse link, then each platform - + what he does by hand (Facebook share, TikTok Inbox, the IG story;
   a customer's video: only if he picked "Only to my Telegram" for Instagram - editor.md).
   A customer's cut for THEIR review (before posting): `scripts/collab/video.mjs push` -> its review page (editor.md).

### A CUSTOMER'S VIDEO (a collab - Midrag...) - the release protocol (his rules, hani-kitchen-midrag 2026-12-17)
I posted video 3 with the wrong text and no hashtags; he deleted it from Instagram, X and YouTube. The order from now on:
1. **The text = what the brand wrote** on the script page: the record's `fromBrand.caption` (their box "מכם לפוסט") - when they
   commented that the caption was unclear, THEIR sentence replaces his, it is not added to it. Then "בשיתוף <brand>." and the
   series' hashtags (a resident of a series keeps them - Hani = #הייטק #הייטקס #צרותבהייטק #שלומיוורס). Read every comment on the
   page about the caption first (`verseScript` op get: `caption`, `fromBrand`, `comments`).
2. **Show him the text of every platform and post nothing before his OK** - even when he said "approved for all channels".
3. **The link to the brand (their agent):** never a phone number or a link as plain text in a description. Where a link is tapped:
   the Shlomiverse = the end button (`endLink`); Facebook = the link in the text (he posts it - send him the text); **X = the post
   WITHOUT the link (a link in the post cuts its reach), then right away a first reply from his account with the link**.
   Instagram / YouTube Shorts / TikTok don't tap links in the text or comments - the link goes in the stories (link sticker), nothing in the text.
4. The review page (`scripts/collab/video.mjs push ... --no-mail`); the brand is mailed only on his word.

## USING THE TOOL RIGHT - what went wrong on gilad-joins (2026-10-22) and the rules from it
The video came out great; the way I used the tool did not ("something in the tool you didn't use as supposed to").
What I did wrong:
- **Built features into a side screen.** The Zoom project opens in an older, Zoom-only screen. I added backgrounds,
  voices and subtitles THERE (a "רקע" lane, a character card) instead of in the main editor every other project uses -
  so its backgrounds were nowhere in Media, controls sat in other places, it didn't feel like his tool.
- **Changed the tool in the middle of a video**, under time pressure, piece by piece, while he was waiting.
- **Worked behind the editor's back**: edited episode.json / corrections.json and ran `zoomcut.py voices` from the
  shell instead of going through the editor's controls / the studio's endpoints - the screen didn't always show it.
- **Exported without checking what he set**: an export went out at 2× because the project's speed had changed.
- **Made the export heavier without load-testing it** - his PC blue-screened mid-export.
- **Debugged too long** on one problem (the export freeze) before taking the simple route.

The rules:
1. **One editor.** Every project - Zoom grid or one camera - is edited in the same main editor: its Media tab, its
   layers, its inspector. Never add a feature to a side screen. If a project type still opens elsewhere, say so and
   bring it into the main editor (tool work, below) - don't extend the side screen.
2. **Use the tool the way he does.** Change a project through the editor's own controls / the studio's endpoints, so
   what you set is what he sees. Never edit project files behind an open editor; never run the engine from the shell
   while the studio is up (build / export / voices go through the studio).
3. **Tool work is separate from video work.** Making a video = setting layers with the tool as it is. If the tool
   lacks something: stop, tell him in one line, and do the tool change as its own planned task - generic (every
   project gets it, in the main editor's existing places), tested on a hidden copy, load-tested before he exports with
   it, written in `editor.md`. Never patch the tool piece by piece while he waits on a video.
4. **Before every export:** read the project as he left it - speed, the layers, the length (`GET /api/ep/<id>`) - and
   export exactly that (a layered project: `GET /api/p/<id>` - speed, hidden / muted layers, length). A setting that
   looks off (2× speed) = ask, don't export.
5. **Show before applying** a look or sound change: stills of the tiles (big AND small), short before / after mp3s.
6. **Time-box debugging:** two or three attempts, then the simplest route that works.

## Clips, layers, groups - preparing a project he edits himself (his words, 2026-11-11)
**Clip** = one piece on a layer (video, background, sound, music, text, sticker); **layer** = a row of clips; **group** =
clips that belong together and are edited as one (a character talking: his cut-out clip + his background clip + his
voice clip, maybe a sticker; one layer holds clips of many groups). Use these words with him. He works this way now:
he drops footage, a session PREPARES the raw project (backgrounds, cut-outs, crops, voices), and he cuts it himself -
moving, stretching, cutting (S, Ctrl+K, or Ctrl = scissors) and deleting whole groups, giving a group its own speed (the
panel's top - project 1.4×, this group 1.2×). So every piece you prepare is a group:
one `link` on its video, background, voice and subtitles, video / background / voice with the same `from` / `dur`.
Details and the check: `layers.md` -> "Clips, layers, groups".
**The first setup is always a session's - never an Analyze-made project** (his words, 2026-11-11: "I don't need the
analyze video at all. The first setup will always be of the Claude session"). The session still makes the edit as good
as it can - he doesn't plan to cut it himself ("hopefully it would do it good enough and if not, I need to be able to
adjust easily"; the day before, fixing a cut by hand was a very bad experience). So what he opens is plain clips in
groups, easy to adjust - not the builder's takes (`owner: builder` + `ref.take`, the old "one camera" path, where dragging an
edge re-plans the take). The analysis may still run underneath for what only it makes (cut-out mattes, transcripts,
eye contact), but its layout is not what he gets: turn it into grouped clips (a dialogue: `tools/to_dialogue.py`; one
character alone has no converter yet - say so, that is tool work) before he sees it. Old Analyze projects stay as they are.

## Dialogue projects - working in the new format (learned on haredit-5-dialogue, 2026-11-09)
Format: `layers.md` -> "Dialogue". A row group per character: **video** (cut-out clips) / **רקע** (one background per
clip, linked, moves with it; may be a video) / **voice** (the character's sound). One **"What we see"** strip picks who is
on screen; `edit.ripple: false`. Make one from a cut: `tools/to_dialogue.py <project> <new-id>` (every frame checked).
**From his raw takes (characters filmed apart): `recipes/dialogue-from-takes.md`** - **a phone call** (one on screen, the caller full screen or in a small window, his "perfect" haredit-6): its section "A phone call" + `recipes/call-from-takes.example.py` - the whole method + the checks
after every build (no strip frame without a clip, no overlap on a row, ≥1 s shots, no selfie start/stop shown).
- **Once he edits it, it is HIS - be gentle** ("the version is almost perfect, don't ruin it"): never re-convert or
  rebuild it; only small targeted ops on exactly what his note names; say which clip / row changes. No backups needed.
- **What you see is what you get** (his rule): every change must be visible on a layer and undoable there. A fix for
  one section = a per-clip setting (e.g. `clean: "nn"` on just those voice clips - shown in the clip's "Clean the noise")
  or its own clip / row - never something baked or hidden; name the exact clip in the reply.
- **A character's other sounds go on its own voice row** (chewing, a whisper) as clips with overrides
  `voice: false, clean: "off", level: "off"` + gain - he saw Osnat chewing on screen and "no Osnat sound" under it
  because the chewing sat on a separate row far below.
- **An overlay shot (a reaction / "the look") needs its own background clips** under it (a `*.bg` row), else the person
  of the row below shows through.
- **A tight join he wants to fine-tune = two rows**: put the next line on a second voice row of the same character
  (`קול - חני 2`, same props) so he can drag the end of one and the start of the other independently.
- **Cutting a silence in a dialogue project**: cut every row, the strip, the captions and his notes together (split
  clips that cross the cut, `in` moved); measure the WORD edges first - three cuts clipped a word ("לך" -> "לה",
  "בפוניבז'", the "ה" of "הסתכלתי"); a few frames given back fixes it. Moving something later = shift everything after.
- **THE OVERLAP - SINCE 2026-12-02: A FEW MILLISECONDS. "Everything just one after another, then pull each next clip a little under the
  earlier one ... just a few ms of overlap, that's all"** (geeks-2: at 0.2-0.25 s "still very much on top of each other"). Measure on the
  RENDERED voices with the soft sound counted (each line rendered alone from its own voice clips, `layers_audio.track`, 10 ms, > -45 dB -
  breaths and word tails included): next line's first sound - the last sound before it = -0.01..-0.05 s. A loud-only meter (-27 dB) hid
  up to 1 s of real overlap. The older rule below (0.25 s) is replaced.
  **Refined 2026-12-03 (security-deck, Zoom grid): count word TAILS, never breaths / room noise.** A noise-relative soft meter (floor
  +8 dB) took the breath before each line as its start: every turn measured -0.03 and every turn was HEARD late ("Ofer must start
  earlier, by our rule that one goes over the other" / "you didn't work by the rule that the next starts a few ms over the previous").
  What fixed it: the next line's first WORD (> -30 dB in takes peaking ~-10) starts 0.05 s before the previous line's last loud word
  ends (> -30 dB). Check both meters: the soft one for hidden overlaps (geeks-2), the word one for late entries (security-deck).
- (replaced 2026-12-02) THE OVERLAP - SINCE 2026-11-29: 0.25 s, word edges MEASURED on the voice, every turn measured again after the build
  (recipes/dialogue-from-takes.md "THE TURNS ALWAYS OVERLAP" - he had to ask for it in every new video). Before that:
  100 ms, word to word, at playback speed. Every dialogue, every kind of video (decided by ear,
  the-consultant 2026-11-18: five A/B samples of the same stretch at 0 / 100 / 200 / 300 / 400 ms - "even 0 was good,
  but 100 was also good, so 100 - for our dialogue in general"; ~360 ms had been "too much - many times you don't hear the
  speaker at all"). Measured from the LAST WORD of one speaker to the FIRST WORD of the next (speech energy in the takes'
  wavs: > -30 dB, walked out to -42 dB), never from clip edges - the clips' own handles (voice starts ~0.25 s before its
  first word, runs ~0.15 s after its last) are separate and stay. At project speed 1.25 that is 0.125 s on the timeline.
  Exceptions: an interruption (the one cutting in starts while the other is clearly talking, ~0.2-0.7 s), a beat the
  script wants, and a word that must land ("סטנדרט") = 0. After the build, measure every join and fix each one with a
  `shift` on the next line (shift -= gap - target) - one rebuild brings them all to the number. Earlier wording ("~0.7 s
  before the other ends", savta-1) measured clip edges; the 100 ms word-to-word number replaces it.
  Still: never back-to-back with a gap, and both voices on their own rows. The strip's first pick = whoever starts a
  sentence; he changes it. Two talking in parallel = a second subtitles row (higher, another colour) so both read.
- **Showing him a choice = samples, not words** (same day, his "it was a great idea"): when a setting is a matter of
  taste (an overlap, a pace, a level), render short A/B audio (or stills) of the SAME stretch at 3-5 values, send them
  to his Telegram as files, and let him pick by ear. It ends the guessing rounds.
- **A voice never changes its filter in the middle of a line** (his words, haredit-6, 2026-11-15, after I split voices by
  the picture: "it's not nice when you change the voice of one in the middle"): a line keeps the voice it started
  with - the mother starts full screen = her room voice all the way, even after the cut to Hani; the phone / speaker
  filter only for a line shown ALL in the small window. The turns still overlap ("more sticky, it was better") - I had
  removed the overlap for a call; wrong, the fix is one voice per line, not fewer overlaps.
- **How he cuts between two clips** (his method, 2026-11-15 - "I like it when something just ended and the next is
  starting"): the PICTURE cut right in the middle, tight - the left clip ends on its last word, the right starts on its
  first; the VOICES overlap the cut - the left clip's voice runs ~0.25 s past its picture, the right one's starts ~0.3 s
  before its picture ("even if something is missing in the video we still hear it"), on two alternating voice rows so
  he can drag each. Handles never reach another loud word of the take (a re-said line) or its first 0.3 s.
- **Two characters' subtitles are never on screen together** (his note, haredit-6: "they go on top of each other -
  general"): when one starts, the other's ends (across the rows, the translation row too).
- **Real life, not a play** (his words, savta-1, 2026-11-11 - "a recurring theme ... don't be afraid of talking over
  each other, it makes a good rhythm. We're not in a play or a soap opera where one talks only after the other finishes
  and everything is programmed. We're in real-life scenes"): lines land ON each other; an off-screen voice with no room
  = speed it up (its row's `tempo` ~1.2, pitch kept) or lay it right over the other - never open a pause for it.
- **Never show him starting / stopping the recording** (his words: "every clip has a start and an end of filming - I
  film myself, selfie, so you always see me starting and stopping"): a clip starts ≤ 0.3 s before its first word and ends
  ≤ 0.2 s after its last - measure the word edges; a gap that needs more picture = cover it with the other character.
  **An off-screen voice (a phone, a voice from another room) never buys picture from his takes' heads** (gym-3, 2026-12-17 -
  "this is a recurring problem in all your editing, it's terrible: think there is no Sigal, edit as if she doesn't exist,
  then add a little pause before he speaks"; I had filled each of her lines with the silent start of his next take = him
  raising the phone to record). The way: cut HIM as a monologue (fast_cut, speech only, from his first word), `hold` ~0.5 s
  after each of his lines, then lay her in. His second round the same day: "tighten it more, spread her talk more, no
  subtitles for her - they talk over each other, roughly in the right place, a dialogue of the deaf; slow her a little": so no
  pause at all (lines back to back, voice handles 0.3 s - `fast_cut --handle 0.3`), each of her WHOLE lines starts over his
  last ~0.4 s and runs on under his next line; `rate` 1.35, speakerphone at `level` -1 (a -6 made her "so quiet"); her
  subtitles row hidden. Third round I swapped her for the cartoon squawk (`_assets/gym/sigal-mumble.mp3`) - "now it's really
  terrible". What he wants (fourth round): her REAL voice, NEVER STOPPING - "an endless talk of Sigal with more text, denser;
  when he says 'stop' at the start we hear them on top of each other": write her more lines that belong to the scene (13 more
  for gym-3, `_assets/gym/sigal3/gen-more.mjs`, ~1K chars), chain them back to back (0.12 s apart) from frame 0, her scripted
  line over each of his line changes (level -1), the rant lines between (level -3), each cut on a word end before the next;
  she may run on over the end card. Her own pauses too: his "cut the silence" notes landed on HER quiet moments (0.2-0.5 s
  between her sentences, while he was talking) - split each line into its voiced runs and chain them 0.04 s apart (`endless2.mjs`). The phone voice is half the joke - fill the whole video with her.
  The end card may come in while he still talks (his "end here and hear him over the slide"): cut the picture, the voice runs on.
- **≥ 1 s per shot; few cuts inside one person** ("cut cut cut drives the brain crazy"): cut only real silences (≥ 0.4
  s), and put the strip on the other character over each such cut so it isn't seen.
- **The sound follows who is seen** (savta-1, 2026-11-11): someone heard in the background = quiet (gain ~0.3); the
  moment the strip shows them = their clip loud (gain 1) and the other dipped a LITTLE (`duck: -2`, `duck_layers`
  [their row]; -6 was "too much, Savta must stay loud") - split a clip where it changes; a phrase cut by the picture
  going away goes on as sound (its own quieter clip) - never cut a word with the shot. **Shots filmed apart never cut one into the other**: show such a clip
  whole, and go back to the other character between two of them ("always cut to Savta and come back to Lola").
  At the end of a back-and-forth, a "gentle tango": each goes on ~1.3 s under the other, no pauses.
- **A cut-away over a line about the other one** (savta-1, 2026-11-11: "show her for a split second on top of Savta
  talking about her speaking with her sister"): the other character's clip (her own group, her own set) laid over the
  speaker's line, the strip switching to it for ~2 s and back; its voice clip at `gain` ~0.35 under the speaker's (heard,
  not competing); a full-voice beat of hers right after the line is a punchline. Starts on the speaker, no opening shot
  unless he asks; the silent head of a clip = a split second, then the words.
- **No fades anywhere** (his rule) - 0.01 s click guard only.
- A text / card meant on top (over a poster) must be the TOP layer - index 0 is the bottom.
- The studio holds the old format checker until it restarts once after a format merge (he restarts it, or allows you).
- Stems folders can hold cloud "(conflict ...)" copies - ignore them when measuring.
- A missing editor feature (no background row, a sound not under its picture) = a message to the tool session, not a
  workaround in the project.

## "fix notes" - his notes on the timeline (2026-10-28)
He leaves notes for you IN the editor: "+ Note" on the timeline bar (or N, or + with the mouse over the layers - at the mouse, or Ctrl+M - at the playhead) puts a yellow flag on the ruler at the
playhead, his words in a window right above it, optionally a spot he clicked on the picture. They live in project.json
`notes: [{id, at (frame), end? (frame - a note on a STRETCH: fix the whole of it, at..end), text, x?, y? (canvas px), done?, reply?}]` - saved, Ctrl+Z, kept through rebuilds, and they
move with what plays under them when a take is made longer / shorter. When he says **"fix notes"** (or "תתקן את
ההערות"):
   **A note with MARKS ON THE SOURCE** (he marked the take itself in Media's big window - editor.md): notes.mjs prints each
   START / END / POINT as the exact second of the take's file (3 decimals) and where it plays on the timeline. These are
   his answer to "where exactly" - work to those seconds (cut / trim / start there), never "about there". He uses it when
   a session got an edge wrong; read them before anything else on that note.
1. `node tools/notes.mjs <ep>` - every open note: when, his words, the spot, EVERY layer's item at that frame (ids,
   times, words, refs) and a still of that exact frame with his spot boxed (`episodes/<ep>/work/notes/<id>.png` -
   LOOK at it). Which project: the one he is on (ask if unsure).
2. Fix each one the right way (this skill's rules: ops API with the rev / the builder - never hand-edit project.json).
   **"Start a bit earlier" = ~0.1 s** (vova-family-day-midrag, 2026-12-19: "when I ask to move someone to start a bit earlier, it really
   means a bit"): one turn's `over` +0.1, never a big jump; "a lot" = ~0.4-0.5 s. Measure the turn on the voices before and after.
   **A clip plays its take at 1x on the timeline** - take seconds = `in + (frame - from) / 30`; the project's speed is on playback
   only. Never multiply by the speed when you map a word, a split or a subtitle into a clip (same video: subtitles drifting off
   further into each clip, a voice split that skipped 1.5 s of Yotam, the end slide 1.5 s before Vova finished - all from `* SP`).
   **"כאן" / "here" on a note = THAT frame** (ami-boxot, 2026-12-16 - three rounds and "כאן כאן יא מפגר"): a note "switch to Ami
   here" put on the middle of Oren's word means the cut goes on the note's frame, the word finishing under the next shot - not
   "after his word ends" by my own rule. Read his frame first, then the words.
   Ready-made notes carry a `kind` (one click in his note window; the tool prints what each needs):
   - `tighten` = **Tighten the cut**: the join nearest the note (the tool prints it, with source seconds) - close the
     gap / pause between the two clips: one camera = that take's `cut.edges` (`/api/ep/<id>/trim` - the same as his
     drag; everything after moves), down to the last / first word (check `work/transcripts`, never clip a word, keep the
     project's `join` overlap); Zoom = the line's `pause_before` / timing fix.
   - `silence` = **Cut the silence**: remove the pause at that moment - one camera = `cut.removes` {take: [[a, b]]} in
     the take's seconds (the tool prints "@ N s in the source"; measure the pause edges from the words / the voice
     level). His note overrides "pauses inside a take stay" for THAT pause only. A whisper, a stare, acting in it is
     not silence - look at the still / frames first and reply with a question if it is acted.
3. Answer each: `node tools/notes.mjs <ep> done <id> "what I did"` (he reads it on the note and can reopen it; a done
   note is GREEN = "fixed on this run" until he checks it - his timeline's "Check fixed ›" walks through them, "Looks
   good" hides each, "Not yet" sends it back open; 2026-11-09); a note
   you can't do or that needs his call: `... reply <id> "the question"` (stays open). Never delete his notes.
4. Tell him: F5, then a short list - note by note, what changed - and that they are green on the timeline: "Check fixed ›"
   on the bar takes him to each one (Looks good hides it, Not yet reopens it for you). Never mark a note done that you
   didn't fix (use reply) - green means "fixed, go look"; the last run's greens he never checked turn checked by themselves
   on your first `done` of a new round (notes.mjs). A note he sent back (open again, your reply on it) = fix it again.

**A piece you change by hand (box, in, dur via ops) becomes `user: true` - a later rebuild never re-cuts it**
(haredit-2, 2026-10-28: I enlarged one Lego piece, then cut a silence inside that take; my piece kept its old length
and lay over the new one - he saw "two videos merging"). After every rebuild, check the picture lane: no two items
overlap, no gaps (`from + dur` of one = `from` of the next), and re-apply your hand change to every new piece of that
take. A framing for a whole take is better as one change you re-apply than as a one-piece edit you forget.

## SETS, SOUND EFFECTS, MUSIC - what an editor prepares (his rules, rosenblum-2, 2026-11-24)
A script before the footage (or any video that needs them) = the editor prepares, ON THE TIMELINE, the set, the sound
effects and - only when he asks - the music. Never marketing, never speech. What each costs: a set or a sound effect =
cents (just do it, say the total); music = dollars (find a ready one; ASK before generating or buying).

**A set behind a cut-out character = ask the picture model FROM HIS OWN FRAME** (hani-kitchen-midrag, 2026-12-17 - a kitchen made
apart, straight-on and wide, behind Perel's close low phone selfie was "terrible, not natural at all"; his words: "you must ask a picture
model how to make the frame with the mother's picture"). 1) a frame of his raw take -> `leonardo.mjs portrait <frame> <prompt> mock.jpg
flare LOW` - "keep the person exactly, same size / place / angle; replace only what is behind him with <place>, seen from THIS camera
(low, close, looking up: ceiling, upper cabinets, 1-2 m behind), the light already on his face" - the model gets angle, scale and light
right; 2) the same place empty: `leonardo.mjs set mock.jpg <"exactly this place, same camera, remove the person"> plate.jpg flare LOW`;
3) the plate as the set at cover (768x1152 -> box -100,0,1280x1920), the cut-out full frame at y 0, a light blur (~1.6). ~$0.05 for
both. A story beat in the place ("all the upper cabinets collapsed") = one more `set` from the plate - and match the line exactly
(she said everything FELL: nothing left hanging on the wall).

**EVERY SHOT IS CHECKED BY THE PICTURE MODEL - after the build, before the hand-over** (vova-family-day-midrag, 2026-12-18 - his
repeated command: "go through every segment and make sure the frames make sense for where the person is in the space ... this is a
recurring motif in every video - sometimes you hit it, sometimes not"). ONE plate is made from ONE frame, but every take has its own
distance: Yotam's close takes floated, too big for the table; Vova's very close kitchen take was a huge face over a far, tiny kitchen.
1) one still per shot TYPE (who x take x framing - `tools/stills.mjs` at the middle of a strip shot of each); 2) each still ->
`leonardo.mjs portrait <still> recipes/fix-frame.txt <out> flare LOW 0.8 1024x1536 --no-library` (~$0.03): "this frame was edited - a cut-out laid
over a room, his size and place don't make sense; redraw it as ONE real selfie: keep the man EXACTLY (face, clothes, pose, camera angle,
about the same size), keep the SAME room, fix only the room around him so it is physically right (camera, distances, the table's height
on his body)" - the prompt: `skill/edit-video/recipes/fix-frame.txt`; 3) look at still | model side by side and move
the SET, not the person: the model kept every person's size and brought the room closer - the closer the take, the bigger the set
(Yotam close: x1.23, the table moved down to his chest; Vova a face filling the frame: x1.8 on the plate's table side; Vova close
in the office: x1.3 around his head). Shrinking the person instead shows the straight edges of his shoulders. 4) the boxes per take
in a script run after every rebuild (`work/cut/place.py`), stills again, compare once more. Rooms = a few cents a shot.

**Sets (backgrounds).** Library first (`library/index.json` / `GET /api/lib` - skip anything marked REJECTED; the
character's ONE studio, e.g. Rosenblum = `bg-class3`). New = **`tools/leonardo.mjs set <ref.jpg|-> <prompt.txt> <out.jpg>`**
(his call, 2026-12-02: "cheap yet good enough - I want good quality videos"): 768x1152 LOW, the reference (the
character's room from an earlier video, for the same place from a new angle) shrunk to 512 px wide, a "no people" line
built in - ~$0.023, half of `image`/`portrait` at 1024x1536 MEDIUM with a full reference ($0.048), and good enough
under the set's blur (measured on vova-tokens). Never `portrait` for a set: its face-keeping line PUTS A PERSON in the
room (all 3 of vova-tokens' first sets had a man in them). Sharp pictures (portraits, posters, end cards, stickers,
logos) stay MEDIUM. ALWAYS empty of people (a frozen person behind a moving one makes no sense). From HIS camera: he films CLOSE,
a phone held low looking up - ceiling, lights, the top of the walls / board; present-day places. Put it on as the set
image layer (`pin: "span"`, the set props blur 2.2 / brightness 0.82 / saturate 0.75 like rosenblum-1) + episode.json
`background`.

**SOUND TRICKS - ready setups, never hand-made filters** (his rule, vova-family-day-midrag 2026-12-18: "you don't know how to
make a simple filter of someone talking far away ... you made crazy things, like from inside a box or a bunker" - I had cut bass AND highs
hard (hp 280 / lp 3600) + echoes, baked into a file). A voice that must sound like a place = one of the editor's SETUPS on that clip
(`node tools/setup_apply.mjs <ep> <layer> [item] <setup>`; `--list`), live, he changes it: someone in a phone call `phone`, a loudspeaker /
gym PA `speakerphone`, a live / video call `laptop`, through a wall `muffled` (no word comes through), **someone far away in the same room
`far-near` (across the table) / `far` (the other end of the room, another table) / `far-hall` (the far end of a big hall)** - the `far` filter
= what distance really does: the proximity bass out (hp 120, low shelf -3 at 250), the top a little softer (shelf -2 at 6k), the
consonants KEPT (+1.5 at 2.7k - every word understood), a gentle compressor, then a room (RT60 0.45-1.3 s) and quieter (~5-8 dB under the
close voices). An OPEN space (an office kitchen, open plan) = distance by level and tone, very little room - echo there reads as a
corridor (his note: he picked "across the table" and asked for less echo, and lower while the other one talks over it). The three mistakes: both ends cut hard = a box; a low low-pass = a wall; a long loud echo = a bunker. A ready sound he liked
(a cheer, a crowd) goes in AS IT IS, only its level set - a "phone recording" filter on top ruined it. A new place = a new setup in
`render/src/layers/setups.js` (+ its filter in `render/ui/soundfx.ts`), never a one-clip file.

**Sound effects - only what happens OFF his shot** (a class laughing, a murmur, a phone in another room). Never:
an ambience / room tone / background bed unless he asks ("the sound is stupid and no need"); a sound of something he
does on camera (the book he puts down is in his take - "you spent money for no reason"); any speech. Where to get them,
in this order:
1. the project / the library (`library/index.json`, by tags; never a REJECTED one);
2. **ElevenLabs ready-made sounds - free, no credits**: `node tools/el_sfx_pages.mjs --find <word,word>` lists which of
   the ~2,400 topic pages exist; `node tools/el_sfx_pages.mjs <slug> [...] --out <dir> [--grep
   <word>]` downloads the ~10 sounds of each page elevenlabs.io/sound-effects/<slug> (crowd-laughing, laughter,
   people-laughing, audience-laughing, applause, classroom = bells, ...) with their descriptions (index.txt). Royalty-free
   for commercial use on our paid plan, no credit (their FAQ). A slug that isn't a page = 404;
3. Mixkit (free, no credit): e.g. "Laughing teenagers" `assets.mixkit.co/active_storage/sfx/429/429-preview.mp3` (the
   page's preview URLs are the files) - he found it "too kids", OK only quiet underneath;
4. generate - `tools/leonardo.mjs sfx <prompt.txt> <out.mp3> <s> --about ... --tags ... --project <id>` (ElevenLabs
   direct, ~$0.004-0.016 each).
**Show them before placing:** numbered files (L01, L02...) sent to him (SendUserFile / Telegram as files), one line on
what each is; he rates them; mark the ones he rejects REJECTED in the library `about` (+ tag `rejected`) the same day.

**"Put a bang over it" (a spoken name to hide) - nahor-dubai, 2026-12-12:** he means a strong sound ON TOP, the voice stays at full
level - never mute or duck the voice under it. One thud dies in ~0.3 s and the name is still heard even at full gain: use a dense
slam that stays full for the whole name (several impacts stacked, 1-4 kHz up, squeezed; library `door-slam-strong`), ~10 dB over the
voice, plus a harsh ring on its own row (his idea; library `doorbell-hard-2`). Check: transcribe the MIX - the name must not come out,
the words right after it must.

**A class / crowd laughing - what he kept (rosenblum-2):** the ages are the trap - "class/kids/teens" = little kids,
"18-year-olds, deep voices" = too old. What worked: "A classroom of high school students, 16 and 17 years old, boys and
girls, laughing out loud together at the teacher, a big burst of laughter that dies down. Teenage voices, not
children, not adults. No words." (L01 - "perfect but not enough, like few are laughing"); "a crowd of adult university
students in a lecture hall laughing out loud together, deep voices, big burst that dies down" (too old - fixed by
**pitch +2 semitones, formant shifted**: `ffmpeg -af rubberband=pitch=1.12:formant=shifted` = Y1, "good"); a class
erupting with desks slapped (L05 "sounds like a real class"); short snicker ripples (L06/L07 = small additions).
Rejected: murmur / "oooh" / "losing it completely" / "hysterical" prompts, stand-up audiences, sitcom tracks.
**A bigger laugh = stack good ones, never a new "huge" prompt** (his idea): 2-3 kept laughs offset 0.3-1.1 s, the
partners ~3 dB under the lead; a quiet bed underneath (-32 LUFS) adds body. Files kept for Rosenblum:
`episodes/_assets/rosenblum/underwear/laughs2/` (Y1, S1 = laugh-big + Y1, L01-L07, M1).

**Placing them:** each laugh moment at its rough place from the script (moved onto his real pauses after the takes);
a stack = clips on rows "הכיתה צוחקת 1 / 2 / 3" + "צחוק שקט ברקע", every clip of one moment with the same `link`
(he drags the moment as one). Levels by LUFS (ffmpeg ebur128 -> item `gain`): small -26, medium -22, big -21..-18.
**Every row gets a light room** - "a classroom filter, not too much, to sound realistic - we are building atmosphere":
the row's live `fx {room: 0.25, roomSize: 0.5}` (never baked into the file).

**Music - only when he asks; ask before spending.** What each way costs (measured 2026-11-24; our plan = ElevenLabs
Creator, running in overage - about **$0.12 per 1,000 credits**, worked out from the invoice):
| way | cost | what you get |
|---|---|---|
| our library (`episodes/_assets/music/library/`, Kevin MacLeod CC BY - credit line in the caption) | free | known tracks; one per character (taken: Sneaky Snitch = Savta, Scheming Weasel = night guy, elevator = Sagi, awk-boombap = Tzvika) |
| **generate** (Eleven Music: `tools/elevenlabs_music.mjs`, or the app) | **1,591 credits per minute per version ≈ $0.19** (the app makes 2 versions = ~$0.38 a try) | unknown until heard; quirky beds took many tries (tzvika-1: 28 tracks, ~45k credits ≈ $5, all rejected) |
| **ElevenLabs Music Marketplace** (buy a ready track) | **6,818 credits ≈ $0.80 per track** - Social Media license (social posts, monetized videos, his site). Paid Marketing 22,727, Offline 227,272 | you hear the whole track before paying; re-download any number of times while subscribed, keep using after |
**Both are options - he decides each time** (2026-11-24, after the real numbers: "leave both as option to decide
about"). The numbers: a Marketplace track (6,818) = ~4.3 generated minutes of ONE version = ~2 app tries (2 versions
each) - not 6x; inside the plan it would be ~$0.55, in overage ~$0.80. Generation is cheaper per try but unknown until
heard (quirky beds have needed many tries); the Marketplace costs ~2 tries but "when I'm downloading, at least I know
what I'm getting". So: show him BOTH - Marketplace candidates (full tracks to listen to) and/or an offer to generate
N options with the cost of each - and let him pick the way. Never spend on either without his word.

**Browsing the Marketplace (no generation, nothing spent):**
- No public API: the public OpenAPI (api.elevenlabs.io/openapi.json, 402 paths) has music = compose / stream / plan /
  video-to-music / upload / stem-separation / finetunes only - nothing to browse or buy; the page's own endpoint
  (api.us.elevenlabs.io/v1/music/explore/songs) refuses the API key ("Neither authorization header nor xi-api-key
  received") - it takes only his web login. The page runs on his signed-in web session - **use Claude in Chrome**, at
  human pace, one search at a time; never call their internal endpoints yourself or extract his session token ("be
  careful so we won't get blocked").
- elevenlabs.io/app/music?q=<words> = Marketplace results (title, creator, tags, length, BPM). To get the details, hook
  the page's own fetch BEFORE searching (javascript_tool), then search in the page's box: it keeps the JSON the page
  itself loaded from `.../v1/music/explore/songs` - per song `title, description, duration_ms, bpm, vocals, sections,
  download_count, public_audio_url` (the whole track, a public CDN mp3 - the same file the page plays):
  `window.__cap=[];const of=fetch;window.fetch=async(...a)=>{const r=await of(...a);const u=String(a[0]?.url||a[0]);
  if(/music\/explore\/songs/.test(u))r.clone().json().then(j=>__cap.push(j)).catch(()=>{});return r}`
  then read `__cap.flatMap(j=>j.songs)`.
- Download the candidates' `public_audio_url` for him to listen (curl, one at a time, a pause between) - FOR LISTENING
  ONLY. A track goes into a video only after HE buys it: the track's download icon -> "Purchase song license" ->
  Social Media -> "Buy & Download" (6,818 credits) - **his click, never yours** (a purchase). Then the bought file goes
  into the project / library like any bed.
- Good searches for comedy beds: "cringe comedy", "awkward comedy", "quirky comedy", "pizzicato comedy".
- **A TV / news bed** (a guest on a panel, an anchor - shaftel-14, 2026-11-25): he wants "the underground music of
  news" - a real news underscore. Generated sfx `loop` beds for it ("tension underscore", "breaking-news drone") were
  "terrible", and so was a call-center hold tune at the punchline ("no need"). Go straight to the Marketplace: "news
  background", "breaking news tension" give many real broadcast beds (News Background Music, News Report : The
  Developing Story...). Send them as 25 s samples mixed UNDER his voice stem at the project speed (~13 dB under).
- ElevenMusic "Sounds" (free loops, drum / bass parts) - commercial terms not stated; not a bed.
A character's chosen bed is HIS FIXED bed for every video of that character - write it here. Rosenblum: being chosen
(2026-11-24) - cringe comedy, not the thriller / drill one; offered library A-D + Marketplace E1-E8 (search "cringe comedy").

**A sound-heavy video (an airport, a market, a hospital...)** - the same order as above, per sound: the library ->
`node tools/el_sfx_pages.mjs --find airport,plane,luggage,announce,crowd` (lists which free pages exist - e.g. airport,
airport-announcement, airplane, plane-landing, jet, luggage, announcement, crowd, crowded-room, cart, gate, beep, door)
-> download those pages (`... airport airplane luggage --out episodes/_assets/<series>/sfx-free`), read index.txt,
listen, pick -> generate only what is missing (cents each; prompts specific: what, where, how far, how long). Only
sounds OFF his shot; no ambience bed unless he asks; no speech (an airport PA announcement IS speech - only if he asks,
and then acted, in Hebrew - "EVERY GENERATED VOICE IS ACTED"). Numbered files to him first; his rejects marked REJECTED.
**frankfurt-flight (2026-11-24) - what he asked for in a multi-place script (terminal / apron bus / cabin):** a set + an
ambience bed PER PLACE (he asked for beds here - "everything like a real airport"), two versions of each in Media (the B
beds on a muted row). The free pages give only 1-3 s snippets - a place's bed is a generated 30 s `loop`
(~$0.05). **The PA, which he asked for:** "dings and announcements, randomly as in a real airport, all the time, but in the
very, very background" = ElevenLabs v4 announcements, acted (`[calm, professional airport announcer]`), Hebrew + English
pairs (Danit + an HE man; real-sounding flights, gates, a paged passenger, unattended baggage), each after a chime, on a
row with the `speakerphone` setup + a big hall (`room` 0.55, `roomSize` 2.2) at volume ~0.15. The announcement the scene
can play off (last call for HIS flight) goes on its own row, louder, in versions (gate C4 / C6 / no gate); the cabin crew
on their own row (small room). Script: `_assets/frankfurt/pa/gen.mjs` + `lines.json`. **Link** = a set + its bed (same
from / dur); a one-shot or an announcement gets its own link (chime + its words) - never the place's, or he can't move it alone.

**Someone shouting behind a closed door (nahor-dubai, 2026-12-12):** the `muffled` fx (two low cuts at 420 Hz) eats the words -
speech-to-text got nothing. For a line that must be understood: clean v4 takes (Gulf-accent English library voices
`xa8eOqmKc5EbIYyKGw0u`, `EzoxNTKsg4JNN7wxAgut`; tag `[shouting, commanding]`) + a `-door.wav` copy (ffmpeg highpass 130, +4 dB at
280, lowpass 1500, light compressor), the clean one stays in Media, and the row's live `room` 0.3. Check the words in the MIX, not
alone. One-shot sfx prompts of "several blows" often give one hit: measure the onsets and build the series from clips.
**His verdict (same day): the effects "really good", the shouts "terrible, robotic, doesn't sound like a person" - and they
should be in Arabic ("funnier").** A two-second line in a narrator's voice comes out robotic. Second round, sent to him to pick
(`_assets/crypto/dubai/voice/ar/gen.mjs`): longer angry lines that build up (stability 0), voices that shout by nature, voices
DESIGNED as a shouting officer (`text-to-voice/design`, `eleven_ttv_v3`), and the sound-effects model shouting the words; a
lighter door (lowpass 2400 + 3400, short echoes). Send speech samples BEFORE building the moment on them.

**An instrument under his singing** (organ-teacher, 2026-12-12; the tool = `tools/organ.py`, his voice is never touched): on a whole
song one run finds the key. On cut-off lines of 3-7 notes the key it finds is unreliable - write each line's chords + melody by hand (the key
of THAT line, the song's chords on its words), `--render` each, one clip per line on its own row, linked to the sung clip, 7-10 dB under the
voice, the last chord ringing ~0.35 s into the interruption. He prefers the CLEAN version over the kid's mistakes. Worked code: the
project's `work/organ/hand.py` + `work/finish.py`.

**One character alone, filmed in several recordings = rule 4b too, at every cut** (organ-teacher, 2026-12-13). Two wrong ways first:
fast_cut's loud edge (-22 dB) clipped soft first syllables ("too many places where you cut the beginning or the end"); then whole clips
with 0.2-0.3 s of air on each side = a silence at every cut: "the cuts are a catastrophe - go back to what we do by the skill: cut where she finishes
talking, stretch the talking a little over the next video, and pull the next video's talking earlier". "Give it more time" never
means air between clips - it means the VOICE gets handles. What to build: word edges by the SOFT sound (> -45 dB held 50 ms), the next first
word 0.05 s before the last loud word (> -30 dB) ends, the picture cut in the middle of that overlap, voices on two alternating rows with handles
(0.25 s before / 0.2 s after). Inside a recording cut only at a sentence end (pause >= 0.3 s); a beat before a punchline stays. Subtitles
of a clip start on its cut. Worked code: the project's `work/recut.py`; check every join on the rendered voices: `work/joins.py`.
**A music bed = one unbroken clip from the first frame to the end, also under singing / an instrument playing in the scene** (his note,
2026-12-13: "leave it also while they play, it should accompany everything"; stopping it there was wrong). **Generated music often opens with
silence** (Alla's minuet: 2 s; "it takes it time to start") - find the first note and start the clip's `in` there. Alla's bed (he called it
excellent): `episodes/_assets/alla/alla-cartoon-minuet.mp3`. ElevenLabs refuses a composer's name with "in the style of" (Tchaikovsky) -
describe the style without the name. **A generated bed also ends with a fade / outro, and he speeds a bed up** (`tempo` 1.05): the 105 s file ran
out before his end ("it must go on to the end"). Make the bed ~40% longer than the video with one jump back to a place that sounds the
same (the project's `work/longbed.py`), never let the video reach the outro. The long one: `_assets/alla/alla-cartoon-minuet-long.wav`.
**Her end poster**: the approved story poster B + the address, `_assets/alla/alla-end-poster.jpg` (made by `scripts/releases/alla/poster/end_poster.py`), 4 s, a
hard cut on the last word, the music's `lift` 8 dB under it (`work/ending.py`).
**The teacher's red pen** (on the copy `organ-teacher-pen`, 2026-12-13 - he liked it and published this version): a torn strip of sheet music above her head - the real notes
appear as the pupil plays, her red marks land on her words (clefs on "מפתח סול, מפתח פה", circles on "אקורדים") - plus punch-ins on her outbursts.
Drawn by `_assets/alla/pen/draw.mjs` (SVG, Bravura music font; `direction: ltr` on music signs), placed by the project's `work/pen.py`. A big new idea on a
video he already likes = **on a copy** (his words: "do it in a copy project, because it's already good as it is").

**Police lights behind him** (nahor-dubai, 2026-12-12 - "a blue-red effect from the backgrounds, as if the building is
surrounded, but from behind him"): two see-through pictures (`police-red` / `police-blue` in the asset library: a glow from
the street, beams, a wash on the ceiling, the sofa dark) as two image rows right ABOVE the set and under his cut-out, one
`link`; the flashing = `anim` opacity + x (a sweep) keyframes, weak while the sirens are far, strong once they stop below. They
fit any set. Keep red + blue together under 3 flashes a second (safe for the eyes). Worked code: the project's `work/lights.py`.
**The takes arrive after the sounds are laid** (nahor-dubai, 2026-12-12): fast_cut first (one `whole` line per moment he reacts,
its `a` = the exact end of the clip before, so the picture runs on), then every knock / shout / translation hangs on HIS clip
(`work/mix.py`): the knocks start under the end of his sentence, the shout fills his silent look, his answer lands on its last word;
a second shout after "one minute"; the music dies at the break-in. A translation of the police = yellow, on the background above
his head, right under the hook (y 490) - never on his face.
**Eyes fixed only where he talks to the viewers** (his words: "when I answer the police don't fix it - cut that out"): the Person
row `eyes: true`, and `eyes: false` on the clips where he talks to someone in the room - split the clip there.
**A Snapchat logo on the takes** sits on him when he comes close and makes a hole in the cut-out: `tools/nologo.py <in> <out>`
BEFORE Analyze (same frames, same times), the takes point at the clean copies. Filmed on a plain wall = add `--saved` (the logo
as learned on nahor-dubai): learning from a flat wall left scribbles on his head (yuval-2).
**White wall left between his fingers** on a dark set (yuval-2): when the camera stood still the empty wall is known - the median of
the frames where he isn't - so every matte pixel that equals it goes out (never the head, never a hole in the shirt). Worked code:
`episodes/yuval-2/work/wall_out.py` (before / after sheet, `--write`) + `wall_in.py` (new previews, the takes point at them).
**An English take + fast_cut**: its recogniser is Hebrew - write `work/words/<take>.json` first (faster-whisper large-v3-turbo, `en`).
**NVIDIA eye contact "Content screening is unavailable. Retry later."** = their service is busy, not our credits: it goes through
now and then - try each take again every ~40 s; don't hand over the v6 fallback as the quality fix without saying so.

## THE CUT-OUT IS BAD - offer the cloud cut-out (his ask, demokratovich-nechamta, 2026-11-26)
"The cut-out is terrible... go clip by clip, frame by frame." **He decides: say what is wrong and OFFER it ("Do you want
the cloud cut-out? ~N min, ~N cents") - never run it unasked, never a button.** When he says yes:
1. **Look first, over green, at the frames it fails** (decode the take and the matte the same way: `scale=432:768:flags=area,fps=30`,
   same frame index - never `-ss` on a VFR take). Usual causes: a white wall / ceiling behind the head (the bald top
   vanishes), something round behind the head (a wall clock -> a grey blob on the kippah - `hybrid` brings it in), fast
   hands (ghosts / dropped), a face filter (the AI beard). Local fixes (`hybrid`, `body`, `matte_cut`, `keep_objects`,
   `wall_cut`, SAM points) are small patches; SAM 2 can't take a filtered face as one piece.
2. **The cloud cut-out = BiRefNet-portrait on every frame**, a Cloud Run JOB `matte-birefnet` (NVIDIA L4, europe-west4,
   boostmind-b052c; image `europe-west4-docker.pkg.dev/boostmind-b052c/studio-jobs/birefnet`). Code: `tools/birefnet/`
   (Dockerfile + run.py = the job, cloud.py = the command). One command uploads the takes, runs the job, brings the mattes:
   `python tools/birefnet/cloud.py <episode id> [take ...]` -> `work/matte/<take>.birefnet.mkv`. ~4 frames a second, ~$1
   an hour of job time: nechamta's 5 takes (4,040 frames, 2:14) = 17.5 min, ~30 cents. It cuts every frame of the takes.
   On his CPU (no GPU) the same model is ~13 s a frame - hours, full load (his PC blue-screens) - never locally.
3. **Into the project:** episode.json `"matte_engine": "birefnet"` -> Analyze (it finds the mattes, remakes the cut-out
   previews `work/public/takes/<take>.webm`). Analyze rebuilds project.json: **re-check everything changed by ops since the
   last build** - it put the length back (an end card added by ops became 1 frame long), and a phone take with a rotate
   flag came back as 1280x720 (`fit: cover` zooms it - fix the asset's w / h to 720x1280 by `asset.add`; a tool bug).
4. Check over green again at the same frames, then the test export. Left: a very fast-blurred hand is soft; the kippah
   top can clip a little on a head turn.
Changing the job: edit `tools/birefnet/run.py` -> `python tools/birefnet/cloud.py --build` (Cloud Build, ~5-10 min, new
tag in `image-tag.txt`, the job pointed at it). Logs: `gcloud logging read "resource.type=cloud_run_job AND
resource.labels.job_name=matte-birefnet" --project boostmind-b052c --limit 30`. Hosted alternative if it ever isn't
enough: fal.ai Bria video background removal (~$0.05-0.14 a second of video, an account he'd open) - not tried.

## PREPARE CLIPS FIRST - footage -> natural clips, before any editing (his ask, 2026-11-26)
"Editing goes well when the clips arrive clean" - rosenblum-2 lost hours because splitting, trimming and whispers were
found inside the edit. So the FIRST step of every video with footage, before any cut: he says "prepare the clips" (or
you do it as step one) -> the session runs, after Analyze made the takes' cut-outs + words:
`curl -X POST localhost:4747/api/p/<id>/build -H "content-type: application/json" -d '{"action":"prepare"}'`
(a studio job - check `GET /api/jobs` busy first; `{"assets": [...], "script": "scripts/x.txt", "dry": true}` optional),
or straight `.venv/Scripts/python.exe tools/prepare_clips.py episodes/<id> [--dry]`. What it does, per take:
split at every recording restart (scdet >= 10; 5-10 only when no real word spans it and the face jumps - rosenblum-2's
hidden restart at 297.25 s scored 8.8), trim the phone at each recording's start / end (face gone, too close, off its
place, eyes aside, the reach - MediaPipe; a "phone" moment longer than 2 s = probably acting: KEPT and asked), never
within 0.6 s after / 1.0 s before a restart, silence before the first word KEPT and asked (the tea walk), markers
(אקשן / קאט) and claps cut exactly there, whispers re-read, the script lines per clip (the take's own speaker only;
a broken-off try counts; lines the script repeats word for word are no retakes), retakes (the LATER kept), the sound
offset and the room-noise floor per clip. Out: one asset per clip in Media -> **Clips** (named "רוזנבלום · line 7 ·
take 2/3", pointing at the original take with clip.in / clip.out - placed, its edge drags out to the whole take),
grouped under its take, the questions in gold on the clip; work/prepare/report.txt (questions first), sheet.jpg (LOOK
at it), plan.json = a ready `tools/fast_cut.py` plan of the kept clips in script order (+ restarts, audioOffset).
**Bring him only the questions** (one line each, with the clip's name) - every other clip needs nothing from him; his
answers go on the clip (Media's Use / Don't use + note, or fix in / out) before fast_cut. A re-run replaces that take's
clips and keeps his marks. Not seen yet: a hand reaching for the phone while the face stays still (a face filter moves
the picture all the time - demokratovich-shut's ends) - fast_cut ends a line on its words anyway; tell him if a clip's
last second shows the hand. Held things in the cut-out: tools/sam/keep.py tracks in 30 s pieces now (KEEP_CHUNK) - a
long span no longer runs out of memory.

## ONE LONG RECORDING WITH MANY TAKES - find the real scenes first (his ask, rosenblum-2, 2026-11-26)
"A long shot with several clips, several takes - find when a clip is starting and when it is ending ... remove the areas
where I'm starting the camera or moving toward the camera." The general script, for ANY video like this:
`.venv/Scripts/python.exe tools/take_finder.py <video> --script scripts/<id>.txt --who <name> --take <asset label>
 --words episodes/<id>/work/words/<label>.json --plan work/plan.json`
It lists every recording restart (hard picture jumps - nothing is taken across one), cuts each recording to its scene
(0.30 s before the first word to 0.25 s after the last, never the 0.45 s / 0.35 s phone-tap edges), FLAGS more than
1.5 s of silence before / after the words (silent acting, or him walking to the camera - decide from the sheet, never
cut it blindly), matches each scene to the script lines, marks a line said again later as a RETAKE (the later one
wins), and lists script lines it found in no scene. Out: report.txt + sheet.jpg (first / middle / last frame of every
scene - LOOK at it) + scenes.json, and with --plan a ready `tools/fast_cut.py` plan of the kept scenes.
Then the dialogue: `tools/fast_cut.py <ep> plan.json` (dry run, then `--go`) with the plan's line options learned on
rosenblum-2: `whole: true` (a whispered line - the loudness map takes whispers for silence and cut them away), `hold: S`
(keep S s after the last word - the class laughs, he waits; the next line starts after it), `set` (another set for that
line - a second camera angle). Whispers the recogniser dropped: take_finder re-reads them; merge those words into
`work/words/<take>.json` before fast_cut, or their subtitles are missing. Keep the steps after `--go` (voice levels per
clip, laughs onto their beats, subtitle fixes) in one script in the project's work/ - every rebuild needs them again.
His notes on the first cut (rosenblum-2, 2026-11-26) - do them BEFORE he sees it next time: (1) the silent acting the
flags point at IS the opening - "see the teacher walking in the class blowing on his tea, Omer concentrated on the exam,
then Omer notices him and calls" (a quiet part - the cut had dropped it): the walk as a silent `whole` line, the other
one's silent seconds before his first word (`a` early + `whole`), and the turn toward the camera kept before the reply
(`over` negative so each starts after the one before); (2) a short line of the other character is never cut inside
(Omer's 3 s call had become 3 clips) - `whole: true` on his lines; (3) the whispered aside before addressing the class
("טוב, רגע, אני אקריא... שאלו אותי כבר") and the step back stay - a take's lead with words in it is part of the scene.
Round 2 of his notes (rosenblum-2, 2026-11-26), each one a rule for the next long-recording dialogue:
- **Sync: phone exports start their sound later than the picture** (ffprobe stream `start_time`: TikTok 80 ms, his other
  file 26 ms) and lesson.py's take audio drops that delay - the voice runs ahead of the lips ("make sure the video is
  synced"; he blamed TikTok's long videos). Check `start_time` on every take; fast_cut plan `"audioOffset": {take: s}`.
  (The engine bug itself is the Studio session's to fix.)
- **A face filter (Snapchat) holds the picture back: the voice comes BEFORE the lips in the file itself** (nahor-dubai, 2026-12-12:
  "the sound isn't synced at all"; every file check said 0 ms - the fault was in the clips). Run `tools/av_sync.py <takes>` on
  every new footage BEFORE the cut: healthy = voice ~60 ms after the mouth; his Snapchat takes were -50..-60. Fix = every video
  item's `in` += the number it prints (0.12 there); voices, subtitles and sounds stay where they are.
- **A TikTok export = many TikTok clips glued, each with its OWN sync** (ami-polymarket, 2026-12-15: "the sound isn't synced -
  it happens to me with TikTok exports, not Snapchat"; "here you see me starting the filming"). (1) The joins are soft: scdet
  scores 4-8.5, so take_finder's threshold 10 misses most - run `scdet=threshold=3` and treat every hit as a restart. (2) Sync
  differs per clip and can drift inside one: cut the take at its joins and run av_sync on each piece (Ami: voice early 0.06 s in
  the first clips, 0.11 s later; Oren: 0.11 s drifting to 0.03 s) - shift every video item's `in` by ITS piece's number.
  **(2b) THE REAL CAUSE - a broken audio clock** (same video, his third "still not synced"): Ami's TikTok file's AAC packets
  say 23.33 ms each, the decoder gives 23.22 ms (`ffprobe` packet durations: sum / count). The studio decodes a take's sound
  straight through (layers_audio) and places the picture by timestamps, so the sound runs AHEAD of the picture more and more:
  0.03 s at the start, 0.29 s at 1:18, 0.63 s at 2:00 - a flat per-clip shift can't fix it. Check every TikTok take: decode
  it whole and from a seek (`-ss t -i`) and cross-correlate a few seconds at several t - any growing difference = this. Fix:
  each picture clip plays from `in + drift(its middle) + 0.05` (the project's post.py `drift`), Oren's healthy file needed none.
  Measure word edges on the straight-through decode (what the studio plays) - a `-ss` measure is off by the drift there.
  Verify clip by clip: the take's plain.mp4 at the picture's `in` + the straight wav at the voice's source, av_sync -> +40..+90.
  **The drift is a STEP per TikTok clip, not a slope** (naomi-midrag, 2026-12-15 - his idea: "each time you stop and continue it adds
  some drift"): measured at the start / middle / end of each of 16 clips it was constant inside a clip (to 1 ms) and jumped at
  every join (.084 -> .13 -> .205 ... -> 1.047 s over 5 min). So: find the joins (scdet threshold 3), measure ONE number per clip
  (a 2.5 s `-ss` window cross-correlated against the straight decode, 1 s into the clip), picture `in` = sound + that clip's number.
  Interpolating a smooth table is off by up to ~0.08 s near the joins. One command: `python tools/tiktok_drift.py <video>` (the joins + each clip's number).
  **Ami (עמי, the TikTok nose filter) - check his sync in EVERY video of his** (his ask, 2026-12-15: "put a note on Ami that his
  sync sometimes needs fixing"): his takes come as TikTok exports with this broken clock; measure the drift first thing,
  before the first cut, and fix it as above - he noticed it three rounds in a row. Oren's file was fine; check him too.
  (3) "Last clip of each section" = the last TikTok clip of that line. (4) A word can start 0.15 s after a join: fast_cut's
  0.6 s restart margin cut "תקשיב" - give no `restarts`, set a / b yourself, then trim any clip / voice that crosses a join
  (the project's `work/plan/post.py`). (5) "Don't stop Ami's flow for Oren's small reactions": a "נו" or a short question
  goes OVER the other's continuous take (its own linked group + a 1 s cut-away on the strip, its subtitle on its own row),
  never a split of the flowing line.
- **One person, a short pause taken out (under ~0.33 s) = don't cut it** (same video: "you swallow many words at the start or the
  end"): the two voice handles overlapped on the SAME stretch of the take, so the end of the word played twice 0.1 s apart. Keep the pause,
  the voice split in its quietest point. Elsewhere: the next word starts >= 0.14 s after the last one's soft end, handles ~0.35 s.
- **Naor / Nahor breathes out while he talks: his last word is almost whispered** (his note, 2026-12-12: "the last words I say in a
  whisper ... that makes you cut it - know this about Naor"). At -40..-45 dB it looks like silence. Find the end by the breath band
  (1.5-7 kHz, 50 ms steps): it decays 0.2-0.4 s past the loud part, then a short hole, then the inhale. Picture + voice run to that hole,
  the soft part is its own voice clip (same source, `gain` ~3.5), no knock / crash on it. A last syllable can come after a 0.1 s hole ("במדי-נה"): the real end is the hole right before the inhale
  (the inhale = a steady hiss for 0.3 s), not the first one. Check: transcribe the voice rows WITHOUT a prompt.
- **scdet misses restarts** at threshold 10 when the framing barely changes (one scored 8.8 - he saw himself start
  recording). Scan again at ~5 and confirm each candidate with the words / a frame.
- **Two recordings, two room noises** (14 dB apart here): every cut between them jumps. Measure each take's noise floor;
  a low cut on the noisy one + ONE steady hum under the whole video (an ambience he DID ask for - no events in it).
- **Turns overlap more than 0.1 s here** ("faster, like our quick edit"; 0.25 base, punchlines 0.6-1.0), the picture
  switches on the speaker's first word (never on a clip edge that shows him before he talks).
- **Laughs start ON the punch word** (its start, not its end), louder on the big ones, several files mixed; the peak
  laugh only grows and the video ends on the punch with a cut.
- **A held paper the cut-out loses: zoom in instead** (his idea) - the Close shot at 1.5 (person + background together)
  on the reading clips; then move the subtitle rows below the faces (y ~1480).
- **VOICES AS RECORDED - no processing unless he asks** (his words, rosenblum-2 2026-11-26: "in the whispers don't raise
  the sound - the way I film it is great, not on me and not on Omer" / "put all the sounds as they are originally, I
  think you only did damage"): voice rows `voice: false, clean: off, level: off`, no item gains, no lift of whispers, no
  voice chain - not even a chain he approved on an earlier video. Timing fixes (the start_time offset) are fine.
**One-shot monologue, his retakes (vova-tokens, 2026-12-02 - "sometimes the last sentence is the first sentence of the next
one, take it from the next one, usually the next clip is the better one"):** he restarts a passage without stopping: a short
"נו." (whisper also hears "נו במטה" / "במה אתה" - the reset + the record tap) sits between the two attempts. Keep the LATER
attempt of every repeated sentence, cut the reset words, keep a "נו," that the script itself opens a line with. Write the plan
by hand from the word list (fast_cut's auto-retakes guessed wrong on a tongue-twister ending) with `--keep-retakes`. "קצבי"
(he types it "Kitsby") = rhythmic: speed ~1.2, no pauses, the beds of the character's last video.
**Markers for the next shoots** (his idea): say "אקשן" before a take and "קאט" after it, or clap - the tool cuts at
the spoken markers (`--markers אקשן,קאט`) and lists claps as boundaries; without markers it falls back to restarts + words.

## THE READER - every script a session writes or changes (his words, 2026-11-27: "fix the reader I don't have any text
## and make it clear how to work with the reader - it's the second time this week")
He films from the Reader (localhost:4747/reader/). A script that reads wrong there = he stands in front of the camera with
no text. The file is the project's script (`episodes/<id>/script.txt`, or `scripts/<name>.txt` when episode.json has
`script`); write it through `/api/new-from-script`, or edit that file and keep the rest as it was.
- **One person (a monologue):** every spoken line on its own row, plain - no names. That makes the Reader a prompter.
- **A dialogue:** EVERY spoken row `Name: text` (the same spelling of each name every time).
- **A direction (הוראת בימוי):** its own row, whole in `(…)` or `[…]` - where we are, what he does, what is heard
  (`(בגייט, ליד שער העלייה)`, `(מתיישב)`, `(ברקע - כריזה, קריאה אחרונה...)`). Never inside a spoken row, never `**`.
  **Name the character in it** (`(חני נבהלת ועושה מיוט)`, not `(נבהלת)`) - by name it prints on that character's pages as a
  box to tick (2026-11-29). Every action he has to film = its own row. A translation stays inside the line, where he wrote
  it: `שטיל! (שקט!)` - small, grey, not counted, not in the subtitles.
- `#` rows are not shown (the title `# ...` on row 1).
- **He never records speech while typing** (his rule, osnat-war 2027-01-02: "we must remember already in the Reader that I must not
  record with the typing" - the echo on her voice doubled every keystroke and no word was understood): a script where the character
  types / makes noise with the hands gets a direction at the top, `(מדברים בלי להקליד - תנועות הקלדה באוויר, ההקלדה מצולמת / מוקלטת לבד)`,
  and the typing sound is its own take or a ready sound. Already recorded together: split first (ElevenLabs voice isolator,
  `/v1/audio-isolation`), the echo on the voice only, the typing back dry on its own row.
- **Then ALWAYS run `node tools/reader_check.mjs <project>`** - the Reader's own parser (`render/reader/parse.js`):
  it prints monologue / dialogue, the count of spoken lines and every line as he will see it; exit 1 = rows he won't see.
  The count must equal the lines you wrote. Only then tell him "refresh the Reader".
- What broke it (frankfurt-flight): I added `(ברקע: כריזה ...)` - the colon made the Reader take it for a `Name:` line,
  the script became a dialogue and every plain spoken row vanished; he saw only the directions. The parser is fixed
  (a direction never counts as a speaker; a dialogue needs `Name:` rows to be at least a quarter of what's said), and
  the check above catches anything else.

## The workflow (every video)
1. **Studio up?** `cd c:\workspace\BoostMind\zoomcut\render && node server.mjs` (background). Never restart it or start
   another heavy job while ANY job runs, test (`_`) projects too: `GET /api/jobs` → `busy` must be empty.
2. **Footage.** The folder he names, or **the Drop**: he uploads from the iPhone at
   https://shlomiverse.com/drop/ and files land in `Downloads\drop\<folder>` - **only for a folder this computer asked
   for** ("Download here": `POST /api/drop/pull {folder}` - demokratovich-vayeshev 2026-12-04: nothing came down until
   I called it; the Drop keeps every file). Never copy them yourself with gcloud while the studio runs - its next pull
   brings them again as `<name>-2.mov` copies. Check with `gcloud storage ls gs://boostmind-drop/<folder>/`. **His marks:** in Media he marks takes Use / Don't use with
   a note (asset `mark` / `note`, layers.md) - read them before picking or changing takes. **Every video on the
   layers is marked Use** (his rule, 2026-10-28 - he was marking them by hand): after anything that puts or changes
   videos on the layers (Analyze, a builder run, your own ops), run `node tools/mark_used.mjs <ep>` - it marks the
   unmarked ones Use, keeps his notes, never flips his Don't use (a used ✕ one is listed: tell him). **His Use marks are the takes to use** (2026-10-28, haredit-2: he
   marked 759BC0AF / CA80BF04 and the cut still had the older takes - "see that you used the video I marked"): every
   Use take that is not in the cut replaces the take of the same passage. Two Use takes of one passage = pick one,
   clear the other's mark and note why on it ("same part as X - X is in the video"), so Media shows only what plays. iPhone
   and filter-app files have random names (`13944E36-….MP4`, `export_….mov`):
   - **Number the takes in Media** (his ask, yaniv-physio 2026-12-09: "you didn't number me the media"): label every take
     `01 <what it is>` ... in recording order, `★` on the ones in the video, and alternative tries of one moment as their own
     clip assets ("תמיר תעצור 1-4"). fast_cut reads words by label (`work/words/<label>.json`) - link the file to the new name.
   - **who is who** from a contact sheet of frames (wig, cap, glasses, shirt); ask once if unsure;
   - **order** from the recording time → episode.json `"files": {"<file>": {"char": "ofer", "order": 2}}`. **A Drop folder:
     read `Downloads\drop\<folder>\drop.json` first** (since 2026-12-09): `order` = the takes oldest first, `orderBy` says by
     what - `recordedAt` (the phone's own time of each file), `pick` (the order he picked them in on the phone) or `uploaded`
     (files sent before 2026-12-09: upload time, a guess). An iPhone upload's `creation_time` is the moment iOS exported it
     for upload - the same few seconds for every take, NOT the recording (longevity-1). "The later take is usually the
     better one" - so this order matters. Not from the Drop: `ffprobe … creation_time`; filter-app exports: the number in the name;
   - he uploads while you work: start with what's there, but **one build with everything** - cancel a build a new
     arrival makes obsolete (`POST /api/ep/<id>/cancel`) instead of rebuilding twice.
   - **Ask how many takes he sent when the count looks low** (tzvika-1, 2026-11-02: one file had landed, he had shot
     four scenes - I edited one and sent it; "you did something strange"). The engine orders takes by FILE NAME, not by
     time: with random iPhone names always write `sequence` [{take, from, to}] in recording-time order. A passage
     said in two takes (the end of one = the start of the next, re-said): end the first before it, use the retake.
   - **After every build read the first subtitle of every piece**: the builder can start a piece after the first word
     (tzvika-1 started at 1.87 s and lost "הפרומפט שלנו") - pull the edge back with `/api/ep/<id>/trim`.
   - **A new PC** (2026-11-02): `zoomcut/setup.ps1` sets up all of it in one step - tools, npm + the export's browser,
     `.venv` from requirements.txt, Google sign-in, the keys from Secret Manager (`studio-keys`), `models/` from the
     bucket, the cloud sync on. Every project and the asset library then come from the cloud (render/cloud/,
     zoomcut/CLAUDE.md "The studio online"). Say so to him in one line.
   **Look before you plan:** ffprobe each file, frames, transcribe (faster-whisper via `pipeline.transcribe._get_model`,
   feed numpy). Know the footage second by second.
3. **Pick the recipe** (table below) and read it. (Where an idea starts: the studio's **Ideas** page in the left
   rail - his notebook of video ideas, `GET /api/ideas`; "add an idea" = `POST /api/ideas {title, text}` (Hebrew, his
   words, speech-to-text slips fixed). The file is git-ignored - unfilmed jokes stay out of the public repo.)
4. **Make the project** - before filming, from a script: the Reader's **Paste → "Create a new project for it"** (one
   camera / Zoom call, optional "settings like" an earlier project) makes the project with the script AND its Drop folder
   (`POST /api/new-from-script {name, kind, like, text}`) - he films with the Reader, uploads the takes into that Drop
   folder, and the project finds them. Or after filming: the editor's "+ New video" (`POST /api/new {name, template: "zoom" | ..., folder, from}`;
   `from` = the closest earlier one-camera project: its set, music, voice, eye contact, look, subtitle style).
   `input_dir` points at his folder - never copy footage. Every new project is a layered one from the first minute
   (an empty project.json) and opens in the one editor with a **"New video"** step:
   - Zoom: the footage files with a thumbnail each - pick who is in each (Dialogue / Listening). The analysis starts
     by itself once every file has its person (`POST /api/ep/<slug>/files` per pick; it answers `waiting: n` until
     the last one).
   - One camera: the takes, and **Analyze**.
5. **Eye contact only when the video needs it** (2026-10-25): any `eye_contact` key - even `{"on": false}` - runs it
   (minutes). Not a talk to the lens -> remove the key before Analyze (`recipes/monologue.md` → Eye contact).
   **Analyze through the server** (`POST /api/p/<slug>/build {action: "analyze"}`, wait on `/api/ep/<slug>/job`),
   never a parallel CLI run, and only when `GET /api/jobs` → `busy` is empty. The analysis (zoomcut.py / lesson.py)
   ends by writing the project's layers; they appear in the same editor. Then **fill the layers** (hook text, end
   poster, backgrounds, voice cleaning, effects, sounds) with ops - read `layers.md`; copy the look of the closest
   earlier project as ops.
   **A background, music or a sound: the library first** (his rule, 2026-11-02 - "look for images when we need
   them", no tagging run): `zoomcut/library/index.json` (or `GET /api/lib`) = everything his layered videos used,
   with the series / video / prompt / labels each came from. Search it, LOOK at the candidate pictures (Read the
   files) and check the sounds, and use one (`POST /api/lib/<id>/add {ep}`) before generating anything new.
   **Anything you DO make goes into the library at once, labelled** (his rule, 2026-11-02): the makers take
   `--about "<what it is, for which video>" --tags "<mood, place, use, character, style>" --project <id>`
   (`tools/leonardo.mjs`, `tools/elevenlabs_music.mjs`); anything else -> `node tools/library_add.mjs <file> --about
   ... --tags ...`. `node tools/library_add.mjs --unlabelled` must be empty for what you made before you finish.
6. **Self-review before he sees it** - lines (rule 3), rhythm (rule 4), voices (levels per take: a mostly silent take
   gets a huge automatic gain), stills of the key moments (opening, every cut-off, the ending) through the export path.
   **What he marked to keep comes first:** before ANY cut-out work run
   `tools/sam/.venv/Scripts/python.exe tools/sam/keep.py show episodes/<id>` - it lists what he marked in the editor's
   "Keep things" window ("Save for Claude", his ask 2026-11-04: "a way to help the session not make mistakes"), with a
   picture of each thing outlined (work/keep_marks/) and whether the cut-out has it yet. His marks are his instruction:
   keep exactly those (Analyze makes them - episode.json keep_objects), look at the pictures, never swap them for a colour
   range or a box. **Anything he holds** that he did NOT mark (a bottle, a box, a phone, a booklet): mark it yourself the
   same way (reference.md "KEEP THINGS" - a point or two, `keep.py preview`, look) and tell him what you marked; the
   older ways (reference.md "HELD PROPS - THE ONE WAY", `prop_color` / `props`) only where tools/sam isn't installed - the
   cut-out engines drop held props or leave them see-through ("a recurring issue", 2026-10-28). **Every full export: `python tools/flash_frames.py <ep>`** - one-frame flashes
   (he saw "a glitch of empty Hani for a micro second" on some cuts, 2026-10-28: the exporter placed a third of the
   clips a rounding-hair late, fixed in pipeline/export_layers.py; the check stays). Exit 1 = don't send it.
   After a rebuild, the picture lane: no two items overlapping, no gaps. Fix what you find first.
6b. **THE FIRST PASS ALREADY HAS ALL OF THESE** (his rule, 2026-11-27: "in the first pass you already arrange the text on
   the video, the caption, the tags and the character in the export window") - never left for a later round:
   - **the text on the video** - the hook (פוב, in Hebrew - never "POV") as a text layer on top, his words when he gives
     them (else write one in his style and say so). **His text goes on EXACTLY as he wrote it - not one letter changed**
     (2026-11-27: I "fixed" his "הזיה" to "ההזוי" - "אל תשנה שום דבר בטקסט שלי"), and the same words in the X text /
     title when they reuse it. Font: Assistant (`font.assistant`), like every hook of his - never the default font;
   - **the caption + hashtags + YouTube title + X text** saved in the Send window (step 7 below, `publishing.md`);
   - **the cast** - every character in it on the Send window's "Who's in this video?" (`/api/ep/<id>/cast` + project
     `characters`; a character already fixed there shows as fixed).
7. **Hand over:** the link, the length, the lines you fixed or could not find, 2-4 timestamps worth his ear, one line
   that he can drag any cut edge to pull footage back. **And the post is already written** (his rule, 2026-10-25):
   every video you make comes with its DEFAULT caption - a hook line + 3-6 hashtags, in the character's voice
   (`publishing.md`), **always including #שלומיוורס** (every video, every platform - his rule, 2026-11-01; max 5 hashtags,
   only real in-use ones; a high-tech video = exactly #הייטק #הייטקס #צרותבהייטק #שלומיוורס, nothing added) - and its YouTube title, saved into the Send window (`POST /api/ep/<id>/publish {save: true,
   platforms, caption, title}`), so when he opens Send it's all there; tell him the caption in the hand-over.
   **And who's in it**: the Send window's "Who's in this video?" chips (`POST /api/ep/<id>/cast {cast: [ids]}` + project
   `characters`) - every character who appears or speaks; that is how the video reaches their pages on the Shlomiverse
   (his rule, 2026-11-09 - he had to add Hani / Osnat / Yotam himself; publishing.md step 2b).
8. **Iterate on his notes**, keep a short line going while you work.
9. **Send - one window for everything** (2026-10-25): the top bar's **Send** button opens it - **Test on my phone**
   (`POST /api/ep/<id>/export {test: true, send: ["telegram"]}`: 378x672, ultrafast, `out/<id>.test.mp4`, marked TEST,
   never published - to check the look and the sound), **Send the file** (Telegram, Email) and **Publish** (the
   socials). An up-to-date full export goes out as is; otherwise its button exports first (`out/<id>.mp4`, 1080x1920).
   **This is his step** - you never press Send or export Full quality for him (rule 8); you tell him it's ready.
   Commit and push when he asks - only your own files (other sessions have uncommitted work in this repo).
10. **Post it** - read `publishing.md`. The caption you saved in step 7 is in the Send window; **he presses Send**,
   never you. Instagram, TikTok drafts, YouTube Shorts and X are live; Facebook = a Telegram reminder to share the
   Instagram Reel.
11. **Put it on the Shlomiverse (= "upload it to the verse")** - part of publishing, not an extra; the ONE path is
   in `wiki.md` "A finished video -> the Shlomiverse". The studio's "site" job runs
   `render/verse.mjs` by itself after every Publish (Jobs panel "Shlomiverse"); by hand
   `POST /api/ep/<id>/site` (`wiki.md`): web copy + poster, the record through the Shlomiverse's publish API (the fan
   title by Terra, the site and the chat read it at once). Check it ended ✔ and act on any "!". Until then the video isn't on https://boostmind-b052c.web.app/wiki/ and the characters can't talk
   about it. **Do it the moment he publishes - don't wait to be asked** (2026-10-25, haredit-1: he had to remind me).
   A video reaches the wiki only when its project is **done** (`POST /api/ep/<id>/done {done: true}`) and has
   `out/<id>.mp4`.
12. **Every place the character and the video must reach - check each one, every video** (his ask, 2026-10-25:
   "make sure the edit video knows to guide each session to add the character to all these places if it wasn't
   already, and the character's videos"). **The site job checks these by itself** (`publish_site.py --check`, run by the site job)
   and prints one `  !` line per gap - a missing portrait, a Techy-Tech card, a site without a links-page button, a
   character site that shows videos but not this one. Act on every `!` line. For each character in the video:
   - [ ] **Characters page** - a profile (`POST /api/characters/<id>`), its portrait, the video in `videos`, the
     facts the video added (family, catchphrases) - saved in the Shlomiverse's database, live everywhere at once.
   - [ ] **The world's site** - a Techy-Tech character gets a team card (`public/techietech/index.html` TEAM +
     the org chart DIVS, photo `team/<id>.jpg` 560x560 corporate headshot) and BOTH copies deployed:
     `sh techietech-site/deploy.sh` (techytech.web.app) AND `bash scripts/deploy.sh` (/techietech/ on the
     main site). His browser caches techytech for an hour - tell him Ctrl+F5.
   - [ ] **Their own site** if they have one (a new video tile, its 540p copy) + its button on the links page.
   - [ ] **The Shlomiverse wiki** (step 11) - character page, portrait, the video, the fan copy.
   - [ ] **The chat agent** - it learns from the brain the server composes from the database records (since
     2026-11-05; `shlomiverse-content` skill): after `build.py` + `node scripts/wiki/push.cjs` it knows within ~3
     minutes - no wikiChat deploy (only when wiki.js itself changes). Then TEST it: POST
     `https://europe-west1-boostmind-b052c.cloudfunctions.net/wikiChat` `{"mode": "<id>", "own": true,
     "messages": [{"role": "user", "content": "<a question about this video>"}]}` (Python, UTF-8; `own` keeps it
     out of his logs) and read the answer - it must know the new video. The chat answers 3 questions a day without an
     account (since 2026-11-01, counted per `v` visitor id, else per address) - send `"v": "test<anything new>"` so a
     test isn't refused (429 `quota`).
   Before a main-site deploy: other sessions' unfinished pages ride along - compare the modified `public/` files with
   the live ones first (md5 of local vs `curl`), and say what else would go out.

## More of his rules
- **Colour that comes back slowly ("like a Spielberg film, the picture fills with colour") = the `grade` effect, never a
  faded copy or a hard switch** (poland-guide, 2026-12-22 - three rounds: a look split on the word was "extreme", a
  faded copy fading out over 2 s was "terrible, it just switches"). An effect row `{filter: "grade", amount: 0.9}`
  right above the picture, one item from 0 to the switch word + ~6 s, `fade_in: 0`, `fade_out` ~6 s (eased, editor
  and export the same curve). "Subtle - people on social won't notice, people who know will". **Trap:** a video clip's
  `anim.opacity` shows in the editor but the export ignores it (export_layers.py: only a fixed `opacity`) - measure an
  export's colour over time (`signalstats` SATAVG at 6 fps) before trusting a fade. Tool gap, not fixed yet.
- **Two Drop sends (Pre-release) never at the same time** (same day): each one reads and rewrites the shelf's
  index.json, the second overwrote the first and only one video was on the shelf. Send one, wait for it to end, then
  the next.
- **Illustrations on a talking video = ONE fixed window from the character's world, never a sticker "out of nowhere"**
  (naomi-midrag-blend, 2026-12-16 - he called the previous card-over-her-face "disgusting", then "really really excellent" for
  this): Naomi (a doula) got a small NICU incubator top-left, above her head, never on a face or the sponsor strip; 4 rows -
  `win.back` (the incubator, no wheels), the content between, `win.front` (the acrylic + arm-port rings + the base, which
  hides the content's legs), and a text row on its **name card** carrying a pun / punch ("דורה Z", "העבר משימה", "מצב
  טיסה") - his favourite part. Motion: the window fades up, THEN the illustration grows from its floor on the word; a
  swap = the old shrinks down, the new grows; one window open through a run of related lines (no blinking). Content = GPT
  sunburst LOW 3D die-cut stickers (~$0.025 each), one idea each, readable at ~300 px - a complex scene was "too hard to
  understand"; a recurring Gen Z = messy curly hair, beige hoodie, earbuds. Labels one line on the card (size by length).
  Every illustration gets a yellow timeline note (`notes` with `end`) so he walks through them one by one.
- **A song clip from people's sung takes** (zot-hani-karaoke, 2026-10-29): every take its own audio layer (the WHOLE
  original take, one item per line placed on the beat with `in`), the processing live in the layer's `voice` chain
  (low cut, warmth, presence, de-ess, comp, a little room) - NEVER a resynthesized / pitch-corrected file: my WORLD
  tuning made it "terrible". Two or three voices at a time (lead + a double; the rest muted layers he can turn on),
  vocals ~1 dB under the music. The words = the `lyric` text style ("a word here, a word there" - not karaoke), the
  font from the poster's look (Rubik Spray Paint for a brush-graffiti title, `fonts/`). He trims the start / end
  himself (a note "שיתחיל מכאן", End here) - follow it. **The whole recipe and its tools: the `make-songs` skill**
  (`skill/make-songs/SKILL.md`).
- **He can always re-trim the cut himself - in the one editor, in every kind of video** (asked 6 times, last
  2026-10-22: "make sure I can drag videos to start before them and after them... always on partial videos"): every
  cut piece's edge drags out to take more of the original take, or in to take less. Zoom: the drag becomes a line
  fix (the analysis re-times the line, picture / voice / subtitles together). One camera: as in CapCut (2026-11-05) - the edge
  shows more / less of the take and everything after it moves by exactly that (end card, music, subtitles - the words
  it uncovers get subtitles), live, no rebuild. A session doing the same: the same ops (`/api/p/<id>/ops` - the clip +
  its voice, everything after shifted, `project.duration`), not `/api/ep/<id>/trim` once he has hand edits / an end
  card - `/trim` re-cuts the whole take and that re-cut broke sagi-1's end. A layer you make
  yourself: the item's edge pulls back footage up to the take's start / end.
  **The whole-take rule for any session:** a video item points at the WHOLE take (`asset` = the take, `in` = where the
  piece starts in it). Never a file cut down to the piece - then there is nothing to pull back.
- **Sound is never naked; calls always have the other side** (2026-10-25, haredit-1; the AMBIENCE part withdrawn 2026-11-24 -
  no ambience unless he asks, see the pre-footage rule): every video gets an ambience
  layer of the place + a bed (reusable comedy beds in `_assets/music/`), and every phone / Teams call gets the
  other side's mumble in her pauses (`recipes/offscreen-voice.md` → hani). A whispered blessing / drinking is acted,
  not silence - check the frames of a long pause before cutting it.
- **A phone-filter monologue (Asaf on the couch - TikTok-app takes with a face filter, many short recording
  segments): cut EVERY pause** (asaf-1, 2026-11-03: "the edit is terrible - cut all the silence in between sentences -
  sometimes you can see me just start or end shooting"). Not the demokratovich rule above: here `cut` = {merge 0.2,
  pad_in 0.05, pad_out 0.1, join 0.3, after_last_word 0.15} (silence cutting ON), `cutout: false`, speed 1.15, the
  video opens on his first word. Recording restarts = `scdet` jumps (`ffmpeg -vf scdet=threshold=10`): `sequence` from
  just after each jump; drop the repeats of the opening (use the last take). Check the picture lane for 2-6 frame
  fragments (a click as he presses record) and breaths inside a piece (`cut.removes`). His script = the subtitles.
  **His notes on the next round (2026-11-03) were all things a script can find - do them BEFORE he sees it:** every
  pause of 0.15-0.2 s between sentences inside a piece (`cut.removes`, measured at 10 ms, keep the next consonant), every
  piece that ends 0.3-0.5 s after its last word (end it on the word's energy end; `join` 0.3 then lays the next line
  over it - "I rather one sentence start on top of the other"), and an ad-lib that is NOT in the script he pasted
  (he cut "וואלה, תיזהר עכשיו עם הרכב... אם לא" - flag off-script lines, don't keep them silently).
- **HOW HE WANTS A ONE-CAMERA CUT - do exactly this, nothing more** (said three times on demokratovich-nechama,
  2026-10-29: "your cuts are really bad... each video stops when it stops, the next starts where he talks, a little
  room to hear the end and the start of the word - and that's it, don't cut more things"):
  `cut` = {silence: false, join: 0}; every take starts ~0.15 s before its first syllable and ends ~0.3 s after its last
  word (measure dB per 50 ms; `edges` / `sequence` from-to); no overlap, no fades eating words, no extra pieces. Only
  exceptions: a silent opening he acts in (`lead_in`), and a stumble he redid in the next take (cut the stumble).
  Someone heard off-screen (a question): the picture under it comes ONLY from the take where he listens; if it is too
  short, speed the sound up (`tempo`) - never borrow footage from other takes. Room echo on anyone: very, very gentle
  (`room` ~0.1, "light, pleasant to the ear"). A noise filter that colours his voice: back to the original.
- **Sound = a setup, by name** (his ask, 2026-11-03: "eventually the sessions do it; I only polish"). Every voice row
  (and a clip that needs something else) gets a setup: `node tools/setup_apply.mjs <project> <layer> [item] <setup>` -
  it sets the cleaning, the voice chain and the effects at once, and his panel shows "<setup> · set by a session".
  `--list` shows them all (his own saved ones too - prefer his). Which one: a monologue to camera / an anchor -> Podcast
  or News studio; the rabbi / a hall -> Synagogue hall; a keynote -> Stage / keynote; at a desk -> Office; a colleague
  across the room -> Someone in the background; a sung take -> Singer; the other side of a call -> Phone call; a
  loudspeaker -> Speakerphone / PA; a live / a video call -> Laptop speaker; a thought -> Inner thought; a dramatic beat
  -> Dark echo; through a wall -> Muffled; a big ending line -> Trailer voice. The clip wins over its row (layers.md),
  so one line in another place = a setup on that clip only. Tell him in the report which setup went where.
- **RNNoise (clean "nn") swallows the first word after a long silence** (demokratovich-nechama, 2026-10-29: "the
  first רבותיי sounds bad"): after his 10 s silent opening it cut that word by 25-45 dB (the rest of his speech ~10 dB).
  Measure the word raw vs the nn source (`work/public/layers/src/voice__t.<take>__nn.wav`); fix = split the voice item
  around the word and play the word from its own audio layer with the same voice props and `clean: off` (layer.add +
  item.update/item.add, 0.03 s fades) - his cleaning choice on the main layer stays.
- **A music bed shorter than the video**: it fades out and goes silent mid-video ("a break in the niggun at 1:02").
  Glue it: end the first music item before the track's fade-out (`fade_out` 1.0) and a second item of the same track,
  1 s earlier, back into its theme (`in` = a section start, `fade_in` 1.0). Check the bed's length against the video's
  when you set it.
- **Pauses inside a take stay; only the joins BETWEEN takes are tight** (his words, 2026-10-23: "don't cut spaces in
  the same video, only between videos"). One-camera projects with several short takes: `cut.silence: false`. At a
  join the previous take's sound runs on under the next one's start (`cut.join` 0.25 - "continue the sound of the
  previous and start the sound of the next"); each take starts on its first syllable (measure the onset, dB per 10 ms).
- **A cut that changes the length (`removes`, `keep_pauses`, merge) moves only the builder's items** - everything he
  placed or trimmed by hand after that point (his own sound layers, `user` items, a hand-trimmed last piece, a
  duplicate subtitle) stays at its old frame: a gap before the last piece, music past the end (haredit-1,
  2026-10-25: "something in the end is not right... fit everything again, make them stitch"). After such a cut,
  shift every hand item after it by the same frames, then check: no gap between Person pieces, nothing past
  `duration`.
- **A weak take is saved by the EDIT, not by sound effects** (adam-1, the robot CEO, 2026-11-08 - "the raw is not that
  good... do some magic"): servo whirrs on his gestures, computer blips, an awkward clap from the room = "terrible,
  remove them" ("any sound effect is terrible"); a "regenerate" restart of the speech at the end = "why you started
  again? I don't like it". What he wanted: speed (he asked 1.8x), the character in the VOICE (`Robot` setup - the
  monotone vocoder robot at 75%, he picked it from 7 samples: `robot` fx filter, ZcMono worklet in render/ui/soundfx.ts),
  music in the character's world (robotic electro / techno), and edit tricks made of his own footage: a syllable
  repeated 2-3x as a glitch (`sequence` entries repeating the same 0.2-0.3 s, e.g. "וו-וו-וואו") with a short `flicker`
  effect item on it, and hard punch-ins (item `zoom` 1.12 + `x` nudge) on alternating sentences. For a sound he must
  choose, render 4-7 short samples of HIS line and send them before building anything. What made the final cut
  (adam-1): 2.0x; close / far cuts (long shots split in two, alternating wide / `zoom` 1.2 with a `y` nudge so the head
  stays under the hook); a "Screen glitch" effect item (RGB split, torn bands, static) + a very soft glitch noise on
  EVERY jump cut - "scratches on the screen" meant THIS, not a cracked-glass overlay; skin = a light look (saturate
  0.85, warm -0.06, smooth 0.35 - he picked it from a sheet of 8 stills; strong looks were "too much"); a hard cut to
  the end card ON the last word with the music running through it (a music dip at the cut felt "like something is
  missing"); the hook held 20 s of the FINAL (sped) video, size 52, max 3 lines. Show looks as a labelled sheet of
  stills on Telegram before exporting.
- **SYNC CHECK AFTER EVERY EDIT ROUND** (naomi-1-tight 2026-11-24: he heard lips off after a "tighten" round - moving
  later clips shifted the picture but not the voice handle starting just before each cut, 0.1-0.36 s off). After any round
  that moves joins, check every linked pair (same `link`): `(voice.in - voice.from/fps) - (video.in - video.from/fps)` must
  be within -40..0 ms for ALL pairs; fix the voice's `in`, never ship a round without this check.
- **NO FADES ON VOICE CLIPS - ever** (his rule, naomi-1-tight 2026-11-24: "do you fade in / fade out at the end/start
  of a clip? If so, never do that in my life"). A voice join = a hard cut with the sound handles pulled out (the audio
  starts a little before the picture cut and runs a little after); `fade_in` / `fade_out` stay 0 on every voice item
  and `join: 0`. Fades only where a sound really begins or ends (the music's start / end). "A word isn't heard" /
  "a speech glitch" at a join = look for a fade first.
- **`cut.join` fades eat words** (adam-1, 2026-11-08 - "some of the cuts are too eager taking words out"): with
  `join` 0.3 every piece fades out over its last 0.3 s, on top of `pad_out` 0.1. For a fast cut use `join: 0`,
  `pad_in` 0.1, `pad_out` 0.2, `after_last_word` 0.3 - and get the pace from `speed`, not from shaving the words.
- **Silent acting is content** (his words, 2026-10-29: "at the start I rock, scratch my head, play with the glasses - I
  need that bit, you cut it because there's no talking"): before trimming a take to its first word, LOOK at the frames
  before it (a contact sheet every second). Business without words (fidgeting, a look, a prop) stays; only the hand on
  the phone at the very start goes. Then move hand-placed overlays by the same shift (word-tied ones follow by themselves).
- **A `sequence` `to` right after a word eats it**: the join fades the piece out over its last 0.27 s, so a cut 0.05 s
  after "סוקר" lost the word ("לא שומעים את הסוף", 2026-10-29). Leave >= 0.3 s after the last word; if the next word
  follows too closely, keep the sentence in one take and start the next take after its repeat.
- **Trim a take's start / end with `cut.edges` [[where the cut put it, where it goes]] - never `cut.removes`** for that.
  removes run AFTER his drags, so the editor's edge stopped moving and he dragged six times for nothing (2026-10-23).
  The natural edges come from `lesson.spans` with no edges / removes. removes = a piece cut out of the middle only.
- **Several takes of the same passage:** show them before choosing - one numbered comparison video (`TAKE 1..n`
  burnt in, outside the footage folder) + a table of what differs; he picks. Drop exact duplicates by hash (the Drop
  can bring `<name>-2.mp4` copies); pick the takes with a `takes` glob that matches exactly those files.
- **Every change shows at once.** He hates waiting and "Updating preview". Only real picture work rebuilds.
- **What he sees is what he exports, and exports fast.** Same cut, sounds, text, filters, speed in both.
- **Subtitles follow what he SAID**, not the script (his ad-libs stay - add them to the script line).
- **The hook text (the title on the video) - his social formats** (his words, 2026-11-24, naomi-1): his videos'
  hooks are usually one of these:
  1. **"אף אחד:" / "אף אחת:"** (the social "Nobody:" format) + a VERY specific description of something, e.g.
     "אף אחת: / מטפלות שהמציאו תחום טיפולי חדש / מתארחות בפודקאסט". The "אף אחד/ת:" line is part of the text.
     **The description ALSO ends with ":"** (his rule, naomi-emergency 2027-01-02): "אף אחת: / מטפלות ש... למצבי חירום:".
     **Dr. Naomi interviewed / a guest = the set, mic, name strip, white hook AND voice settings of `naomi-1-tight`**
     (`_assets/naomi/guest/low/low-A.jpg` + `mic4.png`), never her own podcast's "בפתיחה מלאה" (the midrag videos) and never a new set.
  2. **"פוב:"** (never "POV:") + you in a specific situation, e.g. "פוב: ההנהלה הביאה יועץ AI חיצוני".
  3. **Pointing at the person**: "הבחור הזה ש...", "האיש הזה ש...", "החבר המאוס הזה ש..." etc.
  Short, specific, something people instantly connect to; never an explanation of the joke. When he gives the words,
  use his exact words and his format (including the "אף אחת:" line). y ≥ ~250 (in a close-up, wherever no face is -
  naomi-1 sits it on the chest); max ~3 lines so it never covers a face (smaller `size` before more lines).
  **Hold it 20 s of the FINAL video** (his note on vova-hr-1, 2026-11-25: "פוב יותר ארוך ל-20 שניות"; adam-1 the same) -
  `dur` = 20 x project speed x 30 frames (1.28x -> 768), not the 5 s a builder gives it.
  **HOW A פוב IS WRITTEN AND PLACED - his rules, agreed on frankfurt-flight (2026-11-27), every video:**
  - **His words, letter for letter** (he wrote "האיש הזיה הזה" - I "fixed" it to "ההזוי" and he said "אל תשנה שום דבר
    בטקסט שלי"). "פוב" in Hebrew, never "POV". No line breaks added, no punctuation fixed.
  - **The look**: a text layer `hook` on top of everything, style `pov`, theme `dark` - white letters on a black box,
    `box_opacity` 0.7 (faded a little), font Assistant (`font.assistant`, asset `../../fonts/Assistant.ttf`), `size` 60
    (not small), `w` 940, centred (`x` 540, `anchor` "t"), at most ~3 lines.
  - **The place**: high, out of the socials' bars - he asked for "about two thirds up from the bottom"; in his close
    selfies two thirds covered his eyes, so the box sits at `y` 300 (above his head, under the apps' top bar). Never over
    a face: look at a still of the first seconds.
  - **20 s of the final video, whatever the speed** - after he changes the project speed (he does, 1.15 -> 1.17),
    re-set `dur` = 20 x speed x 30 before any export. (A "stay 20 s at any speed" flag on a text clip is tool work he
    asked for - not built yet.)
  - **How to write the caption: `publishing.md` -> "HOW TO BUILD THE CAPTION LINE"** (the method he called perfect).
  - **The caption is NEVER the פוב** (his rule, 2026-12-02: "I don't like it when the caption is the same as the פוב - it
    should be a general rule"): the caption's line is one more line of the sketch in the character's voice (vova-tokens:
    פוב "העובד הוותיק הזה שמבזבז יותר זמן..." / caption "הצעה לסדנה הבאה: איך לצאת מסדנאות."), then the hashtags (no
    "tag a friend" / extra call to action - he took one out); X text = that caption line (no hashtags); the YouTube
    title = the פוב, his exact words;
    on the Shlomiverse (the video's record) the פוב is the video's line too - check `content.mjs get video <id>` after
    the site job and that the verse shows his words, not a rewrite (words.md -> "פוב").
- **Finishing vova-hr-1 (2026-11-25) - what cost the rounds, so the next video doesn't:**
  1. **"The recording I made in the Drop" may not be on this computer**: the studio's pull missed an audio-only `.m4a`
     (Osnat's re-recorded line). `gcloud storage ls -l "gs://boostmind-drop/<folder>/"` and compare with
     `Downloads\drop\<folder>` before saying it isn't there. A phone voice memo is ~20 dB quieter than the takes and the
     clip slider stops at 2x: put in a level-raised copy (`ffmpeg -af volume=<dB>`, level only) and say so.
  2. **A white glow / "a shadow following him" ONLY in the export = check the take for VFR first**: `ffprobe` -
     `avg_frame_rate` != `r_frame_rate` (a phone that drops frames: 29.96 vs 30). The matte comes from a full decode at
     fps=30; an `-ss` seek of the raw file picks a frame 1-2 off after a drop, so the matte lags his moves and the wall
     behind shows as a ring that moves with him. Fixed in the exporter (68190b78: a steady 30 fps copy of a VFR take
     under a cut-out, `work/steady/`). Before that we lost three rounds on blur, edge colours and the matte. A test
     that compares frames by mean difference on small thumbnails does NOT catch a one-frame offset - score the edges.
  3. **A white mug on a white wall** (RVM drops its white body): `keep_objects` with a mark per side it shows (the
     handle side, the print side), each limited by `from` / `to`; check over green at the exact moments the export
     lost it (map export time -> take time through the project: `in + t*speed - from/30`).
  4. **A solid patch of wall the matte keeps** (between a cap brim, a glasses arm and the head on a head turn - 255 in
     the matte, so `matte_cut` can't touch it): episode.json `wall_cut: {"<take>": [{from, to}]}` on the analysis copy
     (solid wedges only). SAM "cut away" (`keep_objects` + `cut: true`) can't follow a 15 px patch - don't.
  5. **The analysis copy -> the project**: Analyze runs on the hidden `_<id>-takes`; then hard-link its new
     `work/matte/<take>.quality.prop<hash>.mkv` and `work/public/takes/<take>.webm` into the project (keep the old webm
     as `.before-<why>.webm`) and `asset.add` the take with the new `matte` path - the editor reloads it on F5.
  6. **Check `GET /api/jobs` busy right before EVERY build / export call** - not a minute earlier (I started an Analyze
     under another session's export and had to cancel it).
- **A still set has NO people in it** (rosenblum-1, 2026-11-10 - "it's a movie, so how can it be that people are
  still, don't move there? It doesn't make sense"): a crowd in a photo backdrop - even blurred, even "motion blur" -
  is frozen behind a moving person. Sets are empty places; the crowd lives in the SOUND (ambience beds, laughs,
  shouts). Also: an old-school CHARACTER does not mean an old place - "the teacher is old-fashioned, but the school
  shouldn't be"; a present-day Israeli public school (whiteboard, smart screen, AC), mid-range, not a 90s one.
- **One long TikTok-app take with a face filter (Rosenblum's lips / nose) - rosenblum-1, 2026-11-10, his notes on a
  "terrible first draft":** (1) the take is many recordings glued together: list the restarts (`ffmpeg -vf
  scdet=threshold=10`) and **never let a piece cross one** - after each restart the filter is OFF for ~0.3 s (his real
  face flashes) and before it he reaches for the phone; look at the frames around every restart and every piece edge
  (a contact sheet of first / middle / last frame of each piece) before he sees it. (2) **No RNNoise on a whispering
  character** - it removed Rosenblum's whispers ("the whispers are the main thing"): `clean: off`, a firm compressor,
  quiet pieces lifted by item gain. (3) Off-screen lines he recorded (Omer) go in his pauses over his OWN silent stares
  (cutaways from elsewhere in the take, never across a restart), each line levelled against his voice around it
  (0-2 dB under), and on **their own subtitles row** - another colour, font and place, with the name ("עומר:"). (4) A
  high-school class laughing = adult voices (the sfx model makes little kids from "class"; ask for 18-year-olds with
  deep voices, pick by measuring the pitch). **Round 2 (rosenblum-2, 2026-11-24):** "18-year-olds / deep voices" came out too OLD;
  of 6 he kept only `laugh-adult3` ("a crowd of adult university students in a lecture hall laughing out loud together,
  deep voices, big burst of laughter that dies down" - a bit too old) and `laugh-big` (desks slapped, one guy wheezing -
  "someone laughs funny, maybe not bad"); murmur / snicker / 'losing it' prompts were "terrible". **Every real laugh = 3-4 of his APPROVED laughs together** (his ask, 2026-11-26: "are you adding like 3-4 laughs
together from the laughs I approved"), 0 / 0.25 / 0.5 / 0.8 s apart, the lead ~-17..-18 LUFS, the others 3-6 dB under.
**A background bed he asks for ("one constant hum"): show OPTIONS as muted rows** ("show me many options, put them as
layers") - first the room noise of HIS OWN takes (the quiet frames of each take, looped - the most natural match for
cuts between two recordings), then our library (`library/index.json` - he asked "are you checking our assets?"), then a
few generated steady beds; all at one level (-44 dB), one row unmuted. ElevenLabs' free room-tone pages are 1-4 s clips -
too short to loop.
**A bigger laugh = stack
  the good ones** (his idea): 2-3 OK laughs offset 0.4-1.1 s, one a little higher - never a new 'huge' prompt. Real ones
  are worth trying too: Mixkit (free, no credit) "Laughing teenagers" `assets.mixkit.co/active_storage/sfx/429/429-preview.mp3`.
  His picks from round 2 go here. (5) Measure the balance from the layer stems (work/public/layers/stems, never an export - 2026-11-16) (music ~12-14 dB under the
  voice in the gaps), not by guessing gains. (6) **A hand change on a builder piece (zoom, box) makes it his** - the
  next rebuild keeps it AND adds the new one (doubles); deleting it puts it in `layer.removed` and it never comes back
  until that list is cleared (`layer.update set {removed: []}`). Do picture tweaks only after the last rebuild.
  (7) Out-of-order pieces (cutaways, a line moved) break the builder's subtitle placement - write the subtitles from
  the word times on your own row and hide the builder's row. The AI shot he couldn't film (a ball to the head):
  Seedance 2.0 **Fast** from a real frame composited on the set (it keeps his face; Mini drifts), cut in just before
  the action, our own impact sound on the hit frame, the music stops dead on the hit.
- **EVERY FRAME MUST MAKE SENSE - the set is shot from HIS camera's angle and distance** (rosenblum-1, 2026-11-10 -
  "something which always gets back to it... if we see him, we don't only see the background image and the back. You
  need to adjust the background so it will be really POV, otherwise it looks strange, doesn't make sense"). Before you
  make or pick a set, LOOK at his frames and read the camera: how high (a phone held low = looking UP: behind him there
  is upper wall and ceiling, lights, the top of the board - not desks and the floor), how far (a selfie at arm's length =
  his head fills a third of the frame, so the room behind him is big and close, never a doll's-house room behind a
  giant), tilt / lens. Prompt the set with exactly that ("steep low angle from a phone held at chest height 40 cm from a
  standing man, looking up: ceiling lights and the top of the walls fill most of the frame"), then place and zoom it so
  the horizon and the scale match his body. Check a still of EVERY set with him on it (big and phone-size) before
  handing over; a frame where he looks pasted on = not done.
- **Finishing rosenblum-1-v3 - a full day of notes (2026-11-10/11; "It's already full day I'm wasting on it").** What
  cost the rounds, so the next video doesn't:
  1. **Which project.** He had v3, a thriller copy and a drama copy open; "you are working on a copy of 3, not the final
     version". Work on the project he names; read the notes of EVERY project he mentions ("look at the note on the
     previous video"); a copy only when he asks for one.
  2. **"רק תענה" / "only answer" / "before you do" = answer in a line or two, change nothing.** "stop" = stop at once.
     Short answers when he asks short ("2/ simple?").
  3. **Change only what the note names.** A length change (a cut, a pace) re-stretched a `pin: "span"` corridor
     background over the shelter background - "why did you change the shelter background?". (Tool fixed 2026-11-11:
     a `span` clip follows the length only while it still reaches the end, and a clip in a group never keeps a pin -
     layers.md -> "pin".) Still: after any length change, a still at every set boundary.
  4. **Someone else's recordings (Omer's lines from his phone) - check the CHANNELS first** (`ffmpeg -af
     "astats=metadata=1"` per channel, or `channelsplit`): his were LEFT ONLY - half as loud and in one ear, which no
     gain fixed. **The studio detects it now (2026-11-11):** a recording with sound in one ear is played from that
     channel in both ears, at full level, in the editor and the export (`pipeline/layers_audio.py live_channel` - no
     `.both.wav` copies any more). The original stays in `Downloads\drop\<folder>` - tell him the folder when he asks
     where the files are. "Natural / as they came" =
     `voice: false, clean: "off", level: "off"`, no tempo, no filters - cut at the words, in the right places. **Never
     time-stretch another person's voice to the project's pace** (`own_pace` / move it) - it smeared Omer. **Equal to
     Rosenblum = per-clip loudness** (EBU R128 of the clip's span vs the main voice's clips around it -> item `gain`),
     never by ear. He then approved Omer at Rosenblum's level with Rosenblum's own voice chain: "do the same for all".
  5. **The ending he made with AI (the ball to the face)** = his file from Downloads, byte for byte: its picture and
     its OWN sound, untouched, on its own sound row so he slides it himself ("dont do anything to this video sound").
     No ball PNG over it, no generated cartoon hits (all rejected - "terrible"), no kids laughing over the end. The hit
     is heard ON the picture's hit (never before it), and the last frame = the ball full on his face. If a sound must be
     made: ElevenLabs (the studio key), several to pick from, and say which file you use before putting it in.
  6. **Another pace for a section** ("from 'שני טורים' to the end at 1.25"): a group's own speed (the panel's Speed -
     layers.md -> "Clips, layers, groups"): for a section, `node tools/pace.mjs <ep> --from <s> --to <s|end> --pace 1.25`
     (one change, `--undo`; `--dry` first), or on the panel "Same for every group after it". Never by hand (rates + the voice on its own row with `tempo`, as I
     did): it leaves no `pace`, so the editor shows no speed there and a later project speed doesn't keep it.
  7. **His approved version is the copy's starting point:** "duplicate as it is now - it's very good - and do the magic
     on the copy". There is no Duplicate in the studio yet (tool work - a copy needs its own cloud identity); until then copy
     project.json + episode.json and hard-link only `public/` and the takes' audio / mattes, as `tools/to_dialogue.py`
     does - never `work/layers`, `work/notes`, `work/history`, `out` (hard-linking thousands of layer PNGs hangs).
  8. **The "Netflix thriller" pass (he loved it and published it as rosenblum-1-v3-drama), all as layers he can
     change:** effect layers over the picture and under the texts - `grade` 0.6, `vignette` 0.4, `drift` 0.3; **no
     grain, no blur** ("dont do blur or dots"); close / wide alternating on the cuts (close = `zoom` 1.2, `y` 0.1 - top
     anchored, his head stays in); **the background goes close with him** - in the dialogue format each clip has its
     own background clip (same `link`): scale that clip 1.2 about the same point (top centre) and a little softer (a
     close-up's shallow focus), so the angle changes with the shot ("when you change between close and far, also change
     the background") - one control does both: the panel's **Shot: Wide / Close** (sessions: `group.ts shotOps`; Wide
     puts back what was there). Never pieces cut out of one long background (v3 wasn't in that format, so I cut 35 by
     hand). Backgrounds that move faster
     ("תזזיתי") = their `anim`.
- **The set must be where the camera really is** (adam-1, 2026-11-08 - "it's not realistic, he is sitting in front of
  the table so you can't see the table behind him... it happens a lot"): a person sitting at a desk / meeting table is
  filmed from ACROSS the table, so behind him there is only what is behind his seat - a wall, a window, his chair's
  back - never the table running away behind him. Before picking a background, look at his frame: seated at a table
  -> a "behind the seat, no table" set (library: `seat-yotam`, `seat-hani`, `seat-itay`, `seat2-a/b`); standing ->
  a set shot from standing height. A "head of the table" photo (the table in the front of the frame) fits only a
  person standing BEHIND that table's far end. Check the first still before handing over.
- **Cinematic, not overdone:** a real-looking scene first, effects as layers on top at moderate strength. He rejected
  shake, flashes, zoom kicks, heavy grades ("like Saw").
- **Sound is measured, not guessed** (dB per window, spectrum, ring-out after words). Phone / filter-app voices: find
  the actual problem first (muffled? ringing? codec "watery" top?) and fix that; one fixed loudness gain for the whole
  video (no level riding); never let processing eat a word (RNNoise ate an "אה" and a last word) - transcribe before /
  after.
- **Ops gotchas (feiglin-agent-1, 2026-12-08):** (1) an end card with `pin: "end"` added in the same ops batch BEFORE a `project.duration` change was squeezed to 1 frame at the new end (black end card) - set the duration first, or re-set the card's `from` / `dur` after; check its item in `GET /api/p/<id>`. (2) Hebrew through Python on Windows: never `print()` JSON into a file with a shell redirect (cp1255 -> '�' in the project / script); write files with `encoding="utf-8"` and send bodies as UTF-8 bytes.
- **The ending:** end on the last word. A character / company site goes on a **full-screen poster on black** right on
  that word (logo, the hook - e.g. "מחפשים עובדים!" - the site, the URL big and clear), held ~4 s. No Zoom tail.
- **Story posters - ONLY when he asks** (2026-10-23 he wanted them with every video; 2026-11-24 he took that back: no
  marketing by default - the VRM / Marketing makes them). When asked: the END CARD inside the video (above) and a **STORY POSTER** he posts the same day -
  1080x1920 JPG in the footage's Downloads folder, two versions: `<name>-story-instagram.jpg` with a dashed box BELOW
  ("👇 לקביעת טיפול 👇" / "👇 הקישור כאן 👇") where he drops Instagram's link sticker with the site URL, and
  `<name>-story-tiktok.jpg` with "🔗 הלינק בביו ⬆️" in that box (TikTok stories carry no link). Same art as the end
  card - a Leonardo portrait from his frame, the character's logo, the site's CTA in the character's voice, a line
  tied to the video's punchline. Nothing important in the top 240 px or the bottom 300 px (the apps' bars). Made as
  HTML + headless Chrome at 1080x1920, ONE render per call (parallel renders sharing a profile fail silently).
  Layouts to copy: `recipes/monologue.md` → tadar. Only on his ask.
- **Story clips from story posters** (haredit-2 ads, 2026-10-28: "send me both stories as short movies of 10 seconds
  with the music of the Chani movies on 1.2 and add a poster at the end"): 1080x1920, 10 s - the poster with a slow
  push-in (zoom 1.00 -> 1.06) for ~7 s, a 0.25 s slide to an END CARD in the same look (the shop / site / CTA in his
  words) for ~3 s with a slight zoom-out; the series' music (`episodes/<series>/media`) through `atempo` at the speed he
  names, fade in 0.15 / out 0.8, `loudnorm` -14 LUFS; a different part of the track for each clip. ffmpeg trap: a
  looped still is 25 fps unless `-loop 1 -framerate 30` - the first try came out 6 s with no end card; count the frames
  (300) and look at a still from the end card before sending. End card = HTML + `_assets/dorit/tarot/shoot.mjs`, like
  the posters (`_assets/haredit/ads/booklet.html`). Telegram: an English caption (a Hebrew one in curl -F failed, 400).
- **A shop / brand from a video gets a site** when he asks (שפע עד, `public/shefa-ad/`): the same look as its ads,
  בס״ד at the top (a Haredi brand - his note), a photo for EVERY product (GPT Image packshots on white, LOW unless shown big, one
  per call - never text-only cards), jokes from the video's world in the copy, phone-width check. Then every list
  (wiki.md -> "A NEW site") and a deploy only after checking nothing else unfinished rides along (compare each
  changed page under public/ with the live one).
- **A script before the footage = prepare EVERYTHING FOR THE EDITOR (not marketing)** (his words, rosenblum-2,
  2026-11-24: "if I give a script before I'm shooting anything, what we need to prepare is everything for the editor"
  / "prepare the background images and the sounds relevant and the music background if I'm saying"). On the timeline,
  over a rough length from the script, so he sees it in the editor:
  1. the Reader script + the project + Drop folder (`/api/new-from-script`);
  2. **the set** - the character's studio from the library first; a new place = GPT Image (cents). ALWAYS empty of
     people (people frozen in a still look wrong behind a moving person), from HIS camera: he films close, a phone held
     low - see "EVERY FRAME MUST MAKE SENSE";
  3. **the sound effects** the script calls for (ElevenLabs sfx, cents) - ONLY what happens OFF his shot (the class
     laughing, a murmur, a phone ringing in another room) - each its own clip at its rough moment, levelled by LUFS.
     **Never a sound of something HE does on camera** (he puts a book down = it is in his take; 2026-11-24: "again you
     added something which will be in my shot - you spent money for no reason"). **NEVER an ambience / room tone / background bed unless he asks** (his words,
     2026-11-24, on a generated quiet-classroom loop: "never generate ambience sounds unless asked for, the sound is
     stupid and no need") - this overrides "sound is never naked" below;
  4. **music** - only when he asks for it: library first (a bed no other character uses), sent to him as files to pick.
     Nothing fits = ASK before generating - music is the only thing here that costs dollars.
  How, and what each costs: the section "SETS, SOUND EFFECTS, MUSIC" above.
  NOT before the takes: any generated SPEECH (no TTS, no stand-in voices - only on his ask), subtitles / voice groups
  (made from his takes), inserts or graphics he didn't ask for, and no marketing (stories, posters, sites).
  (Earlier the same day I over-did it with book-page inserts + poster art - "no need to prepare placeholder".)
- *(older, replaced above)* **A script before the footage = a ready project before the footage** (2026-10-23: "prepare first the project
  reader then the rest, I'm filming" / "fill it while I'm filming"). He films with the Reader, and **the Reader lists
  PROJECTS, not scripts** - a script with no project never shows ("I don't see it here").
  **"Ready" means he opens the editor and sees every layer on the timeline** - set, wall pictures, stickers, texts,
  subtitles, music, end card - NOT a plan in episode.json that only Analyze turns into layers (2026-10-25, dorit-1:
  "why I can't see the Dorit project on the layers... I want you to create it already"). Never hand over a
  before-footage project with an empty timeline - but never with a computer voice either (step 3b). So, in this order:
  1. **Script** - `POST /api/scripts {name: "<id>"}` then `PUT /api/scripts/<id> {text}` (first line `# <title>`, a
     `# על המסך – ...` note above each line that gets a sticker / card). **The Reader text = only what the character
     SAYS** (2026-10-25, haredit-1: he had me strip the `**(stage directions)**` and the `**` marks - "רק את הטקסט
     שהיא אומרת"). **Directions (הוראות בימוי) ARE wanted (2026-10-28) - on their own row in parentheses**, e.g.
     `(נכנסת לחדר, מחזיקה טלפון)`: the Reader shows them as a dashed "הוראת בימוי" note that Play never stops on,
     and the pipeline shows them nowhere. Never inside a spoken line, never with `**`; the line stays only what's said
     (`editor.md` → "Directions"). A pasted script = a NEW script id - never paste it over a project's script in the Reader (that
     overwrote dorit-1's astrology script; restored from `scripts/<id>.txt.bak`).
  2. **Project, at once** - make the footage folder (`Downloads\<series>\<n>`, empty is fine), then
     `POST /api/new {name: "<series>-<n>", folder, from: "<last project of the series>"}`; set its `script` to the id
     and its Hebrew `title` (the copy still points at the old script). Tell him: "refresh the Reader, pick <id>".
  3. **Fill it while he films** - the pictures (stickers via Leonardo, cut out; the end card; the story posters) AND
     the project's layers in episode.json `overlays`, each tied to her words (`from_words` / `to_words`, a list of
     alternatives each) so the analysis places them where she says it: hook (draft), ticker, every sticker, the verse
     card, the mid-video polaroid, the blinking CTA, the end card (`poster`, `fade_in` 1.5, from her last line, no
     `to_words` = to the end), `music.lift`; the files in `media/` + episode.json `media`. What needs the takes
     (re-take overlaps, the end-card hold, the fade to black) goes in `_todo` for right after Analyze.
  3b. **Then put what you made on the timeline, so he SEES it in the editor before he films** (his words, 2026-10-25:
     "when I say to create everything before the actual video, I want you to create it already. So why it's not
     there?" - dorit-1 had 32 overlays in episode.json and an EMPTY timeline): the sets, the opening shot, the
     music / TV loops, the hook, the end card, each as a layer by ops, over a rough length from the script.
     **No text-to-speech stand-in - no edge-tts voice, no stand-in portrait, no voice / subtitle groups before his
     takes** (his words, 2026-11-11: "every editor session starts with it ... I don't need it ... if it's wasting time,
     I don't want it"). The groups (video + background + voice + subtitles per line) are made from his real takes.
  4. Footage arrives -> `input_dir` to his folder, eye contact on -> Analyze (for the mattes / transcripts) -> the
     grouped clips -> redo the take-bound `_todo` (end-card hold, fade) -> review -> hand over.
     **Trap (dorit-1, 2026-10-25, from the old stand-in builds - "you didn't run the fix eyes to look to the camera"):** a build saved the
     Person layer's `eyes: false`, and layer props are never overwritten by a rebuild - the NVIDIA copies were made but
     the editor kept showing the original eyes. After the real Analyze: `layer.update person props {eyes: true}` by op,
     and check `GET /api/p/<id>` → the takes' `eyes_engine` is set AND the Person layer's `eyes` is true.
     **Also:** the Reader edits whichever script is selected - if he pastes a new script over this project's, the
     analysis subtitles the wrong text (dorit-1 got another video's lines). Before Analyze, read the script's first
     line; `scripts/<id>.txt.bak` holds the version before the last project-script edit.
  Example: tadar-6 (spiritual-4, elections).
- **Mirror** a take when he holds up a book / sign and the letters read backwards (front camera): the Person layer's
  Inspector → "Mirror (flip left ↔ right)" (`props.mirror`, layers.md) - his picture flips, the set and texts don't.
- **As few layers as possible** (asked 2026-10-23 and again 2026-10-25): stickers / texts that are not on screen
  together share one layer - time them so they don't overlap; a second layer only for things meant to be seen together.
  Report "N items on M layers" (reference.md → "Few lanes").
- **A new character = a new idea** (2026-10-25: "don't copy. We need to come with our own idea for this project"):
  look at earlier projects for the mechanics, never reuse another character's look (stickers, set, music, posters).
  **Each character has ONE studio** used by all their videos, and the video's own pictures (a chart on her wall, a
  map) are separate layers on it (`behind: true` overlays) - never baked into the studio photo.
- **Real people:** no realistic images of real politicians at invented events; "תמונת AI" tag on realistic AI people.
  His own images / recordings stay out of the public git repo.
- **Every character is a real person** (2026-10-21): each recurring character gets their own web presence built the
  way THEY would build it - Ayelet's 2009 healer site (/ayelet/), Yuval's publisher page (/homo-useless/), Yotam's shop
  (/yotamverse/), Techy-Tech's corporate site (techytech.web.app - a serious company site, no jokes on it). Never
  "parody", never Shlomi's name on it. Every such site gets a button on his links page (public/links/), and the video
  shows it (an end poster, or a short ticker / blinking box that says "הלינק בביו" - never the boostmind URL).
- **Every video can have its character's site, and every site has a CTA that reaches his email** (his ask, 2026-10-23:
  "there should be a cta on the website, a call to do something... going to my email"). If a character has no site
  yet, that is the VRM's call (not offered by default from an edit, 2026-11-24). Live now: /ayelet/ (book a treatment), /hindsight/ (join a plan), /demokratovich/ (ask the rabbi /
  pledge a donation), Techy-Tech (send a CV). How to make one:
  - **Look like the character would build it**, as lame or as slick as the real thing (a community-shul site: בס״ד,
    navy + gold, marquee, red "תרמו עכשיו" everywhere, a donation pop-up). The jokes are in the character's voice and
    from his scripts; the site plays it straight.
  - **Pictures with Leonardo** (below): his portrait from a frame of his footage, the logo, a product, an event photo.
    `public/<site>/img/` + `v/` for his video (a 540p copy) - all in git, his face included (his rule 2026-11-22: any computer
    deploys, nothing is only local). A realistic AI crowd gets a small "תמונת AI" tag.
  - **The CTA = a form posted to `siteLead`** (`techietech-api/index.js`, emailed to shlomi@boostart.io; name + phone or
    email, a `choice` line and a message; nothing charged, nothing stored, a hidden `website` field for bots). A new
    site = one entry in `SITES` there, then `cd techietech-api && firebase deploy --only functions:siteLead --project
    boostmind-b052c`, then one test POST with curl (a "בדיקה" name) before he relies on it. Money is only ever a pledge
    ("we'll call you back") - never a payment.
  - **A good link preview** (WhatsApp / social - he asked, 2026-10-23): `img/og.jpg` 1200x630, under 300 KB, made as
    HTML and shot with headless Chrome (his portrait, the logo, the name, one line in the character's voice, the CTA);
    og:title / description / url / image (ABSOLUTE https URL - WhatsApp ignores a relative one) + og:image:width /
    height + `twitter:card` summary_large_image. Check with `curl -A "WhatsApp/2.23" <url>`.
  - Deploy the site (`bash scripts/deploy.sh` from BoostMind - never a bare `firebase deploy`), check the URLs 200,
    add the links-page button, and give the video a poster / CTA that sends them to the bio.

## ElevenLabs - more people from his own voice (his call, 2026-10-23: "it might be a game changer")
`node zoomcut/tools/elevenlabs.mjs choir <his take.mp4> <out.wav>` = a crowd singing / saying it WITH him: the voice
changer (`eleven_multilingual_sts_v2`) turns his take into 4 other men (Brian, Bill, Callum, Roger), each lined up
to his take by its loudness envelope (they come back within +-20 ms), 0/15/30/45 ms apart, one hall; mix it UNDER him
(a sound tied to the take: `at` = `from` = the take second, gain ~0.45). Also `sts <in> <voice> <out>` (his line in
one other voice), `voices`, `balance`. Key: `ELEVENLABS_API_KEY` in `zoomcut/.env` (git-ignored, never printed).
- **Cost** (always tell him): ~1000 credits per minute of audio per voice; Creator plan = 300k credits a month,
  ~$0.07 per 1000. The medley (8 songs x 4 voices, made twice) used 12,195 credits (~4%, ~$0.90).
- The plan allows 5 requests at once - the tool retries; run takes one after another. The voices are kept in
  `<out>.voices/` - a new mix never pays twice.
- **Never re-time a voice** (an asetrate detune drifted 0.2 s over a song - "the singers are not synced").
- **Each singer its own layer, never one mixed choir** (his words: "put all the singers as layers. Don't merge
  them"): one `sounds` entry per take per singer with `lane` 0-3 (= Sounds 1-4, renamed "קהל – <name>" by op), the
  file = the voice kept in `<choir>.voices/<voice id>.mp3`, gain ~0.36, `room` 0.4.
- **Tie a take's sound to where HIS voice starts in it** (`from` = `at` = the piece's `in`, e.g. 1.13): `at` 0 put
  every choir 0.7-1.4 s late - the cut starts the sound at the clip, not before it.
- **Nobody sings on the dot** (his words): Brian 14-22 ms early, Roger 4-12 early, Bill 18-26 late, Callum 36-44
  late, a few ms different every song. Late = `at` later than `from`; early = `from` later than `at` (start further
  into the singer's own recording) - an `at` before the clip start is clamped to 0.
- Clear the project's `work/layers/sounds/` after replacing a sound file under the same name (cached copies).
- Free alternative to compare: his own voice through `rubberband=pitch=..:formant=preserved` x4 (0.84 / 0.92 /
  1.06 / 0.5), same delays and hall. Send him both (A / B) the first time a video needs a crowd.
- **Hebrew voices, picked per song** (2026-10-23, "some came out good and some terrible"): the 8 Israeli men in the
  account ("HE Nimrod / Itamar / Viktor / Dorian / Itai / Omer / Tomer / Amit" - the tool's default 4 are Hebrew now).
  Convert every song with every voice, then SCORE each pair: the recogniser on the voice vs his own take's words
  (clarity) + the loudness-curve correlation with his take (timing, and its lag). Keep per song only timing >= 0.75
  (0.85 on a wordless niggun - no voice says "רק") and clarity within 0.25 of that song's best; e.g. "אנא עבדא" kept 4,
  "גוש השינוי חי" all 8. Depth baked into each kept file (close dry / mid darker + short room / far darker + more
  room, gains 0.26 / 0.24 / 0.20). 8 songs x 8 voices = ~5k credits.
- He is happy to spend the credits ("you can even use them all") - quality over saving; still say what it cost.
- Try a big change to his video on a COPY (`<id>-he`: copy episode.json, captions.txt, project.json, media/, work/)
  while he is still checking the original (his ask).
- **Quirky / awkward comedy music = the LIBRARY first** (tzvika-1, 2026-11-02): five rounds of ElevenLabs Music (28
  tracks, ~45k credits - cartoon instruments, genre beats, a Terra-written brief, variations) were all "terrible"; the
  real TikTok comedy beds he knows were approved at once: `_assets/music/library/` (Kevin MacLeod, CC BY 4.0 -
  credit line in the caption, see LICENSE.md there; Sneaky Snitch, Fluffing a Duck, Monkeys Spinning Monkeys
  approved). Offer those (in Media, on a pick page) before generating anything; generate only for a character-specific
  bed (a niggun, a song). Of the generated ones only `_assets/music/quirky/awk-boombap.mp3` was "not that bad".
- **A bed = a loop of 40 s at most, no silence at the joins** (his words, savta-1, 2026-11-11: "don't create more than
  40 sec then loop it, make sure no silence between connections"): `tools/music_loop.py <track> <out.wav>` finds the
  stretch whose end sounds like its start (match 0.8 = clean; Sneaky Snitch 33.1 s), WAV not mp3 (an mp3 starts with
  silence); its clips back to back on the music row, `fade_in` / `fade_out` 0. A background bed you mix yourself (a TV)
  the same: trim its tail silence before looping.
- **A TV on in the room** (savta-1): Hebrew lines on Leonardo `dialogue-v3` (a news anchor, a field report, an expert,
  an ad over a jingle - content tied to the sketch), a news sting + ad jingle from `sfx --leonardo`, mixed into one bed,
  played on its own row with `fx {filter: muffled, room 0.35}` at volume ~0.2 - heard, not understood. Leonardo's
  moderation refused an ad line saying "בלי איראנים" - reword, don't retry.
- **A character's OWN bed = Leonardo Music v1, 1 minute, looped** (asaf-1, 2026-11-03: ElevenLabs at 80% of the
  month, "use the Leonardo budget - the last time"): `node tools/leonardo.mjs music <prompt.txt> <out.mp3> 1 --about ...
  --tags ...` (Eleven Music resold, whole minutes, instrumental; ~$1.05 a minute, ~700 of the Leonardo tokens; 22k left
  on 2026-11-03). **Make 1-minute tracks and loop them in the editor** (his words: "create usually a 1 min track which you
  can then stick in a loop") - never 2 min. Each character gets its own bed; brief the CHARACTER, not the scene (Asaf =
  "the annoying friend everyone is fed up with - נמאס על כולם"; he picked the sneaky pizzicato + nagging bassoon caper).
  Send the options to Telegram as audio AND on a page he can open from his phone (he is often away from the PC).
- **Music beds** (2026-10-25, "find the background music suitable... create it with 11 labs or Leonardo"):
  `node zoomcut/tools/elevenlabs_music.mjs <out.mp3> 80 "<prompt>"` (Eleven Music, instrumental). Only 2 requests at
  once on this plan (a third gets 429). Make 3 options in the character's world, put all three in the project's
  `media`, pick one for `music.sound`; **never ask the prompt to be "quiet / sparse / gentle so speech sits on top"** -
  that made three slow, empty tracks he called awful (2026-10-25); the level is the mix's job. A bed with a
  character = a composition plan (`node zoomcut/tools/elevenlabs_music.mjs <out.mp3> - <plan.json>`: global styles
  with the BPM + instruments, negative styles slow / ambient / sparse / vocals, 4 sections). Measure every option's
  tempo and onsets per second before offering it (he can't be the first to hear a slow one). ~1,200 credits per
  90 s track; measure its LUFS and set `gain` against a known bed (tadar harp: -17.2 LUFS at
  0.08 → a -9.5 LUFS track ≈ 0.04).
  **A sad Hasidic niggun** (demokratovich-nechama, 2026-10-29): a crying clarinet in freygish = "a holocaust song"; a
  wordless solo + choir plan = "too empty"; what he loved ("מודז'יץ זה ענק!!!") = a composition plan, Modzitz-style
  men's choir in rich harmony, charming tenor/baritone, solemn and noble with a hopeful lift, strings + clarinet + piano
  + bass, 72 BPM, negative styles tragic / crying / funeral / sparse / empty; wordless lines ("Ai dai dai...") give the
  men's voices. File: `_assets/demokratovich/nechama/niggun-E-modzitz.mp3` + `niggun-E-plan.json`. A plan with
  vocals costs ~3,400 credits per 90 s (~₪0.25). Send options to his Telegram as audio (sendAudio, a title each).

## Keys - where each one lives (read before saying "I have no key")
Never print a key, never write one into a file in the repo, never ask him for one that is listed here.
- **OpenAI (GPT: Terra - always, never SOL, his rule 2026-11-14; image models through OpenAI)** - two working keys:
  - **Local scripts / sessions:** `OPENAI_API_KEY` in `scripts/design.env` (the Shlomiverse design key - Backstage →
    הוצאות counts it; missing → `node scripts/design-env.mjs`). Never the Aspect or Plaxzy key (their spend doesn't
    show as the verse's), never `BoostMind/.env` (revoked). `openai.js` run inside `c:/workspace/BoostMind` takes the
    design key by itself - no `--env`. A script you write reads `scripts/design.env` (CLAUDE.md → AI keys).
  - **His own key** (he gave it 2026-10-24, "use it"): Google Secret Manager on boostmind-b052c as **`WIKI_OPENAI_KEY`** -
    it runs the live wiki chat (`techietech-api/wiki.js`, `defineSecret('WIKI_OPENAI_KEY')`). In a local script:
    `KEY=$(gcloud secrets versions access latest --secret=WIKI_OPENAI_KEY --project=boostmind-b052c)` into a variable,
    never echoed. The project's `OPENAI_API_KEY` secret belongs to something else - never overwrite it.
  - Models: `gpt-6.1-terra` - for everything (never `gpt-5.6-sol`: "too expensive and sometimes overcomplicates"); `node ~/.claude/skills/openai-leonardo/scripts/openai.js --models` (from the repo) lists them.
- **Pictures and sound effects** (`tools/leonardo.mjs`): `OPENAI_API_KEY` (pictures, direct), `ELEVENLABS_API_KEY`
  (sounds, direct) and `LEONARDO_API_KEY` (the fallback + video) - all in `zoomcut/.env`, the editor's own keys; the
  tool reads only that file. A missing OpenAI key = it says so and goes to Leonardo - never borrow another project's.
- **ElevenLabs, NVIDIA (eye contact), the Drop, Instagram / Facebook / TikTok / YouTube / X:** `zoomcut/.env`.
- **Gmail** (sending): aspect-agent-server/.env; **Telegram:** xplace-auto-bidder/.env.
- **Secrets the deployed functions use** (`gcloud secrets list --project boostmind-b052c`): GMAIL_USER, GMAIL_APP_PASSWORD,
  WIKI_OPENAI_KEY, LEONARDO_API_KEY, MAPS_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY (not ours to touch).

### EVERY GENERATED VOICE IS ACTED - never flat TTS (his rule, 2026-11-22, via Naomi's game)
"The voice is terrible. It sounds robotic. It should be empathic ... Read the 11 Labs annotation ... do it with emotional
stuff ... our editor role also knows to use 11 Labs with annotation." Any voice we make for a video (a host, a caller, a
narrator, an off-screen line, a voice-over) is performed like an actor's take:
- **`eleven_v4`** (Hebrew; v3 also takes tags), `language_code: "he"`, a voice trained in Hebrew - "Danit - Natural Israeli
  Hebrew" `s0T0DT6EAPeX57MQpn3I` (female), Zina `Tbj9UQjXon5RB9MPEyc2` (young female), the "HE" men on the account (`elevenlabs.mjs voices`).
- **A director's note before the words**, in English, in brackets: the emotion + the situation (`[warm, gentle, soothing]`,
  `[deeply moved, emotional]`, `[gently concerned, compassionate]`, `[curious podcast host, leaning in]`,
  `[urgent but gentle whisper]`) + gestures where a person would make them (`[sighs]`, `[exhales]`, `[softly]`, `[pause]`,
  `[laughs]`). One bracket can combine notes; the emotion holds until the next tag. Dashes = pauses, `...` = hesitation,
  CAPS = stress.
- **`voice_settings {stability ~0.35, similarity_boost 0.75}`** - lower stability = more emotional range (0.85 was the
  robotic one); leave style at 0; don't trust speed on v3/v4 - fix the pace in the editor.
- **EVERY AI RECORDING IS SPED UP - on top of the video's own speed-up** (his general rule, longevity-1 2026-12-08: "so it
  sounds more human, speed up their rhythm, regardless of me always speeding up the video itself - a general instruction
  for working with AI recordings"). Generated voices come out slow; at the project's 1.2x they still drag. The voice's row
  gets `tempo` ~1.3 (pitch kept, live - "Extra speed" in the Row window; Naomi's host was 1.35, Noya's ~1.85), and each
  clip trimmed to its speech (in = first sound - 0.05 s, end = last + 0.12 s). Clip length on the timeline = source
  seconds x 30 / tempo (an audio clip plays at the project speed like everything - never x the project speed).
  His male interviewer voices: HE Nimrod / HE Itamar (longevity-1).
- **Check every clip by ear and with speech-to-text** (`zoomcut/models/he-turbo`): every word right, no tag read aloud (a
  tag spoken = that voice can't do that delivery - pick another voice). Re-take what stumbles: vowel marks on a misread
  word, or reword. Make 2-3 takes and pick the most human one.
- **The full guide: `zoomcut/skill/make-verse-game/elevenlabs.md`** (shared with the games) - read it before making any voice.
  Only v4 / v3 speak Hebrew (Multilingual v2 and Flash do NOT). ElevenLabs' default voices expire on 31 Dec 2026 - build on
  the account's own / library voices, never a default one.
- Worked example (tags per moment + spoken text + the STT check): `scripts/naomi-games/pause/tools/voice.mjs` and
  `stt-check.py`. The toolbox below has the rest (dialogue, effects, chipmunk callers).

### A woman he plays, in a woman's voice = ElevenLabs Voice Changer on HIS take (ashley-1, 2026-12-02)
He asked for "my pitch, a bit more girly". Pitch shifting (+1..+4 semitones, rubberband or the editor's `fx.pitch`) was
"terrible - mechanic". What he picked: `node tools/elevenlabs.mjs sts <the take's audio.wav> <voice> <out.mp3>` on the WHOLE
take (his timing, intonation, accent and every word kept; measured 0 ms off his lips) -> uploaded to Media, the voice rows'
items pointed at it (same `in`), his own voice kept on muted rows "הקול שלך (המקורי)". **But watching the whole video he
said "it's not good with the AI voice"** - the samples sounded fine, the full video did not; he asked for two exports (his
own voice / Penelope) to decide. So: offer it, but always send his own-voice version next to it. Voices tried for Ashley
Weiss: Danit `s0T0DT6EAPeX57MQpn3I`, Penelope (American teen) `tJx7PsKA0xKckfV0qHhK`. Cost ~1,000 credits a minute
(~$0.11 for 55 s). Show him 12 s samples of 4 voices first (~3 cents each; the library has teen / Gen Z English voices:
`/v1/shared-voices?gender=female&age=young&language=en&search=teen` - STS takes a library voice id directly).

### ElevenLabs - the whole toolbox (learned 2026-10-27, haredit-2; docs + github.com/elevenlabs/skills)
**ElevenLabs has overage billing + auto-recharge** (his words, 2026-11-14: "we have the overage billing, we can use it ... we can use more"): `elevenlabs.mjs balance` showing more used than the plan (e.g. 301k of 266k) is NOT out of credits - keep using ElevenLabs (voices, music, sfx); say what it cost. Leonardo had 0 tokens that day.
**ElevenLabs really refusing? Leonardo resells it** (his tip, 2026-11-09 - "I'm almost certain you can create in
Leonardo"): `POST https://cloud.leonardo.ai/api/rest/v2/generations {model: "dialogue-v3", public: false, parameters:
{prompt, voice_id, language_code: "he", prompt_influence: 0.5, quantity: 1}}` = ElevenLabs v3 speech on the Leonardo
tokens (~$0.13 a short line; voice ids = ElevenLabs' presets - George JBFqnCBsd6RMkjVDRZzb, Brian nPczCjzI2devNBz1zQrb,
Adam, Daniel...; no Israeli library voices). Hebrew came out exact, audio tags honoured and not read (haredit-5 sponsor
VO). Poll v1/generations/<id> until COMPLETE; the file URL has the Hebrew words in it - take it from the parsed JSON,
URL-quote it. **Ambiguous Hebrew words: write the vowel marks** - plain "פרווה" was read as fur (parva); "פַּרְוֶה" came out
parve (check a word's sound: transcribe just that word with language 'en'). (`seed-audio-1.0` = Chinese / English voices only, `music-v1` / `sound-effects-v2` in tools/leonardo.mjs.)
He said "I don't think you are utilizing all of its power with annotation". What it can do, measured:
- **Speech: `eleven_v4`** (`POST /v1/text-to-speech/<voice>`, `language_code: "he"`, `voice_settings {stability 0.3,
  similarity_boost 0.75}` - v4 takes only those two; lower stability = more emotion). In Hebrew v4 beat v3: "מלכי
  עלתה על השיש" came out exact on v4, "מרקי ... לשייש" on v3. Always transcribe a generated line before using it.
- **Audio tags = the annotation**: inline, in brackets, where the delivery changes - `[panicked, out of breath]`,
  `[whining]`, `[straining, frustrated]`, `[flat, matter-of-fact]`, `[shouting away from the phone]`, `[sighs]`,
  `[crying]`, `[whispers]`, `[laughs]`, `[sarcastic]`, `[excited]`; combine them (`[calm again, into the phone]`).
  Punctuation directs too: `...` = a pause, CAPITALS = stress, `—`/`-` = cut off. Tags are NOT read aloud (checked).
- **Text to Dialogue** (`POST /v1/text-to-dialogue`, `inputs: [{text, voice_id}]`, `model_id eleven_v4|eleven_v3`,
  `language_code`, `settings {stability}`, `seed`): a whole multi-voice scene in one file, up to 10 voices / 2,000
  chars; interruptions = a dash at the cut + `[jumping in]` on the next turn. Use it when the lines overlap each other;
  separate lines when he needs to move each one (usually - every sound its own item).
- **`audio_effects`** on TTS and dialogue: `filter_preset_id` (Phone, Low Quality Phone, Bright Phone, Old Radio,
  Cheap Microphone, Robot), `environment_id` (Small Room, Big Room, Hall, Tunnel, Street, Valley, Forest),
  `background_noise_id` (Call center, Café, City, Keyboard), `distance`, `pan` (`GET /v1/audio-effects/catalog`).
  We generate CLEAN and put the phone on in the editor (`filter: phone`, live, adjustable) - bake it only if he asks.
- **Sound effects** (`POST /v1/sound-generation`, `model_id eleven_text_to_sound_v2`, `duration_seconds` 0.5-30,
  `prompt_influence` 0.5, `loop: true` for a bed): specific prompts that combine elements and context ("a boy with a
  plaster leg cast clumsily climbing a wooden kitchen cabinet: wood creaking, doors banging, a heavy thud"). One file
  per event (each its own item he can move), plus one looping bed under the whole scene.
- **Voice Design refuses children** (`/v1/text-to-voice/design` -> 403 "safety guidelines" for "a 12-year-old girl") -
  never rephrase around it. A young character = a young ADULT library voice + `pitch` 1.1 on the item (live): Hebrew
  library voices `GET /v1/shared-voices?language=he&age=young` - Zina (female, `Tbj9UQjXon5RB9MPEyc2`), Dorian (male).
  Crying / screaming kids come from sound effects (generic vocalisations), never a designed child voice.
- **The other side of a chaotic call** (haredit-2, his favourite thing in it - "super funny, though nonchalant"):
  **a little kid on the line = CHIPMUNK**: her real lines (v4) at item `pitch` 1.7 (the rate goes up with it - 4.8 s
  -> 2.6 s), `filter: phone` - "like chipmunks, a little girl saying stuff quick" (his words, 2026-10-27; plain
  mumble was the step before). **Nobody else speaks but the hero** - no office / colleague mumbles ("I don't need any
  other one speaking"). **Any word is Hebrew TTS, never a sound effect**: the sfx model voiced "mommy" in English -
  "אמא!" on the call = v4 `[crying, shouting] אמאאא! אמא!` DRY + `filter: phone` only - everything heard during a
  call comes out of the phone: no `room`, and no "far away" in the tag (v4 bakes reverb in; he heard an echo). And **the house events LOUD**
  (gains 0.6-0.9 on a crash / crying / climbing, 2-3x a bed) - in HIS pauses, each answering the line before; under the whole call a looping chaos bed;
  on top the events, each timed to a word (a crash, then the crying, right before "מי בוכה שם?"); all through
  `filter: phone`; the caller deadpan while the house burns, Hani calm over it. Assets: `_assets/haredit/calls/`.
  **Real words, never mumble slices** (2026-10-28, on his takes: "where it was real speech it works really great";
  mixed mumble / words = "can't be some understood, some not"): he writes the other side's lines into the script, every
  line = its own v4 file (`_assets/haredit/calls/brachi-rNN.mp3`; names with niqqud - שְׁרוּלִי - or v4 says
  "שאולי"), transcribed before use, all levelled to one loudness (-20 dB active, gain per file). His pauses are
  0.1-0.4 s and her lines 1-3 s at 1.7: **never slow him down to make room** (tried `cut.slow` on his pauses -
  "don't make Hani go slower when she talks to Brachi - if you need, make Brachi speak faster", 2026-10-28; near-frozen
  pieces also went black in the export) - her line starts on his pause at `tempo` 1.3 (+ pitch 1.7) and may run under
  his next words. Under a side conversation (he talks to a colleague, phone covered) her long nagging plays over him,
  ~7 dB softer, and keeps going until he is back on the phone (generate more lines if it runs out). The background
  (house bed, wails) stays well under her.
  **The whole call is QUIET** (his words, 2026-10-28, asked three times: "it's coming out of the phone... it can't be
  louder than her... much quieter"): every lane of the other side (her lines, the house bed, the events, the
  shower) through `filter: phone`, the lanes at ~0.3-0.35 volume - her words still clear but plainly a phone held
  to Hani's ear; only the phone ringing on the desk (in the room, no filter) keeps its level.

## Pictures - every picture we make (sets, portraits, logos, stickers, posters' art)
**SAFE MARGINS - words never too high, never too low** (his rule, 2026-12-13: the pupils' concert poster's title was hidden
under TikTok's For You / Friends tabs - "never choose like that, always keep margins so everything is visible"). Every poster,
end card and picture with words that goes into a vertical video, on 1080x1920:
- **nothing important above y = 250** (the app's tabs and top bar) **or below y = 1500** (the post text, the name, the music
  line); sides >= 60 px, and the lower right keeps ~140 px free of words (the like / share column). Faces too.
- Above and below that band: background only (the room, a colour) - never the title, the address or a button.
- Say it in the image brief ("all words and faces between 13% and 78% of the height; above and below only background"),
  then **check before showing him**: lay the two bands over the picture and look. A word inside a band = make it again.
**Costs first: openai-leonardo skill -> "PICTURE COSTS"** (his rule, 2026-12-02 - halve them; quality by how it is seen).
`node zoomcut/tools/leonardo.mjs image <prompt.txt> <out.jpg> <flare|sunburst> LOW|MEDIUM <WxH>` and
`... portrait <his-frame.jpg> <prompt.txt> <out.jpg> flare LOW|MEDIUM 0.6 1024x1024`; a set = `... set <ref|-> <prompt> <out>` (repaints from a reference: his face,
wig, beard kept; 0.5 when the scene changes a lot).
**Since 2026-10-30 the same commands call OpenAI directly** (pictures) and **ElevenLabs directly** (`sfx` / `loop`) -
the very models Leonardo resells, 30-67% cheaper for pictures, ~4x for sound, same quality (measured side by side,
faces from references held). Leonardo only as the fallback - the tool says why and switches by itself on a refusal,
an error or a missing key - and for `video`; `--leonardo` forces it. OpenAI has no reference-strength dial: the
strength (0.5 / 0.6 / 0.8) becomes a sentence in the prompt ("keep exactly the face, pose and position"...). Each
result line says which side made it and what it cost. **Key: his official Leonardo account's key in `zoomcut/.env` (`LEONARDO_API_KEY`, set 2026-10-26 - he: "this should be the official API key we are using for our editor to run everything"); the script reads ONLY it - no fallback; the aspect project runs on its own Leonardo key and the two never cross (his ask, 2026-10-27). Never another key.**
- **Models - only these two** (his taste, 2026-10-20: "I'm loving more the sunburst and flare models"), **version 2.6 since
  2026-11-17** (his ask: "if there are 2.6, move to them" - same price per token as 2.5; `tools/leonardo.mjs` OPENAI_VER;
  Leonardo's fallback still has only 2.5). A newer version on the key = `GET /v1/models` with the design key, then move:
  `flare` = `openai/gpt-image-2.6-flare` - photoreal people, portraits from his frames, sets, event photos;
  `sunburst` = `openai/gpt-image-2.6-sunburst` - logos / emblems, products, die-cut stickers, flat graphics.
- **Cheap (his rule, 2026-12-02: halve it):** LOW unless it is seen sharp (a face, words, an end card = MEDIUM); the smallest size sharp where it lands. A blurred set /
  background = the `set` command (768x1152 LOW, ~$0.023 - Sets above). Output tokens fall slower than pixels (768x1152
  MEDIUM = -19% only); LOW and a small reference are the real savings (a 1024x1536 reference alone = 1536 input tokens). Never HIGH /
  HD / 2x unless he asks. Direct on OpenAI (2026-10-30): 1024x1024 MEDIUM $0.013, 1024x1536 $0.010, a portrait from
  a reference $0.019 (Leonardo charged $0.021 / $0.030 / $0.033).
- Run several at once (`&` + `wait`), look at every result before using it; batches of ~8 (Leonardo, the fallback,
  refuses beyond ~10 pending - "RATE_LIMIT_EXCEEDED").
- **Real politicians as tarot cards / costumes, when he asks** (2026-10-25: "create a BB tarot and Gadi tarot and
  Bennett and Yair Lapid"): reference = the Wikipedia lead photo (`action=query&prop=pageimages&piprop=original`,
  a UA header, resized to 1024), `portrait ref.jpg prompt.txt out.jpg flare MEDIUM 0.6|0.8 1024x1536`, both
  strengths, pick per person; the card carries a "תמונת AI" tag; refs + results stay git-ignored.
- **No words in the picture** (Hebrew breaks): ask for "no text" and put the words on in HTML / a text layer.
- A logo or sticker: ask for it on a flat white / mint background, then `tools/cutout_logo.py in.jpg out.png`.
- A real person's face never - his own face, from his frames. No real politicians at invented events.
- **A character based on a REAL person** (he worries about being sued, 2026-10-21): the character gets a fully fictional
  name - in the hook, on the site, on the poster ("נהור (ציון) מינוף", not the real surname); the site gets
  `<meta name="robots" content="noindex">` so a search for the real name never lands on it; faces are his own
  (Leonardo from his frames), never the real person's; nothing collected or charged.

- **Family members of a character** (Hani's husband and nine kids, 2026-10-28): a child = `portrait` from the parent's
  portrait at 0.6 ("the son of the woman in the reference - a clear family resemblance"); one who looks like the other
  parent = that parent's picture as the reference. A spouse who must NOT look like her = a plain `image`. Studio
  portraits on light grey, like the rest of the family; a scene with two people = both pictures side by side as ONE
  reference ("the woman on the left... the boy on the right"). Then a profile per person and relations both ways.
- **Leonardo and children:** it refuses ("failed" / "rejected", ~$0.03 each) a picture with TWO young children, and a
  crying child most of the time (the first one slipped through); after a few refusals it refused even plain child
  portraits that had worked an hour before. Don't loop: two photos side by side as an album is the honest fallback;
  a child pasted in by hand (GrabCut + shadow) looked fake - he called it "terrible". Ask him before spending more.
- **The family WhatsApp** (his ask: Hani "sends" the story photos to the family): Hani has a kosher phone, so she writes
  from the office computer ("חני · מהמחשב בעבודה"), seen on Grandma's phone; a real-looking group - the photo, her
  caption, two or three replies from Grandma / an aunt / an uncle. NO stickers ("the sticker makes it not realistic").
  `_assets/haredit/wa/` (wa.css + one HTML per photo, shot with shoot.mjs).
## Characters - the multiverse (his ask, 2026-10-23)
Every recurring character has a profile in the studio (left rail → **Characters**): name, portrait, who they are,
personality, catchphrases, look, voice preset, **pace** (words per minute), writing rules, relations, their website,
their videos and their assets. It's where he learns about them and briefs a session ("Copy brief for a session").
**A new character is not done until it is in every place of workflow step 12** (profile, the world's site, their
own site, the wiki, the chat agent - tested).
- **Data: the Shlomiverse's database** (since 2026-11-06, his rule: "I don't want duplication and git stuff where we
  don't need it") - one record per character (catalogCharacters/<id>; the worlds = catalogSeries, each with `world` =
  the name a character's `world` uses), the same record the site and the chat use. The studio reads and saves it
  (render/verse_db.mjs - `GET / POST /api/characters`); there is no character.json / index.json / profile.md any more.
  A session changes a character through the page / `POST /api/characters/<id> {patch}` (null clears a field;
  `site` = `{url, notes}`) or `node scripts/verse/content.mjs put character <id> --file patch.json` (the
  shlomiverse-content skill) - every change is logged (`content.mjs log character <id>`). A save of the studio's own
  fields (voice, pace, links, videos, sources, portrait, assets, tier, site notes) doesn't touch the site; anything else
  recomposes the site and the chat in seconds - never dozens of those in a row. Images stay files on each computer,
  referenced by path (`assets.portraits / backgrounds / logos / sounds`, `portrait`; zoomcut/characters/<id>/ is
  gitignored - his face, public repo - and the same on both computers by the cloud pool); the face on the site is the
  portrait sent with `content.mjs portrait <id> <image>`.
- **Every video:**
  - Before you build it, find its characters on the page (`GET /api/characters`).
  - **A new character gets a profile first:** `POST /api/characters/<id> {patch: {...}}` with name, world, role and brief
    from the script, a portrait from his frame, the look and the voice preset.
  - **The profile picture is made on OpenAI directly with GPT Image 2.6 flare (or sunburst)** - his rule, 2026-10-31:
    `node zoomcut/tools/leonardo.mjs portrait <his-frame.jpg> <prompt.txt> <out.jpg> flare LOW 0.6 1024x1024`
    (`OPENAI_API_KEY` in `zoomcut/.env`; LOW is enough, MEDIUM at most, never HIGH; ~$0.01 LOW / $0.019 MEDIUM).
    Never Leonardo for it (the tool only falls back there by itself on an OpenAI error - say so if it does).
    **A woman he plays = a REAL woman in her picture** (his words, noya-shenkar, 2026-11-29, after a prettified him: "our
    profile pictures are always the real character ... how she would really look, based on me, and not me pretty"): the
    frame is the reference, strength 0.5, and the prompt says it - "the person in the reference is a man in a wig who plays
    her; show how SHE would really look, features BASED on his (eyes, gaze, nose, mouth, hair), soft jaw, slim neck, narrow
    shoulders; not a man in make-up, not a beautified man". Ghost glasses / erased brows of his face filter come through:
    a second pass at 0.85, "change only this". A logo plays on the name (נויה = נוי, beauty), not just its letters.
  - Then the video lists them: project.json `"characters": [ids]`. The builders fill it (Zoom: the participants;
    one camera: the series' character). Check it, and add a guest character by hand.
  - Use the profile when writing for the character: the catchphrases, the writing rules (e.g. Yotam speaks in the first
    person; the sites never say parody) and the relations.
- **Writing for a character:** read their profile first - `node scripts/verse/content.mjs profile <id> --out p.md` (from BoostMind; read the
  Hebrew from the file). It's the same text as the page's "Copy profile for a session": who they are, what they do, how
  they talk (and their pace), what's funny about them, the rules, the people around them, and what their videos
  already did - built from the database each time, so it's always current.
- **Pace** comes from the Reader by itself. Measuring a character (⏱ by the name) or typing their pace updates the
  profile. The name must match the character's `name` / `aka`.
- **Every Reader script has a speaker on every line - monologues too** (his rule, 2026-11-26): `חני: ...` on each row,
  one short sentence per row, no blank rows. The Reader keeps the pace per character, so a speakerless monologue loses
  it. And a speakerless row like `והרי אמרו חז״ל: ...` (≤3 words before a colon) is taken for a speaker's name:
  the Reader flips to dialogue mode and glues the rest into one block (greet-tzvi). `lesson.py` `script_tokens` reads
  the same `Name:` rows, so the analysis is fine with it.
- After a video is done, add anything new you learned about the character to their profile (a new catchphrase, a
  new set, the website's new page). The page is the one place that knows them.

## The Shlomiverse, the links page, his images - read `wiki.md`
His world on the web is filled from this studio: **שלומיוורס** (https://boostmind-b052c.web.app/wiki/ - every
character, every video, a chat with each one in their own voice), the **links page** in all his bios
(https://boostmind-b052c.web.app/links/), and **his own analytics** (/stats/). A new character or a finished video
reaches them only through step 11.
- **Profile photo:** https://boostmind-b052c.web.app/links/shlomi.jpg (880x880, studio with the wigs) ·
  older: https://boostmind-b052c.web.app/links/profile.jpg
- **Facebook cover:** https://boostmind-b052c.web.app/links/img/fb-cover.jpg (1640x624) · sharp:
  https://boostmind-b052c.web.app/links/img/fb-cover-2x.jpg - made from his real portraits (`scripts/wiki/fb-cover.html`).
- Deep links for posts and end cards: `/c/<character>`, `/v/<video>`, `/chat?with=<character>`.

## FAST CUT - the first edit from his takes, one command (his ask, 2026-11-25)
`.venv/Scripts/python.exe tools/fast_cut.py <project> [plan.json] [--takes a,b] [--go]` - the silences that should go
out, the clips joined, the sound pulled ~0.14 s before and after every cut (only over what was cut out, never into a
cut-out word), no fades, no word cut, a line said twice = the LATER take (found by itself, listed in the report;
`--keep-retakes` keeps all), picture and voice in sync (checked), a GROUP per character (set / clips / two
alternating voice rows / subtitles). One character = a monologue / podcast; two or more = a dialogue (turns overlap 0.1 s
word to word at playback speed, the "What we see" strip, picture handles at every turn, `edit.ripple: false`). The plan
(lines: who, take, a, b, keep, cut, over) and every rule with its note: the tool's header. Dry run first (the report:
clips, length, pauses left, problems), then `--go`. **Every new monologue / dialogue from his takes starts here** - the
example builders below are only for what it doesn't do yet (a phone call, off-screen voices, stickers, music).
Tested 2026-11-25 against naomi-1-tight (the cut he loved) - run from scratch on her raw take he called it "perfect": 157.9 s kept vs his 157.3 s, 150.6 s the same; it keeps a
breath before a word when whisper hears a word starting there (never lose a word) - his "tighten" note takes it out.
**Check fast_cut's edges on a dense one-take monologue** (segal-whatsapp, 2026-12-27 - "more rhythmic and precise, one cut
clipped a word, stretch the sound before and after, cut the silences"): it ended clips up to 0.33 s before a soft last
syllable ("אחרון", "הזאת?") and opened clips with 0.15-0.26 s of silence. What fixed it: pieces from the take's loudness
(speech > -34 dB at 10 ms; a pause >= 0.12 s is cut; a beat before a punch kept by hand), the picture 0.04 s past the loud
sound, each voice handle up to 0.25 s but never past the middle of the cut-out pause (so no stretch of the take plays twice),
two alternating voice rows, then every other timed item moved through take seconds. Check: render the voice items alone,
transcribe, diff with the raw take - every word there. Worked code: `episodes/segal-whatsapp/work/recut.py`.

## Recipes - read the one you need
Under the hood two engines exist: `lesson.py` (one camera - almost everything) and `zoomcut.py` (a Zoom grid of
separately filmed characters). Pick by the footage; never name things after a series in the UI.

| What he recorded | Recipe | Engine |
|---|---|---|
| **"quick edit" / עריכה מהירה** - one person in short phone takes (TikTok app, face filter), joined tight + POV + the character's music, minutes, ONE round (Asaf) | `recipes/quick-edit.md` | lesson.py |
| **a sketch of characters filmed apart, one at a time (selfie), talking to each other** (+ voices heard only) - the method he called "amazing": takes -> grouped clips, overlaps, cut-aways, the strip, the checks, his rounds (savta-1) | `recipes/dialogue-from-takes.md` (+ its `.example.py`) | layers (analysis on a hidden copy) |
| several characters, one file each, a meeting / call grid | `recipes/zoom-call.md` | zoomcut.py |
| one person talking to camera - rabbi lesson, guru podcast (tadar), news anchor, keynote | `recipes/monologue.md` (from his takes as grouped clips: `recipes/monologue-from-takes.example.py`) | layers (analysis on a hidden copy) |
| one person reacting to a voice we don't see - a Zoom at his desk, a phone call on speaker, an office day (Hani) | `recipes/offscreen-voice.md` | lesson.py |
| **a new Hani Friedman video (haredit-N)** - read this FIRST: the steps + every lesson from haredit-2 | `recipes/hani.md` (then `offscreen-voice.md`) | lesson.py |
| a silent stare + her thoughts as voice-over (Gen Z), cinematic | `recipes/genz-thoughts.md` | lesson.py |
| **a personal greeting** (ברכה) - a resident blesses a real person (from /community); NEVER published to the verse or the socials; its own Send window: private page + his Telegram (story) + the email | `recipes/greeting.md` | layers |
| **a teaser / preview from a still** (a comic cover, a poster - no footage), and the **Shlomiverse bookends** ("שלומיוורס מציגים" / "רק בשלומיוורס") on ANY teaser or preview: `python tools/verse_bookends.py <project>` | `recipes/teaser.md` | layers only |
A new kind of video: start from the closest recipe and the closest earlier project, then write its recipe file when
he signs off.

## More
- `layers.md` - **the project format**: layer kinds, items, ops, builders, export. The contract for filling a video.
- `wiki.md` - **the Shlomiverse, the links page, his profile / cover images, his analytics**: addresses, step 11,
  the chat, his rules for those pages.
- `publishing.md` - **posting to his socials**: what each platform takes (caption, hashtags, limits), how to write
  the post, how to prepare it for him.
- `editor.md` - how the editor, the live cut, layers, the background render and the export work (read before
  changing code).
- `reference.md` - every episode.json setting, the tools (Leonardo, sound kit, eye contact, sending), gotchas.
