# Yotam in the elevator - a monologue to a fellow geek in a hi-tech tower lift (yotam-elevator-1, 2027-01-02)

**His words that mean this recipe:** "סרטוני יותם במעלית", Yotam + elevator. Made before the studio (March - August 2026);
on the verse: "המעלית החכמה" (`ig-17935501194038720`), "יותם תקוע עם אודיסיאוס" (`ig-18455216959136322`) - look at both.
He asked for it to be ready to repeat. A new video = a new project with the assets below.

## What the old ones are (measured)
- 67-73 s, one selfie, phone held low looking up, red backpack on, cut-out over ONE elevator picture, a light blur.
- Starts on the first word ("אתמול ..."), tight, no opening. Yotam's turn: "X היה בסדר, הוא היה בסדר, אבל גם קצת מביך".
- Ending: the lift arrives ("אה, הגענו") or a second geek answers him - he sees the other WALL of the lift, not the same one.
- The hook stays on: "נקלעת לשיחה הזו בין שני גיקים במעלית לקומה 45 במגדל הייטק כלשהו" / "פוב: אתה תקוע שוב במעלית
  לעבודה במגדל הייטק כלשהו".
- No music was found under the speech in either one. From 2027-01-02 he wants our own elevator music.

## Assets (library: search "elevator"; files in `episodes/_assets/yotam-elevator/`)
| what | file |
|---|---|
| the original set (Yotam) | `set/elevator-main.jpg` |
| the door corner (the second geek) | `set/elevator-door.jpg` |
| the back wall + buttons (spare) | `set/elevator-back.jpg` |
| A: 60s lounge vibraphone | `music/elevator-vibes-loop.wav` |
| B: bossa nova + flute | `music/elevator-bossa-loop.wav` |
| C: geeky synth cha-cha | `music/elevator-synth-loop.wav` |

Music: ours (Eleven Music), no credit line. He has not picked one yet - write his pick here. Loops sit back to back, no
fades, `own_pace: true`, about -30 LUFS (volumes .133 / .166 / .209). Never flip a set with the screen: the letters mirror
(it happened in the Odysseus video) - use another angle.

## Steps
1. `POST /api/new-from-script {name: "yotam-elevator-N", kind: "solo", text}`, rows `יותם: ...`, his words untouched;
   `node tools/reader_check.mjs <id>`.
2. Before the takes: the sets as image rows (main shown, the others hidden; blur 2.2, brightness / saturate .9), the three
   music rows (one unmuted), the hook for 20 s. `yotam-elevator-1` has exactly these rows - copy them as ops.
3. episode.json `background` = `../_assets/yotam-elevator/set/elevator-main.jpg`.
4. The takes: `monologue.md` + SKILL.md "FAST CUT". Yotam's set on every shot of his; the door set only for the second geek.
5. Then fit the set's size to how close he filmed, stretch the music to the real length, move the hook off his face.
