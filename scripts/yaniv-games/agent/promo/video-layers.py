# lays the launch video's layers into the studio project yaniv-agent-launch (ops through the studio, never the file)
import json, urllib.request
ID = 'yaniv-agent-launch'
API = f'http://localhost:4747/api/p/{ID}'
p = json.load(urllib.request.urlopen(API))
p = p.get('project', p)

HOOK, TITLE, GAME, BYE, END = 0, 66, 111, 381, 484
DUR = 589
FULL = {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}
CAP = {'x': 40, 'y': 190, 'w': 1000}

def L(id, kind, name, items, props=None, **kw):
    return {'id': id, 'kind': kind, 'name': name, 'props': props or {}, 'items': items, **kw}

layers = [
    L('bg', 'image', 'רקע', [{'id': 'b0', 'from': TITLE, 'dur': BYE - TITLE, 'asset': 'm.bg.jpg', 'box': FULL}]),
    L('yaniv', 'video', 'יניב', [
        {'id': 'y0', 'from': HOOK, 'dur': TITLE - HOOK, 'asset': 'v.louder.mp4', 'in': 0, 'box': FULL},
        {'id': 'y1', 'from': BYE, 'dur': END - BYE, 'asset': 'v.bye-long.mp4', 'in': 0, 'box': FULL}],
      {'fit': 'cover'}, muted=True),
    L('game', 'video', 'המשחק', [{'id': 'g0', 'from': GAME, 'dur': BYE - GAME, 'asset': 'v.gameplay.mp4', 'in': 0,
                                  'box': {'x': 280, 'y': 400, 'w': 520, 'h': 1126}}], {'fit': 'cover', 'radius': 44}, muted=True),
    L('phone', 'image', 'טלפון', [{'id': 'ph0', 'from': GAME, 'dur': BYE - GAME, 'asset': 'm.phone.png', 'box': FULL}]),
    L('caps', 'image', 'כיתובים', [
        {'id': 'c1', 'from': GAME, 'dur': 96, 'asset': 'm.cap-1.png', 'box': CAP, 'anim': {'scale': [[0, 0.86], [0.25, 1]]}},
        {'id': 'c2', 'from': GAME + 96, 'dur': 111, 'asset': 'm.cap-2.png', 'box': CAP, 'anim': {'scale': [[0, 0.86], [0.25, 1]]}},
        {'id': 'c3', 'from': GAME + 207, 'dur': BYE - GAME - 207, 'asset': 'm.cap-3.png', 'box': CAP, 'anim': {'scale': [[0, 0.86], [0.25, 1]]}}]),
    L('title', 'image', 'כותרת', [
        {'id': 't0', 'from': TITLE, 'dur': GAME - TITLE, 'asset': 'm.title.png', 'box': {'x': 540, 'y': 780, 'w': 880, 'anchor': 'c'},
         'anim': {'scale': [[0, 0.86], [0.3, 1]]}},
        {'id': 't1', 'from': TITLE, 'dur': GAME - TITLE, 'asset': 'm.new.png', 'box': {'x': 40, 'y': 1030, 'w': 1000}},
        {'id': 't2', 'from': TITLE, 'dur': GAME - TITLE, 'asset': 'm.partner.png', 'box': {'x': 40, 'y': 1180, 'w': 1000}}]),
    L('end', 'image', 'כרטיס סיום', [{'id': 'e0', 'from': END, 'dur': DUR - END, 'asset': 'm.endcard.jpg', 'box': FULL}]),
    L('hook', 'text', 'הוק', [{'id': 'h0', 'from': HOOK, 'dur': TITLE - HOOK, 'text': 'פוב: יניב שלח לך הודעה קולית',
                              'box': {'x': 540, 'y': 300, 'w': 960, 'anchor': 't'}}],
      {'style': 'pov', 'theme': 'dark', 'size': 60}),
    L('voice', 'audio', 'קול - יניב', [
        {'id': 'v0', 'from': HOOK, 'dur': TITLE - HOOK, 'asset': 'v.louder.mp4', 'in': 0},
        {'id': 'v1', 'from': BYE, 'dur': END - BYE, 'asset': 'v.bye-long.mp4', 'in': 0}], {'volume': 1}),
    L('sfx', 'audio', 'סאונד המשחק', [{'id': 's0', 'from': GAME, 'dur': BYE - GAME, 'asset': 's.gameplay-sfx.wav', 'in': 0}], {'volume': 1}),
    L('music', 'audio', 'מוזיקה', [{'id': 'm0', 'from': 0, 'dur': DUR, 'asset': 's.music.mp3', 'in': 0}], {'volume': 0.28}),
]
ops = [{'op': 'project', 'set': {'title': 'הסוכן מבין לבד - סרטון השקה', 'duration': DUR, 'characters': ['yaniv']}}]
ops += [{'op': 'layer.add', 'layer': l, 'index': i} for i, l in enumerate(layers)]
req = urllib.request.Request(API + '/ops', data=json.dumps({'rev': p['rev'], 'ops': ops}).encode(), headers={'Content-Type': 'application/json'})
try:
    print(urllib.request.urlopen(req).read().decode()[:300])
except urllib.error.HTTPError as e:
    print(e.code, e.read().decode()[:800])
