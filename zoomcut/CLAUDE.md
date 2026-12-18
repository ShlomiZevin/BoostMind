# Shlomiverse Studio (zoomcut - was "Sketch Studio")

Shlomi's own video editor for his TikTok/Instagram comedy sketches: raw takes + a Hebrew script → a finished vertical
MP4. **Load the `edit-video` skill** before working on any video - it holds the protocol and the rules he signed off on.

## THE EDITOR IS THE TOOL. A VIDEO SESSION FILLS IT - IT DOES NOT CHANGE IT.
- There is **one editor** (http://localhost:4747) for every project, and every project is **layers** in it: pictures,
  backgrounds, subtitles, texts, images, voices, sounds, music, filters. He controls every layer himself.
- **Making a video = spilling content into the editor**: footage, the script, lines, backgrounds, voices, texts, the
  end poster - through the editor's own controls / the studio's endpoints. Like a human editor: he works in the tool,
  he doesn't rewrite it.
- **Changing the tool is a separate job**, done rarely and on purpose: generic (every project gets it), in the one
  editor's existing places (Media, layers, inspector), tested on a hidden copy and load-tested, written in
  `skill/edit-video/editor.md`. Never patch the tool piece by piece while he waits on a video.
- No templates. Projects - you learn from earlier projects and copy their look.

## Where things are
- **`episodes/<id>/project.json` = a layered project** (the format: `skill/edit-video/layers.md`). Changed only through
  the studio's ops (`POST /api/p/<id>/ops`); drawn by `render/src/Layers.tsx`, edited in `render/ui/layers/`,
  exported by `pipeline/export_layers.py`, sound by `pipeline/layers_audio.py`. Builders: `pipeline/to_layers.py`
  (Zoom), `pipeline/to_layers_solo.py` (one camera). Every project opens in this one editor (2026-10-22); the older
  screens (ZoomCall / LessonView) only show a project that has no project.json.
- `README.md` — how the pipeline works, folder layout, script directives, corrections.
- `zoomcut.py` (Zoom-grid projects) / `lesson.py` (one-camera projects) — the engines behind the one editor.
- `pipeline/` — prepare → transcribe (ivrit-ai Whisper, CPU) → match → plan → background (cut-out + photo layer) →
  mix (voice layers) → compose (export) → validate.
- `render/` — `server.mjs` (the studio, :4747), `ui/editor.tsx` (the editor), `src/ZoomCall.tsx` (the Zoom-grid
  picture), `share.mjs` (email / Telegram).
- `episodes/<ep>/` — episode.json, script.txt, corrections.json, backgrounds/, media/, work/ (generated), out/.

## The studio online (Phase 1, 2026-11-02 - `render/cloud/`, `plans/studio-online.md`)
- Everything in `gs://shlomiverse-studio` (boostmind-b052c, private): `projects/<id>/`, `footage/<path under home>`,
  `assets/`, `library/`, `studio/` (ideas, jobs, models), `locks/<id>.json`. Keys: ONE secret `studio-keys` (JSON) -
  `node render/cloud/keys.mjs push | pull | list` (never print a value). `.env` is written from it.
- **The system in one line (2026-11-05, his ask "the right way, not a patch"): git carries the TOOL, the cloud carries
  the WORK.** `episodes/` is not in git at all (ignored whole). He works locally; what he makes goes up by itself.
- **Up by itself, down only when he asks** (his rule, 2026-11-16: "don't refresh my local computer all the time - only
  if I ask to sync, and only for that project"). Nothing is downloaded on open / F5 / in the background; the editor's
  **Sync** button (top bar) brings that one project's newer files down (+ the shared folders), then sends his up.
  Opening a project that is only in the cloud (the menu's "in the cloud") brings it - that is asking for it.
- Switched on on both his computers (`episodes/_cloud/config.json` `{"sync": "on"}`; setup.ps1 sets it on a new one).
- **Projects** (`sync.mjs`) - one computer edits a project at a time: a lock per project (take-over window), NO pull
  on open (the editor is told "changed on your other computer - Sync now / keep this copy" from one listing), push
  after edits / every minute while open, and **every 5 minutes any project changed here goes up, whoever changed it**
  (a session writing files, the Drop, a build) - never during its job. A file the cloud has newer (changed elsewhere
  since this computer last synced) is never overwritten or deleted from here - it waits for Sync, which keeps this
  computer's copy beside it ("(conflict <computer>)"). Never deletes locally; files vanishing all at once
  (project.json / episode.json, or >30% of them - a git pull, a cleared folder) are never deleted in the cloud, and
  the menu offers that project from the cloud again. **Every upload carries `host`** (the computer that sent it), and what
  went up is always recorded, even when the file changed again during the upload. Since 2026-11-18, this computer's own
  upload is never "changed on your other computer". That false alarm came from a stem the sound maker rewrote mid-upload
  (the-consultant's sfx.wav). **A cloud file with no `host` tag** (uploaded before 2026-11-18, when only his one
  computer, DESKTOP-GK03PN2, ever sent files) counts as this computer's own: it never makes "changed on your other computer"
  and never blocks an upload (2026-11-20: he kept getting that window while working on one computer only - 63K old untagged
  files, e.g. not-the-question's export and sfx.wav). The open check also skips a file the local one already matches (same size + mtime). A file this computer sent and later deleted here (export frames, scratch, a temp log) is never "changed on your other computer" either (2026-12-18: yaniv-physio-short counted 1,305 of its own deleted frames). Projects thinned for space (thin.mjs, `thinned` in the sync
  state) say so on open; Sync brings their files back.
- **Shared folders** (`pool.mjs`) - `episodes/_assets` and the characters' pictures: a pool that only grows - UP at
  start, every 5 min and after a project goes up; DOWN only with a project's Sync. Nothing is ever deleted by it
  (delete in each place by hand); changed on both = both kept ("(conflict <computer>)"); a file git carries is never in
  the cloud (the characters' profiles are git's, their portraits the cloud's). One round both ways: `node render/cloud/pool.mjs`.
- A session needs to do NOTHING for this: write the project's files as usual - they reach the cloud by themselves.
- Tests: a second studio with `PORT=4848 ZC_CLOUD=test` (+ `ZC_HOST`, `ZC_EPISODES` to act as another computer) touches
  ONLY hidden `_test` projects - no Drop, no keys, no picking up his jobs. Delete the `_test` project and its
  `projects/_x/` + `locks/_x.json` in the bucket after.
- Copy / check everything: `node tools/cloud_copy.mjs`, `node tools/cloud_verify.mjs` (reports in episodes/_cloud/).
  Left out on purpose: `*.f32` and `work/pieces/` (scratch). The Assets page's library: `node tools/library_harvest.mjs`
  (only what his layered videos use - his rule).
- A new computer: `zoomcut/setup.ps1`.

## Rules of the house
- **Projects travel through the cloud, never through git** (his rule, 2026-11-02; since 2026-11-05 `episodes/` is
  ignored and untracked whole - never `git add -f` anything under it). Two systems carrying the same file overwrote
  each other (tzvika-1). His case is simple: one person, two computers, one project at a time - open it on the other
  computer and the studio brings it.
- Build / export / re-mix through the studio's API (the editor's own buttons), never a parallel CLI run.
- Never kill, restart or rebuild while a job runs. The export is gentle on purpose (his PC blue-screens under
  full load) - don't raise its parallelism.
- Before an export: read the project as he left it (speed, layers, length) and export exactly that.
- Speed over perfection (CapCut-level is fine), but never start/end a line mid-word.
- Changes to `render/src/layers/geometry.js` must be mirrored in `pipeline/layer_geometry.py` (`node tools/geometry_parity.mjs`).
  (Older Zoom screen: `render/src/ZoomCall.tsx` geometry mirrored in `pipeline/compose.py`.)
