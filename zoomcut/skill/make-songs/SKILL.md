---
name: make-songs
description: Make a song or a music clip in Shlomiverse Studio (c:\workspace\BoostMind\zoomcut) from an existing song plus Shlomi's own words - the backing without its singers, the words on screen in the Karaoke tool for recording, his (and his family's / friends') sung takes as editor layers with effects, a lyric-video look over a poster, an optional techno beat, credits. Use whenever he says new words for a song, parody, chorus with my words, karaoke, record a song, make it a song, music clip, lyric video, "זוט חני", or wants to sing over a track. Read together with the edit-video skill (the editor, its rules).
---

# make-songs - his words on a song, as a clip in the editor

> **PICTURES COST HALF - his rule, 2026-12-02** ("super important to cut in half - it has lots of impact on my expenses";
> still "good quality videos"). Before making ANY picture read the `openai-leonardo` skill -> "PICTURE COSTS": LOW for
> anything blurred / small / behind something / an options round / a mockup or concept; MEDIUM only for the final piece
> seen sharp (a face, words, an end card); never HIGH; references shrunk (512 px wide for a place / style, 768 for a face);
> the smallest size sharp where it lands; options = one LOW labelled sheet. **No Leonardo** - OpenAI GPT Image direct;
> videos = Seedance through Piko. Report the $ the tools print.

Born on "זוט חני" (2026-10-29, project `zot-hani-karaoke`): the chorus of a real song, his new words, 8 phone takes
(girls and boys), Hani's purple poster, a Techy-Tech credit. He called the editor "a powerful tool" - this skill is
how to use it for songs. **Reply in English; Hebrew only inside the video.** Everything goes into the editor as
LAYERS (his words: "put all as layers on the editor tool, don't create one file") - read the edit-video skill's
rules first (one editor, ops through the studio with the rev, never export on your own, check `GET /api/jobs` busy
before any heavy job, commit only your files).

