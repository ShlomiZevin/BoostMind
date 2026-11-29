import json,io
W=json.load(open('C:/workspace/BoostMind/scripts/releases/noya/app/v3/app.json',encoding='utf-8'))['vision']['wishes']
for n in (0,1):
    L='\n'.join(f'{i+1}. {w[1]}' for i,w in enumerate(W[n*8:n*8+8]))
    io.open(f'wish{n+1}.txt','w',encoding='utf-8').write(f'''A sheet of eight separate photographs for a vision board in a warm women's app: 2 rows of 4 equal pictures, a plain flat white gap between them, every picture filling its cell edge to edge with square corners. Row by row from the left:
{L}
Each picture is one thing only, beautiful, aspirational, clearly readable at a small size. Nobody in them. No words, letters, numbers, logos or brands anywhere.''')
io.open('bg.txt','w',encoding='utf-8').write('''The background of a phone app's screens, upright, filling the whole picture, in the world of the reference (the same set): an empty wall, no woman, no furniture in the middle, no words, no letters, no logo, no buttons. Only at the top right corner a little of the flowers and the glowing arch; everything else quiet and plain so that cards can lie over it.''')
io.open('icons.txt','w',encoding='utf-8').write('''Four tab icons for a phone app in the gold line style of the tab bar in the reference, on a fully transparent background, in one row with wide empty gaps, the same size, crisp clean edges, no glow, no shadow, no words, no frames around them. From the left: a house; a pinned vision board; a podcast microphone; a sprout with two leaves.''')
io.open('frame.txt','w',encoding='utf-8').write('''Two blank pieces for a phone app, one above the other, apart, on a fully transparent background, crisp clean edges, no outer glow, no drop shadow, seen exactly from the front, in the style of the reference. Top: the empty vision board alone: a golden frame around a plain burgundy velvet board, nothing pinned on it, upright, a little taller than wide. Bottom: a single round gold pin, seen from the front. No words, no letters.''')
