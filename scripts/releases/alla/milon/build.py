"""Alla's music dictionary in Shlomiverse Studio (project alla-milon) - Hani's dictionary method (a text-free page, a picture per
entry, every letter an editor text layer) in look C: a concert programme, burgundy velvet and gold; theatre curtains close and open between entries.
The music = her minuet bed, whole and never changed (his note 2026-12-15); an entry = 4 bars; demos are ADDED on top
(demos.py: piano in E on the minuet's beat, the minuet quieter under it; a metronome / foot taps) - never pace / pitch / stops.
   python build.py          (the studio on :4747)"""
import os, sys, json, math, urllib.request
from urllib.parse import quote
from PIL import Image, ImageFont, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from words import W, LESSON4, NIKUD
W = [w for w in W if w[0] not in LESSON4]
# 2:30 (his ask 2026-12-15): 21 entries - these wait for a second volume
LATER = {'frasa', 'tempo', 'tzfifut', 'tzlilei_maavar', 'major_rel', 'interpretatsia', 'melisma', 'teiva'}
W = [w for w in W if w[0] not in LATER]
W = sorted(W, key=lambda w: w[1].replace("'", '').replace('׳', ''))   # א-ת, like a real dictionary
API = 'http://127.0.0.1:4747'; ID = 'alla-milon'
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
EP = os.path.join(ROOT, 'zoomcut', 'episodes'); PIC = os.path.join(HERE, 'pic'); F = os.path.join(HERE, 'fonts') + '/'
GEN = os.path.join(HERE, 'gen'); os.makedirs(GEN, exist_ok=True)
def call(path, body=None, raw=None, ctype='application/json'):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    r = urllib.request.Request(API + path, data=data, method='POST' if data is not None else 'GET', headers={'content-type': ctype})
    return json.load(urllib.request.urlopen(r))
def up(f, name): return call(f'/api/p/{ID}/assets?name={quote(name)}', raw=open(f, 'rb').read(), ctype='application/octet-stream')['id']
if not os.path.exists(f'{EP}/{ID}/project.json'): print(call('/api/new', {'name': ID, 'template': 'solo', 'folder': PIC}))

# ---- the page (1080x1920)
pg = Image.open(f'{PIC}/page.png').convert('RGB').resize((1080, 1920), Image.LANCZOS); pg.save(f'{GEN}/page.jpg', quality=92)
for k in ['cover'] + [w[0] for w in W]:
    Image.open(f'{PIC}/{k}.png').convert('RGB').save(f'{GEN}/{k}.jpg', quality=90)

# ---- measuring (PIL widths = the browser's within a few %)
def balanced(text, font, width):   # as few lines as fit, evened out - no lone word on a line
    cap = width * 0.97; n = 1
    while True:
        for cw in range(200, int(cap) + 1, 10):
            L_, cur = [], ''
            for w in text.split(' '):
                t = (cur + ' ' + w).strip()
                if font.getlength(t) <= cw or not cur: cur = t
                else: L_.append(cur); cur = w
            L_.append(cur)
            if len(L_) <= n and all(font.getlength(x) <= cap for x in L_): return L_
        n += 1
def title_size(text, width=900, top=136):
    s = top
    while s > 60 and ImageFont.truetype(F + 'FrankRuhlLibre-Black.ttf', s).getlength(text) > width: s -= 4
    return s
EX, QT = ImageFont.truetype(F + 'Assistant-600.ttf', 50), ImageFont.truetype(F + 'Assistant-700.ttf', 46)
EXL, QTL = 62, 58   # line heights (1.25)

# ---- the layout: everything inside y 250-1500 (the poster safe band); the photo at one place for every entry
LAB_Y, WORD_Y, EX_Y = 300, 400, 478
plan = []
for k, term, e, q, scene, demo in W:
    el = balanced(e, EX, 900); ql = balanced(f'"{q}"', QT, 820)
    qy = EX_Y + len(el) * EXL + 26; qh = 20 + 40 + len(ql) * QTL + 22
    plan.append((k, term, el, ql, qy, qh, demo))
PHOTO_Y = max(qy + qh for *_, qy, qh, _d in plan) + 34
BOTTOM = 1320                       # under the photo: the lessons line (inside the safe band)
PHOTO = min(620, BOTTOM - PHOTO_Y); PX = (1080 - PHOTO) // 2
print('photo', PHOTO_Y, PHOTO, 'longest text ends', PHOTO_Y - 34)

