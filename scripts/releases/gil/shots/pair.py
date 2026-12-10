import sys,glob
from PIL import Image
pre=sys.argv[1]; k=int(sys.argv[2]) if len(sys.argv)>2 else 2
fs=sorted(glob.glob(pre+'-[0-9][0-9].png'))
for i in range(0,len(fs),k):
    ims=[Image.open(f) for f in fs[i:i+k]]
    w,h=ims[0].size; sc=0.5 if w>700 else 1
    ims=[im.resize((int(im.size[0]*sc),int(im.size[1]*sc))) for im in ims]
    W=sum(im.size[0] for im in ims)+10*(len(ims)-1); H=max(im.size[1] for im in ims)
    out=Image.new('RGB',(W,H),'#ff00ff'); x=0
    for im in ims: out.paste(im,(x,0)); x+=im.size[0]+10
    out.convert('RGB').save('%s-pair%02d.jpg'%(pre,i//k),quality=85)
print(len(fs))
