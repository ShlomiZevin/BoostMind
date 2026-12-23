# builds "ואנחנו לאוטובוסים" (Amnon Halperin's educational journeys to Poland) into public/poland/
#   python scripts/releases/amnon/build.py
# four pages share one header + menu + footer, site.css and site.js (mobile first)
import os, re, html, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, '..', '..', '..', 'public', 'poland')
SITE = 'https://shlomiverse.com/poland/'
NAME = 'ואנחנו לאוטובוסים'
V = '1'

SPRITE = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="logo" viewBox="0 0 46 30"><rect x="3" y="3" width="38" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M8 8h6v5H8zM17 8h6v5h-6zM26 8h6v5h-6z" fill="currentColor"/><path d="M36 8h3.5v8H36" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="21" r="3" fill="#fff" stroke="currentColor" stroke-width="2.2"/><circle cx="32" cy="21" r="3" fill="#fff" stroke="currentColor" stroke-width="2.2"/><path d="M2 27c10-3 28-3 42 0" fill="none" stroke="#F2B33D" stroke-width="2.4" stroke-linecap="round"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></symbol>
<symbol id="i-cal" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></symbol>
<symbol id="i-bus" viewBox="0 0 24 24"><rect x="4" y="3.5" width="16" height="14" rx="3"/><path d="M4 11h16M8 21v-3.5M16 21v-3.5"/><circle cx="8" cy="14.5" r=".8"/><circle cx="16" cy="14.5" r=".8"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M5 4L3 6M19 4l2 2"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/></symbol>
<symbol id="i-med" viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/></symbol>
<symbol id="i-cert" viewBox="0 0 24 24"><circle cx="12" cy="9" r="5.5"/><path d="M9 14l-1.5 7L12 19l4.5 2L15 14"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.2c3 .2 5.5 2.4 5.5 5.8"/></symbol>
<symbol id="i-candle" viewBox="0 0 24 24"><path d="M12 3c1.8 2 1.8 3.6 0 5-1.8-1.4-1.8-3 0-5z"/><rect x="9" y="10" width="6" height="11" rx="1"/></symbol>
<symbol id="i-clip" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 10"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/></symbol>
</svg>'''


def ico(i):
    return f'<svg class="ico" aria-hidden="true"><use href="#{i}"/></svg>'


NAV = [('/poland/', 'בית', 'i-bus'), ('/poland/route/', 'מסלול המסע', 'i-route'), ('/poland/amnon/', 'המדריך הראשי', 'i-users'),
       ('/poland/prepare/', 'הכנה למסע', 'i-clip'), ('/poland/#contact', 'תיאום מסע', 'i-cal')]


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
<meta name="theme-color" content="#12284A">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="{NAME}">
<meta property="og:url" content="{url}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}">
<meta property="og:image" content="{SITE}img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{NAME} – מסעות חינוכיים לפולין, עם אמנון הלפרין">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{SITE}img/og.jpg">
<link rel="icon" href="/poland/img/favicon.svg" type="image/svg+xml"><link rel="icon" href="/poland/img/icon.png" type="image/png"><link rel="apple-touch-icon" href="/poland/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;900&amp;family=Heebo:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
<link rel="stylesheet" href="/poland/site.css?v={V}">
'''


def header(cur):
    nav = ''.join(f'<a href="{u}"{" aria-current=page" if u == cur else ""}>{n}</a>' for u, n, _ in NAV[1:4])
    links = ''.join(f'<li><a href="{u}">{ico(i)}{n}</a></li>' for u, n, i in NAV[:4])
    return f'''<header class="top">
  <div class="wrap">
    <a class="brand" href="/poland/" aria-label="{NAME} – דף הבית"><svg aria-hidden="true"><use href="#logo"/></svg><span><b>{NAME}</b><small>מסעות חינוכיים לפולין · מאז 1998</small></span></a>
    <nav class="nav" aria-label="ניווט ראשי">{nav}</nav>
    <a class="btn btn-gold cta-top" href="/poland/#contact" data-t="cta_top">תיאום מסע</a>
    <button class="iconbtn" id="burger" aria-label="תפריט" aria-expanded="false" aria-controls="menu">{ico('i-menu')}</button>
  </div>
</header>
<div class="sheet" id="menu" aria-hidden="true">
  <div class="panel" role="dialog" aria-modal="true" aria-label="תפריט">
    <div class="grab"></div>
    <div class="phead"><span class="brand"><svg aria-hidden="true"><use href="#logo"/></svg><span><b>{NAME}</b><small>מסעות חינוכיים לפולין</small></span></span><button class="iconbtn" data-close aria-label="סגירה">{ico('i-x')}</button></div>
    <ul class="links">{links}<li class="wide"><a href="/poland/#contact">{ico('i-cal')}לתיאום מסע לבית הספר</a></li></ul>
  </div>
</div>
'''


