import sys
from PIL import Image
S="C:/Users/shazbak/AppData/Local/Temp/claude/ead2227d178773e9/2a524328-50ac-447d-a6f9-84cc995fb3a0/scratchpad/"
fs=sys.argv[1:];W=Image.new('RGB',(500*len(fs),600),(176,84,95))
for n,p in enumerate(fs):
    i=Image.open(p).convert('RGBA');i=i.crop(i.getchannel('A').point(lambda a:255 if a>60 else 0).getbbox());x=n*500
    b=i.copy();b.thumbnail((470,440));W.paste(b,(x+15,10),b);s=i.copy();s.thumbnail((110,110));W.paste(s,(x+180,480),s)
W.save(S+'logos.png')
