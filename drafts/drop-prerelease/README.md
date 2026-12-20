# Drop: Copy text + Pre-release (waiting for his OK to release)

His ask, 2026-12-20: a "Copy text" button beside Get in the Drop's Released window (the post's text), and a Pre-release
shelf on top of it - versions the studio sends there (Send -> "Drop (pre-release)") instead of an email.

Kept out of public/ until he says to release (an uncommitted file in public/ stops every deploy, a committed one ships
with the next deploy). To release:

    cp drafts/drop-prerelease/drop-index.html public/drop/index.html
    cp drafts/drop-prerelease/studio-owner.js public/studio/owner.js
    # commit, pull --rebase, push, bash scripts/deploy.sh - then delete this folder

The studio side (zoomcut/render/dropshelf.mjs, server.mjs 'drop' channel, publish.mjs caption) is already in git;
the Send window shows the Drop channel once the studio restarts (/api/caps).
