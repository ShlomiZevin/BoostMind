# Recipe: one person + a voice we don't see (a Zoom at his desk, a phone call on speaker) - engine `lesson.py`

He acts to the other voice in one continuous take; the other voice is a sound layer laid over him.

## Series "security" - broken security guy at his desk, an off-screen Zoom voice (security-1, 2026-10-19)
- The camera stays on HIM the whole time - "WE ARE NOT SEEING THE ZOOM". No call screens / tiles / toasts.
- The props are the joke: `"keep": {"<take>": {"below": desk-edge y, "bright_in": [x0,y0,x1,y1]}}` (take pixels) keeps
  the real desk, mini keyboard and lamp-"mouse" in front of the new set (`_assets/security/office.jpg`).
- The other voice: `sounds` + `end_word` (its line ends where he reacts) / `start_word`; `"filter": "speaker"` =
  laptop speakers; overlap is wanted. Its subtitles: `captions` on the sound, blue, stacked above his
  (`captions_other: {color, y}`). Never open holds or reuse footage.
- Cut: pauses detected on the RNNoise-cleaned voice when AC hum sits near a quiet voice (`above_floor` 28,
  `voice_above_floor` 38); light trims (`pad_out` 0.35) - his faces live in the pauses; `keep_pauses` where the other
  side talks; `lead_in` 1-2 s before his first word; `end_at` = a hard cut mid-word on the punchline. Eye contact OFF.

## Series "gym" - a phone rant in a busy gym, Sigal on speaker (gym-1, 2026-10-20, "perfect")
- Set `_assets/gym/` + bed `bed_crowd.mp3` (chatter, weights, grunts; NO treadmill - he is not on one; music soft as
  from ceiling speakers) at 0.45 + one-shots every ~5 s (sfx_rack / sfx_drop / sfx_plates / sfx_grunt) under his
  speech. No beep (he hated it). Voice preset **hall** (sound.ts room reverb; Room / Room size sliders).
