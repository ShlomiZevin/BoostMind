"""הנויה (shlomiverse.com/hanoya/): the copy (copy/a.json, copy/b.json + home.json-like fixed texts here) -> public/hanoya/.
python scripts/releases/noya/build.py   (site.css is hand-written in public/hanoya/)"""
import datetime as dt
import html
import json
import os

R = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('HANOYA_OUT') or os.path.join(R, '..', '..', '..', 'public', 'hanoya')
A = json.load(open(R + '/copy/a.json', encoding='utf8'))['episodes']
B = json.load(open(R + '/copy/b.json', encoding='utf8'))
H = json.load(open(R + '/copy/home.json', encoding='utf8'))


def shift(d, days):
    return (dt.datetime.strptime(d, '%d.%m.%Y') + dt.timedelta(days=days)).strftime('%d.%m.%Y')


# Terra dated everything to May-June 2026: the podcast is alive now (the last episode = 25.11.2026, every second Wednesday)
for e in A:
    e['date'] = shift(e['date'], 189)
for a in B['articles']:
    a['date'] = shift(a['date'], 161)
B['method']['data']['base'] = B['method']['data']['base'].replace('במאי 2026', 'באוקטובר 2026')
B['appearances'][0]['date'] = '11.2026'


def E(s):
    return html.escape(s.replace('הצד השני מבינה', 'הצד השני מבין'), quote=False)


P = lambda l: ''.join(f'<p>{E(x)}</p>' for x in l)
UL = lambda l: '<ul>' + ''.join(f'<li>{E(x)}</li>' for x in l) + '</ul>'
GAME = '/play/noya-games-not-precise'
NAV = [('episodes/', 'כל הפרקים'), ('app/', 'האפליקציה שלי'), (GAME, 'המשחק ״זה מדויק לי״'), ('method/', 'שיטת המרווח'), ('work/', 'לעבוד איתי'), ('journal/', 'היומן'), ('texts/', 'טקסטים'),
       ('#about', 'קצת עליי'), ('guest/', 'התארחתי ב...'), ('press/', 'לתקשורת'), ('#contact', 'בואי נדבר')]
WAVE = '<svg class="wave" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path fill="#fdf5ef" d="M0 60V34C200 2 420 2 640 28s380 26 560-6v38z"/></svg>'
FONTS = 'https://fonts.googleapis.com/css2?family=Bellefair&amp;family=Assistant:wght@400;600;700&amp;display=swap'


def page(path, title, desc, body, extra=''):
    nav = ''.join(f'<a href="{h if h[0] == "/" else "/hanoya/" + h}">{t}</a>' for h, t in NAV)
    url = 'https://shlomiverse.com/hanoya/' + path
    t, d = html.escape(title), html.escape(desc)
    s = f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{d}">
