"""Alla's pupils' concert - realistic photographs from her home, made whole by the image model, words included.
python real.py <out folder> [--only A,B]"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
ONLY = arg('--only', 'A,B,C,D').split(',')

BASE = """A vertical invitation poster made from a REAL PHOTOGRAPH taken in a private music teacher's own living room, for the evening when all her pupils play at her home and the parents are invited.
The photograph must look completely real, like a good camera photo by one of the parents: 35mm lens, taken from about three metres away, soft evening window light and ordinary lamps, true natural colours, real skin with pores and age lines, ordinary creases in the clothes, a lived-in modest Israeli apartment with a wooden home organ. No illustration, no painted or glossy look, no glow, no orange filter, no retouching.
The teacher is Alla, the woman in the reference picture: take only her identity from it (face, curly red hair, thin glasses), not its clothes, pose or framing. She is about 48, pedantic and proud. She wears a neat pastel pink three-piece suit, a white blouse and a small white scarf.
Human proportions are exactly right: she is a rather short woman, her head is small in the frame as in any real full-length photo (about one seventh of her height), arms of normal length with the elbows at the waist, normal hands with five fingers. Everyone else is just as natural; the pupils are ordinary children and teenagers, each one different, neatly dressed.
"""
TEXT = """
Layout: the photograph fills the upper three quarters. Below it, a plain solid deep burgundy area with simple elegant lettering, no ornaments, no music notes, no banners.
The only words, in Hebrew, right to left, every letter exactly as here:
"קונצרט תלמידים"
"בבית של אלה רומנובה קלימנקו"
"כל התלמידים מנגנים. ההורים מוזמנים."
"shlomiverse.com/alla"
Keep a side margin so no word touches the edge, and leave the very bottom tenth empty.
"""
SCENES = {
 'A': 'The moment: a boy of nine sits at the home organ and plays. Alla sits on a plain chair next to him, leaning a little, one hand turning the page of the sheet music. Two more pupils wait, sitting. A few parents on kitchen chairs, seen from behind at the side.',
 'B': 'The moment: a girl of ten has just finished playing and takes a small bow beside the organ; Alla stands next to her with her hands folded. In the foreground, the backs of parents on mixed chairs, one filming with a phone.',
 'C': 'The moment: the group photo at the end of the evening. Alla stands in the middle of six pupils in front of the organ; the teenagers are as tall as she is or taller, the small ones stand in front.',
 'D': 'The moment before the concert: Alla sits upright on the organ bench, turned to the camera, hands resting in her lap, a restrained proud smile. Behind her the chairs are set out in rows and two pupils look over their notes.',
}
env = dict(os.environ)
for line in open(os.path.join(ROOT, 'scripts', 'design.env'), encoding='utf-8'):
    if line.startswith('OPENAI_API_KEY='): env['OPENAI_API_KEY'] = line.split('=', 1)[1].strip().strip('"')
for k in ONLY:
    p = os.path.join(OUT, k + '.txt'); open(p, 'w', encoding='utf-8').write(BASE + SCENES[k] + TEXT)
    r = subprocess.run(['node', os.path.join(ROOT, 'zoomcut/skill/marketing-stories/tools/oai-image.js'), '--prompt-file', p,
                        '--ref', os.path.join(HERE, 'ref-alla.jpg'), '--size', '1088x1936', '--quality', 'medium', '--out', os.path.join(OUT, k + '.png')],
                       env=env, capture_output=True, text=True, encoding='utf-8')
    print(k, [x.split('flare ')[-1][:30] for x in (r.stdout + r.stderr).splitlines() if 'saved' in x or 'rror' in x], flush=True)
