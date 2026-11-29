from PIL import Image
S, X, Y = .875, 64, 121   # in the 1024x1824 frame
d = Image.open('D.png').convert('RGB'); w, h = round(1024*S), round(1824*S)
s = d.resize((w, h), Image.LANCZOS); f = Image.new('RGBA', (1024, 1824), (0, 0, 0, 0)); f.paste(s, (X, Y)); f.save('D-in.png')
m = Image.new('RGBA', (1024, 1824), (0, 0, 0, 0)); m.paste((0, 0, 0, 255), (X+6, Y+6, X+w-6, Y+h-6)); m.save('D-mask.png')
