# A personal greeting (ברכה אישית) - a resident blesses a real person

**The whole flow - from his script to the requester and him - is the Greetings Producer role (`roles/shlomiverse-greetings`, since 2026-11-26). This recipe is the craft it follows.**

His ask, 2026-11-19 (plan `greeting-send`, approved in Backstage). Someone asks on /community for a greeting for a real
person's event (a birthday, an anniversary); a resident of the verse (Hani, Yotam...) blesses that person. One take at
the resident's desk, no plot. Requests: Firestore `requests` (the Voice session holds the list and the ids).

## THE RULE: a greeting is NOT a video of the resident's life
**It never goes to the Shlomiverse**: no "Shlomiverse" job, no versePublish, no `verse.mjs`, no `/api/ep/<id>/site` - it
must never reach wiki.json, the resident's videos, "latest videos", the brain or the chat. It goes to the person only,
through its own link-only page. The project's `episode.json` carries
`"greeting": {"char": "<resident id>", "request": "<request id>", "for": "מאיה", "event": "שנתיים ביחד", "date": "28.11.2026"}`
from its first minute - with it, the studio's verse publish refuses the project (`render/verse.mjs` `toVerse`).
**The greeting's details = `episodes/_assets/greetings/<slug>/greeting.json`** (char, request, for, event, date, the
script, the add command - private, the cloud pool, not git) -> copy them into episode.json `greeting`.
Not for the socials either, unless he says so for that greeting.

## The look - his pick (plan greeting-ideas, option 3 "cards")
Light, gentle, subtle: the message is the main thing. Every part a layer in the one editor, like any project.
1. **Opening card ~1.5 s**: the Shlomiverse logo + one line "למאיה · שנתיים ביחד · 28.11.2026" (for · event · date).
2. **The take**: the resident at the desk, with subtitles and only a small name line at the bottom
   ("חנה פרידמן · למאיה" - who blesses · for whom). Nothing else on the picture: no POV band, no stickers.
   **The subtitles end at y 1370** (`subs` box `{"x": 540, "y": 1370, "w": 980, "anchor": "b"}`, set after the last
   Analyze) and the band down to the name card (y ~1392-1538) stays EMPTY: the same export is his Instagram story, and he
   puts the link sticker there (his call 2026-11-27 - one video for the requester, the page and the story).
3. **End card**: "ברכה אישית מתושב בשלומיוורס" + "shlomiverse.com".
- A resident of Techy-Tech (Hani, Yotam, the team) = the Techy-Tech logo next to the Shlomiverse one on the cards.
- **Hani signs as "חנה פרידמן"**, never חני.
- The words: the `shlomiverse-content` skill's `words.md` (תושב, never דמות; never Shlomi's name).
- **The first greeting sets the look; the next ones copy it** (the editor's "+ New video" `from` = the last greeting) -
  only the names, the event, the date and the take change.

**The cards are ready-made pictures** (the Voice session makes them per greeting, 1080x1920, in the library with the tag
"greeting"): `episodes/_assets/greetings/<slug>/open.png` (opening card ~1.5 s), `name.png` (a transparent overlay for
the whole take - the bottom pill: name -> for whom, + the Techy-Tech mark), `end.png` (end card ~2 s). Each one = an image
layer. **The prompter scripts `zoomcut/scripts/greet-*.txt` are git-ignored on purpose** (real people's names, the repo
is public) - never `git add` them, never copy real names into a tracked file.

## Cutting
One take: start on the first word, end on the last, cut the silences inside (the monologue rhythm - `recipes/monologue.md`),
the resident's own voice setting from earlier projects. Keep it short - a greeting, not a lesson.
- **Eye contact ON** (`"eye_contact": {"on": true}` on the hidden `_greet-<x>-takes` analysis copy, the video row `eyes: true`) -
  a greeting is a talk to the lens (his ask, 2026-11-19: "we need to fix the eyes - we didn't do it for the last few ones").
- **The resident's place, as in their videos**: Hani = haredit-6's rows (set-wall-a + the kids' drawing + the family photo,
  mirrored, voice pitch 0.5); Yotam = `seat-yotam` + his voice from haredit-5-dialogue.
- **Yotam's bed = "Portal Lab Loop"** (his pick, greet-oded 2026-12-02: his Suno track from the Between Two Geeks podcast,
  library `music/portal-lab-loop.mp3`): a `sound.music` row under the voice, gain 0.3, `own_pace`, `pin: span`, fade_out 1.5 -
  he called it "perfect". Other residents: as below.
