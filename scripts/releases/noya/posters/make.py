from PIL import Image
F='''<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Suez+One&family=Heebo:wght@500;700&display=block" rel=stylesheet><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;background:#5b0a1a;font-family:'Suez One';color:#fff3ea}img{position:absolute}.x{position:absolute;left:0;right:0;text-align:center;direction:rtl;line-height:1.15}.sh{text-shadow:0 4px 18px #4a0f1ecc}.pill{display:inline-block;background:linear-gradient(#f8e0a6,#dba845 60%,#c4902f);color:#4a1425;border-radius:99px;padding:14px 62px;font-size:56px;box-shadow:0 10px 26px #2a0812aa}</style>'''
def bg(src,out,top):
    a=Image.open(src).convert('RGB').resize((1080,1620),Image.LANCZOS);w=Image.new('RGB',(1080,1920))
    w.paste(a.crop((0,0,1080,10)).resize((1080,top+6)),(0,0));w.paste(a.crop((0,1600,1080,1619)).resize((1080,1920-top-1600)),(0,top+1600));w.paste(a,(0,top));w.save(out,quality=94)
bg('game-art.png','bg-game.jpg',206);bg('app-art2.jpg','bg-app.jpg',176)
def page(n,body): open(n+'.html','w',encoding='utf8').write(F+body)
S='filter:drop-shadow(0 12px 22px #3d0f1eaa)'
page('game',f'''<img src=bg-game.jpg style="top:0;left:0"><img src=logo.png style="top:184px;left:430px;width:220px"><img src=title.png style="top:322px;left:290px;width:490px;{S}">
<div class="x sh" style="top:1628px;font-size:50px">מסדרים פתקים בשורה.<br>שורה מלאה הופכת לתובנה.</div><div class=x style="top:1758px"><span class=pill>עכשיו בשלומיוורס</span></div>''')
page('app',f'''<img src=bg-app.jpg style="top:0;left:0"><img src=logo.png style="top:196px;left:330px;width:420px;{S}"><div class="x sh" style="top:486px;font-size:66px">האפליקציה של נויה שנקר</div>
<div class="x sh" style="top:1612px;font-size:54px">הפתק של היום. המשחק. הפרקים.<br>והתובנות ששמרת.</div><div class=x style="top:1758px"><span class=pill>עכשיו בשלומיוורס</span></div>''')
