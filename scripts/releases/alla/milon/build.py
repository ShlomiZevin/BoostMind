"""Alla's music dictionary in Shlomiverse Studio (project alla-milon) - Hani's dictionary method (a text-free page, a picture per
entry, every letter an editor text layer, a page turn between entries) in look C: a concert programme, burgundy velvet and gold.
The music = her minuet bed (s.alla-cartoon-minuet-long.wav, 112.25 BPM, 3/4); an entry = 2 bars; on some entries the music
does the term itself (accelerando speeds up, rubato stretches, a half tone drops, intonation goes sour, the metronome ticks...).
   python build.py          (the studio on :4747)"""
import os, sys, json, math, urllib.request
from urllib.parse import quote
from PIL import Image, ImageFont, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from words import W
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

# ---- the page (1080x1920) and the page that turns over it (1680 wide, shaded edges)
pg = Image.open(f'{PIC}/page.png').convert('RGB').resize((1080, 1920), Image.LANCZOS); pg.save(f'{GEN}/page.jpg', quality=92)
tn = pg.resize((1680, 1920), Image.LANCZOS).convert('RGBA'); sh = Image.new('L', (1680, 1920), 0); d = ImageDraw.Draw(sh)
for x in range(140): d.line([(x, 0), (x, 1920)], fill=int(150 * (1 - x / 140))); d.line([(1679 - x, 0), (1679 - x, 1920)], fill=int(150 * (1 - x / 140)))
tn = Image.alpha_composite(tn, Image.merge('RGBA', (Image.new('L', (1680, 1920), 0),) * 3 + (sh,))); tn.save(f'{GEN}/turn.png')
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
PHOTO = min(620, 1496 - PHOTO_Y); PX = (1080 - PHOTO) // 2
print('photo', PHOTO_Y, PHOTO, 'longest text ends', PHOTO_Y - 34)

# ---- timing: the minuet, 112.25 BPM, 3/4 - an entry = 2 bars
BEAT = 60 / 112.25 * 30            # frames
BAR = 3 * BEAT; ENTRY = 2 * BAR; COVER = 3 * BAR
IN0 = 0.046                         # the bed's first beat
TURN = 18
starts = [round(COVER + i * ENTRY) for i in range(len(W))]
END = round(COVER + len(W) * ENTRY); POSTER = round(3 * BAR); DUR = END + POSTER

A = {'page': up(f'{GEN}/page.jpg', 'milon-page.jpg'), 'turn': up(f'{GEN}/turn.png', 'milon-turn.png'),
     'frl': up(F + 'FrankRuhlLibre-Black.ttf', 'FrankRuhlLibre-Black.ttf'), 'a600': up(F + 'Assistant-600.ttf', 'Assistant-600.ttf'),
     'a700': up(F + 'Assistant-700.ttf', 'Assistant-700.ttf'), 'a800': up(F + 'Assistant-800.ttf', 'Assistant-800.ttf'),
     'flip': up(f'{HERE}/sfx/page-turn.wav', 'page-turn.wav'), 'tick': up(f'{HERE}/sfx/metronome6.wav', 'metronome6.wav'),
     'tap': up(f'{HERE}/sfx/taps6.wav', 'taps6.wav'), 'cover': up(f'{GEN}/cover.jpg', 'milon-cover.jpg'),
     'poster': up(os.path.join(HERE, '..', 'buildup', 'poster-A.jpg'), 'alla-concert-buildup-A.jpg'),
     'bed': up(os.path.join(EP, 'alla-brel', 'media', 'alla-cartoon-minuet-long.wav'), 'alla-cartoon-minuet-long.wav')}
pics = {k: up(f'{GEN}/{k}.jpg', f'milon-{k}.jpg') for k, *_ in W}

