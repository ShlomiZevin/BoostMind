"""safe_frame.py - a full-screen vertical video made SAFE for the socials' screens (his rule, hani-kitchen-chat 2026-12-17).

A video whose words fill the whole 1080x1920 frame (a chat, a screenshot, a document) loses its sides and its bottom under
the socials' own buttons, name and caption. This shrinks the video proportionally into the middle of the safe area, with
rounded corners and a soft shadow, over a STILL blurred frame of itself (the colours match by themselves; a moving blurred copy behind was "annoying - make
it fixed", his note) - like a story.

  python tools/safe_frame.py <in.mp4> <out.mp4> [--scale 0.8] [--top 190] [--bg-at <s>] [--still <t> <out.jpg>]

--scale  size of the video inside (0.8 = 864x1536 - 0.7 was "too careful"); --top = its top edge; --bg-at = the moment whose
frame becomes the background (default: the middle). Audio is copied as is.
"""
import argparse, os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920


def masks(w, h, r, d):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    m.save(os.path.join(d, 'mask.png'))
    s = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    x, y = (W - w) // 2, args.top
    ImageDraw.Draw(s).rounded_rectangle((x, y + 14, x + w, y + h + 14), r, fill=(0, 0, 0, 150))
    s.filter(ImageFilter.GaussianBlur(28)).save(os.path.join(d, 'shadow.png'))


ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--scale', type=float, default=0.8)
ap.add_argument('--top', type=int, default=190)
ap.add_argument('--bg-at', type=float)
ap.add_argument('--radius', type=int, default=36)
ap.add_argument('--still', nargs=2)
args = ap.parse_args()

w = round(W * args.scale / 2) * 2
h = round(H * args.scale / 2) * 2
x = (W - w) // 2
with tempfile.TemporaryDirectory() as d:
    masks(w, h, args.radius, d)
    at = args.bg_at
    if at is None:
        dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', args.src],
                                   capture_output=True, text=True).stdout.strip() or 0)
        at = dur / 2
    bgf = os.path.join(d, 'bg.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(at), '-i', args.src, '-frames:v', '1',
                    '-vf', f'scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},gblur=sigma=45,eq=brightness=-0.12:saturation=1.15', bgf], check=True)
    fc = (f"[3:v]format=rgba[bg];"
          f"[bg][2:v]overlay=0:0[bs];"
          f"[0:v]scale={w}:{h}:flags=lanczos,format=rgba[fg0];[1:v]format=gray[m];[fg0][m]alphamerge[fg];"
          f"[bs][fg]overlay={x}:{args.top}:format=auto,format=yuv420p[v]")
    common = ['ffmpeg', '-v', 'error', '-y', '-i', args.src, '-loop', '1', '-i', os.path.join(d, 'mask.png'),
              '-loop', '1', '-i', os.path.join(d, 'shadow.png'), '-loop', '1', '-i', bgf, '-filter_complex', fc, '-map', '[v]']
    if args.still:
        subprocess.run(common[:4] + ['-ss', args.still[0]] + common[4:] + ['-frames:v', '1', args.still[1]], check=True)
    else:
        subprocess.run(common + ['-map', '0:a?', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-c:a', 'copy',
                                 '-shortest', '-movflags', '+faststart', args.out], check=True)
print('ok', args.out if not args.still else args.still[1], f'{w}x{h} at x {x} y {args.top}')