- Cut for a phone rant: continuous - merge 0.15, pad_out 0.15 (the word's tail rings under the next), join 0.18.
  Cut-out RVM "quality" (fast kept the black wall hexagon and dropped the phone). 3 takes in a `sequence`; subtitles as
  SAID ("רגע רגע רגע רגע", "סיגל נשמה"), frozen with `"captions_from": "file"`.
- **The other side of a phone call on speaker (Sigal - perfect after 6 rounds):**
  - NOT a continuous mumble under him, NOT a clean voice, NOT too quiet. A FEW placed lines (5 in 31 s), each
    0.8-1.1 s, at the END of his sentences where he drops or pauses, running a little into his next words (he cuts her
    off): as the video opens (mid-sentence), before each "רגע רגע", in his listening pause, between takes.
  - Source `_assets/gym/sigal-mumble.mp3` (= the demokratovich wife-call mumble he likes); each line a different phrase
    (`from`/`to` = seconds of the RAW file; the line lasts (to - from) / (pitch x tempo) - voiced runs only).
  - `"filter": "speakerphone"` (8 kHz line, small-speaker honk, codec crunch, short bounce), `"pitch": 1.25`,
    `"tempo": 1.15` ("cartoon but real"), `"room": true` (the same room as his voice), gain 1.9 (2.4 in his pause) →
    5-8 dB under his voice. A phone voice needs 150-250%: the Volume slider goes to 300%.
  - Measure, don't guess: fx.wav vs voice_dn.wav dB over each line's window (`work/public/`).
- **gym-2** (2026-11-01, "same background and same music - it was great"): `from: gym-1` (set, bed, hall voice, speed
  1.2), 4 iPhone takes in the Drop folder "מכון". **His verdict on my first cut: "terrible - lots of silence, you can
  see me start shooting"**, and what he wants instead:
  - **Between takes the talk is continuous**: each take ends ~0.1 s after its last word and the next starts ~0.05 s
    before its first syllable - no gap. NEVER lengthen a take end for a listening beat (I did, for Sigal - it made the
    gaps). Pauses INSIDE a take stay.
  - **Never show him starting the recording**: every iPhone take opens with him stepping back from the phone (~0.3 s
    after the first syllable in some takes). Look at a contact sheet of 0.5-1.5 s per take: start after he is in place
    (take 1: skip his first "סיגל", start on the second), or, when the first word is said while he still moves, delay
    only the PICTURE 0.3 s (ops on the Person items: the previous piece +9 frames, this one `from`+9 / `in`+0.3 / `dur`-9)
    - the voice starts on time over the previous take's last frames. The cut-out also grabs the black wall hexagon
    while he's close.
  - **Sigal must be heard** (~5 dB under him in his pauses): speakerphone squashes everything (5:1 compressor + soft
    clip) - item `gain` does almost nothing. Use the item's `fx.level` (dB after the filter): +6 with his voice boost
    9.5. Place her in his real pauses (only ~0.3 s here - he talks non-stop) and over every join, cutting in under him.
  - **The gym music audible**: the crowd bed has it at -33 LUFS (inaudible); its own layer "מוזיקת מכון" =
    `_assets/gym/music.mp3` (20 s seamless loop, -9.3 LUFS) at gain 0.45, items of 600 frames.
  - **Bigger, higher, subtitles lower**: episode.json `person` {scale 1.12, x -35, y 264} (= box x -99, y 34, w 1208,
    h 2150) - set it THERE, not as ops on each Person item: an item you touch by op becomes `user` and the next
    replan (any edge drag) puts a fresh builder item beside it (two pictures on one lane). Removing a builder item by
    op is remembered as his deletion - the replan won't bring it back; add it again yourself. Subtitles box y 1480.
  - **"The voice is too distorted"** (third round, on a Telegram test): the voice layer had his boost 12 + volume 1.6 +
    a pitch fx -0.5 (the grain pitch shifter warbles a voice). Fix = gym-1's chain exactly (episode voice: lowcut 50,
    warmth -5, box -4.5, presence -2.5, deess 0.1, comp 0.25, room 0.25, roomSize 0.9, boost -3, clean fft, NO pitch),
    volume 2, and every other layer down by the same dB so his "louder voice" balance stays (Sigal fx.level -1, hits
    0.22, bed 0.2, gym music 0.22). Measure Sigal in his pauses after any voice change - it isn't linear.
  - **Sigal, his fourth note** ("a bit more like a woman's mumbling pitch, longer, aligned with where he stops - make a
    little arrangement"): 10 lines, each starting 0.03 s after one of his sentence ends (a question / "אין בעיה!" /
    every join / the one real pause), 1.2-1.6 s long (a "כן" before "מעולה!" 0.6 s) so she runs on under his reply;
    item `rate` 1.3 + `fx.pitch` +1.5 (= +6 semitones, was +4), speakerphone, `fx.level` -1 → ~6 dB under him in his
    pauses. Raw slices of sigal-mumble.mp3 = video length x 1.3, voiced runs only.
  - His second round ("tighten all cuts"): tighten notes at every join = end on the last word (+0.02 s by dB), start on
    the first syllable (-0.02 s); "סיים כאן" at the very end = the take's end there.
  - Traps: the studio's recogniser dropped take 1's last 3 s, so the cut ended the take there - check every piece's
    end against the voice (dB). Subtitles drift at every join after that - fix the WORDS (`work/words/<take>.json`,
    from faster-whisper, first word clamped to the measured onset) and replan; hand-made subtitle items get
    duplicated by the next replan. Keep the script's words = the take's words (I trimmed "סיגל ×3" to ×2 in the script
    and take 1's subtitles vanished).
- **Paste → "Create a new project" with "settings like X" copies X's `script` key** - the new text overwrote X's script
  (gym.txt, restored from git). Until the tool is fixed: right after creating, set `script` to the new id and write
  `scripts/<id>.txt`; check X's script is still X's.

## Series "hani" - Hani Friedman, Haredi backend developer at Techy-Tech (haredit-1, 2026-10-25)
**Making a new Hani video? Start with `hani.md`** - the steps in order and every note from haredit-2.
One camera at her desk; she talks to colleagues around her, a Teams call, her daughter Malki on the phone, a caller
on her kosher phone. Character: `characters/hani` (profile + Techy-Tech team card, Data & AI under Erez, next to Yotam).
- Set `_assets/haredit/set.jpg` (Techy-Tech open space behind her partition: tzedakah box, prayer book, mug on the
  ledge); her kids = `kids.png` (nine Haredi kids by height in a gold frame, cut out) as a `behind` image layer on
  the left, box ~x 12 y 500 w 400 - small, her head hid it. Eye contact OFF (she never talks to the lens).
- **Every phone / Teams call gets the other side** (his note: "when she speaks to the phone, do some mumbling sound
  that someone is talking with her. We have this sound already"): `_assets/gym/sigal-mumble.mp3`, one short line in
  each of her pauses, starting a little before her next word (she cuts it off). Per voice: Teams colleague =
  `filter speaker`, pitch 0.95, tempo 1.1, room, gain 1.5; a 3-year-old on the phone = `filter phone`, pitch 1.6,
  tempo 1.1, gain 1.3; an adult caller = `filter phone`, pitch 1.0, tempo 1.05, gain 1.3. `from`/`to` = seconds of
  the RAW file - measured: the line on the video lasts (to - from) / (pitch x tempo) (a 0.75 s slice at pitch 1.6
  tempo 1.1 played 0.43 s; the gym note above says "processed" - wrong). Read the RAW file's dB per 100 ms, take
  voiced runs only, and size each slice = wanted length x pitch x tempo. Two lines placed across a join can overlap
  (the first runs on into the next take) - check the Sounds lane for two mumbles at once. The ring before each call: `_assets/haredit/kosher-ring.mp3`
  (ElevenLabs sound effect, monophonic), gain 0.095, on the previous take's last words.
- **A whisper is not silence** (his note: "she's whispering a prayer, and you cut it because it's silent... let her
  drink and finish drink, and then keep on going"): a whispered blessing sits ~-40 dB, at the room's floor - the cut
  takes it for a pause. Look at the frames of every long pause before cutting it; an acted moment (blessing, drinking,
  a look) = `keep_pauses` {take: [[a, b]]}, and give the whisper its subtitle (the recogniser hears nothing there).
- **Connected joins, no words lost** ("make the connection between the different videos more connected, remove the
  silence, but be careful not to remove the words"): `cut` merge 0.6, pad_in 0.05, pad_out 0.15, join 0.2.
- **Never naked sound** ("now it's a bit naked in terms of sound"): an ambience layer of the place (here
  `office-room-long.mp3`, an ElevenLabs office room tone looped to 2 min with crossfades, own layer "אווירת משרד",
  gain 7, pin span) + a comedy bed in `music`. **The comedy beds are FAST** (his words: "something with rhythm...
  very pace, lots of music, funny, like something really quick is happening"): `_assets/music/fast/` -
  klezmer-ska (161 BPM, hers), montage (144, ukulele / whistle / claps), chase (152, cartoon hurry - has a stop
  mid-way), swing (140, electro swing); -10.4 / -10.5 / -12.9 / -12.8 LUFS → music volume ~0.05 / 0.05 / 0.065 /
  0.065; the `.json` beside each is its composition plan. Hasidic / klezmer ones (his pick for Hani, "klezmer or
  Hasidish is a good idea"): hasidic-freilach (172, clarinet + fiddle hora), hasidic-wedding (161, keyboard-organ
  wedding band; trimmed at 82.6 s - it ended early with 8 s of silence), klezmer-bulgar (161, frantic). Check every
  new track's end for silence before it loops.
- **Options he should hear go into Media through `POST /api/p/<id>/assets?name=music-<name>.mp3`** - a sound
  listed in episode.json `media` does NOT show in the layered editor's Media (he: "these I don't find there"). NOT `_assets/music/comedy-*.mp3` (slow, he hated them).
- Sound effects: `POST https://api.elevenlabs.io/v1/sound-generation {text, duration_seconds <= 22}` (key in
  zoomcut/.env) - 60 credits for 6 s, 220 for 22 s.

- **Her story poster = a pashkevil** (he: "super funny!!!"): a Bnei Brak wall notice played straight - בס״ד, "קול
  ששון בצוות הדאטה", "הודעה משמחת / הדיפלוי עלה!", her framed family photo (`family-framed.png`), "מזל טוב לבת ציון
  החשובה מרת חני פרידמן תחי׳", small print with her jokes (kosher phone, Yotam's decision, 16:20), CTA "טקי-טק
  מגייסת" + the link box. `_assets/haredit/story/story.html` (`#tiktok` = the TikTok text), shot with
  `_assets/dorit/tarot/shoot.mjs`; copy by Terra. Her family: `family-0.5.jpg` (cheap studio, he loved it) and the
  girls' portraits in `_assets/haredit/daughter-*` - Leonardo refuses any "11-year-old girl" prompt (5 times, with
  or without a reference); the eldest's portrait is cut from the family photo instead.
- Terra (never SOL): run `openai.js` from the repo - inside `c:/workspace/BoostMind` it takes the design key (`scripts/design.env`,
  counted on Backstage); never point it at another project's key.

- **Hani's sound = part 1's final mix, copy it into every Hani video** (his words, 2026-10-27: "the setup with her
  sound and the bg, everything was perfect, we need the same"): Voice layer `fx.pitch` 0.5, `clean: "fft"`, NO voice
  preset; Music = klezmer-ska at volume 0.05 AND his own layer "music-hasidic-freilach" at volume 0.12 (one piece from
  the top, the rest continuing from 14.73 s into the track); no office ambience (he deleted it); speed 1.15. Read
  haredit-1's project.json for the exact props before a new one.
- **Hani's look = part 1's final layout, copy it too** (2026-10-27: "make the images at the same place of the prev
  project"): Set = `set-wall-a.jpg` (the wall-only office, he chose it) at box x -302 y -450 w 1800; the kids' photo
  (`kids.png`) behind her at x -8 y 414 w 398; the framed family photo (`family-framed.png`, Hani + her 3 daughters)
  behind her at x 573 y 854 w 585 - both layers BELOW Person. Upload them with `?cutout=0`.
- **haredit-2** (part 2, prepared 2026-10-27 on a stand-in): the calls with Brachi and the house are the point - see
  SKILL.md "ElevenLabs - the whole toolbox"; assets `_assets/haredit/calls/`, 4 lanes (ברכי בטלפון, הבית ברקע,
  אירועים וצלצולים); placement plan in its `_todo`. His notes on the stand-in (2026-10-27), to redo on the real
  takes: Brachi = her real lines at pitch 1.7 (chipmunk), nobody else speaks (office lane removed), no climbing,
  "אמא! אמא!" dry through the phone at pitch 1.7, the house events loud; **call 2: a quiet shower runs from Hani's
  first word of the call until just after "ותגידי לו שיחכה", then the water stops** (`shower-loop.mp3`, clean, gain
  0.12 - it's -9 LUFS); the shower-with-the-boy only at "שרולי נפל במקלחת", and only ITS END (`from` 3.9 s of `shower.mp3`: the water stops
  and the boy is annoyed - the 4 s of water before it was "just noise"); the quiet shower on its own lane "מקלחת".
- **haredit-2 on his real takes (2026-10-28)** - 20 files, several takes of a passage, one added later (he "forgot
  to bless on the cookie" and shot the blessing alone; it was recorded between other takes - look at frames, the
  recogniser hears nothing in a whisper). How it was built: transcribe every file, pick repeats (`sequence`, cut where
  the next take starts the sentence again - measure the dip between words at 10 ms), `cut.silence: false` (his
  pauses stay - the calls need them), `lead_in` for acted silent moments (blessing + bite, whispered grace, the hand
  to the colleague as the phone rings). His ad-libs go into the Reader script so the subtitles follow him.
  - **The record tap**: a ~1 s bump (tapping record) counts as voice with `silence: false` - the piece starts 1-4 s
    early on him waiting. Give each such take a `from` just before the first word.
  - **Whispers get hand-timed subtitles**: the aligner squeezes or drops words it can't hear - add / move those
    subtitle items with ops (`item.add` / `item.update` on `subs`), then freeze (`captions_from: "file"`): a changed
    `sequence` re-makes captions.txt from the script and drops the fixes.
  - **His call pauses are short (0.15-0.5 s)**: Brachi = a chipmunk slice per pause, from the tail of Hani's line
    into her next word (raw length = window x 1.7); the house bed never stops (lower while she covers the phone).
  - Hand items made for a stand-in (the set, the kids photo, his music layer) keep the stand-in's length - trim them
    to the real one.
  - Takes the `sequence` doesn't use still get cut out (minutes each) - narrow `takes` to the used files first.
- **Her product ads = a plain שפע עד newspaper ad** (2026-10-28, two rounds). Round 1 (a clean poster) was "a lot
  of empty space"; round 2 (a packed flyer: bursts, stars, ✔ box, a Hani quote, fine print) was worse - "text on
  top of text, you added stuff I didn't ask. Don't add Hani. It's a real advertisement in a newspaper. The image
  of the product should be MUCH bigger." What works: white page with red bands top / bottom (no text in them), the
  store logo, ONE headline (his: "לגו? זה לגויים."), one sub-line, the product photo ~900 px filling the middle
  (Leonardo: "products fill the frame edge to edge, plain white background"), one price line, the branches.
  Nothing he didn't ask for. `_assets/haredit/ads/` (news.css + one html per ad, shot with
  `_assets/dorit/tarot/shoot.mjs ads/jobs.json`). Secular One has no ₪ - set it in Heebo. A white-background
  photo blends on white; `mix-blend-mode: multiply` on a coloured page or over another picture shows through.
- **Sounds that last through a moment** (the shower, a TV, a bed): start with the scene and end on the line that
  stops them (here "שיחכה") - never one short clip that ends on its own (his note: "we need to hear the water, then
  shut down after Hani said to").

## The stranger behind the camera - פסיכופת גינה at night (night-guy-reels, 2026-11-18)
He films these as if the stranger he talks to is holding the phone (POV, low angle, a city park / street at night).
Her lines are NOT a stand-in - they are the final voice (his ask: "real, not a mockup placeholder"):
- **ElevenLabs, Hebrew-native voices only** (his words: "only voice models working good with Hebrew"). The account's
  Hebrew women: **Danit** (`s0T0DT6EAPeX57MQpn3I`, natural Israeli, casual - the default) and Zina
  (`Tbj9UQjXon5RB9MPEyc2`, softer / breathy - the alternative). `eleven_v4`, `language_code he`, stability 0.3, a tag
  per line (`[casual, polite, a little guarded]`, `[hesitant, uneasy]`); transcribe every take (one Danit take said
  its line twice - drop those).
- **She sounds FAR and low-quality - a phone hearing someone a few metres away, never a microphone** (his notes on the
  first draft, 2026-11-18: "it doesn't sound realistic... very low, noisy a bit, it shouldn't be good quality, now it
  sounds like a microphone"). A clean TTS file + the editor's background setup still sounded like a mic. What he got
  instead: the far sound made INTO her file (the editor has no "far away" filter - that would be tool work), clean
  originals kept in Media - ffmpeg: highpass 280 x2, lowpass 3600 x2, +2 dB @1.2 kHz, -3 dB @3 kHz, compressor 3:1,
  `aecho=0.8:0.6:19|47|83:0.3|0.18|0.09` (street reflections), -6 dB, pink-noise hiss (amplitude 0.012, 200-5000 Hz)
  under the whole clip, 0.08 / 0.12 s fades, then levelled to -27 LUFS (`girl-*-far.wav`). Her row: natural, no
  cleaning, `tempo` 1.25, volume 0.6 (~8 dB under him). ElevenLabs' own `audio_effects` (cheap mic + street + city +
  distance) re-performs the line (a "כן?" came out twice) - not used.
- **Her lines need room, not a pause** - when his take has no gap for her answer, take HIS reaction word out of the
  voice only and let the picture run on under her (his "כן" after "שאלה?", his first "נכון"); a quiet far voice under
  his next words is masked (checked by transcribing a rough mix of the stems at the row volumes).
- **In the end he recorded her lines himself** (round 3: "the AI sounds too much AI - make it in the background, it's
  okay it will be quiet and you can't hear well, use a filter"): his phone recording (one ear only - picked the live
  channel, levelled), on her row with the LIVE `fx {filter: phone, room 0.35, roomSize 0.6}` at volume 0.4 (~10 dB
  under him) - no baked chain needed; the same delivery voice-changed to Danit (ElevenLabs STS) on a muted row to
  compare. No music bed on this character ("remove the bg music") - his park sound + the ambience row only.
- **What he finally picked (round 4, from 4 samples he heard first - "send me the voices before you do anything")**:
  HIS performance voice-changed to Danit (ElevenLabs STS on his own take - natural delivery, a woman's voice), soft and
  dark, NO room / echo ("it's an open park"), `tempo` 1.3 ("natural speaking fast"), ~20 dB under him ("people don't
  even have to understand what she says"). Live on her row: voice chain lowcut 250, presence -6, deess 0.6, comp 0,
  room 0, no fx; volume 0.5 on a -27 LUFS file. The phone filter + room of round 3 was "terrible".
- **His reaction words stay** (his round-2 note: "it's okay to overlap, don't remove... it's okay she'll be a bit quiet,
  he is the main thing"): she lands ON his words, quiet; never take his words out to make room for her.
- **The ending = cut dead in the middle of his last word, no poster** ("cut suddenly in the middle of the sentence, just
  before the last syllable of כיסא - after the כ and the ס"): find the syllable edge with a 5 ms spectral scan (the
  "ס" hiss = energy above 4.5 kHz over 200-1500 Hz; it ended 14.115 s, the vowel began 14.12 s), floor the frame so
  no vowel is heard, no voice handle past it, every row (music, park) ends on that frame with no fade, the subtitle
  shows the cut word ("הכי…").
- Under the whole video: a night-park ambience row (`_assets/night-guy/reels/park-night-a.mp3`, 30 s loop, volume 0.7).
- End card: the פסיכופת גינה poster (`_assets/night-guy/poster/` - the garden-gnome statue / gnome-hat versions,
  HTML + shoot.mjs, title in Rubik Wet Paint).
- **When she has to FEEL something (night-guy-gta, 2026-11-19 - "a bit nice to him, even laugh at the craziness")**:
  pure TTS works here, his pick from A/B samples = **Danit on `eleven_v4`** (stability 0.15, `language_code he`) with
  ElevenLabs audio tags per line: `[friendly, curious] כן?`, `[smiling, warm] כן, בטח.`, `[amused, a small laugh]`,
  `[bursts out laughing] [laughs] מה?!`, `[laughing, playful] דייי! [laughs] ...`. v3 laughs bigger but garbles more.
  Spell English words in Hebrew (ג׳י-טי-איי). v4 doubles a bare "כן..." into "כן, כן" on every seed - give it a
  lead-in ("אֶה... כֵּן."). Transcribe every take; level each line to -24 LUFS; same soft chain as above (tempo 1.2).
  Files: `_assets/night-guy/gta/girl-gta-{1..6}.wav`.
- **night-guy-gta after his takes (7 rounds, 2026-11-19) - start the next פסיכופת גינה here:** she talks OVER him, no pause
  kept for her ("she speaks short and fast, no need to hear her much"); she answers before he finishes the question's last
  word; her line never sits on a picture cut (the silence cut is off under each of her lines) nor on the jump between
  takes; her punchline line is glued to his answer (~0.1 s); a slow two-word line ("כן, בטח") = the words cut apart
  and put tight; quiet, most of all at the opening. The video opens on him looking around before he asks. The end is
  cut mid-word but the syllable before the cut is fully heard (the first cut was too early). This park is loud (~-37 dB):
  a p95-22 speech gate takes everything for speech - measure the floor first. A doubled "כן, כן" from the voice is fine
  ("we can change the text"). Her level: what I told him ("14 dB under, 9 in part 1") was never reconciled with the ~20 dB
  above - set it by his ear.
- **night-guy-dogs-2 (2026-11-30, published) - this replaces the cutting above:** he leaves room for her when he films, so
  **each take plays straight through and the only cuts are between takes** ("let him flow... he jumps, I think you tried to take out
  silences, no need"). My first cut (46 pieces, voice handles overlapping at each) was what "sounded strange". Her lines sit in his
  pauses. Her level: 15 dB under = "not heard enough"; I set ~5, he set it himself to ~12 under (row volume 0.263). An acted vowel
  ("אה…") = "just a strange sound" -> a word ("מה?"). "AI" in her line is written `AI` in Latin letters, stability 0.3 (אֵיי-אַיי came
  out "AA"). A "yes" that answers must FALL in pitch (`[confident, definite, matter-of-fact answer] כֵּן.`, cut out the first one);
  a rising one sounds like a question. **Fix, send, he listens - no recogniser / level checks first** (his words).
- **Before he films (night-guy-rain 2026-12-06, night-guy-laugh 2026-12-14 - "exactly like the last ones"):** the script -> `/api/new-from-script` (`like`: the last
  one; one sentence a row, his words untouched), her lines = Danit v4, stability 0.15, similarity 0.8, seeds 101 + 202, ONE request at a time, every take
  transcribed; then the rows `girl` (tempo 1.35, volume 0.263), park, hook at rough places + the post saved, her takes as one file to his Telegram. Worked code:
  `_assets/night-guy/laugh/voice.mjs` + `setup.py`. A tag that is itself a sentence (`[oh, I see, then curious]`) is READ ALOUD - tags are moods only; "אמא שלה" needs vowel marks.
- **night-guy-laugh, the cut (2026-12-14):** the rain builder with 5 takes straight through; he re-says the last sentence of nearly every take at the
  start of the next one -> end the earlier take before it (his rule: "take the later one"). Her line longer than his pause = close the pause inside HER line
  (two clips, "מה," + the rest) and end it as he starts to answer. Level: measure it in the exported file (~12 dB under him); `stems/girl.wav` does not
  follow a gain change. A subtitle that starts with Latin letters ("AI, מלא AI.") needs U+200F first or its punctuation flips. Builder: `_assets/night-guy/laugh/build.py`.
- **The Drop says "Invalid Credentials"** (`GET /api/drop` -> `error`): the studio holds an expired gcloud token for up to 40 min - a new project's Drop folder is
  silently not made and a pull brings nothing. Check `gcloud storage ls gs://boostmind-drop/<id>/` before telling him it is ready; make `<id>/.keep` / copy the takes with gcloud (check md5).
- **YouTube without `options.youtube.privacy: "public"` in the post goes up PRIVATE** - both parts did (publish log), while I
  reported "published". Save the option in the first pass, and read every platform's `note` before saying it is out.

## Series "zugiyut" - Noya, a guest on a podcast, an interviewer only heard (zugiyut-1, 2026-11-29, "really really good")
- The set's SOFA: he leans on his real cushion - that is the TOP of the backrest, so the set shows only the backrest's top
  edge, at his elbow's height (a set with the whole sofa = "she has to lean on the top, not the bottom"). The wall sign
  goes on the side his head is NOT. The microphone = its own cut-out image row right above the picture: the hands pass
  BEHIND it.
- The interviewer is very quiet and fast: ~11 dB under (measure her STEM x the row's volume against his voice's stem - the
  voice chain lifts her by ~6 dB, so file levels lie: 0.5 was too loud, 0.2 right), `pace` 1.65. Noya = podcast chain.
- **Her exaggerated reactions "worked really well" (his words) - the next video keeps the SAME voice, intonation and sound**: Danit
  `s0T0DT6EAPeX57MQpn3I`, `eleven_v4`, seed 11, `[smug, self-important, brisk]` stability .5 (row B: `[confident podcast host, full of
  herself, fast]` .35), each line = the start of a full sentence, only the line played, pace 1.65, row volume .2, gain levelled to
  zugiyut-1's items. zugiyut-2's maker: `_assets/zugiyut/z2/` (voice.mjs, levels.py, fill.mjs). "אמאלה" = written `אִמָאלֶה` (with a geresh
  it garbles); STT every CUT piece, not only the full take.
- The socials drop sits on the build-up he adds in the take ("אני חייבת להראות לך את זה" x2), not on the scripted place.
- Music for a women's podcast: NOT romantic / soft (piano + cello, guitar + strings = "terrible") - women power, full of
  herself: a luxury perfume commercial (`_assets/zugiyut/music/noya-power-1-perfume.mp3`; he turned it UP).
- **zugiyut-2 (2026-11-30), supersedes part 1's numbers where they differ:** no noise cleaning on Noya (`clean: off`, denoise false - he films with a
  good mic; RNNoise ate an acted whisper "ממש חווה את הכאב" and broke the sound), a very quiet acted line = its own voice piece with gain 2.4; the interviewer
  ~3-4 dB under Noya (row volume .46 - he raised her twice), `pace` 1.85, "wow" never followed by a gap, admiration never sounds like a question; a sentence that runs over two takes
  finishes in the FIRST take, and the interviewer's wait comes from the next one. A music file that fades out at its end = silence at the repeat: loop inside it.
- **THE EXPORT IGNORES `item.pace` (found 2026-11-30: "in the editor it's perfect but it comes out different")**: `pipeline/audio_render.py` `one()` never passes
  it, so every paced clip exports at x1 and cut short - zugiyut-1 went out that way. Until the Studio session fixes it: each paced clip = its own file at
  that speed (ffmpeg atempo, pitch kept) with no pace on the item (`_assets/zugiyut/z2` + `episodes/zugiyut-2/work/bake_pace.py`). After EVERY export check the
  voices in the file itself (match each line against its sound, fast vs slow), never only length / loudness / picture.

## Series "rina" - the dental receptionist, the patient only heard (rina-1, 2026-12-29)
He films Rina WAITING for the other side, then records the patient as short voice memos (`rec-*.m4a`, Drop folder "רינה"). His ask:
"play with the pace of the man's speech ... so that when I later change the whole project's pace, he gets it too".
- **Her takes run on - never a cut inside a wait, never a wait borrowed from another take** (round 2: "I waited for every line as needed,
  so don't take from other places, just continue the video"; each new take also opens on its wait). A wait longer than his line = the
  same clip simply running on at 1x, not a jump. A wait too short = they talk over each
  other and he goes a little faster. Short dips inside a wait are the keyboard taps, not speech - find word edges per 50 ms.
  **THE ONE ON SCREEN IS ALWAYS AT 1x - never `rate` her, not even in a silent wait** (his round 3, 2026-12-29: "never ever speed her
  up, she can't move at different paces"; I had played long waits at up to x2.5). In a dialogue her take is ONE clip running on, no cuts.
  Only two tools fit the off-screen voice: start his line earlier / later, and speed him up - never below 1x. A wait longer than
  his line stays a beat of silence: list those spots for Shlomi (he records a longer line or drops something). Cuts to take out
  silences (>= 0.3 s) = only inside a long speech of hers where nobody answers. Worked code: `episodes/rina-1/work/cut/build3.py`.
  Round 4 ("excellent version"): at a change of speaker on screen the off-screen man starts ~1 s before the one leaving finishes, so the next
  one is not shown waiting; only on his note may a line go a touch under 1x (`man.slow` .86) to reach her answer. No one-word subtitle that
  flashes by - join it to its sentence. Generated phone rings (ElevenLabs sfx) for the clinic = "terrible"; he brings his own.
  Round 5: she taps the desk ~0.4-0.7 s BEFORE many first words (a ~0.1 s burst as loud as speech) - a level meter takes the tap for the
  word and she answers late ("she must already answer here"). Start her on the word the transcript confirms, not on the first burst.
  A music bed that ends inside the video: loop back into its middle by its own period, never restart it from its ending.
- **Every turn starts ON the last word before it, both ways** (~0.14 s on the timeline, measured on the rendered rows). Touching at 0-0.04 s was
  "the whole dialogue is terrible - you don't make one start over the other". Where the script begs for it, a lot more: she calls "Rina!"
  as he says the name; "stuck?! on me?!" is said while he is still explaining.
- **He is background**: `far-near` setup, ~8 dB under her. His subtitles on their own upper line (y 1270, hers 1400) so both read at once.
- **His pace = the row's `tempo` (1.15, pitch kept)** - it multiplies the project's speed. Never `pace` on the clips or `own_pace` on
  the row: both ignore a later project speed. A second row (`man.fast`, 1.25) only for the lines that must fit a short wait.
- His memos differ by up to 14 dB: even them by item `gain`, measured on the rendered row. Then transcribe the row alone and the mix,
  at 1x and at a faster project speed.
- The face filter held the picture back: `tools/av_sync.py` said video `in` += 0.08. Worked code: `episodes/rina-1/work/cut/build2.py`.
- AI voices for the patient were rejected whole ("all bad") - he records him.
