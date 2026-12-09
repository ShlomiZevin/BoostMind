# builds Gil Naveh's site into public/gil/ from scripts/releases/gil/src/
#   python scripts/releases/gil/build.py
# pages share one header + menu + footer + night notice, site.css and site.js (like public/hanoya/)
import json, os, re, html

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, '..', '..', '..', 'public', 'gil')
B = '/gil/'
SITE = 'https://shlomiverse.com/gil/'
V = '3'  # cache-buster for site.css / site.js


def rd(*p):
    return open(os.path.join(SRC, *p), encoding='utf-8').read()


def part(name):
    s = rd('parts', name + '.html')
    s = re.sub(r'^<!--.*?-->\s*', '', s)
    return s.replace('src="img/', 'src="/gil/img/')


def ico(i, extra=''):
    return f'<svg class="ico"{extra}><use href="#{i}"/></svg>'


SPRITE = rd('sprite.svg')
ARTS = json.load(open(os.path.join(SRC, 'articles.json'), encoding='utf-8'))

NAV = [('/gil/', 'בית', 'i-mark'), ('/gil/protocol/', 'הפרוטוקול', 'i-clock'), ('/gil/test/', 'מבחן החופש', 'i-sprout'),
       ('/gil/services/', 'שירותים ומחירים', 'i-cal'), ('/gil/journal/', 'מאמרים', 'i-news'), ('/gil/about/', 'הסיפור שלי', 'i-book')]

NIGHT_JS = ("(function(){try{var q=new URLSearchParams(location.search),n=q.get('night'),t=q.get('t'),m;"
            "if(t&&/^\\d{1,2}:\\d{2}$/.test(t)){var a=t.split(':');m=(+a[0])*60+(+a[1]);}else{var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());"
            "var g=function(k){for(var i=0;i<p.length;i++)if(p[i].type===k)return +p[i].value;return 0;};m=(g('hour')%24)*60+g('minute');}"
            "var on=n==='1'?true:n==='0'?false:(m>=1140||m<320);if(on){document.documentElement.className+=' night';var c=document.querySelector('meta[name=theme-color]');if(c)c.content='#0B0202';}}catch(e){}})();")


def head(path, title, desc):
    url = SITE + path
    t, d = html.escape(title), html.escape(desc)
    return f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="theme-color" content="#0E2118">
<script>{NIGHT_JS}</script>
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="גיל נווה – חיים מיטביים">
<meta property="og:url" content="{url}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}">
<meta property="og:image" content="{SITE}img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="גיל נווה – חיים מיטביים. היום אני אדם חופשי.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{SITE}img/og.jpg">
<link rel="icon" href="/gil/img/favicon.svg" type="image/svg+xml"><link rel="icon" href="/gil/img/icon.png" type="image/png"><link rel="apple-touch-icon" href="/gil/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&amp;family=Heebo:wght@300;400;500;600;700;800&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/gil/site.css?v={V}">
'''


AC = ' aria-current="page"'


def header(cur):
    nav = ''.join(f'<a href="{u}"{AC if u == cur else ""}>{n}</a>' for u, n, _ in NAV[1:])
    links = ''.join(f'<li><a href="{u}"{AC if u == cur else ""}>{ico(i)}{n}</a></li>' for u, n, i in NAV)
    return f'''<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/gil/" aria-label="גיל נווה – חיים מיטביים"><svg class="mark" aria-hidden="true"><use href="#i-mark"/></svg><span><b>גיל נווה</b><small>חיים מיטביים</small></span></a>
    <nav class="nav" aria-label="ניווט ראשי">{nav}</nav>
    <button class="iconbtn" id="burger" aria-label="תפריט" aria-expanded="false" aria-controls="menu">{ico('i-menu')}</button>
  </div>
</header>
<div class="sheet" id="menu" aria-hidden="true">
  <div class="panel" role="dialog" aria-modal="true" aria-label="תפריט">
    <div class="grab"></div>
    <div class="phead"><span class="brand"><svg class="mark" aria-hidden="true"><use href="#i-mark"/></svg><span><b>גיל נווה</b><small>חיים מיטביים</small></span></span><button class="iconbtn" data-close aria-label="סגירה">{ico('i-x')}</button></div>
    <ul class="links">{links}<li class="wide"><a href="/gil/services/?s=program#contact" data-choice="ליווי אישי – 90 יום">{ico('i-send')}לליווי אישי – 90 יום</a></li></ul>
  </div>
