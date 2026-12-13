# local repairs: cut a region large -> GPT edit with a mask -> paste back through a soft mask (art/X.png 864x1536 -> art/X-fixed.png 1080x1920)
import sys
from PIL import Image, ImageDraw, ImageFilter
K=1.25
R={ # name: picture, crop box (864 space), edit size, mask shape (crop space 0-1)
 'A-osnat':('A',(624,660,864,980),(768,1024),[('p',[(.01,.02),(.14,.005),(.36,.005),(.47,.04),(.55,.12),(.66,.25),(.72,.45),(.5,.5),(.28,.5),(.10,.36),(.01,.30)])]),
 'B-osnat':('B',(624,630,864,950),(768,1024),[('p',[(.01,-.1),(.62,-.1),(.72,.5),(.6,.63),(.4,.63),(.2,.5),(.01,.40)])]),
 'B-amir':('B',(230,680,410,920),(768,1024),[('e',(.12,.03,.90,.66))]),
 'A-crowd':('A',(0,400,640,853),(1536,1088),[('p',[(-0.0312, 0.0309), (0.7781, 0.0309), (0.7781, 0.5298), (0.8844, 0.5563), (0.8844, 0.6623), (0.7906, 0.6976), (0.7906, 0.9625), (-0.0312, 0.9625)])]),
}
def shape(size,sh,blur=0):
    m=Image.new('L',size,0); d=ImageDraw.Draw(m); w,h=size
    for k,v in sh:
        (d.ellipse([v[0]*w,v[1]*h,v[2]*w,v[3]*h],fill=255) if k=='e' else d.polygon([(x*w,y*h) for x,y in v],fill=255))
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m
if sys.argv[1]=='cut':
    for n,(p,b,s,sh) in R.items():
        im=Image.open(f'art/{p}.png').convert('RGB').crop(b).resize(s,Image.LANCZOS); im.save(f'fix/{n}-in.png')
        a=shape(s,sh).point(lambda v:255-v); m=im.convert('RGBA'); m.putalpha(a); m.save(f'fix/{n}-mask.png')
else:
    for p in 'AB':
        im=Image.open(f'art/{p}.png').convert('RGB').resize((1080,1920),Image.LANCZOS)
        for n,(q,b,s,sh) in R.items():
            if q!=p: continue
            B=[round(v*K) for v in b]; sz=(B[2]-B[0],B[3]-B[1])
            e=Image.open(f'fix/{n}.png').convert('RGB').resize(sz,Image.LANCZOS)
            im.paste(e,B[:2],shape(sz,sh,5))
        im.save(f'art/{p}-fixed.png')
