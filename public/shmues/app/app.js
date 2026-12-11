// שמועס - the app's code (see index.html's head note). The chat goes through wikiChat with body.shmues (techietech-api/shmues.js):
// the reply starts with one line [[shmues:{status, text, note, who}]] - what the filter did to the visitor's message and who answers -
// then the member's message streams. A held message ends there.
(function () {
  'use strict';
  var D = window.SHMUES, A = D.app;
  var API = location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'https://europe-west1-boostmind-b052c.cloudfunctions.net/wikiChat' : 'https://europe-west1-boostmind-b052c.cloudfunctions.net/wikiChat';
  var FACE = function (id) { return 'https://storage.googleapis.com/shlomiverse-media/wiki/img/c/' + id + '.jpg'; };
  var M = {}; D.members.forEach(function (m) { M[m.id] = m; });
  var V = {}; D.videos.forEach(function (v) { V[v.id] = v; });
  var GKEY = 'g:friedman';
  var COLORS = ['#b4532a', '#2a7f62', '#7a4fb3', '#1f6fb2', '#b23a6e', '#8a6d1a', '#3d7f2f', '#a0442c', '#2b6a8a', '#6b5bb5', '#9b3b3b', '#38766b'];
  var color = function (id) { var i = D.members.findIndex(function (m) { return m.id === id; }); return COLORS[(i < 0 ? 0 : i) % COLORS.length]; };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var tr = function (e, x) { try { window.track && window.track(e, x); } catch (er) {} };
  var SV = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    back: SV + '<path d="M9 5l7 7-7 7"/></svg>',
    send: SV + '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/></svg>',
    clip: SV + '<path d="M20 11.5l-8.3 8.3a5 5 0 01-7-7l8.6-8.6a3.4 3.4 0 014.8 4.8l-8.6 8.6a1.7 1.7 0 01-2.4-2.4l8-8"/></svg>',
    cam: SV + '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    mic: SV + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
    ticks: SV + '<path d="M2 13l4 4 8-9"/><path d="M10 15l2 2 8-9"/></svg>',
    tick: SV + '<path d="M5 13l4 4 10-10"/></svg>',
    filter: SV + '<path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>',
    phone: SV + '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',
    monitor: SV + '<path d="M3 4h18v12H3z"/><path d="M8 20h8M12 16v4"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    fwd: SV + '<path d="M14 5l7 7-7 7"/><path d="M21 12H9a6 6 0 00-6 6"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="8" r="3.4"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 19c.6-3.6 3.3-5.6 6.5-5.6s5.9 2 6.5 5.6z"/><path d="M15.8 13.6c2.6-.2 5 1.4 5.7 4.6h-4.4c-.2-1.8-.6-3.3-1.3-4.6z"/></svg>',
    hidden: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5c-3.6 0-6.2 2.6-6.2 6.3 0 1.4.3 2.7.9 3.7-1.5.5-2.6 1.4-3.1 3.2-.3 1.1-.4 2.4-.4 3.8h17.6c0-1.4-.1-2.7-.4-3.8-.5-1.8-1.6-2.7-3.1-3.2.6-1 .9-2.3.9-3.7 0-3.7-2.6-6.3-6.2-6.3z" opacity=".55"/><circle cx="12" cy="10.2" r="3.1" fill="#f4efe4"/></svg>',
    seal: SV + '<circle cx="12" cy="9" r="6"/><path d="M9 14.5L7.5 21l4.5-2.5 4.5 2.5-1.5-6.5"/><path d="M9.5 9l1.8 1.8L14.7 7.4"/></svg>',
    pin: '<svg class="pin" viewBox="0 0 24 24" fill="currentColor"><path d="M15 3l6 6-2 1-3 3 .5 5L15 19.5l-4-4L5 21.5 4 20.5l6-6-4-4L7.5 9 12.5 9.5l3-3z"/></svg>',
  };
  var NAME = function (id) { return id === 'guest' ? 'אני' : (M[id] ? M[id].name : id); };
  var SHORT = { hani: 'חנה', 'avraham-moshe': 'אברהם משה', yitzchak: 'סבא יצחק', perel: 'סבתא פערל' };   // how the group shows them in a preview / the header
  var FIRST = function (id) { return id === 'guest' ? 'אני' : SHORT[id] || NAME(id).replace(/^(הרב|ר['׳])s+/, '').split(' ')[0]; };

  // ---------- state (this browser) ----------
  var ST = (function () { try { return JSON.parse(localStorage.getItem('shmues:v1')) || {}; } catch (e) { return {}; } })();
  ST.th = ST.th || {}; ST.conv = ST.conv || {}; ST.joined = ST.joined || {}; ST.read = ST.read || {};
  var save = function () { try { localStorage.setItem('shmues:v1', JSON.stringify(ST)); } catch (e) {} };
  var thread = function (k) { return (ST.th[k] = ST.th[k] || []); };
  var conv = function (k) { return ST.conv[k] || (ST.conv[k] = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 12)); };
  function visitor() {
    try { return { v: localStorage.getItem('t-v'), s: sessionStorage.getItem('t-s'), r: sessionStorage.getItem('t-r'), own: !!localStorage.getItem('t-ignore'), m: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) }; }
    catch (e) { return {}; }
  }

  // ---------- time ----------
  var DAYF = new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jerusalem' });
  var ISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' });
  var HM = new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jerusalem' });
  var seedTs = function (l) { return Date.parse(l.date + 'T' + l.time + ':00+02:00'); };
  var dayLabel = function (ts) {
    var d = ISO.format(new Date(ts)), today = ISO.format(new Date()), yest = ISO.format(new Date(Date.now() - 864e5));
    return d === today ? 'היום' : d === yest ? 'אתמול' : DAYF.format(new Date(ts));
  };
  var shortTime = function (ts) {
    var d = ISO.format(new Date(ts)), today = ISO.format(new Date()), yest = ISO.format(new Date(Date.now() - 864e5));
    return d === today ? HM.format(new Date(ts)) : d === yest ? 'אתמול' : new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric', timeZone: 'Asia/Jerusalem' }).format(new Date(ts));
  };

  // ---------- the lines of a chat ----------
  // seed (the group's history) + this browser's own thread. A line: {who, text, t, video?, via?, held?, filtered?, status?, orig?, note?}
  function linesOf(k) {
    var seed = k === GKEY ? D.lines.map(function (l) { return Object.assign({ seed: true, t: seedTs(l) }, l); }) : [];
    return seed.concat(thread(k));
  }
  var isGroup = function (k) { return k === GKEY; };
  var dmId = function (k) { return k.slice(3); };

  function avatar(id, cls) {
    cls = cls || '';
    if (id === 'group') return '<span class="av grp ' + cls + '">' + IC.group + '</span>';
    var m = M[id];
    if (m && m.f) return '<span class="av hid ' + cls + '" title="' + esc(A.hidden) + '" aria-label="' + esc(A.hidden) + '">' + IC.hidden + '</span>';
    return '<img class="av ' + cls + '" src="' + FACE(id) + '" alt="" loading="lazy">';
  }

  // ---------- the list ----------
  var cur = null;   // the open chat's key
  function preview(k) {
    var L = linesOf(k).filter(function (l) { return l.who !== 'sys' || isGroup(k); });
    var l = L[L.length - 1];
    if (!l) return { text: isGroup(k) ? D.group.desc : A.dmJoin.btn, t: 0 };
    var who = isGroup(k) && l.who !== 'sys' ? (l.who === 'guest' ? 'אני' : FIRST(l.who)) + ': ' : '';
    var text = l.held ? A.filter.held : l.video ? A.video.open : l.text;
    return { text: who + String(text).replace(/\n/g, ' '), t: l.t };
  }
  function unread(k) { var r = ST.read[k] || 0; return linesOf(k).filter(function (l) { return l.t > r && l.who !== 'guest'; }).length; }
  function drawList() {
    var q = ($('#q').value || '').trim();
    var keys = [GKEY].concat(D.dms.map(function (id) { return 'dm:' + id; }));
    $('#rows').innerHTML = keys.filter(function (k) { return !q || (isGroup(k) ? D.group.name : NAME(dmId(k))).indexOf(q) >= 0; }).map(function (k) {
      var p = preview(k), u = unread(k), g = isGroup(k);
      return '<button class="row' + (k === cur ? ' on' : '') + '" data-open="' + k + '">' + avatar(g ? 'group' : dmId(k)) + '<span class="meta"><span class="l1"><b>' + esc(g ? D.group.name : NAME(dmId(k))) + '</b><time class="' + (u ? 'new' : '') + '">' + (p.t ? esc(shortTime(p.t)) : '') + '</time></span>'
        + '<span class="l2"><span>' + esc(p.text) + '</span>' + (u ? '<span class="badge">' + u + '</span>' : g ? IC.pin : '') + '</span></span></button>';
    }).join('');
  }

  // ---------- one chat ----------
  function msgHtml(l, prev, g) {
    if (l.who === 'sys') return '<div class="sys">' + esc(l.text) + '</div>';
    var me = l.who === 'guest', first = !prev || prev.who !== l.who || prev.who === 'sys';
    var cls = 'm' + (me ? ' me' : '') + (first ? ' first' : '') + (l.held || l.status === 'held' ? ' held' : '');
    var h = '<div class="' + cls + '">';
    if (g && !me && first) h += '<span class="n" style="color:' + color(l.who) + '">' + esc(NAME(l.who)) + '</span>';
    if (l.video && V[l.video]) {
      var v = V[l.video];
      h += '<span class="fwd">' + IC.fwd + esc(A.video.fwd) + '</span><a class="vid" href="' + esc(v.url) + '" target="_blank" rel="noopener" data-v="' + esc(v.id) + '"><img src="' + esc(v.poster) + '" alt="" loading="lazy"><span class="stamp">' + esc(A.video.stamp) + '</span><span class="play">' + IC.play + '</span><span class="cap">' + esc(v.title) + '</span></a>';
    }
    if (l.pic && /^\/[\w\-\/.]+\.(jpe?g|png|webp)$/i.test(l.pic)) h += '<a class="pic" href="' + esc(l.pic) + '" target="_blank" rel="noopener"><img src="' + esc(l.pic) + '" alt="" loading="lazy"></a>';
    if (l.held && l.seed) h += '<span class="tx">' + IC.filter + esc(A.filter.heldSeed) + '</span>';
    else if (me && l.status === 'held') h += '<span class="tx"><span><span class="was">' + esc(l.orig) + '</span>' + esc(A.filter.held) + '</span></span>';
    else if (l.text) h += '<span class="tx">' + esc(l.text) + '</span>';
    if (l.via && !me) h += '<span class="via">' + (/קו/.test(l.via) ? IC.phone : IC.monitor) + esc(l.via) + '</span>';
    var orig = l.filtered ? l.filtered.from : l.status === 'fixed' ? l.orig : '';
    if (orig) h += '<button class="flt" data-orig>' + esc(A.filter.fixed) + '</button><span class="orig">' + esc(A.filter.original) + ' ' + esc(orig) + '</span>';
    if (me && l.status === 'checking') h += '<span class="chk"><span class="dot"></span>' + esc(A.filter.checking) + '</span>';
    if (me && l.status === 'held' && l.note) h += '<span class="chk">' + esc(l.note) + '</span>';
    if (me && l.status === 'fixed' && l.note) h += '<span class="chk">' + esc(l.note) + '</span>';
    h += '<span class="ft">' + esc(HM.format(new Date(l.t))) + (me && l.status !== 'held' && l.status !== 'checking' ? '<span title="' + esc(A.seen) + '">' + IC.ticks.replace('class="i"', 'class="i tk"') + '</span>' : '') + '</span>';
    return h + '</div>';
  }
  function drawMsgs(keep) {
    if (!cur) return;
    var box = $('#msgs'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    var L = linesOf(cur), g = isGroup(cur), out = [], lastDay = '';   // the group starts empty, nothing on top (his call 2026-12-10) - its description lives in the group's info
    L.forEach(function (l, i) {
      var d = ISO.format(new Date(l.t));
      if (d !== lastDay) { out.push('<div class="day">' + esc(dayLabel(l.t)) + '</div>'); lastDay = d; }
      out.push(msgHtml(l, i ? L[i - 1] : null, g));
    });
    if (TYPING && TYPING.k === cur) out.push('<div class="typing">' + (g ? '<b style="color:' + color(TYPING.who) + '">' + esc(NAME(TYPING.who)) + '</b>' : '') + '<i></i><i></i><i></i></div>');
    box.innerHTML = out.join('');
    if (!keep || atEnd) box.scrollTop = box.scrollHeight;
  }
  var TYPING = null;
  function drawHead() {
    var g = isGroup(cur), id = g ? null : dmId(cur);
    var sub = TYPING && TYPING.k === cur ? (g ? FIRST(TYPING.who) + ' ' : '') + (M[TYPING.who] && M[TYPING.who].f ? A.typing.f : A.typing.m)
      : g ? D.members.map(function (m) { return FIRST(m.id); }).join(', ') + ', אני' : (M[id] ? '' : '');
    $('#who').innerHTML = avatar(g ? 'group' : id, 'sm') + '<span class="t"><b>' + esc(g ? D.group.name : NAME(id)) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>';
  }
  function drawBottom() {
    var g = isGroup(cur), joined = ST.joined[cur];
    if (!joined) {
      var J = g ? A.join : A.dmJoin;
      $('#bottom').innerHTML = '<div class="joinbar"><p>' + esc(J.bar) + '</p><button class="btn" id="join">' + esc(J.btn) + '</button></div>';
      return;
    }
    $('#bottom').innerHTML = '<div class="comp"><div class="box"><button class="ib" data-say="attach" aria-label="צירוף">' + IC.clip + '</button><textarea id="ta" rows="1" placeholder="' + esc(A.composer) + '" maxlength="600"></textarea><button class="ib" data-say="attach" aria-label="מצלמה">' + IC.cam + '</button></div><button class="send" id="send" aria-label="שליחה">' + IC.send + '</button></div>';
    var ta = $('#ta');
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !/Mobi|Android|iPhone/i.test(navigator.userAgent)) { e.preventDefault(); send(); } });
    if (ST.draft && ST.draft[cur]) { ta.value = ST.draft[cur]; delete ST.draft[cur]; }
  }
  function markRead() { if (!cur) return; var L = linesOf(cur); ST.read[cur] = L.length ? L[L.length - 1].t : Date.now(); save(); }
  function openChat(k, push) {
    if (k !== GKEY && !(k.indexOf('dm:') === 0 && D.dms.indexOf(dmId(k)) >= 0)) return;
    cur = k;
    $('#chatbox').hidden = false;
    document.body.classList.add('in-chat'); document.body.classList.remove('in-info');
    drawHead(); drawMsgs(); drawBottom(); markRead(); drawList();
    if (push !== false) { history.pushState({ k: k, own: 1 }, '', '#' + k); PUSHED++; }
    tr('shmues_open', k);
  }
  var PUSHED = 0;   // our own history entries - back from a chat opened by a link goes to the list, not out of the app
  function closeChat() { cur = null; document.body.classList.remove('in-chat', 'in-info'); drawList(); }

  // ---------- joining (one sign-in) ----------
  var BUSY = false;
  async function ensure() {
    if (!window.SiteSignIn) { toast(A.error); return null; }
    return SiteSignIn.ensure('shmues', { title: A.join.signTitle, line: A.join.signLine });
  }
  async function join() {
    var k = cur, b = $('#join'); if (b) b.disabled = true;
    var who = await ensure();
    if (!who) { if (b) b.disabled = false; return; }
    ST.joined[k] = 1;
    if (isGroup(k)) {
      thread(k).push({ who: 'sys', text: M.hani.name + ' הוסיפה אותך לקבוצה כאורח/ת', t: Date.now() });
      save(); drawMsgs(); drawBottom(); drawList(); tr('shmues_join', 'group');   // no welcome message - the visitor writes first (his call 2026-12-10)
    } else { save(); drawBottom(); tr('shmues_join', k); }
    var ta = $('#ta'); if (ta) ta.focus();
  }

  // ---------- sending ----------
  function history_(k) {
    // the conversation as the server reads it: the family's lines (their id) and the visitor's (role user) - the held and the system's left out
    var L = linesOf(k).filter(function (l) { return l.who !== 'sys' && !l.held && l.status !== 'held' && l.status !== 'checking' && (l.text || l.video); });
    return L.slice(-24).map(function (l) {
      var text = l.text || '';
      if (l.video && V[l.video]) text = (text ? text + '\n' : '') + '(סרטון: ' + V[l.video].title + ')';
      if (l.pic) text = (text ? text + '\n' : '') + '[[pic:' + l.pic + ']]';
      return l.who === 'guest' ? { role: 'user', content: text } : { role: 'assistant', who: l.who, content: text };
    });
  }
  function clean(t) {   // the reply's own tags: a video of theirs becomes a forwarded video; everything else goes
    var vids = [], pics = [];
    t = t.replace(/\[\[video:([a-z0-9-]+)\]\]/gi, function (_, id) { vids.push(id); return ''; });
    t = t.replace(/\[\[pic:(\/[\w\-\/.]+\.(?:jpe?g|png|webp))\]\]/gi, function (_, src) { pics.push(src); return ''; });   // a picture they send (a site's pics - wiki-deep.js)
    t = t.replace(/\[\[[^\]]*\]\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
    return { text: t, vids: vids, pics: pics };
  }
  function segments(buf, first) {   // the reply split into the family's messages: [{who, raw}]
    var out = [{ who: first, raw: '' }], re = /\n?\[\[shmues-next:(\{[^\]]*\})\]\]\n?/g, at = 0, m;
    while ((m = re.exec(buf))) {
      out[out.length - 1].raw = buf.slice(at, m.index);
      var w = first; try { w = JSON.parse(m[1]).who || first; } catch (e) {}
      out.push({ who: w, raw: '' }); at = re.lastIndex;
    }
    out[out.length - 1].raw = buf.slice(at);
    return out;
  }
  async function send() {
    if (BUSY || !cur) return;
    var ta = $('#ta'), text = (ta.value || '').trim();
    if (!text) return;
    if (document.body.classList.contains('locked')) return;
    var k = cur, g = isGroup(k);
    var who = await ensure(); if (!who) return;
    BUSY = true; $('#send').disabled = true;
    ta.value = ''; ta.style.height = 'auto';
    var line = { who: 'guest', text: text, orig: text, t: Date.now(), status: 'checking' };
    var hist = history_(k).concat([{ role: 'user', content: text }]);   // the conversation BEFORE this line + this line (the line itself is still 'checking' - history_ leaves those out)
    thread(k).push(line); save(); drawMsgs(); drawList();
    tr('shmues_send', k);
    var body = Object.assign({ shmues: g ? 'friedman' : 'dm', mode: g ? 'hani' : dmId(k), messages: hist.slice(-24), c: conv(k) }, visitor());
    var replies = [], buf = '', head = null;
    try {
      var res = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + who.token }, body: JSON.stringify(body) });
      if (res.status === 429) { var j = await res.json().catch(function () { return {}; }); throw new Error(j.error === 'quota' ? 'quota' : 'busy'); }
      if (!res.ok || !res.body) throw new Error('fail');
      var rd = res.body.getReader(), dec = new TextDecoder();
      for (;;) {
        var r = await rd.read();
        if (r.done) break;
        buf += dec.decode(r.value, { stream: true });
        if (!head) {
          var m = buf.match(/^\[\[shmues:(\{[\s\S]*?\})\]\]\n/);
          if (!m) continue;
          head = JSON.parse(m[1]); buf = buf.slice(m[0].length);
          line.status = head.status; line.note = head.note;
          if (head.status !== 'held') line.text = head.text || text;
          save();
          if (head.status !== 'held') { TYPING = { k: k, who: head.who || dmId(k) }; if (cur === k) drawHead(); }
          if (cur === k) drawMsgs(true);
          if (head.status === 'held') break;
        }
        if (head && buf.trim()) {
          if (/^\s*\[\[away:/.test(buf)) continue;
          // in the group more of the family may write: each one's message comes after [[shmues-next:{who}]]
          var segs = segments(buf, head.who || dmId(k));
          segs.forEach(function (s, i) {
            var c = clean(s.raw.replace(/\[\[[^\]]*$/, ''));
            if (!replies[i] && c.text) { replies[i] = { who: s.who, text: '', t: Date.now() }; thread(k).push(replies[i]); }
            if (replies[i]) replies[i].text = c.text;
          });
          var lastSeg = segs[segs.length - 1];
          var waiting = !replies[segs.length - 1];   // the next one is still typing
          TYPING = waiting ? { k: k, who: lastSeg.who } : null;
          if (cur === k) { drawHead(); drawMsgs(true); }
        }
      }
      if (head && head.status !== 'held') {
        if (/\[\[away:/.test(buf) && !replies.length) thread(k).push({ who: 'sys', text: A.away, t: Date.now() });
        else segments(buf, head.who || dmId(k)).forEach(function (s, i) {
          var fin = clean(s.raw);
          if (!fin.text && !fin.vids.length && !fin.pics.length) return;
          if (!replies[i]) { replies[i] = { who: s.who, text: '', t: Date.now() }; thread(k).push(replies[i]); }
          replies[i].text = fin.text;
          fin.vids.filter(function (id) { return V[id]; }).forEach(function (id) { thread(k).push({ who: s.who, video: id, text: '', t: Date.now() }); });
          fin.pics.forEach(function (src) { thread(k).push({ who: s.who, pic: src, text: '', t: Date.now() }); });
        });
        var a2 = thread(k);   // an empty message (a writer that said nothing) goes
        for (var j = a2.length - 1; j >= 0; j--) if (replies.indexOf(a2[j]) >= 0 && !a2[j].text) a2.splice(j, 1);
      }
      if (!head) throw new Error('fail');
    } catch (e) {
      if (!head) {
        var a = thread(k), i = a.indexOf(line); if (i >= 0) a.splice(i, 1);
        if (cur === k) { var t2 = $('#ta'); if (t2 && !t2.value) t2.value = text; }
      }
      toast(e.message === 'quota' ? A.quota : A.error);
    }
    TYPING = null; BUSY = false; save();
    if (cur === k) { drawHead(); drawMsgs(); markRead(); var s = $('#send'); if (s) s.disabled = false; }
    drawList();
  }

  // ---------- the group's info ----------
  function openInfo() {
    if (!isGroup(cur)) return;
    var gab = D.group.gabbai;
    $('#ibody').innerHTML = '<div class="info-head">' + avatar('group') + '<h2>' + esc(D.group.name) + '</h2><p>קבוצה · ' + (D.members.length + 1) + ' ' + esc(A.info.members) + '</p></div>'
      + '<div class="card"><h3>' + esc(A.info.desc) + '</h3>' + esc(D.group.desc) + '</div>'
      + '<div class="card"><h3>' + esc(A.info.media) + ' · ' + D.videos.length + '</h3><div class="media">' + D.videos.slice().reverse().map(function (v) { return '<a href="' + esc(v.url) + '" target="_blank" rel="noopener" data-v="' + esc(v.id) + '" title="' + esc(v.title) + '"><img src="' + esc(v.poster) + '" alt="' + esc(v.title) + '" loading="lazy"><span class="stamp">' + esc(A.video.stamp) + '</span></a>'; }).join('') + '</div></div>'
      + '<div class="card"><button class="tog" id="mute"><span>' + esc(A.info.mute) + '</span><span class="sw' + (ST.muted ? ' on' : '') + '"></span></button></div>'
      + '<div class="card"><h3>' + (D.members.length + 1) + ' ' + esc(A.info.members) + '</h3>' + D.members.map(function (m) { return '<div class="mem">' + avatar(m.id, 'sm') + '<b>' + esc(m.name) + (m.f ? '<small style="display:block;color:#a8987a;font-size:12px">' + esc(A.hidden) + '</small>' : '') + '</b>' + (m.id === gab ? '<em>' + esc(A.info.gabbai) + '</em>' : '') + '</div>'; }).join('')
      + (ST.joined[GKEY] ? '<div class="mem"><span class="av sm">' + IC.group + '</span><b>אני (אורח/ת)</b></div>' : '') + '</div>'
      + (ST.joined[GKEY] ? '<div class="card"><button class="leave" id="leave">' + esc(A.info.leave) + '</button><div class="ask" id="ask"><button class="y" id="ly">' + esc(A.info.leaveYes) + '</button><button id="ln">' + esc(A.info.leaveNo) + '</button></div></div>' : '')
      + '<div class="seal">' + IC.seal + esc(A.seal) + '</div>';
    document.body.classList.add('in-info');
    history.pushState({ k: cur, info: 1 }, '', '#' + cur + '/info');
  }

  // ---------- the other tabs ----------
  var KIND = { mazal: ['מזל טוב', '#2a7f62'], levaya: ['', '#111'], lost: ['אבדה', '#b4532a'], shiur: ['שיעור', '#1f6fb2'], sale: ['מכירה', '#8a6d1a'], gemach: ['גמ״ח', '#7a4fb3'] };
  function drawTabs() {
    var t = document.querySelectorAll('.tabs button');
    t[0].textContent = A.tabs.chats; t[1].textContent = A.tabs.board; t[2].textContent = A.tabs.line;
    $('#q').placeholder = A.search;
    $('#seal').innerHTML = IC.seal + esc(A.seal); $('#seal2').innerHTML = IC.seal + esc(A.seal);
    $('#board').innerHTML = A.board.items.map(function (n) { var k = KIND[n.kind] || ['', '#555']; return '<div class="note ' + esc(n.kind) + '">' + (k[0] ? '<span class="k" style="background:' + k[1] + '">' + esc(k[0]) + '</span>' : '') + '<h3>' + esc(n.title) + '</h3><p>' + esc(n.body) + '</p><small>' + esc(n.by) + '</small></div>'; }).join('');
    $('#line').innerHTML = '<h2 style="margin:0;font-family:\'Frank Ruhl Libre\',serif;color:var(--deep)">' + esc(A.line.title) + '</h2><div class="num">' + esc(A.line.number) + '</div><ol>' + A.line.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><p>' + esc(A.line.note) + '</p>';
    $('#back').innerHTML = IC.back; $('#iback').innerHTML = IC.back;
  }

  var tt = 0;
  function toast(s) { var t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3600); }

  // ---------- Shabbat (Bnei Brak): candle lighting = Friday's sunset - 30 min, havdalah = Saturday's sunset + 40 min ----------
  var LAT = 32.084, LNG = 34.834, rad = Math.PI / 180;
  function sunset(y, m, d) {
    var jd = Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5, J = Math.round(jd - 2451545 + 0.0008) - LNG / 360;
    var Mm = (357.5291 + 0.98560028 * J) % 360, C = 1.9148 * Math.sin(Mm * rad) + 0.02 * Math.sin(2 * Mm * rad) + 0.0003 * Math.sin(3 * Mm * rad);
    var L = (Mm + C + 180 + 102.9372) % 360, transit = 2451545 + J + 0.0053 * Math.sin(Mm * rad) - 0.0069 * Math.sin(2 * L * rad);
    var dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    var w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT * rad) * Math.sin(dec)) / (Math.cos(LAT * rad) * Math.cos(dec))) / rad;
    return (transit + w / 360 - 2440587.5) * 86400000;
  }
  var ILP = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' });
  function shabbat() {
    var p = {}; ILP.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var day = { Fri: 0, Sat: -1 }[p.weekday]; if (day === undefined) return null;
    var fri = new Date(Date.UTC(+p.year, +p.month - 1, +p.day + day)), sat = new Date(fri.getTime() + 864e5);
    return { start: sunset(fri.getUTCFullYear(), fri.getUTCMonth() + 1, fri.getUTCDate()) - 30 * 60000, end: sunset(sat.getUTCFullYear(), sat.getUTCMonth() + 1, sat.getUTCDate()) + 40 * 60000 };
  }
  var PREVIEW = /[?&]preview\b/.test(location.search);
  function tick() {
    var w = shabbat(), now = Date.now(), locked = !!w && now >= w.start && now < w.end && !PREVIEW;
    document.body.classList.toggle('locked', locked);
    var strip = $('#strip');
    if (w && now < w.start) { strip.textContent = A.shabbat.strip + ' ' + HM.format(new Date(w.start)); strip.classList.add('on'); } else strip.classList.remove('on');
    if (locked) {
      var s = Math.max(0, Math.floor((w.end - now) / 1000));
      $('#sh-c').textContent = [s / 3600, (s % 3600) / 60, s % 60].map(function (x) { return String(Math.floor(x)).padStart(2, '0'); }).join(':');
      $('#sh-h').textContent = HM.format(new Date(w.end));
    }
  }

  // ---------- wiring ----------
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]'); if (o) { openChat(o.getAttribute('data-open')); return; }
    var tb = e.target.closest('[data-tab]');
    if (tb) { document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b === tb); }); document.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.id === 'p-' + tb.getAttribute('data-tab')); }); tr('shmues_tab', tb.getAttribute('data-tab')); return; }
    if (e.target.closest('#join')) { join(); return; }
    if (e.target.closest('#send')) { send(); return; }
    if (e.target.closest('#back')) { if (PUSHED > 0) { PUSHED--; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); closeChat(); } return; }
    if (e.target.closest('#iback')) { history.back(); return; }
    if (e.target.closest('#who')) { openInfo(); return; }
    var say = e.target.closest('[data-say]'); if (say) { toast(A[say.getAttribute('data-say')]); return; }
    var fo = e.target.closest('[data-orig]'); if (fo) { fo.nextElementSibling.classList.toggle('on'); return; }
    var v = e.target.closest('[data-v]'); if (v) tr('shmues_video', v.getAttribute('data-v'));
    if (e.target.closest('#mute')) { ST.muted = !ST.muted; save(); $('#mute .sw').classList.toggle('on', !!ST.muted); return; }
    if (e.target.closest('#leave')) { $('#ask').classList.add('on'); return; }
    if (e.target.closest('#ln')) { $('#ask').classList.remove('on'); return; }
    if (e.target.closest('#ly')) { delete ST.joined[GKEY]; ST.th[GKEY] = []; delete ST.conv[GKEY]; save(); tr('shmues_leave', 'group'); history.back(); setTimeout(function () { drawMsgs(); drawBottom(); drawList(); }, 50); return; }
  });
  $('#q').addEventListener('input', drawList);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('in-info')) history.back(); });
  window.addEventListener('popstate', function () {
    var h = location.hash.slice(1);
    if (!history.state || !history.state.own) PUSHED = 0;
    if (/\/info$/.test(h)) return;
    document.body.classList.remove('in-info');
    if (h && h !== cur) openChat(h, false); else if (!h) closeChat();
  });
  window.addEventListener('beforeunload', function () { var ta = $('#ta'); if (ta && ta.value.trim() && cur) { ST.draft = ST.draft || {}; ST.draft[cur] = ta.value; save(); } });

  $('#sh-t').textContent = A.shabbat.title; $('#sh-l').textContent = A.shabbat.line; $('#sh-o').textContent = A.shabbat.opens;
  drawTabs(); drawList(); tick(); setInterval(tick, 1000);
  var h0 = location.hash.slice(1).replace(/\/info$/, '');
  if (h0) { history.replaceState({ k: h0 }, '', '#' + h0); openChat(h0, false); }
  else if (window.matchMedia('(min-width: 900px)').matches) openChat(GKEY, false);
})();
