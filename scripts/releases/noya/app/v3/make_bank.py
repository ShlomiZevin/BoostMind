import json, os, random
D = os.path.dirname(os.path.abspath(__file__)) + '/'
K = {'event': 'moment', 'insight': 'leap', 'awe': 'landing'}
o = {v: [] for v in K.values()}; k = None; seen = {}
for ln in open(D + 'bank.tsv', encoding='utf8').read().splitlines():
    if ln.startswith('#'): k = K[ln[1:]]; continue
    t, s, l, f = ln.split('|')
    g = f.rstrip('.')
    e = {'s': s, 'l': l, 'again': g if len(g) <= 46 else l, 'f': f}
    if t: e = {'t': t, **e}
    for a, n in (('t', 5), ('s', 17), ('l', 31), ('again', 46)):
        if len(e.get(a, '')) > n: print('LONG', a, len(e[a]), e[a])
    for a in ('t', 's', 'l'):
        if a in e:
            if e[a] in seen and not (a == 'l' and e[a] == s): print('DUP', e[a])
            seen[e[a]] = 1
    o[k].append(e)
old = json.load(open(D + '../words.json', encoding='utf8'))
R = dict(old['reactions']); R.pop('one_repeat', None)
R['page_blank'] = ['השארתי את הדף ריק. לא כל אחת הייתה מזהה שזה הטקסט.', 'אין פה תובנה אחת. וזו כבר תובנה.', 'לא כתבתי כלום. וזה בדיוק מה שרציתי להגיד.']   # the end of a round with no full row
R['one'] = [x.replace('שעה ו-48 דקות', '42 דקות') for x in R['one']]
new = {'about': "Noya's bank v3 (2026-11-29, Shlomi's direction, written by the VRM): moment = the trivial event, leap = the pompous insight, landing = her awe of it. On the note: t / s / l / again by its run (1 / 2 / 3 / 4 cells). In the sentence ONLY f, already punctuated, joined by a space, in that order.",
       'limits': old['limits'], 'join': {'all': '{moment} {leap} {landing}', 'moment_leap': '{moment} {leap}', 'moment_landing': '{moment} {landing}', 'leap_landing': '{leap} {landing}'},
       'one_repeat': ['{f} {f}', '{f} רגע. {f}', '{f} אני אגיד את זה שוב. {f}'], **o, 'reactions': R}
json.dump(new, open(D + 'words.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
print({k: (len(v), sum('t' in x for x in v)) for k, v in o.items()}, 'longest', max(len(' '.join(max((e['f'] for e in o[k]), key=len) for k in o)) for _ in [0]))
random.seed(5)
for _ in range(16): print(*[random.choice(o[k])['f'] for k in o])
for k, v in R.items(): print(k, v)
