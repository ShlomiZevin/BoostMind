# Build rules for Shlomiverse games

Learnt from Plaxzy's Creator (its build rules and the owners' rounds on ~20 games) and from the playhouse's games
(ניסי ניסים, מזבח הקטורת, 4:20, שקל טוב, יוסף מוקיר שבת, פילאי פלואים). Each one cost a round with him. They are
principles - apply them to whatever the game is.

## The idea
- **The player's action carries the meaning.** If the "game" is watching something happen, or one tap turns bad into
  good, it is a toy, not a game. The character's idea must be what you DO.
- **Thinking, not spamming.** Something to read before acting (what is coming, what is hidden, what the order is),
  and a reason to choose. A bot that plays properly finds unfair spots made by chance - use one.
- **Not tight to the script.** A game can start from a video's idea and go its own way; it must feel like the
  character, not retell the episode.
- **Simple** (his rule): the fewest screens, options and buttons that still make it a full game. No settings pages.

## Screens and layout
- **The start screen (menu)** - his rule, 18 Nov 2026 ("I don't like our menus", the card-picture + paragraph + stacked
  buttons layout). The flow: the verse's games feed -> "לשחק" -> the game's OWN start screen. Every game designs its own,
  in its own world, by these rules (worked example: `public/night-guy-games/garden/`, design B in
  `scripts/night-guy-games/garden/menu/`):
  - **Designed first**: GPT draws 3 start-screen mockups (A / B / C stamped big) from the game's tall key art + title art,
    each a different direction (full-bleed glow / buttons painted as things from the game's world / arcade); he picks.
  - **The painting IS the screen**: a tall key art (1024x1536, the character from the portrait, sunburst HIGH; open sky at
    the top for the title, open ground at the bottom for the buttons) as the full-screen background, a dark fade only
    behind the buttons. On a wide screen the painting at full height in the middle on the game's dark colour.
  - **Zones, top to bottom**: the title art (top, big) -> the character's face, nothing over it -> the buttons. No
    paragraph of text, no tagline plaque over the art (it covered his face on small phones).
  - **The buttons**: ONE big main "שחקו" (the biggest thing after the title, gently breathing) -> ONE row of two equal
    buttons side by side, a clear gap between them: "איך משחקים" + "חזרה למשחקים" (with the Shlomiverse logo, ALWAYS
    shown, `href="/games" data-verse-back`) -> the record badge centred under them, its words centred on the badge's
    empty face -> the sound button small in a top corner (+ levels / modes as one more row only if the game has them).
    Never buttons stacked one on another, never a record squeezed into a corner, never more than these.
  - **Painted pieces, words in code**: the buttons are blank painted pieces in the game's material (a sheet: big sign,
    plaque, record badge with its icon, round sound button, the back button with the Shlomiverse logo), the Hebrew
    written over them in code (Rubik 900, a light face with a dark engraved shadow) so every letter is exact. Cut the
    sheet by its shapes when the pieces differ in size (a grid cut mixes them). Mute = the same piece greyed + a slash.
  - **Sized from the screen**: widths in `min(vw, px, vh)`, fonts in `clamp(px, vh, px)`, gaps `clamp(10px, 2vh, 20px)`;
    it must fit a 320x568 phone AND the verse's short frame (~380 px tall) without scrolling or cutting.
  - **Check** at 320x568, 390x844, desktop and inside the verse (add `in-verse` to `<html>` in the test): every button on
    screen, >= 44 px tall, >= 10 px apart, nothing over the character's face; read the screenshots yourself.
  - **Every screen inside the game uses the same kit** (his rule, 18 Nov 2026: "make sure all menus look nice"): pause,
    level / night card, game over, the tutorial card - a painted frame with an empty face (paint one TALL panel with its
    decorations in the CORNERS, so it can stretch: CSS `border-image: url(panel.webp) <slice> fill / <width> stretch`,
    slice = the corner size in the picture's pixels), the heading on a painted plaque over the frame's top edge, the
    painted signs as buttons (one main, one secondary), dark text on the light face, the character's face beside his
    line (no quote marks - a closing ״ wraps alone onto its own line). Inside screens sit above every effect layer
    (z-index) - a countdown banner must never fly over the pause panel. A panel with decorations in the middle of its
    sides can't stretch - don't use it for a box whose height changes.
  - **Pixel perfect on painted pieces** (same day: the record's words were off its badge): measure each piece's empty
    face - draw the picture big with a 5% grid, read where the face starts and ends - and place the words in exactly
    that box (`position:absolute; left/right/top/bottom` in %), centred; words that can grow (a record, a name) shrink
    in code until they fit the box (`scrollWidth <= clientWidth`). Trim every painted piece on real paint
    (alpha > 40), never on `getbbox()` - faint see-through pixels left an empty strip under a house and it floated.
    Test it with a long value (a 4-digit record) at 320x568.
  Exits during play go back to this start screen. Never a floating button, never a reserved top strip.
- Phone upright is the main layout; the computer layout is the same game with more room, not a different design.
- **The game area IS the screen** (his rule, 12 Nov 2026: "don't waste place on areas which are not the game - I saw
  it in games made for the verse"): the board / play field takes almost the whole phone; HUD, speech and controls are
  thin strips or sit over empty edges. No big headers, decorative frames, empty bands or a big title above the board
  during play. Measure it in the phone screenshots: the play field is the biggest thing on screen, at least ~75% of it.
- **100% fun on a phone first; desktop may simply look like the phone** (his rule, 12 Nov 2026): design, tune and
  test every touch and swipe on a phone; on a computer the same phone-shaped game in the middle of the screen is
  fine - never trade phone feel for a desktop layout.
- Measure the layout from the real viewport (CSS variables set from `innerWidth` / `innerHeight`), with a smaller
  mode for very small phones. Nothing may need scrolling.
- When an action is finished (a round done), hide what can no longer be used and show the next button where the
  thumb is. A button under another layer is a bug.
- Clear transient effects (banners, flying pieces) before showing an end screen.
- Animated buttons (a breathing "play") are "not stable" to Playwright - click them with `{ force: true }` in tests.

## Art
- **A sprite cut from a sheet never ends on a straight line through an effect** (Human Invaders, 8 Dec 2026: the agent's hand flash was
  sliced by the crop edge - "it gets cut right at the edge of the glow"): crop wide and fade the alpha toward the edge the effect crosses.
- A picture that moves at a joint (a limb bending): paint the WHOLE part straight with a brace / tape on the joint,
  then cut it at the support in code and turn the far side - one painting keeps scale and skin the same, and the
  support hides the seam (מילימטרים, 3 Nov 2026).
- Don't describe what the game draws on top of a background in its prompt - the painter paints it in. Ask for the
  empty place.
- OpenAI's filter can refuse a harmless medical prop (a neck collar was refused twice as "self-harm"): drop it and
  pick another, don't fight it.
- Concept picture first, approved, then the real art.
- A character the player sees a lot = painted poses from their own portrait (or from an approved painted design),
  normalised to the same size and foot line, each pose on a canvas wide enough that arms and fingers are never cut.
  Code uses each picture's real width.
- Everyone painted into a scene must match their profile (age, hair, clothes, glasses) - put the profile's look
  sentence into the prompt, and look at every result.
- A reference photo pulls its people into the picture: give a reference only to the pictures that should contain
  that person.
- Background people follow the world's rules (a Haredi office background = men only).
- The painter adds things you did not ask for (symbols, a smartphone instead of a kosher phone, food on the floor) -
  check every picture before it goes in, regenerate what is wrong.
- Pictures for the screen: jpg / webp at the size they are shown (cards ~480 px), transparent png only where needed.

## Sound
- ElevenLabs takes at most 5 requests at once - make sounds in batches of 3-4.
- Never one sound for a repeated event: 2-4 variants, picked so the same one never plays twice in a row.
- The character's real voice where it exists; otherwise ElevenLabs sound effects; music only when it earns it.
- **Voice lines are ACTED, never read** (Naomi's game, 22 Nov 2026 - his verdict on flat TTS: "terrible, robotic ... do it with
  emotions"): ElevenLabs **Eleven v4** (Hebrew supported; v3 also takes tags) with **audio tags** - a bracketed delivery note
  in English before the words (`[warm, gentle, soothing]`, `[deeply moved]`, `[gently concerned]`, `[urgent but gentle
  whisper]`) and real gestures (`[sighs]`, `[exhales]`, `[softly]`, `[pause]`), dashes for pauses, and **low stability (~0.35)**
  for emotional range (high stability = monotone). Write each line's delivery like a director's note to an actor, per moment
  of the game. Then run every clip through speech-to-text (he-turbo) - the words right and no tag read aloud; re-take any
  line that stumbles (fix the spelling with vowel marks or reword). Worked example: `scripts/naomi-games/pause/tools/voice.mjs`
  (TAG per moment + SPOKEN per line) and `stt-check.py`. Full guide: `elevenlabs.md`.
- Audio starts from a tap (browsers block it before); a sound button that is remembered; everything pauses on pause
  and stops on pagehide / leaving the page.
- **Sound must come back after the player returns** (iPhone - Safari AND Chrome are WebKit): a suspended or
  'interrupted' AudioContext resumes only from inside a tap. Wake it on EVERY tap (not a `once` listener), check
  `state !== 'running'` (not only 'suspended'), play a 1-sample silent buffer in the tap, and if it still won't run,
  close it and build a new one (reload the buffers). Pills game, 11 Nov 2026: silent forever after leaving the page.

## Online (Shlomiverse Online - the verse's platform, `v2/site/verse/net/README.md`)
- **Pick the net model**: turn game with a referee (Callio: the host keeps the deck, the guest sends moves, the host
  reveals through `state`), a race on the same seed (Meetly / Teamz online: both build the same board from the start
  event's seed, `claim()` decides who was first - fair, not the host's), a duel on own boards (Zoomba online: attacks
  and progress as small messages, `claim('lost')` = the first board that locks). Plaxzy's ghost race / host duel are
  the same ideas (`plaxzy-studio/PROTOCOL.md`).
- **Send little**: moments, inputs and progress - never the whole board each frame; <= 20 messages/s, <= 2 KB each.
  A race shows the opponent's progress as a small chip ("3/7 מחוברים"), not a mirror of every move.
- **Hidden information stays with the host** (a private seed, never the room's seed); the guest sees only what is face up.
- **Never stuck**: the waiting screen keeps waiting (his rule - no bot, no automatic switch) with a cancel; "X כבר לא
  בפגישה - ניצחתם" ends a match with a result; rematch is one tap (both press); "new opponent" on the end screen.
- **The same board on both phones** means nothing in its generation may depend on the screen size (Teamz took its
  rows from the phone's shape - online it uses fixed rows).
- A new online mode stays hidden behind `?online=1` until he says it shows.

## Tutorial
- One step at a time with the game frozen, a spotlight on the real thing, the card away from the spotlight.
- "Try it now" steps wait for the real action and say "nice!" before going on.
- The tutorial uses its own fixed content, never spends score, lives or records, and the real game starts clean.

## Records and stats
- **The record is kept however a run ends** (Human Invaders, 8 Dec 2026: he quit from the pause menu and saw "השיא שלכם: 0" - it was
  saved only on game over): save it on game over AND on leaving a run (pause -> menu, pagehide / hidden tab) and after each wave / boss.
- Best as a plain number under the agreed key (hubs read it); extra data (a time, a date) under its own key.
- A daily record = the same course for everyone that day (seeded by date).
- `track('game_start')` when a real round starts (not the tutorial), `track('game_over')` at its end.

## Testing
- **Look at every screen before calling it done, and send back what is not clean** (his rule, 12 Nov 2026): panels and layout well spread, even gaps, nothing hidden or covered, text clear - screenshots at 320x568, 390x844, 412x915 and desktop, read by you; work made by a helper agent is checked the same way before he sees it.
- Play the whole thing: tutorial, every level / story, a mistake on purpose, the end screen - with real clicks.
- Four upright phone sizes plus a landscape, with touch; assert no overflow and that the main buttons are on screen.
- A test reads state through the game's test hook, never by guessing from pixels.
- Test the LIVE page after release the same way.

- **A character who pops up talks beside his own head** (Asaf, 3 Nov 2026): a soft, light bubble next to the head, on the side with more room, fading with him - not only a strip at the top. The strip keeps the loud lines (a lost heart).

- **Steering on a phone = a floating joystick** (פקי-טק, 4 Nov 2026): finger down anywhere, hold and drag; the held direction is kept and taken at the next turn, and a slightly late turn still counts. Never make the player time single swipes - "it should be fun and easy on mobile".
- **A safe place really hides the player**: while the player is in it, the enemies lose track and go elsewhere - no circling at the door.
- **Signs and labels belong to the world**: paint them (GPT) and lay them on the tiles they name (a plate in three pieces - ends + a stretched middle), never a UI card floating on the map.
- **Walls one tile thick** in maze games (no 2x2 solid masses except the enemies' house); check it with a script (yotam-games/pacman/tools/maze-check.py).

- **Cut sprite sheets by the shapes, then look at every cut** on a contrasting background before it goes in: cutting a sheet into equal cells chops anything wide (a scooter, a side view) and drags in pieces of its neighbour (Sagi, 5 Nov 2026).

- **What you see is what blocks you** (Sagi, 5 Nov 2026): furniture drawn inside its own tiles with a floor shadow; no traps in a random map - every free tile has two ways out and the floor is one piece (check every seed with a script); a turn a moment late still counts. "It looks good and it is fun, but you cannot really play it" came from exactly these.

- **No dead ends** (Osnat, 8 Nov 2026): every wrong action needs a way back inside the game (a wrong item in full hands is swapped out by the next pick). Test the stuck states on purpose, not only the happy path.
- **Balance with bots of a few skills, fast-forwarded in the page** (a `tick(dt)` in the test hook): a slow, a normal and a sharp bot. If they all die on the same day, that day is a wall - skill must decide how far you get.
- **Even out the sound levels** (ffmpeg volumedetect, then gain to one mean level): generated effects come back up to 20 dB apart; and run voice clips through speech-to-text to be sure a "laugh" is really a laugh.
- **Git Bash rewrites /site/paths in arguments** into Windows paths - run a node tool with `MSYS_NO_PATHCONV=1` when you pass `/...` site paths.
- **The picture IS the button, with a thumb's gap** (Osnat, 8 Nov 2026): a perk that sticks out above its button's box is NOT tappable there (pointer-events: none on the img sends the tap to the canvas below) - make the visible shape the hit area. Round, at least ~48px, >= 14px apart on the smallest phone (two zigzag rows when they don't fit one); test it by measuring the gaps and elementFromPoint on every picture at every size. What the player needs right now (a wanted item) moves; names can go when the request already shows the picture.
- **Percent heights don't resolve inside a <button>** - size its picture from a CSS variable set in px.

- **Puzzle levels are proven by a bot both ways** (הקטר המאסף, 10 Nov 2026): every level must FAIL with no player action and PASS with one written solution (`tools/solutions.js` + `t0-levels.js`, fast-forwarded through the test hook). Timed hazards (a passing column, a patrol) get a long enough warning that the player can still clear what is already in the way - check it with a bot that only reacts to the warning.
- **Orders are jobs that serve the group, never corrections of one character** (הקטר המאסף round 2, 10 Nov 2026: "I don't like it when you need to catch someone and tell a specific one go back"). In a Lemmings-like game every action turns one character into something that helps everyone behind (block, point the way, build a bridge / stairs, open a door). A troublemaker who suddenly acts up walks to a REAL place in the level (the actual toilets door) so the player's standing jobs can cut him off - no tap-to-catch.
- **The play area gets the screen** (same round): on an upright phone the world should be phone-shaped (taller than wide) so it fills the width AND the height; bars above and below stay slim. A world shaped for a wide screen leaves the phone's game small.
- **Faster by default, and a speed button that steps (x2, x3)**; a scary real-world sound (a siren) stays very low and short.
- **Reflex events must be catchable** (הקטר המאסף round 4): something the player must tap in time (a runner) starts FAR from its goal, moves at a catchable speed, and shows the time left (a shrinking ring) - never a surprise next to the finish.
- **Every tap on a character answers** - even with nothing to give him he reacts (a hop and a line). A dead tap feels broken.
- **Restart is one tap away during play**, and when the round can no longer be won the game stops and asks "להתחיל מחדש?" with restart as the main button.
- **Hebrew menus read right to left**: the main action is the first (rightmost/top) button; times as 0:26 (a number + "שנ׳" flips in RTL); "עצרנו", not "הפסקה" (a break); a level card shows the goal and the tools you get.
- **Nothing drawn on top of anything** (הקטר המאסף, 10 Nov 2026): a level is checked by a script at the narrowest screen for doors / props / characters that overlap (classroom door over the yard door looked like a broken double door). Run it whenever levels change.

- **"Use designer" = GPT Image designs every screen first** (Lola pills, 11 Nov 2026: "pixel perfect, easy for dummies"): one mockup per screen (start, each mode, end) from the approved concept + the real art as references, then build to match it - its buttons, panels and badges in CSS, its painted pieces (title sign, hero, mode icons, hand, caps) cut from new GPT pictures. Compare screenshots with the mockups side by side.
- **Show a move, don't only tell it**: an animated hand plays a real valid move after a few seconds of no input, and at once in every "try it" tutorial step. Early levels use clearly different pieces; look-alikes come later.

- **Name what the player handles** (Lola pills, 11 Nov 2026 - "so so so great"): when the pieces are real things with names, show the name on the piece the player drags or lifts and pop it with the points on every match / drop. Draw numbers apart from Hebrew text so RTL never scrambles them.

- **A limit must actually bite** (דלת של שבת, 15 Nov 2026: "you can never reach the פסיעה גסה because you stop before it anyway"): a rule that limits the player (too fast, too greedy) must be something a player chasing the goal actually runs into. Tie it to the action that wins (here: tapping faster gets you through the door sooner, tapping too fast = running = disqualified), and prove it with a bot that ignores the rule: it has to fail.
- **Between-level cards = 4 short lines** (same day: "too much noise, things repeated"): what you just did, where you are now (big), one goal line, one button. Nothing the HUD already shows, no sentences. During the countdown only the big number stays.
- **A sound for EVERY event, and music** (דלת של שבת, 14 Nov 2026: "בכלל חסר סאונדים... אתה עושה משחק או משתלה?"): fail /
  elimination buzzer, a success jingle on every goal reached, countdown ticks + GO, a warning before danger, a stop sound,
  win fanfare, lose trombone, low-time heartbeat, transitions - plus a background music loop that fits the place. List
  the game's events and check each one has its sound before he sees it.
- **Failure is a plain word with its sound** ("נפסלת!" + buzzer) - not a character's joke line; and a new level never
  opens in a failure: a held button is released between levels, and a level card says what was passed and what is next.

## 3D in a verse game (61 – רוב קואליציוני, 19 Nov 2026: "heavy and crashing", "the stand floats", "I don't like this background")
- **A 3D object never stands on a painted background.** A flat picture can't share the 3D camera, floor or light, so the object
  floats. Build the PLACE in 3D too: GPT paints the empty set as one object (an isometric diorama from the game's camera angle,
  white background) -> image-to-3D -> the game stands everything on it (find its surfaces by raycasting, don't guess).
  Show 3 concept looks (A/B/C) of the 3D set before building it.
- **Real places have real proportions** (his note: "synagogues have very high walls and ceiling"): a diorama comes out squat -
  extend what the place is known for (high walls, a tall ceiling) with painted surfaces on simple 3D slabs.
- **Every generated 3D model is slimmed before it ships - phones crash otherwise.** Image-to-3D models carry several 2048 PBR
  maps (~40 MB of GPU each): keep the colour texture only at 1024 (`texslim.py` in the 61 workshop), decimate to ~25-30k
  triangles, drop animation clips the game never plays. No real-time shadow maps on phones (a soft baked blob instead), pixel
  ratio capped at 1.5 and no antialias on touch devices.
- **A loading bar that always moves** on the start screen for anything heavy. The site serves models brotli-compressed with no
  content-length, so a loader's `total` is 0 - estimate from the known file sizes plus a slow time creep (it stuck at 0% on his
  phone). Start the downloads in `<head>` (`<link rel="preload" as="fetch" crossorigin>`) and let play start as soon as the
  PLACE is in (a character can step in a moment later); "שחקו" waits for it,
  then build the shaders and upload the textures (`renderer.compile`) while the menu is still up, and draw nothing 3D behind a
  full-screen menu.
- **Frame the play where it happens**: the set sits low on the screen next to the character, the camera rises only when the
  action climbs; nothing floats in an empty band. Put the place's name where the place would carry it (a plaque on its base).
- **A verse resident (`verse-planet`) in a game**: the models live in `gs://shlomiverse-studio/assets/residents/` (code: git
  `ShlomiZevin/verse-planet`; map: its `ASSETS.md`) - the figure = `characters/<id>/rig-<look>/rigged.glb`, game-ready with all
  clips = `characters/<id>/web/<id>-<look>.glb`. Work on a COPY of its rig folder (the figures session owns the original),
  size it by its bones (a skinned model's bind box is in another unit), pin the hips' x/z (some motions walk away), play gestures
  masked over the idle by the `.meta.json` bone lists, show a gesture's prop only while it plays, and give the figure its own
  little 3D stand so it is grounded too.
- **Delays in game logic run on the game's clock** (a `later(sec, fn)` list ticked in `step(dt)`), never `setTimeout` - they then
  pause with the game and bots can fast-forward whole rounds.

- **A resident he plays = his face** (Naomi, 22 Nov 2026): every painting of that resident goes in git with the game like any other art (his rule, same day: "nothing is private ... any computer should be able to deploy") - the first try kept them git-ignored and only one computer could deploy.
- **Painted pieces with a glow cut badly** - ask for "crisp clean edges, no outer glow, no drop shadow, fully transparent around every piece", then cut by shape; a painted logo is never the real logo - lay the real logo file on the painted piece in code.

- **Doing nothing must lose fast** (Naomi's game, 22 Nov 2026: "if you don't touch anything ... I reached the second day"): test a
  no-hands round in every game - it must fail well inside the first level (there: ~13 s of a 15 s day). Tie it to the game's
  logic (there: unpaused pressure escalates - each harmful message that lands in a row hits harder and brings the next one
  sooner; one good action resets it), so active players don't feel it. Keep the no-hands check in the balance test.
- **Version every asset you replace** (Naomi's game, 22 Nov 2026: a fixed button picture was live but his phone kept the old
  one from its cache, so the bug "came back"): every file the game loads - `game.js`, CSS `url(...)` pictures, sounds, voices -
  carries `?v=N`, and replacing the file bumps N in the same commit.
