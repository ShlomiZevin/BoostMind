# lays the launch video's layers into the studio project yaniv-agent-launch (ops through the studio, never the file)
# v2 (15 Dec, his notes): a strong "משחק חדש!" hook, a commercial voice-over (omer) over the title / game / end, "במימון מידרג" on the outro
import json, urllib.request
ID = 'yaniv-agent-launch'
API = f'http://localhost:4747/api/p/{ID}'
p = json.load(urllib.request.urlopen(API))
p = p.get('project', p)

HOOK, TITLE, GAME, BYE, END, OUTRO = 0, 66, 196, 466, 569, 674
DUR = OUTRO + 72
VO_TEMPO = 1.15
FULL = {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}
CAP = {'x': 40, 'y': 190, 'w': 1000}
POP = {'scale': [[0, 0.86], [0.25, 1]]}

def L(id, kind, name, items, props=None, **kw):
    return {'id': id, 'kind': kind, 'name': name, 'props': props or {}, 'items': items, **kw}

def vo(id, at, asset, secs):
    return {'id': id, 'from': at, 'dur': round(secs / VO_TEMPO * 30), 'asset': asset, 'in': 0}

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
        {'id': 'c1', 'from': GAME, 'dur': 96, 'asset': 'm.cap-1.png', 'box': CAP, 'anim': POP},
        {'id': 'c2', 'from': GAME + 96, 'dur': 111, 'asset': 'm.cap-2.png', 'box': CAP, 'anim': POP},
        {'id': 'c3', 'from': GAME + 207, 'dur': BYE - GAME - 207, 'asset': 'm.cap-3.png', 'box': CAP, 'anim': POP}]),
    L('title', 'image', 'כותרת', [
        {'id': 't0', 'from': TITLE, 'dur': GAME - TITLE, 'asset': 'm.title.png', 'box': {'x': 540, 'y': 780, 'w': 880, 'anchor': 'c'},
         'anim': {'scale': [[0, 0.86], [0.3, 1]]}},
        {'id': 't1', 'from': TITLE + 12, 'dur': GAME - TITLE - 12, 'asset': 'm.new.png', 'box': {'x': 40, 'y': 1030, 'w': 1000}, 'anim': POP},
        {'id': 't2', 'from': TITLE + 50, 'dur': GAME - TITLE - 50, 'asset': 'm.partner.png', 'box': {'x': 40, 'y': 1180, 'w': 1000}, 'anim': POP}]),
    L('end', 'image', 'כרטיס סיום', [{'id': 'e0', 'from': END, 'dur': OUTRO - END, 'asset': 'm.endcard.jpg', 'box': FULL}]),
    L('hook', 'image', 'הוק - משחק חדש', [{'id': 'h0', 'from': HOOK, 'dur': TITLE - HOOK, 'asset': 'm.hook.png',
                                          'box': {'x': 40, 'y': 230, 'w': 1000}, 'anim': {'scale': [[0, 1.35], [0.18, 0.95], [0.3, 1]]}}]),
    L('voice', 'audio', 'קול - יניב', [
        {'id': 'v0', 'from': HOOK, 'dur': TITLE - HOOK, 'asset': 'v.louder.mp4', 'in': 0},
        {'id': 'v1', 'from': BYE, 'dur': END - BYE, 'asset': 'v.bye-long.mp4', 'in': 0}], {'volume': 1}),
    L('vo', 'audio', 'קריין', [
        vo('n0', TITLE + 2, 's.vo-intro.wav', 4.719),
        vo('n1', GAME, 's.vo-g1.wav', 3.281),
        vo('n2', GAME + 132, 's.vo-g2.wav', 2.605),
        vo('n3', END + 2, 's.vo-end.wav', 3.520)], {'volume': 1, 'tempo': VO_TEMPO}),
    L('sfx', 'audio', 'סאונד המשחק', [{'id': 's0', 'from': GAME, 'dur': BYE - GAME, 'asset': 's.gameplay-sfx.wav', 'in': 0}], {'volume': 0.8}),
    L('music', 'audio', 'מוזיקה', [{'id': 'm0', 'from': 0, 'dur': DUR, 'asset': 's.music.mp3', 'in': 0}], {'volume': 0.22}),
]
keep = {'verse.picture', 'verse.sound'}
ops = [{'op': 'layer.remove', 'id': l['id']} for l in p['layers'] if l['id'] not in keep]
ops += [{'op': 'project', 'set': {'title': 'הסוכן מבין לבד - סרטון השקה', 'duration': DUR, 'characters': ['yaniv']}}]
ops += [{'op': 'layer.add', 'layer': l, 'index': i} for i, l in enumerate(layers)]
for lid in keep:
    ops.append({'op': 'item.update', 'layer': lid, 'id': 'outro', 'set': {'from': OUTRO}})
ops.append({'op': 'layer.add', 'layer': L('funded', 'image', 'במימון מידרג', [
    {'id': 'f0', 'from': OUTRO + 10, 'dur': 62, 'asset': 'm.funded.png', 'box': {'x': 40, 'y': 1330, 'w': 1000}, 'anim': POP}])})
req = urllib.request.Request(API + '/ops', data=json.dumps({'rev': p['rev'], 'ops': ops}).encode(), headers={'Content-Type': 'application/json'})
try:
    print(urllib.request.urlopen(req).read().decode()[:300])
except urllib.error.HTTPError as e:
    print(e.code, e.read().decode()[:800])
