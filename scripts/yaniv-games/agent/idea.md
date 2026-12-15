# הסוכן מבין לבד - Yaniv's Midrag game (draft, 15 Dec 2026)

**His words:** Midrag-sponsored games in the Shlomiverse, with links to Midrag's agent; he picked concept B ("you are the agent"). "The funniest thing about Yaniv is his face." Midrag's link must be EVERYWHERE (play, menu, pause, end, the game's listing).

**Decisions**
- Mechanic: sort cards into bins (a swipe/sort mobile hit). Yaniv's voice message arrives as cards, and you send each to the trade it really needs. Tamir's Zoom shouting goes to "לא רלוונטי". The thinking: Yaniv describes everything through his body, so you find what he actually needs (the agent "understands by itself").
- His REAL face and voice: clips from the original takes (scripts/yaniv-games/agent/src/clips, from the Yaniv session). The video is muted, and the voice plays through WebAudio (reliable on iPhone). The idle loop alternates idle/idle2.
- Trades: only ones Midrag named in its brief, plus physiotherapist (the approved script). NO plumbers. Never mock a pro. Wording is "מדורגים במידרג".
- Levels = voice messages: each adds a trade (cards.js LEVELS), 3 lives (one back per message), card time 7 s dropping to 3.6 s. Doing nothing loses in about 14 s. Same deck for everyone per Israeli day; daily record = points.
- Midrag: the crimson strip on every screen, a button on the pause panel, the big button on the end screen. Every link is a real wa.me <a target=_blank>, counted by t.js (contact/whatsapp) + track('click','midrag-agent:<place>'). The game pauses and keeps its state.
- Counting for Midrag's own page (custstats) needs a new kind 'game': PLANNED, NOT DONE. Waiting for Shlomi's OK (Bizdev asked nobody to touch those files).
- Cover/share = a real frame + painted title + Midrag logo, laid out in code (tools/cover.py), with no AI on his face.

**Tutorial:** who you are (his "understands" clip), the card, the pros (tap or drag), 3 lives, Tamir to "לא רלוונטי", try: drag to physio, try: Tamir, Midrag's strip, ready.

**Tests:** tools/t1-play.js (BASE=http://localhost:5333, ALL=1 for 5 sizes: tutorial by touch, a level, a wrong, hands-off, the end).
