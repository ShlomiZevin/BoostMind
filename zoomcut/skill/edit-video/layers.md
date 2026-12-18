# Layers - the project format every video uses (`project.json`)

A video is **one file of layers**: `episodes/<id>/project.json`. The editor (http://localhost:4747) shows every layer
as a lane with its own controls; the export draws exactly the same layers. To make or change a video you **fill
layers** - you never change the tool (render/, pipeline/) to get a look. If a look is missing, that's tool work:
add it once, generically (a new style in `render/src/layers/styles.tsx`, documented here), on its own, tested.

Checked by `render/src/layers/ops.js validate()` on every write; the studio refuses a project that breaks it.
`GET /api/schema` returns this file.

## The file

```jsonc
{
  "format": "sketch-studio/1",
  "title": "סנכרון אסטרטגי | עדכון לגלעד",
  "canvas": { "w": 1080, "h": 1920, "fps": 30, "color": "#0b0b0b" },
  "duration": 5647,            // frames at 1x
  "speed": 1.25,               // the whole video, every layer together (0.25-4; voices keep their pitch)
  "assets": { "<id>": { ... } },   // every file the layers use - the Media tab
  "layers": [ ... ],           // BOTTOM to TOP
  "script": [ ... ],           // optional: the lines (the Script tab), written by a builder
  "builder": { ... },          // optional: who builds the items (zoom / solo) and its actions
  "characters": ["amir", ...], // who is in it - character ids (the Characters page - the Shlomiverse's database; SKILL.md)
  "rev": 12                    // bumped on every write
}
```

**Units.** `from` and `dur` are **frames at 1x** (audio items may use fractions). Everything else in time is
**seconds**: `in` (where in the source the item starts), fades, keyframe times. Positions are **canvas pixels**.

## Assets

```jsonc
"amir_7daad2": { "kind": "video", "src": "work/public/clips/amir_7daad2.mp4", "w": 720, "h": 1280, "duration": 110.7,
                 "preview": "work/public/clips/amir_7daad2.preview.mp4",   // light copy the editor plays
                 "fg": "work/public/clips/amir_7daad2_fg.webm",            // the person on transparency (cut-out, editor)
                 "matte": "work/matte/amir_7daad2.mkv",                    // the cut-out mask (export)
                 "audio": "work/audio/amir_7daad2.wav",                    // its sound, 48 kHz mono
                 "framing": { "cx": 0.506, "top": 0.311 } },               // head position (fit "face")
"bg.gilad-office.jpg": { "kind": "image", "src": "backgrounds/gilad-office.jpg", "w": 1536, "h": 1024 },
"s.whoosh.mp3": { "kind": "audio", "src": "media/whoosh.mp3", "duration": 1.2 },
"font.assistant": { "kind": "font", "src": "../../fonts/Assistant.ttf", "family": "zc-assistant" }
```
`src` is relative to the project folder. Add a file: `POST /api/p/<id>/assets?name=<file>` (raw body) - it lands in
`media/`, is measured and gets an id (`m.` picture, `s.` sound, `v.` video, `font.`).
**His marks on a file** (2026-10-23): Media opens any file big (a video / sound plays whole with its sound - served by
`GET /api/p/<id>/asset?a=<asset id>`, wherever the file lives); there he marks it `"mark": "use" | "skip"` and writes
a `"note"` ("the first part from this take, the ending from the other") - on the asset, undoable (`asset.add` with the
same id), kept through rebuilds (project.py merge). **Read them before choosing or changing takes**: a `skip` take is
not used, a `use` take wins over its twin, and the note says which part - follow it, and tell him if it can't be done.

## Layers

```jsonc
{ "id": "gilad.picture", "kind": "video", "name": "Picture", "group": "גלעד",
  "hidden": false, "muted": false, "locked": false,
  "owner": "builder",          // its items come from the builder (see Builders); absent = yours alone
  "props": { ... },            // the layer's settings; every item inherits them and can override any
  "items": [ { "id": "p0", "from": 0, "dur": 78, ... } ] }
```
`group` gathers lanes in the editor (one per character: Picture, Background, Name tag, Voice). Layer order is the
drawing order. Items of a layer are drawn in order; `z` (an integer) lifts an item above the others **of the
neighbouring video layers** (a floating small tile).

Every item: `id`, `from`, `dur`, optional `hidden`, `opacity` (0-1), `fade_in` / `fade_out` (s),
`anim` (keyframes, below), `pin` (below), `ref` / `user` (builders).

### video - footage in a window
- item: `asset`, `in` (s), `box {x, y, w, h}` (the window), `rate` (clip speed, default 1), `z`.
- props (item can override): `fit` - `cover` (fill, centred) | `face` (fill, head near the top - uses the
  asset's `framing`; `head` = where the head top lands, fraction of the box height, default 0.09) | `contain`;
  `zoom` (>= 1 for cover/face), `x` / `y` (nudge, fraction of the box), `look {saturate, contrast, brightness}`,
  `radius` (rounded corners), `cutout` (true: the person on the backdrop - needs the asset's `matte` / `fg`).
- Cut-out, live: `matte_cut` 0..254 (edge cleanup), `keep {below}` (the real desk below that fraction of the take's
  height stays in front; asset `keep_static` = the desk objects), `side_ramp` (the sides fade when the picture is
  narrower than the frame - a one-camera person, never grid tiles). The asset's `matte` is the raw matte.
  **A take with uneven frame timing** (a phone that drops frames: ffprobe r_frame_rate 30, avg_frame_rate 29.96) gets a
  steady 30 fps copy under a cut-out (`work/steady/`, made once by export_layers.steady_take - the whole take through
  fps=30, the way its cut-out was made). Seeking the uneven file put the picture 1-2 frames off its cut-out after a dropped
  frame: the cut-out lagged his moves - a white glow / "a shadow following him" in the export only, some clips only
  (vova-hr-1, 2026-11-25). The editor never had it: its cut-out copy carries picture and alpha in one file.
- `mirror` (true; layer or item - Inspector "Mirror (flip left ↔ right)", 2026-10-25): the take's picture flips left
  <-> right (with its matte and kept desk) and so does its framing, so he stays in the same place; the set behind him
  and every text never flip. For a book / sign he holds up to the front camera that reads backwards. Live + export.
- `eyes` (true / false; default true when the take has it): **eye contact** - the corrected copy of the same frames,
  switched live. The asset's `eyes_src` / `eyes` / `eyes_fg` / `eyes_engine` (nvidia | v6 | capcut) are made by the
  builder action `{action: "eyes", mode: "nvidia" | "neural", strength, dy, nudge, assets: [...], files: {asset:
  "asset:<id>"}}` (a job, minutes; "files" = his own CapCut export of that take). The export reads `eyes_src`.
- Consecutive items continuing the same take play as one clip (no reload at a cut); only the window moves.
- Dragging an item's edge in the editor pulls back the original footage - so an item ALWAYS points at the whole
  take (`asset` = the take, `in` = where the piece starts), never at a file cut down to the piece. A builder's items:
  the drag goes to the builder (Zoom: a line fix; one camera: a re-cut of the take) so voice and subtitles follow.

### backdrop - the photo behind a cut-out person
- no items; props `target` (a video layer id), `asset` (an image), `x`, `y` (pan, -0.5..0.5), `zoom` (0.3..).
- Drawn inside every item of the target, behind the person; never an empty edge (zoom < 1 stops at "covers").

### image - a picture
- item: `asset`, `box {x, y, w, h?, anchor?}` (h from the picture's proportions when missing; `anchor: "c"` =
  x / y are its centre), `radius`, fades, `anim`. Live looks (item or layer): `blur` (px), `brightness`, `saturate` - a set
  behind a person: blur 2.2, brightness 0.96, saturate 0.95; drag it on the video to pan.

### text - words on the video
- item: `text` (`\n` = new line; `{clock}` = a running mm:ss from `clock_start` s), `box {x, y, w?, anchor}`.
  anchor: `tl` (default) `t` `c` `b` `tr` `br` `bl` - `t` / `c` / `b` centre on x, `w` = the wrapping width.
- props / item: `style` and its knobs:
  - `pov` - a box with the text (the TikTok hook / a label): `theme` light | dark | gold, `opacity`, `size`, `font`.
  - `plain` - just the letters: `size`, `color`, `weight`, `font`, `align`, `dir`, `stroke`, `strokeColor`, `lineHeight`,
    `letterSpacing`, `glow` (a colour: a soft light around the letters).
  - `tag` - a call name tag with a microphone: `size` (32 big, 26 small).
  - `toast` - a notice box with an icon: `size`, `icon` ("none" to drop it).
  - `pill` - a solid pill (the red "removed" stamp, a button): `bg`, `color`, `size`, `radius`.
  - `karaoke` (2026-10-29, the "זוט חני" karaoke clip) - a sing-along line: each word fills with `fill` while it's
    sung (right to left), the sung word pops, the line rises in and fades out at the item's ends, `next` (the line after
    it) waits dimmed under it. item: `text` (`\n` = its own row break), `words` [[a, b], ...] = when each word is sung,
    seconds since the item began, counted across rows; knobs `size` (84), `color`, `fill` (#ff2d95), `stroke` (9),
    `strokeColor`, `nextSize` (0.58), `font`, `weight`. One item per line, back to back. Word times for a known song:
    the original vocal stem (Demucs) - Whisper word spans snapped to where the singer actually sings.
  - `lyric` (2026-10-29 - he wanted "a word here, a word there, fade in, fade out... a cool video clip, not a regular
    karaoke") - a lyric-video line: each word pops in when it's sung (big + blurred -> sharp, a small random tilt) and
    stays; the line drifts up and fades out at the item's end. `text` rows by `\n`, `*word*` / `*a run*` = accent
    (`fill` colour, `accent` x size); `words` like karaoke (counted without the *); knobs `size` (96), `color`, `fill`
    (#ff3ea5), `accent` (1.35), `stroke` (8), `strokeColor`, `tilt` (deg, rows alternate), `align` center | right |
    left. Vary each line's box / align / tilt so the words land in different places.
- `font` is a font asset id (`font.assistant`); none = the UI font.

### subtitles
- item: `text`, `who` (shown first: "אמיר: ..."), `box` (anchor `b` = y is the bottom edge), `side: true` (said on
  the side: amber, sits above the main one), `compact` + `size` (a narrow tile).
- props: `style` - `zoom` (dark box, name first) | `outline` (big outlined words) | `solo` (outlined, one camera; `bg`: a see-through plate behind the words, e.g. `rgba(0,0,0,0.45)` - item or layer), `size`, `color`, `label` (false =
  no name). Items on screen at once with the same box stack in one column.

### shape - rectangles (borders, highlights, flashes)
- item: `box` ({x, y, w, h} - the top-left corner); props / item: `fill`, `stroke`, `width`, `radius`, `shadow` (a CSS box-shadow - a glow or a drop shadow, e.g. the signal-lost error box).

### audio - a sound track
- item: `asset` (a sound, or a video whose sound to use), `in` (s), `from`, `dur`, `gain`, `fade_in` (default
  0.012 s), `fade_out` (s), `soften` (a shouted line made easier on the ear).
- props: `volume` (0-2, live), `clean` - `off` | `mild` | `strong` | `nn` (RNNoise, the neural noise filter),
  `presence` (dB at 2.8 kHz - clarity), `level: "speech"` (even out each source by its speech level, measured on the
  pieces used). Layer `muted` / `hidden` silence it.
- `voice` - the voice chain he knows from the one-camera editor: `{preset: natural | podcast | news | radio | warm |
  bright | hall | stage | raw, boost, lowcut, warmth, box, presence, deess, comp, room, roomSize, pa}`
  (render/ui/sound.ts) - live in the editor, the same code renders it in the export (pipeline/voice_chain.py). An
  anchor with AC / fan hum: `voice.preset "news"` + `clean "nn"` (he called it perfect).
- `fx` (item or layer) - live sound effects: `{filter: phone | speakerphone | speaker | thought | echo | muffled | robot | far,
  echo 0..2, robot 0..1 (the robot filter's strength, unset = 0.75; Inspector "Robot strength" - his ask on feiglin-agent-1,
  2026-12-08: "the mechanic filter a bit lower"), pitch (semitones, timing kept), room 0..1, roomSize (s), level (dB)}`; item `rate` = tape speed (pitch follows); item `duck: dB` dips the voice while
  it plays (`duck_layers` [ids] to dip others); layer `lift {db, fade, of (default "subs"), after}` rises after the last
  item of `of` ends (the music up at the end card).
- `own_pace` (true; Inspector "Keep its own pace", 2026-10-25): the layer is NOT sped up with the project - music he
  wants at its real tempo while the video runs at 1.15×. Live: it plays at its own rate on the sped timeline; export:
  pipeline/layers_audio._own_pace renders it in real time and pre-stretches it so the export's speed-up lands it back on
  its own tempo (measured 1.00× vs 1.15×). Items still sit where they are on the timeline. Its clip panel then has no
  "Speed: Project N×" row (it isn't at the project's speed - 2026-12-03, haredit-8 showed speed twice); its speed is the
  row's "Its speed" at the panel's end (a clip with its own group pace still shows its row).
- `tempo` (0.5-2, layer; Inspector: the row's window (Row) - "Extra speed (pitch kept)" / with own_pace "Its speed",
  2026-11-06 - first ask: a music bed at 1.2× under a fast-talking character): the row's OWN speed, pitch kept, on top
  of the project's (`speed` 1.15 x `tempo` 1.2 = the music at 1.38×) or alone with `own_pace` (exactly 1.2× of the
  song). An item then takes `rate` x `tempo` seconds of its source per timeline second (`in` stays in the source's
  seconds; split / trim count the tempo - clock.js `tempoOf`); the pitch follows only the item's `rate`. Live: ONE
  pitch-kept copy at the two speeds together (`/pm-tempo?s=` 0.25-4, ffmpeg atempo) played from memory
  (AudioTrack.tsx); export: the row's sources stretched by `tempo` (layers_audio `stretched`, the same atempo) with
  each item's `in / tempo` there, through the same graph (audio_render.py) - then the project's speed-up / own_pace
  as before. Measured on a copy of haredit-4: 1.26 / 1.20 / 0.84 s of the song per second in the editor and the
  export alike. Set when the slider is let go (each value = one copy the studio makes).
- **The clip wins over its row** (his rule, 2026-11-03 - layergraph.ts `soundOf`): an item may carry its own `clean`,
  `voice` (`false` = no voice chain for this clip), `presence`, `level` and `fx`; each replaces the row's for that clip
  (`fx` key by key - `filter: ""`, `pitch: 0`, `room: 0` mean "none here"), the rest comes from the row. Only loudness
  adds up (row `volume` x item `gain`). A clip with its own voice / clarity gets its own chain; its own `clean` plays that
  cleaning's file of the same take (every variant is made up front). Row and item fx no longer stack.
- **Sound setups** (render/src/layers/setups.js): `props.setup` / item `setup` = `{id, by?}` - only a label of which setup
  made these values (`by: "session"` = a session put it); the values themselves are the ordinary fields above. Apply one
  with `node tools/setup_apply.mjs <project> <layer> [item] <setup>` (`--list` for all; his saved ones included).
- **Builders write raw content + these fields; they never bake a setting into a file.**
- **All of it is live** in the editor and rendered by the same graph in the export (render/ui/layergraph.ts,
  tools/audio_layers.mjs). Only a NEW sound file is prepared (cleaning variants, levels) - in the background.
- One loudness gain for the whole video to -14 LUFS, a limiter for the rare peak - the level never rides.
- **How the editor plays sound (2026-10-27):** every file decoded once into memory - at the project's speed, pitch kept
  (the studio's `/pm-tempo`, ffmpeg atempo, cached in `work/public/layers/tempo/`) - and every clip scheduled on the
  audio clock from Play / a jump on the bar / an edit. The SOUND is the clock: the picture skips ahead to it when the
  computer is slow (LayersEditor), never the sound after the picture. One limiter on the sum (no crackle). The export
  never runs this (it renders the same graph offline). A session checking sound: the live preview is now trustworthy.

### effect - film effects on everything below
- One effect layer = one filter: props `filter` = `grade` (movie colour) | `dark` | `vignette` | `grain` | `zoom`
  (slow zoom in) | `drift` (handheld) | `ghost` (trail; `ghost_lag` s) | `flicker` | `glitch` (a digital screen breaking up: RGB split, torn bands, static lines - short items on jump cuts; the plan per frame is effect_curve.js glitchPlan, the export applies the same plan) | `pixel` (Pixelate: square blocks, 4 + 76 x amount px at 1080 wide - the signal-lost ending; effect_curve.js pixelBlock, editor = an SVG filter, export film_fx._pixel, the same pixels: `node tools/effects_parity.mjs <png> signal`) | `hits` | `black`, `amount`
  (0-1), optional `center [x, y]`.
- Items = when it plays; it fades in / out at the item's ends (`fade_in` default 1.5 s, `fade_out` 0.6 s). A `hits`
  item is an impact at its start (`kick`, `shake`, `flash`); a `black` item is black.
- **All effect layers act together, as one, on every layer BELOW the top-most effect layer**; layers above it (texts,
  subtitles) stay clean. Put effects right above the pictures. He likes them moderate ("cinematic, not overdone").
- Editor and export use the same curve (render/src/layers/effect_curve.js; pipeline/film_fx.py).

### Animation
`anim: {"opacity": [[t, v], ...], "scale": [...], "x": [...], "y": [...]}` - t = seconds from the item's start,
linear between keys, held at the ends. Text / image / shape items.

### Dialogue - a group of rows per character + "What we see" (2026-11-09, plans/dialogue-editing.md)
Characters filmed alone, woven into a conversation and cut like a film (hear the next one before we see them, still
hear the last one after the picture moved on). Live like everything else - his drag IS the edit, nothing rebuilds.
- **Every element is a row he sees** (his words, 2026-11-09: "everything is on a layer, what you see is what you get - a
  person can have a person, a sound, and background, and also maybe images on top of it"; a background hidden inside
  the clip was rejected). A **group per character** (`group` = the character's name), never a row per clip:
  - its `video` row (`<c>.video`, cut-out, every clip pointing at the WHOLE take);
  - its **background row** right under it (`<c>.bg`, "רקע"): an `image` row - or a `video` row for a moving
    background - one item per clip with the clip's `link`, canvas pixels like any picture (`props` blur / brightness /
    saturate = the set look, `{blur: 6, brightness: 0.96, saturate: 0.95}`). He picks it on the timeline or on the
    picture (outside the person) and replaces / moves / blurs it like any picture;
  - its voice row(s) (audio) - its other sounds too (chewing, a whisper: on the voice row, the clip carrying its own
    `voice` / `clean` / `level` / `gain`, so one row shows everything the character says or does);
  - any picture / text of its own (a hat, a name tag): a row in the group, above the clips.
  A clip, its background and its voice pieces share a `link`; each subtitle carries the link of the voice under it.
- **"What we see"**: ONE `view` layer, items `{id, from, dur, show: "<video layer id>"}`, back to back, no gaps. Where
  the strip has an item, only the character it names is drawn (its video row and every drawn row of its group - the
  background, its pictures); every other layer (texts, subtitles, stickers, effects, rows of no character) as usual. Where the strip says nothing, every row
  draws as before. A row's clips have HANDLES (more of the take before / after the line, inside the safe margins -
  never the recording's first 0.7 s / last 0.45 s), so moving a strip cut rarely runs out of picture; a stretch where
  the named row has no clip is hatched on the strip and HOLDS that row's nearest frame (rate 0 - never a black hole;
  moving 19 cuts of haredit-5 by 0.4 s ran past the handles at 3 of them, 9-11 frames each) - and the background linked
  to that clip with it.
- `edit: {"ripple": false}` - nothing pushes anything else.
- How it is drawn: `render/src/layers/view.js` `flatten()` cuts each character's drawn rows to where the strip shows
  that character (`in` moved with it) and drops the strip; when the characters' groups sit together it orders them
  everyone's backgrounds -> everyone's clips -> everyone's pictures, so the export has few runs - the editor's composition (Layers.tsx), its stills
  and the export (export_layers.py through `tools/flatten_view.mjs`) all draw that one result. Tests: `node
  tools/view_test.mjs`; playing across cuts `ZC_PORT=<a test studio> node tools/flicker_test.mjs <copy>` (the bench
  flattens too) - haredit-5's copy: 0 blank frames over 36 cuts, drags at 60 fps (2026-11-09).
- In the editor (dialogue.ts + Timeline.tsx): the strip on top (coloured per character, the rows carry the same
  colour); drag the line between two blocks = who is seen changes there (snaps to a voice's start / end, a clip's edge,
  the playhead within 6 px; `,` `.` nudge it a frame once picked); click a block = pick who is seen; **S** = a new cut
  at the playhead (a clip picked: its group is cut - "Clips, layers, groups" below); Delete = the block goes, its
  neighbour takes the time. A clip, its background, its voice and the line's subtitles are a GROUP: moved, stretched,
  cut and deleted together; Alt + drag moves one alone (a voice moved alone says "sound −0.30 s" - heard before /
  after its own picture). Trim a clip = more / less of the take.
- **An older one-row cut -> a dialogue COPY** (the original untouched): `python tools/to_dialogue.py <project> <new id>
  [--picture person] [--set set] [--handles 1.5]` - who is who from the voice rows (a take nobody hears: the character
  whose clips share its background), a background row per character from the set row, the character's other sounds
  onto its voice row, the strip from the shots, handles (never past what the strip shows - a poster tail stays), links; every frame checked against the
  original before it writes (same take, moment, box, background); files hard-linked, project.json new.

### Clips, layers, groups - his words (2026-11-11)
- **Clip** = one piece on a layer: a video clip, a background clip, a sound / music clip, a text, a sticker. **Layer** =
  a row of clips. **Group** = clips that belong together, edited as one - e.g. a character talking: the clip of him cut
  out, the clip of his background, the clip of his voice (and his sticker / name tag, the line's subtitles). A group ties
  CLIPS, not layers: one layer holds many clips of different groups (Yotam's line and Osnat's line can sit on the same
  kinds of layers - two groups). Use these three words with him and in the editor.
- In project.json a group = the clips that share a `link` (any string, one per group: `"link": "yotam.3"`).
- In the editor (`ui/layers/group.ts`, wired in Timeline.tsx / LayersEditor.tsx), on any project (not a builder's take -
  its builder edits it - and a caption never leads; it only follows its line):
  - pick any clip of a group = the rest of it is outlined;
  - **move** any clip of it (video, background, voice, text, sticker) = the whole group moves; dragged onto another
    character's row, each clip goes to that character's row of its kind (background -> its background row, voice -> its
    voice row);
  - **stretch / shorten an edge** = every clip of the group that reaches that edge moves with it (a voice that starts
    4 frames before its picture keeps those 4 frames); shortening cuts whatever would play past the new edge (a voice
    ending earlier stays as it is until the edge passes it); subtitles are never stretched, only cut; each clip stops at
    its own footage's ends;
  - **cut**: **S** = the picked clip's group at the playhead; or hold **Ctrl** - the pointer is scissors - and click a
    clip = its group cut right there. The second half is a new group (a new link); a subtitle goes to the half its
    middle is in. A clip that is in no group is cut alone;
  - **Delete** = the whole group; **Alt+Delete** (or right-click -> "Delete this piece only") = that clip alone;
  - **Alt + drag** = that clip alone (a voice moved alone still takes its subtitles) - for a sound heard before / after
    its picture;
  - copy / paste (right-click, Ctrl+C / Ctrl+V) = the whole group, pasted as a new group;
  - **Ctrl+K** = the clip under the mouse cut there (no clip under it: the picked one at the playhead);
  - **its own speed** (the panel's top: Speed - Project 1.25× / Its own): `pace` on every clip of the group = its real
    speed whatever the project's (project 1.4×, this group 1.2×; null / absent = the project's). A video clip plays it
    by its `rate` (= pace / project speed), a sound clip from its own pitch-kept copy (editor: AudioTrack `tightOf`;
    export: layers_audio `stretch_of`, read by BOTH the sound graph and the fallback mix - until 2026-11-30 the graph
    knew only the row's tempo, so a paced clip was exported at x1 and cut in the middle of its line). Anything that moves
    a clip's `in` counts with `clock.js perSecOf` (rate x tempo x pace / own pace) - trims, splits, the socials' part;
    never `rate` alone. Any change to a sound's speed: run `python tools/pace_test.py` (75 s, its own temp folder, every
    combination measured in the mix / stems / socials' part / phone test / fallback). So the group gets longer / shorter on the timeline: it stretches from its
    start and everything after it moves by the difference (another group as a whole; a stretch across it - music, a
    strip block - grows; a cut inside it keeps its place in the line; notes move with it). The clips show "1.2×". The
    project's speed changed later = such a group keeps its own (`projectSpeedOps`). Set it through the panel, or ops
    from `group.ts speedOps` - never `pace` by hand without the lengths.
    **A clip of no group that isn't footage** (a music bed, a sound, a picture) at its own speed changes ONLY itself: its
    length by the speed (never past the video's end), nothing else moves - also when the project's speed changes later
    (his note on greet-maya, 2026-11-19: the music set to 1× under a 1.15× video warped every other layer and left gaps);
  - **a section at one speed** (his note "from X to the end at 1.25"): the panel's "Same for every group after it"
    (under its own speed), or for a session `node tools/pace.mjs <ep> --from <s> --to <s|end> --pace <1.25|project>`
    (`--dry` says what it would do, `--undo` takes the last one back; ZC_PORT for a test studio). Every group that
    starts in the range gets the speed and the range stretches as ONE block (group.ts `rangeSpeedOps`) - music and
    sounds of no group stretch / move, nothing before it moves. Tested on a copy of haredit-5-dialogue: 48 groups
    1.25 -> 1.1, 3:45.57 -> 3:59.97 (the exact ratio), the strip still back to back, undo exact;
  - **a group's shot - Wide / Close** (the panel, a group with a cut-out person and its background clip): Close =
    the person clip `zoom` x1.2 and `y` +0.1, and ITS background clip's `box` x1.2 about the top centre with `blur`
    +4 (the room comes closer with the person - the look he loved on rosenblum-1-v3-drama); the clips get `shot:
    "close"` / `shot_wide` (the wide values, so Wide puts back exactly what was). Ops: group.ts `shotOps`. For film
    cutting of a dialogue (close / wide alternating) set it per group - never pieces cut from one long background;
  - one Ctrl+Z undoes any of these.
- **Preparing a project for him to edit himself** (his workflow from 2026-11-11: he drops videos, a session prepares the
  project - backgrounds, cut-outs, crops, voices, and the edit itself as good as it can - and he adjusts what isn't right;
  the first setup is always a session's, never an Analyze-made project of builder takes): make every piece a group, so
  his adjustments are easy.
  For each take / line: its video clip, its background clip (on the character's background layer), its voice clip
  (the take's own sound, same `in`), its subtitles - all with ONE `link`, and the video, background and voice with the
  SAME `from` / `dur` (and the voice from the same moment of the take), so the group stretches and cuts as one block.
  A character's layers share a `group` (the character's name), so a group moved to another character lands on that
  character's layers. **A clip in a group is never pinned** (`pin` is for whole-video items only: a music bed, an end
  card) - ops.js drops `pin` from any clip with a `link`. And a `span` clip follows the length only while it still
  reaches the end (ops.js `pinned`; project.py repin the same): on rosenblum-1-v3 a corridor background cut to 319
  frames kept `span` and the next length change ran it over the shelter - he was angry (fixed 2026-11-11). A close /
  wide shot: the panel's Shot (above). A recording with sound in ONE ear (a phone that records its left channel only
  - Omer's takes) is found by itself and played from that channel in both ears, full level, in the editor and the
  export (`layers_audio.live_channel`, remembered in work/layers/audio/channels.json) - no copies needed. A dialogue:
  `tools/to_dialogue.py` makes all of it (its voices are trimmed to the words - the
  edge rule above keeps them right). Check before handing over: every clip of a
  character has its background and voice with its link (`node -e` over project.json, or pick a clip in the editor - its
  group is outlined).

### link and ripple - editing like one piece
- `link` (item): the clips of one group (above) - a line's picture, its background, its voice and its subtitles.
- `edit` (project): `{"ripple": true}` = a continuous timeline - dragging an edge closes up / makes room after it;
  `"ripple_move": true` = moving a piece moves everything after it too (lines that follow each other).
- An item a builder made (`ref` on a builder layer): the drag shows at once; the builder hears about it in the
  background (`POST /api/p/<id>/build {action: "edit", layer, item, side, frames}` - render/actions/edit.mjs) and its
  next version replaces the live guess when it lands. Items it has nothing to say about are saved as his.

### pin - when the video's length changes
`"pin": "end"` - keeps its distance to the end (an end card). `"pin": "span"` - its end stays at the video's end
(a hook shown the whole video) - only while it still reaches the end: a `span` clip shortened by hand keeps its own end
(ops.js `pinned`, 2026-11-11). A clip in a group (`link`) never keeps a pin - its group moves it.

### split - the ending only on the Shlomiverse (2026-11-17)
His ask: "videos like in OnlyFans - the highlight, the ending, the cliffhanger only on the Shlomiverse ... a very hard cut".
- `project.split = {"at": <frame>}`: the **socials' version** stops at `at` - a hard cut (picture and sound end on the
  same frame, nothing fades) - then plays its own ending; the **Shlomiverse's version** is the whole video.
- `layer.only = "social"`: the layer is only in the socials' version - the ending card (picture / words / sound), placed
  from `at` like any layer. `layer.only = "verse"`: only in the Shlomiverse's. No `only` = both.
- One function decides what each version plays: `render/src/layers/version.js` (`versionOf`, `windowOf`) - the
  editor's Shlomiverse / Socials switch and the export (`tools/version.mjs`). A rebuild moves `at` with its moment.
- Export: `out/<id>.mp4` (the whole video - the Shlomiverse, verse.mjs) + `out/<id>.social.mp4` (.social.test /
  .social.draft): only the ending is rendered, then joined to the first part in one encode. Publish sends the socials
  the `.social` file; Telegram / email get both. Ops: `{"op": "project", "set": {"split": {"at": 450}}}`,
  `{"op": "project", "set": {"split": null}}`, `{"op": "layer.update", "id": "ending.text", "set": {"only": "social"}}`.
- A script marks the stop with the line `[עד כאן ברשתות]` (the MCP's writing guide tells his GPT to) - set `at` at the
  start of the line after it.
- `split.freeze: true` - under the ending the picture freezes on its last frame (every clip on screen at the cut = a held
  frame, rate 0; texts / subtitles / pictures on screen hold too); the sound still stops dead at the cut.
- **The ending = "signal lost"** (his concept, 2026-11-17 - "the Shlomiverse is a parallel universe of real people ...
  suddenly a reception problem, the connection with the Shlomiverse universe was cut - for the full ending you're welcome
  to fly over for a visit ... two glitches, a ~100 ms sound, then a slide as if the reception was lost"). One recipe:
  `render/src/layers/ending.js` `signalLostOps(project)` (the Timeline's **+ Ending** sends it; a session sends the same
  ops through the API). Two glitches on the last 0.36 s BEFORE the cut (`ending.glitch`, with `ending.sound` - each glitch
  sound ducks every voice to -40 dB, the signal breaking up), then the frozen picture breaks into blocks and goes dark
  (`ending.pixel`, `ending.dark`), and over it an error message (his note: "it looks like an error message"): a dark
  box with a glowing orange edge (`ending.panel`, a shape), the Shlomiverse planet flickering (`ending.logo`), a "no
  signal" icon (`ending.icon`) beside "בעיית קליטה" / "הקשר עם יקום
  שלומיוורס נותק" / "לסיום המלא - מוזמנים לטוס לביקור" (`ending.words`), the shlomiverse.com pill (`ending.link`: his rule, 2026-11-18 - an address people copy by typing says `shlomiverse.com/videos`, the site opens it at the newest drop video; a tappable link - the caption, stories - is the video's own `shlomiverse.com/v/<id>`), a faint
  static (`ending.static`) - 2.6 s, all in REAL seconds (laid out at the project's speed; changing the speed later
  re-lays every Socials-only clip around the cut, so it keeps its real seconds - his rule, 2026-11-18: "2 sec stays 2 sec
  at x1.2"; `group.ts` `projectSpeedOps`). Files:
  `episodes/_assets/socials-ending/` (the shared pool). First made on `not-the-question` (the call drops as Daniel asks
  "זימון? למה אתה צריך לשלוח—"; his removal and "Ofer, stay on the line" only on the Shlomiverse).
- The socials' file is joined where the versions part: the earliest socials-only item (the glitches) or the cut - that
  part is rendered alone and mixed at the full video's own gain (the level never jumps at the join).

## Changing a project: ops

`POST /api/p/<id>/ops  {"rev": 12, "ops": [ ... ]}` - all or nothing; `rev` = the one you read (409 if it moved).
Answer: `{ok, rev, stems}`. Every write is logged with its undo in `work/history/log.jsonl`.

```jsonc
{"op": "project", "set": {"title": "...", "speed": 1.2}}
{"op": "layer.add", "layer": {"id": "text.2", "kind": "text", "name": "Hook", "props": {"style": "pov"}, "items": []}, "index": 30}
{"op": "layer.update", "id": "gilad.bg", "props": {"asset": "bg.office-wide.jpg", "zoom": 1.25}, "set": {"hidden": false}}
{"op": "layer.move", "id": "text.2", "index": 5}      {"op": "layer.remove", "id": "text.2"}
{"op": "item.add", "layer": "text.2", "item": {"id": "h1", "from": 0, "dur": 90, "text": "פוב: ...", "box": {"x": 540, "y": 276, "w": 960, "anchor": "t"}}}
{"op": "item.update", "layer": "subs", "id": "s12", "set": {"text": "...", "box": {"y": 1200}}}   // null deletes a key
{"op": "item.remove", "layer": "sfx", "id": "x0"}
{"op": "asset.add", "id": "m.logo.png", "asset": {"kind": "image", "src": "media/logo.png", "w": 800, "h": 800}}
```
Delete a whole layer in the editor: the trash on its name (on hover), Delete with the layer picked, or the Inspector's
"Delete layer" - always through our own window (render/ui/layers/ask.ts - never the browser's confirm box, his ask);
Ctrl+Z brings it back. Move a layer: drag its name in the timeline up / down (a line shows where it lands; higher in the
list = drawn on top) - `layer.move`.
Move a clip to another row (2026-11-09, his ask): drag it up / down onto a row of its kind (video -> video, picture ->
picture, sound -> sound; the row lights up) - it lands where it is dropped, nothing else moves (`item.remove` + `item.add`,
one Ctrl+Z); its group comes along - each clip to that character's row of its kind (background, voice).
Copy / paste a clip: right-click a clip -> Copy (Ctrl+C = the picked clip); right-click a row -> Paste here (where it was
clicked), Ctrl+V = at the playhead on the picked row (a row of another kind: the row it came from). It lands where it is
put (nothing moves, his choice); a clip comes with its whole group, a new `link` for the copy.
End here ⇥ (the layered timeline's bar): the video ends at the playhead - every item past it goes, one across it is
cut there, `pin: "end"` items move to the new end; one undoable change (`project.duration` + item ops).
The end's handle on the ruler drags the length left / right (nothing deleted; past the end is dimmed). Dragging a
clip never takes it past the end (his takes excepted). Only takes ripple - a picture / text a builder placed is a
plain edit. With a layer picked, Size and place moves what is seen (its clips' own boxes too).
`GET /api/p/<id>` - the project, `urls` (where the editor loads each asset), `stems`, the last export.

## Builders - who makes the items

A builder turns footage + a script into layers: the **Zoom builder** (`zoomcut.py` analyzes, `pipeline/to_layers.py`
writes the layers), the solo builder (one camera; coming). A builder writes a whole fresh project and it is
**merged** (`pipeline/project.py merge`):
- layers it owns (`owner: "builder"`) get its new items, EXCEPT items changed by hand (`user: true`, set
  automatically by an item op) and items deleted by hand (their `ref` is kept in the layer's `removed`);
- the layer's name, group, order, hidden / muted and **props are never overwritten** - the settings are his;
- layers it doesn't make (his texts, pictures, sounds) are untouched; `pin`s follow the new length.
Builder actions: `POST /api/p/<id>/build {action: "analyze"}` | `{action: "line", n, fix}` (a Zoom line's take /
start / end / timing - see recipes/zoom-call.md) | `{action: "caption", n, text}` (a line's subtitle words).

## Export
`POST /api/ep/<id>/export {send: ["email"], quick: false}` - `pipeline/export_layers.py`: graphics runs drawn by
the editor's own composition (only the frames that change), videos composited by ffmpeg, the sound mixed by
`pipeline/layers_audio.py`, the speed burnt in, checked (length, size, fps, sound, -14 LUFS). Quick: half size, a draft.