## Everything you make goes into the editor's library - labelled, right away (his rule, 2026-11-02)
Any background, music, sound effect, picture, icon, emoji, sticker or clip you CREATE for a video goes into the asset
library (`zoomcut/library/`, the studio's Assets page) the moment it exists, with every label that matters - so nothing
is ever tagged in bulk again (his words: "so we won't get another time these things to tag").
- The makers do it themselves: `node tools/leonardo.mjs image|portrait|sfx|loop|video ... --about "<what it is, for
  which video>" --tags "<mood, place, use, character, style>" --project <id> [--kind background|picture|icon]`,
  `node tools/elevenlabs_music.mjs <out.mp3> <secs> "<prompt>" --about "..." --tags "..." --project <id>`.
- Anything else (a frame you cut, a sound you edited, a file from elsewhere): `node tools/library_add.mjs <file>
  --about "..." --tags "..." --project <id> [--kind ...]`.
- `--no-library` only for a throwaway test. Before you finish: `node tools/library_add.mjs --unlabelled` must be empty
  for what you made.
- Labels = what someone would search for later: what it shows / sounds like, the mood, the place, the character, the
  kind of video (Zoom call, rabbi monologue, news, trailer...), the series. Hebrew words welcome.

## What he means (each one cost a round)
- **"The chorus of the song with my words" = the ORIGINAL song**, its backing and tune. Never a new song from Eleven
  Music (I made four; he: "are you stupid? ... not you go and create new songs"). Eleven Music only when he asks for a
  new song.
- **Never make the original (real) singer sing new words** - no cloning / imitating her voice. The new words are
  sung by him and his people (or a stock library voice if he asks).
- **The words on screen = a lyric video, not karaoke**: "a word here, a word there, fade in, fade out... a cool video
  clip" (the `lyric` text style). The `karaoke` style (fill as sung) exists, but he found "karaoke" confusing.
- **His takes are already on the beat**: one WHOLE take per layer, never cut into lines ("each track is exactly on
  the pitch, no need to cut").
- **Don't change his voice**: no pitch correction / resynthesis (my WORLD tuning = "terrible", twice). Effects only:
  echo, room, light compression / de-ess, his speakerphone filter; quieter than you'd think; he wanted the boys
  louder than the girls.
- **The singers blend INTO the backing, like the original** (2026-10-29: "the original song, the singers are heard
  really weak... lower it, and we have many many singers"): measure the original's own balance (Demucs stems,
  ebur128 over the part: "זוט חני" vocal -13.2 vs backing -11.4 = 1.8 LU under) and set his voices to it or a bit
  lower (we landed on the voices together 3 LU under the music). **Four voices at most** (girls lead + double, boys
  lead + double); the other takes stay as muted layers. Measure AFTER the effects: an export's rendered tracks
  `work/layers/render/<layer>.<key>.track.f32` (48 kHz mono, before the layer's volume - add 20·log10(volume)).
- **He trims the clip himself** (a timeline note "שיתחיל מכאן", End here) - follow his marks, never undo them.

## The workflow
1. **The song.** His file (Downloads). Stems: `vocal-split\.venv\Scripts\python.exe -m demucs --two-stems=vocals -n
   htdemucs -o <out> <song.mp3>` (local, ~1 min) -> `vocals.wav` + `no_vocals.wav`. The backing = `no_vocals` cut to
   the part he wants with a few seconds of lead-in (`ffmpeg -ss <start> -t <len>`, fade out). Measure the tempo from
   the kick: `tools/song_beat.py` prints it (librosa's beat times were 2% off on "זוט חני" - 135 vs the real 138).
2. **Record.** The Karaoke tool (studio rail -> Karaoke, `public/karaoke`): choose the song (the part with the
   lead-in), **Add the words** (one line per row; Time the lines = tap Space as each line starts, or `[m:ss.cc]`
   before a line), they show big on screen while he records, pinned when there are many tracks. **Every take is
   copied to `Downloads\karaoke\<song>\<track>.wav`** (song-aligned, sample 0 = the song's start) - that's how you get
   them. His phone (the Drop, `Downloads\drop\<folder>`) sounded far better than his Yeti on the PC: the Yeti clipped
   (Windows input at 100) - the meter must stay out of the red; first check `peak` / clipped samples on any take.
   Clean = RNNoise in the Karaoke tool (in sync, measured).
3. **Takes -> layers.** `python tools/song_takes.py <project> <ref vocal> <ref at> <takes...>` (`--dry` first): each
   take's offset against what they sang along to (5 ms), girl / boy by pitch, its words (Whisper) - then one audio
   layer per WHOLE take with the live chain (natural voice, low cut, comp 0.4, de-ess, room 0.38, echo 0.6, clean
   mild). Tell him which lines nobody sang (the "זוט חני" takes stopped 8 s early - the clip ended there by his cut).
4. **Words on screen.** `python tools/song_words.py <project> <lead take> <its clip time> <lyrics.txt>` - Whisper's
   word times on the clearest vocal -> one `lyric` item per line (`" / "` = a row break, `*word*` = big pink accent),
   boxes alternating right / centre / left with flipped tilts. Then place each line where the picture is free (a
   face never covered) and vary sizes - stills to check (`render` -> the stills script in step 7).
5. **The look.** A poster / picture of the character as the background, gently alive: `anim` scale 1.04 -> 1.10
   over the clip, a slow sway (x +-14 px / 9 s, y +-8 px / 13 s), a 1.6% pulse on each beat. The font from the
   poster's own lettering: a brush-graffiti title = **Rubik Spray Paint** (`fonts/`, the studio's font list; free
   Google fonts with Hebrew in that family: Rubik Dirt, Wet Paint, Marker Hatch). Never gradients.
6. **Beat (optional, he liked it):** `python tools/song_beat.py <backing> <out.wav> --at <clip time of its second 0>
   --project <id>` - kick / hat / clap on the song's grid, a "ביט טכנו" layer at ~6 dB under the music.
7. **Credits / notes as designed pictures** (HTML + headless Chrome -> transparent PNG at 2x, one image layer each):
   for a Haredi character - deep navy, a gold double frame, diamond corners, Frank Ruhl Libre; "בס״ד" small in the top
   corner; the credit opens big over the picture (~1.5 s) and glides into a corner (image `anim` x / y / scale /
   opacity); a women's-voices note when women sing ("קולות הנשים בשיר – קול ממוחשב (AI) · בהיתר ובהסכמת הרבנים" - his
   wording, 2026-10-29). A plain pink pill was "terrible" - design it.
8. **Check before he hears it:** stills of the opening, a busy line and the end through the export's own composition
   (bundle `render/src/index.ts`, `renderStill` the `Layers` composition with `{project, urls, mode: 'full'}`);
   the stems' loudness (`work/public/layers/stems/*.wav`, ebur128: lead vocal ~4-5 dB under the music, the beat ~6).
   He listens in the editor - never export unless he says "send".
9. **Send** = his word only: `POST /api/ep/<id>/export {send: ["telegram"]}` when `busy` is empty (and after any
   change you made - a sound swapped during an export is NOT in it; export again).

## What failed (don't repeat)
- New songs from Eleven Music when he meant his chorus; TTS + WORLD "singing" on the original melody (robotic, he:
  "terrible"); the ElevenLabs voice changer on a synthetic sung guide (garbled words, lost the tune - it works only on
  a REAL sung take); WORLD pitch-tuning his real takes; cutting takes into line pieces; a karaoke wipe when he
  wanted a lyric video; Assistant font (not "cool enough"); a pink pill credit; librosa's tempo.

## Tools (all in zoomcut/tools, numpy + ffmpeg + the studio's API)
- `song_takes.py` - takes -> whole-take layers (offset, girl / boy, words).
- `song_words.py` - lyrics -> timed `lyric` items.
- `song_beat.py` - the song's tempo / first beat -> a techno beat (+ layer).
- `organ_songs/maohav_play.py` - **a song played WELL on a keyboard, for him to sing on** (the teacher herself, the organ-teacher
  sequel, 2026-12-13): a two-hand arrangement written from his karaoke file. How: Demucs `htdemucs_6s` on the karaoke ->
  tempo from the drums, a chord per bar from the bass + chroma, the song's own opening theme from the `guitar` stem (CREPE),
  the gaps between the words from the karaoke's screen -> fills ONLY in those gaps. One performance, three sounds (grand + strings /
  organ / with drums + bass); `--key N` moves it to his voice. Check: chroma per half bar against the karaoke (0.8-0.97 = right).
  The grand = Salamander (CC BY 3.0, 1.2 GB, models/organ/piano/salamander.sf2 - from freepats.zenvoid.org, git-ignored).
- `organ_songs/yafa_play.py` - a sung melody played on the keyboard, measured from the singer's own performance (the Brel
  lesson, 2026-12-14). **Melody rhythm: never from Whisper's word times** (they put "יפה" a whole beat early and he
  heard it). Read each syllable's start off the separated voice drawn over the beat grid (spectrogram + loudness), draw
  my notes over the sung pitch to check, and before sending hear-check it as a mix: the singer's voice stem on my track.
