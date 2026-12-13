# OUR logo, sharp and transparent: pixels of the real logo frame (shlomiverse/source/frame-logo.jpg, 770 px ring) with the
# transparency of the site's logo (public/verse/logo-512.png, 457 px ring), lined up. Nothing is redrawn.
import numpy as np
from PIL import Image
R='../../../'
f=Image.open(R+'zoomcut/episodes/_assets/shlomiverse/source/frame-logo.jpg').convert('RGB'); s=Image.open(R+'public/verse/logo-512.png').convert('RGBA')
F=np.asarray(f).astype(float)
def at(k):
    im=s.resize((round(s.width*k),round(s.height*k)),Image.LANCZOS); return np.asarray(im).astype(float)
best=None
def score(S,x,y,st=4):
    h,w=S.shape[:2]
    if x<0 or y<0 or x+w>F.shape[1] or y+h>F.shape[0]:
        return 1e9
    a=S[::st,::st,3]>235; return np.abs(F[y:y+h:st,x:x+w:st][a]-S[::st,::st,:3][a]).mean()
for k in np.arange(1.64,1.74,.01):
    S=at(k); 
    for x in range(60,160,4):
        for y in range(430,620,4):
            v=score(S,x,y,8)
            if best is None or v<best[0]: best=(v,k,x,y)
v,k0,x0,y0=best
for k in np.arange(k0-.01,k0+.0101,.0025):
    S=at(k)
    for x in range(x0-5,x0+6):
        for y in range(y0-5,y0+6):
            v=score(S,x,y,5)
            if v<best[0]: best=(v,k,x,y)
print('match',best)
v,k,x,y=best; S=at(k); h,w=S.shape[:2]; C=F[y:y+h,x:x+w]; m=np.clip((S[...,3:]-190)/50,0,1)
out=np.dstack([C*m+S[...,:3]*(1-m),S[...,3]]); im=Image.fromarray(out.clip(0,255).astype(np.uint8),'RGBA'); im.save('logo/logo.png'); print(im.size)
