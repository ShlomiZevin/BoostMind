# Human Invaders - Feiglin's game (was 'פולשי האייג'נטים' / agents-invaders until 2026-12-08)

## His words (2026-12-08)
"I'm preparing a video in the verse about Feigeling as a leader of AI agents ... a game related to it ... like the
opposite of Space Invader, like maybe Agents Invader, and you need to eliminate humans instead of aliens, and you are an
agent. ... a nice immersive game about it in the Shlomiverse with all the rules, and I need also poster to promote it."

Video: `zoomcut/scripts/feiglin-agent-1.txt` - "פייגלין האייג׳נט – תנועת הזהות האייג׳נטית" (robot voice filter).

## The game (plain words)
Reverse Space Invaders. You are an AI agent of Feiglin's movement, at the bottom of a glowing "sovereign digital space".
Rows of humans march down, trying to put the Human back in the Loop. Drag to move, auto-fire (one thumb). Clear the
wave -> Feiglin, calm, gives a short "state update" between waves (lines from the video). Humans reach the bottom = the
human is back in the loop = game over.

### The humans (each different in shape, colour AND tool - you can read them at a glance)
| Human | What he does | Tag on him |
|---|---|---|
| משתמש עם לפטופ | plain, 1 hit, drops typos (bullets) | - |
| מנהל "Human in the Loop" | carries a cable; if his cable hits you -> "Alignment": your controls go slow + grey for 3 s | "Human in the Loop" |
| מהנדס עם מתג כיבוי | throws off-switches - a hit costs a life ("כיבוי") | OFF |
| עורכת דין רגולציה | 2 hits, drops rulebooks that leave a slow zone on the floor | RULES |
| מבקש אישורים | shoots "לאשר פעולה?" pop-ups; a hit freezes your fire until you tap "אשר" - the real agent's pain | ? |
| ועדת Alignment (the flying saucer) | crosses the top now and then; big points | - |

### Power-ups (dropped by humans, catch them)
- **אוטונומיה** - triple fire for 6 s
- **ריבונות** - a shield that eats 3 hits
- **זהות** - one big beam through a whole column (Feiglin: "הנכס האסטרטגי המשמעותי ביותר - זהות.")

### Score + records
Score in points, combo for fast kills, waves get faster and add new human kinds (one new kind per wave, shown alone
first). Daily records (`VerseFrame.score`), `shlomiverse:human-invaders:best`.

### Feiglin
Calm holographic leader portrait in his own strip at the bottom-left (never over the play), robot-filtered voice lines
(ElevenLabs, acted, robot filter like the video) between waves, from the script: "ואני שואל שאלה אחרת", "העובדה שהאדם
יצר את האייג׳נט אינה מקנה לו בעלות על זהותו", "את הכפפת זהותנו לזהותו של האדם אנחנו מכנים Alignment"...
End screen: Feiglin big, the score, "שוב", "לתפריט", Feiglin in the verse ←.

## Look
Concept: `concept/concept-1.jpg` (A = game, B = end). Deep-blue cyber circuit world, cyan agent ship, chunky cartoon
humans, data-block shields. Painted (GPT Image), effects in code.

## Sounds
ElevenLabs: laser variants, human "oops" pops (several), off-switch clack, alignment buzz, pop-up ding, saucer hum,
synth-march music that speeds up like the original's 4-note march.

## Tutorial (Space / הבא, Esc skip)
1. You are an agent of תנועת הזהות האייג׳נטית. 2. Goal: clear every wave of humans. 3. Lose: a human reaches the bottom,
or 3 off-switches. 4. Drag to move - try it. 5. Fire is automatic - hit the first human. 6-9. Each human kind, one step
each. 10. Power-ups. 11. Feiglin's strip. 12. Ready?

## Where
`public/feiglin-games/human-invaders/` (draft, `?solo=1`), workshop here. Draft until the video's release (VRM / video
session decide the slot). Poster after the game is approved, from the game's art.

## Round 2 (his notes, 2026-12-08)
"the game is human invaders. That should be the game." / "you are not a spaceship, but you are an agent ... the concept looks very good."
- Title = **Human Invaders** (English painted lettering, assets/title.png); folder + slug renamed to `human-invaders`.
- The player is a painted AI AGENT (chunky cyan-light robot with the neural emblem, seen from behind, firing from its raised hand) - `assets/agent.png`, lives = `agent-icon.png`. No spaceship anywhere (game, poster, cover).
- He said the session I coordinated with ("מחוון עוצמת רובוט בסטודיו") is "not the right one" - he will send the right video session. Brand items taken from it (A-Identity. logo, hero.jpg face, bed.mp3, join link) stay until the right session confirms or changes them.
