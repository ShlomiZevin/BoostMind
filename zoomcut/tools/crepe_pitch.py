"""CREPE - a neural pitch tracker (Kim et al. 2018), the best-tested for a clean sung voice (~96% vs ~75% for pYIN on
MIR-1K). The network below is torchcrepe's (MIT, github.com/maxrmorrison/torchcrepe), copied so the studio needs
torch only (torchcrepe itself pulls librosa + numba, which pin numpy). The weights come from torchcrepe's wheel on
PyPI into models/organ/ (git-ignored) the first time: ensure() does it on any computer.
  pitch(x16k, hop=160, model='full') -> (midi per hop, confidence 0..1)"""
import functools, glob, os, subprocess, sys, tempfile, zipfile
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(HERE, 'models', 'organ')

def ensure(model='full'):
    w = os.path.join(DIR, f'{model}.pth')
    if os.path.exists(w): return w
    os.makedirs(DIR, exist_ok=True)
    print('first time: fetching the CREPE weights (torchcrepe 0.0.24 from PyPI, 72 MB)...')
    tmp = tempfile.mkdtemp()
    subprocess.run([sys.executable, '-m', 'pip', 'download', 'torchcrepe==0.0.24', '--no-deps', '-q', '-d', tmp], check=True)
    whl = glob.glob(os.path.join(tmp, 'torchcrepe-*.whl'))[0]
    with zipfile.ZipFile(whl) as z:
        for m in ('full', 'tiny'):
            open(os.path.join(DIR, f'{m}.pth'), 'wb').write(z.read(f'torchcrepe/assets/{m}.pth'))
    return w

def _net(model):
    import torch, torch.nn.functional as F
    class Crepe(torch.nn.Module):
        def __init__(self):
            super().__init__()
            if model == 'full': ic, oc, self.inf = [1, 1024, 128, 128, 128, 256], [1024, 128, 128, 128, 256, 512], 2048
            else: ic, oc, self.inf = [1, 128, 16, 16, 16, 32], [128, 16, 16, 16, 32, 64], 256
            ks, st = [(512, 1)] + 5 * [(64, 1)], [(4, 1)] + 5 * [(1, 1)]
            bn = functools.partial(torch.nn.BatchNorm2d, eps=0.0010000000474974513, momentum=0.0)
            for i in range(6):
                setattr(self, f'conv{i + 1}', torch.nn.Conv2d(ic[i], oc[i], ks[i], st[i]))
                setattr(self, f'conv{i + 1}_BN', bn(oc[i]))
            self.classifier = torch.nn.Linear(self.inf, 360)
        def layer(self, x, i, pad=(0, 0, 31, 32)):
            x = F.relu(getattr(self, f'conv{i}')(F.pad(x, pad)))
            return F.max_pool2d(getattr(self, f'conv{i}_BN')(x), (2, 1), (2, 1))
        def forward(self, x):
            x = x[:, None, :, None]
            x = self.layer(x, 1, (0, 0, 254, 254))
            for i in range(2, 7): x = self.layer(x, i)
            return torch.sigmoid(self.classifier(x.permute(0, 2, 1, 3).reshape(-1, self.inf)))
    net = Crepe()
    net.load_state_dict(torch.load(ensure(model), map_location='cpu', weights_only=True))
    return net.eval()

def pitch(x, hop=160, model='full', batch=512):
    """x: mono float at 16 kHz. One value per hop (frame centred on i*hop)."""
    import torch
    torch.set_num_threads(max(2, (os.cpu_count() or 4) // 2))     # gentle - his PC blue-screens under full load
    net = _net(model)
    a = np.pad(x.astype(np.float32), 512)
    n = 1 + len(x) // hop
    idx = np.arange(1024)[None, :] + hop * np.arange(n)[:, None]
    idx = np.minimum(idx, len(a) - 1)
    probs = []
    with torch.no_grad():
        for i in range(0, n, batch):
            f = torch.from_numpy(a[idx[i:i + batch]])
            f = f - f.mean(1, keepdim=True)
            f = f / torch.clamp(f.std(1, keepdim=True), min=1e-10)
            probs.append(net(f).numpy())
    p = np.concatenate(probs)                                       # (n, 360)
    cents_of = 20 * np.arange(360) + 1997.3794084376191
    b = p.argmax(1)
    lo, hi = np.maximum(b - 4, 0), np.minimum(b + 5, 360)
    cents = np.array([np.dot(p[i, lo[i]:hi[i]], cents_of[lo[i]:hi[i]]) / max(p[i, lo[i]:hi[i]].sum(), 1e-9) for i in range(n)])
    hz = 10 * 2 ** (cents / 1200)
    return 69 + 12 * np.log2(hz / 440), p.max(1)
