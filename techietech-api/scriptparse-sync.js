// Before every functions deploy (firebase.json "predeploy"): the Reader's script parser goes next to scriptboard.js, so the
// server reads scripts with exactly the parser the Reader uses (zoomcut/render/reader/parse.js stays the one copy; this file's
// output, scriptparse.gen.js, is git-ignored). Never fails a deploy for a missing source - the copy already here is kept.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'zoomcut', 'render', 'reader', 'parse.js');
const out = path.join(__dirname, 'scriptparse.gen.js');
if (fs.existsSync(src)) fs.copyFileSync(src, out);
else if (!fs.existsSync(out)) console.warn('scriptparse-sync: no parser found - scripts saved through the MCP will fail until it is');
