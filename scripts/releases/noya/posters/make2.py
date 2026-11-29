from PIL import Image, ImageFilter
import numpy as np
from make import F, bg, page, S
# Noya holding the phone, with the new home
a=Image.open('app-art.png').convert('RGB');n=np.array(a).astype(int);x0,x1,y0,y1=533,865,461,1154;k=3
g=((n[...,1]>n[...,0]*1.25)&(n[...,1]>n[...,2]*1.25)&(n[...,1]>60)).astype('uint8')*255;g[:,:x0-4]=0;g[:,x1+4:]=0;g[:y0-4]=0;g[y1+4:]=0
A=a.resize((a.width*k,a.height*k),Image.LANCZOS);gm=Image.fromarray(g).filter(ImageFilter.MaxFilter(3)).resize(A.size,Image.LANCZOS);lay=Image.new('RGB',A.size);h=Image.open('sc-home.png').convert('RGB');h=h.crop((10,12,992,1990));lay.paste(h.resize(((x1-x0+6)*k,(y1-y0+6)*k),Image.LANCZOS),((x0-3)*k,(y0-3)*k));A.paste(lay,(0,0),gm);A.resize((2048,3072),Image.LANCZOS).save('app-art2.jpg',quality=92)
bg('app-art2.jpg','bg-app.jpg',176)
pill='<div class=x style="top:1758px"><span class=pill>עכשיו בשלומיוורס</span></div>'
page('app',f'''<img src=bg-app.jpg style="top:0;left:0"><img src=logo.png style="top:160px;left:325px;width:430px;{S}"><div class="x sh" style="top:486px;font-size:66px">האפליקציה של נויה שנקר</div>
<div class="x sh" style="top:1604px;font-size:58px">כי גם לפעולה הכי פשוטה<br>יש עוד קומה.</div>{pill}''')
st='<img src=set.png style="top:0;left:-100px;width:1280px"><div style="position:absolute;inset:0;background:linear-gradient(0deg,#4a0a1a 0 14%,#4a0a1a00 24%)"></div>'
ph=lambda f,y,w: f'<img src=sc-{f}.png style="top:{y}px;left:{540-w//2}px;width:{w}px;border:10px solid #1a090d;border-radius:52px;box-shadow:0 24px 60px #2a0812,0 0 0 3px #c99a44">'
page('vision',f'{st}<img src=logo.png style="top:130px;left:410px;width:260px"><div class="x sh" style="top:345px;font-size:66px;line-height:1.12">לפני שאת בוחרת מה את רוצה,<br><span style="color:#ffe2a6">תבדקי מי בתוכך רוצה את זה.</span></div>{ph("vis",530,588)}{pill}')
page('episodes',f'{st}<img src=logo.png style="top:130px;left:410px;width:260px"><div class="x sh" style="top:345px;font-size:66px;line-height:1.12">שמונה פרקים חדשים.<br><span style="color:#ffe2a6">מתארחת: נויה שנקר.</span></div>{ph("eps",530,588)}{pill}')
page('daily',f'''{st}<img src=logo.png style="top:170px;left:345px;width:390px;{S}"><img src="../../../noya-games/not-precise/art/panel.png" style="display:none">
<div style="position:absolute;left:50px;right:50px;top:530px;height:900px;background:url(/C:/workspace/BoostMind/public/noya-games/not-precise/assets/panel-rich.webp) center/100% 100%;{S}"></div>
<div class=x style="top:640px;font-size:52px;color:#a8741a">התובנה היומית</div><div class=x style="top:745px;left:130px;right:130px;font-size:80px;line-height:1.2;color:#6d1029">האם את באמת<br>במקום שאת רוצה<br>להיות בו, או במקום<br>שבו את רוצה<br>לרצות להיות?</div>
<div class=x style="top:1270px;font-size:50px;color:#a8741a">נויה</div><div class="x sh" style="top:1610px;font-size:56px">תובנה חדשה בכל יום, באפליקציה</div>{pill}''')
bg('wide.png','bg-wide.jpg',60)
page('insight',f'''<img src=bg-wide.jpg style="top:0;left:0"><div style="position:absolute;left:0;right:0;top:1590px;bottom:0;background:linear-gradient(0deg,#4a0a1a 0 72%,#4a0a1a00)"></div><div style="position:absolute;left:0;right:0;top:840px;height:6px;background:linear-gradient(90deg,#c9a04a,#f8e0a6 22%,#f8e0a600 36% 66%,#f8e0a6 80%,#c9a04a)"></div>
<img src=logo.png style="top:130px;left:405px;width:270px"><div class="x sh" style="top:350px;left:30px;right:30px;font-size:68px;line-height:1.22">הזמנתי קפה הפוך<br>וקיבלתי אמריקנו.<br><span style="color:#ffe2a6">פתאום הבנתי כמה מהאכזבות שלנו<br>נובעות בכלל מהיצמדות לוויז׳ן.</span></div>
<div class="x sh" style="top:1668px;font-size:52px">נויה שנקר. התובנות שלי, באפליקציה</div>{pill}''')