def footer(sticky=True):
    nav = ''.join(f'<a href="{u}">{n}</a>' for u, n, _ in NAV)
    st = f'<div class="sticky hide" id="sticky"><a class="btn btn-gold" href="/poland/#contact" data-t="sticky_cta">{ico("i-cal")}לתיאום מסע לבית הספר</a></div>' if sticky else ''
    return f'''<footer>
  <div class="wrap">
    <span class="brand"><svg aria-hidden="true"><use href="#logo"/></svg><span><b>{NAME}</b><small>מסעות חינוכיים לפולין · מאז 1998</small></span></span>
    <p style="margin-top:16px">משרדי החברה פתוחים בימים א׳–ה׳, <span class="t">08:00</span>–<span class="t">16:00</span>. בזמן משלחת המענה ניתן מהאוטובוס.</p>
    <nav class="fnav" aria-label="ניווט בתחתית">{nav}<a href="/c/amnon-halperin">סרטונים מהמסעות</a></nav>
    <div class="legal">{NAME} בע״מ · מפעיל מסעות חינוכיים לפולין למשלחות בתי ספר. התוכנית החינוכית בכל מסע מותאמת לתוכנית הלימודים ולהנחיות הביטחון בתוקף. שעות ההתייצבות המופיעות באתר מחייבות.<br>© 2026 {NAME}</div>
  </div>
</footer>
{st}
<div class="toast" id="toast" role="status"></div>
<script src="/poland/site.js?v={V}" defer></script>
<script src="/t.js" data-site="poland" defer></script>
<script src="/verse/site-signin.js" defer></script>
</body>
</html>
'''


def page(path, title, desc, body, cur, sticky=True):
    doc = head(path, title, desc) + '</head>\n<body>\n' + SPRITE + '\n' + header(cur) + '<main>\n' + body + '</main>\n' + footer(sticky)
    d = os.path.join(OUT, path)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8', newline='\n').write(doc)
    print('wrote', '/poland/' + path)


def phead(kicker, title, lead):
    return f'''<section class="pagehead">
  <div class="wrap">
    <a class="crumb" href="/poland/">{NAME}</a> <span style="color:#9FB0C8">/ {kicker}</span>
    <h1>{title}</h1>
    <p>{lead}</p>
  </div>
</section>
'''