GOLD, LIGHT, IVORY, WINE = '#d9b45f', '#f3dca4', '#f6ead4', '#5b1222'
L = {n: [] for n in ('page', 'frame', 'pic', 'qbox', 't.label', 't.word', 't.sub', 't.expl', 't.qlabel', 't.quote', 'poster')}
L['page'].append({'id': 'pg', 'from': 0, 'dur': END, 'asset': A['page'], 'box': {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}})
L['t.label'].append({'id': 'lb', 'from': starts[0], 'dur': END - starts[0], 'text': 'המילון המוזיקלי של אלה', 'box': {'x': 540, 'y': LAB_Y, 'anchor': 'c', 'w': 900}})
# the cover
c0, c1 = 0, starts[0]
L['t.word'].append({'id': 'wc', 'from': c0, 'dur': c1, 'text': 'המילון המוזיקלי', 'size': title_size('המילון המוזיקלי', 940, 150), 'box': {'x': 540, 'y': 360, 'anchor': 'c', 'w': 1000}})
L['t.sub'].append({'id': 'sc1', 'from': c0, 'dur': c1, 'text': 'של אלה רומנובה קלימנקו', 'box': {'x': 540, 'y': 470, 'anchor': 't', 'w': 960}})
L['t.expl'].append({'id': 'sc2', 'from': c0, 'dur': c1, 'text': 'כל המושגים מהשיעורים, בעברית פשוטה', 'box': {'x': 540, 'y': 556, 'anchor': 't', 'w': 900}})
cy = 660; cs = 1496 - cy; cx = (1080 - cs) // 2
L['frame'].append({'id': 'fc', 'from': c0, 'dur': c1, 'box': {'x': cx - 10, 'y': cy - 10, 'w': cs + 20, 'h': cs + 20}})
L['pic'].append({'id': 'pc', 'from': c0, 'dur': c1, 'asset': A['cover'], 'box': {'x': cx, 'y': cy, 'w': cs, 'h': cs}})
for i, ((k, term, el, ql, qy, qh, demo), s) in enumerate(zip(plan, starts)):
    end = starts[i + 1] if i + 1 < len(starts) else END; d_ = end - s
    L['t.word'].append({'id': f'w{i}', 'from': s, 'dur': d_, 'text': term, 'size': title_size(term), 'box': {'x': 540, 'y': WORD_Y, 'anchor': 'c', 'w': 1000}})
    L['t.expl'].append({'id': f'e{i}', 'from': s, 'dur': d_, 'text': '\n'.join(el), 'box': {'x': 540, 'y': EX_Y, 'anchor': 't', 'w': 940}})
    L['qbox'].append({'id': f'q{i}', 'from': s, 'dur': d_, 'box': {'x': 110, 'y': qy, 'w': 860, 'h': qh}})
    L['t.qlabel'].append({'id': f'ql{i}', 'from': s, 'dur': d_, 'text': 'בשפה של אלה:', 'box': {'x': 940, 'y': qy + 18, 'anchor': 'tr', 'w': 800}})
    L['t.quote'].append({'id': f'qt{i}', 'from': s, 'dur': d_, 'text': '\n'.join(ql), 'box': {'x': 540, 'y': qy + 60, 'anchor': 't', 'w': 840}})
    L['frame'].append({'id': f'f{i}', 'from': s, 'dur': d_, 'box': {'x': PX - 10, 'y': PHOTO_Y - 10, 'w': PHOTO + 20, 'h': PHOTO + 20}})
    L['pic'].append({'id': f'p{i}', 'from': s, 'dur': d_, 'asset': pics[k], 'box': {'x': PX, 'y': PHOTO_Y, 'w': PHOTO, 'h': PHOTO}})
L['poster'].append({'id': 'po', 'from': END, 'dur': POSTER, 'asset': A['poster'], 'box': {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}})

# ---- the music: one clip per entry (her minuet, on its own clock), split where the term is demonstrated
bed, fx, n = [], [], 0
def clip(a, b, src, **k):
    global n; n += 1
    bed.append({'id': f'b{n}', 'from': a, 'dur': b - a, 'asset': A['bed'], 'in': round(src, 4), **k})