<meta name="theme-color" content="#9d4452">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="הנויה">
<meta property="og:url" content="{url}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}">
<meta property="og:image" content="https://shlomiverse.com/hanoya/img/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/hanoya/img/icon.png"><link rel="apple-touch-icon" href="/hanoya/img/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="{FONTS}" rel="stylesheet">
<link rel="stylesheet" href="/hanoya/site.css?v=4">
</head>
<body>
<header><div class="w"><a href="/hanoya/" aria-label="הנויה"><img src="/hanoya/img/logo.webp?v=3" alt="הנויה" width="700" height="526"></a><button class="bg" id="burger" aria-label="תפריט" aria-expanded="false"><svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 2h24M2 10h24M2 18h24"/></svg></button></div></header>
<div class="menu" id="menu"><button aria-label="סגירה">×</button><a href="/hanoya/">הנויה</a>{nav}</div>
<main>{body}</main>
<footer><div class="w"><img src="/hanoya/img/logo.webp?v=3" alt="הנויה" width="700" height="526" loading="lazy"><nav>{nav}</nav><p>נויה שנקר | ״הנויה״ | פודקאסט, מפגשים וכלים להתבוננות | כל הזכויות שמורות</p><p>הליווי והסדנאות אינם טיפול נפשי ואינם תחליף לו.</p></div></footer>
<script src="/hanoya/site.js" defer></script>
{extra}<script src="/t.js" data-site="hanoya" defer></script>
</body>
</html>
'''
    d = os.path.join(OUT, path)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf8', newline='\n').write(s)


def head(t, s, k=''):
    k = f'<div class="k">{E(k)}</div>' if k else ''
    return f'<section class="dark phead"><div class="w"><a class="back" href="/hanoya/">הנויה</a>{k}<h1>{E(t)}</h1><p>{E(s)}</p></div>{WAVE}</section>'


body = lambda inner, cls='first', sid='': f'<section class="{cls}"{f" id={sid!r}" if sid else ""}><div class="w art">{inner}</div></section>'
CTA = lambda t, c: f'<div class="row"><a class="btn" href="/hanoya/?topic={c}#contact">{t}</a></div>'
pic = lambda f, alt, w=1200, h=800: f'<img class="pic" src="/hanoya/img/{f}" alt="{alt}" width="{w}" height="{h}" loading="lazy">'
say = lambda who, text, c='': f'<div class="say {c}"><b>{E(who)}</b>{E(text)}</div>'
eprow = lambda e: (f'<a class="ep" href="/hanoya/episodes/{e["n"]}/"><b class="n">{e["n"]}</b><div><h3>{E(e["title"])}</h3>'
                   f'<div class="meta">{e["date"]} · {E(e["len"])}<br>מתארחת: נויה שנקר</div><p>{E(e["summary"])}</p></div></a>')
txcard = lambda a: (f'<a class="card tx" href="/hanoya/texts/{a["slug"]}/"><div class="meta">{a["date"]} · {a["read"]}</div>'
                    f'<h3>{E(a["title"])}</h3><p>{E(a["lead"])}</p></a>')
nums = lambda l: '<div class="nums">' + ''.join(f'<div class="num"><b>{E(n)}</b>{E(t)}</div>' for n, t in l) + '</div>'
det = lambda q, a: f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>'

# ---- home
L, SV = A[0], H['services']
home = f'''<section class="dark hero"><div class="w"><img class="lg" src="/hanoya/img/logo.webp?v=3" alt="הנויה" width="700" height="526"><h1>כל מפגש הוא<br>מפגש עם עצמי</h1><p>{E(H["sub"])}</p><div class="row"><a class="btn" href="/hanoya/episodes/{L["n"]}/">לפרק האחרון</a><a class="btn o" href="#podcast">על הפודקאסט</a></div></div><img class="ph" src="/hanoya/img/hero.webp" alt="נויה שנקר" width="1024" height="990">{WAVE}</section>
<section id="podcast"><div class="w"><div class="k">הפודקאסט</div><h2>המנחה והמתארחת</h2><div class="pw">{pic("noya-host.webp", "נויה שנקר מראיינת את נויה שנקר")}</div><div class="art">{P(H["podcast"])}</div></div></section>
<section class="dark" id="app"><div class="w"><div class="k">חדש</div><h2>להיות איתי גם בין הפרקים</h2><div class="g2"><div class="card pc">{pic("card-app.webp", "האפליקציה של נויה שנקר", 900, 473)}<h3>האפליקציה שלי</h3><p>התובנה היומית, לוח הוויז׳ן, הפרקים והתובנות שלך. מקום לבדוק מי בתוכך פתחה אותו.</p><a class="btn w2" href="/hanoya/app/">לפתוח את האפליקציה</a></div><div class="card pc">{pic("card-game.webp", "המשחק זה מדויק לי", 900, 473)}<h3>המשחק ״זה מדויק לי״</h3><p>המחשבות שלי נופלות אל הדף, ואת מסדרת אותן. שורה מלאה הופכת לתובנה. שלי, דרכך.</p><a class="btn w2" href="{GAME}">לעלות קומה בתודעה</a></div></div></div></section>
<section class="blush"><div class="w"><div class="k">הפרק האחרון</div><h2>פרק {L["n"]}: {E(L["title"])}</h2><div class="art"><p class="meta ctr">{L["date"]} · {E(L["len"])}</p><p>{E(H["latest"])}</p><blockquote>״{E(L["quote"])}״</blockquote></div><div class="row"><a class="btn" href="/hanoya/episodes/{L["n"]}/">לעמוד הפרק</a></div></div></section>
<section><div class="w"><h2>פרקים</h2><div class="art">{"".join(eprow(e) for e in A[1:6])}</div><div class="row"><a class="btn w2" href="/hanoya/episodes/">כל הפרקים</a></div></div></section>
<section class="dark"><div class="w"><h2>המספרים</h2>{nums(H["numbers"])}</div></section>
<section id="about"><div class="w"><div class="k">נעים מאוד</div><h2>קצת עליי</h2><div class="pw">{pic("noya-cafe.webp", "נויה שנקר כותבת בבית קפה")}</div><div class="art">{P(H["about"])}<h3>בדרך לכאן</h3><div class="tl">{"".join(f"<div><b>{y}</b>{E(t)}</div>" for y, t in H["timeline"])}</div></div></div></section>
<section class="blush"><div class="w"><div class="k">שירותים</div><h2>לעבוד איתי</h2><div class="g3">{"".join(f'<div class="card"><h3>{E(s["t"])}</h3><p>{E(s["who"])}</p><p class="meta">{E(s["dur"])}</p><a class="btn w2" href="/hanoya/work/#{s["k"]}">לכל הפרטים</a></div>' for s in SV)}</div></div></section>
<section><div class="w"><div class="k">השיטה שלי</div><h2>שיטת המרווח</h2><p class="lead">{E(B["method"]["intro"][0])}</p><div class="row"><a class="btn" href="/hanoya/method/">חמשת השלבים</a></div></div></section>
<section class="dark"><div class="w"><h2>התארחתי ב...</h2><div class="g2">{"".join(f'<div class="card"><div class="meta">{a["date"]}</div><h3>{E(a["place"])}</h3><p>{E(a["title"])}</p></div>' for a in B["appearances"][:4])}</div><div class="row"><a class="btn" href="https://shlomiverse.com/v/zugiyut-1">לצפייה ב״מדברות בעד עצמן״</a><a class="btn o" href="/hanoya/guest/">לכל ההתארחויות</a></div></div></section>
<section><div class="w"><div class="k">היומן שלי</div><h2>״מרווח״</h2><div class="pw">{pic("journal.webp", "היומן מרווח", 1100, 733)}</div><p class="lead">{E(H["journal"])}</p><div class="row"><a class="btn" href="/hanoya/journal/">להציץ ביומן</a></div></div></section>
<section class="blush"><div class="w"><h2>מה המאזינות אומרות</h2><div class="g2">{"".join(f'<div class="card"><p>״{E(q)}״</p><p class="meta">{n}</p></div>' for q, n in H["reviews"])}</div></div></section>
<section><div class="w"><h2>טקסטים אחרונים</h2><div class="g2">{"".join(txcard(a) for a in B["articles"])}</div></div></section>
<section class="dark"><div class="w"><h2>במה אני מאמינה</h2><ul class="man">{"".join(f"<li>{E(m)}</li>" for m in B["manifesto"])}</ul></div></section>
<section><div class="w"><h2>שאלות נפוצות</h2><div class="art">{"".join(det(q, a) for q, a in H["faq"])}{"".join(det(f["q"], f["a"]) for f in B["faq"])}</div></div></section>
<section class="blush" id="contact"><div class="w narrow"><h2>בואי נדבר</h2><p class="lead">ספרי לי מה הביא אותך לכאן, ואחזור אלייך בהקדם.</p>
<form class="card" id="form" novalidate><label>שם מלא<input name="name" autocomplete="name" maxlength="120"></label><label>טלפון או דוא״ל<input name="contact" autocomplete="email" dir="auto" maxlength="120"></label><label>אני פונה בנושא<select name="choice" id="choice">{"".join(f"<option>{t}</option>" for t in H["topics"])}</select></label><label>מה תרצי לספר לי?<textarea name="message" maxlength="2500"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="err" id="err" role="alert"></div><button class="btn full" id="go" type="submit">שלחי פנייה</button></form>
<div class="card ctr" id="done" hidden><h3>תודה שכתבת לי</h3><p>הפנייה שלך התקבלה, ואחזור אלייך בהקדם.</p></div></div></section>'''
page('', 'הנויה - הפודקאסט של נויה שנקר', 'נויה שנקר מארחת את עצמה לשיחות על רגעים יומיומיים. הפרקים, הסדנאות, הליווי האישי ויומן ההתבוננות.', home,
     '<script src="/verse/site-signin.js" defer></script>\n<script src="/hanoya/form.js" defer></script>\n')

# ---- episodes
page('episodes/', 'כל הפרקים - הנויה', 'כל הפרקים של ״הנויה״, הפודקאסט שבו נויה שנקר מראיינת את נויה שנקר.',
     head('כל הפרקים', 'פרק חדש בכל יום רביעי שני. המנחה: נויה שנקר. המתארחת: נויה שנקר.') + body(''.join(eprow(e) for e in A)))
for i, e in enumerate(A):
    chap = ''.join(f'<div class="ch"><span>{c["t"]}</span><span>{E(c["title"])}</span></div>' for c in e['chapters'])
    talk = ''.join(say('נויה, ' + t['who'], t['text'], 'h' if t['who'] == 'המנחה' else 'g') for t in e['transcript'])
    prev = f'<h2>הפרק הקודם</h2>{eprow(A[i + 1])}' if i + 1 < len(A) else ''
    page(f'episodes/{e["n"]}/', f'פרק {e["n"]}: {e["title"]} - הנויה', e['summary'],
         head(e['title'], f'{e["date"]} · {e["len"]} · מתארחת: נויה שנקר', f'פרק {e["n"]}')
         + body(f'{P(e["notes"])}<blockquote>״{E(e["quote"])}״</blockquote><h2>פרקונים</h2>{chap}<h2>מתוך התמלול</h2>{talk}'
                f'<h2>שאלה לקחת הביתה</h2><p>{E(e["question"])}</p>{CTA("לשלוח לי את התשובה שלך", 4)}{prev}'))

# ---- method
M = B['method']
stages = ''.join(f'<h2>{i + 1}. {E(s["name"])}</h2><p>{E(s["what"])}</p>{say("דוגמה מהחיים שלי", s["example"])}' for i, s in enumerate(M['stages']))
cases = ''.join(f'<div class="card"><h3>{E(c["title"])}</h3><p class="small">{E(c["who"])}</p><p><b>איפה התחלנו.</b> {E(c["start"])}</p>'
                f'<p><b>מה עשינו.</b> {E(c["process"])}</p><p><b>איפה סיימנו.</b> {E(c["result"])}</p></div>' for c in B['cases'])
page('method/', 'שיטת המרווח - נויה שנקר', 'חמישה שלבים של שיחה וכתיבה, מתוך רגע יומיומי אחד.',
     head(M['name'], 'חמישה שלבים של שיחה וכתיבה, מתוך רגע יומיומי אחד.') + body(P(M['intro']) + stages)
     + f'<section class="dark"><div class="w"><h2>{E(M["data"]["title"])}</h2><p class="lead">{E(M["data"]["base"])}</p>'
       f'{nums([(r["num"], r["label"]) for r in M["data"]["rows"]])}<p class="lead note">{E(M["data"]["note"])}</p></div></section>'
     + body(f'<h2>תהליכים</h2>{cases}<h2>מילון</h2>{"".join(det(g["term"], g["def"]) for g in B["glossary"])}{CTA("לבדוק התאמה לליווי", 0)}', ''))

# ---- work
X, W, Z = B['accompany'], B['workshop'], B['lecture']
base = lambda s: (f'<h2>{E(s["t"])}</h2><p><b>למי זה מתאים:</b> {E(s["who"])}</p><h3>איך זה עובד</h3><ol>{"".join(f"<li>{E(x)}</li>" for x in s["steps"])}</ol>'
                  f'<p><b>משך:</b> {E(s["dur"])}</p><p><b>מה את לוקחת מזה:</b> {E(s["take"])}</p>')
day = ''.join(f'<tr><td>{s["time"]}</td><td><b>{E(s["title"])}</b><br>{E(s["text"])}</td></tr>' for s in W['schedule'])
page('work/', 'לעבוד איתי - נויה שנקר', 'ליווי אישי, סדנת יום בתל אביב והרצאה לארגונים.',
     head('לעבוד איתי', 'ליווי אישי, סדנת יום בתל אביב והרצאה לארגונים.')
     + body(f'{base(SV[0])}<h3>חמשת המפגשים</h3>{"".join(say(m["title"], m["text"]) for m in X["meetings"])}<h3>זה בשבילך אם</h3>{UL(X["fit"])}'
            f'<h3>זה לא בשבילך אם</h3>{UL(X["notfit"])}<h3>איך להתכונן</h3><p>{E(X["prep"])}</p>{CTA("לבדוק התאמה לליווי", 0)}', 'first', 'accompany')
     + body(f'{pic("noya-workshop.webp", "סדנת יום בתל אביב")}{base(SV[1])}<h3>סדר היום</h3><table class="tab">{day}</table><h3>המקום</h3><p>{E(W["place"])}</p>'
            f'<h3>מה כלול</h3>{UL(W["includes"])}{CTA("להתעניין בסדנה הקרובה", 1)}', 'blush', 'workshop')
     + body(f'{pic("noya-lecture.webp", "נויה שנקר בהרצאה")}{base(SV[2])}<h3>מבנה ההרצאה</h3>{"".join(say(m["title"], m["text"]) for m in Z["modules"])}'
            f'<h3>לאילו קהלים</h3>{UL(Z["audiences"])}<h3>מה נשאר אחריה</h3>{UL(Z["outcomes"])}<h3>דרישות טכניות</h3><p>{E(Z["tech"])}</p>{CTA("להזמין הרצאה", 2)}', '', 'lecture'))

# ---- journal, texts, guest, press
J = B['journal']
page('journal/', '״מרווח״ - יומן להתבוננות | נויה שנקר', 'יומן מודפס: 192 עמודים, כריכה קשה, שישה פרקים.',
     head('״מרווח״', 'יומן מודפס להתבוננות, מאת נויה שנקר.')
     + body(pic('journal.webp', 'היומן מרווח', 1100, 733) + P(J['story']) + '<h2>ששת הפרקים</h2>'
            + ''.join(f'<div class="card"><h3>{i + 1}. {E(c["title"])}</h3><p>{E(c["text"])}</p><p class="meta">{E(c["q"])}</p></div>' for i, c in enumerate(J['chapters']))
            + f'<h2>{E(J["sample"]["title"])}</h2><div class="card">{P(J["sample"]["lines"])}</div><h2>פרטים טכניים</h2><p>{E(J["print"])}</p>{CTA("להתעניין ביומן", 4)}'))
page('texts/', 'טקסטים - נויה שנקר', 'טקסטים של נויה שנקר על רגעים יומיומיים.', head('טקסטים', 'מה שלא נכנס לפרק, או נכנס ורצה עוד מקום.') + body(''.join(txcard(a) for a in B['articles'])))
for a in B['articles']:
    t = ''.join(f'<h2>{E(p[3:])}</h2>' if p.startswith('## ') else f'<p>{E(p)}</p>' for p in a['paras'])
    page(f'texts/{a["slug"]}/', f'{a["title"]} - נויה שנקר', a['lead'],
         head(a['title'], a['lead'], f'{a["date"]} · {a["read"]}') + body(f'{t}<blockquote>{E(a["closing"])}</blockquote>{CTA("לכתוב לי", 4)}'))
G = ''.join(f'<div class="card"><div class="meta">{a["date"]}</div><h3>{E(a["place"])}</h3><p><b>{E(a["title"])}</b></p><p>{E(a["text"])}</p><blockquote class="sm">״{E(a["quote"])}״</blockquote>'
            + ('<div class="row"><a class="btn" href="https://shlomiverse.com/v/zugiyut-1">לצפייה</a></div>' if i == 0 else '') + '</div>' for i, a in enumerate(B['appearances']))
page('guest/', 'התארחתי ב... - נויה שנקר', 'פודקאסטים, כנסים, פאנלים ועיתונות שבהם התארחתי.',
     head('התארחתי ב...', 'במות שבהן אני רק המתארחת.')
     + body(f'{G}<h2>כשאת מארחת אותי</h2><p>כמה דברים קטנים שעוזרים לי להגיע פנויה לשיחה:</p><ol>{"".join(f"<li>{E(r)}</li>" for r in B["rider"])}</ol>{CTA("להזמין אותי להתארח", 3)}'))
Q = B['press']
page('press/', 'לתקשורת - נויה שנקר', 'ביוגרפיה, נושאים לריאיון ונוסח ההצגה.',
     head('לתקשורת', 'ביוגרפיה, נושאים לריאיון ונוסח ההצגה.')
     + body(f'<h2>בקצרה</h2><p>{E(Q["short"])}</p><h2>באריכות</h2>{P(Q["long"])}<h2>נושאים לריאיון</h2>{UL(Q["topics"])}<h2>איך להציג אותי</h2>'
            f'<p class="small">המנחה מתבקשת להקריא את הטקסט כלשונו.</p><div class="say g">{E(Q["intro"])}</div><h2>תמונה</h2>{pic("cover.jpg", "נויה שנקר", 800, 800)}{CTA("לתאם ריאיון", 3)}'))
print('ok', sum(1 for _, _, f in os.walk(OUT) for x in f if x == 'index.html'), 'pages')
