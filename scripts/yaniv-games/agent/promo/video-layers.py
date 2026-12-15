# lays the launch video's layers into the studio project yaniv-agent-launch (ops through the studio, never the file)
# v4 (15 Dec): the hook stops on 'לשיחה?', the real teaser music
# v3 (15 Dec, his notes: "not even a draft - raise the marketing level"): the real hook "למה העליתם אותי לשיחה?", the
# Shlomiverse trailer music (take-A5, 161.5 bpm) with every cut on its beat, whoosh + hit on "משחק חדש!", the commercial
# voice-over (omer), gameplay in 3 beat shots with Yaniv's laugh line heard, the CTA on the music's final hit, then his
# punchline alone in the silence, then רק בשלומיוורס + במימון מידרג
import json, urllib.request
ID = 'yaniv-agent-launch'
API = f'http://localhost:4747/api/p/{ID}'
p = json.load(urllib.request.urlopen(API))
p = p.get('project', p)

FPS = 30
MUSIC_IN = 2.034                   # v4: THE Shlomiverse teaser music (verse-3d-teaser, his pick 'A'); its hit (20.04 s) lands on the CTA's end
BEAT = 0.3831
PH = (0.120 - MUSIC_IN) % BEAT
def beat(k): return PH + k * BEAT
def F(s): return round(s * FPS)

T_TITLE = beat(3)                  # 1.55 - the hook ends, "משחק חדש!" slams
T_NAME = beat(5)                   # the title art slams
T_GAME = beat(15)                  # 6.01
SHOTS = [(0.0, 9), (4.28, 7), (6.95, 7)]   # (game second, beats)
T_CTA = beat(15 + sum(b for _, b in SHOTS))
T_BYE = beat(47)                   # 17.9 - the music's last hit
BYE_LEN = 3.428
T_OUT = T_BYE + BYE_LEN
VO_TEMPO = 1.15
FULL = {'x': 0, 'y': 0, 'w': 1080, 'h': 1920}
CAP = {'x': 40, 'y': 190, 'w': 1000}
POP = {'scale': [[0, 0.86], [0.25, 1]]}
SLAM = {'scale': [[0, 1.8], [0.12, 0.94], [0.22, 1]]}

def L(id, kind, name, items, props=None, **kw):
    return {'id': id, 'kind': kind, 'name': name, 'props': props or {}, 'items': items, **kw}
def span(a, b): return {'from': F(a), 'dur': F(b) - F(a)}
def vo(id, at, asset, secs): return {'id': id, 'from': F(at), 'dur': round(secs / VO_TEMPO * FPS), 'asset': asset, 'in': 0}

shots, sfx, caps, t = [], [], [], T_GAME
for i, (g, n) in enumerate(SHOTS):
    e = beat(15 + sum(b for _, b in SHOTS[:i + 1]))
    shots.append({'id': f'g{i}', **span(t, e), 'asset': 'v.gameplay.mp4', 'in': g, 'box': {'x': 280, 'y': 400, 'w': 520, 'h': 1126}})
    sfx.append({'id': f's{i}', **span(t, min(e, t + (3.2 if i == 0 else 9))), 'asset': 's.gameplay-sfx.wav', 'in': g})
    caps.append({'id': f'c{i}', **span(t, e), 'asset': f'm.cap-{i + 1}.png', 'box': CAP, 'anim': POP})
    if i == 2: t_laugh = t + (7.11 - g)
    t = e

