from PIL import Image, ImageFilter, ImageDraw
import numpy as np
M='../app/mock/'
s1=Image.open(M+'s1.png').convert('RGB');s2=Image.open(M+'s2.png').convert('RGB')
home=s1.crop((5,0,506,1000));eps=s1.crop((518,0,1019,1000));vis=s2.crop((4,0,505,1000));ins=s2.crop((519,0,1020,1000))
def patch(im,b,f=4,one=0):
    a=np.array(im).astype(float);x0,y0,x1,y1=b;w,h=x1-x0,y1-y0
    L=np.median(a[y0:y1,x0-5:x0],axis=1);R=np.median(a[y0:y1,x1:x1+5],axis=1);L=R if one else L;L,R=[np.stack([np.convolve(np.pad(q[:,c],12,'edge'),np.ones(25)/25,'valid') for c in range(3)],1) for q in (L,R)];t=np.linspace(0,1,w)[None,:,None]
    p=Image.fromarray((L[:,None]*(1-t)+R[:,None]*t).astype('uint8')).filter(ImageFilter.GaussianBlur(6));m=Image.new('L',(w,h),0);ImageDraw.Draw(m).rectangle((f,f,w-f,h-f),fill=255);im.paste(p,(x0,y0),m.filter(ImageFilter.GaussianBlur(f/2)))
patch(vis,(26,118,484,202),5);patch(ins,(74,186,452,386),4,1);patch(ins,(74,490,452,690),4,1)
l=Image.open('logo.png');l.thumbnail((215,160));home.paste(l,(262,30),l)
for n,i in(('home',home),('eps',eps),('vis',vis),('ins',ins)): i.resize((1002,2000),Image.LANCZOS).save(f'sc-{n}.png')