</div>
'''


def footer(sticky=True, sticky_href='/gil/services/?s=program#contact'):
    nav = ''.join(f'<a href="{u}">{n}</a>' for u, n, _ in NAV[1:]) + '<a href="/gil/about/#faq">שאלות נפוצות</a><a href="/gil/services/#contact">צור קשר</a>'
    st = f'<div class="sticky hide" id="sticky"><a class="btn btn-gold" href="{sticky_href}" data-choice="ליווי אישי – 90 יום" data-t="sticky_cta">{ico("i-cal")}לליווי אישי – 90 יום</a></div>' if sticky else ''
    return f'''<footer>
  <div class="wrap">
    <a class="brand" href="/gil/"><svg class="mark" aria-hidden="true"><use href="#i-mark"/></svg><span><b>גיל נווה – חיים מיטביים</b><small>לונג׳ביטי · ביוהאקינג · אורח חיים מיטבי</small></span></a>
    <p class="fl"><b>פרדס חנה־כרכור, ישראל</b><br>מענה לפניות בימי עבודה, בין <span class="t">11:00</span> ל־<span class="t">12:15</span>.</p>
    <nav class="fnav" aria-label="ניווט בתחתית">{nav}</nav>
    <div class="legal">תוכן האתר מבטא את השקפתו האישית של גיל נווה ומיועד למידע כללי בלבד. הוא אינו מחליף ייעוץ, אבחון או טיפול רפואי או תזונתי אישי. אין להפסיק או לשנות טיפול תרופתי ללא התייעצות עם הרופא המטפל. ההכשרות של גיל הן בתחומי אימון והנחיה; הוא אינו רופא, דיאטן קליני או פסיכולוג.<br>© 2026 גיל נווה – חיים מיטביים</div>
  </div>
</footer>
{st}
<div class="nightbox" id="nightbox" role="dialog" aria-modal="true" aria-labelledby="nTitle">
  <div class="nb">
    <div class="moon">{ico('i-moon')}</div>
    <h2 id="nTitle">האתר עבר למצב לילה</h2>
    <p>בשבע אני מנתק מסכים. גם האתר. מעכשיו ועד <span class="t">05:20</span> הוא מוצג בתאורה אדומה עמומה, בהתאם לשגרת הערב שלי. אפשר להמשיך לקרוא, ואפשר גם לשמור את הביקור לבוקר.</p>
    <span class="ntime">השעה בישראל: <span class="t" id="nClock">--:--</span></span>
    <button class="btn" id="nGo">להמשיך בכל זאת</button>
  </div>
</div>
<div class="toast" id="toast" role="status"></div>
<script src="/gil/site.js?v={V}" defer></script>
<script src="/t.js" data-site="gil" defer></script>
<script src="/verse/site-signin.js" defer></script>
</body>
</html>
'''


def phead(kicker, title, lead='', extra='', cls=''):
    lead_html = f'<p class="lead">{lead}</p>' if lead else ''
    return f'''<section class="pagehead {cls}">
  <div class="wrap">
    <a class="crumb" href="/gil/">גיל נווה</a><span class="crumb-sep">/</span><span class="crumb-here">{kicker}</span>
    <h1>{title}</h1>
    {lead_html}{extra}
  </div>
