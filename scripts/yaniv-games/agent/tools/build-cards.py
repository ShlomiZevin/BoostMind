# builds public/yaniv-games/agent/cards.js from copy/cards.json (Terra's draft, curated) + the trades' names and order
#   python scripts/yaniv-games/agent/tools/build-cards.py
import json, re
NAMES = {  # every one is a real Midrag field (midrag.co.il/Search/InSector, 15 Dec 2026) or named in Midrag's brief. NO plumbers / sewage.
 'physio':'פיזיותרפיסט','network':'טכנאי רשתות','battery':'החלפת מצבר','transport':'הסעות','dentist':'רופא שיניים','kitchens':'חידוש מטבחים',
 'glazier':'זגג','alarm':'אזעקות ומצלמות','inspector':'בדק בית','catering':'קייטרינג','optometrist':'אופטומטריסט','smarthome':'בית חכם',
 'party':'הפעלות ליום הולדת','appraiser':'שמאי מקרקעין','massage':'מעסה','groomer':'ספר כלבים','renovation':'שיפוצים','locksmith':'מנעולן',
 'electrician':'חשמלאי','ac':'טכנאי מזגנים','computers':'טכנאי מחשבים','reflexology':'רפלקסולוג','movers':'הובלות','acupuncture':'דיקור סיני',
 'chef':'שף פרטי','dj':'תקליטן','photographer':'צלם','cellphone':'מעבדת סלולר','pigeons':'הרחקת יונים','painter':'צבע וטיח','pest':'מדביר',
 'carpenter':'נגר','upholstery':'רפד','vet':'וטרינר','dogtrainer':'מאלף כלבים','driving':'מורה לנהיגה','carglass':'זגג רכב','intercom':'אינטרקום',
 'shutters':'טכנאי תריסים','cleaning':'ניקיון','gardener':'גנן','mamad':'קבלן ממ״דים','interior':'מעצבת פנים','handyman':'הנדימן',
 'fitness':'מאמן כושר','dietitian':'דיאטנית','trees':'גיזום עצים','tamir':'לא רלוונטי'}
ORDER = list(NAMES)[:-1]   # the order trades join the game (one more each message)
PROMO = ['transport','kitchens','network','inspector','appraiser','battery','glazier','catering','party','smarthome','groomer','renovation']
BAN = re.compile('אינסטל|ביוב|צנרת|נזיל|סתימ|ניאגר|אסלה|כיור|ברז|קבל(ה|ות)|חשבונית|מזומן|מס |עמלה|מאחר|רימה|עקץ')
data = json.load(open('scripts/yaniv-games/agent/copy/cards.json', encoding='utf-8'))
cards, bad = {}, []
for k in list(NAMES):
    lines = []
    for s in data.get(k, []):
        s = s.strip().rstrip('.').strip()
        if BAN.search(s) or len(s) > 95: bad.append((k, s)); continue
        if s not in lines: lines.append(s)
    cards[k] = lines
missing = [k for k in NAMES if len(cards[k]) < 4]
out = '// הסוכן מבין לבד - the cards (built by scripts/yaniv-games/agent/tools/build-cards.py - edit copy/cards.json, not this)\n'
out += 'window.FIELDS = ' + json.dumps({k: {'name': v, 'pic': k} for k, v in NAMES.items()}, ensure_ascii=False) + ';\n'
out += 'window.CARDS = ' + json.dumps(cards, ensure_ascii=False, indent=0) + ';\n'
out += 'window.ORDER = ' + json.dumps(ORDER) + ';\nwindow.PROMO = ' + json.dumps(PROMO) + ';\n'
open('public/yaniv-games/agent/cards.js', 'w', encoding='utf-8').write(out)
print('cards', sum(len(v) for v in cards.values()), '| fields', len(cards), '| too few:', missing)
for k, s in bad: print('DROPPED', k, s)