# ---- timing: the minuet, 111.97 BPM (measured over the whole file), 3/4, in E major - an entry = 4 bars (6.4 s: time to read,
# his note 2026-12-15). The minuet plays whole, at its own pace, never changed (his note): it runs to bar 89, then again from bar 57
# (bars 57-88 are its last 32-bar section - the chords follow on).
BEAT = 60 / 111.97 * 30            # frames
BAR = 3 * BEAT; ENTRY = 4 * BAR; COVER = 2 * BAR   # the cover: short (his note - no long wait on it)
IN0 = 0.011                         # the minuet's first beat (s)
starts = [round(COVER + i * ENTRY) for i in range(len(W))]
END = round(COVER + len(W) * ENTRY); POSTER = round(4 * BAR); DUR = END + POSTER
CLOSE, HOLD, OPEN = 10, 4, 13      # the curtains: frames closing, closed, opening (the page changes while they are closed)
A = {'page': up(f'{GEN}/page.jpg', 'milon-page.jpg'),
     'frl': up(F + 'FrankRuhlLibre-Black.ttf', 'FrankRuhlLibre-Black.ttf'), 'a600': up(F + 'Assistant-600.ttf', 'Assistant-600.ttf'),
     'a700': up(F + 'Assistant-700.ttf', 'Assistant-700.ttf'), 'a800': up(F + 'Assistant-800.ttf', 'Assistant-800.ttf'),
     'swish': up(f'{HERE}/sfx/used/curtain-00.mp3', 'curtain-4.mp3'), 'open': up(f'{HERE}/sfx/used/curtain-00.mp3', 'curtain-open.mp3'),
     'applause': up(f'{HERE}/sfx/used/theater-01.mp3', 'applause.mp3'),
     'tick': up(f'{HERE}/sfx/metronome12.wav', 'metronome12.wav'), 'tap': up(f'{HERE}/sfx/taps12.wav', 'taps12.wav'),
     'cL': up(f'{GEN}/curtain-L.jpg', 'curtain-L.jpg'), 'cR': up(f'{GEN}/curtain-R.jpg', 'curtain-R.jpg'), 'div': up(f'{GEN}/divider.png', 'divider.png'), 'cover': up(f'{GEN}/cover.jpg', 'milon-cover.jpg'),
     'poster': up(os.path.join(HERE, '..', 'buildup', 'poster-C.jpg'), 'alla-concert-buildup-C.jpg'),
     'bed': up(os.path.join(EP, 'alla-brel', 'media', 'alla-cartoon-minuet-long.wav'), 'alla-cartoon-minuet-long.wav')}
pics = {k: up(f'{GEN}/{k}.jpg', f'milon-{k}.jpg') for k, *_ in W}
DEMO = os.path.join(HERE, 'sfx', 'demo')
demos = {k: up(f'{DEMO}/{k}.wav', f'demo-{k}.wav') for k, *_ in W if os.path.exists(f'{DEMO}/{k}.wav')}

