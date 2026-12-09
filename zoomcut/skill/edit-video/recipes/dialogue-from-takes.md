# A dialogue sketch from his takes - characters filmed apart, one at a time (selfie)

The method that worked. On savta-1 (2026-11-11, Savta & Lola + Avraham the son heard only) he called it "an amazing
session ... it went completely good", the day after a terrible one. Read the "Dialogue projects" rules in SKILL.md first
(overlap, real life not a play, never show the selfie start/stop, ≥1 s shots, the sound follows who is seen). This file
is HOW to get there. A worked builder: `dialogue-from-takes.example.py` (savta-1's - copy it, change the lists).

## 0. Before the footage (the script arrives)
- The Reader script first ("prepare first the reader so I can print"): `scripts/<id>.txt` + a printable A4 PDF in
  Downloads (each character in its own colour, directions grey, an unheard character's lines written in as directions
  so he knows where to pause; English runs in `<bdi dir="ltr">`). Then the project (new-from-script) so the Reader lists it.
- Lay on the timeline only what you MADE - sets (one per place, his camera's angle: close selfie, phone low), the music
  options, a room bed (TV), the hook. **No text-to-speech stand-in** (his rule). Groups come from his takes.
- Music: OUR OWN beds (the character's essence; his last brief for this pair: "suspicious, like a cartoon") - several
  options, each its own row, the same loudness (`volume = 0.3·10^((ref-dB)/20)`), one playing, the rest muted (the row's
  own mute - he toggles it). Every bed a ≤40 s loop through `tools/music_loop.py`; a quiet spot at the join is fine only
  if the body has the same rests (measure 20 ms RMS of the body vs the seam).

## 1. The footage
- The Drop folder is the name HE typed on the phone - often not the project id (`gs://boostmind-drop/<his name>/`);
  list the bucket when the project's folder is empty; copy down with gsutil. Voice memos come as `rec-*.m4a`.
- For every take: ffprobe (length; his order = the folder's `drop.json` `order` - a Drop upload's `creation_time` is the
  upload, not the recording), a contact sheet (who, where - fridge / salon), and
  **word timings** (faster-whisper `_get_model`, `word_timestamps=True`; Lola's English: run `language="en"` too) PLUS a
  **loudness map** (RMS per 0.05 s): whisper's word starts drift up to 0.5 s; the dB map is the truth for edges and silences.
- Map the script onto the takes: **a line said twice = the LATER take** ("if some words are in a later version, take it
  from the later clip"); keep his improvised lines (they are better); a scripted line in no take = tell him who / which
  / where in one line (savta-1: "תזכרו את השיחה הזאתי" never filmed - the scene ended on the take's last line).

## 2. Cut-outs without an Analyze layout
- Analyze a HIDDEN copy (`episodes/_<id>-takes`: episode.json with `input_dir` = his folder, an empty project.json) through
  the studio (`POST /api/p/_<id>-takes/build {action: "analyze"}`), never the real project. It makes each take's
  `preview` / `fg` / `matte` / `audio`; re-run it when more takes land (only the new ones are made).
- Hard-link those files into the real project's same paths and `asset.add` the take assets (keep his `mark` / `note`);
  `node tools/mark_used.mjs <id>` after; an unused take gets a note ("earlier take of X - Y is in the video").

## 3. The build - FIRST `tools/fast_cut.py <project> plan.json` (SKILL.md "FAST CUT", 2026-11-25): the lines in
order (who, take, a, b), it cuts the silences, joins, overlaps the turns, builds the groups + the strip + the subtitles and
checks all of section 4. Write a builder script (below) only for what it doesn't do (off-screen voices, parallel talk,
a phone call, music).
(The older way - a script that writes ops - keep it in the scratchpad, rerun it each round while he hasn't touched the clips)
- One list of lines in order: `who, take, a, b (take seconds), set`, placed after the one before with `over` (seconds
  of WORD overlap: 0.1 at playback speed - his number since 2026-11-18, SKILL.md "THE OVERLAP"; word edges, not clip
  edges; more only for an interruption), or `with_=(back, s)` = at an earlier line's start + s (parallel
  talk, an off-screen voice dropped into a pause). `pieces` = a line cut into spans (silences ≥ 0.4 s out).
- Each piece = a group: video + its set + voice (+ subtitles), one `link`, same from/dur.
- An off-screen character (the son): its own voice row (group = his name, a little room on the voice, `tempo` 1.2 when
  he must fit a gap), its own subtitles row in a clearly different colour; never a picture.
- Background talk (Lola on the phone through Savta's opening): each phrase ONCE (repeats get noticed), spread evenly
  (~every 4 s), quiet (0.3) when unseen; some seen (whole clip, loud, `duck: -2` on the other's row), some only heard;
  start it after the hook line, not on frame 0; her "bye" lands on a word of the other's.
- The strip, computed: one seen line = that one; two at once = whoever starts a SENTENCE last; cut-aways on top; the
  other character over every cut between two pieces of one person; ≥ 1 s a shot (a short run joins the one before only
  if that one still has picture); the last second on whoever has the last word.
- Subtitles from the heard words (fix the mishears; per-take fixes for what whisper merges/splits - "לא, לא, לא," was
  "לא, לולה,"): a new subtitle at `.?!`, at a comma once it has 3 words, or at 4 words; a 1-2 word end joins the
  subtitle before it (no flashes). One subtitles row per character, each its colour / height, so parallel talk reads.
- **Keep what he set**: read the project first and carry every row's props (volumes, mutes, cut-out on/off, speed), his
  framing of a set (he fixes ONE clip's set - copy that box to every clip of that set: x, y, w AND h by the picture's proportions - an item.update box MERGES, so an old h stays and squashes the picture; frankfurt-flight 2026-11-27, three clips came out stretched), his texts. Before each rebuild
  read `work/history/log.jsonl` since your last rev: only notes / volumes / speed = safe; clip edits = targeted ops instead.

## 4. After every build - the checks (all must pass before you say "ready")
- no two clips overlap on one row; every group's clips have the same from/dur;
- **no strip frame points at a row with no clip** (that played as "broken and stuck");
- no shot < 1 s, no subtitle < 0.4 s; no clip starts > 0.3 s before its first word / ends > 0.2 s after its last;
- the one-line report: length, lines, cut-aways, what you couldn't do.

## What cost extra rounds on savta-1 (13 rounds of notes) - get these right in the FIRST cut
- **Turns back to back** -> he asked for overlap; then "more tango"; then "real life, not a play". (Superseded 2026-11-18:
  turns = 100 ms word-to-word overlap, SKILL.md "THE OVERLAP"; the old "0.7 s / 1.3 s" counted clip edges.) an off-screen voice laid over (tempo 1.2) - never a pause opened for anyone.
- **His selfie start / stop showed 4 times** (a head padded to fit a voice, a tail extended to close a gap, a take's
  first second, a pre-roll added to close a gap). Look at the frames of every head and tail you use; ≤ 0.3 s / ≤ 0.2 s.
- **The strip broke 3 times** (a frame pointing at a row with no clip = "stuck"; a 0.1 s flash; two of Lola's pieces in
  a row). Run the §4 checks after EVERY change, a one-op tweak too.
- **Background talk took 4 rounds** (all the way through -> start later -> no repeats -> spread evenly, some only heard).
  Do all of that the first time.
- **Joins he tightened again and again**: cut each clip to the measured word edge (dB, 25 ms steps), not whisper's times.
- **Mix**: the seen character's dip on the other was too strong (-6 -> -2); Avraham needed his own colour of subtitles.
- **A set's framing took 3 rounds** ("closer to the fridge") until he set one clip himself - offer that early: "set one,
  I'll copy it to all".
- **Subtitles**: mishears in the script's names ("לולה" heard as "לא לה" / "לא, לא") and words ("שתאכל היא") - compare the
  heard words to the script line and fix what differs; no 1-word flashes.
- **"A nostalgic filter"** meant only a light yellow wash (old TV), not grain / vignette: a full-frame shape row, warm
  yellow, opacity ~0.06. When a look is vague, start with the lightest, simplest version.

## 5. His rounds of notes
- `node tools/notes.mjs <id>` → fix every note → `... done <id> "<Hebrew: what changed>"` (earlier rounds' greens clear
  themselves). Reply to him in English, note by note, "F5".
- When he says he's testing ("don't export, don't test yourself") - no stills, no exports; build, check by numbers, hand over.
- Late rounds ("almost perfect, don't ruin it"): targeted ops on exactly the clips his note names (strip items, one
  group's from/in/dur, one clip's gain) - no rebuild; re-run the checks; a strip change must not expose a cut or a hole.
- A gap in one person's picture is never closed with more of the take's head / tail (he saw himself starting the
  recording - "just continue the video, don't add things; at most one finishes after the other"): move the next clip
  up, or let the other character cover it.
- A cut inside one person that can't be hidden feels like a jump - if he says so, put that silence back (cut fewer).
  Moving one line = move everything after it by the same frames (not the loops - they just end earlier).
- Every rule he states "in general" goes into SKILL.md the same turn, committed.

## A phone call - one character on screen, the caller full screen or in a small window (haredit-6, 2026-11-15)
Hani at the office + her mother calling from the ward, each filmed alone (his last word on it: "it's perfect now").
Worked builder: `call-from-takes.example.py` (the cut, the call, the strip, the window, the sounds, the checks; its
end = the targeted late-round fixes). What got it to "perfect" in 3 rounds - do these from the first cut:
- **Edges**: the PICTURE on the loud speech (peak -22 dB), walked out a little over soft sounds; a pause = a gap between
  loud runs at a word boundary - breaths (-37..-44 dB) are pause, cut them; never a cut that saves < 0.12 s (a tiny
  jump inside one take plays the picture off the sound). Never search for a "quiet first word" for the picture - it
  found noise and opened silence ("starts late").
- **His cut between two clips**: picture cut tight in the middle; the left clip's VOICE runs ~0.25 s past its picture,
  the right one's starts ~0.3 s before it, on two alternating voice rows (`voice`, `voice.2`) - every soft first word
  and last syllable is heard even when the picture edge is a little in (SKILL.md, his method).
- **Turns stick**: every turn overlaps ~0.6 s - in the call too.
- **The caller's voice is ONE voice per line**: a line she starts full screen = her room voice to its end, even while
  we already see the other; the phone / speaker filter only for a line wholly in the small window. The one on screen
  is never filtered. The ward beeps switch room <-> phone only where a line starts.
- **The small window** = its own rows (`pip.bg`, `pip.video`, `pip.frame`, `pip.tag`, group "<caller> בחלון קטן") -
  no character's rows, so the strip never hides them; its clips exist exactly where it shows, over the REAL listening
  face from the pauses he left in his call take (more listening from another pause of the same take if needed). Modes
  per line: whole line in the window / full screen / full then the window for her last words (the listener's face
  before the answer) / the window then full on her big moment ("יצחק! שטיי אויף!").
- **The caller's set from HIS camera**: a phone held low, looking up -> a low-angle set (ceiling, curtain track,
  monitor on its arm); her name as a pill on full screen and on the window, in the world's own way ("אמי מורתי פערל שתחי'").
- **Subtitles**: a row per character (her own colour) + a translation row for Yiddish, smaller, under hers; the two
  characters' subtitles never on screen together; none shorter than ~0.6 s - when an overlap squeezes one, move the
  other's start, don't flash it; plain spelling (Assistant draws vowel marks wrong).
- **Late rounds = targeted ops** (`cut(c0, c1, ...)` in the example): remove a stretch of the timeline -> everything
  after moves left, clips crossing it split into two groups (a new link) or shorten, notes and duration follow; then
  subtitles: a clip's end must never take its group's SUBTITLES with it (set each to the next one's start), and no
  0.1 s leftovers at a split. Check after each: the strip has picture everywhere, no overlaps on a row, no subtitle
  overlap / flash.
- **Round 4 (his last notes on haredit-6)**: the STRONGEST passage (the vort + her laugh) = one continuous clip, no
  silence cuts inside ("it's one of the strongest parts, it can't have jumps") - mark such a passage `keep` for its
  whole length from the first cut. Under the small window, ONE continuous listening moment (from the longest quiet pause
  of the call take), never two different ones joined ("she jumps between different waits"). A full-screen line of the
  caller is not cut to the window mid-sentence - stay on her to the end of the sentence, cut to the other on their first
  word. After merging clips, re-check the two voice rows (a merged voice can overlap the next one's pre-roll: move it to
  the free row, else end the earlier tail where the next begins).
- **"Jumps" he sees inside ONE clip** (haredit-6, the window over Hani): measure the export before touching the cut - a
  test export ONLY if he says so (no session exports, 2026-11-16 - else ask him to press "Test on my phone"), frame differences (gray 90x160) around his note: no jump inside the clip = the editor's preview
  stalling (two cut-out videos at once), the file is smooth; tell him to check it on "Test on my phone". **A voice
  glitch at a picture change**: the same take as two butted voice clips (split where the picture switched) clicks /
  repeats a few ms - one continuous voice clip per line (merge back-to-back clips of the same take whose source runs on).

## Principal Esther (esther-1, 2026-11-29) - the pauses ARE the joke
His words: "part of what is funny is her pauses, her head and hand moves and the noise of the keys - keep them; find a start
and an end, don't take the silences out of the middle". So every Esther take = one `whole: true` line (he marks the odd
silence to cut himself). Tighten only BETWEEN takes: skip the selfie second (~1.0 s: she leans back from the phone), end
~0.5 s after the last word / move; but some takes START with a wait that is acting (keys, the tissue) - keep it, and then
the take before ends right after its word so two waits never add up. A pause BEFORE AN ANSWER is not one of hers to keep (see the next section). A line he says again at the start of the next
file = a retake, the later one. Keys and fingers: the `quality` cut-out (hybrid kept blobs of the dark doorway). She walks in
through HIS real door (left of the frame): mirror the set so its door is on the same side (bg-esther-door-A-left, box x 0).
The Drop keeps files in the cloud until `POST /api/drop/pull {folder}` - an empty local folder is not "no footage".

> **2026-12-02 (geeks-2): the overlap is now A FEW MILLISECONDS** - "one after another, then pull each next clip a little under the earlier
> one". 0.25 s (below) was "still very much on top of each other". Measure each line ALONE on its rendered voice clips, soft sound
> counted (> -45 dB), and aim the turn at -0.01..-0.05 s; then transcribe every rendered line to be sure no ending was cut.

## THE TURNS ALWAYS OVERLAP - and it is MEASURED (esther-1, 2026-11-29: "every new video I have to ask for it again")
His words: "how to make a dialogue: the second one always starts talking over the first. Whether we see the first or the second
meanwhile is less critical, but the speech must overlap a little." "These are quick replicas - one starts before the other ends."
What went wrong on esther-1: (1) I put negative `over` numbers so her silent look played before each answer; (2) the
recogniser's word times are up to 0.5 s EARLY ("אז" 16.50 -> the voice 16.84), so even a planned overlap came out as a gap.
- `over` = 0.25 s at playback speed on every turn, both ways. Never negative, no beat before an answer, the laugh plays UNDER
  the answer. A lead / look before a first word goes under the other's last words. A gap only where he asks for one.
- Before fast_cut: move the first / last word of every line at a turn onto the voice (10 ms loudness: speech = within ~14 dB of the
  take's peaks; keys and breaths are not speech) in work/words/<take>.json. Cut the line's a / b to ~0.1-0.3 s around it.
- After the build: measure every turn from the project's own clips (mix each speaker, count the time both are above -27 dB):
  each must be 0.15-0.35 s. Not from the plan's numbers. The studio's stems can be stale until the editor is open.
- Two speakers at different levels: balance by the row volumes, measured on the project's audio (not on the phone files).
- A prop sound that is her melody (the keys): a row of keys-only stretches from her own takes under the other's lines.
- An AI set: look at it full size for impossible objects before using it (a door with its handle on the hinge side), and
  never mirror a picture with a clock or writing.

## Series: בין שני גיקים (Yotam + Ido's podcast, Between Two Geeks) - geeks-2, 2026-12-02
His own look from episode 1 (`Downloads\between-two-geeks.mp4`, June 2026 - made outside the studio): every character has
his OWN side of the room (library tag `between-two-geeks`: `geeks-set-yotam` = the English neon sign; `geeks-set-ido` = the
big Hebrew poster + the yellow-shirt cartoon), zoomed ~1.4 from the top so the signs sit above the heads. The intro (his
ask: "we need an intro"): the Geek & Prompty cartoon (`geeks-intro-prompty.mp4`, 5 s, its own sound) -> a 2.5 s title
card on `geeks-set-studio` with text layers "בין שני גיקים" / "הפודקאסט של יותם ועידו" / the episode's line (ep 1's card had
it baked: "פרק ראשון היום" - never reuse that file). Bed = Portal Lab Loop (his Suno track).
**Episode 2's takes (geeks-2, 2026-12-02)** - what the first cut needed:
- **The cut-out: `quality`, not hybrid.** His room has a black acoustic panel right behind the wig; hybrid's "head kept"
  kept a black spike over Yotam's head (and Ido's). Set the hidden copy's `matte_engine: "quality"` before Analyze.
- **Framing**: Yotam's picture lowered (`box y 230`, plan `characters.yotam.box`) so his neon sign sits ABOVE his head, as in
  ep 1; Ido's default framing already leaves his poster's words clear.
- **His reactions**: he records Yotam's lines with long listening stretches where Ido talks, and reacts in them ("הממ",
  "אוקיי", a head-scratch into "זה... חדשני", an improvised "אני קצת מבולבל") - his ask: "use them whenever, doesn't have to
  be much". Lay 3-4 of them as cut-aways over Ido's long speeches (every ~8-10 s), Yotam's voice under at 0.8-0.9, a subtitle
  only for words; one silent look straight into the line that cuts in ("רגע..." = the same take run earlier, one shot).
- **Retakes**: a speech he restarts in the next file = the later file ("if I started a sentence in the next clip, it will be
  the better one"); a line he re-recorded alone at the end ("the best one, isolated, the last one") wins over the same line
  inside a long take.
- **The intro inside a fast_cut**: build with no gap, then open the gap after the opening line in the ops (everything from
  the next line's first voice frame moves; the opening's last shot runs on to the cartoon; no strip item under the intro);
  the bed starts at the title card.
- **Quick exchanges** ("נטישה של מי?" / "של המאזינים." / "הסינתטיים?!"): voices still overlap; a shot under 1 s becomes an
  L/J-cut on the strip (the short one stays on screen into the next line, or comes in a little early) - only where even
  that can't reach 1 s, a 0.5 s beat.
- **His round of notes on geeks-2 (2026-12-02)**: Yotam at 1.2 speed, Ido at 1 (`pace` 1.2 on all of Yotam's clips - picture also
  `rate` 1.2, voices pitch-kept; built after fast_cut: each of his lines shrinks around its first word, everything after moves
  up by what his last word gained, so every turn keeps its measured timing). Voices: `voice {preset: "podcast", denoise: false}`
  ("did you use a noise filter? if not, good" - no noise filter; podcast EQ yes); Ido's phone sound is muffled at the source
  (almost nothing above 3 kHz, iPhone 64 kb/s) - `presence 4.5, box -3` on his rows. The video starts ON the first word ("start
  exactly from טוב, not before": plan `start 0`, line a = the loudness onset) and its subtitle shows from frame 0 with that word
  (the recogniser dropped "טוב"). **Turns: 0.2 s measured overlap was too much** ("sometimes you ran over and we don't get to
  hear the other, even near the end") - aim for touching to ~0.1 s (measured -0.02..-0.13), the scripted cut-in ("—") small too.
- **A CHARACTER'S OWN SPEED vs THE PROJECT'S (geeks-2 round 3, "everything is broken - Yotam doesn't finish sentences and Ido starts")**:
  he had set the PROJECT speed to 1.2 in the editor to try it, then asked "Yotam 1.2, Ido normal"; I added Yotam `pace` 1.2 on top
  and built the clips for 1.2 at project speed 1 - his voice played at pace/speed = 1 inside clips cut for 1.2, every sentence lost
  its end and Ido came in over him. Before any speed work: READ the project's `speed` (and the history log for his own changes)
  and set it to what the note means (a per-character speed = project 1 + that character's `pace`). The check that would have
  caught it: render each character's voice rows the way the export does (`layers_audio.track` per row) and transcribe every line -
  a line whose last words are missing = clips shorter than the voice. Run it after every speed / timing change.
- **ONE SPEAKER ON SCREEN AT A TIME, FULL SCREEN** (his correction, geeks-2 2026-12-02: "why did you put them side by side? only one
  talking, that's it - I only wanted you to sometimes show Yotam when Ido speaks long ... they take almost the whole screen, the
  subtitles are down"). I had read a passing "side by side" as a new layout and rebuilt the whole edit - wrong: a vague word never
  overturns the approved structure; ask or mock first. The layout: each on his own set, full frame (Yotam `box y 230` so his sign
  shows, `mirror: true` so "GEEK & PROMPTY" reads), the strip, Yotam's reactions as cut-aways; subtitles low (y 1400 / 1520).
  The intro starts on the frame his last word ends (loudness edge, not whisper's time). Mics - LOGICAL PLACEMENT (his correction, same day: "שים לב שהמיקרופון ממוקם בצורה הגיונית - it's completely opposite; ask the image
  model to imagine how it should look"): my centre mics pointed AWAY from the mouths. Each man's mic hangs on a boom arm from HIS OWN
  outer top edge (Yotam's from the left, Ido's from the right), sits beside / below his chin, the foam head pointing at his mouth;
  the arm runs off the screen. Made as Naomi's was: GPT Image edits a real frame (mics added "the way a real podcast studio
  places them", LOW) -> one mic recreated from that crop on white (LOW) -> cut out full-frame + mirrored = `media/geeks-mic-right.png`
  / `geeks-mic-left.png` (full-frame rows `ido.mic` box ~{x 560, y 500, w 650}, `yotam.mic` ~{x -165, y 730, w 650} - in each one's group, right above his picture). When a placement is
  spatial, mock it with the image model FIRST, then match it. Subtitles above the heads (y 650 / 790), not on the mics or the shirt.
- **QUIET PHONE TAKES CLIP WORD ENDS (longevity-1, 2026-12-09: "the end of ועשרים isn't heard", "אדם חופשי isn't heard")**:
  his speech at ~-30 dB - fast_cut's loudness map ends pieces before a soft last syllable. After every build, check each clip's
  end against the words (a word that starts before the clip end and ends after it) and drag that edge to the word's end + 0.1 s,
  everything after moving on (`episodes/longevity-1/work/plan/post_tails.mjs` - 20 clips there). **Move each voice / bg item by
  ITS OWN picture's shift (by `link`), never by its own start**: a J-cut voice starts before the lengthened clip's old end, so
  shifting by start left 20 voices 2-16 frames off their picture ("areas where the sound isn't synced"). After any shift, check
  per link that `in - from/30` is equal on the voice and its video item. A line he ends softly / acts
  ("היום אני אדם חופשי") = `whole` with b past the last word, before he reaches for the camera. A hold that runs into his next,
  left-out word gets capped before it (the rest of the question goes over the next take's listening face).
- **An off-screen AI interviewer vs his phone voice - measure, don't guess**: his rows with no chain were ~7 dB under the
  interviewer; the `podcast` setup lifts them ~9 dB (comp + makeup). Turn on "Keep the speech even" (`level: "speech"` - the
  takes differed 5 dB) and set the volume so the loudness AFTER each row's voice chain matches (run `tools/voice_chain.mjs` on
  the pieces, ebur128): longevity-1 = Gil 0.41 vs the host 0.46.

## An off-screen voice he records AFTER, in one run (yaniv-physio, 2026-12-09 - Tamir from the Zoom)
- fast_cut's `keep` does not hold a SILENT lead (his head nudges before the shout, a listening beat): give it its own line
  (a..b with no words = a silent clip) ending exactly where the next line's loudness starts, so the take runs on with no jump.
- Picked the takes by hand (the last of each)? Run fast_cut with `--keep-retakes` - its retake finder dropped lines the script
  repeats on purpose ("למה העליתם אותי לשיחה?" twice, "דורון לא מתעדף לי" twice).
- His voice memo for the other side (one fast run, he "didn't save place" - they talk over each other, the subtitles carry it):
  cut it into pieces at its phrases and place each on the timeline from the line it answers - a piece ENDS on the first word
  of the reply it causes ("יניב, אני צריך שתשתף מסך!" ends on "אל תצעק"), or STARTS on the word it answers; never two of his
  pieces on top of each other. Its own subtitles row (another colour, above the on-screen one's). Worked script:
  `episodes/yaniv-physio/work/plan/post.py`. A Zoom voice = the `laptop` setup + `speaker` filter on its row.
- **His notes on that first cut ("כל העריכה של הזום ממש ממש גרוע")**: a call he films as a rant over someone = CONTINUOUS -
  the on-screen rant TIGHT (fast_cut's normal pause cuts - `whole` there was "not rhythmic, not flowing", round 3), the caller
  ALL the time underneath, each memo piece right after the one before (a gap only where a piece must wait for its answer),
  QUIET and lo-fi (`fx.filter "phone"`, row ~0.5) - a background voice, not a second speaker. The call opens on a few
  seconds of his listening nods (not the take's start - he saw himself starting the recording), the ring starts several
  rings BEFORE he reacts, and a message arriving = a "tink" right before the line that reads it, with a short wait after
  the line that sends it (`hold`). Memo too short for the call? Tell him where the holes are and ask for more of the caller.
- Round 3 (same video): the caller's voice = `fx.filter "phone"` and NOTHING else - a `room` on it was heard as "echo - it
  should be an old microphone, like CapCut's LoFi". A scene he plays as one moment (the last scene, "הנה תמיר... עלה לזום") =
  `whole`, no cuts; a switch of angle mid-call waits for the end of the sentence and is tight.
- Round 5 (same video, 2026-12-09) - REPLACED by round 8 below: during the call, the on-screen person is ONE
  continuous clip per take, no cuts at all ("אני כזה מחכה קצת בין תגובות - זה יעזור לך בתקשורת ביניהם") - his waits
  between reactions are where the caller's lines land. The "joined" sound = only the FIRST chime of his file, used 3 times
  at a natural spacing in the lines before the call, the third right before the cut to the call, and the caller starts ~2 s
  after it. A line that runs on into "joining the call" = one clip, no cut. Holes left in the caller's voice = tell him
  where (in his clock = timeline ÷ speed) and give him short lines to record in the caller's voice.
- Round 6 (same video): an UNHEARD question from someone off screen ("אמרת משהו?" → "אה, לא, זה האקו"; "למי אני מקליט?"
  repeating their question) needs a beat of him LISTENING before his answer, "so they understand the question was cut".
  He leaves no silence there in the take. A silent beat from the take's head was REJECTED (round 8: "what is this take you
  added by mistake") - the head never looks like the moment; keep the take's own timing and say there is no pause to use. The line after it = `whole` from just after the last word before. fast_cut's loudness map clipped the
  soft first word ("אה,", "למי") when it wasn't. A one-good-take passage ("עשיתי את זה טייק אחד טוב") = `whole`.
  A second recording of the caller = its own asset; the pieces and subtitles carry their source (post.py `T2`).
- Round 7 ("אין סנכרון בדו שיח... תבנה לך רגע את התסריט ההגיוני וסדר את זה"): BEFORE placing the caller, write the call
  as ONE script: both people's lines in time order (print both subtitle rows sorted). Every caller line ENDS right before
  the on-screen line that answers it ("שתף מסך" -> "איך אני אשתף מסך?", the shout -> "אל תצעק", "דורון אמר לי" -> "לא מעניין
  אותי דורון"). A caller line nobody answers fills the gaps in between. The SHOUT = the louder recording (measure it), and it
  goes right before "why are you shouting". Join chimes: the caller starts WITH the last one, before the line that names him
  ("הנה תמיר הדפוק הזה"). Gaps left = a line for him to record, in the caller's voice, written for that gap.
- Round 8 (his words, FINAL for a call like this): "the Zoom = a nonstop stream of shouting and talking from both sides,
  with fast cuts, no pause for silence of either of them". The on-screen rant = fast_cut's normal pause cuts (no `whole`),
  the caller = sentence after sentence with no gap (`next`), split at sentence ends so they can move; only the lines the
  other answers wait for their place (`end` at the answer). The caller's voice = `speakerphone` (crushed, boxy - "more
  like it comes out of a computer"), row volume ~0.35, no `room`. Holes = tell him the length (his clock) + a line to record.
- Round 9 (his words): "Tamir at his normal pace, x1 - I talked fast anyway" -> the caller's row `own_pace: true` (a memo
  second = `speed` timeline seconds), and "don't cut his talk where you put it, let it flow - I recorded it flowing" -> the
  memo in as FEW long runs as the answers allow (here 3: the opening up to the shout; the second recording; the rest, its
  "דורון" landing on "לא מעניין אותי דורון"). At 1x a ~30 s memo fills a ~45 s call by itself.
  The side take where he freezes for a second at its start = start it on the shouting (his note).
- Round 10 ("אתה מתקן משהו דופק אלף דברים אחרים"): every rebuild re-runs fast_cut, so a plan change moves EVERYTHING after
  it. Before handing over, print the dialogue (both subtitle rows, his clock) and check every earlier note's spot again, not
  only the new ones. What broke here: `whole` on a take keeps its leading silence (start `a` on the first loud word) and its
  subtitle grouping came out wrong (rewrite them in subs_fix from the words); a silent beat from a take's head = "unrelated
  silence", rejected twice. "More LO-FI" than the strongest filter = a lo-fi COPY of the memo (ffmpeg: band 450-2800 Hz,
  8 kHz, acrusher 6 bits) into Media beside the original, the row on plain `phone`. An off-screen voice stops mid-sentence
  when he hangs up. A shout lands right before the line that reacts to it ("זה מקרין לי לתוך הלסת").
- Round 11-12 (his notes): a reaction in the PICTURE (grabbing his jaw) lands on the word that causes it - Tamir's "יניב!"
  starts as "לשיחה?" ends, on the writhe, and "אל תצעק" cuts in over the rest of the shout. Find the reaction with a frame
  strip (ffmpeg `fps=5,tile`), keep its silence in the picture (`keep`), and measure every word you anchor to (dB per 50 ms)
  - whisper put "אל תצעק" 0.37 s and "איך" 0.36 s early, which opened a gap he heard. A name the screen person answers
  ("דבר עם אייל") must be SAID by the caller first - reorder the memo's runs so it is. The shout = the LOUDEST recording he
  made (his third, 6 dB over the rest); a repeat of the shout's words in a later line = drop those words.
- Music to the end (his note: "the music swells at the end, no cut - fitted to the end of the music and the end of the
  video"): lay the music rows BACKWARD from the end - the last loop is the whole file, so its own ending is the video's
  ending (no fade_out); a loop = file length x speed (own pace - a loop sized at an older speed cuts the music every loop);
  `lift {db: 9, fade: 1.2, of: 'subs.<main>'}` swells it once the last line is over. An end card for a customer: slow
  enough to read every line, bigger small print; a QR in a video can't be scanned - the WhatsApp number with its icon.
- post.py-style scripts that shift clips relative to where they are (an L-cut: `from - XC`) are NOT re-runnable alone -
  always re-run the whole chain from fast_cut.
- Round 13 (his idea): the PHONE ON SCREEN during the video - the chat with the product, the voice note recording (timer,
  live wave), the answer popping, the recording that never stops through the Zoom - then the ending CONTINUES that chat
  (only what's new) instead of replaying it. Built as a transparent overlay: an HTML page driven by timeline seconds,
  rendered with omitBackground into picture mp4 + grey matte (ffv1) + VP9-alpha webm, one video asset with `matte` / `fg`
  on a `cutout: true` row (the editor plays fg, the export alphamerges the matte) - `rate 1/<speed it was mapped at>` keeps
  it on its moments. It grows to read the answer, hides when the story moves away, and ends at the exact size / place of
  the ending's zoomed phone, so the cut into the ending is a match cut. Push-to-talk start / stop sounds on its moments.
  The end music on ITS OWN ROW (louder, his volume) beats an automatic lift - he wants a knob.
  When the rev jumps between your runs, he is editing by hand: no rebuild - only your own layers / items, by ops.
  Correction (his words, same round: "why can't you do it once, then we can put it wherever?"): render the overlay ALONE
  at its own size (the phone only, ~620 x 1244) - its place / size is the item's `box`, his to drag; on / off = item cuts
  with short fades. A full-frame render with the moves baked in took ~10 min per position change. Sounds (his rule): an
  incoming WhatsApp message = WhatsApp's received sound, always; a sent one = the send pop (after the push-to-talk stop);
  his WhatsApp sounds pack is cut into the library (search "whatsapp"). The ending's call-to-action pops INSIDE the bottom
  strip (it grows a row) - never a card / dim over the poster.
  Stacking (same round): video rows composite as ONE run, each clip by its place in its row - a phone row right above the
  person's row came out BEHIND him in the editor, and `z` on it lifted it over the subtitles too. Fix with no tool change:
  a text row between them (here the hook) splits the run - person, hook, phone, subtitles. Size: the phone ~460 px wide
  with 42 px chat text (he: "not so big that it hides him, but readable"); the last second = a short full-frame render
  flying it from its box into the ending's phone ("I loved that it flew forward into the hand").
- "Tighten the cut" notes on joins that have no silence (< 0.1 s): the next line comes in ~5 frames early over the end of
  the last word, the left picture ends sooner, its voice runs on, everything after moves up (episodes' tighten.py, a ripple
  by ops - his hand edits move with it). Pinned (`pin: end`) items move by themselves when the duration changes - shifting
  them too sends them past the end: re-place the ending after.
- Round 14 (yaniv-physio, his notes 2026-12-09):
  - **Stop, THEN send.** A voice note sent = the push-to-talk STOP and then the send pop, ~0.35 s apart as heard (14 timeline
    frames at 1.35). He said "they're too close" at 0.12 s. Both short clicks were not heard under the voice and music, so
    the sounds are copies normalised to a -1 dB peak (`-loud`).
  - **Give the action its beat.** The send lands right after the line's last word ("...נוירולוגי."), then the answer's
    tink, then his reaction ("מה הוא שואל?"). Make room with a ripple: the next take's own silent head (+36 frames), its
    voice from where the last one ends (room tone, no hole). Never squeeze the send under a word.
  - **"Show again there was a reaction outside that got cut":** a visible jump cut inside one take. Take out the silence
    before the next word (0.3 s) and put the right part on the Close shot (the panel's Wide / Close values: zoom x1.2,
    y +0.1, background x1.2 + blur 4) as its own group. A jump of 0.3 s with no punch-in is not seen.
  - **"Let me finish the word":** a voice handle of the next clip can carry a click / breath over the last word. Start
    the next voice in the silence before its first word, and let the last clip's picture + voice run to the word's end.
  - **Into a full-frame ending:** no hard cut from the room to the hand. The ending starts ~10 frames early with a short
    fade-in (`fade_in` 0.25 on the video item), and its first 0.5 s are blurred and sharpen (baked into its render).
  - **Music laid backward from the end:** its file's last bar may start a new note ("feels cut off"). End the end-music
    row ~0.8 s before the video's end with a 0.35 s fade.
  - "Start a few ms earlier, so he doesn't start talking at once" = +0.4 s of the take's own silence before the first
    word (the whole timeline moves, by ops).
