#!/bin/bash
# all sound effects for agents-invaders (ElevenLabs via the studio's leonardo.mjs sfx), several variants per repeated event
cd "$(dirname "$0")/../../../../zoomcut"
OUT=../public/feiglin-games/agents-invaders/assets/snd; mkdir -p $OUT; P=../scripts/feiglin-games/agents-invaders/tools/sfx
mk(){ n=$1; s=$2; shift 2; echo "$*" > $P/$n.txt; [ -f $OUT/$n.mp3 ] || node tools/leonardo.mjs sfx $P/$n.txt $OUT/$n.mp3 $s --about "$n sound for the Agents Invaders game (Feiglin)" --tags "feiglin, arcade, sci-fi, game, agents-invaders" --project game-agents-invaders; }
mk laser1 0.5 "short retro sci-fi laser zap, bright cyan energy shot, arcade" &
mk laser2 0.5 "short synth pew laser shot, 80s arcade, punchy" &
mk laser3 0.5 "quick digital blaster zap, crisp, arcade game" &
mk pop1 0.6 "cartoon person digitized away, quick glitchy pop with a tiny surprised oof" &
mk pop2 0.6 "comic pixel dissolve pop, short digital burst, arcade enemy defeated" &
mk pop3 0.6 "quick cartoon zap-poof, character teleported away, glitch sparkle" &
mk pop4 0.6 "short bubbly digital pop with a little yelp, arcade hit" &
wait
mk hurt 0.9 "big electric shutdown clunk, a heavy switch thrown OFF, power-down whine" &
mk align 1.2 "slow-motion buzzing interference, systems throttled, low grinding hum" &
mk ding 0.6 "computer dialog box error ding, a pop-up window appears" &
mk okclick 0.4 "satisfying UI click confirm" &
mk slow 0.8 "heavy book thud on the floor with a low sticky rumble" &
mk power 0.9 "power-up collected, rising shimmering synth arpeggio, arcade" &
mk beam 1.5 "massive charged energy beam blast, sci-fi laser cannon, 80s movie" &
wait
mk saucer 2.5 "UFO hover warble loop, retro sci-fi flying saucer passing" &
mk wave 1.8 "wave cleared fanfare, short triumphant 80s synth sting" &
mk over 2.5 "game over, deep electronic system failure, descending synth, glitch" &
mk start 1.5 "signal hijack, TV glitch into a heavy synth hit" &
mk step 0.3 "single deep low synth march bass note, retro arcade invader step" &
mk shieldhit 0.4 "glass data cube crack, digital shatter, short" &
wait
ls $OUT
