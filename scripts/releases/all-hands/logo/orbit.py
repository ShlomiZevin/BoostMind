# ALL HANDS on OUR logo: the real logo (logo.png, pixels untouched) + the name travelling around the planet.
#   the name right under the wordmark, on the ring's own curve
# python orbit.py  ->  A.svg B.svg (drawn by the browser: node ../render.js logo/A.svg ...)
import math, base64
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
W,H=1120,960; OX,OY=130,120            # the logo's place on the canvas
F=TTFont('Rubik-900.ttf'); GS=F.getGlyphSet(); CM=F.getBestCmap(); CAP=F['OS/2'].sCapHeight
T=math.radians(-12.6); CX,CY=433+OX,363+OY
WHITE,ORANGE='#fff6ee','#ff6a12'
IMG='data:image/png;base64,'+base64.b64encode(open('logo.png','rb').read()).decode()
def rot(u,v,cx=CX,cy=CY,t=T): c,s=math.cos(t),math.sin(t); return cx+u*c-v*s, cy+u*s+v*c
def glyphs(text,track=0):
    x=0; out=[]
    for ch in text:
        n=CM[ord(ch)]; p=DecomposingRecordingPen(GS); GS[n].draw(p); out.append((ch,x,p.value)); x+=GS[n].width+track
    return out,x-track
def sub(p0,p1,n=10): return [(p0[0]+(p1[0]-p0[0])*i/n,p0[1]+(p1[1]-p0[1])*i/n) for i in range(1,n+1)]
def flat(val):
    cs=[];cur=None
    for op,a in val:
        if op=='moveTo': cur=[a[0]];cs.append(cur)
        elif op=='lineTo': cur+=sub(cur[-1],a[0])
        elif op=='qCurveTo':
            pts=list(a); p0=cur[-1]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                for k in range(1,9): t=k/8; cur.append(((1-t)**2*p0[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*p0[1]+2*t*(1-t)*c[1]+t*t*e[1]))
                p0=e
        elif op=='curveTo':
            p0=cur[-1];c1,c2,e=a
            for k in range(1,11): t=k/10; cur.append(tuple((1-t)**3*p0[j]+3*t*(1-t)**2*c1[j]+3*t*t*(1-t)*c2[j]+t**3*e[j] for j in(0,1)))
        elif op=='closePath' and cur[0]!=cur[-1]: cur+=sub(cur[-1],cur[0])
    return cs
def warp(text,curve,cap,track=0,split=3):
    """curve(s, h) -> x,y ; s = length along the base line from its middle, h = height above it. Returns (first word, second word) paths."""
    g,w=glyphs(text,track); k=cap/CAP; d=['','']
    for i,(ch,x,v) in enumerate(g):
        for c in flat(v):
            P=[curve((x+px-w/2)*k,py*k) for px,py in c]
            d[0 if i<split else 1]+='M'+'L'.join(f'{a:.1f} {b:.1f}' for a,b in P)+'Z'
    return d
def arc(a,b,dv,f0=0,damp=.8,cx=CX,cy=CY,t=T,persp=.0):
    """front (lower) half of an ellipse in the ring's tilt, by arc length"""
    n=4000; fs=[math.pi-math.pi*i/n for i in range(n+1)]; P=[(a*math.cos(f),b*math.sin(f)+dv) for f in fs]; L=[0]
    for i in range(n): L.append(L[-1]+math.dist(P[i],P[i+1]))
    mid=L[n//2]+f0
    def cu(s,h):
        q=min(max(s+mid,0),L[-1]-1e-6); lo,hi=0,n
        while hi-lo>1:
            m=(lo+hi)//2
            if L[m]<=q: lo=m
            else: hi=m
        r=(q-L[lo])/(L[lo+1]-L[lo]); u=P[lo][0]+(P[lo+1][0]-P[lo][0])*r; v=P[lo][1]+(P[lo+1][1]-P[lo][1])*r
        th=math.atan2(P[lo+1][1]-P[lo][1],P[lo+1][0]-P[lo][0])*damp; hh=h*(1-persp*(u/a)**2)
        return rot(u+math.sin(th)*hh,v-math.cos(th)*hh,cx,cy,t)
    return cu
def ell(a,b,dv,f0=0,f1=360,ex=0):
    P=[rot(ex+a*math.cos(math.radians(f)),b*math.sin(math.radians(f))+dv) for f in [f0+(f1-f0)*i/240 for i in range(241)]]
    return 'M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in P)+('Z' if f1-f0==360 else '')
DEF='''<defs><linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="#ffa53a"/><stop offset=".13" stop-color="#ff7a14"/><stop offset=".5" stop-color="#ff5a08"/><stop offset=".87" stop-color="#ff7a14"/><stop offset="1" stop-color="#ffa53a"/></linearGradient>
<filter id="g1" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="5"/></filter><filter id="g2" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="22"/></filter></defs>'''
def glow(d,w,o1=.9,o2=.55,fill='none'): return f'<path d="{d}" fill="{fill}" stroke="#ff6a12" stroke-width="{w*2.6}" opacity="{o2}" filter="url(#g2)"/><path d="{d}" fill="{fill}" stroke="#ff7a1e" stroke-width="{w*1.6}" opacity="{o1}" filter="url(#g1)"/>'
def words(d,out=0):
    o=f'<path d="{d[0]}{d[1]}" fill="#12060a" stroke="#12060a" stroke-width="{out}" stroke-linejoin="round"/>' if out else ''
    return o+f'<path d="{d[0]}" fill="{WHITE}"/><path d="{d[1]}" fill="{ORANGE}"/>'
def save(n,body): open(n+'.svg','w',encoding='utf8').write(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{DEF}{body}</svg>')
LOGO=f'<image href="{IMG}" x="{OX}" y="{OY}" width="860" height="729"/>'
# the name sits right under the wordmark, inside the planet, on the very curve of the ring's lower line (his note 2026-12-13): the line
# itself, pushed down along its normal. No second ring. Colours in the wordmark's order: orange on the left, off-white on the right.
line=arc(390,131,0,damp=1)                                    # the ring's lower line, by length
def logo(name,cap=53,gap=14,narrow=.80,shift=-9,cross=False,out=0):
    """cap = letter height; cross = white under the orange, orange under the white; out = a crisp dark edge (letters that pass the planet's rim)"""
    L=warp('ALL HANDS',lambda s,h: line(s*narrow+shift,h-gap-cap),cap,6); l,r=(WHITE,ORANGE) if cross else (ORANGE,WHITE); d=L[0]+L[1]
    b=f'<path d="{d}" fill="#0d0506" stroke="#0d0506" stroke-width="16" opacity=".85" filter="url(#g1)"/>'
    if out: b+=f'<path d="{d}" fill="#0d0506" stroke="#0d0506" stroke-width="{out}" stroke-linejoin="round"/>'
    save(name,LOGO+b+f'<path d="{L[0]}" fill="{l}"/><path d="{L[1]}" fill="{r}"/>')
logo('all-hands',64,15,.80,-6,True,13)                        # his pick 2026-12-13: number 5 - bigger, colours crossed
import sys
if 'options' in sys.argv:
    for n,cap,gap,nar,sh,out in (('1',53,14,.80,-9,0),('2',64,15,.80,-6,13),('3',76,16,.82,-4,15)):
        logo('opt-'+n,cap,gap,nar,sh,False,out); logo('opt-'+n+'x',cap,gap,nar,sh,True,out)