GOLD, LIGHT, IVORY, WINE = '#d9b45f', '#f3dca4', '#f6ead4', '#5b1222'
L = {n: [] for n in ('page', 'frame', 'pic', 'qbox', 't.label', 't.word', 't.sub', 't.expl', 't.qlabel', 't.quote', 'poster')}
L['page'].append({'id': 'pg', 'from': 0, 'dur': END, 'asset': A['page'], 'box': {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}})
L['t.label'].append({'id': 'lb', 'from': starts[0], 'dur': END - starts[0], 'text': 'המילון המוזיקלי של אלה', 'box': {'x': 540, 'y': LAB_Y, 'anchor': 'c', 'w': 900}})
# the cover
c0, c1 = 0, starts[0]
L['t.word'].append({'id': 'wc', 'from': c0, 'dur': c1, 'text': 'הַמִּלּוֹן הַמּוּזִיקָלִי', 'size': title_size('הַמִּלּוֹן הַמּוּזִיקָלִי', 940, 150), 'box': {'x': 540, 'y': 360, 'anchor': 'c', 'w': 1000}})
L['t.sub'].append({'id': 'sc1', 'from': c0, 'dur': c1, 'text': 'של אלה רומנובה קלימנקו', 'box': {'x': 540, 'y': 470, 'anchor': 't', 'w': 960}})
L['t.expl'].append({'id': 'sc2', 'from': c0, 'dur': c1, 'text': 'כל המושגים מהשיעורים, בעברית פשוטה', 'box': {'x': 540, 'y': 556, 'anchor': 't', 'w': 900}})
cy = 660; cs = BOTTOM - cy; cx = (1080 - cs) // 2
L['frame'].append({'id': 'fc', 'from': c0, 'dur': c1, 'box': {'x': cx - 10, 'y': cy - 10, 'w': cs + 20, 'h': cs + 20}})
L['pic'].append({'id': 'pc', 'from': c0, 'dur': c1, 'asset': A['cover'], 'box': {'x': cx, 'y': cy, 'w': cs, 'h': cs}})
for i, ((k, term, el, ql, qy, qh, demo), s) in enumerate(zip(plan, starts)):
    end = starts[i + 1] if i + 1 < len(starts) else END; d_ = end - s
    L['t.word'].append({'id': f'w{i}', 'from': s, 'dur': d_, 'text': NIKUD.get(k, term), 'size': title_size(NIKUD.get(k, term)), 'box': {'x': 540, 'y': WORD_Y, 'anchor': 'c', 'w': 1000}})
    L['t.expl'].append({'id': f'e{i}', 'from': s, 'dur': d_, 'text': '\n'.join(el), 'box': {'x': 540, 'y': EX_Y, 'anchor': 't', 'w': 940}})
    L['qbox'].append({'id': f'q{i}', 'from': s, 'dur': d_, 'box': {'x': 110, 'y': qy, 'w': 860, 'h': qh}})
    L['t.qlabel'].append({'id': f'ql{i}', 'from': s, 'dur': d_, 'text': 'בשפה של אלה:', 'box': {'x': 940, 'y': qy + 18, 'anchor': 'tr', 'w': 800}})
    L['t.quote'].append({'id': f'qt{i}', 'from': s, 'dur': d_, 'text': '\n'.join(ql), 'box': {'x': 540, 'y': qy + 60, 'anchor': 't', 'w': 840}})
    L['frame'].append({'id': f'f{i}', 'from': s, 'dur': d_, 'box': {'x': PX - 10, 'y': PHOTO_Y - 10, 'w': PHOTO + 20, 'h': PHOTO + 20}})
    L['pic'].append({'id': f'p{i}', 'from': s, 'dur': d_, 'asset': pics[k], 'box': {'x': PX, 'y': PHOTO_Y, 'w': PHOTO, 'h': PHOTO}})
L['poster'].append({'id': 'po', 'from': END, 'dur': POSTER, 'asset': A['poster'], 'box': {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}})

# the curtain sound = his pick (4) of 6 samples, 2026-12-15: one sound per curtain move
# ---- the music: her minuet whole, at its own pace (one clip per stretch); a demo = piano on top, the minuet quieter under it
LOOP_A, LOOP_B = IN0 + 171 * BEAT / 30, IN0 + 267 * BEAT / 30      # bars 57..89 (s in the source)
bed, add, n = [], [], 0
def src_at(f):                      # timeline frame -> second of the minuet
    t = IN0 + f / 30
    return t if t < LOOP_B else LOOP_A + (t - LOOP_B) % (LOOP_B - LOOP_A)
cuts = {0, DUR}
dips = []
for i, s in enumerate(starts):
    k = plan[i][0]
    if k in demos:
        beats = {'akord': 12, 'harmonia': 12, 'kadentsa': 12, 'salsul': 6}.get(k, 9); a = s + (0 if beats == 12 else round(3 * BEAT))
        z = min(a + round(beats * BEAT), DUR)
        add.append({'id': f'd{i}', 'from': a, 'dur': round((beats + 1.6) * BEAT), 'asset': demos[k], 'in': 0})
        dips.append((a, z, 0.45 if k in ('dinamika', 'accent', 'tzfifut') else 0.3))
    if k in ('tempo', 'metronom', 'teiva'): add.append({'id': f'm{i}', 'from': s, 'dur': starts[i + 1] - s if i + 1 < len(starts) else END - s, 'asset': A['tick'], 'in': 0, 'gain': 0.7})
    if k == 'paama': add.append({'id': f't{i}', 'from': s, 'dur': starts[i + 1] - s, 'asset': A['tap'], 'in': 0})
