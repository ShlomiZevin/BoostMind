# DRAFT 3 (2026-11-29; wins over anything below)
- Speed: .95 s a line, x .9955 a note, x .987 a line, and x .95 a line after line 15, never under .1 s. Weights: one 9, two 6.3, three 2.3, resh 1.8, vav 1.8, corner .4, others .09.
- Real browser, real speed (t3-realtime.js): careful 282 s (15 rounds); same weights, 30 rounds: normal 136 s, careless about 57 s. The engine model (t1) runs far shorter than the
  real page, so balance is judged only by t3, with 15 rounds or more: 5 rounds gave 110, 165 and 88 s for changes that did not explain it.
- Sound: tools/sound.py levels and measures everything and bakes the music into a 61 s period (loop point inside the file, so the mp3's padding is never heard).
- 320: the whole note of the day on its own torn page. t6-best.js proves the best-sentence order and that each tiny word grows into its own phrase.

# DRAFT 2 (2026-11-29; wins over anything below)
- The letters Shlomi asked for: resh (3 wide + a leg of 1) and vav (a head of 2 + a leg of 2), both directions by the turn; words on the top run. The first notes, and the one
  after a letter or any other big note, are small. Weights: one 10, two 6.5, three 2, resh 1.6, vav 1.6, corner .3, bite / tab / step .08. Speed .95 s a line, slower to rise.
- In the sentence only, every part is in its LONG form (again, for a returned strip of four); the short words light up in gold, then grow. Every tiny word belongs to an entry
  (by its root, else a free entry of its kind).
- The sentence: a torn page in a printed face (Frank Ruhl Libre); gold page, bigger face, light and gold dust for a whole one. Start and end = painted (art/hero-*.txt), words in code.
- Words fit by their real ink: 14 px at least, two lines, 6 px of air from the tear, squeezed to 80% at most (t4-words.js photographs all of it: 1756 notes x 3 sizes).
- Real browser, real speed, 5 rounds each: see the report in draft2 / the commit.

# DRAFT 1 - what was built (2026-11-29; wins over anything below)
Game: `public/noya-games/not-precise/` (engine.js = rules, speed.js, game.js, words.json = Voice's bank, a copy of app/words.json). Tests: `scripts/noya-games/not-precise/tools/`
t1-balance (engine bots), t2-play (phones), t3-realtime (bots in a real browser at real speed). Assets: tools/assets.py.
- **Measured again on the real rules, and changed:** a whole note that loses its support falls as one piece (the first simulation let it break apart), which made it
  much harder: a normal bot lasted 30 s. So: weights one 6, two 6, three 2.5, corner 1, tab .2, bite .15, step .15; a slower fall; and
- **NEW RULE: a whole sentence (three kinds) also sweeps every loose blank paper off the page.** Thinking about kinds is what keeps you alive.
- **A throw comes back with a whole sentence** (not every 3 lines), as Voice's throw_empty line says. A thrown note returns as its own longer form; three -> a strip of four
  (only for a returned note).
- Every round opens with a line that its first note completes into a whole sentence. First play = six-step tutorial, tried for real, on its own page.
- Points 30 / 20 / 10 / 5, times the run of lines in a row (up to 4).
- The day's note is Voice's note 1, fixed. The daily call is not built.
- Real browser, real speed, median of 3 rounds each: careless 45 s, normal 106 s, careful 267 s. No hands: ~37 s and no line (engine clock).

# "זה מדויק לי" - the plan (app session, 2026-11-29)
His words: "game concept is ready, is great, but you know, do different shapes and do different wording and things like that. But it's great, and you need to
fit. And the name is זה לא מדויק לי, or opposite, זה מדויק לי." The throw-away button is "זה לא מדויק לי".

## ROUND 2 - SHAPES (this section wins over anything below that says strips)
- **Page 6 x 9.** Cell = (screen - 12) / 6: 51 px at 320, 58 at 360. Words always lie straight, on the note's longest run.
- **The set** (`scripts/noya-games/not-precise/tools/shapes.js`), 1-5 cells, none of four: one, two, three, corner (2+1), bite (3 wide, the top's middle torn
  out), tab (3 + 2), step (3 + 2, shifted one sideways). Turning the paper over mirrors the shape and shows the other side's words and kind.
  Corner, tab and step change with the turn; one, two, three and bite only change words and kind.
- **Tested with bots, because it was not playable as first drawn** (a careful bot lasted 15-38 notes): `t0-shapes.js`. What fixed it: (1) no tall
  hook, big notes rare (weights one 4, two 5, three 4, corner 2.5, bite .25, tab .4, step .25); (2) **loose paper** - below; (3) the throw button
  (3 to start, +1 every 3 lines, at most 3). Median notes careless / normal / careful = **25 / 43 / 121** (lines 5 / 8 / 37). Without loose paper: 22 / 36 / 89.
- **A half-cleared note:** its words go whole, once, to the first line that has a cell of it. What is left is blank torn paper, and after a line
  clears the loose paper drops down its column and may fill another line.
- A line made only of blank paper has no words: it clears, scores 1 and she only breathes out. No sentence is invented.
- **Letters that fit** (Playpen Sans Hebrew 600, 15 px, two lines, 6 px torn edge each side, at 320 px; a length counts when at least 95% of the real
  phrases of that length fit; spaces counted): **run of 1 = 5, of 2 = 17, of 3 = 31, of 4 = 46**. No shape has a run of 4 today. At 360: 5 / 21 / 39 / 54.
  Measured by `read360.js`. A limit is not a promise: one long word can still miss, so the build checks every phrase in every shape.
- Words: always a whole phrase, never a part. Placeholder text until `app/words.json`.

---
# The first plan (kept where Round 2 doesn't change it)
Plan only. Nothing is built; waits for Shlomi's OK on `mock/concept.jpg`. Numbers are first guesses until a bot and a phone have played it.
His words: "both with her thoughts, but also interactive ... some sort of a game, with mechanics that work ... maybe like זה לא מדויק לי".

## What you do
Noya's thoughts fall, one at a time, as strips of torn paper into her open journal. You slide each one to its place and turn it over to its
better side. Fill a line of the page and it becomes one sentence of hers. She is moved by it. The page never stops filling.

## The pieces (ours)
- The page is 6 columns wide, about 9 lines high. A note is a **strip one line high and 1, 2 or 3 columns wide**, so its words always lie
  straight and readable (a 2-column strip is ~115 px on a 390 phone = a two- or three-word thought at 17-18 px). No shapes made of squares.
- **Every note has two sides**, each with its own words and its own kind: the moment (blush), the leap (burgundy), the landing (gold).
  Instead of rotating a shape you **turn the paper over**. That is the decision in every move: where does it fit, and which side does the
  line still need. Kinds also differ by a small mark and the torn edge, not by colour alone.
- The next note peeks in, both its sides shown.
- A note that covers an empty spot leaves a gap under it, which stays until the line above is cleared. Nothing else ever blocks.

## A line becomes a sentence
Joining six random notes in page order will not read as Hebrew. So the line is **edited by her**, always in the order
moment -> leap -> landing, whatever the order on the page:
- **All three kinds:** one full sentence, e.g. [moment] + [leap] + [landing]. The notes lift off the page and slide into that order,
  so you see that these are your words. 3 points, gold.
- **Two kinds:** a shorter sentence. 2 points.
- **One kind:** she repeats it, twice, and is just as moved. 1 point. (This is her, so a weak line is still funny.)
- Extra notes of a kind: the longest phrase is used; the others fold into her repetition. A line never shows an unfinished phrase.
- Voice's word bank: every phrase works after and before every phrase of the next kind. ~24 moments, ~24 leaps, ~24 landings = 13,824
  full sentences; a script prints 300 random ones for Voice to read before anything ships. Her sheet's catchphrases are reactions, not notes.

## "זה לא מדויק לי"
One fixed button, in the thumb's reach. It throws away the falling note. 3 to start, +1 for every full sentence, at most 3.
The thrown note comes back 5 notes later **one column wider, with a longer version of the same words** (a 3-wide returns 4 wide, once).
At zero the button shows 0 and does nothing but shake; a word on it says how to get one back.

## Controls (phone, one thumb)
- Drag sideways anywhere on the page: the note follows the finger column by column. A faint outline always shows where it will land.
- **Tap: turn it over.** Swipe down: put it down now. Button: "זה לא מדויק לי". Nothing else.
- Desktop: arrows, space = turn over, down = put down, X = the button. Same phone-shaped game.

## The first 10 seconds
Today's note -> "לסדר לי את המחשבות" -> the page already has one line with a 2-wide gap, and the first strip is 2 wide and falls slowly.
A finger shows the drag. One move -> the line fills -> her first full sentence -> "זה מטורף. זה מטורף." (~6 s). The second note's
wrong side is up and the finger shows the tap; the third shows the button. Rules tutorial from "איך משחקים", step by step.

## The round
- 2-4 minutes. It gets faster every 5 lines. **Today's page is the same for everyone** (seeded by the date): same notes, one best score a day
  in the verse's records. The end: "יותר מדי תובנות ליום אחד" when the page is full.
- End screen: the best sentence of the round as a page signed נויה, share, "עוד סיבוב". "היום סידרת לנויה X תובנות".
- Two sentences in a row with no line between = the host in the margin asks (short); that is the combo.

## Screen, art, sound
- The page is ~75% of the screen; her face + one speech strip on top, the button at the bottom. No logo during play (it is on the start
  screen). 390x844, 360, 320x568; safe areas; `game-frame.js`.
- Paper, page, her poses (calm / moved / deeply moved / overwhelmed): GPT Image, from her portrait, shown to him. Words on the notes are set in
  code in a Hebrew handwriting font, never painted (the mockup's handwriting is where its letters went wrong).
- Sounds: paper falling / turning / placed / torn (3-4 variants each), pen on a line, a chord for each sentence kind. Music: ours
  (noya-power-1-perfume exists), not a folk tune and not an arcade march. No voice unless he asks.
- Folder: `public/noya-games/not-precise/` + game.json; workshop `scripts/noya-games/not-precise/` (VRM). /hanoya/ links to it.

## What I think is weak in concept.jpg (for the VRM)
1. The notes at the top hang in the air, and the same words appear in three colours, so colour means nothing yet. Colour must be the kind.
2. One-column notes of ~60 px hold one short word. Real phrases need the 2-3 wide strips.
3. "Move / turn": turning a strip of words makes it unreadable. Turning it over keeps it readable and is our own mechanic.
4. The face + logo + counter take about a fifth of the screen, the button strip more; the rule is ~75% page.
5. The main risk is whether people read while things fall. The answer is that reading is never required to play (kind + width are enough), and the
   sentence shows big for ~1.5 s while the fall pauses.

## Tests before he plays it
A bot with three levels of care (a round should last 1.5 / 3 / 5+ minutes); no seed ever unfair in its first 20 notes; every phrase fits its strip at
320 px; the 300 sentences read by Voice; touch on real WebKit; sound returns after leaving.

## Decided (VRM, 2026-11-29)
Two-sided notes, the edited sentence, colour = kind only, strips 1-3 wide, page ~75%. Voice gets the word bank brief after Shlomi's yes.
No paid pictures before his OK on the pictures; after it one sheet per gate, running cost with each report. No code before his OK.
