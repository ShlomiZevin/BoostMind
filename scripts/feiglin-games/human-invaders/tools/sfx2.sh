#!/bin/bash
# round-2 sound effects (bosses, new shots, dives, upgrades) - ElevenLabs via the studio's leonardo.mjs
cd "$(dirname "$0")/../../../../zoomcut"
OUT=../public/feiglin-games/human-invaders/assets/snd; P=../scripts/feiglin-games/human-invaders/tools/sfx
mk(){ n=$1; s=$2; shift 2; echo "$*" > $P/$n.txt; [ -f $OUT/$n.mp3 ] || node tools/leonardo.mjs sfx $P/$n.txt $OUT/$n.mp3 $s --about "$n sound for the Human Invaders game (Feiglin)" --tags "feiglin, arcade, sci-fi, game, human-invaders" --project game-human-invaders; }
mk bosshit1 0.4 "heavy metallic impact hit on a big boss, arcade, punchy" &
mk bosshit2 0.4 "thick armored clang hit with a digital crunch, arcade boss" &
mk bosshit3 0.4 "deep punchy hit on a large machine, short, arcade" &
mk bossdie 3 "huge boss explosion, long rumbling blast with digital debris, arcade victory" &
mk bossin 2.5 "boss incoming alarm siren, dramatic low synth swell, 80s arcade" &
mk dive1 0.8 "quick cartoon whoosh diving down, arcade enemy swoop" &
mk dive2 0.8 "descending sci-fi swoop whistle, arcade dive attack" &
wait
mk captcha 0.6 "security verification beep, a website captcha popup, short double tone" &
mk inject 1 "glitchy corrupted digital injection sound, data hack, short" &
mk restart 1.5 "computer restarting, a system update chime then a whirring hard drive spin-up" &
mk erase 0.8 "rubber eraser squeaking quickly on paper" &
mk redzap 0.4 "fast aggressive red laser blaster shot, enemy fire, arcade" &
mk alarm 1 "short warning beep beep, danger alarm, arcade" &
mk killbeam 1.5 "massive red energy laser column blast from above, sizzling" &
wait
mk upgrade 1.5 "model upgrade installed, rising digital chime with a powerful synth swell" &
mk stage 2.5 "stage cleared triumphant 80s synth fanfare, epic, short" &
mk click2 0.3 "futuristic UI selection tick" &
mk life 1 "extra life gained, bright magical arcade jingle" &
wait
ls $OUT | wc -l
