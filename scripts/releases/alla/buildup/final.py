"""The picked build-up posters (A, C) made sharp: the LOW draft he liked kept as it is, the words set right and inside the safe band.
python final.py <folder with A.png C.png ref.png> [--only A,C]"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
D = sys.argv[1]; ONLY = (sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else 'A,C').split(',')
FUNNY = {'A': 'בתוכנית: באך, שופן וזוהר ארגוב', 'C': 'ההורים מוזמנים. הנוכחות חובה.'}
def brief(k): return f"""Keep this poster exactly as it is: the same woman, face, hair, glasses, suit, pose, the same people, room, light, colours and framing, and the same design of the cream text panel. Make it a sharp, finely detailed photograph. The woman's face is the woman in the second reference picture.
Change only the words, so they are exactly these, in Hebrew, right to left, every letter correct (check each letter), and no other words:
Title: "קונצרט תלמידים"
Big, under it: "10.01.27"
Then: "בבית של אלה רומנובה קלימנקו"   (her family name is רומנובה - resh, vav, mem, nun, vav, bet, he; then קלימנקו - kof, lamed, yod, mem, nun, kof, vav)
Then, smaller: "{FUNNY[k]}"
Small: "shlomiverse.com/alla"
Move the text panel up a little if needed so that ALL the words end above the bottom 22% of the poster; nothing in the top 14%.
"""
env = dict(os.environ)
for line in open(os.path.join(ROOT, 'scripts', 'design.env'), encoding='utf-8'):
    if line.startswith('OPENAI_API_KEY='): env['OPENAI_API_KEY'] = line.split('=', 1)[1].strip().strip('"')
for k in ONLY:
    p = os.path.join(D, k + '-final.txt'); open(p, 'w', encoding='utf-8').write(brief(k))
    r = subprocess.run(['node', os.path.join(ROOT, 'zoomcut/skill/marketing-stories/tools/oai-image.js'), '--prompt-file', p,
                        '--ref', os.path.join(D, k + '.png'), '--ref', os.path.join(D, 'ref.png'),
                        '--size', '864x1536', '--quality', 'medium', '--out', os.path.join(D, k + '-final.png')], env=env, capture_output=True, text=True, encoding='utf-8')
    print(k, [x[:150] for x in (r.stdout + r.stderr).splitlines() if 'saved' in x or 'rror' in x], flush=True)
