"""The pictures of Alla's music dictionary (look C: a concert programme - burgundy velvet and gold, his pick 2026-12-15).
No words from the model: the page is empty, every letter is set by the editor's text layers.
   python img.py <out folder> [--only page,cover,rubato,...] [--quality medium|low]
page = the text-free programme page (864x1536); every other key = a square photo of Alla (1024x1024) for words.py's entry."""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from words import W
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
Q = arg('--quality', 'medium'); ONLY = [x for x in arg('--only', '').split(',') if x]

PAGE = """A vertical page of an elegant concert programme, seen perfectly flat and filling the whole frame edge to edge.
Deep burgundy velvet with a soft sheen and subtle texture. A thin double gold ornamental border inset a little from the edges,
fine gold filigree ornaments in the four corners, a small gold lyre ornament at the very top centre, and very faint thin gold
music staff lines running across the lower part like a watermark. Rich, classical, warm light, the feel of a real printed recital programme.
The whole middle of the page is calm plain velvet, ready for text to be laid on it.
Completely empty: no text at all, no letters, no numbers, no notes with words, no people, no logo."""

SCENE = """A natural, warm, real-life photograph, square, like a good candid photo (not a cartoon, not an illustration).
The woman is the one in the reference picture: Alla, a Russian-born piano teacher of about 50 living in Israel - keep her face
exactly: the curly copper-red hair, the thin metal glasses, the red lipstick, the same face. Ordinary proportions, natural anatomy,
normal arms and hands. Dressed as an elegant, slightly old-fashioned teacher (a blouse with a scarf, a jacket or a dress).
The situation is funny but she plays it completely straight and serious. She is clearly seen, her face not tiny.
No text, no letters, no numbers anywhere: any sheet music, sign, label or screen is blurred or blank.
The scene: """
COVER = ('at her upright piano at home, standing proudly and holding a thick old leather-bound book with gold edges against her chest '
         'with both hands, a proud dignified smile, a vase of flowers on the piano')

env = dict(os.environ)
for line in open(os.path.join(ROOT, 'scripts', 'design.env'), encoding='utf-8'):
    if line.startswith('OPENAI_API_KEY='): env['OPENAI_API_KEY'] = line.split('=', 1)[1].strip().strip('"')
face = os.path.join(OUT, 'face.jpg')
if not os.path.exists(face):   # the face to keep, 600 px wide (the rule: a face reference ~768 or less)
    Image.open(os.path.join(ROOT, 'zoomcut', 'characters', 'alla', 'portrait.jpg')).convert('RGB').crop((80, 0, 760, 850)).resize((600, 750), Image.LANCZOS).save(face, quality=92)
jobs = [('page', PAGE, '864x1536', [])] + [('cover', SCENE + COVER, '1024x1024', [face])] + \
       [(k, SCENE + scene + '.', '1024x1024', [face]) for k, term, e, q, scene, demo in W]
jobs = [j for j in jobs if (not ONLY or j[0] in ONLY) and not os.path.exists(os.path.join(OUT, j[0] + '.png'))]
def run(j):
    k, prompt, size, refs = j
    p = os.path.join(OUT, k + '.txt'); open(p, 'w', encoding='utf-8').write(prompt)
    cmd = ['node', os.path.join(ROOT, 'zoomcut/skill/marketing-stories/tools/oai-image.js'), '--prompt-file', p, '--size', size,
           '--quality', Q, '--out', os.path.join(OUT, k + '.png')] + sum([['--ref', r] for r in refs], [])
    r = subprocess.run(cmd, env=env, capture_output=True, text=True, encoding='utf-8', errors='replace')
    return k + ' ' + ' | '.join(x[:120] for x in (r.stdout + r.stderr).splitlines() if 'saved' in x or 'rror' in x or '$' in x)
with ThreadPoolExecutor(3) as ex:
    for line in ex.map(run, jobs): print(line, flush=True)