- **THE REFERENCE GREETING = greet-bella's second version (2026-12-10, his words: "it was perfect - that version").** Start
  every new greeting from it ("+ New video" from greet-bella) and repeat what it did: 5 takes, the later take on every
  repeated line; speed 1.2 with the bed at the video's pace; breaths cut inside the speech (`above_floor: 28`, `merge: 0.15`,
  `pad_in: 0.05`, `pad_out: 0.08`, `after_last_word: 0.05`); 52-frame lead-in under the opening card (`edges`), end card on the
  last word; the freilach at gain 0.3, layer volume 1; the subtitles checked line by line against the script AND the audio
  (a dropped phrase added as a `user` item). Its episode.json `cut` is the one to copy.
- **Hani's bed = her calm freilach** (2026-12-09, two Hani greetings): `haredit-8/media/freilach-calm.mp3` on a
  `sound.music` row, item gain 0.3 (0.12 was "can't hear nothing"), fade_out 1.5, `pin: span` - **at the video's pace, NOT
  `own_pace`** (he switched it himself: "the music in the video's pace").
- **Cut every pause between sentences - in the first cut** (2026-12-09: "you didn't cut silences in the same takes"): a
  greeting is read fast, its pauses are 0.2-0.35 s with breath in them, and the builder's defaults (or greet-tzvi's
  `merge: 0.6`) count that as speech. `cut: {merge: 0.15, pad_in: 0.05, pad_out: 0.08, above_floor: 28, after_last_word: 0.05}`.
  **Breaths inside the speech too** (greet-bella, 2026-12-10: "cut the breaths during the talking - remember it for next
  time"): his breaths sit at -33..-42 dB over a ~-60 floor, so `above_floor: 22` (-38) kept them as speech and a fast
  take stayed one piece; `above_floor: 28` (~-32) cuts them (take 1 went from 1 piece to 6). No word is lost - each
  voice piece runs ~0.2 s past its picture cut.
- **Speed 1.2 - Hani and her bed both** (greet-bella, 2026-12-10): `speed: 1.2` in episode.json and the project; the
  bed stays at the video's pace (no `own_pace`) so it speeds up with her.
- **Several takes with repeated lines: the LATER take wins.** He re-says a line when he stumbles or rewords it; cut
  each take where the next one picks up (`cut.end_at` at the last word before the repeat, `cut.removes [[0, first
  word - 0.15]]` for the later ones). Name the links `1-<id>.mov, 2-<id>.mov...` in filming order (the Drop's
  `drop.json` pickedFileTime / recordedAt) - the builder sorts takes by file name. From a shared Drop folder take only
  that day's files.
  A stretch he marks "don't cut here" = `cut.keep_pauses {"<take>": [[from, to]]}` (seconds of the take).
- **The take starts 52 frames (1.73 s) before the first word**, so the opening card covers silence and the first word lands
  right as it ends: `cut.edges {"<take>": [[<the piece's built start>, <first-word onset - 1.733>]]}` (onset from the dB,
  not the transcript). The rebuild then also moves `open1` off 0 - set it back to `from 0, dur 52`.
- **The end card right on the last word** - `after_last_word: 0.05`, then duration = voice end + 69, `end1.from` = voice end
  ("there is silence a bit before the ending slide").
- **A pun the recognizer hears as the plain phrase drops its subtitle** ("ברכת אמאזון" heard as "ברכת המזון"): after every
  build compare the subtitles to the script line by line; add a missing one as a `user` item (it survives rebuilds).
- **A resident without a known greeting bed: no music from us - he adds the bed himself** (greet-maya, 2026-11-19: "I really don't want her bg music"). A song that
  played in his room while he filmed = **her voice clean with no background**: `vocal-split\.venv\Scripts\python.exe -m demucs
  --two-stems=vocals -n htdemucs -o <out> <take.wav>` (~30 s), the `vocals.wav` added as an asset, every voice clip's `asset`
  switched to it (same `in` - same timing as the take). His words: "perfect". **Measure it** (the take vs vocals.wav before
  her first word): a song WITH a singer stays in vocals.wav (greet-osher: only -4 dB) - then also RNNoise on the file
  (`ffmpeg -af "aresample=48000,highpass=f=80,arnndn=m=models/rnnoise/cb.rnnn"`, -12 dB, speech untouched); the row's own
  `clean` does nothing on an audio asset (its variants are made only for video sources).
- **Start on her first word** - the first clip's head after the opening card had 0.4 s of quiet; he marked "תתחיל מכאן" on
  both Hani greetings. Measure the onset in the db10, not the transcript's word start. Laying the separated song as its own row did
  NOT work for him.
- **No noise cleaning on the voice** (he removed `clean` from both of Hani's voice rows on greet-maya, 2026-11-19).
- **Several takes = the analysis plays them in FILENAME order** (`lesson.py` sorts the glob). Phone files are UUIDs, so
  the second half can come first (greet-tzvi: DD7D... was the opening, 4F69... the rest - the first build put them backwards
  and squashed 10 subtitles into half a second). Read each take's first words BEFORE Analyze; when the order is wrong,
  hardlink them (no copy) under ordered names into `Downloads\drop\greet-<slug>` (`New-Item -ItemType HardLink
  1-<x>.mov`, `2-<y>.mov`) and point `input_dir` there. A take that starts by repeating the end of the previous one:
  `cut.removes {"2-<y>": [[0, <sec>]]}` at the dip between the words.
- **Joining two takes mid-sentence** (greet-tzvi, "בנך" swallowed three times): the next piece starts `cut.join` (0.2 s)
  BEFORE the previous one's `end_at`, and on the voice row the later clip wins - so the audible cut = `end_at - join`.
  Put `end_at` in the silence AFTER the word + the join. Never pick the word from the bursts in the dB curve or the
  take's word list (Whisper shifts word times a word early around short words) - re-transcribe 2 s around the cut with
  `pipeline.transcribe._get_model()` + `word_timestamps=True`, and check the end of the word, not its start.
  Never a fade on the voice at a join (the builder's 0.2 s `fade_out` on the first piece ate the word end - set 0.012).
- **The place layers go UNDER the person**: a project made from the last greeting + a fresh Analyze puts the builder's
  `person` / `subs` / `voice` rows first and the copied `hani.bg/kids/family` above them - the wall covers her and he
  sees nothing. `layer.move` them to just above `set`, stretch them (and `namepill`) from 52 to the speech end.
- **The end card after the last word**: every replan (a trim, Analyze) sets `duration` back to the take's end, and the
  `pin: end` card then covers the last ~2 s of speech. After the last replan: `project set duration = speech end + 69`,
  `end1.from = speech end`, the music row's `dur` = duration.
- A mic pop on a plosive (a "ת" 4x his speech in the raw) clips after the voice chain = a "boom": that 0.15 s as its own
  voice clip at gain ~0.3 (greet-lior).

## Hand-over - the studio's Send does all of it (his ask, 2026-11-19: "all of this part of the automated process")
A greeting project (episode.json `greeting`) opens **its own Send window** ("Send · personal greeting", `ui/publish/Greeting.tsx`,
`render/greeting.mjs`) - no socials, no Shlomiverse videos; the socials' publish and the verse publish both refuse it.
Three steps, each HIS click (you never press them - you set the project up, he exports and sends):
1. **Make the greeting page + send it to my Telegram** - exports first when needed, then `greet.cjs add` (the private page
   https://shlomiverse.com/greeting/<gid>) and the video to his Telegram, to post as a story, with the page's link.
2. **Test email to me** - `greet.cjs send <gid> --test`.
3. **Send to <name>** - `greet.cjs send <gid> --yes`: the email to the person who asked. His click is the approval.
**Never on OUR story before the person it's for has seen it** (his rule, 2026-11-19 - it would spoil the surprise): the
mail asks them to share it with their followers and tag @shlomizevin on Instagram, and to press "shown" on the greeting
page once it was given; that press sends him a Telegram ("you can post it to your story now"). The Telegram copy he gets
at Make says to wait for it.
State: `episodes/<id>/greeting-out.json` (gid, url, made, tested, sent); every step is a job in the Jobs list (`greeting`).
A new export after a fix -> "Make again" (a new page; "Send" waits until the page is the newest export).