# ---------- the journey, day by day (history first, then the day's arrangements - in the same tone) ----------
DAYS = [
    dict(n=1, img='warsaw', h='ורשה – גטו ורשה', p='נחיתה בוורשה ומשם ישר לרחובות הגטו: אומשלגפלאץ, אנדרטת רפופורט ומילא 18, ממנו פיקדו מרדכי אנילביץ׳ וחבריו על המרד.',
         lg='ערב: חלוקת חדרים ומפתחות. המדריך הראשי בחדר 214.',
         s=[('05:30', 'התייצבות בנתב״ג'), ('12:40', 'נחיתה בוורשה'), ('14:00', 'גטו ורשה ואומשלגפלאץ'), ('19:30', 'ארוחת ערב וחלוקת חדרים')]),
    dict(n=2, img='treblinka', h='טרבלינקה', p='מחנה ההשמדה שבו נרצחו כ־870 אלף יהודים. 17,000 אבנים עומדות היום ביער, וכ־700 מהן נושאות שמות של קהילות שלמות שנמחקו.',
         lg='כריכים לדרך: מדבקה ירוקה = מנה צמחונית.',
         s=[('05:30', 'השכמה'), ('06:15', 'ארוחת בוקר'), ('07:00', 'יציאה לטרבלינקה'), ('13:00', 'חלוקת כריכים באוטובוס')]),
    dict(n=3, img='tykocin', h='טיקוטין ויער לופוחובה', p='בית הכנסת הגדול של טיקוטין, משנת 1642, ניצב עד היום בכיכר העיירה. באוגוסט 1941 הובלו יהודי טיקוטין ליער לופוחובה ונרצחו בבורות הירי.',
         lg='שירותים מסביב לפינה, 2 זלוטי. מכאן שלוש שעות נסיעה בלי עצירות.',
         s=[('08:00', 'יציאה לטיקוטין'), ('10:30', 'בית הכנסת הגדול'), ('12:00', 'יער לופוחובה'), ('13:15', 'עצירת שירותים אחרונה')]),
    dict(n=4, img='majdanek', h='לובלין ומיידנק', p='מחנה מיידנק נשמר כמעט כפי שהיה: הצריפים, תאי הגזים, והמאוזוליאום שבו גל האפר של הנרצחים.',
         lg='ארוחת צהריים בשקיות. נא לא להשאיר שקיות על הספסלים.',
         s=[('07:30', 'יציאה ללובלין'), ('10:00', 'מחנה מיידנק'), ('13:30', 'ארוחת צהריים בשקיות'), ('15:00', 'נסיעה לקרקוב')]),
    dict(n=5, img='kazimierz', h='קרקוב – רובע קז׳ימייז׳', p='רובע קז׳ימייז׳, ליבה של יהדות קרקוב במשך מאות שנים: בית הכנסת והקברות של הרמ״א, וכיכר גיבורי הגטו.',
         lg='45 דקות זמן חופשי בכיכר השוק. נפגשים ליד האוטובוסים, לא ליד הכנסייה.',
         s=[('08:30', 'רובע קז׳ימייז׳'), ('11:00', 'כיכר גיבורי הגטו'), ('14:00', 'כיכר השוק – 45 דקות'), ('14:45', 'התייצבות באוטובוסים')]),
    dict(n=6, img='candles', h='אושוויץ־בירקנאו', p='היום המרכזי של המסע. במחנות אושוויץ ובירקנאו נרצחו כמיליון יהודים. נלך לאורך מסילת הרכבת עד האנדרטה, ונקיים בה טקס.',
         lg='השכמה 05:30. האוטובוסים לא יכולים להיכנס, ממשיכים רגלית, בזוגות.',
         s=[('05:30', 'השכמה'), ('07:00', 'אושוויץ I'), ('11:30', 'בירקנאו'), ('15:00', 'טקס ליד האנדרטה')]),
    dict(n=7, img='warsaw', h='טקס סיום וסיכום', p='ערב סיכום של המשלחת: מה אנחנו לוקחים איתנו מכאן, ואיזו התחייבות לזיכרון אנחנו מביאים הביתה.',
         lg='החזרת התצלומים לשמרדפים. לא לקפל, בבקשה. אני משתמש בהם גם במסעות הבאים.',
         s=[('09:00', 'נסיעה לוורשה'), ('17:00', 'טקס הסיום'), ('20:00', 'החזרת התצלומים'), ('22:00', 'כיבוי אורות')]),
    dict(n=8, img='hero-m', h='חזרה הביתה', p='טיסה חזרה לישראל. נחיתה בנתב״ג ומפגש עם ההורים באולם הנכנסים.',
         lg='השכמה 03:45. המזוודות מחוץ לחדר עד 04:00.',
         s=[('03:45', 'השכמה'), ('04:30', 'יציאה לשדה התעופה'), ('08:10', 'המראה'), ('12:30', 'נחיתה בנתב״ג')]),
]


def day_card(d, full=False):
    sched = ''
    if full:
        sched = '<ul class="sched">' + ''.join(f'<li><span class="t">{t}</span><span>{x}</span></li>' for t, x in d['s']) + '</ul>'
    return f'''<li class="day rv"><img src="/poland/img/{d['img']}.jpg" alt="" loading="lazy" width="480" height="480"><div><span class="n">יום {d['n']}</span><h3>{d['h']}</h3><p>{d['p']}</p><div class="lg">{ico('i-clock')}<span>{d['lg']}</span></div>{sched}</div></li>'''