for a, z, g in dips: cuts |= {a, z}
loop_at = round((LOOP_B - IN0) * 30)
while loop_at < DUR: cuts.add(loop_at); loop_at += round((LOOP_B - LOOP_A) * 30)
cuts = sorted(c for c in cuts if 0 <= c <= DUR)
for a, z in zip(cuts, cuts[1:]):
    g = next((g for x, y, g in dips if x <= a < y), None); n += 1
    bed.append({'id': f'b{n}', 'from': a, 'dur': z - a, 'asset': A['bed'], 'in': round(src_at(a), 4), **({'gain': g} if g else {})})

CL, CR, SW = [], [], []
def curtain(i, at, how):            # how: 'both' (close, change, open) | 'open' (the start) | 'close' (the end)
    sec = lambda f: round(f / 30, 3)
    if how == 'open':  kl, kr, a, d = [[0, 0], [sec(HOLD + 6), 0], [sec(HOLD + 6 + OPEN), -600]], [[0, 480], [sec(HOLD + 6), 480], [sec(HOLD + 6 + OPEN), 1080]], 0, HOLD + 6 + OPEN
    elif how == 'close': kl, kr, a, d = [[0, -600], [sec(CLOSE), 0]], [[0, 1080], [sec(CLOSE), 480]], at - CLOSE, CLOSE + 1
    else:
        kl = [[0, -600], [sec(CLOSE), 0], [sec(CLOSE + HOLD), 0], [sec(CLOSE + HOLD + OPEN), -600]]
        kr = [[0, 1080], [sec(CLOSE), 480], [sec(CLOSE + HOLD), 480], [sec(CLOSE + HOLD + OPEN), 1080]]
        a, d = at - CLOSE - HOLD // 2, CLOSE + HOLD + OPEN
    CL.append({'id': f'cl{i}', 'from': a, 'dur': d, 'asset': A['cL'], 'box': {'x': 0, 'y': 0, 'w': 600, 'h': 1920}, 'anim': {'x': kl}})
    CR.append({'id': f'cr{i}', 'from': a, 'dur': d, 'asset': A['cR'], 'box': {'x': 0, 'y': 0, 'w': 600, 'h': 1920}, 'anim': {'x': kr}})
    if how != 'open': SW.append({'id': f'sw{i}', 'from': max(0, a - 2), 'dur': 30, 'asset': A['swish'], 'in': 0})
    if how == 'open': SW.append({'id': f'so{i}', 'from': a + (CLOSE + HOLD if how == 'both' else HOLD + 4), 'dur': 30, 'asset': A['open'], 'in': 0, 'gain': 0.8})