</section>
'''


def page(path, title, desc, body, cur, **kw):
    pre = kw.pop('preload', '')
    doc = head(path, title, desc) + pre + '</head>\n<body>\n' + SPRITE + '\n' + header(cur) + '<main>\n' + body + '</main>\n' + footer(**kw)
    d = os.path.join(OUT, path)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8', newline='\n').write(doc)
    print('wrote', '/gil/' + path)


# ---------- shared bits ----------
NOW_CARD = '''<div class="nowcard rv" id="nowcard">
      <div class="nowtop"><span class="tag"><span class="live"></span>עכשיו</span><span class="clock t" id="nowClock">--:--</span></div>
      <div class="nowmain"><div class="ci"><svg class="ico" id="nowIco"><use href="#i-laptop"/></svg></div><div><h3 id="nowTitle">חלון עבודה</h3><div class="since" id="nowSince"></div></div></div>
      <p class="nowtxt" id="nowText"></p>
      <div class="prog"><i id="nowProg"></i></div>
      <div class="nextup"><span>הבא: <b id="nextTitle"></b></span><span id="nextIn"></span></div>
    </div>'''

SVCS = [
    ('program', 'ליווי אישי – 90 יום', '4,800', '', '90 יום', 'svc-program'),
    ('workshop', 'סדנת עוגנים יומיים', '290', 'למשתתף', '75 דקות', 'svc-workshop'),
    ('walk', 'הליכה קבוצתית', '65', 'למשתתף', '45 דקות', 'svc-walk'),
    ('talk', 'הרצאה לארגונים', '3,900', '+ מע״מ', '60 דקות', 'svc-talk'),
]


def svc_rows():
    rows = ''
    for sid, name, price, unit, dur, img in SVCS:
        pre = '<small>החל מ־</small>' if sid == 'talk' else ''
        rows += f'''<a class="srow rv" href="/gil/services/#{sid}" data-svc="{sid}"><img src="/gil/img/{img}.webp" alt="" width="800" height="600" loading="lazy"><span class="sb"><b>{name}</b><span class="sp">{pre}<bdi><span class="ils">₪</span>{price}</bdi>{(" <small>" + unit + "</small>") if unit else ""}</span><span class="sd">{ico("i-clock")}{dur}</span></span>{ico("i-chev")}</a>'''
    return rows


def art_cards(skip=None, small=False):
    out = ''
    for a in ARTS:
        if a['id'] == skip:
            continue
        feat = ' feat' if a.get('feat') and not small else ''
        out += f'''<a class="art{feat} rv" href="/gil/journal/{a["id"]}/" data-t="article:{a["id"]}"><span class="cat">{ico(a["ic"])}{a["cat"]}</span><h3>{a["title"]}</h3><p>{a["ex"]}</p><span class="foot"><span>{a["min"]} דקות קריאה</span><b>לקריאה{ico("i-chev")}</b></span></a>'''
    return out


def cta_band(title, text, btns):
    b = ''.join(btns)
    return f'''<section class="ctaband">
  <div class="wrap rv"><h2>{title}</h2><p>{text}</p><div class="ctas">{b}</div></div>
</section>
'''


# ---------- home ----------
hero = part('1-hero').replace('href="#services" data-t="hero_program"', 'href="/gil/services/" data-t="hero_program"') \
    .replace('href="#test" data-t="hero_test"', 'href="/gil/test/" data-t="hero_test"') \
    .replace('href="#protocol" data-t="now_line"', 'href="/gil/protocol/" data-t="now_line"') \
    .replace('<source media="(min-width:760px)" srcset="img/hero.webp">', '<source media="(min-width:760px)" srcset="/gil/img/hero.webp">')
home_now = f'''<section class="sec proto" id="now">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">הפרוטוקול</span>
      <h2>עכשיו אצל גיל</h2>
      <p class="lead">לפי השעה בישראל, ברגע זה.</p>
    </div>
    {NOW_CARD}
    <ol class="tl teaser" id="tl" data-mode="teaser"></ol>
    <div class="center"><a class="btn btn-soft" href="/gil/protocol/" data-t="home_protocol">{ico('i-clock')}לכל הפרוטוקול, <span class="t">05:20–21:15</span></a></div>
  </div>
</section>
'''
band = f'''<section class="band" aria-label="מתוך הפודקאסט">
  <div class="wrap rv">
    <svg class="ico mic"><use href="#i-mic"/></svg>
    <blockquote>״בארבע וחצי אני סוגר חלון אכילה. ואני מאושר. <em>מאושר.</em> אין לך מושג איזו תחושה של חופש זו.״</blockquote>
    <cite>גיל נווה, בפודקאסט ״חיים במבט רחב״</cite>
    <a class="btn btn-line" href="/v/longevity-1" data-video="gil-podcast">{ico('i-play')}לצפייה בשיחה</a>
  </div>
</section>
'''
home_test = f'''<section class="sec test" id="test">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">מבחן החופש</span>
      <h2>כמה מקום יש לגוף שלך ביום?</h2>
      <p class="lead">עשר שאלות על הבוקר, על הערב ועל מה שבאמצע. בסוף תקבלו את אחוז החופש שלכם ואת ההשפעה שלו על הגיל הביולוגי.</p>
    </div>
    <a class="qcard qtease rv" href="/gil/test/" data-t="home_test">
      <span class="qring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54"/><circle class="fg" cx="60" cy="60" r="54"/></svg><b class="t">?%</b><small>אחוז חופש</small></span>
      <span class="qt"><b>מה קורה עם הקפה הראשון של היום?</b><span class="qo">אני צריך אותו כדי להתחיל לתפקד.</span><span class="qo">אני לא זקוק לקפה בבוקר.</span></span>
      <span class="btn btn-green btn-block">להתחיל את המבחן{ico('i-chev')}</span>
      <span class="qmeta"><span>{ico('i-layers')}10 שאלות</span><span>{ico('i-clock')}2 דקות</span><span>{ico('i-dna')}גיל ביולוגי</span></span>
    </a>
  </div>
