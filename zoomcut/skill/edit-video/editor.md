# The editor and the export - how they work (read before changing code)

## The tool and the skill (his rule, 2026-10-22)
- **The editor is a general tool.** It builds videos out of layers - pictures, backgrounds, subtitles, texts, images,
  voices, sounds, music, filters - each with its controls. He controls the layers himself, or through a session.
- **The edit-video skill knows how to USE the tool:** it sets up the layers of a project (from earlier projects and the
  recipes) and hands them to him. A session making a video does not change the tool. If a video needs something the
  tool can't do, that is a tool improvement - generic (a new layer kind or control that every project gets), done on
  purpose, written here - never a one-video patch.

## The layered tool (2026-10-22) - where every project is going
One format, one composition, one editor, one export. The format and the API: `layers.md`.
- **Format**: `episodes/<id>/project.json` - assets + layers of items. Changed ONLY by ops
  (`render/src/layers/ops.js`: apply, inverse = undo, validate); the studio (`server.mjs`, "layered projects")
  refuses a write that breaks the format, keeps `rev`, logs every op with its undo in `work/history/log.jsonl`.
- **Changes from outside show by themselves** (2026-11-19, greet-maya: another session added the greeting cards through
  ops while his editor was open - he didn't see them and thought they were added only at export): the open editor asks
  `GET /api/p/<id>/rev` every 2 s; a newer rev (another session's / a tool's ops) is loaded within ~2 s and goes on his
  undo list as one step ("a change from outside the editor") - never a refresh. Skipped while his own save is on its way,
  a drag is on, a builder job runs (its own reload records it) or the tab is hidden (api.ts `outside`, LayersEditor).
  So a session adding layers through ops = he sees them at once. Writing project.json by hand (no rev bump) is NOT seen - use ops.
- **Geometry**: `render/src/layers/geometry.js` (editor) = `pipeline/layer_geometry.py` (export); keep them equal -
  `node tools/geometry_parity.mjs` must pass after any change.
- **Picture**: `render/src/Layers.tsx` draws every layer; video layers through `layers/VideoTrack.tsx` (persistent
  copies per take - seamless cuts, dissolves), sound through `layers/AudioTrack.tsx` (live gains / fades / volume from
  each layer's prepared sources), looks from `layers/styles.tsx` (TEXT_STYLES / SUB_STYLES - a new look goes HERE).
  The editor plays it in a Player; the export draws its graphics with it (mode "graphics", frameMap).
- **Editor**: `render/ui/layers/` - LayersEditor (shell, routed from editor.tsx when /api/ep says `layered`), Timeline
  (lane per layer, grouped; drag / trim = ops, live while dragging; Ctrl+wheel zooms around the mouse, Alt / Shift+wheel
  scrolls sideways - a native non-passive listener; a caption's or a text's edge / move changes ONLY that item - never its
  line's picture / voice, nothing ripples - his rule; LayersEditor.onItemEdit hands those to the plain edit); **a take's edge in a one-camera cut ripples** (his rule, 2026-10-28): longer pushes EVERYTHING after it later, shorter
  pulls it earlier - the other takes, voice, subtitles, stickers, sounds, his own layers and hand-changed items too - and
  what spans the edge (the background, the music, a sound of his) grows / shrinks with it; **as in CapCut, and what
  he sees while dragging IS the edit - no rebuild** (his rule, 2026-11-05: the builder's re-cut after a drag forgot the
  end card, cut the end music short and joined two clips - "it completely ruined everything"): each clip is a window on
  its whole take, the edge shows more / less of it (stops at the take's start / end - `takeRoom`), everything after
  moves by exactly the same frames, the video's length with it (items pinned to the end - the end card - follow the
  length: ops.js repin); words a longer clip uncovers get subtitles from `work/words/<take>.json` (styled as the
  ones beside them, only words no subtitle shows yet - `newWordsSubs`), subtitles of words a shorter clip cuts off go;
  one undo step, saved as his (`user`). Into the next clip's footage = that stretch plays twice, his call - never
  joined. (LayersEditor.liveEdit / onItemEdit; a Zoom grid's line still goes to its builder.) **a click picks a block, only the picked one
  drags** - body = move, its two white grips = start / end, a label shows 'end +0.57 s' - so the edge between two clips
  is never the neighbour's (his rule, 2026-10-23); **nudging a cut edge by ms** (his ask, 2026-11-02): a click on a
  picked block's grip, or right at an unpicked block's start / end, picks THAT edge (coral grip, a dashed coral line
  down every lane, a chip at the edge); `,` / `.` = -/+ one frame (33 ms at 30 fps), Shift = 3 frames; a digit / + / -
  opens an entry in the chip (`-80` says '→ −67 ms · 2 frames', Enter); Tab / Shift+Tab walk the lane's cuts; the
  playhead jumps to the new cut. **A clip with space after it just changes; a clip STUCK to the next one (a join) moves
  every clip stuck after it on its lane + their linked voice / subtitles - the join stays a join; a stuck START keeps its
  place (its footage slips) and the rest follow** (his rule, 2026-11-02: "if it's alone it just increases, if it's stuck
  to another video it moves everything accordingly"). The card (designed from three OpenAI concepts on the real timeline):
  the amount + "just this clip" / "the clips after it follow", the keys only until the first nudge, the typed value in
  whole frames, Play only this clip; a dashed ghost = what moved. Dragging does NOT chain (unchanged). It goes through the SAME path as a drag (Timeline `trimmer`: same limits, same
  onItemPreview / onItemEdit, a take's edge goes to its builder) - presses within 600 ms are one change (one Ctrl+Z,
  one builder run). Whole frames only: the picture can't cut between frames (sub-frame for sound alone: ask him first);
  **play only this clip** (his ask, 2026-11-02, "mainly for sounds"): Shift+Space or the edge card's button -
  a sound: every other sound muted, the picture as it is; a picture: only it seen, with its own voice (same `link`);
  from the clip's start to its end, then everything is back (also on pause / Esc) - only once the sound has stopped
  (put back at once, every layer was heard for a split second at the end). A draft on api.ts's 'solo' channel
  (LayersEditor playOnly) - never saved, nothing rebuilds; ducking ignores the muted layers, so music alone is heard flat;
  **open just this clip** (2026-11-03, "like playing from the media, but quicker from the layers"): the round ▶ ABOVE
  any block on hover (and on the picked one), right above the mouse (--mx), so a tiny block has one too -
  it opens the clip's own file in Media's window (VideoPeek): a picture big, a video / sound from where the clip starts
  in the file, stopping once where it ends (play again = the rest), a text / subtitle its words. Esc closes it, Space
  plays / pauses it (not the video behind);
  **Ctrl+Z / Ctrl+Shift+Z undo / redo EVERYTHING**, a builder's
  change too (a video's length re-cut from the take, a line fix, a caption, an Inspector action): the project before
  it is kept and the difference goes on the undo list as one step (api.ts diffOps / record)), Media (assets, upload, + timeline; a file's
  picture opens it big - VideoPeek: plays / shows it, Use / Don't use + a note, + Timeline - the list itself never
  changes layout, more options go in that window; **always with its sound** (his ask, 2026-11-18 - "I need to see
  the media ... and I can't because the sound is not there"): a Zoom take's clip is picture only (its voice is the
  asset's `audio` wav), so the window plays that wav in step with the picture (`/api/p/<id>/asset-sound?a=` - 404
  when the file has its own sound; VideoPeek `audio`). Any new kind of picture-only asset gets an `audio` field so it
  plays with sound here too - never a silent window), Inspector
  **Mark on the source (2026-12-31, his ask)** - under a video / sound in that window (from Media or from a clip's ▶):
  `SourceMarks.tsx` (header: title, time, zoom | the wave | ONE row: [ Start, ] End, M Point, Up to the mark, Start to end | marks + his words + Send; no overview bar - he did not know what it was), the take's wave (`/api/p/<id>/peaks?a=` - mono 8 kHz s16, the take's own sound or
  its `audio` wav; 404 = no sound, the strip still marks by picture), the whole take on top (click = jump). **Click /
  drag = ONLY the cursor** (the picture and sound follow); a mark only on purpose: `[` start, `]` end, `M` point (or
  the buttons) at the cursor; drag a mark's line to move it; ← → 10 ms, Shift a frame; Space plays; "Up to the mark"
  stops on it. Then his words + **Send to Claude** = a note with `marks: [{asset, s, role, label?}]` - s = seconds of
  the SOURCE file, 3 decimals; the note's at / end = where the marks play on the timeline. It is ONLY for notes - "a
  human aid for the cases Claude gets stuck" (his words); it changes nothing in the cut. (A first version marked on the
  finished timeline - "not what I meant", taken out the same day; notes.mjs still prints its `points` on old notes.)
  **From the layers to Media (2026-12-31, his ask):** a picked clip's panel has **In Media** beside Play - the left panel
  goes to Media (filters off), scrolls to that file and lights it (Media `show`, rows carry `data-asset`). **A video with
  its sound separated** (his ask: "a video clip linked to its sound, even if it was separated"): the big window plays the
  sound clip that shares the picture clip's `link` (the builders link a picture and its voice; else a sound clip of the
  same file under it) in step at its offset, the video's own sound off, and the marking strip shows THAT sound's wave
  (`SourceMarks.linkedSound` -> VideoPeek `audio` + `audioOffset`, SourceMarks `sound`).
  (project panel, `inspect/*` per kind by boostmind-31, a plain fallback for the rest), api.ts (ops, undo, saves in
  order with `rev`).
- **Groups (2026-11-11, his ask):** clips sharing a `link` are one group - moved, stretched, cut (S / Ctrl-click
  scissors), copied and deleted together, Alt = one clip alone; `ui/layers/group.ts` (the ops), wired in Timeline.tsx
  (trimmer, splitHere / cutAt, copy / paste, toRow, Ctrl+K / + under the mouse) and LayersEditor.tsx (Delete). A
  group's own speed: `pace` (group.ts speedOps / projectSpeedOps; clock.js paceK; AudioTrack tightOf; layers_audio
  track); a section at once: group.ts rangeSpeedOps (ONE stretch over the range - a dialogue's handles overlap the next
  group, so group-by-group over-counted), used by the panel's "Same for every group after it" and `tools/pace.mjs`
  (sessions; bundles group.ts with esbuild - node 18 has no TypeScript). A group's shot: group.ts shotOf / shotOps
  (the panel's "Shot: Wide / Close"). layers.md -> "Clips, layers, groups".
- **The properties panel - no windows inside it (his rule, 2026-11-11):** a clip's panel starts with its Group (what
  moves with it), Speed (project / its own), Starts / Length / From the source at, fades, Cut at playhead / Delete
  group / Delete this clip only (inspect/controls.tsx `ClipTiming`, right under the head of every kind's panel; a
  group with a cut-out person and its background also gets Shot: Wide / Close); then
  the look / sound settings; the Layer section (name, shown, heard, locked, delete) at the bottom (`PanelEnd` ->
  `LayerState`). A "?" explains on hover. Tool windows that run a job (Keep things, eye contact) stay windows.
- **Notes from the keyboard:** with the mouse over the layers, **+** opens a note right there; the ruler's buttons say
  what they are (Note / Tighten / Cut silence).
- **Dialogue rows + "What we see" (2026-11-09, plans/dialogue-editing.md):** a project with a `view` layer is a
  dialogue - `ui/layers/dialogue.ts` (the strip's ops, who moves with what, the character colours), the strip row and
  the linked moves in Timeline.tsx, `render/src/layers/view.js` `flatten()` in Layers.tsx (and the export) cuts each
  character's rows (video, background, pictures - all real rows he picks and changes) to where the strip shows it. Format and gestures: layers.md -> "Dialogue". A project
  without a strip is untouched (flatten returns it as it is). Tests: `node tools/view_test.mjs` (+ ops_roundtrip).
- **Builders**: zoomcut.py analyzes as before; `pipeline/to_layers.py` writes its layers (window chrome picture from
  `render/src/builders/ZoomChrome.tsx`, title / timer / count as text, tiles as video items with `z`, office photos as
  backdrops, tags / borders / flash / notice, subtitles, voices with `ref: {line}` and `link`), merged by
  `pipeline/project.py` (his items `user: true`, deletions in `removed`, props his). New builder actions = a file in
  `render/actions/<action>.mjs`.
- **Export**: `pipeline/export_layers.py`. gilad-joins as layers (_gl): graphics 477 of 5647 frames drawn (~20 s, was
  110-195 s), Quick 103 s total. Gotchas it already met: NTFS allows 1023 hard links per file (the held graphics
  frames copy every 1000); a fully opaque frame comes out of the PNG encoder as RGB - ffmpeg re-inits mid-stream and
  deadlocks (`-reinit_filter 0` + `format=rgba` on the graphics inputs).
  **The bottom graphics run is drawn as JPEG** (2026-11-26, his "why is the export so slow, CapCut is much faster"):
  the run with only the canvas colour under it is drawn ON that colour (`bg` prop in Layers.tsx) as JPEG q95 - no
  alpha needed. A 95 s photo slideshow (demokratovich-avel-slides) was 2,665 lossless 1080x1920 PNGs = 8.3 GB, drawn
  at ~4 a second (Chrome compressing ~3 MB PNGs): 692 s of a 751 s export. Bench, 10 s of it: PNG 77.6 s / 1 GB ->
  JPEG 14.5 s / 161 MB, same picture (PSNR 43 dB after x264). Runs ABOVE footage stay PNG (they need alpha; mostly
  transparent text, small and fast).
- **Sound**: `pipeline/layers_audio.py` - tracks per layer (= audio.mix math; null test on gilad-joins -46 dB), one
  gain to -14 LUFS, stems + prepared sources (`<layer>|<asset>` urls) for the editor. Item moves / trims / gains are
  live in the editor; only a new source (an added sound, a filter change) is re-made (seconds).
- **Editor playback (AudioTrack.tsx, 2026-10-28 - "the audio is a mess", and his Google Meet in another tab broke up):**
  every file decoded once, every clip scheduled on ONE AudioContext; the sound is the clock, the picture follows it.
  - The context is `latencyHint: 'playback'` (bigger buffers; ~90 ms out, the picture allows for it) and runs ONLY
    while something plays: Play wakes it, a second after the last layer stops it is suspended. Wiring / settings never
    wake it. Before it ran forever after the first Play, at 'interactive' (10 ms) buffers.
  - **The audio thread's cost**: `node tools/sound_cost.mjs <id>` builds the project's graph (layergraph.ts, a clip
    graph per copy) in an OfflineAudioContext and times it. haredit-2: 60% of a core -> 13%. 48 of the 60 points
    were the pitch shifter: a `zc-pitch` AudioWorkletNode in EVERY fx chain (55), wired in even with no shift, and
    allocating two arrays a sample. Now soundfx.ts makes it only when a chain shifts (`pitchNode`) and allocates nothing.
    Export unchanged: its layer tracks null-tested before / after (voice, music bit-identical, the rest <= 3e-8).
    Never put per-sample allocation or always-on nodes on the audio thread; measure a new effect this way.
  - **Only his jumps move the sound**: `seek()` in LayersEditor calls `soundJump(f)` (the clock goes there at once, every
    layer re-schedules from f); the picture follows the sound for ANY gap > 3 frames. Before, a 15-frame gap re-synced
    the sound to the picture - a picture held up by decoding pulled the sound back. A 3 s gap still re-syncs (safety).
  - A source swap (cleaning switched, a sound re-made) keeps playing the old buffer until the new one is decoded.
  - AudioParams are written only when their target changes (`glide`) - not every clip every frame.
  - **The sound report** (`episodes/_sound.jsonl`, once a second while playing; running totals per page load):
    `why` = EVENTS (play / jump / change / drift - one per Play or jump however many layers), `starts` = per layer (what
    `why` meant before). Healthy: one `play` per Play, `jump` = his jumps, no `drift`; `change` only while he edits
    during playback; frame vs clock = the output delay (~3 frames); `longestStallMs` < 100.
  - Reading it in 2026-10-27/28: the "drift" were his jumps on the bar while playing, the "play" bursts him replaying a
    spot, "change" edits while playing - not spontaneous restarts. The stutter was the audio thread's load.

## Zoom projects: the layers in the older Zoom screen (2026-10-22, before project.json)
- **Picture per take** - the cut pieces on each character's lane (drag edges / move, as before).
- **Background per character - a layer.** The take is cut out once (`work/matte/<take>.mkv`, cached on the take only);
  the editor shows the office photo + the person on transparency (`clips/<take>_fg.webm`, VP9 alpha, 540p). A "רקע"
  lane under each character; its card: pick a photo (the project's `backgrounds/`, or add one), pan x / y, zoom - live
  (POST /api/ep/:id/character `bg`). Placement math: `bg_box` (pipeline/background.py) = `bgBox` (ZoomCall.tsx). The
  export composites the same: photo, the take masked by its matte, the look over both (pipeline/compose.py).
  `"background_layer": false` in episode.json = the old baked way (don't).
- **Voice per character - a layer.** Card: Volume (live - the editor plays one track per character,
  `work/public/voices/<char>.wav`), Cleaning off / mild / strong and Clarity (dB at 2.8 kHz) - a change mixes only the
  audio again (`zoomcut.py voices`, seconds). episode.json characters[].voice. The export mixes from the same settings.
- **Subtitles - a layer.** The Subtitles lane: click a chunk → its line → the subtitle text, edited live (corrections
  `caption`, chunks re-cut in edit.json at once, POST /api/ep/:id/caption).
- **Every box he types in saves when he leaves it - any way** (`useTyped` in `layers/inspect/controls.tsx`, 2026-11-05:
  his subtitle edits "sometimes just don't save"): a blur, but also the box closing - a block clicked on the timeline or
  the video keeps the focus (its mousedown is prevented) and picks another line - and the tab going away; always into
  the line it was opened on (the box is keyed on it). **Ctrl+Enter = done** (saved and out of the box, so Space plays again). A small line under it: "Saves when you click away · Ctrl+Enter" / "Saved".
  New typed boxes use it (subtitle words, who, a text's words, a script line's subtitle words do).
- **Click a character's name on the timeline** = all of that character's settings (look, background, voice). The ✕ in
  the inspector header = back to the project settings (speed, subtitles, texts).
- Images (an end poster) are overlay layers (`style: image`), texts as before.
- **Export: Full quality or Quick check** (the Export menu). Quick check = the same composite at half size (540x960),
  ultrafast encoder, to `out/<id>.draft.mp4`, sent marked DRAFT - never replaces the real file (`zoomcut.py --quick`,
  compose `scale`). Where the time goes (3-min video): drawing the interface ~110-195 s (every frame, even unchanged
  ones - next speed-up: draw only frames that change), compositing ~60 s quick / ~5 min full, the speed pass.

## The editor is the tool - every feature is a control
- Layers list in the project panel (each with its state) · Add: Hook text / Question card / Thought / Lower third /
  Ticker / Market panel · Video card: Cut (Tight / Light / Keep pauses / Whole take), Speed, Slow motion (from the playhead), length.
- Right panel per layer (click a timeline lane or the preview): Captions (style, font, size, colour, height, All
  subtitles list with ✎), Speaker (size / position, cut-out or original place + Keep desk %, Look, Eye contact, voice
  presets incl. Raw / podcast / news / hall / stage, Noise Off / Standard / Strong, Pitch, PA echo), Background (zoom /
  position, set library), **Filters** (each: On / Off, strength bar, its start time; Fade in; hits and Black from
  here), Music & sounds (beds, volume, Duck under voice; each sound: filter - as recorded / laptop speaker / phone /
  speakerphone / thought / thought + echo / muffled, Clean, volume, Echo and Speed for voices, fades, swap, remove).
- Timeline: Text group, Captions, Speaker (cut pieces with edge handles), Background, **Filters group** (a lane per
  filter, blocks dragged / ends dragged = when it plays), **Sounds group** (a lane per sound - thoughts in purple named
  by their text, effects in gold; the music bed on its own lane). Groups collapse to one lane.
- Pickers are windows, never inside the panel (`SoundPicker`: "This project" = the series' `_assets` folder + every
  folder its sounds come from + its media/; "All sounds" one tab away). Rejected sounds → `_assets/<series>/rejected/`.
- Look: flat panels, hairline dividers, no rounded boxes, ~4px corners. "+ New video" creates a project (footage
  folder from Downloads, optional settings from an earlier project; POST /api/new).
- One project in every tool (editor, Reader, Karaoke) - localStorage/sessionStorage "zc-ep", studio/bar.js StudioProject.
  The Reader shows the project's script (episode.json `"script"` → scripts/<id>.txt); Paste saves into it.
- **One editor only (2026-10-28 cleanup, he reviewed and switched):** `ui/editor.tsx` is just the shell (top bar, project
  menu, jobs, Send / Publish) and opens every layered project in LayersEditor. The old Zoom view, LessonView and
  classic.html / main.tsx are gone; a project made before layers shows a "Made before layers" card - Re-analyze builds its
  layers. Shared bits: `ui/common.tsx`, `ui/footage.tsx` (Media), `ui/lineprops.tsx`, `ui/speed.tsx`, `ui/newvideo.tsx`
  (NewVideo + DropCard). tsconfig now checks `ui/` too - keep `npx tsc --noEmit -p render` at 0. Tests after a change to
  ops / merge: `node tools/ops_roundtrip.mjs`, `python tools/merge_test.py` (+ `node tools/geometry_parity.mjs`).
- **Subtitles tab** (left panel, 2026-10-28 - he missed the old one-camera editor's list): `layers/Subtitles.tsx` - every
  subtitle of every subtitles layer in time order, the one on screen lit and kept in view, a click picks it (the video
  jumps there), **Copy all** (words, one per line) / **with times**.
- **Media Clips** (2026-11-26, "prepare the clips first" - `tools/prepare_clips.py`, builder action `prepare`
  = `render/actions/prepare.mjs`): a prepared clip is a video asset with `clip: {take, in, out, rec, lines, who, kept,
  flags, text, noise_db, audio_offset, take_no, takes}` that shares its take's src / matte / fg / audio / preview. Media
  shows them above Footage (Footage leaves them out), grouped under their take (speaker · N clips · recorded), All /
  Questions (only clips with flags; localStorage zc-media-q); a clip's flags = gold questions under its name and in its
  window; the window plays only its piece (start / end); "+ timeline" places it with `in` = clip.in, its length - the
  item is a window on the whole take, so its edge drags out (takeRoom). Thumbnails are written by the tool into
  work/layers/thumbs/<id>.jpg (the thumb route serves an existing file). fast_cut ignores clip assets as takes.
- **Media Footage is newest first** (his ask, 2026-10-28: "I want last to be first"): by the recording time inside each
  file (a Drop take: its `recordedAt` in the folder's drop.json; else ffprobe `com.apple.quicktime.creationdate` /
  `creation_time`, else the file's date) from the `dates` action
  (`render/actions/dates.mjs`, read only, cached in `work/dates.json`), shown on each row ("28 Oct, 10:57"). Keep this
  order in any list of his takes; "the last take" = the newest recording.
  Its header switches **All / Not added** (only the videos on no layer yet; remembered in localStorage zc-media-new).
- **Notes for Claude (2026-10-28, his ask):** `render/ui/layers/Notes.tsx` (+ notes.css) - "+ Note" on the timeline bar /
  N = a note at the playhead (window opens right above its flag on the ruler - his ask; click the video = the spot, a
  ring there while the playhead is at it; Ctrl+Enter / Esc / click Save keeps the words, an empty new one just goes);
  flags on the ruler (click opens, drag moves); at the playhead three quick buttons: a plain note (first), Tighten the cut, Cut the silence; ready-made notes as chips in the window (`PRESETS` in Notes.tsx: Tighten the cut = kind `tighten`, Cut the silence = `silence` - one click fills the words, again = off; more go in that list + SKILL.md "fix notes");
  **a note's three states (2026-11-09, his ask: "know what was fixed on the last run, go to those places, then make them
  disappear")**: open (yellow - for Claude) -> fixed (GREEN: `notes.mjs done` sets `done` + `fixed` = this run's fix) ->
  checked (grey, hidden: he pressed Looks good = `seen`, or ticked Handled himself). The bar: a small menu of what shows
  (Open + fixed - the default / Open / Fixed - to check / All, with counts; localStorage zc-notes-view), "Check fixed (n) ›"
  opens the first fixed note at its place - Looks good ✓ hides it and opens the next, Not yet sends it back open - and
  "All look good ✓" checks every fixed one at once. **Green = the last run only (2026-11-11, his ask)**: `notes.mjs done` on a
  new round (a note he wrote - `t` - or sent back - `back` - after a green was fixed) checks the earlier greens for him
  (`seen`, kept in project.json), so greens never pile up across rounds. Notes from before 2026-11-09 that were handled = checked. stored as project.json `notes` through the
  'project' op; `pipeline/project.py` merge moves them by timemap; sessions: `tools/notes.mjs` (SKILL.md "fix notes").
- **Range notes (2026-11-10, his ask: "mark a range ... start and end"):** Shift+drag on the ruler (a plain drag still
  moves the playhead) or press the ruler's note button and drag along it = a note on that stretch (`end` frame; the viewer follows the mouse the whole way - he sees the frame he starts and ends on - and the quick buttons hide while Shift is held, while marking and over a range bar; a dashed
  band with its times while dragging, then the window says "0:12.3 – 0:15.1"). On the ruler it is a slim bar along its bottom from the flag (under the quick buttons, on top where they meet - a click always reaches it):
  drag it = move, its edges = start / end; "Just the start" in its window makes it a moment again. notes.mjs prints the
  stretch, everything playing through it and a still of its first and last frame; project.py merge moves `end` too.
- **Quick notes on the ruler - only at the playhead (2026-12-31, his ask):** stopped (Space) = ONE small note chip beside the
  playhead; hover = its three choices open UPWARD over the editor (Note where the chip is, then Tighten, Cut silence -
  RulerMarks `QuickChip`, a portal: the timeline's scroll cuts off anything above the ruler); one click = that note at the
  playhead. The buttons that followed the mouse along the ruler (2026-11-03) are GONE: he kept opening a note where the
  mouse was instead of where the playhead stopped. A click on the ruler moves the playhead; Shift+drag still marks a
  stretch. Same `kind`s as the chips (`quickNote` in Timeline.tsx).
- **The ruler's marks never cover each other (2026-11-17, his ask: "the flag where the social lives is hiding other
  stuff ... make it not a mess"):** `ui/layers/RulerMarks.tsx` lays out everything on the ruler in one pass. Top to
  bottom: the times, then one row of small chips (a note's flag, ✂ the socials end, End), then the range bars, each in
  the first free row (the ruler grows a row per stack). A chip's words open on hover (the note's text and Claude's
  reply, "Socials end · 1:45.1 ×"). Marks that would touch become one chip with coloured dots and a count; hovering it
  lists them (click = open the note / go there), and zooming in pulls them apart. The socials end and the video's end
  keep a thin line across the ruler that drags, grouped or not. "Only on the Shlomiverse" shows only where it fits.
  Stopped = ONE small note chip beside the playhead, pushed past any mark; hover = all three, opening upward. Never put a new
  mark on the ruler outside RulerMarks.
- **Keep things (2026-11-04, his ask):** video panel -> Person (cut-out on) -> "Keep things too…" opens a window
  (`inspect/keep.tsx` + keep.css): a frame of the take at the playhead (a Moment slider for another), tap / paint on the
  thing - SAM 2 outlines it in green at once (`render/actions/keep.mjs` keeps one `tools/sam/keep.py serve` helper loaded,
  10 min after the last tap; the first frame ~8 s, each tap ~40 ms); right-click / "Not this" = leave that part out;
  several things as cards (picture, name, marked / not yet); mirrored takes are shown as he sees them, marks saved for the
  raw frame. Two actions: **Save for Claude** = only episode.json keep_objects (a session reads them: `keep.py show`, SKILL.md)
  and **Keep … and make the cut-out** = the same + Analyze (he can cut out himself, no session needed). It never removes
  frames - it only adds the marked things to what the cut-out keeps. The panel button names what is marked. Layout from a
  GPT Image concept (reference.md "KEEP THINGS").
- **Find a word (2026-11-03, his ask):** a search box in the timeline's bar (`layers/Find.tsx`; Ctrl+F) over the captions
  and on-screen texts - every match in time order (time, the line with the word marked); Enter / Shift+Enter or a click
  = picks that caption and puts the playhead on the word (its place inside the caption, by its letters).
- **Captions follow the playhead:** a caption picked + the playhead moved onto another caption of its row = that one in
  the panel (LayersEditor effect; not while playing; stays on the picked one while it still covers the playhead).
- **Volume on the timeline (2026-11-03, his ask; look checked against a GPT Image concept):** sound rows are 38 px.
  A sound row shows its dB beside the speaker when it isn't 0 dB; on hover the name moves up and a slider appears under
  it (the dB at its end) - drag = the row's `props.volume` (0..2, as the panel's slider). A sound clip has its name on
  top and, on hover, a volume line under it with a knob at the mouse and the dB above the clip - drag up / down = the
  clip's `gain` (+6 dB 30%, 0 dB 58%, -18 dB 86% of the block); a changed clip shows its dB after its name.
  Double-click either = 0 dB. The same values as the sound panel's Volume.
- **Reader Edit mode (2026-10-28, replaced the hidden double-click / hover-+ editing he found unintuitive):** the **Edit**
  button (or E, or double-click a line) turns the script into a document with a bar: "Editing the script · ✓ Saved ·
  Undo · Done". **Like typing in a document (2026-12-03, he found it inconvenient):** click any line and type;
  **Enter** at the end = a new line below (the other person answers; Enter again = the next), in the middle = the rest
  goes to a new line, at the very start = a new line above; **Backspace on an empty line** = it goes; **Tab / Shift+Tab** =
  who says it (characters only - a stage direction only from the name's menu, never by accident); **↑/↓** at a line's
  start / end = the previous / next line; Esc = back as it was; Ctrl+Z = undo. Each line has its own **+** (a line below)
  and bin (visible on hover / focus, always on touch); **drag the ⠿ handle** to move a line; the gaps' "+" buttons are
  gone (the last one stays); the name above a line opens who-says-it (a character, Stage direction, someone new). ONE rule: every
  change is written to the script file at once, Undo / Ctrl+Z takes it back (a toast offers it too). Each parsed line
  keeps its file rows (`rows`), so a change touches only that line's rows - notes (#), blank rows and layout stay.
  Entering Edit re-reads the file first (another session may have changed it).
- **The Reader's parser = `render/reader/parse.js`** (one copy: the page loads it, `tools/reader_check.mjs` runs it for
  sessions). Since 2026-11-27 a direction never counts as a `Name:` row, and a script is a dialogue only when `Name:` rows
  are at least a quarter of the spoken rows (a colon in a direction had hidden every line of a monologue). Checked against
  all 59 scripts then: no other script changed.
- **Directions (הוראות בימוי) in the Reader:** a row in (parentheses) or [brackets] is a note to SEE while filming, never a
  line to say: a dashed box labelled הוראת בימוי; Play, ↑/↓ and clicks pass it by (the cursor never stops on one), the
  line count leaves it out. A note inside a spoken line, "אמיר: שלום (בלחש) לכולם", shows small and grey and isn't
  counted in the pace. Edit mode: **+ הוראת בימוי** between lines, or the name menu turns a line into one. New ones
  are written as (text) - the pipeline's script parser shows parentheses nowhere either.
  **Directions to film stand out (2026-11-29, his ask: "this time I can't miss them"):** `dirKind` in parse.js - a scene title
  `(2 – ...)`, a translation `(תרגום – ...)`, anything else = something to DO. On screen: a bold amber box, filled when it
  names the character he plays; Cues shows them too. On paper (whole script + by character): a thick black box on yellow with
  a box to tick. By character: every direction that NAMES the character prints on its pages wherever it stands in the script
  (with the line before it as the cue), one that names nobody prints beside that character's lines, and the pages end with
  "לפני שמסיימים – צילמתי?" - the list of them all. So: **name the character in every direction.**
- **A click on a line while the Reader plays (or counts down) stops it AND goes to that line** - ready to play from
  there (2026-10-28, his ask).
- **Moving to the next line never re-flows the page (2027-01-02, his note "it changes everything, I can't see where I was in
  the line before"):** a one-person script draws every line at the same size / weight / width (it used to blow the current
  line up and shrink the one just said), and every line keeps the room for the progress bar (it used to be only the current
  one's). Only the frame moves; lines already said are a little dimmer (0.5), the ones ahead 0.7.
- **Free keys (2027-01-02, his ask "type on the keyboard with no effect"):** the **Free keys** button beside Play/countdown/⏮ -
  a switch that STAYS on (kept in localStorage `reader-freekeys`) until he clicks it off (his rule: releasing it, even while
  recording, is a physical click). With it on: while the Reader plays (or counts down) NO key does anything in the Reader (one
  window-capture listener swallows keydown/keyup/keypress before every other handler) - he types freely; stopped, every key
  works as usual. Stopping while it plays = Pause with the mouse.
  Paste → "Create a new project for it" makes a project + its Drop folder from a script.
- **A customer's script - ONE script, two views (2026-12-03, his rule "the same thing, just different views"):** the Reader's
  **Customer** button gives a script (a project's, or a saved one) its customer once. From then on the record on the server IS the
  script: his web view `https://shlomiverse.com/script/` (customers as folders -> a script opens in edit mode, his browser only,
  the Backstage key) and the customer's link `shlomiverse.com/script/<id>` (same page, comment + approve) read it; the Studio keeps
  a synced copy in `zoomcut/scripts/customers/<id>.txt` (git-ignored - never a customer script in the public repo) and the project
  points at it (`"script": "customers/<id>"`). render/server.mjs syncs both ways by itself (an edit here goes up in ~1 s, the web's
  edits come down within 15 s, an open Reader reloads). **The customer's page (2026-12-04, his pick: Sunburst C/D + B's white script page)** = `storyboard/src/customer/` (CustomerPage.tsx + customer.css, all under `.cv`): dark verse frame, the script on a white card with each speaker's face (the character's picture on the site), threads open under the line, approval in a side panel (desktop) / bottom bar + sheet (phone); his edit view and the old Wolt boards don't use it. **The length the customer sees = each character's pace** (read live by the script server from the character record - `scriptreview.js` `castOf`; the web uses the Reader's formula, 0.3 s + words at the speaker's wpm; 2026-12-04). Header: the customer's logo + name, "תסריט N מתוך M" (record `num` / `of`); address `shlomiverse.com/collab/<cslug>/scripts/<num>` (record `link`; `/script/<id>` still works); a customer's logo / cslug / `of` are inherited by its next script; `num` = its next number. **The customer-scripts world (2026-12-04):** a script lives on its record, outside any project - his ChatGPT (verse MCP `save_script`, `owner()` exported from scriptreview.js) and sessions create records; every live record reaches the Reader by itself; a Studio project is made from it only after approval, when he asks. **Nothing is ever overwritten (2026-12-04):** every save says which version
  it was made on (`baseRev`; the Reader / editor send `base` = the text they edited); edits on both sides at once are merged line by
  line (`techietech-api/merge3.js` - the same file on the server and in the Studio); one line changed differently on both = the web's
  wins and this computer's copy is kept beside it (`customers/<id>.mine-<time>.txt`). Only the lines whose words changed (and their
  scenes) lose the customer's approval; a customer can't approve a version older than the one on the server. His web view: his
  "handled" / delete / reply on a comment go straight to the record (op `note`); "תצוגת לקוח" is a read-only preview. Customer
  scripts and saved scripts are in the Reader's picker. Nothing to send or update; an edit after an approval opens it again. The
  customer's comments show under the lines here + Telegram. A session writing a customer's script: write it into the project as
  usual, then press Customer (or POST /api/client-review {src, brand}); never `review.mjs send` on a linked one. Comments:
  `node scripts/script-review/review.mjs get <id> --out c.md`.
- **A character's speaking pace = ONE fact on its record** (`catalogCharacters/<id>.pace.wpm`; his rule 2026-12-04: "set it in the
  editor once, it affects every place in the verse"). Set only in the Reader (below); read from the record by the Reader, the Characters
  page, the customer script page (its length) and the verse MCP (script writing). Never a second copy, never a per-page speed setting.
- **The Reader (his teleprompter while recording):** a pace (wpm) for the script and one per character (the box beside
  each name). **⏱ beside a character** = measure his pace: it picks a fair line of his (closest to ~18 words), Start when
  he starts saying it, Stop when he finishes → "<name>: N wpm" → **Save / Measure again / Cancel** (Save = that
  character's pace in this script; nothing changes before Save; Escape cancels). The pace is the player's own formula
  backwards (`lineSeconds`: 0.3 s a line, his own lines +10% +0.15 s). A script without characters: one ⏱ by the line
  count, for the pace. **Stop resets the line** (its bar empty at once) - he always records a line whole from its start.
  **Checkpoint** (⚑ / M, or a line's bookmark) and **Home** = to the checkpoint (Home again = the start). Lines that
  start with `#` are notes, hidden (e.g. "# על המסך – ..." for what shows on screen); `[..]` are directions.
- **Speed** (Video card, both editors): the presets 1-1.3× and his own exact number in the box beside them (0.5-2×,
  Enter) - plays live, Export makes the file at it.
- Project media (Media tab → Logos & pictures): episode.json `"media"`, "+ Add file" → episodes/<id>/media/,
  "Put on video" = a plain image overlay.
- Studio rail → **Jobs**: what runs now (builds / exports with progress and step, sends by email / Telegram) and the
  **History** of every build, export and send (when, how long, done / failed, last line) - `GET /api/jobs`, kept in
  `episodes/_jobs.json` (git-ignored, last 300) across restarts; click one to open that project. Sends are jobs too.

## The live cut - every change is instant (his #1 rule)
He hates background processes and "Updating preview": dragging an edge, splitting, deleting a piece, moving the start /
end must show at once, with the real footage there.
- **The takes, whole, for the editor** - `work/public/takes/<take>.webm` (cut out, VP9 alpha, keyframe every 0.5 s),
  `<take>.plain.mp4` (as filmed), `<take>.raw.webm` (original eyes). `take_proxies`, cached by a stamp;
  `lesson.py episodes/<id> --takes` makes only them.
- **The editor plays the cut itself** (`render/ui/liveplayer.ts` `LiveClock`): edit.json `items` are parts of takes
  (slow motion = `sp`, played as playbackRate); two copies per take so the next part waits ready. It stands in for the
  preview `<video>`, so sound, subtitles and the film look follow it unchanged; while an edge is dragged it `peek`s.
- **A seek that never ends is recovered** (`render/src/layers/VideoTrack.tsx` `unstick`, 2026-11-10, rosenblum-1-v3: the
  cut-out webm had stray keyframes after tiny frames - a seek decoding from one never fired 'seeked' and that copy froze
  in every other piece): a copy seeking > 0.6 s is reloaded and sent there again; hung there a second time, it lands
  ~0.25 s past the spot, which is remembered per file (no copy seeks into it again). Console: `[VideoTrack] a seek to N s
  never ended`. The cause is the file - remake the proxy; this only keeps the editor playing.
  **Slow is not stuck** (2026-12-01, haredit-7, 46 copies): the 0.6 s counts only while fewer than 4 other copies seek or
  load, never before the file's metadata (6 s at most, whatever else goes on). And waiting copies queue, at most 4 seeking
  at once, the nearest first; what is on screen never waits. Before, all 46 seeking at load were called stuck (89-242
  times) and skipped ahead for the whole page: 35% of the frames played were off, up to 1 s; after: 0. A project whose
  takes aren't on this computer loads no video at all: it is no test of playback.
  **Playing = what he asked for** (2026-12-08, feiglin-agent-1: it stopped by itself 9-14 times in 30 s). While playing,
  the picture is kept on the sound's clock with the player's `seekTo`, and a seekTo while playing pauses the player and
  resumes it a render later. On a heavy page (film effects over many layers - hiding the effect rows made it 0) a resume
  got lost and the player sat paused. LayersEditor now keeps `want` (set only by `playP` / `pauseP` - every play / pause
  in the editor goes through them, and the video's end clears it): a pause nobody asked for is resumed after 120 ms.
  Don't rate-limit those seeks: limited to 4 a second, the player's resume undid them and the picture fell 3 s behind.
  After: 0 stops in 40 s, the picture ~8 frames behind the sound as before, his Space still pauses, the end stays stopped.
- **Cut changes = `lesson.py --replan`** (~1.5 s: plan + subtitles + overlay / fx timing + sound stems). Sounds moved
  = `--stems`. Layout, look, voice, music, keep desk, cut-out on/off, eye switch, text, filters are drawn live and saved.
- **Sounds and music are layers like the video:** drag to move, drag ends (`trim_in`, `len`); music `start` / `end` /
  `off`. One Delete for whatever is picked (toolbar or the key) - never a ✕ on a block.
- **Sound layers are lanes of their own** (his rule, 2026-10-21): each sound has `lane`, the project `sound_lanes`
  (older projects: a lane per sound, in order). Deleting a sound leaves its layer ("Empty layer"); picking a layer's
  name on the left turns the button into **Delete layer** (it goes with what is on it, the ones under it move up);
  "+ Sound layer" adds one; a sound dragged up / down changes layer; a new sound goes on the first empty layer.
  Anything pointing at a sound by number (thought bubble `sound`, film hit / blackout `sound`) is renumbered.
- **A personal greeting has its own Send** (2026-11-19, render/greeting.mjs + ui/publish/Greeting.tsx; recipe
  `recipes/greeting.md`): a project whose episode.json has `greeting` {char, request, for, event, date} opens "Send ·
  personal greeting" instead of the socials window - three steps, each his click: (1) make the private page
  (scripts/greetings/greet.cjs add -> shlomiverse.com/greeting/<gid>; exports first when needed) + the video to his
  Telegram for a story, (2) a test email to him, (3) send to the person (greet.cjs send --yes = his approval). The socials'
  publish, the verse publish (toVerse) and POST /api/ep/<id>/site all refuse a greeting. State
  episodes/<id>/greeting-out.json; jobs kind `greeting`; GET/POST /api/ep/<id>/greeting {step: make|test|send}. Test with a
  stand-in script: ZC_GREET=<stub.cjs> (nothing to his Telegram).
- **Publish to his socials** (2026-10-24, render/publish.mjs + ui/publish/Publish.tsx): Export → "Export and publish…"
  (picks + caption + results in episodes/<id>/publish.json - NEVER episode.json: its mtime makes the export
  look stale; the export publishes by itself when it ends well - never a Quick draft; `{dry: true}` tests the whole path
  without the platform calls) or the **Publish** button (the file already made). The window shows the account, caption, file, length, size
  and export time before his click; a STALE export can't be published (server refuses 409 - export again); one run,
  no retries. Platforms (keys in zoomcut/.env, never print them): **Instagram** live (@shlomizevin, Creator; Reels via
  `video_url` - the file staged in the Drop bucket's hidden `_publish/` with a random Firebase download token (a
  private link - publish.mjs privateLink), deleted after; uploaded in ONE piece - gcloud's split upload of a file over ~150 MB refuses the token's metadata, 2026-11-09; key renews itself, IG_TOKEN_EXPIRES; the API can't delete a post); **Facebook** personal profile
  = no API: he taps "Share to Facebook" on the Instagram Reel; **X** (OAuth 1.0a on the plaxzy app, his account via
  PIN - X_* keys; 280 chars, 2:20), **TikTok** (to his drafts - TT_CLIENT_KEY/SECRET/REFRESH_TOKEN), **YouTube**
  Shorts (YT_CLIENT_ID/SECRET/REFRESH_TOKEN) are written and switch on when their keys exist. **TikTok is live**
  (2026-10-24, sandbox app = drafts; the caption goes to his Telegram - sendTelegramText - since a draft takes no
  text). `{save: true}` only fills the window (a session prepares the post). How to write the post: publishing.md. Results: Jobs history
  (kind publish) + episode.json publish.last. **Never post a test without his OK** - posts are public.
  **A platform fails → the video comes to his Telegram by itself** (his ask, 2026-10-30, after TikTok's
  `spam_risk_too_many_pending_share`): the full-quality export (or, over the bot's 50 MB, the best copy that fits),
  what failed and why, then the caption alone to copy - he uploads by hand (`handBack`, a "send" job). TikTok's inbox
  takes ~5 waiting drafts per 24 h; drafts he never opens keep counting - don't send test drafts.
  **A customer's video posts on Instagram like any other** (his call, 2026-12-12 - replaced "never auto-posts" of 2026-12-09):
  a project whose episode.json has `"script": "customers/<id>"` (Midrag...) shows "Customer video · <brand>" at the top of Send
  (the brand = the script record's `brand`), and Instagram there has one more choice, **Only to my Telegram**
  (`options.instagram.telegramOnly`, kept per video, never the next one's default): the video, then the caption alone, then what
  to set when he posts from the app (`byHand`). Default = posted publicly. **Instagram's "Paid partnership" label is set by itself** (2026-12-13) for a paid
  video: it goes to the same @shlomizevin through graph.facebook.com (`IGFB_TOKEN` / `IGFB_USER_ID` in zoomcut/.env - his one Facebook
  approval; his empty "שלומי זוין" page is only the key, nothing is posted there; `IGFB_ACCESS_EXPIRES` = when Meta may ask him to approve again),
  with `is_paid_partnership`, the brand's id when it can be looked up, `user_tags`, and since 2026-12-16 `collaborators` [the brand] (Instagram's Collab invite - refused = the same tries without it, the result line says so; first real post naomi-midrag-blend 2026-12-16: the label, the tag AND the Collab invite all taken). A refused label is said in the result line. Not paid = the old door
  (Instagram Login). His disclosure = his own words in the caption ("ממומן על ידי <brand>", first line) - he writes it, and Send
  shows a yellow reminder while the caption of a customer's video doesn't say it's paid (`saysPaid`; it never blocks);
  a caption is never changed by the code. **YouTube and X are told it's paid by themselves** (his ask, 2026-12-13; `paidOf` in publish.mjs):
  YouTube `paidProductPlacementDetails.hasPaidProductPlacement`, X `paid_partnership` - for a customer's project, a customer's end
  link (`endLink.paid`), or a caption that says it outright ("ממומן על ידי", "שותפות בתשלום", #ad). Send says so before posting; the
  result line says if YouTube kept it. **The brand is tagged there too** (his call, 2026-12-13; `tagsOf` / `withTag` in publish.mjs - its accounts
  come from the customer's record: the brand types them on its agreement, or `scripts/customers/customer.mjs socials`; one video's own accounts: publish.json `tags` {instagram, x, youtube}, `false` = none): its @name goes after "ממומן על ידי <brand>" or "בשיתוף <brand>" (2026-12-16, his agreed caption), i.e. after "ממומן על ידי
  <brand>" in Instagram's caption, X's text and YouTube's description, and YouTube also gets it as `brandPartner` (the brand sees the numbers and may boost
  the video; refused = uploaded without the link, the result line says so).
  First real one, 2026-12-13 (yaniv-physio-short): both paid labels on, X's tag real, YouTube took the brand partner - but the @name in YouTube's
  description stayed plain text right after the upload: to make it a real mention he picks it from the list in YouTube (edit description, @). TikTok is marked by hand in its app (and Instagram, when it goes only to his Telegram). TikTok's Telegram still says "Branded content on". A hidden `_` project never goes to
  the Shlomiverse after a publish (tested so, `_test-cust`, 2026-12-09).
  **A link at the end of the video, on the Shlomiverse** (his ask, 2026-12-13: Midrag's campaign, then others'): Send -> "On the
  Shlomiverse" -> "Link at the end of the video": the link, what the button says (up to 40 characters), and over how many last
  seconds (5 unless changed - make it the length of the end card), and the button's colour
  (none = the Shlomiverse's orange; a brand's own, taken from its end card). Any video can carry one; a customer's is marked as paid by itself.
  Kept in publish.json `endLink` {url, text, secs, color, paid}; `verse.mjs` sends it as `endLink` {url, text, from, color, paid} (from = length - secs),
  a video already up there gets a change at once (`POST /api/ep/<id>/endlink`), an empty link takes it off. versePublish refuses a bad one
  (`bad_link`). Only on the Shlomiverse - a video on Instagram / TikTok can't be tapped.
  **The customer watches a cut on its own review page** (BizDev, 2026-12-09): when he says a customer's cut is ready for
  them ("Midrag video 1"), after HIS export: `node scripts/collab/video.mjs push <export.mp4> --customer midrag --num 1
  --title-file t.txt` from BoostMind (Hebrew only through files; `--note-file n.txt` = his note above the comments,
  `--links-file l.json` = `[{"label","url"}]`, `--quiet` = no Telegram to him). Remux only (no re-encode) + a poster frame;
  prints two links - the customer's `shlomiverse.com/collab/<c>/videos/<n>` (comments at the exact moment) and his
  `/customers/<c>/videos/<n>` (his note, replies). The same `--num` again = the next version (older ones and their comments
  stay). Nothing goes to the customer - he sends the link himself. A test: `--test` (num 9xx), then delete it.
- **Shoot - filming on the iPhone with filters + the script** (2026-11-03, his ask: "my shoot app" - filter app +
  Drop + studio + Reader in one): https://shlomiverse.com/shoot/ (`public/shoot/index.html`; his
  Google account, the Drop's projects). Front camera → a WebGL filter (colour looks + face warps / props drawn on the face, face
  tracking = MediaPipe Face Landmarker on the phone, from the CDN) → the canvas is the preview (mirrored, like the iPhone
  camera) and what is recorded (canvas.captureStream + his raw mic → MP4, 1080x1920 at 12 Mb/s; a phone under ~22 fps
  drops to 720). The **prompter** sits at the top, under the lens: the Reader's scripts (`scripts/*.txt` + every
  open project's script.txt, sent up by the studio every minute as `gs://boostmind-drop/_scripts/` - render/drop.mjs
  pushScripts; "_" = never pulled, never listed) or pasted text; it scrolls while recording (speed, size, drag
  height; tap = pause); a project's script picks its Drop folder by itself. After a take: **Send to the Drop**
  (resumable, in the background while he films the next; `shot-HHMMSS.mp4`), **Save to phone** (share sheet → Save
  Video) or **Again** (the prompter goes back to where the take started). Takes wait in the phone's IndexedDB until
  they are up. **The studio's Shoot tab** (rail, under Reader - his ask: "it should live inside the tool like any of
  our tools", the studio's look): the same file served at /shoot with `window.SHOOT_LOCAL` + studio/bar.js - the
  studio's top bar (the shared project = StudioProject, countdown, camera / mic pickers + level), the picture 9:16 |
  the project's script as the prompter, filter tiles, record | the session's takes + what is in the footage folder;
  a take is saved straight into the project's input_dir (`/api/shoot/take|takes|file|delete` in server.mjs; delete
  only shot-* files). Space = record / stop. The phone comes first (he films on the phone; the computer sometimes). Filters are a list in shoot.html (FILTERS: grade + warps + props) - v1 basics; next: his characters'
  own filters (he'll show the ones he uses), a known-person face swap, the script's pace.
- **His door: https://shlomiverse.com/studio/** (2026-11-03, his ask: "easy for me to reach - Drop and everything, on
  the Shlomiverse"; **only shlomi@boostart.io**): Shoot, Drop, the editor (localhost), Backstage, Stats, All. The Drop
  and Shoot are plain pages on the Shlomiverse (`public/drop`, `public/shoot`, deployed with scripts/deploy.sh) - **no
  server any more** (the Cloud Run `drop` service was removed): they sign in with Google (`public/studio/owner.js`) and
  read / write the bucket straight through **Firebase Storage** (boostmind-drop is linked to it); `storage.rules` lets
  in only his verified account - publish it with `bash scripts/storage_rules.sh` (not `firebase deploy`).
- **Footage from the iPhone - the Drop** (2026-10-22): https://shlomiverse.com/drop/ (the studio's "+ New video" → From
  the iPhone shows its QR; he signs in with Google once on the phone).
  On the phone he picks a **project** (folder) or makes one. **● Record voice** (2026-10-23) records his voice only, in
  the page (raw mic: no echo cancel / noise suppression / auto gain - the studio cleans it; AAC 256 kbps, `.m4a`; a
  level bar shows the mic hears him); on Stop it uploads straight away, no naming step, as `rec-HHMMSS.m4a` (recording
  time - the takes sort in order; he renames if he wants). Under each take: a player (from the phone itself), **Delete**
  (off the Drop and off the PC too) and **Record another**. Or he chooses videos and **they start uploading the moment he picks them** (since
  2026-12-31, his ask: no naming step, no Upload button, no chips of old names - each keeps its own name, a taken name gets
  -2) and sees the project's files with
  **open / delete** (no rename since 2026-11-03: a file leaves the Drop within a minute - rename it in the studio). On the desktop the same page is a **browser**: every project (files, size, last upload, delete
  project) beside the picked one's files. Files land in `gs://boostmind-drop/<project>/<name>.<ext>` (me-west1, private,
  60-day auto-delete; resumable, any size - Firebase Storage's uploadBytesResumable).
  **Released** (the Drop's third button, his ask gym-3 2026-12-18: "the clean video - the verse page's download adds the logo; a
  download-to-Photos button, no need to see the video"): every publish that reached a social puts the file it sent (the socials'
  version, clean) in `gs://boostmind-drop/_released/<id>.mp4` + a line in `_released/index.json` (publish.mjs `released`; a failure =
  a "send" job line). The window lists them newest first: **Get** (fetches it) → **Save to Photos** (the share sheet → Save Video) →
  he posts it to Facebook. Each also has its own LINK (a Firebase download token, served inline as video/mp4 - never as an
  attachment): on the iPhone it opens the player → Share → **Save Video = Photos, never Files** ("the most important thing in the
  world", 2026-12-18); the studio sends it to his Telegram after every publish, and a session puts it in the hand-over.
  **▶ Watch + "This is the one"** (his ask, poland-guide 2026-12-23: "let me watch the video in the Drop, then mark it as the one I
  want to release"): every line has ▶ (plays it full screen from its link); on a Pre-release line the player has **✓ This is the one**,
  which writes `picked` (ms) on THAT version's line in `_prerelease/index.json` (owner.js `shelfPick`; tap again = off) and shows a
  green "✓ This one" on the line. When he sends two versions to choose from and says "release the one I marked":
  `gcloud storage cat gs://boostmind-drop/_prerelease/index.json` -> the line with `picked`. A new version of the same id = a new
  line without the mark.
  The bucket's 60-day auto-delete applies (an old one may be gone). A video published before 2026-12-18
  (or while the studio ran older code): `gcloud storage cp <file> gs://boostmind-drop/_released/<id>.mp4` + its line in index.json.
  The studio (render/drop.mjs) pulls each new file to `Downloads\drop\<project>` every minute and then **removes it
  from the Drop** once the copy here is checked (size + md5) - his rule (2026-10-23): the Drop only holds what is on its
  way; the PC copy is the footage. The cloud never deletes a file here any more (the old mirror did, and wiped the
  footage of projects marked Done - fixed; recovered from the bucket's 7-day soft delete: `gcloud storage ls
  --soft-deleted` / `gcloud storage restore <obj>#<generation>`). A delete on the page leaves `<project>/.gone/<size>~<name>`
  and the studio deletes that file here (same name, or name-N, same size). A name already here with other bytes comes
  down as name-2. Every pull is a "Drop" job whose line says what each file really is (ffprobe: size, resolution,
  codec, fps, bitrate). Use that folder as the project's footage. The editor's "Who is this?" list plays a file whole
  (`GET /api/ep/<id>/footage?rel=`). Test folders: `_x` - and a test of drop.mjs must list ONLY its own `_x` prefix
  (a copy that lists the bucket syncs - and with this rule removes - his real folders).
  **Full quality - only through Files:** a video picked from the PHOTO LIBRARY in Safari arrives converted (measured
  2026-10-22, accept limit or not: 720x1280 H.264 ~5 Mb/s, random-ID .mp4 names). Originals: in Photos select the clips
  → Share → Save to Files, then on the Drop page Choose videos → Choose File (Files) - they keep IMG_xxxx.MOV, full
  resolution, HEVC. The Drop job's line (ffprobe) tells which one arrived; never edit a converted copy without saying so.
  **Each take's recording order - `drop.json`** (his ask, 2026-12-09, "very important moving forward"; longevity-1): a
  library pick's `creation_time` is the moment iOS converted it for upload (every take within seconds), and the bucket
  only knows the upload time. So the page reads each picked File's `lastModified`, his pick order and the original name
  and puts them on the object (customMetadata `recordedAt`, `recordedAtNow` = the phone gave the pick moment, not the
  recording, `pickedAt`, `pickIndex`, `origName`; a voice recorded on the page: its start). drop.mjs writes them to
  `Downloads\drop\<folder>\drop.json` on every pull (`order` oldest first, `orderBy` recordedAt | pick | uploaded, `files`)
  and gives a file with a real recordedAt that date on the PC; Media's newest-first (`dates`) reads it first. Whether
  iPhone Safari gives the real capture time for a library pick is still to be seen on his first upload - drop.json says
  which (`orderBy`).
- **Subtitle text is live too** (his note, 2026-10-21: "as in CapCut"): a line / a take's text edited -> the line shows
  at once, captions.txt saved, `--replan` places the subtitles again (~1.5 s, no picture work). Only the plaque /
  title (part of the set picture) rebuilds.
- **Sound players remade while playing** (a sound changed → new stems) start at once - before, every sound went
  quiet until the next Play.
- **Media load from the other host name** (`127.0.0.1` ↔ `localhost`, server `mediaHost`, CORS on /media): a browser
  allows 6 connections per host; the take videos + stems held all of them and saves (POST) hung silently - his edits
  "did nothing". Keep heavy media off the page's own host.
- **Testing on a copy:** name it `_something` (episodes/_x) - hidden from every project menu, still opens when asked
  for by id; delete it after. Never write into a project he is working on (he wants one project per video).
- **What still rebuilds** (a real job): Re-analyze, cut presets, matte engine, Make eye contact, Make face swap, Strong
  noise reduction, new footage, slow-motion ranges. Don't add new jobs for things the editor can draw.
- **Face swap (beta, 2026-11-03):** in a video clip's own window (▶ on the clip), under the take. The face: a picture
  of the project, a character's portrait, the asset library, or a file (it comes into the project's Media first).
  Look a (takes his light) / c (most blended). It runs as a job (action `faceswap` → pipeline/face_layers.py →
  tools/faceswap/quick.py, the Snapchat way, its own `.venv`, ~2.5 min per minute). It writes `face_src` / `face` /
  `face_fg` on the asset, like eye contact. Your face / Swapped is a live switch (layer props.face, default on once
  made). VideoTrack plays the copy and export_layers reads face_src, ahead of eye contact. Only the face changes; his
  eyeballs and the inside of his mouth stay his. His own command for any video: `tools/faceswap/faceswap.cmd`.
- Testing: `window.__zcClock` is the live clock; a puppeteer script logging every frame's shown box and its video's
  readyState catches flicker. Waiting copies are hidden by opacity, never `visibility: hidden`.

## The build and the export (2026-10-20 - "what I see is what I export, and export fast")
- **The editor build** (`--preview`, seconds) makes only what the editor shows: takes, stems, timings, scene / plaque
  images. At its end it starts the **background render** - a detached, below-normal `lesson.py <ep> --warm`
  (`work/warm.pid`, `warm.log`): the person cut in **2 s take-grid chunks** (`chunks()`; slow motion = minterpolate
  "mci"), the animated thoughts (headless Chrome, `tools/thought_frames.mjs`), person.webm. A newer edit stops it.
- **Export** waits for the background render, reuses every chunk / clip (a cut, an end mark or a split re-renders only
  the chunk it touches), mixes the sound with the editor's own code (`tools/mixdown.mjs` → sound.ts), streams the
  picture (set + person) straight into the film pass (`fx_pass`: OpenCV on a thread pool, the curve from
  `render/ui/fx.js` via `tools/fx_curve.mjs` - the editor's own numbers), lays the text, then **checks** the file
  (`check_export`: length vs the edit at its speed, 1080x1920, 30 fps, sound - fails loudly) and **tidies**
  (`tidy`: anims / subtitle images of earlier versions, the project's unused filtered sound copies, pieces unused 24 h).
- The only intended difference from the editor: export slow motion is interpolated (smoother); the editor repeats frames.
- **A project of pictures only (no footage) - 2026-11-05, balabusta-teaser:** a drawn frame covered edge to edge comes
  out of the PNG encoder as RGB, and the layered export reads its drawn frames as RGBA (`-reinit_filter 0`, against the
  2026-10-22 deadlock) - those frames came out squeezed, repeated and grey. `export_layers.rgba_only()` makes every
  drawn frame RGBA first. Each drawn frame may take up to 120 s (`--timeout=120000`): a frame-by-frame animation (an
  image item per frame) loads a new picture every frame and passed Remotion's 30 s default.
- Every cache is written to a `.part` file and renamed (an interrupted run once left an empty .wav that broke builds).
- Never run a script that rewrites work/ files (mix, edit.json) while an export runs - it cut an export's audio once.
- The mask videos are TV range (16-235): `mask_curve()` maps them to 0-255 before the cut-off (read raw, the person
  was 70-75% solid - see-through).
- **Long ffmpeg commands (2026-12-28)**: a dense project (family-day-zoom-midrag: ~1,000 cut-out pieces) made a chunk's ffmpeg
  command pass Windows' 32,767 characters ("[WinError 206] The filename or extension is too long"). A filter graph over 16K
  characters now goes in a file (`-/filter_complex <file>`, ffmpeg 7+), and plan_chunks also cuts a chunk at 40 video items
  (each one is an input + its matte / mask). A chunk still too long stops with a clear message instead of WinError 206.
- **Temp folders (2026-12-15)**: every Remotion run (a still, the export's drawing, the Zoom window picture) left ~120 MB in
  %TEMP% (remotion-v*-assets*, remotion-webpack-bundle-*, puppeteer_dev_chrome_profile-*) - Remotion's own delete fails on
  Windows while its browser holds the files; 3,110 of them filled his C: (69 GB, found by the naomi-midrag session). Now
  every run gets its own folder `%TEMP%\zc-remotion\<tag>-<pid>-<n>` (TEMP / TMP point there) and deletes it at the end:
  Node = `tools/stills.mjs` (`renderStills`, `remotionTemp`; notes.mjs and layers_stills.mjs use it), Python =
  `pipeline/common.py` `remotion_env` (export_layers, compose, to_layers). The studio sweeps what a killed run leaves
  (`render/temp-sweep.mjs`: at start + every 6 h, never while a job runs, folders untouched for 3 h). A new Remotion call
  goes through one of the two - never a bare renderStill / remotion-cli run.

## The sound panel (2026-11-03 - inspect/audio.tsx)
ONE place (his note: "Voice style and Sounds like - I don't know the difference; volume very highlighted, then the simple
ones, then the advanced, all visible, no hierarchy"), structured with an OpenAI UX consult:
- **Whole row | This clip** on EVERY panel (video, image, text, shape, effect, sound - inspect/controls.tsx `scoped`, one
  choice that stays when he picks another clip; This clip = changes go to the clip, replacing the row's; Whole row = to
  the row, a clip's own setting kept; content - a clip's picture, its words - is always the clip's), compact, sticky while the panel scrolls, in colour (his note: "the most important thing to
  pay attention to"): blue = the whole row, coral = this clip - the panel's left edge carries the same colour. A clip
  picked: This clip first. The clip wins over its row; only volume
  adds up. "Use the row's settings" removes a clip's own settings.
- **Volume** (the strongest): Whole row, This clip, Sound on.
- **Everyday**: Sounds like = the setups (render/src/layers/setups.js; built-ins + his saved ones, GET /api/setups) - a
  click sets cleaning + voice + effects on what's being edited. The setup line sits in the sticky bar (Sounds like
  <setup> - exactly as set / changed / from the row); changed: Reset / Save as new / Update; a clip with its own
  settings: Use row's. No explanation notes in the panel - the ? explains. Pitch, Keep the speech
  even, Lower the other sounds (music / effects), Raise after the talking (music), fades.
- **Special cases** (quieter, all visible): Clean the noise, Room + Room size (ONE - the voice chain's when there is one,
  else the effects'), Echo strength, Speaker echo, Clearer words, Warmth, Less boxy, Remove low rumble, Softer s sounds,
  Louder quiet parts, Soften a shout, Hold to hear the original. Every label has a ? (help.ts).
- His saved setups: episodes/_setups.json (render/setups.mjs), the same on every computer (cloud/shared.mjs ->
  studio/setups.json).

## The panel's head (2026-11-03 - inspect/controls.tsx Top; spec from an OpenAI consult)
One sticky block, its own background (his note: "too much space, things repeat, the media name is missing, play from
here"): `Row · <row name>` / `<the clip's file> · <kind>` with **Play** (opens the clip's own file - LayersEditor openClip)
and the close x (the pane's own title bar is hidden for these panels); **Whole row · all N | This clip · times** (row
blue fill, clip coral); a sound's **Setup [name v]** - the name opens every setup to pick from - and its state (Exactly
as set / Set by a session / Changed / From row / None); actions only when there is one: Changed -> Reset · Save as new ·
Update setup, a clip with its own settings -> Use row's. ~66 px, ~94 with a setup, ~120 with actions.

## The socials' end (2026-11-17 - render/src/layers/version.js, layers.md -> split)
His ask: the cliffhanger / the ending only on the Shlomiverse; the socials get a version that stops with a hard cut and
a funny card ("OAF" - never the word OnlyFans). In the editor:
- Timeline bar: **✂ Socials end here** (at the playhead; again = move it), **Shlomiverse | Socials** (which version plays -
  edits always go to the one project), **+ Ending** (the "signal lost" ending - layers.md -> split; every part a layer
  marked Socials only; Inspector -> Video -> "Under the ending: the picture freezes").
- Ruler: a purple **✂ Socials end** marker (drag to move - the ending's layers move with it; × removes it) and a striped
  "Only on the Shlomiverse" stretch after it. In Socials view the lanes past the cut are darkened.
- A layer's chip "socials" / "verse"; Inspector -> **shows in** (Both / Socials only / Shlomiverse only) on any layer
  once the video has a split; the Video section shows the socials end (Remove).
- The Publish window says when the socials get the `.social` file. Tested 2026-11-17 on `_test-social` (10 s, split at
  4 s + a 3 s ending): 10.0 s and 7.0 s files, the tone stops on the cut frame.
- The ending's look: his concept 2026-11-17 (Backstage plan `oaf-ending` comments) = "signal lost" - the demo is the hidden
  copy `_signal-lost-demo` of not-the-question (delete it once he has seen it).
- A direct link to any project (a hidden `_` copy too): `http://localhost:4747/?ep=<project>` (render/ui/common.tsx tabProject).


## A script's media (2026-12-18 - render/server.mjs custMedia)
Pictures / sounds / clips made for a script's video (mostly in his ChatGPT through the verse MCP: `add_script_media`,
`get_script_media`, `remove_script_media`; files in gs://shlomiverse-private/scripts/<id>/media/, the list on the script record)
come into the Studio by themselves with the customer-script sync (every 15 s): once into the asset library (tags: script, its
title, the brand) and into the Media of every project made from that script (`episode.json` "script": "customers/<id>"), also a
project linked later. Cache: zoomcut/scripts/customers/.media/<id>/ (out of git); state: .media.json beside it. A file taken off
the script stays wherever it already landed.
