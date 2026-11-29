# Release day - the Noya app + "זה מדויק לי" (prepared 2026-11-29 by the app session; NOTHING here is done)
Runs only on Shlomi's word, by the VRM. Order matters: a step's check passes before the next one. [code] = read in the repo; [?] = not verified, test it on the day.
Addresses: app `/hanoya/app/`, game `/noya-games/not-precise/`, its page in the verse `/play/noya-games-not-precise` [code: game-frame.js builds it].

## A. Before the day (needs no release, but needs a yes)
1. **A human plays both on a real iPhone**: sound, leaving and returning, the share sheet, home screen, Instagram's browser. None of it has been verified. Stop here if sound is broken.
2. **The cover and the art a game needs**: `cover.jpg` 1200x630 (game.json names it; the file does NOT exist), the share picture + og tags for the game and for the app, the launch story picture. All need Shlomi's OK. No pictures were made for these.
3. **Time a round again** (`t3-realtime.js`, 15 rounds a bot): the sentences got longer after draft 3's numbers (careful 282 s, normal 136, careless 57). Decide if it's fine.
4. **Read 300 random sentences** (Voice / VRM). Nobody has.
5. Platform's check of `/hanoya/app/` against the plug-in checklist (own look instead of verse.css, the hash tabs, a real path or not).

## B. Code changes to make on the day, then ONE commit (don't deploy yet)
6. `scripts/releases/noya/app/v3/app.json`: add `"release": "YYYY-MM-DD"` (Israel date of the day). It's the source: `python scripts/hanoya-app/build.py` copies it to `public/hanoya/app/app.json`; editing only the public one is undone by the next build. Without it every day is index 0 forever. [code]
   Bump the two `app.json?v=` (layer.js: v=3, game.js: v=1) and layer.js's own `?v=` in both index pages, or phones keep the file without the date.
7. **`?solo=1` and the way in.** `public/hanoya/app/app.js`: the game button is `/noya-games/not-precise/?solo=1&from=app`. With solo=1 the game never enters the verse: no sign-in, no records. Change it to `/play/noya-games-not-precise`. Not to the bare game address: that one only redirects there and drops the query. [code]
8. **The way back inside the verse's frame.** Today the game knows it came from the app by `?from=app`; through /play that query won't reach it. Replace by: the app's button sets `sessionStorage['hanoya:from']='app'` before leaving, and the game reads that (the frame is the same site and tab). [?] Outside the app nothing sets it, so the feed's player keeps "חזרה למשחקים".
   In the frame a plain link out of the game opens in the whole tab (`_top`) [code], and the app's back link already has no `data-verse-back` [code], so it should land on /hanoya/app/. [?] **Test with a finger**: app -> game -> full screen -> back -> app on "אני היום"; then games feed -> game -> back -> feed. Clear the flag when the game is opened from the feed, or a visitor who used the app earlier gets the wrong button (decide: clear it on app unload is not enough).
   Also test in the frame: the saved insight appears in the app, the extra layer isn't under the verse's own bars, the three buttons on the end screen fit the short frame (~380 px; the game's end screen was only tested from 568 up).
9. `public/noya-games/not-precise/game.json`: `"status": "draft"` -> `"live"`, `"date"` = the day. Add `"max"` to record if wanted (best bot score seen: about 1,660).
10. Remove `noindex` from the game's index.html and the app's index.html; og tags + canonical (from A2). Keep the cookie dialog as it is (VRM's decision).
11. Listings: on `/hanoya/`, TWO links, each a card on the home + a menu line (Shlomi, 2026-11-29): the app (`/hanoya/app/`) and the game (`/play/noya-games-not-precise`) (VRM; the site is built by `scripts/releases/noya/build.py`), links strip, the resident's record, `/all/` (`scripts/all/catalog.py`), the sites table in `zoomcut/skill/edit-video/wiki.md`.
12. Stats: add `noya-games` to `SITES` in `techietech-api/analytics.js` (a search found no `noya-games` there [code]; that `hanoya` is listed is NOT verified [?] - look) and to `SITE` + the game's name to `GAME` in BOTH `public/backstage/index.html` and `v2/site/backstage/index.html` (identical when compared on 2026-11-29 - keep them so), and the `GAME` table of `public/stats/index.html` [?]. Without it the game's visits count as "other".
13. Run everything on the local copy: `t2-play.js`, `t4-words.js`, `t5-cold.js`, `t6-best.js` (scripts/noya-games/not-precise/tools), `t1-app.js` (scripts/hanoya-app). They use `?solo=1` themselves; `t1-app.js` follows the app's game button, so after step 7 its game part has to be adapted.

## C. Going live (VRM's order with the video / stories)
14. Commit, `git pull --rebase --autostash`, push, `python scripts/deploy_check.py`.
15. Deploy the counters first: `cd techietech-api && firebase deploy --only functions:track --project boostmind-b052c` (needs `owner.json`; diff against the deployed source before: only our line may differ).
16. `bash scripts/deploy.sh`. This ships everything pushed by every session, not only ours: read `git log` since the last deploy first.
17. `python scripts/wiki/build.py`, then `node scripts/wiki/push.cjs` (the shlomiverse-content rules): this is what makes the game appear on her page, /games and /play. From here it is public. [code for game.json -> wiki; ? whether /play opens before this step: assume not]
18. `/all/`: `python scripts/all/catalog.py` + deploy `functions:stats`.
19. Events log: `node scripts/stats/event.mjs add --at HH:MM` (the app and the game live).

## D. Checks right after, on the live site, before any announcement
20. Phone: /hanoya/ -> the app -> each tab; daily[0] shows in the app AND on the game's start screen; the app's game button -> /play -> play -> save -> back -> the insight is there.
21. A signed-in round's score is in today's records; a signed-out visitor gets the one free game, then the sign-in (and what the app's player sees there is OK).
22. The counters: one real round with a normal phone user agent, without `t-ignore`; find `site.noya-games`, `game_start|not-precise`, `view|` for both addresses (make-verse-game, step 3). Every other test with `t-ignore`.
23. Tomorrow after midnight, Israel time: daily[1] in both places.
24. Only then: stories, posts, the story's button opens the GAME PAGE address, never /play (make-verse-game, step 9). VRM / Marketing. Never on Shabbat.

## E. Taking it back
- Hide: game.json `"status": "draft"` + wiki build + push (the game leaves the lists); remove both cards and both menu lines from /hanoya/; deploy. The addresses stay open but unlinked; put `noindex` back.
- Whole code back: revert the release commit, push, deploy. Visitors' insights and boards are on their phones and aren't touched.
- Don't delete `public/hanoya/app/app.json` while the game is live: it reads its daily line there (it falls back to daily[0] if the file is missing).

## F. Not in v1, so nobody looks for it on the day
Audio, a daily AI call, reminders, server saving, sign-in in the app, removing one pinned wish, real paths for the tabs.
