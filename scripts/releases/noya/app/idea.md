# "זה לא מדויק לי" - the plan (app session, 2026-11-29)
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