layers = [
    L('bg', 'image', 'רקע', [{'id': 'b0', **span(T_TITLE, T_CTA), 'asset': 'm.bg.jpg', 'box': FULL}]),
    L('end', 'image', 'כרטיס סיום', [
        {'id': 'e0', **span(T_CTA, T_BYE), 'asset': 'm.endcard.jpg', 'box': FULL, 'anim': {'scale': [[0, 1.06], [0.3, 1]]}},
        {'id': 'e1', **span(T_BYE, T_OUT), 'asset': 'm.endcard.jpg', 'box': FULL, 'brightness': 0.32}]),
    L('yaniv', 'video', 'יניב', [
        {'id': 'y0', **span(0, T_TITLE), 'asset': 'v.why-call-b.mp4', 'in': 0, 'box': FULL},
        {'id': 'y1', **span(T_BYE, T_OUT), 'asset': 'v.bye-long.mp4', 'in': 0, 'box': {'x': 170, 'y': 300, 'w': 740, 'h': 1316}, 'radius': 44,
         'anim': {'scale': [[0, 0.9], [0.25, 1]]}}],
      {'fit': 'cover'}, muted=True),
    L('game', 'video', 'המשחק', shots, {'fit': 'cover', 'radius': 44}, muted=True),
    L('phone', 'image', 'טלפון', [{'id': 'ph0', **span(T_GAME, T_CTA), 'asset': 'm.phone.png', 'box': FULL}]),
    L('caps', 'image', 'כיתובים', caps),
    L('title', 'image', 'כותרת', [
        {'id': 't0', **span(T_TITLE, T_GAME), 'asset': 'm.newgame.png', 'box': {'x': 40, 'y': 260, 'w': 1000}, 'anim': SLAM},
        {'id': 't1', **span(T_NAME, T_GAME), 'asset': 'm.title.png', 'box': {'x': 540, 'y': 860, 'w': 900, 'anchor': 'c'}, 'anim': SLAM},
        {'id': 't2', **span(beat(8), T_GAME), 'asset': 'm.partner.png', 'box': {'x': 40, 'y': 1240, 'w': 1000}, 'anim': POP}]),
    L('hook', 'image', 'הוק', [{'id': 'h0', **span(0.08, T_TITLE), 'asset': 'm.hookline.png', 'box': {'x': 40, 'y': 250, 'w': 1000}, 'anim': POP}]),
    L('voice', 'audio', 'קול - יניב', [
        {'id': 'v0', **span(0, T_TITLE), 'asset': 'v.why-call-b.mp4', 'in': 0},
        {'id': 'v2', 'from': F(t_laugh), 'dur': F(2.42), 'asset': 's.yaniv-laugh.mp3', 'in': 0, 'gain': 1.2},
        {'id': 'v1', **span(T_BYE, T_OUT), 'asset': 'v.bye-long.mp4', 'in': 0}], {'volume': 1}),
    L('vo', 'audio', 'קריין', [
        vo('n0', T_TITLE + 0.12, 's.vo-intro.wav', 4.719),
        vo('n1', T_GAME + 0.1, 's.vo-g1.wav', 3.281),
        vo('n2', beat(24) + 0.15, 's.vo-g2.wav', 2.605),
        vo('n3', T_CTA + 0.1, 's.vo-end.wav', 3.520)], {'volume': 1.1, 'tempo': VO_TEMPO}),
    L('sfx', 'audio', 'סאונד המשחק', sfx, {'volume': 0.7}),
    L('hits', 'audio', 'ווש ומכות', [
        {'id': 'w0', 'from': F(T_TITLE - 0.82), 'dur': F(0.88), 'asset': 's.whoosh.wav', 'in': 0, 'gain': 1.2},
        {'id': 'k0', 'from': F(T_TITLE), 'dur': F(1.75), 'asset': 's.kick-hit.mp3', 'in': 0, 'gain': 1.1},
        {'id': 'k1', 'from': F(T_NAME), 'dur': F(3.0), 'asset': 's.hit-title.mp3', 'in': 0, 'gain': 0.9},
        {'id': 'w1', 'from': F(T_GAME - 0.82), 'dur': F(0.88), 'asset': 's.whoosh.wav', 'in': 0, 'gain': 0.7},
        {'id': 'k2', 'from': F(T_CTA), 'dur': F(1.75), 'asset': 's.kick-hit.mp3', 'in': 0, 'gain': 0.9}], {'volume': 1}),
    L('music', 'audio', 'מוזיקה - טיזר שלומיוורס', [
        {'id': 'm0', **span(0, T_TITLE), 'asset': 's.teaser-music.wav', 'in': MUSIC_IN, 'gain': 0.5},
        {'id': 'm1', **span(T_TITLE, T_BYE + 1.2), 'asset': 's.teaser-music.wav', 'in': MUSIC_IN + T_TITLE, 'gain': 0.75, 'fade_out': 0.9}],
      {'volume': 1}),
]
keep = {'verse.picture', 'verse.sound'}
ops = [{'op': 'layer.remove', 'id': l['id']} for l in p['layers'] if l['id'] not in keep]
ops += [{'op': 'project', 'set': {'duration': F(T_OUT) + 72}}]
ops += [{'op': 'layer.add', 'layer': l, 'index': i} for i, l in enumerate(layers)]
for lid in keep:
    ops.append({'op': 'item.update', 'layer': lid, 'id': 'outro', 'set': {'from': F(T_OUT)}})
ops.append({'op': 'layer.add', 'layer': L('funded', 'image', 'במימון מידרג', [
    {'id': 'f0', 'from': F(T_OUT) + 10, 'dur': 62, 'asset': 'm.funded.png', 'box': {'x': 40, 'y': 1330, 'w': 1000}, 'anim': POP}])})
req = urllib.request.Request(API + '/ops', data=json.dumps({'rev': p['rev'], 'ops': ops}).encode(), headers={'Content-Type': 'application/json'})
try:
    print(urllib.request.urlopen(req).read().decode()[:120])
except urllib.error.HTTPError as e:
    print(e.code, e.read().decode()[:800])
print({k: round(v, 2) for k, v in dict(title=T_TITLE, game=T_GAME, cta=T_CTA, bye=T_BYE, out=T_OUT, laugh=t_laugh).items()})
