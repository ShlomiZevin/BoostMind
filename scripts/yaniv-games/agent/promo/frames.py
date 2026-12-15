# rec/ (screencast frames + their times + the sound log) -> gameplay.mp4 (steady 30 fps) + gameplay-sfx.wav (the game's sounds at their moments)
import json, os, subprocess, shutil
D = os.path.dirname(os.path.abspath(__file__)).replace('\\', '/'); R = D + '/rec'
G = D + '/../../../../public/yaniv-games/agent/assets'
t = json.load(open(R + '/times.json')); snd = json.load(open(R + '/sounds.json'))
T = t[-1]; n = int(T * 30); seq = R + '/seq'; shutil.rmtree(seq, True); os.makedirs(seq)
j = 0
for k in range(n):
    s = k / 30
    while j + 1 < len(t) and t[j + 1] <= s: j += 1
    os.link(f'{R}/f{j:05d}.jpg', f'{seq}/s{k:05d}.jpg')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', seq + '/s%05d.jpg', '-vf', 'scale=780:-2', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', D + '/gameplay.mp4'], check=True)
ins, flt = [], []
for i, (at, name, vol) in enumerate(s for s in snd if s[0] >= 0 and s[1] != 'music'):
    f = f'{G}/voice/{name[2:]}.mp3' if name.startswith('v:') else f'{G}/sfx/{name}.mp3'
    ins += ['-i', f]; flt.append(f'[{len(ins)//2 - 1}:a]volume={vol},adelay={int(at*1000)}:all=1[a{i}]')
k = len(flt)
fc = ';'.join(flt) + ';' + ''.join(f'[a{i}]' for i in range(k)) + f'amix=inputs={k}:normalize=0,apad,atrim=0:{T:.3f}[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fc, '-map', '[o]', '-ar', '48000', '-ac', '2', D + '/gameplay-sfx.wav'], check=True)
print('frames', n, 'secs', round(T, 2), 'sounds', k, [s[1] for s in snd])
