import sys
from PIL import Image, ImageDraw, ImageFilter
P='../../../../public/'
F={'meet':('techytech-games/meetings/assets/ronit.webp',(176,222,330,342)),'talk':('techytech-games/meetings/assets/ronit-talk.webp',(184,198,334,320)),'car':('yotam-games/deadlock/assets/faces/ronit.webp',(64,90,138,146))}
for n,(f,b) in F.items():
    im=Image.open(P+f).convert('RGBA'); k=1024/im.width; m=Image.new('L',(1024,1024),0); ImageDraw.Draw(m).ellipse([v*k for v in b],fill=255)
    if sys.argv[1]=='cut':
        big=Image.new('RGB',im.size,(60,160,230)); big.paste(im,(0,0),im); big=big.resize((1024,1024),Image.LANCZOS); big.save(n+'-in.png'); r=big.convert('RGBA'); r.putalpha(m.point(lambda v:255-v)); r.save(n+'-mask.png')
    else:
        e=Image.open(n+'.png').convert('RGB').resize(im.size,Image.LANCZOS); s=m.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(im.width/100)); o=im.convert('RGB'); o.paste(e,(0,0),s); o=o.convert('RGBA'); o.putalpha(im.getchannel('A')); 
        src=Image.open(P+f); (o if src.mode=='RGBA' else o.convert('RGB')).save(P+f,'WEBP',quality=90,method=6)
if sys.argv[1]!='cut': Image.open('new.png').convert('RGB').resize((560,560),Image.LANCZOS).save(P+'techietech/team/ronit.jpg',quality=90)