</section>
'''
home_svc = f'''<section class="sec svc" id="services">
  <div class="wrap">
    <div class="sec-head">
      <span class="kicker">שירותים</span>
      <h2>לעבוד איתי</h2>
      <p class="lead">כל הפעילות המקצועית שלי מתקיימת בחלון אחד. לא לפני, לא אחרי.</p>
      <span class="window">{ico('i-clock')}חלון עבודה <span class="t">11:00–12:15</span></span>
    </div>
    <div class="srows">{svc_rows()}</div>
    <div class="center"><a class="btn btn-soft" href="/gil/services/">לכל השירותים והמחירים{ico('i-chev')}</a></div>
  </div>
</section>
'''
page('', 'גיל נווה – חיים מיטביים | לונג׳ביטי מתוך בחירה',
     'גיל נווה משתף את השגרה, המדדים והשיטה שלו ללונג׳ביטי, ומציע ליווי אישי לבניית הרגלים סביב שינה, תנועה והתאוששות. הייתי פעם משועבד. היום אני אדם חופשי.',
     hero + part('2-numbers-a') + home_now + band + home_test + home_svc + part('11-testimonials') + part('13-contact'),
     '/gil/', preload='<link rel="preload" as="image" href="/gil/img/hero-m.webp" media="(max-width:759px)">\n')

# ---------- test ----------
test_body = phead('מבחן החופש', 'כמה מקום יש לגוף שלך ביום?', '', cls='compact') + f'''<section class="sec test first" id="test">
  <div class="wrap">
    <div class="qcard" id="quiz" aria-live="polite"></div>
  </div>
</section>
<section class="sec about-test">
  <div class="wrap">
    <div class="note-card rv">
      <h3>איך זה עובד</h3>
      <p>עשר שאלות על שגרת היום: קפה, טלפון, שעת יקיצה, ארוחת שישי, שינה, יין, מסעדה, מסכים, ארוחת צהריים וספונטניות. כל תשובה שווה בין 0 ל־3 נקודות. הניקוד מתורגם לאחוז החופש שלכם ולהשפעה על הגיל הביולוגי.</p>
      <p class="said">״הייתי פעם משועבד. היום אני אדם חופשי.״</p>
    </div>
  </div>
</section>
''' + cta_band('רוצים לראות איך זה נראה אצלי?', 'כל היום שלי, דקה אחרי דקה, עם מה שאני עושה ברגע זה.',
               [f'<a class="btn btn-gold" href="/gil/protocol/">{ico("i-clock")}לפרוטוקול שלי</a>', f'<a class="btn btn-line" href="/gil/services/">לליווי אישי{ico("i-chev")}</a>'])
page('test/', 'מבחן החופש | גיל נווה', 'עשר שאלות, שתי דקות. כמה מקום יש לגוף שלך ביום? בסוף: אחוז החופש שלך וההשפעה שלו על הגיל הביולוגי.',
     test_body, '/gil/test/', sticky=False)

# ---------- protocol ----------
proto_body = phead('הפרוטוקול', 'היום של גיל', '<span class="t">05:20</span> עד <span class="t">21:15</span>. גם בשבת, גם בחופשה.') + f'''<section class="sec proto first" id="day">
  <div class="wrap">
    {NOW_CARD}
    <div class="dayhead">
      <h3>סדר היום שלי</h3>
      <p>הוא לא משתנה בשבתות, בחגים ובחופשות.</p>
      <span class="vac">״הגוף לא יודע שאנחנו בחופשה.״</span>
    </div>
    <ol class="tl" id="tl"></ol>
  </div>
