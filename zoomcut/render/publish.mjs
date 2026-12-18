// Publish - the exported video to his socials, from the studio. One adapter per platform (below); each says whether
// it is connected (its keys in zoomcut/.env) and posts a file. A project keeps its post in episodes/<id>/publish.json
// (platforms, caption, title, per-platform options, the last results) - NOT episode.json: a write there would make
// the export look older than the project (exportStale) and block publishing it. Export can publish by itself when it
// ends (publish.json afterExport - kept on disk, so a restart in between doesn't lose it).
//   Instagram  Reels (grid + Reels tab, or Reels tab only); Instagram downloads the video from a private one-hour link
//              (a file staged in the Drop bucket's hidden _publish/ folder with a secret download token, deleted after)
//   X          a post with the video (chunked upload, OAuth 1.0a, his own app 'Sketch Studio' on Pay Per Use - about
//              1.5 cents a post; links are taken out of the text, a link makes a post cost ~20 cents) - up to 2:20
//   TikTok     to his TikTok DRAFTS (an unaudited app can't post publicly): he adds a sound and posts in the app. The
//              API takes no caption for a draft - the caption comes to his Telegram, ready to copy into TikTok
//   YouTube    a Short (vertical, up to 3 min), public / unlisted / private
//   Facebook   no app can post to a personal profile: Instagram's own "Share to Facebook" button does it - picked,
//              it sends him a Telegram once the Instagram Reel is up (its link + the step), he shares it himself
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { sendTelegramText, tgEsc, sendTelegram, sizedCopy } from './share.mjs';
import { toVerse, castOf, verseApi, saveSite, namesOf, cleanEndLink, endLinkOf, endLinkFor } from './verse.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function startPublish({ app, ROOT, epDir, readJson, writeJson, recordJob, isStale, keysFresh, saved }) {
  const ENV = path.join(ROOT, '.env');
  const env = () => Object.fromEntries(fs.readFileSync(ENV, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_][A-Z0-9_]*=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  const setEnv = (vals) => {  // (a renewed key goes back into the file)
    const keys = Object.keys(vals);
    let t = fs.readFileSync(ENV, 'utf8').split(/\r?\n/).filter((l) => !keys.some((k) => l.startsWith(k + '='))).join('\n').replace(/\n+$/, '');
    for (const k of keys) t += `\n${k}=${vals[k]}`;
    fs.writeFileSync(ENV, t + '\n');
  };
  const json = async (r) => { const t = await r.text(); try { return JSON.parse(t); } catch { return { raw: t.slice(0, 300) }; } };
  // (one-piece uploads: above ~150 MB gcloud splits the upload into parts, and that path refuses the download token's
  // custom metadata - "Existing custom fields should not exist" - so a 164 MB video never reached Instagram, 2026-11-09)
  const gcloud = (args) => new Promise((ok, fail) => execFile('cmd', ['/c', 'gcloud', ...args],
    { windowsHide: true, maxBuffer: 16 << 20, env: { ...process.env, CLOUDSDK_STORAGE_PARALLEL_COMPOSITE_UPLOAD_ENABLED: 'False' } },
    (e, _o, err) => (e ? fail(new Error(String(err || '').split(/\r?\n/).filter((l) => /ERROR/.test(l)).join(' ') || e.message)) : ok())));
  // a private link to the file - for the platforms that download the video themselves. Staged in the Drop bucket's
  // hidden _publish/ folder with a random download token (the bucket is linked to Firebase Storage: the token is the
  // only way in, the file is unlisted, nothing is public); the returned drop() deletes it
  async function privateLink(file) {
    const obj = `_publish/${crypto.randomBytes(10).toString('hex')}${path.extname(file) || '.mp4'}`;
    const token = crypto.randomUUID();
    await gcloud(['storage', 'cp', file, `gs://boostmind-drop/${obj}`, `--custom-metadata=firebaseStorageDownloadTokens=${token}`]);
    const drop = () => gcloud(['storage', 'rm', `gs://boostmind-drop/${obj}`]).catch(() => {});
    const url = `https://firebasestorage.googleapis.com/v0/b/boostmind-drop/o/${encodeURIComponent(obj)}?alt=media&token=${token}`;
    for (let i = 0; ; i++) {  // (it must answer before the platform is told - right after a write it can take a moment)
      const r = await fetch(url, { headers: { Range: 'bytes=0-0' } }).catch(() => null);
      if (r?.ok) break;
      if (i >= 10) { await drop(); throw new Error(`no private link: ${r ? r.status : 'no answer'}`); }
      await sleep(2000);
    }
    return { url, drop };
  }

  // ---- the platforms ----------------------------------------------------------------------------------------
  const P = {
    instagram: {
      name: 'Instagram', what: 'Reel',
      connected: (e) => (e.IG_TOKEN && e.IG_USER_ID ? { ok: true, handle: '@shlomizevin', until: e.IG_TOKEN_EXPIRES } : { ok: false }),
      limits: { caption: 2200, seconds: 900 },
      async publish(file, post, log) {
        if (telegramOnly(post)) return byHand(file, post, log);
        let e = env();
        if (e.IG_TOKEN_EXPIRES && Date.parse(e.IG_TOKEN_EXPIRES) - Date.now() < 15 * 864e5) {  // renew a key that ends within 15 days
          const r = await json(await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${e.IG_TOKEN}`));
          if (r.access_token) { setEnv({ IG_TOKEN: r.access_token, IG_TOKEN_EXPIRES: new Date(Date.now() + r.expires_in * 1000).toISOString().slice(0, 10) }); e = env(); log('key renewed'); }
        }
        // a paid video goes to the SAME account through Facebook's door (his one approval, 2026-12-13: IGFB_*, his "שלומי זוין" page is only the
        // key to it, nothing is posted there) - the only one that takes the "Paid partnership" label. Not paid, or no such key = as always
        const fb = !!(post.paid && e.IGFB_TOKEN && e.IGFB_USER_ID);
        let G = fb ? 'https://graph.facebook.com/v23.0' : 'https://graph.instagram.com/v23.0', T = fb ? e.IGFB_TOKEN : e.IG_TOKEN, U = fb ? e.IGFB_USER_ID : e.IG_USER_ID;
        const brand = (post.tags?.instagram || '').replace(/^@/, '');
        let sponsor = '';  // the brand's own id puts its name in the label; not found = the label alone
        if (fb && brand) sponsor = (await json(await fetch(`${G}/${U}?fields=${encodeURIComponent(`business_discovery.username(${brand}){id}`)}&access_token=${T}`).catch(() => new Response('{}')))).business_discovery?.id || '';
        log('handing Instagram a private link…');
        const link = await privateLink(file);
        try {
          const base = { media_type: 'REELS', video_url: link.url, caption: withTag(post.caption, post.tags?.instagram, post.tags?.brand), share_to_feed: post.options?.instagram?.reelsOnly ? 'false' : 'true' };
          const tag = brand ? { user_tags: JSON.stringify([{ username: brand }]) } : {}, label = { is_paid_partnership: 'true' };
          // what it's asked with, the fullest first: a refused one is dropped (nothing is up yet - this only prepares the Reel)
          const base0 = fb ? [...(sponsor ? [{ ...label, branded_content_sponsor_ids: `[${sponsor}]`, ...tag }] : []), { ...label, ...tag }, ...(brand ? [label] : [])] : [{ ...tag }, ...(brand ? [{}] : [])];
          // a paid video also INVITES the brand as a collaborator (Instagram's Collab - the Reel shows on their profile once they accept;
          // his ask, Midrag video 2, 2026-12-16: "Instagram, X and YouTube is you"). Refused = the same tries without it
          const collab = post.paid && brand ? { collaborators: JSON.stringify([brand]) } : null;
          const tries = collab ? [...base0.filter((x) => x.user_tags).map((x) => ({ ...x, ...collab })), ...base0] : base0;
          let c = {}, got = {};
          for (const extra of tries) {
            c = await json(await fetch(`${G}/${U}/media`, { method: 'POST', body: new URLSearchParams({ ...base, ...extra, access_token: T }) }));
            got = extra;
            if (c.id) break;
            log(`Instagram: ${c.error?.error_user_msg || c.error?.message || 'refused'}`);
          }
          if (!c.id && fb && e.IG_TOKEN) {  // the label refused altogether: the usual door, and the result says it isn't marked
            G = 'https://graph.instagram.com/v23.0'; T = e.IG_TOKEN; U = e.IG_USER_ID; got = {};
            c = await json(await fetch(`${G}/${U}/media`, { method: 'POST', body: new URLSearchParams({ ...base, access_token: T }) }));
          }
          if (!c.id) throw new Error(c.error?.message || 'Instagram refused the Reel');
          for (let i = 0; i < 200; i++) {  // Instagram downloads and processes it (a minute or two for a long one)
            const s = await json(await fetch(`${G}/${c.id}?fields=status_code,status&access_token=${T}`));
            if (s.status_code === 'FINISHED') break;
            if (s.status_code === 'ERROR' || s.error) throw new Error(s.status || s.error?.message || 'Instagram could not process it');
            log(`Instagram is processing it… ${i * 3}s`, true);
            await sleep(3000);
          }
          const pub = await json(await fetch(`${G}/${U}/media_publish`, { method: 'POST', body: new URLSearchParams({ creation_id: c.id, access_token: T }) }));
          if (!pub.id) throw new Error(pub.error?.message || 'not published');
          const m = await json(await fetch(`${G}/${pub.id}?fields=permalink&access_token=${T}`));
          return { url: m.permalink, note: `posted PUBLIC - ${post.options?.instagram?.reelsOnly ? 'Reels tab only' : 'grid + Reels tab'}${post.paid ? (got.is_paid_partnership ? `, marked as a paid partnership${got.branded_content_sponsor_ids ? ` with @${brand}` : ''}` : ' - NOT marked as a paid partnership, mark it in the app (edit the Reel)') : ''}${brand ? (got.user_tags ? `, @${brand} tagged` : `, @${brand} in the caption`) : ''}${collab ? (got.collaborators ? `, @${brand} invited as a collaborator (Collab - shows on their profile when they accept)` : ` - @${brand} NOT invited as a collaborator (Instagram refused it): invite from the app (edit the Reel → Tag people → Invite collaborator)`) : ''}` };
        } finally { await link.drop(); }
      },
    },

    x: {
      name: 'X', what: 'Post',
      connected: (e) => (e.X_ACCESS_TOKEN && e.X_CONSUMER_KEY ? { ok: true, handle: e.X_HANDLE ? '@' + e.X_HANDLE : '' } : { ok: false }),
      limits: { caption: 280, seconds: 140 },
      async publish(file, post, log) {
        const e = env();
        const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
        const auth = (method, url, query = {}) => {  // OAuth 1.0a (the query is signed; JSON / multipart bodies are not)
          const o = { oauth_consumer_key: e.X_CONSUMER_KEY, oauth_nonce: crypto.randomBytes(16).toString('hex'), oauth_signature_method: 'HMAC-SHA1',
            oauth_timestamp: String(Math.floor(Date.now() / 1000)), oauth_token: e.X_ACCESS_TOKEN, oauth_version: '1.0' };
          const all = { ...o, ...query };
          const base = [method, enc(url), enc(Object.keys(all).sort().map((k) => `${enc(k)}=${enc(all[k])}`).join('&'))].join('&');
          o.oauth_signature = crypto.createHmac('sha1', `${enc(e.X_CONSUMER_SECRET)}&${enc(e.X_ACCESS_SECRET)}`).update(base).digest('base64');
          return 'OAuth ' + Object.keys(o).sort().map((k) => `${enc(k)}="${enc(o[k])}"`).join(', ');
        };
        const U = 'https://api.x.com/2/media/upload', size = fs.statSync(file).size;
        const init = await json(await fetch(`${U}/initialize`, { method: 'POST', headers: { Authorization: auth('POST', `${U}/initialize`), 'Content-Type': 'application/json' },
          body: JSON.stringify({ media_type: 'video/mp4', total_bytes: size, media_category: 'tweet_video' }) }));
        const id = init.data?.id;
        if (!id) throw new Error('X upload: ' + JSON.stringify(init).slice(0, 200));
        const buf = fs.readFileSync(file), CH = 4 * 1048576;
        for (let i = 0, seg = 0; i < size; i += CH, seg++) {
          const form = new FormData();
          form.append('media', new Blob([buf.subarray(i, i + CH)]), 'chunk');
          form.append('segment_index', String(seg));
          const r = await fetch(`${U}/${id}/append`, { method: 'POST', headers: { Authorization: auth('POST', `${U}/${id}/append`) }, body: form });
          if (!r.ok) throw new Error(`X upload piece ${seg}: ${r.status} ${(await r.text()).slice(0, 150)}`);
          log(`uploading to X… ${Math.min(100, Math.round(((i + CH) / size) * 100))}%`, true);
        }
        let fin = await json(await fetch(`${U}/${id}/finalize`, { method: 'POST', headers: { Authorization: auth('POST', `${U}/${id}/finalize`) } }));
        let info = fin.data?.processing_info;
        for (let k = 0; info && info.state !== 'succeeded' && k < 120; k++) {
          if (info.state === 'failed') throw new Error('X could not process the video: ' + (info.error?.message || ''));
          log('X is processing it…', true);
          await sleep((info.check_after_secs || 2) * 1000);
          const q = { command: 'STATUS', media_id: id };
          const st = await json(await fetch(`${U}?command=STATUS&media_id=${id}`, { headers: { Authorization: auth('GET', U, q) } }));
          info = st.data?.processing_info;
        }
        // (no links: on X's Pay Per Use a post with a URL costs ~13x a plain one - his links page is in his X bio)
        const text = withTag(post.options?.x?.text || post.caption, post.tags?.x, post.tags?.brand).replace(/https?:\/\/\S+/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 280);
        const t = await json(await fetch('https://api.x.com/2/tweets', { method: 'POST', headers: { Authorization: auth('POST', 'https://api.x.com/2/tweets'), 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, media: { media_ids: [id] }, ...(post.paid ? { paid_partnership: true } : {}) }) }));  // (paidOf)
        if (!t.data?.id) throw new Error('X post: ' + JSON.stringify(t).slice(0, 200));
        return { url: `https://x.com/${e.X_HANDLE || 'i'}/status/${t.data.id}`, note: `posted PUBLIC${post.paid ? ', marked as a paid partnership' : ''}${post.tags?.x ? `, ${post.tags.x} tagged` : ''}` };
      },
    },

    tiktok: {
      name: 'TikTok', what: 'Draft',
      connected: (e) => (e.TT_REFRESH_TOKEN && e.TT_CLIENT_KEY ? { ok: true, handle: e.TT_HANDLE ? '@' + e.TT_HANDLE : '', note: 'to your drafts' } : { ok: false }),
      limits: { caption: 0, seconds: 600 },
      async publish(file, post, log) {
        const e = env();
        const tok = await json(await fetch('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ client_key: e.TT_CLIENT_KEY, client_secret: e.TT_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: e.TT_REFRESH_TOKEN }) }));
        if (!tok.access_token) throw new Error('TikTok key: ' + (tok.error_description || tok.error || 'not renewed'));
        if (tok.refresh_token && tok.refresh_token !== e.TT_REFRESH_TOKEN) setEnv({ TT_REFRESH_TOKEN: tok.refresh_token });
        const size = fs.statSync(file).size, CH = size <= 64 * 1048576 ? size : 10 * 1048576, n = Math.floor(size / CH);
        const init = await json(await fetch('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', { method: 'POST',
          headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' },
          body: JSON.stringify({ source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: CH, total_chunk_count: n } }) }));
        if (!init.data?.upload_url) throw new Error('TikTok: ' + (init.error?.message || JSON.stringify(init).slice(0, 200)));
        const buf = fs.readFileSync(file);
        for (let k = 0; k < n; k++) {  // (the last piece takes the rest)
          const a = k * CH, b = k === n - 1 ? size : a + CH;
          const r = await fetch(init.data.upload_url, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${a}-${b - 1}/${size}` }, body: buf.subarray(a, b) });
          if (!r.ok) throw new Error(`TikTok upload piece ${k}: ${r.status}`);
          log(`uploading to TikTok… ${Math.round((b / size) * 100)}%`, true);
        }
        for (let k = 0; k < 60; k++) {
          const s = await json(await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', { method: 'POST',
            headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify({ publish_id: init.data.publish_id }) }));
          const st = s.data?.status;
          if (st === 'SEND_TO_USER_INBOX' || st === 'PUBLISH_COMPLETE') {
            // (a draft can't carry text) - a Telegram that it's waiting for him in the app (the video's name, the steps),
            // then the caption ALONE in its own plain message: one long-press copies exactly it (his ask, 2026-10-25)
            const name = post.name || path.basename(file, '.mp4');
            const cap = (post.caption || '').trim();
            const sent = await sendTelegramText(`📱 <b>TikTok – ${tgEsc(name)}</b>\nWaiting for you to approve: TikTok → Inbox → "ready to edit" → add a sound → Post.\n\n`
              + (post.customer ? `Branded content on + add ${tgEsc(post.customer.brand)} as collaborator.\n\n` : '')
              + (cap ? 'The caption is the next message - long-press it, Copy, paste it in TikTok.' : 'No caption was set for this video.'), { html: true })
              .then(async () => { if (cap) await sendTelegramText(cap); return true; }).catch(() => false);
            return { url: null, note: `Waiting for you in the TikTok app (Inbox → "ready to edit")${sent ? ' - details and the caption in your Telegram' : ''}` };
          }
          if (st === 'FAILED') throw new Error('TikTok: ' + (s.data?.fail_reason || 'failed'));
          log('TikTok is processing it…', true);
          await sleep(3000);
        }
        return { url: null, note: 'Sent - it should appear in your TikTok drafts' };
      },
    },

    youtube: {
      name: 'YouTube', what: 'Short',
      connected: (e) => (e.YT_REFRESH_TOKEN && e.YT_CLIENT_ID ? { ok: true, handle: e.YT_CHANNEL || '' } : { ok: false }),
      limits: { caption: 5000, title: 100, seconds: 180 },
      async publish(file, post, log) {
        const e = env();
        const tok = await json(await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ client_id: e.YT_CLIENT_ID, client_secret: e.YT_CLIENT_SECRET, refresh_token: e.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) }));
        if (!tok.access_token) throw new Error('YouTube key: ' + (tok.error_description || tok.error || 'not renewed'));
        const size = fs.statSync(file).size;
        const title = (post.title || post.caption || 'Short').split('\n')[0].slice(0, 100);
        // (each platform's options under its own name, as the window saves them). Unknown or missing -> PRIVATE, never
        // the platform's default: a post that can't read its setting must not go public
        const privacy = ['public', 'unlisted', 'private'].includes(post.options?.youtube?.privacy) ? post.options.youtube.privacy : 'private';
        // #Shorts in the description helps YouTube file a vertical video under Shorts right away
        const cap = withTag(post.caption, post.tags?.youtube, post.tags?.brand);
        const description = /#shorts/i.test(cap) ? cap : `${cap}\n\n#Shorts`.trim();
        // the brand linked to the video officially (it sees the numbers and may boost it - his call). YouTube may refuse the link (not every
        // channel can): this first call only opens the upload, nothing is up yet, so it's asked again without the link
        let partner = post.paid ? post.tags?.youtube : null;
        const open = () => fetch(`https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status${post.paid ? ',paidProductPlacementDetails' : ''}${partner ? ',brandPartner' : ''}`, { method: 'POST',
          headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(size) },
          body: JSON.stringify({ snippet: { title, description, categoryId: '23' },
            status: { privacyStatus: privacy, selfDeclaredMadeForKids: false },
            ...(post.paid ? { paidProductPlacementDetails: { hasPaidProductPlacement: true } } : {}), ...(partner ? { brandPartner: { channelHandle: partner } } : {}) }) });  // "Includes paid promotion" (paidOf)
        let init = await open();
        const asked = partner;
        if (partner && !init.headers.get('location') && [400, 403].includes(init.status)) { log(`YouTube didn't take ${partner} as the brand partner - uploading without the link`); partner = null; init = await open(); }
        const at = init.headers.get('location');
        if (!at) {
          const txt = await init.text();
          if (/exceeded the number of videos|uploadLimitExceeded/i.test(txt)) throw new Error("YouTube's daily upload limit for your channel - try again in a few hours (Send → only YouTube), or verify the channel: youtube.com/verify");
          throw new Error('YouTube: ' + txt.slice(0, 200));
        }
        log('uploading to YouTube…', true);
        const v = await json(await fetch(at, { method: 'PUT', headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) }, body: fs.readFileSync(file) }));
        if (!v.id) throw new Error('YouTube: ' + JSON.stringify(v).slice(0, 200));
        // (the log says the visibility YouTube actually gave it)
        const got = v.status?.privacyStatus || 'unknown';
        return { url: `https://youtube.com/shorts/${v.id}`, note: `uploaded as ${got.toUpperCase()}${got !== privacy ? ` (asked ${privacy})` : ''}${post.paid ? (v.paidProductPlacementDetails?.hasPaidProductPlacement ? ', marked as paid promotion' : ' - NOT marked as paid promotion, tick it in YouTube Studio') : ''}${post.tags?.youtube ? `, ${post.tags.youtube} in the description` : ''}${asked ? (v.brandPartner?.channelId ? ', linked as the brand partner' : ' - not linked as the brand partner') : ''}` };
      },
    },

    facebook: {
      name: 'Facebook', what: 'Reel',
      connected: () => ({ ok: true, note: 'a Telegram reminder - you share the Instagram Reel to Facebook' }),
      limits: {},
      async publish(file, post, log, items) {  // (runs after Instagram - ORDER)
        // this run's Reel, else the one already up (Facebook picked on its own, later)
        const ig = items?.instagram?.state === 'done' ? items.instagram : post.published?.instagram;
        if (post.customer && !ig?.url) return { url: null, note: 'after the Reel is up on Instagram: ⋯ → "Share to Facebook"' };
        if (!ig?.url) throw new Error('Instagram didn\'t go out - nothing to share to Facebook');
        await sendTelegramText(`Your Instagram Reel is up ✓\n${ig.url}\n\nNow Facebook: open it in Instagram → ⋯ → "Share to Facebook"`);
        return { url: ig.url, note: 'Telegram reminder sent - share the Reel to Facebook from Instagram' };
      },
    },
  };
  // A CUSTOMER'S VIDEO posts to Instagram like any other (his call, 2026-12-12 - it replaced "always by hand" of 2026-12-09).
  // The Send window says whose video it is, and Instagram there has one more choice: "Only to my Telegram"
  // (options.instagram.telegramOnly) - then the video comes to his Telegram, the caption alone (exactly as written - never a
  // word added), and what to set while posting from the app. Since 2026-12-13 a public one gets Instagram's
  // paid-partnership label and the brand's tag by itself (IGFB_TOKEN, see instagram.publish).
  // A customer's project = episode.json "script": "customers/<id>"; the brand = that script's record.
  const telegramOnly = (post) => !!(post.customer && post.options?.instagram?.telegramOnly);
  const brands = {};  // script record id -> its brand (the window asks every second or so while a publish runs)
  async function customerOf(id) {
    const m = /^customers\/([a-z0-9-]+)$/.exec(readJson(epFile(id), {}).script || '');
    if (!m) return null;
    if (!brands[m[1]]) {
      const look = import(pathToFileURL(path.join(ROOT, '..', 'scripts', 'script-review', 'review.mjs')).href).then((r) => r.get(m[1])).then((r) => r?.brand || '').catch(() => '');
      const brand = await Promise.race([look, sleep(4000).then(() => '')]);  // (offline / slow: the window still opens)
      if (brand) brands[m[1]] = brand;
    }
    return { rid: m[1], brand: brands[m[1]] || 'the brand' };
  }
  // PAID (his ask, 2026-12-13): YouTube and X want a paid video declared in their own setting, not only in the words - the studio sets it
  // by itself. Paid = a customer's project, a customer's button at its end (a short version has no script link), or a caption that says so
  // outright ("פרסומת" alone may be a joke). Publish.tsx `declared` shows it before sending - keep the two the same.
  const saysPaid = (t) => /ממומן על[ -]ידי|ממומן ע["״']י|שותפות בתשלום|\bpaid partnership\b|#ad\b/i.test(t || '');
  const paidOf = (customer, id, caption) => !!(customer || endLinkOf(epDir(id))?.paid || saysPaid(caption));
  // THE BRAND TAGGED on Instagram, X and YouTube by itself (his call, 2026-12-13: "you can tag, and they do what they want - they pay me for it").
  // Its accounts = the customer's record (the brand types them on its agreement; scripts/customers/customer.mjs socials), by the brand's
  // name; TAGS = when the site can't be reached. One video's own: publish.json `tags` {instagram, x, youtube}, `false` = no tag.
  const custs = { at: 0, list: [], job: null };
  async function customersNow() {
    if (Date.now() - custs.at > 60e3 && !custs.job) custs.job = (async () => {
      const { ownerKey } = await import(pathToFileURL(path.join(ROOT, '..', 'scripts', 'owner-key.mjs')).href);
      const r = await fetch('https://europe-west1-boostmind-b052c.cloudfunctions.net/verseOwner?op=customerList', { method: 'POST', headers: { authorization: 'Key ' + ownerKey(), 'content-type': 'application/json' }, body: '{}' });
      if (r.ok) custs.list = (await r.json()).customers || [];
    })().catch(() => {}).finally(() => { custs.at = Date.now(); custs.job = null; });
    if (custs.job) await Promise.race([custs.job, sleep(5000)]);  // (offline / slow: the last list, else TAGS)
    return custs.list;
  }
  const TAGS = { 'מידרג': { instagram: '@midrag', x: '@midragltd', youtube: '@MidragOfficial' } };
  async function tagsOf(customer, id) {
    const own = readJson(pubFile(id), {}).tags;
    if (own === false) return {};
    const brand = customer?.brand || '', paid = endLinkOf(epDir(id))?.paid || '';
    const has = (b) => b && b.length > 1 && [brand, paid].some((n) => typeof n === 'string' && n.includes(b));
    const of = Object.keys(TAGS).find(has), known = { ...(TAGS[of] || {}) };
    let name = of;
    if (typeof brand === 'string' && (brand || typeof paid === 'string' && paid)) {
      const c = (await customersNow()).find((x) => [x.name, ...(x.aka || [])].some(has));
      if (c) { name = [c.name, ...(c.aka || [])].find(has); for (const n of ['instagram', 'x', 'youtube']) if (c.socials?.[n]) known[n] = '@' + c.socials[n]; }
    }
    return { ...known, ...(own || {}), brand: name || brand || paid };
  }
  // the @name goes right after "ממומן על ידי <brand>" (so X's 280 cut never takes it), else on a line of its own at the top
  function withTag(text, tag, brand) {
    text = text || '';
    if (!tag || text.toLowerCase().includes(tag.toLowerCase())) return text;
    // (also "בשיתוף <brand>" - his agreed caption for Midrag video 2 says it that way, 2026-12-16: "just tag them in the right place")
    const at = brand ? text.search(new RegExp(`(ממומן (על[ -]ידי|ע["״']י)|בשיתוף) ${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)) : -1;
    if (at < 0) return `בשיתוף ${tag}\n\n${text}`.trim();
    const end = text.indexOf(brand, at) + brand.length;
    return `${text.slice(0, end)} ${tag}${text.slice(end)}`;
  }
  async function byHand(file, post, log) {
    log('a customer\'s video - sending it to your Telegram to post from the app…');
    const send = await sizedCopy(file, 'telegram', () => {});
    const cap = (post.caption || '').trim(), b = post.customer.brand;
    await sendTelegram({ file: send, caption: `📸 Instagram – ${post.name}\nA customer's video (${b}): post it yourself from the Instagram app.${send === file ? '' : ' (the copy Telegram takes - the full file is over 50 MB)'}` });
    if (cap) await sendTelegramText(cap);
    await sendTelegramText(`While posting on Instagram: Advanced settings → Add paid partnership label → ${b}, and Tag people → Invite collaborator → ${b}.${cap ? ' The caption is the message above - long-press, Copy.' : ' No caption was set for this video.'}`);
    return { url: null, note: `A customer's video - in your Telegram to post from the Instagram app (paid partnership + ${b} as collaborator)` };
  }

  const ORDER = ['instagram', 'tiktok', 'youtube', 'x', 'facebook'];

  // ---- runs ---------------------------------------------------------------------------------------------------
  const runs = {};  // id -> { running, started, items: { platform: { state, log, url, note, error } } }
  const epFile = (id) => path.join(epDir(id), 'episode.json');  // (read only: the title)
  const pubFile = (id) => path.join(epDir(id), 'publish.json');
  const master = (id) => path.join(epDir(id), 'out', `${id}.mp4`);
  // the socials get the socials' version when the project has one (project.split - the ending only on the Shlomiverse,
  // his ask 2026-11-17): out/<id>.social.mp4, made by the same export (an export deletes the old one first, so one that is
  // there is this export's). The Shlomiverse - site() / verse.mjs - always gets the whole video, master().
  const forSocials = (id) => {
    const s = path.join(epDir(id), 'out', `${id}.social.mp4`);
    return readJson(path.join(epDir(id), 'project.json'), {})?.split?.at > 0 && fs.existsSync(s) ? s : master(id);
  };
  // where the video is already up: { platform: { at, url } } - publish.json's `published`, plus what came before it
  // (the Jobs history and the last run), so videos published before 2026-11-01 show theirs too
  function publishedOf(id) {
    const out = {}, pj = readJson(pubFile(id), {});
    const add = (p, at, url) => { if (P[p] && at && !(out[p]?.at >= at)) out[p] = { at, url: url || null }; };
    for (const j of readJson(path.join(path.dirname(epDir(id)), '_jobs.json'), [])) {
      if (j.id === id && j.kind === 'publish' && j.ok) add(j.channel, j.ended, (String(j.line).match(/https?:\/\/\S+/) || [])[0]);
    }
    for (const [p, v] of Object.entries(pj.last?.items || {})) if (v.state === 'done') add(p, pj.last.at, v.url);
    for (const [p, v] of Object.entries(pj.published || {})) add(p, v.at, v.url);
    return out;
  }
  // a Quick check or the phone test - shown in the window, never published (the newest of the two)
  const draftOf = (id) => [`${id}.test.mp4`, `${id}.draft.mp4`].map((n) => path.join(epDir(id), 'out', n)).filter((f) => fs.existsSync(f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || path.join(epDir(id), 'out', `${id}.draft.mp4`);
  function run(id, post, dry = false) {
    if (runs[id]?.running) return runs[id];
    const file = forSocials(id);
    post = { ...post, platforms: ORDER.filter((p) => post.platforms.includes(p)), name: readJson(epFile(id), {}).title || id, published: publishedOf(id) };  // (Instagram before Facebook's reminder; the video's name for messages)
    const r = (runs[id] = { running: true, started: Date.now(), items: Object.fromEntries(post.platforms.map((p) => [p, { state: 'waiting', log: [] }])) });
    (async () => {
      post.customer = await customerOf(id).catch(() => null);
      post.paid = paidOf(post.customer, id, post.caption);
      post.tags = await tagsOf(post.customer, id).catch(() => ({}));
      await Promise.resolve(keysFresh?.()).catch(() => {});  // (another computer may have renewed a token: the newest first)
      // every platform at once (his ask, 2026-10-25) - each its own job in the Jobs list; Facebook's reminder waits for
      // Instagram (it needs the Reel's link). Each goes out once: no retries.
      const one = async (p) => {
        const it = r.items[p], A = P[p];
        it.started = Date.now();
        const log = (m, replace) => { if (replace && it.log.length) it.log[it.log.length - 1] = m; else it.log.push(m); };
        if (!A?.publish || (!dry && !A.connected(env()).ok)) { it.state = 'skipped'; it.error = 'not connected'; return; }
        it.state = 'publishing';
        try {
          // (dry: everything but the platform call - a test of the path, nothing goes out)
          const res = dry ? (log('dry run - nothing sent'), await sleep(300), { url: null, note: `dry run: ${path.basename(file)} → ${p === 'instagram' && telegramOnly(post) ? 'your Telegram (not Instagram)' : A.name}` }) : await A.publish(file, post, log, r.items);
          Object.assign(it, { state: 'done', url: res.url || null, note: res.note || '' });
        } catch (e) { Object.assign(it, { state: 'failed', error: String(e.message || e).slice(0, 300) }); }
        it.ended = Date.now();
        if (!dry) recordJob({ id, kind: 'publish', channel: p, started: it.started, ended: Date.now(), ok: it.state === 'done', line: it.state === 'done' ? `${A.name}: ${it.url || it.note}` : `${A.name}: ${it.error}` });
      };
      const tasks = {};
      for (const p of post.platforms) if (p !== 'facebook') tasks[p] = one(p);
      if (post.platforms.includes('facebook')) tasks.facebook = (tasks.instagram || Promise.resolve()).then(() => one('facebook'));
      await Promise.all(Object.values(tasks));
      r.running = false; r.ended = Date.now();
      if (dry) return;
      const pj = readJson(pubFile(id), {});  // the results stay with the project; `published` = where it's up, kept across runs
      const up = Object.fromEntries(Object.entries(r.items).filter(([, v]) => v.state === 'done').map(([k, v]) => [k, { at: v.ended || r.ended, url: v.url || null }]));
      writeJson(pubFile(id), { ...pj, afterExport: false, published: { ...publishedOf(id), ...up }, last: { at: r.ended, items: Object.fromEntries(Object.entries(r.items).map(([k, v]) => [k, { state: v.state, url: v.url, note: v.note, error: v.error }])) } });
      if (Object.values(r.items).some((it) => it.state === 'done') && !id.startsWith('_')) {  // out on a social -> on his sites too (a hidden _test project never)
        site(id);
        released(id, post.name, file).then((url) => sendTelegramText(`📲 ${post.name} - clean, to save to Photos (open → Share → Save Video):\n${url}`).catch(() => {})).catch((e) => recordJob({ id, kind: 'send', channel: 'drop', started: r.ended, ended: Date.now(), ok: false, line: `Not in the Drop's Released: ${String(e.message || e).slice(0, 200)}` }));
      }
      const failed = post.platforms.filter((p) => r.items[p].state === 'failed');
      if (failed.length) handBack(id, post, failed.map((p) => [P[p].name, r.items[p].error]), file);
    })();
    return r;
  }

  // RELEASED (his ask, gym-3 2026-12-18): the clean file that went to the socials (no Shlomiverse logo - the site's download adds
  // one) waits in the Drop's hidden _released/<id>.mp4, with a line in _released/index.json [{id, title, at, size}], newest first.
  // The Drop's "Released" window lists them with a Save to Photos button (he posts it to Facebook by hand). "_" folders never
  // come down to the studio, so nothing reaches his projects.
  async function released(id, title, file) {
    // its own link (a Firebase download token; served inline as video/mp4, no attachment): on the iPhone it opens the player ->
    // Share -> Save Video = Photos, never Files (his rule, 2026-12-18: "the most important thing in the world")
    const token = crypto.randomUUID(), obj = `_released/${id}.mp4`;
    await gcloud(['storage', 'cp', file, `gs://boostmind-drop/${obj}`, '--content-type=video/mp4', `--custom-metadata=firebaseStorageDownloadTokens=${token}`]);
    const url = `https://firebasestorage.googleapis.com/v0/b/boostmind-drop/o/${encodeURIComponent(obj)}?alt=media&token=${token}`;
    const tmp = path.join(ROOT, 'episodes', '_cloud', `released-${process.pid}.json`);
    fs.mkdirSync(path.dirname(tmp), { recursive: true });
    let list = [];
    try { await gcloud(['storage', 'cp', 'gs://boostmind-drop/_released/index.json', tmp]); list = JSON.parse(fs.readFileSync(tmp, 'utf8')); } catch {}
    list = [{ id, title, at: Date.now(), size: fs.statSync(file).size, url }, ...(Array.isArray(list) ? list : []).filter((x) => x.id !== id)];
    fs.writeFileSync(tmp, JSON.stringify(list));
    try { await gcloud(['storage', 'cp', tmp, 'gs://boostmind-drop/_released/index.json']); } finally { fs.rmSync(tmp, { force: true }); }
    return url;
  }

  // a platform refused it (TikTok's "too many pending shares", a lost key...) -> the video comes to his Telegram so he
  // uploads it by hand (his ask, 2026-10-30): the full-quality export itself, or - over the bot's 50 MB - the best copy
  // that fits (Telegram's limit); then the caption alone, one long-press to copy. A "send" job in the Jobs list.
  async function handBack(id, post, failed, file) {
    const started = Date.now();
    try {
      const send = await sizedCopy(file, 'telegram', () => {});
      const full = send === file;
      const why = failed.map(([n, e]) => `${n}: ${e}`).join('\n');
      await sendTelegram({ file: send, caption: `⚠ ${post.name} - didn't go out on ${failed.map(([n]) => n).join(', ')}:\n${why}`.slice(0, 850)
        + `\n\nHere it is ${full ? 'in full quality' : 'as big as Telegram takes (the full file is over 50 MB)'} - upload it by hand.${post.caption.trim() ? ' The caption is the next message.' : ''}` });
      if (post.caption.trim()) await sendTelegramText(post.caption.trim());
      recordJob({ id, kind: 'send', channel: 'telegram', started, ended: Date.now(), ok: true, line: `✓ ${failed.map(([n]) => n).join(', ')} failed - the video is in your Telegram to upload by hand` });
    } catch (e) {
      recordJob({ id, kind: 'send', channel: 'telegram', started, ended: Date.now(), ok: false, line: `Couldn't send it to your Telegram: ${String(e.message || e).slice(0, 200)}` });
    }
  }

  // ---- his sites: a published video goes on the Shlomiverse (the wiki + the links page) by itself, every time - videos
  // whose sessions skipped the wiki steps were missing there (2026-10-25). Since 2026-11-05 through the Shlomiverse's
  // publish API (verse.mjs: done, web copy, upload, the record - its Terra writes title / teaser); before that API is
  // live (or with no VERSE_PUBLISH_KEY) the old way, scripts/wiki/publish_site.py (build + push from this computer).
  // A "site" job, one at a time, its lines the job's log, a Telegram with the link or the error.
  const BM = path.resolve(ROOT, '..');
  const sites = { queue: [], cur: null };
  function site(id) {
    if (sites.cur?.id === id || sites.queue.includes(id)) return { queued: true };
    sites.queue.push(id);
    pumpSites();
    return { queued: true };
  }
  function pumpSites() {
    if (sites.cur || !sites.queue.length) return;
    const id = sites.queue.shift();
    const cur = (sites.cur = { id, started: Date.now(), log: [] });
    let buf = '';
    const take = (d) => { buf += d; const ls = buf.split(/\r?\n/); buf = ls.pop(); for (const l of ls) if (l.trim()) cur.log.push(l.trimEnd()); };
    let over = false;  // ('error' and 'close' can both come)
    const end = async (code) => {
      if (over) return;
      over = true;
      if (buf.trim()) cur.log.push(buf.trim());
      const ok = code === 0;
      const done = cur.log.filter((l) => l.startsWith('✔')), warn = cur.log.filter((l) => l.trim().startsWith('!'));
      recordJob({ id, kind: 'site', started: cur.started, ended: Date.now(), ok, line: ok ? done.at(-1) || 'on the Shlomiverse' : cur.log.at(-1) || `failed (${code})` });
      await sendTelegramText(ok ? `🌐 On the Shlomiverse ✓\n${done.join('\n')}${warn.length ? '\n\n' + warn.join('\n') : ''}`
        : `⚠ ${id} didn't go up on the Shlomiverse (the wiki / links page):\n${cur.log.slice(-6).join('\n')}\n\nRun it again: POST /api/ep/${id}/site`).catch(() => {});
      sites.cur = null;
      pumpSites();
    };
    const oldWay = () => {
      const ch = spawn('python', ['scripts/wiki/publish_site.py', id], { cwd: BM, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
      ch.stdout.on('data', take); ch.stderr.on('data', take);
      ch.on('close', end);
      ch.on('error', (e) => { cur.log.push(String(e.message || e)); end(-1); });
    };
    const key = env().VERSE_PUBLISH_KEY;
    if (!key) return oldWay();
    toVerse({ id, dir: epDir(id), ROOT, key, port: Number(process.env.PORT || 4747), log: (l) => cur.log.push(l) })
      .then(() => { saved?.(id); end(0); })
      .catch((e) => { if (e.notLive) return oldWay(); cur.log.push(String(e.message || e)); end(1); });
  }
  // who's in the video on the Shlomiverse (Send, "On the Shlomiverse"): his picks go in publish.json `cast` (the
  // profiles' / project's own stay as they are); a video already up there gets its new cast at once (op=video)
  app.post('/api/ep/:id/cast', async (q, res) => {
    const id = q.params.id, dir = epDir(id);
    const fixed = (await castOf(ROOT, id, dir, true).catch(() => [])).filter((c) => c.fixed).map((c) => c.id);
    const pick = [...new Set((q.body?.cast || []).map(String))].filter((c) => !fixed.includes(c));
    writeJson(pubFile(id), { ...readJson(pubFile(id), {}), cast: pick });
    saved?.(id);
    const cast = await castOf(ROOT, id, dir, true).catch(() => []), pj = readJson(pubFile(id), {}), key = env().VERSE_PUBLISH_KEY;
    let site = pj.site || null, error = null;
    if (key && cast.length) {
      try {
        const api = verseApi(key), up = await api({ op: 'get', id }).catch(() => null);  // (only a video already up there)
        if (!up) return res.json({ cast, site, error });
        const out = await api({ op: 'video', id, cast: cast.map((c) => c.id) });
        site ||= { url: up.url, title: up.title };
        site = { ...site, at: Date.now(), cast: out.video?.cast || cast.map((c) => c.id), castBy: 'sent' };
        saveSite(dir, site);
      } catch (e) { error = String(e.message || e).slice(0, 200); }
    }
    res.json({ cast, site, error });
  });
  // the link at the end of the video on the Shlomiverse (Send, "On the Shlomiverse"): kept in publish.json endLink, sent with
  // the video; a video already up there gets it at once. An empty url takes it off.
  app.post('/api/ep/:id/endlink', async (q, res) => {
    const id = q.params.id, dir = epDir(id), was = endLinkOf(dir);
    const c = await customerOf(id).catch(() => null);
    const { link, error: bad } = cleanEndLink(q.body, c && c.brand !== 'the brand' ? c.brand : was?.paid || c?.brand || '');  // (a copy of a customer's video - a short version - has no script link: it stays paid)
    if (bad) return res.status(400).json({ error: bad });
    if (JSON.stringify(link) === JSON.stringify(was ?? null)) return res.json({ endLink: link });
    writeJson(pubFile(id), { ...readJson(pubFile(id), {}), endLink: link });
    saved?.(id);
    const key = env().VERSE_PUBLISH_KEY;
    let live = false, error = null;
    if (key && readJson(pubFile(id), {}).site) {
      try { const api = verseApi(key); if (await api({ op: 'get', id }).catch(() => null)) { await api({ op: 'video', id, endLink: await endLinkFor(dir, id) }); live = true; } }
      catch (e) { error = String(e.message || e).slice(0, 200); }
    }
    res.json({ endLink: link, live, error });
  });
  // the video as the Shlomiverse has it now (Send shows its cast when the project knows none - a cast fixed there)
  app.get('/api/ep/:id/verse', async (q, res) => {
    const key = env().VERSE_PUBLISH_KEY;
    if (!key) return res.json({ found: false });
    try {
      const v = await verseApi(key)({ op: 'get', id: q.params.id });
      const ids = v.cast || [], names = await namesOf(ROOT, ids);
      res.json({ found: true, url: v.url, live: v.live, cast: ids.map((c, i) => ({ id: c, name: names[i], fixed: false })) });
    } catch { res.json({ found: false }); }
  });
  // by hand: a video published before this, or one whose site job failed
  app.post('/api/ep/:id/site', (q, res) => {
    if (readJson(epFile(q.params.id), {}).greeting) return res.status(400).json({ error: 'A personal greeting never goes on the Shlomiverse - Send shows its own steps' });
    if (!fs.existsSync(master(q.params.id))) return res.status(400).json({ error: 'No full export of this video' });
    res.json(site(q.params.id));
  });
  const postOf = (body) => ({ platforms: (body.platforms || []).filter((p) => P[p]?.publish), caption: String(body.caption || ''), title: String(body.title || ''), options: body.options || {} });
  // (saved: the studio online sends the post up at once - it travels to his other computer with the project)
  const savePost = (id, post, afterExport, dry = false) => { writeJson(pubFile(id), { ...readJson(pubFile(id), {}), ...post, afterExport: !!afterExport, dry: !!dry }); saved?.(id); };

  app.get('/api/publish/platforms', (_q, res) => {
    const e = env();
    res.json(ORDER.map((id) => ({ id, name: P[id].name, what: P[id].what, manual: !!P[id].manual, limits: P[id].limits, ...P[id].connected(e) })));
  });
  // the project's post (what he last chose) + the run now / the last results
  app.get('/api/ep/:id/publish', async (q, res) => {
    const cust = await customerOf(q.params.id).catch(() => null);
    const e = readJson(epFile(q.params.id), {}), f = forSocials(q.params.id), pj = readJson(pubFile(q.params.id), null);
    let file = null;  // what would go out: the file, its size and when it was exported (the window shows it before he clicks)
    try { const st = fs.statSync(f); file = { name: path.basename(f), size: st.size, exported: st.mtimeMs, stale: !!isStale(q.params.id), social: f !== master(q.params.id) }; } catch {}
    let draft = null;  // a Quick check (half size) - shown in the window, never published
    try { draft = { exported: fs.statSync(draftOf(q.params.id)).mtimeMs }; } catch {}
    res.json({ post: pj, run: runs[q.params.id] || null, published: publishedOf(q.params.id), title: e.title || q.params.id, file, draft, customer: cust, declaresPaid: true, instagramPaid: !!env().IGFB_TOKEN, tags: await tagsOf(cust, q.params.id).catch(() => ({})),
      cast: await castOf(ROOT, q.params.id, epDir(q.params.id), true).catch(() => []), endLink: pj?.endLink || null, site: pj?.site || null, siting: sites.cur?.id === q.params.id || sites.queue.includes(q.params.id) });
  });
  // the video the window shows: the full export, else the Quick check draft
  app.get('/api/ep/:id/publish/video', (q, res) => {
    const f = [forSocials(q.params.id), draftOf(q.params.id)].find((x) => fs.existsSync(x));
    if (!f) return res.status(404).end();
    res.sendFile(f);
  });
  // publish the current export now; {afterExport: true} only saves it - the export publishes when it ends well.
  // {dry: true}: the whole path without the platform calls (a test - nothing goes out)
  app.post('/api/ep/:id/publish', (q, res) => {
    const id = q.params.id, post = postOf(q.body || {});
    if (q.body?.afterExport) { savePost(id, post, true, !!q.body?.dry); return res.json({ saved: true }); }
    // {save: true}: only fills the Publish window (a session prepares caption / title / platforms - he presses Publish)
    if (q.body?.save) { savePost(id, post, !!readJson(pubFile(id), {}).afterExport); return res.json({ saved: true }); }
    if (readJson(epFile(id), {}).greeting) return res.status(400).json({ error: 'A personal greeting never goes to the socials - Send shows its own steps' });
    if (!post.platforms.length) return res.status(400).json({ error: 'Pick where to publish' });
    if (!fs.existsSync(master(id))) return res.status(400).json({ error: 'Export the video first' });
    // never a file older than his last change (public and can't be undone) - export again first, unless he picked
    // "the last export as is" in the window ({useLast}, his ask 2026-11-01). Checked before anything is written
    // (publish.json isn't watched by exportStale anyway)
    if (isStale(id) && !q.body?.useLast) return res.status(409).json({ error: 'The video changed after this export - export again first' });
    if (runs[id]?.running) return res.status(409).json({ error: 'Already publishing this video' });
    savePost(id, post, false);
    res.json({ run: run(id, post, !!q.body?.dry) });  // (once: no retries - a failed platform says so, he decides)
  });

  // an export ended well: publish if it was asked to (a quick draft never goes out)
  return {
    afterExport(id, quick) {
      const pj = readJson(pubFile(id), {});
      if (quick || !pj.afterExport || !(pj.platforms || []).length || readJson(epFile(id), {}).greeting) return;  // (a greeting never goes to the socials)
      writeJson(pubFile(id), { ...pj, afterExport: false, dry: false });  // (cleared first: it publishes once)
      run(id, pj, !!pj.dry);
    },
    // the Jobs list: one job per platform (his ask) - its own progress line; the site job after them
    running: () => [...(sites.cur ? [{ id: sites.cur.id, kind: 'site', started: sites.cur.started, log: sites.cur.log.slice(-5) }] : []),
      ...sites.queue.map((id) => ({ id, kind: 'site', started: Date.now(), log: ['waiting for the site job before it'] })), ...Object.entries(runs).filter(([, r]) => r.running).flatMap(([id, r]) => Object.entries(r.items)
      .filter(([, it]) => it.state === 'waiting' || it.state === 'publishing')
      .map(([p, it]) => ({ id, kind: 'publish', channel: p, started: it.started || r.started,
        log: [`${P[p].name}: ${it.state === 'waiting' ? 'waiting for Instagram' : it.log.at(-1) || 'starting…'}`] })))],
  };
}
