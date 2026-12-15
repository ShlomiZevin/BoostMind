"""Alla's pupils' concert, the BUILD-UP (his ask 2026-12-15, the end slide of lesson 4 "מה לך ילדה": a new picture, a date -
10.01.27 - and something funny more). Made whole by the image model, words included, words only in the safe band
(y 250-1500 of 1920 = 200-1200 of 1536).   python buildup.py <out folder> [--quality low|medium] [--only A,C]"""
import os, subprocess, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
Q = arg('--quality', 'low'); ONLY = arg('--only', 'A,B,C').split(',')
BASE = """A finished vertical poster announcing a real upcoming event: the yearly pupils' concert that a private music teacher holds in her own living room, on 10 January 2027. All her pupils play; the parents are invited. A sincere, warm, professionally designed advertisement, a natural photograph - the joke is only in one small line of text.
The teacher is the woman in the reference picture (it shows only her face, hair, glasses and what she wears): Alla, a Russian music teacher of about 48, curly red hair, thin glasses, pedantic and proud. She wears the elegant pastel pink three-piece suit with the white blouse and the small white scarf. A rather short woman with ordinary proportions: normal short arms, normal neck, normal hands. A new pose.
Ordinary Israeli children of different ages where they appear, neatly dressed. Natural anatomy, real faces, everyone different.
"""
SCENES = {
 'A': ("A rehearsal one week before: in her living room a boy of ten plays the wooden home organ, Alla stands over him pointing strictly at a note in the sheet music; three more pupils wait on chairs holding their sheets, one of them clearly nervous.",
       "בתוכנית: באך, שופן וזוהר ארגוב"),
 'B': ("At a small neighbourhood car garage: a car up on the lift, tools on the wall, a radio on the shelf. Alla in her pink suit hands a printed concert invitation to the mechanic, a big man in oily blue overalls holding an electric screwdriver; she looks at the screwdriver with strict suspicion.",
       "שמעון, הפעם בלי מברגה"),
 'C': ("Alla alone, seen from the waist up close to us, in her living room, proudly holding up a printed concert programme; behind her softly, the wooden home organ, rows of chairs already set out, and a wall calendar with the date 10 circled in red.",
       "ההורים מוזמנים. הנוכחות חובה."),
}
def text(funny): return f"""
The words on the poster, in Hebrew, right to left, spelled exactly like this, every letter correct, large and easy to read on a phone, and no other words:
Title: "קונצרט תלמידים"
Big, under it: "10.01.27"
Then: "בבית של אלה רומנובה קלימנקו"
Then, as a small playful line: "{funny}"
Small: "shlomiverse.com/alla"
All the words sit in the middle band of the poster: nothing in the top 14% and nothing in the bottom 22% of the poster - keep those strips calm, picture only. No face is covered by words.
"""
face = os.path.join(OUT, 'ref.png')
Image.open(os.path.join(HERE, '..', 'concert', 'clean.png')).convert('RGB').crop((330, 170, 700, 760)).resize((480, 766), Image.LANCZOS).save(face)
env = dict(os.environ)
for line in open(os.path.join(ROOT, 'scripts', 'design.env'), encoding='utf-8'):
    if line.startswith('OPENAI_API_KEY='): env['OPENAI_API_KEY'] = line.split('=', 1)[1].strip().strip('"')
for k in ONLY:
    scene, funny = SCENES[k]
    p = os.path.join(OUT, k + '.txt'); open(p, 'w', encoding='utf-8').write(BASE + 'The scene: ' + scene + text(funny))
    r = subprocess.run(['node', os.path.join(ROOT, 'zoomcut/skill/marketing-stories/tools/oai-image.js'), '--prompt-file', p, '--ref', face,
                        '--size', '864x1536', '--quality', Q, '--out', os.path.join(OUT, k + '.png')], env=env, capture_output=True, text=True, encoding='utf-8')
    print(k, [x[:140] for x in (r.stdout + r.stderr).splitlines() if 'saved' in x or 'rror' in x or '$' in x], flush=True)