- `organ.py` - **a keyboard (אורגנית) that plays along with HIS sung melody** - the organ-teacher-and-the-kid video
  (his ask, 2026-12-11). `python tools/organ.py <take> <out> [--project <id> --at <timeline s of the take's 0>]`:
  CREPE pitch (`crepe_pitch.py`, torchcrepe's net, weights fetched into models/organ/ on first run, torch only) ->
  notes split at syllables -> his tuning taken out (he sings ~35 cents flat) -> snapped to the key -> organ /
  each key held to the next -> real sounds (FluidSynth 2.6.3 + GeneralUser GS, fetched into models/organ/ by
  itself, his OK 2026-12-11; `--sound organ,piano` default, `all`, or synth-organ / synth-keys with no download)
  + a 1-chord-per-bar left hand. Two versions: `clean` and `kid` (late, wrong neighbour key fixed or
  kept, a missed note; `--kid 0..1`, `--seed`). `events_kid.json` lists every mistake - move one to the word he wants,
  then `--render events_kid.json`. Also `.mid`. He plays NOTHING on set - the keyboard is all ours; his voice take
  must be clean. Checked: "twinkle" exact (14/14); YIN and CREPE agree within 0.2 st on his take; FluidSynth onsets
  within 3 ms. **His voice is never touched** (his words, 2026-12-11) - only the keyboard is added, as its own layer.
  **A known song: `--song tools/organ_songs/<song>.txt`** - the chords as on tab4u, each on its word ('מול:Fm');
  Whisper finds the words in the take, the key he sang in is found by itself (scale fit x2 + chord fit), the left
  hand plays the full chords. The video's song: מאוהב בגשם (עופר לוי) - he sang it in F#m (the song's last-chorus
  key), ~25 cents flat. Tests: Downloads/organ-teacher/test-3 (song mode), test-2 (the 10 sounds).
  **The real video = his range notes** (his plan, 2026-12-11): he records the whole video, then Shift+drags on the ruler
  over each stretch that needs the keyboard and writes "אורגנית" (or ניגון / ליווי). Then
  `python tools/organ.py --project <id> --notes --song tools/organ_songs/<song>.txt [--sound organ] [--layer kid]` -
  his voice under each note (the take's own audio) -> a layer exactly there -> the note answered. Before running it:
  transcribe what he sang in those stretches and add THOSE lines' chords (tab4u, chord on its word) to the song file -
  a word not in the file gets no chord (the first one falls back to the first note; none at all = guessed chords).
  Tested on a hidden project at speed 1.2 (2026-12-11): positions exact, the note answered.
- `elevenlabs.mjs` (choir, voice changer on HIS takes), `elevenlabs_music.mjs` (new instrumental beds only).
- Text styles `lyric` / `karaoke` - `skill/edit-video/layers.md`.
