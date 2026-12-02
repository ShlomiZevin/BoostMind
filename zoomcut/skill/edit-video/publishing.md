# Publishing - the finished video to his socials

The studio posts the exported video itself (render/publish.mjs, the editor's **Publish** window). Your part: write
the post - caption, hashtags, YouTube title - and put it in the window ready for him. **He presses Publish. You never
do** - a post is public and the APIs can't delete it (Instagram refused a delete; he deleted tests by hand).

## The flow
1. **With every video you make, write its default post** (his rule, 2026-10-25) - don't wait for him to ask. The
   Send window (top bar → **Send**: Test on my phone · Telegram / Email · the socials) opens with it filled in.
2. Write the post (below) and **save it into the window**, without publishing:
   `POST /api/ep/<id>/publish {save: true, platforms: [...], caption, title, options}`
   **`options` always carries `{instagram: {reelsOnly: false}, youtube: {privacy: "public"}}`** - the window sends
   these itself, the API does not: empty `options` = YouTube uploads PRIVATE (the safe fallback). sagi-1 (2026-11-05)
   went up private that way - he: "usually through the studio itself it's going public".
   (or `{afterExport: true, ...}` when he wants it out as soon as an export ends).
   **The hashtags always end with #שלומיוורס** (his rule, 2026-11-02 - "don't forget #שלומיוורס"), in the caption.
   **X takes NO hashtags** (his rule, 2026-11-26 - "no need for # in twitter"): `options.x.text` = the hook / the caption's
   words without the hashtag line - always set it, or X gets the caption (with its hashtags) cut at 280.
   **The caption is never the character's first person** (adam-1, 2026-11-08 - he rewrote "אני שמח לשתף שסגרנו סבב
   גיוס" to "כשהשותף המייסד שמח לבשר…": "זה אף פעם לא אני. זו הדמות"): the post goes out on HIS account, so an "I"
   reads as Shlomi announcing it. Point at the character from outside - a "when <the character> ..." setup line - and
   use only the hashtags he lists when he gives them.
   **At most 5 hashtags, never more** (his rule, 2026-11-09). **#שלומיוורס always.** **A high-tech video (Techy-Tech,
   Hani, office, AI, programmers): EXACTLY these four and nothing else - #הייטק #הייטקס #צרותבהייטק #שלומיוורס** (his
   exact list; I added #חרדים as a "fifth real tag" and he asked why - don't add anything to it). Other videos: up to 5,
   #שלומיוורס always, and **every other hashtag must be one people already use (a real, searched tag) - never an
   invented one** (#חששגזל was invented - wrong); #שלומיוורס is the only made-up tag.
   **A high-tech video always carries #הייטק #צרותבהייטק #הייטקס** (his rule, 2026-11-02) - anything set in the
   high-tech world: Techy-Tech and its people (Tzvika, Gilad, Amir, Ofer, Daniel, Ronit...), Hani the Haredi programmer,
   the Zoom-call sketches, AI / programmers / office life. Nothing else on a high-tech video - just those four, #שלומיוורס last. The Hebrew wording comes from Terra (openai-leonardo skill - never SOL, his rule 2026-11-14) with two of his earlier captions as the
   model (`episodes/*/publish.json`): 2-3 short lines from inside the joke, never explaining it, no emoji, then 4-5
   hashtags. The post lives in `publish.json` in the project folder, so it travels to his other computer with the
   project (the studio online uploads it as soon as it's saved).
2b. **Who's in this video - fill it before he presses Send** (his rule, 2026-11-09: on haredit-5 I left it empty and he
   added Hani, Osnat, Yotam by hand): the Send window's "Who's in this video?" = the cast the video gets ON THE
   SHLOMIVERSE (it lands on each character's page + the wiki). Every character who appears or speaks - leads, the
   one-line visitor, the off-screen voice - character ids from the Characters page (a new one: make the profile first,
   SKILL.md -> Characters). Set it with `POST /api/ep/<id>/cast {cast: [ids]}` (saved in publish.json `cast`) and also
   project.json `characters` (ops `{"op": "project", "set": {"characters": [...]}}`); check the chips in the window.
3. Tell him the caption in the hand-over. He presses **Send**: an up-to-date full export goes out as is, otherwise
   the button exports first (a Quick / Test export is never published). A stale export can't be published.
   **"Publish it" after he approved a file he already got (email / Telegram) = publish THAT file:**
   `POST /api/ep/<id>/publish {platforms, caption, title, options, useLast: true}` - never export again first
   (rosenblum-1-v3-drama, 2026-11-11: I started a full export before publishing - "Why did you export again? We had
   the good version already, which was sent to my email"). `useLast` also passes when the project changed after it.
   Then **send him the TikTok caption on Telegram** (two messages: a one-line header, then the caption alone so a
   long-press copies exactly it) - the TikTok upload doesn't carry it.
4. After it runs: the window and the Jobs history show each platform's result and link. Tell him what to do by hand:
   **Instagram → "Share to Facebook"** on the Reel, **TikTok → the video arrives as a notification in the app's Inbox
   ("ready to edit", not in Drafts) - tap it, paste the caption from Telegram, add a sound, post**.
- Testing the path: `{dry: true}` runs everything but the platform calls. Never a real test post without his OK.

## Each platform - what it takes
| | Goes to | Caption | Hashtags | Limits / notes |
|---|---|---|---|---|
| **Instagram** | Reel - grid + Reels tab (`options.instagram.reelsOnly` for the Reels tab only) | yes, ≤2,200 | in the caption | ≤15 min. @shlomizevin |
| **Facebook** | his personal profile - **no API can post there** | - | - | pick it with Instagram: once the Reel is up the studio sends him a **Telegram reminder** (the Reel link + "⋯ → Share to Facebook") and he shares it |
| **TikTok** | his **drafts** (sandbox app - public posting would need TikTok's audit) | **not with a draft** - the studio sends the caption to his Telegram to paste | in the pasted caption | ≤10 min. He adds a sound in the app |
| **YouTube** | Short (vertical, ≤3 min) on @shlomizevin (owned by shlomi@boostart.io) | description = caption (+ #Shorts added) | in the description | title ≤100 (`title`), `options.youtube.privacy` public / unlisted / private. Public uploads are NOT locked (tested). A new upload can sit under Videos for a while before YouTube files it under Shorts. The API can't edit or delete - he does it in Studio |
| **X** | a post with the video on @ShlomiZevin (his own X app "Sketch Studio", **Pay Per Use** credits, ~1.5¢ a post) | ≤280 (`options.x.text` = its own text, else the caption cut at 280) | **none** (his rule, 2026-11-26) | ≤2:20 on a regular account. **No links** - the studio strips them (a link makes a post ~20¢) |
Connected = its keys in zoomcut/.env (`GET /api/publish/platforms` says which).

## Writing the post
- **Hebrew**, in the character's world - the caption is one more line of the sketch, not a description of it. Read
  the character's profile (how they talk - `node scripts/verse/content.mjs profile <id> --out p.md`) first. Never "parody", never Shlomi's name in a character's voice.
- **A hook in the first line** (it's what shows before "more"): the joke's premise, short - NEVER the video's פוב
  repeated (his rule, 2026-12-02: "I don't like it when the caption is the same as the פוב"); X text the same line. Then at most
  one more line. No emoji walls - one or two at most.
- **Hashtags at the end, 3-5 (never more than 5)**: the character / series (e.g. #טקיטק, #איילתהשחר, #דמוקרטוביץ), the topic of THIS
  video, one or two broad ones (#קומדיה, #סאטירה, #הומור). No #fyp spam, no 20-tag blocks.
- **#שלומיוורס on EVERY video** (his rule, 2026-11-01) - in the caption's hashtags and YouTube's description. NOT on X:
  X has no hashtags at all (his rule, 2026-11-26). Always spelled exactly #שלומיוורס. A caption without it isn't done.
- **A site link only where it works**: Instagram / TikTok captions don't link - write "הלינק בביו" if the video points
  to the character's site; YouTube's description can hold the URL.
- **Per platform**: Instagram + TikTok take the full caption; X gets its own short version (`options.x.text`) - the
  hook / the caption's words, NO hashtags (2026-11-26); YouTube gets a title (the hook, ≤100) and the caption as its description.
- Show him the caption before saving it when it's the first post of a series; afterwards follow what he approved.

## HOW TO BUILD THE CAPTION LINE - the method he called "perfect" (vova-tokens, 2026-12-02)
פוב on the video: "פוב: העובד הוותיק הזה שכל יוזמה להתייעלות עם קלוד רק מבזבזת לו יותר זמן". The caption he loved:
**"הצעה לסדנה הבאה: איך לצאת מסדנאות."** Why it works - build every caption this way:
1. **The character's NEXT line, after the video ends** - not a description, not a summary, not the פוב, not the punchline
   repeated. The video is the scene; the caption is what he says one beat later, deadpan, in his voice.
2. **One more step of the video's own logic, pushed to the absurd.** The video ends on "we need a workshop on being
   efficient at talking about being efficient"; the caption answers inside that logic - the next workshop, on escaping
   workshops. Find the video's mechanism (here: the cure is more of the disease) and apply it once more.
3. **Shaped like a real thing from his world** - a label, a colon, the twist: "הצעה לסדנה הבאה:", like an item on the
   agenda he is sick of. Other shapes of the same kind: "סדר יום לישיבה הבאה: ...", "פידבק לסדנה: ...", "תזכורת: ...",
   "עדכון סטטוס: ...", "שאלה לפולואפ: ..." - pick the document / message his world really produces.
4. **Short: one line, under ~10 words, a full stop at the end.** No emoji, no "tag a friend", no question to the
   audience, no explanation of the joke, no names of the company / the character (the video says them).
5. **Never a word for word line of the script** - the viewer just heard it. New words, same voice.
Write 3-5 candidates the same way, pick the one that is funniest on its own (read it without the video - it should still
land), then the hashtags under it. X text = that line, no hashtags.

## A backlog of videos (2026-10-24: his first 16 Shorts)
`node zoomcut/tools/shorts_backlog.mjs [--dry]` - uploads each finished video PRIVATE with a scheduled `publishAt`
(one a day, 19:00 Israel - YouTube itself releases them, nothing looks like a burst). A new Google app gets ~6
uploads a day (quota): the run waits and retries every 30 min; `zoomcut/work/shorts-backlog.json` keeps what's up, so
it's safe to run again. Edit the VIDEOS list for a new batch (the last export of each video - not drafts, not the
`.email` / `.telegram` copies; Shorts max 3:00). He can cancel or move any scheduled one in YouTube Studio.

## How a publish runs (2026-10-25)
All platforms at once - each its own job in the Jobs list (Instagram, TikTok, YouTube, X; Facebook's reminder waits
for Instagram, it needs the Reel's link). Each goes out once, no retries. TikTok: TWO Telegram messages - the video's name +
"waiting for you to approve in the TikTok app (Inbox → ready to edit)", then the caption ALONE in its own plain message,
so one long-press copies exactly it (his ask; he once posted with an old caption TikTok had kept - 2026-10-25).
**His sites, by themselves:** when a publish ends with any platform out, the studio runs
`render/verse.mjs` as a "Shlomiverse" job (one at a time): done, web copy, the record through the Shlomiverse's publish
API (Terra's title; the list of videos lives in its database since 2026-11-05), live check - the video is on the wiki and the links page, and a Telegram says
so (or why not). A video published before this / a failed one: `POST /api/ep/<id>/site`. Never skip it by hand. YouTube's
"exceeded the number of videos" = the channel's daily upload limit (it opens ~24 h after a batch): the job says so in
plain words; `node zoomcut/tools/yt_when_open.mjs <id> public` uploads it the moment it opens.