</section>
''' + band + part('7-the-stack') + part('6-method') + cta_band('השגרה שלכם מתחילה בשאלה אחת', 'כמה מקום יש לגוף שלכם ביום? עשר שאלות, שתי דקות.',
                                                                 [f'<a class="btn btn-gold" href="/gil/test/">{ico("i-sprout")}למבחן החופש</a>', f'<a class="btn btn-line" href="/gil/services/">לליווי אישי{ico("i-chev")}</a>'])
page('protocol/', 'הפרוטוקול | גיל נווה', 'סדר היום של גיל נווה מ־05:20 עד 21:15, עם מה שהוא עושה ברגע זה. התוספים והכלים שלו, ושיטת מרחב חופשי: שישה עוגנים יומיים.',
     proto_body, '/gil/protocol/')

# ---------- services ----------
svc = part('5-services')
svc = re.sub(r'<div class="sec-head">.*?</div>\s*', '', svc, count=1, flags=re.S)
svc = re.sub(r'<article class="([^"]*)">(.*?data-svc="(\w+)")', lambda m: f'<article class="{m.group(1)}" id="{m.group(3)}">{m.group(2)}', svc, flags=re.S)
svc = svc.replace('class="sec svc"', 'class="sec svc first"')
svc_head = phead('שירותים', 'לעבוד איתי', 'כל הפעילות המקצועית שלי מתקיימת בחלון אחד. לא לפני, לא אחרי.',
                 f'<span class="window">{ico("i-clock")}חלון עבודה <span class="t">11:00–12:15</span></span>')
page('services/', 'שירותים ומחירים | גיל נווה', 'ליווי אישי של 90 יום, סדנת עוגנים יומיים, הליכה קבוצתית והרצאה לארגונים. כל הפעילות בין 11:00 ל־12:15.',
     svc_head + svc + part('13-contact'), '/gil/services/', sticky_href='#contact')

# ---------- journal ----------
jr = phead('מאמרים', 'מה שלמדתי על הגוף', 'על קפה, אור, הליכה, עבודה, מדדים וחופשה.') + f'''<section class="sec arts first">
  <div class="wrap"><div class="agrid">{art_cards()}</div></div>
</section>
'''
page('journal/', 'מאמרים | גיל נווה', 'מאמרים של גיל נווה על קפה, אור הבוקר, הליכה אחרי אוכל, חלון עבודה, מדדים ושגרה בחופשה.', jr, '/gil/journal/')
for a in ARTS:
    paras = ''.join(f'<p class="pull">״{html.escape(p[1:])}״</p>' if p.startswith('>') else f'<p>{html.escape(p)}</p>' for p in a['body'])
    body = phead(a['cat'], a['title'], f'גיל נווה · {a["min"]} דקות קריאה', cls='post-head') + f'''<section class="sec post first">
  <div class="wrap">
    <article class="reader">
      <p class="ex">{a["ex"]}</p>
      <div class="rbody">{paras}</div>
      <div class="sign"><img src="/gil/img/gil.webp" alt="" width="88" height="88" loading="lazy"><span>גיל נווה · מאמן לאורח חיים מיטבי</span></div>
      <a class="btn btn-green btn-block" href="/gil/services/?s=program#contact" data-t="article_cta:{a["id"]}">לליווי אישי – 90 יום</a>
    </article>
  </div>
</section>
<section class="sec arts more">
  <div class="wrap"><h2 class="more-h">עוד מאמרים</h2><div class="agrid">{art_cards(skip=a["id"], small=True)}</div></div>
</section>
'''
    page(f'journal/{a["id"]}/', f'{a["title"]} | גיל נווה', a['ex'], body, '/gil/journal/')

# ---------- about ----------
story = part('8-story')
story = re.sub(r'<div class="sec-head">.*?</div>\s*', '', story, count=1, flags=re.S).replace('class="sec story"', 'class="sec story first"')
media = part('9-media').replace('id="podBtn"', 'data-video="gil-podcast"')
ab = phead('הסיפור שלי', 'מסמנכ״ל לאדם חופשי', 'עשרים שנה של קריירה, נקודת מפנה אחת, ושגרה שהיא חופש.') + story + media + part('12-faq')
page('about/', 'הסיפור שלי | גיל נווה', 'מסמנכ״ל תפעול לאדם חופשי: הסיפור של גיל נווה, ההכשרות, הופעות בתקשורת ושאלות נפוצות.', ab, '/gil/about/')

# ---------- assets ----------
helpers = '''// Gil Naveh's site - shared by every page (built by scripts/releases/gil/build.py; edit src/site-core.js there)
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const T = (x) => { try { window.track && window.track('click', x); } catch (e) {} };
const qs = new URLSearchParams(location.search);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ico = (id, cls = '') => `<svg class="ico ${cls}"><use href="#${id}"/></svg>`;
'''
open(os.path.join(OUT, 'site.js'), 'w', encoding='utf-8', newline='\n').write(helpers + rd('_p.js') + '\n' + rd('_q.js') + rd('site-core.js'))
open(os.path.join(OUT, 'site.css'), 'w', encoding='utf-8', newline='\n').write(rd('site.css') + '\n' + rd('extra.css'))
print('wrote site.js, site.css')