TRUST = f'''<section class="trust"><div class="wrap"><ul>
<li>{ico('i-cert')}בהתאם להנחיות משרד החינוך</li><li>{ico('i-shield')}ביטוח מלא לכל משתתף</li><li>{ico('i-med')}חובש בכל אוטובוס</li><li>{ico('i-clock')}יציאה בזמן. תמיד.</li>
</ul></div></section>'''

FORM = f'''<section id="contact" class="alt">
  <div class="wrap">
    <span class="kick">תיאום מסע לבית הספר</span>
    <h2>משלחת תשפ״ז: מתחילים לתאם</h2>
    <p class="lead">רכזי חינוך, מנהלים וועדי הורים: השאירו פרטים, ונחזור אליכם עם הצעה מסודרת, לוח זמנים ותוכנית חינוכית.</p>
    <div class="formbox">
      <div id="ask">
      <form id="form" novalidate>
        <div class="row2">
          <div><label for="fName">שם מלא</label><input id="fName" name="name" autocomplete="name"></div>
          <div><label for="fRole">תפקיד</label><select id="fRole" name="choice"><option>רכז/ת חינוך חברתי</option><option>מנהל/ת בית ספר</option><option>ועד הורים</option><option>אחר</option></select></div>
          <div><label for="fSchool">בית הספר</label><input id="fSchool" name="school"></div>
          <div><label for="fCity">יישוב</label><input id="fCity" name="city"></div>
          <div><label for="fSize">מספר תלמידים (משוער)</label><input id="fSize" name="size" inputmode="numeric"></div>
          <div><label for="fMonth">חודש מבוקש</label><select id="fMonth" name="month"><option value="">עוד לא ידוע</option><option>אוקטובר</option><option>נובמבר</option><option>דצמבר</option><option>ינואר</option><option>פברואר</option><option>מרץ</option><option>אפריל</option><option>מאי</option></select></div>
        </div>
        <label for="fContact">טלפון או דוא״ל לחזרה</label><input id="fContact" name="contact" autocomplete="email" dir="auto">
        <label for="fMsg">הערות (לא חובה)</label><textarea id="fMsg" name="message" placeholder="תלמידים עם צרכים מיוחדים, העדפות תזונה, ימים שאינם מתאימים..."></textarea>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn btn-gold" id="go" type="submit">שליחת הפנייה</button>
        <div class="err" id="err" role="alert"></div>
        <p class="note">לפני השליחה תתבקשו להתחבר עם חשבון Google, כדי שנוכל לחזור אליכם בבטחה.</p>
      </form>
      </div>
      <div class="done" id="done" hidden>{ico('i-check')}<h3>הפנייה התקבלה</h3><p class="lead" style="margin:8px auto 0">נחזור אליכם בימים הקרובים עם הצעה מסודרת. עד אז, אפשר להתחיל לארוז.</p><p style="margin-top:16px"><a class="btn btn-line" href="/poland/prepare/">לרשימת הציוד</a></p></div>
    </div>
  </div>
</section>'''