# no curtain on the cover: the video opens straight on it - the hook (his note 2026-12-15)
for i, s in enumerate(starts + [END]): curtain(i, s, 'both')
# all along the video (his ask 2026-12-15): a heading, and under it the link - easy to read, its own look (an ivory ticket)
CTA_HEAD, CTA_URL = 'לקביעת שיעורים עם אלה', 'shlomiverse.com/alla'
CTA_W = int(ImageFont.truetype(F + 'Assistant-800.ttf', 48).getlength(CTA_URL)) + 90
CTH = [{'id': 'ctah', 'from': 0, 'dur': END, 'text': CTA_HEAD, 'box': {'x': 540, 'y': 1388, 'anchor': 'c', 'w': 1000}}]
CTA = [{'id': 'ctab', 'from': 0, 'dur': END, 'box': {'x': 540 - CTA_W // 2, 'y': 1416, 'w': CTA_W, 'h': 74}}]
CTT = [{'id': 'ctat', 'from': 0, 'dur': END, 'text': CTA_URL, 'box': {'x': 540, 'y': 1453, 'anchor': 'c', 'w': 1000}}]
DIV = {'id': 'div', 'from': 0, 'dur': END, 'asset': A['div'], 'box': {'x': 270, 'y': 1560, 'w': 540, 'h': 162}}
font = lambda f, size, color, weight, **k: {'style': 'plain', 'font': A[f], 'size': size, 'color': color, 'weight': weight, 'dir': 'rtl', 'align': 'center', **k}
layers = [
 {'id': 'page', 'kind': 'image', 'name': 'דף התוכנייה', 'props': {}, 'items': L['page']},
 {'id': 'frame', 'kind': 'shape', 'name': 'מסגרת זהב', 'props': {'fill': '#c9a04a', 'stroke': '#f0d590', 'width': 3, 'radius': 6}, 'items': L['frame']},
 {'id': 'pic', 'kind': 'image', 'name': 'אלה', 'props': {}, 'items': L['pic']},
 {'id': 'qbox', 'kind': 'shape', 'name': 'כרטיס הציטוט', 'props': {'fill': '#f8efdc', 'stroke': '#c9a04a', 'width': 3, 'radius': 14}, 'items': L['qbox']},
 {'id': 't.label', 'kind': 'text', 'name': 'כותרת', 'props': font('a800', 38, GOLD, 800), 'items': L['t.label']},
 {'id': 't.word', 'kind': 'text', 'name': 'המושג', 'props': font('frl', 136, LIGHT, 900), 'items': L['t.word']},
 {'id': 't.sub', 'kind': 'text', 'name': 'שם', 'props': font('a800', 60, IVORY, 800), 'items': L['t.sub']},
 {'id': 't.expl', 'kind': 'text', 'name': 'הסבר', 'props': font('a600', 50, IVORY, 600, lineHeight=1.25), 'items': L['t.expl']},
 {'id': 't.qlabel', 'kind': 'text', 'name': 'בשפה של אלה', 'props': {**font('a800', 34, '#a8823c', 800), 'align': 'right'}, 'items': L['t.qlabel']},
 {'id': 't.quote', 'kind': 'text', 'name': 'ציטוט', 'props': font('a700', 46, WINE, 700, lineHeight=1.25), 'items': L['t.quote']},
 {'id': 'cta.head', 'kind': 'text', 'name': 'לקביעת שיעורים – כותרת', 'props': font('frl', 42, LIGHT, 900), 'items': CTH},
 {'id': 'cta.box', 'kind': 'shape', 'name': 'הלינק – כרטיס', 'props': {'fill': '#fbf4e4', 'stroke': '#c9a04a', 'width': 4, 'radius': 37}, 'items': CTA},
 {'id': 'cta.text', 'kind': 'text', 'name': 'הלינק', 'props': {**font('a800', 48, WINE, 800), 'dir': 'ltr'}, 'items': CTT},
 {'id': 'divider', 'kind': 'image', 'name': 'קישוט זהב', 'props': {}, 'items': [DIV]},
 {'id': 'poster', 'kind': 'image', 'name': 'קונצרט התלמידים 10.01.27', 'props': {}, 'items': L['poster']},
 {'id': 'curtain.L', 'kind': 'image', 'name': 'וילון שמאל', 'props': {}, 'items': CL},
 {'id': 'curtain.R', 'kind': 'image', 'name': 'וילון ימין', 'props': {}, 'items': CR},
 {'id': 'music', 'kind': 'audio', 'name': 'המינואט של אלה', 'props': {'volume': 0.8}, 'items': bed},
 {'id': 'demo', 'kind': 'audio', 'name': 'אלה מדגימה בפסנתר', 'props': {'volume': 0.75}, 'items': [x for x in add if x['id'][0] == 'd']},
 {'id': 'ticks', 'kind': 'audio', 'name': 'מטרונום / פעמה', 'props': {'volume': 0.45}, 'items': [x for x in add if x['id'][0] != 'd']},
 {'id': 'swish', 'kind': 'audio', 'name': 'וילון', 'props': {'volume': 0.35}, 'items': SW},
 {'id': 'applause', 'kind': 'audio', 'name': 'מחיאות כפיים', 'props': {'volume': 0.3}, 'items': [{'id': 'ap', 'from': END - 6, 'dur': 180, 'asset': A['applause'], 'in': 0}]},
]
p = call(f'/api/p/{ID}')['project']
ops = [{'op': 'layer.remove', 'id': l['id']} for l in p['layers']] + [{'op': 'layer.add', 'layer': l} for l in layers]
ops.append({'op': 'project', 'set': {'duration': DUR, 'speed': 1, 'title': 'המילון המוזיקלי של אלה'}})
print('rev', call(f'/api/p/{ID}/ops', {'rev': p['rev'], 'ops': ops}).get('rev'), 'dur', DUR, '=', round(DUR / 30, 1), 's', len(W), 'entries')
