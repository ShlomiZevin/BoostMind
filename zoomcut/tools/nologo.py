"""Takes filmed with a Snapchat filter: the little ghost logo out (it sat on his headscarf and made a hole in the cut-out).
The logo = a see-through dark patch + a white line. Per pixel: seen = k * real + c, learned from all the takes; the patch is
undone by that sum, only the thin white line is painted in. Same frame times, same sound. 720x1280 takes; the project's takes then point at the clean copies (media/takes), words / timing unchanged.
.venv/Scripts/python.exe tools/nologo.py <in folder> <out folder> [--saved]
--saved = the logo as learned on nahor-dubai (tools/nologo.npz): for takes on a plain wall, where learning fails (the patch on a head comes out with scribbles - yuval-2)."""
import sys, glob, os, subprocess, cv2, numpy as np
src, out = sys.argv[1], sys.argv[2]; X0, Y0, X1, Y1 = 580, 320, 720, 450
def frames(f):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, '-map', '0:v:0', '-fps_mode', 'passthrough', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
    while (b := p.stdout.read(1280 * 720 * 3)) and len(b) == 1280 * 720 * 3: yield np.frombuffer(b, np.uint8).reshape(1280, 720, 3).copy()
files = sorted(glob.glob(src + '/*.mov')); hp, crops = [], []
for f in files:
    for n, im in enumerate(frames(f)):
        if n % 4 == 0:
            c = im[Y0:Y1, X0:X1]; g = c.astype(np.float32).mean(2); hp.append(g - cv2.GaussianBlur(g, (0, 0), 9)); crops.append(c)
line = np.median(hp, 0) > 18
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
cs = cv2.findContours(cv2.dilate(line.astype(np.uint8), el(5)), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
full = np.zeros(line.shape, np.uint8); cv2.drawContours(full, cs, -1, 255, -1); full = cv2.dilate(full, el(11))
A, B = [], []
for c in crops:
    ring = cv2.dilate(full, el(13)) & ~full
    if c[ring > 0].astype(np.float32).std(0).mean() < 9: A.append(cv2.inpaint(c, full, 3, cv2.INPAINT_TELEA).astype(np.float32).mean(2)); B.append(c.astype(np.float32).mean(2))
A, B = np.stack(A), np.stack(B); ma, mb = A.mean(0), B.mean(0)
k = ((A - ma) * (B - mb)).mean(0) / np.maximum(((A - ma) ** 2).mean(0), 1e-3); c0 = mb - k * ma
k[full == 0] = 1; c0[full == 0] = 0; print(len(A), 'calm frames; patch k', np.median(k[(full > 0) & (c0 < 15)]), 'span of background', A.min(), A.max())
hard = cv2.dilate(((c0 > 18) | line).astype(np.uint8) * 255, el(3))
if '--saved' in sys.argv: d = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nologo.npz')); k, c0, hard = d['k'].astype(np.float32), d['c'].astype(np.float32), d['hard']
for f in files:
    o = os.path.join(out, os.path.basename(f)); mask = np.zeros((1280, 720), np.uint8); mask[Y0:Y1, X0:X1] = hard
    tc = o + '.tc.txt'; ts = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.split()
    tb = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=time_base', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip().strip(',')
    ts = [int(t.strip(',')) for t in ts]; import av, fractions
    tb = fractions.Fraction(tb); oc = av.open(o + '.v.mp4', 'w'); st = oc.add_stream('libx264', rate=30); st.width, st.height, st.pix_fmt = 720, 1280, 'yuv420p'; st.options = {'crf': '13', 'preset': 'medium'}; st.time_base = tb; st.codec_context.time_base = tb
    n = 0
    for im, t in zip(frames(f), ts):
        z = im[Y0:Y1, X0:X1].astype(np.float32); z = (z - c0[..., None]) / np.maximum(k[..., None], .3); im[Y0:Y1, X0:X1] = np.clip(z, 0, 255).astype(np.uint8)
        p = im[Y0 - 10:Y1 + 10, X0 - 10:]; im[Y0 - 10:Y1 + 10, X0 - 10:] = cv2.inpaint(p.copy(), mask[Y0 - 10:Y1 + 10, X0 - 10:], 4, cv2.INPAINT_TELEA)
        v = av.VideoFrame.from_ndarray(im, 'bgr24'); v.pts = t; v.time_base = tb; n += 1
        for q in st.encode(v): oc.mux(q)
    for q in st.encode(): oc.mux(q)
    oc.close()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', o + '.v.mp4', '-i', f, '-map', '0:v', '-map', '1:a', '-c', 'copy', o], check=True); os.remove(o + '.v.mp4'); print(os.path.basename(f)[:8], n, len(ts))
