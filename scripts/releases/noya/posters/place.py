from PIL import Image,ImageFilter,ImageDraw
import numpy as np,os
T='C:/workspace/BoostMind/scripts/noya-games/not-precise/art/title/';P='C:/workspace/BoostMind/scripts/releases/noya/posters/';M='C:/workspace/BoostMind/scripts/releases/noya/app/mock/'
i=Image.open(T+'l7.png').convert('RGBA');l=i.crop(i.getchannel('A').point(lambda a:255 if a>60 else 0).getbbox());l.save(T+'logo.png');l.save(P+'logo.png')
w=Image.new('RGBA',(700,526),(0,0,0,0));s=l.copy();s.thumbnail((696,522));w.paste(s,((700-s.width)//2,(526-s.height)//2));w.save(T+'logo.webp',quality=92);w.save('C:/workspace/BoostMind/public/hanoya/img/logo.webp',quality=92);print(l.size,s.size)
im=Image.open(M+'app-home.png').convert('RGB');box=(219,6,492,176);W,h=box[2]-box[0],box[3]-box[1]
L=np.array([im.getpixel((228,y)) for y in range(6,176)],float);R=np.array([im.getpixel((493,y)) for y in range(6,176)],float)
t=np.linspace(0,1,W)[None,:,None];p=Image.fromarray((L[:,None]*(1-t)+R[:,None]*t).astype('uint8')).filter(ImageFilter.GaussianBlur(5));m=Image.new('L',(W,h),0);ImageDraw.Draw(m).rectangle((6,4,W-3,h-4),fill=255);im.paste(p,box[:2],m.filter(ImageFilter.GaussianBlur(2)))
q=l.copy();q.thumbnail((225,155));im.paste(q,(255+(225-q.width)//2,8),q);im.save(M+'app-home.jpg',quality=92)
home=im.crop((2,0,504,1024))
a=Image.open(P+'app-art.png').convert('RGB');n=np.array(a).astype(int);x0,x1,y0,y1=533,865,461,1154;k=3
g=((n[...,1]>n[...,0]*1.25)&(n[...,1]>n[...,2]*1.25)&(n[...,1]>60)).astype('uint8')*255;g[:,:x0-4]=0;g[:,x1+4:]=0;g[:y0-4]=0;g[y1+4:]=0
A=a.resize((a.width*k,a.height*k),Image.LANCZOS);gm=Image.fromarray(g).filter(ImageFilter.MaxFilter(3)).resize(A.size,Image.LANCZOS);lay=Image.new('RGB',A.size);lay.paste(home.resize(((x1-x0+6)*k,(y1-y0+6)*k),Image.LANCZOS),((x0-3)*k,(y0-3)*k));A.paste(lay,(0,0),gm);A.resize((2048,3072),Image.LANCZOS).save(P+'app-art2.jpg',quality=92)
