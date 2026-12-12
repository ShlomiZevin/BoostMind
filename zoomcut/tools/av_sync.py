# Is the voice on the mouth in raw footage? (nahor-dubai, 2026-12-12: a Snapchat filter held the picture back, the voice came
# ~0.11 s BEFORE the lips in the files themselves - "the sound isn't synced at all".) Mouth opening (MediaPipe) against the
# voice's loudness in 2 s windows; only clear windows count. Healthy = the voice fits +40..+70 ms after the mouth (77 windows
# of his other takes: +60). A long way under that = the voice is early: play the picture from (60 - result) ms later in the take
# (every video item's `in` += that; from / dur, voices and subtitles stay).
#   .venv/Scripts/python.exe tools/av_sync.py <take.mov> [...]      (run in zoomcut/; first 25 s of each take)
import sys,tempfile,subprocess,cv2,numpy as np,mediapipe as mp,os,hashlib
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
S=os.path.join(tempfile.gettempdir(),'zc-av-sync'); os.makedirs(S,exist_ok=True)
def lips(f):
    c=f'{S}/'+hashlib.md5(f.encode()).hexdigest()[:10]+'.npz'
    if os.path.exists(c): z=np.load(c); return z['ts'],z['o']
    L=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='models/face_landmarker.task'),running_mode=V.RunningMode.VIDEO))
    ts=sorted(float(x.strip(',')) for x in subprocess.run(['ffprobe','-v','error','-read_intervals','%+25','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',f],capture_output=True,text=True).stdout.split() if x.strip(',') not in('','N/A'))
    cap=cv2.VideoCapture(f); o=[]
    for t in ts:
        ok,im=cap.read()
        if not ok: break
        im=cv2.resize(im,(540,int(im.shape[0]*540/im.shape[1])))
        r=L.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)),int(t*1000))
        if r.face_landmarks:
            q=r.face_landmarks[0];h,w=im.shape[:2]; d=lambda a,b:np.hypot((q[a].x-q[b].x)*w,(q[a].y-q[b].y)*h); o.append(d(13,14)/d(33,263))
        else:o.append(np.nan)
    ts=np.array(ts[:len(o)]);o=np.array(o);np.savez(c,ts=ts,o=o);return ts,o
LG=np.arange(-.2,.205,.01); ALL=[]
for f in sys.argv[1:]:
    ts,o=lips(f); ok=~np.isnan(o)
    if ok.sum()<100: print(os.path.basename(f)[:8],'no face');continue
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-t','26','-af','highpass=f=250,lowpass=f=3500','-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,'f4')
    cs=np.concatenate([[0],np.cumsum(x.astype('f8')**2)]);w=.02
    def en(t):
        i=np.clip(((t-w)*16000).astype(int),0,len(x));j=np.clip(((t+w)*16000).astype(int),0,len(x));return np.log10((cs[j]-cs[i])/(2*w*16000)+1e-5)
    g=np.arange(.4,min(ts[-1],len(x)/16000)-.4,1/30.); O=np.interp(g,ts[ok],o[ok]); O=np.sqrt(np.maximum(O,0))
    hp=lambda y:y-np.convolve(y,np.ones(21)/21,'same')
    O=hp(O); E=np.array([hp(en(g+l)) for l in LG]); W=60; R=[]
    for a in range(0,len(g)-W,W//4):
        if E[20][a:a+W].std()<.3: continue
        R.append([np.corrcoef(O[a:a+W],e[a:a+W])[0,1] for e in E])
    R=np.array(R); g=R[R.max(1)>.55]; g=g[(g.argmax(1)>1)&(g.argmax(1)<len(LG)-2)]
    if len(g):
        ALL.extend(g); M=g.mean(0); print(os.path.basename(f)[:8],len(g),'clear windows, mean best',int(round(LG[M.argmax()]*1000)),'ms r %.2f'%M.max(),' each',sorted(int(round(LG[r.argmax()]*1000)) for r in g))
    else: print(os.path.basename(f)[:8],'no clear window')
if not ALL: sys.exit('no clear window in any take - look at the lips by eye')
M=np.mean(ALL,0); best=int(round(LG[M.argmax()]*1000)); print('ALL',len(ALL),'windows: the voice fits',best,'ms after the mouth -','in sync' if best>=20 else f'EARLY: video items in += {(60-best)/1000:.2f}')
