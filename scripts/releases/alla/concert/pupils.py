"""Alla's pupils' concert at her home - six posters made whole by the image model, words included.
python pupils.py <out folder> [--quality low|medium] [--only A,C]"""
import os, subprocess, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
Q = arg('--quality', 'low'); ONLY = arg('--only', 'A,B,C,D,E,F').split(',')

BASE = """A finished vertical poster for a real event: the yearly pupils' concert that a private music teacher holds in her own living room. All her pupils play, one after another, and their parents are invited. It is a sincere, beautiful, professionally designed advertisement, not a joke.
The teacher is the woman in the reference picture (it shows only her face, hair, glasses and what she wears): Alla, a Russian music teacher of about 48, curly red hair, thin glasses, pedantic and proud. She wears the elegant pastel pink three-piece suit with the white blouse and the small white scarf. She is a rather short woman with ordinary, compact proportions: normal short arms, normal neck, normal hands. The pose is new, not taken from the reference.
The pupils are ordinary Israeli children and teenagers of different ages, neatly dressed for a concert. The place is a lived-in, tidy, warm home with a wooden home organ. Natural anatomy, real faces, everyone different.
"""
TEXT = """
The words on the poster, in Hebrew, right to left, spelled exactly like this, every letter correct, large and easy to read on a phone, and no other words:
Big title: "קונצרט תלמידים"
Under it: "בבית של אלה רומנובה קלימנקו"
Then: "כל התלמידים מנגנים. ההורים מוזמנים."
Small, at the end: "shlomiverse.com/alla"
No face is covered by words. Keep the bottom 15% of the poster calm, without words.
"""
SCENES = {
 'A': 'The scene: a boy of nine plays the organ with great concentration, Alla stands right beside him following every note, and behind them the other pupils wait in a row for their turn, sheet music in hand.',
 'B': 'The scene: a formal group photograph in the living room. Alla stands in the middle among eight pupils, some holding sheet music, one a violin, one a flute, the smallest one sitting on the organ bench. She is barely taller than the teenagers.',
 'C': 'The scene: seen from behind the parents, who sit on mixed chairs from around the house, one filming on a phone. In front a girl of ten has just finished at the organ and bows; Alla stands next to her, hands folded, pleased but strict.',
 'D': 'The scene: Alla alone is the star of the picture, seen from the waist up close to us, arms calmly folded, looking at us with a proud little smile. Softly behind her, the living room is ready: rows of chairs, the organ, two pupils practising.',
 'E': 'The scene: a designed, graphic concert bill rather than one photograph: a portrait of Alla at the top like the head of a conservatory, and below her the pupils in small individual portraits, each with an instrument.',
 'F': 'The scene: Alla opens the front door of her apartment to us and invites us in with one hand; behind her, the lit living room, pupils in concert clothes around the organ, a table with tea and cookies.',
}
face = os.path.join(OUT, 'ref.png')
Image.open(os.path.join(HERE, 'clean.png')).convert('RGB').crop((330, 170, 700, 760)).resize((480, 766), Image.LANCZOS).save(face)
env = dict(os.environ)
for line in open(os.path.join(ROOT, 'scripts', 'design.env'), encoding='utf-8'):
    if line.startswith('OPENAI_API_KEY='): env['OPENAI_API_KEY'] = line.split('=', 1)[1].strip().strip('"')
for k in ONLY:
    p = os.path.join(OUT, k + '.txt'); open(p, 'w', encoding='utf-8').write(BASE + SCENES[k] + TEXT)
    r = subprocess.run(['node', os.path.join(ROOT, 'zoomcut/skill/marketing-stories/tools/oai-image.js'), '--prompt-file', p, '--ref', face,
                        '--size', '864x1536', '--quality', Q, '--out', os.path.join(OUT, k + '.png')], env=env, capture_output=True, text=True, encoding='utf-8')
    print(k, [x[:90 + len(OUT)] for x in (r.stdout + r.stderr).splitlines() if 'saved' in x or 'rror' in x], flush=True)