def build():
    os.makedirs(OUT, exist_ok=True)
    for f in ('site.css', 'site.js'):
        shutil.copy(os.path.join(SRC, f), os.path.join(OUT, f))

    # ---------- home ----------
    home = f'''<section class="hero">
  <div class="ph" role="img" aria-label="אמנון הלפרין בכיכר השוק בקרקוב, ומאחוריו המשלחת עולה לאוטובוסים"></div>
  <div class="wrap tx">
    <span class="kick" style="color:var(--gold)">מסעות חינוכיים לפולין · מאז 1998</span>
    <h1>זיכרון, שליחות<br>ולוח זמנים מדויק</h1>
    <p>26 שנה אנחנו מלווים משלחות תלמידים לפולין: את הסיפור ההיסטורי במלוא עומקו, את התלמידים ביד רכה, ואת האוטובוס שיוצא בדיוק בזמן.</p>
    <div class="btns"><a class="btn btn-gold" href="#contact" data-t="cta_hero">{ico('i-cal')}לתיאום מסע לבית הספר</a><a class="btn btn-line" href="/poland/route/" data-t="hero_route">מסלול המסע</a></div>
  </div>
</section>
<section class="facts"><ul>
<li>{ico('i-cal')}8 ימים</li><li>{ico('i-pin')}6 ערים</li><li>{ico('i-bus')}2 אוטובוסים</li><li>{ico('i-clock')}השכמה <span class="t">05:30</span></li>
</ul></section>
<div class="wrap"><div class="live" aria-live="polite"><span class="dot"></span><div><b>עכשיו בפולין: <span class="t" id="plClock">--:--</span></b><small>ההשכמה הבאה של המשלחת בעוד <span class="t" id="plLeft">--:--</span> שעות</small></div></div></div>

<section>
  <div class="wrap">
    <span class="kick">למה אנחנו</span>
    <h2>מסע אחד, שלוש מחויבויות</h2>
    <div class="cards">
      <div class="card rv">{ico('i-book')}<h3>עומק היסטורי</h3><p>כל אתר מוצג בהקשר המלא שלו: הקהילה שחיה כאן, מה עלה בגורלה, ומה נשאר ממנה. בלי קיצורי דרך.</p></div>
      <div class="card rv">{ico('i-users')}<h3>ליווי חינוכי</h3><p>מדריכים ותיקים, שיחות עיבוד בכל ערב, וקשב לכל תלמיד ותלמידה. המסע לא נגמר כשחוזרים הביתה.</p></div>
      <div class="card rv">{ico('i-clock')}<h3>לוגיסטיקה בלי פשרות</h3><p>שעות התייצבות, חלוקת חדרים, ארוחות ושירותים בדרך: הכול מתוכנן מראש, עד הזלוטי האחרון.</p></div>
    </div>
  </div>
</section>

<section class="alt">
  <div class="wrap">
    <span class="kick">מסלול המסע</span>
    <h2>שמונה ימים. כל דקה מתוכננת.</h2>
    <ul class="days">{''.join(day_card(d) for d in DAYS[:4])}</ul>
    <p class="more"><a class="btn btn-navy" href="/poland/route/" data-t="route_more">{ico('i-route')}למסלול המלא, יום אחר יום</a></p>
  </div>
</section>

<section>
  <div class="wrap founder">
    <img class="rv" src="/poland/img/amnon.jpg" alt="אמנון הלפרין, המייסד והמדריך הראשי" width="640" height="960" loading="lazy">
    <div>
      <span class="kick">המייסד והמדריך הראשי</span>
      <h2>אמנון הלפרין</h2>
      <p class="lead">איש חינוך ומדריך משלחות לפולין מאז 1998. מקפיד על דיוק היסטורי, על עברית תקנית ועל עמידה בלוח הזמנים של המשלחת. מבחינתו, הנחלת הזיכרון וההתייצבות בזמן הן חלק מאותה משימה.</p>
      <blockquote>״המסע לפולין הוא מסע של זיכרון. ולכן כל דקה בו חשובה – גם דקות ההתייצבות.״</blockquote>
      <div class="nums"><div><b>412</b><small>משלחות</small></div><div><b>26</b><small>שנות הדרכה</small></div><div><b>0</b><small>תלמידים שנשארו מאחור</small></div></div>
      <p class="more"><a class="btn btn-line" href="/poland/amnon/" data-t="amnon_more">להכיר את אמנון</a></p>
    </div>
  </div>
</section>

<section class="alt">
  <div class="wrap">
    <span class="kick">מה אומרים עלינו</span>
    <h2>בתי ספר חוזרים אלינו כל שנה</h2>
    <div class="quotes">
      <div class="q rv"><p>״המסע הכי מאורגן שהיה לנו. אף תלמיד לא איחר לאוטובוס.״</p><span>מנהלת תיכון, רעננה</span></div>
      <div class="q rv"><p>״הבן שלי חזר עם תובנות לכל החיים, וגם עם השקית של ארוחת הצהריים, מקופלת יפה.״</p><span>אמא של תלמיד י״א, מודיעין</span></div>
      <div class="q rv"><p>״אמנון הוא האדם היחיד שראיתי מסכם את תולדות יהדות פולין ומודיע על עצירת שירותים באותו משפט, ושניהם מרגשים.״</p><span>רכז חינוך חברתי, באר שבע</span></div>
    </div>
  </div>
</section>
{TRUST}
{FORM}
'''
    page('', f'{NAME} – מסעות חינוכיים לפולין', 'מסעות חינוכיים לפולין למשלחות בתי ספר, מאז 1998. עם אמנון הלפרין: זיכרון, שליחות ולוח זמנים מדויק.', home, '/poland/')

    # ---------- the route ----------
    route = phead('מסלול המסע', 'מסלול המסע – 8 ימים', 'המסלול שלנו למשלחות תשפ״ז, יום אחר יום: האתרים, הסיפור שלהם, ולוח הזמנים המדויק. השעות לפי שעון פולין.') + f'''
<section class="full"><div class="wrap"><ul class="days">{''.join(day_card(d, True) for d in DAYS)}</ul>
<p class="note" style="margin-top:20px">המסלול עשוי להשתנות לפי מזג האוויר, הנחיות הביטחון ושעות הפתיחה של האתרים. שעות ההשכמה אינן משתנות.</p></div></section>
{TRUST}
<section><div class="wrap" style="text-align:center"><h2>רוצים את המסלול הזה לבית הספר שלכם?</h2><p class="more"><a class="btn btn-gold" href="/poland/#contact" data-t="route_cta">{ico('i-cal')}לתיאום מסע</a></p></div></section>
'''
    page('route/', f'מסלול המסע – 8 ימים | {NAME}', 'מסלול מסע חינוכי לפולין בן 8 ימים: ורשה, טרבלינקה, טיקוטין, מיידנק, קרקוב ואושוויץ־בירקנאו, עם לוח הזמנים המלא.', route, '/poland/route/')

    # ---------- Amnon ----------
    amnon = phead('המדריך הראשי', 'אמנון הלפרין', 'מייסד החברה ומדריך ראשי. 26 שנות הדרכה, 412 משלחות, ועוד לא אוטובוס אחד שיצא באיחור.') + f'''
<section><div class="wrap founder">
  <img src="/poland/img/amnon.jpg" alt="אמנון הלפרין" width="640" height="960">
  <div>
    <h2>על אמנון</h2>
    <p class="lead">אמנון הלפרין הוא איש חינוך ומדריך ותיק של משלחות תלמידי תיכון לפולין. הוא רואה בהנחלת זיכרון השואה שליחות חינוכית, ולוקח ברצינות רבה גם את האחריות לניהול המסע עצמו: שעות ההתייצבות, חלוקת החדרים, סדרי הנסיעה והציוד האישי של כל תלמיד.</p>
    <p class="lead" style="margin-top:12px">הוא מתנסח באותו כובד ראש בכל נושא, ומקפיד על עברית תקנית גם בהנחיות הפשוטות ביותר. תלמידים שלו זוכרים אותו שנים אחר כך, בעיקר בזכות משפט אחד.</p>
    <blockquote>״ואנחנו לאוטובוסים.״</blockquote>
  </div>
</div></section>
<section class="alt"><div class="wrap">
  <span class="kick">עקרונות ההדרכה</span>
  <h2>שלושה דברים שאמנון לא מוותר עליהם</h2>
  <ol class="rules">
    <li><div><h3>דיוק היסטורי</h3><p>כל תאריך, כל מספר וכל שם נבדקים. זיכרון לא מעגלים.</p></div></li>
    <li><div><h3>עברית תקנית</h3><p>גם בהודעה על חלוקת כריכים. במיוחד בהודעה על חלוקת כריכים.</p></div></li>
    <li><div><h3>לוח הזמנים</h3><p>משלחת של 90 תלמידים שמאחרת עשר דקות מאחרת 900 דקות. האוטובוס לא מחכה.</p></div></li>
  </ol>
</div></section>
<section><div class="wrap" style="text-align:center">
  <h2>מהמסעות של אמנון</h2>
  <p class="lead" style="margin:10px auto 0">רגעים מתוך המסעות, בדרך בין האתרים.</p>
  <p class="more"><a class="btn btn-navy" href="/c/amnon-halperin" data-t="videos">לצפייה בסרטונים</a></p>
</div></section>
{FORM}
'''
    page('amnon/', f'אמנון הלפרין – המדריך הראשי | {NAME}', 'אמנון הלפרין, מייסד ואנחנו לאוטובוסים ומדריך משלחות לפולין מאז 1998.', amnon, '/poland/amnon/')

    # ---------- getting ready ----------
    PACK = ['דגל ישראל', 'נר נשמה', 'ספר תהילים', 'מעיל חם, כובע וכפפות', 'נעליים נוחות להליכה ארוכה', 'מטבעות של 2 זלוטי לשירותים', 'שעון מעורר ל־05:30 (ולגיבוי, עוד אחד)', 'שקית לארוחת הצהריים', 'תרופות אישיות ומכתב מהרופא', 'מטען נייד', 'דרכון בתוקף לשישה חודשים לפחות']
    pack = ''.join(f'<li><label><input type="checkbox" value="{i}"><span>{html.escape(x)}</span></label></li>' for i, x in enumerate(PACK))
    prep = phead('הכנה למסע', 'הכנה למסע', 'כל מה שתלמידים והורים צריכים לדעת לפני היציאה: מה אורזים, כללי המשלחת ושאלות נפוצות.') + f'''
<section><div class="wrap">
  <span class="kick">רשימת ציוד</span>
  <h2>מה אורזים למסע</h2>
  <p class="lead">סמנו כל פריט שכבר נמצא במזוודה. הרשימה נשמרת בטלפון שלכם.</p>
  <ul class="check" id="pack">{pack}</ul>
  <div class="bar"><i id="packBar"></i></div><div class="barlbl" id="packLbl"></div>
</div></section>
<section class="alt"><div class="wrap">
  <span class="kick">כללי המשלחת</span>
  <h2>שישה כללים, בלי יוצא מן הכלל</h2>
  <ol class="rules">
    <li><div>מגיעים לכל התייצבות חמש דקות לפני השעה. השעה היא שעת היציאה, לא שעת ההגעה.</div></li>
    <li><div>הולכים בזוגות, ומשאירים מקום ליתר הולכי הרגל. המדרכות בפולין צרות.</div></li>
    <li><div>במקומות הומי אדם נשארים כדבוקה אחת.</div></li>
    <li><div>התצלומים שאתם מקבלים באתרים הם התיעוד האחרון של אנשים אמיתיים. לא לקפל, בבקשה. הם חוזרים לשמרדפים בסוף כל יום.</div></li>
    <li><div>מי שיש לו כסף קטן, שיעזור לחברים. השירותים בדרך עולים 2 זלוטי.</div></li>
    <li><div>מי שהולך לאיבוד, נשאר במקום ומתקשר למדריך. אם אין קליטה, נפגשים ליד האוטובוסים.</div></li>
  </ol>
</div></section>
<section><div class="wrap">
  <span class="kick">שאלות נפוצות</span>
  <h2>הורים שואלים</h2>
  <div class="faq">
    <details><summary>כמה תלמידים יש בכל אוטובוס?</summary><p>עד 48 תלמידים, מדריך, מורה מלווה, מאבטח וחובש. המדריך יושב תמיד במושב הראשון, כדי לראות את כולם ואת השעון.</p></details>
    <details><summary>מה עם אוכל כשר וצמחוני?</summary><p>כל הארוחות כשרות. מנות צמחוניות מסומנות במדבקה ירוקה, ומנות טבעוניות במדבקה כתומה. נא לציין העדפות בטופס הרישום.</p></details>
    <details><summary>האם התלמידים יכולים להתקשר הביתה?</summary><p>כן, בכל ערב, אחרי שיחת העיבוד ולפני כיבוי האורות. בזמן הביקור באתרים הטלפונים כבויים.</p></details>
    <details><summary>מה קורה אם תלמיד מאחר לאוטובוס?</summary><p>זה לא קרה מאז 2011.</p></details>
    <details><summary>כמה כסף כיס מומלץ?</summary><p>כ־150 זלוטי לכל המסע, ובהם מטבעות של 2 זלוטי לשירותים. הזמן החופשי היחיד הוא 45 דקות בכיכר השוק בקרקוב.</p></details>
    <details><summary>איך נראה יום טיפוסי?</summary><p>השכמה ב־05:30, ארוחת בוקר, יום של ביקורים באתרים, ארוחת ערב, שיחת עיבוד וכיבוי אורות ב־22:00. הלוח המלא מופיע בדף <a href="/poland/route/">מסלול המסע</a>.</p></details>
  </div>
</div></section>
{TRUST}
'''
    page('prepare/', f'הכנה למסע – ציוד, כללים ושאלות | {NAME}', 'רשימת הציוד למסע לפולין, כללי המשלחת ותשובות לשאלות של הורים.', prep, '/poland/prepare/')


if __name__ == '__main__':
    build()