def rate_clips(a, rates, src):   # equal parts at these tape speeds, the pitch put back (fx.pitch) - only the pace moves
    cut = [a + round(j * ENTRY / len(rates)) for j in range(len(rates) + 1)]
    for r, x, y in zip(rates, cut, cut[1:]):
        clip(x, y, src, rate=r, fx={'pitch': round(-12 * math.log2(r), 2)}); src += (y - x) / 30 * r
c_ = 0
clip(0, starts[0], IN0)
for i, s in enumerate(starts):
    end = starts[i + 1] if i + 1 < len(starts) else END
    src = IN0 + s / 30; demo = plan[i][6]; half = s + round(BAR)
    if demo == 'accelerando': rate_clips(s, [0.8, 0.9, 1.0, 1.1, 1.2], src)
    elif demo == 'rubato': rate_clips(s, [0.8, 1.2], src)
    elif demo == 'halftone': clip(s, half, src); clip(half, end, src + (half - s) / 30, fx={'pitch': -1})
    elif demo == 'intonation': clip(s, half, src); clip(half, end, src + (half - s) / 30, fx={'pitch': 0.55})
    elif demo == 'dynamics': clip(s, half, src, gain=0.3); clip(half, end, src + (half - s) / 30, gain=1.7)
    elif demo == 'mezzoforte': clip(s, end, src, gain=0.55)
    elif demo == 'accent':
        b = s + round(BAR); b2 = s + round(BAR + BEAT)
        clip(s, b, src, gain=0.75); clip(b, b2, src + (b - s) / 30, gain=2.0); clip(b2, end, src + (b2 - s) / 30, gain=0.75)
    elif demo == 'dominant': clip(s, s + round(4.6 * BEAT), src)          # stops on the way - the ear waits for the page to turn
    else: clip(s, end, src)
    if demo in ('tempo', 'metronome'): fx.append({'id': f'm{i}', 'from': s, 'dur': end - s, 'asset': A['tick'], 'in': 0})
    if demo in ('beat', 'density'): fx.append({'id': f't{i}', 'from': s, 'dur': end - s, 'asset': A['tap'], 'in': 0, **({'rate': 2} if demo == 'density' else {})})
clip(END, DUR, IN0 + END / 30)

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
 {'id': 'poster', 'kind': 'image', 'name': 'קונצרט התלמידים 10.01.27', 'props': {}, 'items': L['poster']},
 {'id': 'turn', 'kind': 'image', 'name': 'דף מתהפך (מעבר)', 'props': {}, 'items': [
   {'id': f'tn{i}', 'from': s - TURN // 2, 'dur': TURN, 'asset': A['turn'], 'box': {'x': -1680, 'y': 0, 'w': 1680, 'h': 1920},
    'anim': {'x': [[0, 0], [(TURN - 1) / 30, 2760]]}} for i, s in enumerate(starts + [END])]},
 {'id': 'music', 'kind': 'audio', 'name': 'המינואט של אלה', 'props': {'volume': 0.8}, 'items': bed},
 {'id': 'ticks', 'kind': 'audio', 'name': 'מטרונום / פעמה', 'props': {'volume': 0.5}, 'items': fx},
 {'id': 'pageturn', 'kind': 'audio', 'name': 'דפדוף', 'props': {'volume': 0.3}, 'items': [
   {'id': f'x{i}', 'from': s - 14, 'dur': 24, 'asset': A['flip'], 'in': 0} for i, s in enumerate(starts + [END])]},
]
p = call(f'/api/p/{ID}')['project']
ops = [{'op': 'layer.remove', 'id': l['id']} for l in p['layers']] + [{'op': 'layer.add', 'layer': l} for l in layers]
ops.append({'op': 'project', 'set': {'duration': DUR, 'speed': 1, 'title': 'המילון המוזיקלי של אלה'}})
print('rev', call(f'/api/p/{ID}/ops', {'rev': p['rev'], 'ops': ops}).get('rev'), 'dur', DUR, '=', round(DUR / 30, 1), 's', len(W), 'entries')
