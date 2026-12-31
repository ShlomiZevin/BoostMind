// Mark exactly (his ask, 2026-12-31, from rosenblum-leak: "a modal to mark an exact point on a video - several points, a
// start point, an end point; one point alone = a reference point"). A note sits on a frame (33 ms); a word's end on fast
// speech is a matter of 10-50 ms, so a session kept guessing the edge. Here he marks it to the millisecond BY EAR:
//   - a wave line per sound layer around the moment (the voice and the echo apart), zoomable
//   - click = a point, drag = move it, arrows = 10 ms, Shift+arrows = one frame, Delete = remove
//   - play UP TO the point (how a word's end is found), from it, start to end, loop, half speed (pitch kept)
// The points live on the note: note.points [{t, role: 'start' | 'end' | 'ref', label?}], t = timeline seconds with
// decimals (frames / fps, NOT rounded to a frame). at / end stay for the ruler. tools/notes.mjs prints every point with
// the exact source second of every sound / picture item under it.
//
// The sound here is mixed in the browser from the same files the live player plays (each layer's prepared source, the
// clip's in / rate / gain, the layer's volume) in TIMELINE time, then played as a short WAV at the project's speed with
// its pitch kept - so "up to the point" stops EXACTLY on it (the file ends there), not on a timer.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { perSecOf } from '../../src/layers/clock.js';
import type { Note } from './Notes';

export type Point = { t: number; role: 'start' | 'end' | 'ref'; label?: string };
export const pointsOf = (n: Note | null | undefined): Point[] => (Array.isArray((n as any)?.points) ? (n as any).points : []);
/** "0:12.345" - as he sees it (at the project's speed) */
export const fmtMs = (s: number) => { const ms = Math.round(Math.max(0, s) * 1000); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
const ROLE_WORD = { start: 'Start', end: 'End', ref: 'Point' } as const;
const SR = 24000;  // (enough for speech and its edges; half the memory of 48k)

// ---- the sound: decoded files (shared while the window is open) and the mix of a stretch ----
let ctx: AudioContext | null = null;
const decoded = new Map<string, Promise<AudioBuffer | null>>();
const decode = (u: string) => {
  if (!decoded.has(u)) decoded.set(u, fetch(u).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((a) => (ctx ||= new AudioContext()).decodeAudioData(a)).catch(() => { decoded.delete(u); return null; }));
  return decoded.get(u)!;
};
/** the file a layer plays an asset from - AudioTrack.srcOf (the cleaned copy, the older baked one, the take's own sound) */
const srcOf = (urls: Record<string, string>, layer: any, asset: string, c: string) =>
  urls[`${layer.id}|${asset}|${c}`] || urls[`${layer.id}|${asset}`] || urls[`${asset}:audio`] || urls[asset] || '';
const soundLayers = (project: any) => (project.layers || []).filter((l: any) => l.kind === 'audio' && !l.hidden && !l.muted);

// ---- the picture: a film strip of what is on screen (his note, 2026-12-31: "not always sound - sometimes by the video,
// sometimes both"). The top visible video item at each moment, its frame drawn from the same file the viewer plays ----
const thumbs = new Map<string, string>();  // url|source second (to 1/100) -> a small jpeg
const videoAt = (project: any, urls: Record<string, string>, t: number) => {
  const fps = project.canvas.fps || 30, f = t * fps;
  for (const l of [...(project.layers || [])].reverse()) {
    if (l.kind !== 'video' || l.hidden) continue;
    const it = (l.items || []).find((i: any) => !i.hidden && i.asset && i.from <= f && i.from + i.dur > f);
    const url = it && (urls[`${it.asset}:preview`] || urls[it.asset]);
    if (url) return { url, s: Math.max(0, (it.in ?? 0) + (t - it.from / fps) * perSecOf(project, l, it)) };
  }
  return null;
};
let grabber: { v: HTMLVideoElement; url: string } | null = null;
let grabQ: Promise<any> = Promise.resolve();
const grab = (url: string, s: number, h: number): Promise<string> => (grabQ = grabQ.then(() => new Promise<string>((ok) => {
  const k = `${url}|${s.toFixed(2)}`;
  if (thumbs.has(k)) return ok(thumbs.get(k)!);
  if (!grabber || grabber.url !== url) { const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = url; grabber = { v, url }; }
  const v = grabber.v; let done = false;
  const fin = (img: string) => { if (done) return; done = true; v.onseeked = null; if (img) thumbs.set(k, img); ok(img); };
  v.onseeked = () => { try { const c = document.createElement('canvas'); c.height = h * 2; c.width = Math.round((h * 2 * (v.videoWidth || 9)) / (v.videoHeight || 16)); c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height); fin(c.toDataURL('image/jpeg', 0.7)); } catch { fin(''); } };
  setTimeout(() => fin(''), 4000);
  const go = () => { v.currentTime = Math.min(s, Math.max(0, (v.duration || s + 1) - 0.05)); };
  if (v.readyState >= 1) go(); else v.onloadedmetadata = go;
})));

type Mix = { a: number; b: number; lanes: { id: string; name: string; data: Float32Array }[]; mix: Float32Array };
async function mixOf(project: any, urls: Record<string, string>, a: number, b: number): Promise<Mix> {
  const fps = project.canvas.fps || 30, speed = +project.speed || 1, len = Math.max(1, Math.ceil((b - a) * SR));
  const lanes: Mix['lanes'] = [];
  for (const l of soundLayers(project)) {
    const its = (l.items || []).filter((it: any) => !it.hidden && it.asset && it.from / fps < b && (it.from + it.dur) / fps > a);
    if (!its.length) continue;
    const off = new OfflineAudioContext(1, len, SR);
    let any = false;
    for (const it of its) {
      const buf = await decode(srcOf(urls, l, it.asset, it.clean ?? l.props?.clean ?? 'off'));
      if (!buf) continue;
      const ps = perSecOf(project, l, it),  // (seconds of the source per timeline second - clock.js, as AudioTrack plays)
         s0 = Math.max(a, it.from / fps), s1 = Math.min(b, (it.from + it.dur) / fps);
      const at = (it.in ?? 0) + (s0 - it.from / fps) * ps;
      if (s1 <= s0 || at >= buf.duration) continue;
      const src = off.createBufferSource(), g = off.createGain();
      src.buffer = buf; src.playbackRate.value = ps;
      g.gain.value = (it.gain ?? 1) * Math.max(0, l.props?.volume ?? 1);
      src.connect(g).connect(off.destination);
      src.start(s0 - a, Math.max(0, at), (s1 - s0) * ps);
      any = true;
    }
    if (!any) continue;
    const data = (await off.startRendering()).getChannelData(0);
    let pk = 0; for (let i = 0; i < len; i += 4) pk = Math.max(pk, Math.abs(data[i]));
    if (pk > 0.002) lanes.push({ id: l.id, name: l.name || l.id, data });  // (a layer silent through all of it: no line)
  }
  const mix = new Float32Array(len);
  for (const ln of lanes) for (let i = 0; i < len; i++) mix[i] += ln.data[i];
  return { a, b, lanes, mix };
}
/** a stretch of the mix as a WAV file (16-bit) */
function wavOf(x: Float32Array) {
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  return URL.createObjectURL(new Blob([v], { type: 'audio/wav' }));
}
/** roles by count: one point = a reference point; two = start and end (in time order); more = each keeps its own */
const autoRoles = (ps: Point[]): Point[] => {
  const s = ps.slice().sort((x, y) => x.t - y.t);
  if (s.length === 1) return [{ ...s[0], role: 'ref' }];
  if (s.length === 2) return [{ ...s[0], role: 'start' }, { ...s[1], role: 'end' }];
  return s;
};

export function MarkExact({ note, isNew, project, urls, onSave, onClose, onSeek }: {
  note: Note; isNew: boolean; project: any; urls: Record<string, string>;
  onSave: (n: Note) => void; onClose: () => void; onSeek: (frame: number) => void;
}) {
  const fps = project.canvas.fps || 30, speed = +project.speed || 1, total = (project.duration || 1) / fps;
  const [pts, setPts] = useState<Point[]>(() => pointsOf(note).slice().sort((x, y) => x.t - y.t));
  const [words, setWords] = useState(note.text || '');
  const [sel, setSel] = useState<number>(pts.length ? 0 : -1);
  const center = pts.length ? (pts[0].t + pts[pts.length - 1].t) / 2 : (note.end != null ? (note.at + note.end) / 2 : note.at) / fps;
  const [win, setWin] = useState(() => { const span = Math.max(2.4, pts.length > 1 ? (pts[pts.length - 1].t - pts[0].t) * 1.6 : 0); const a = Math.max(0, center - span / 2); return { a, b: Math.min(total, a + span) }; });
  const [mix, setMix] = useState<Mix | null>(null);
  const [loading, setLoading] = useState(true);
  const [half, setHalf] = useState(false), [loop, setLoop] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);  // (the mouse over the window: the big viewer shows that frame)
  const audio = useRef<HTMLAudioElement | null>(null), raf = useRef(0);
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(800);

  // the mix: the window and 3 s either side (so "up to the point" can start before the window), again when the window leaves it
  useEffect(() => {
    if (mix && win.a >= mix.a && win.b <= mix.b) return;
    let live = true; setLoading(true);
    mixOf(project, urls, Math.max(0, win.a - 3), Math.min(total, win.b + 3)).then((m) => { if (live) { setMix(m); setLoading(false); } });
    return () => { live = false; };
  }, [win.a, win.b]);
  useEffect(() => { const ro = new ResizeObserver(() => setW(box.current?.clientWidth || 800)); if (box.current) ro.observe(box.current); return () => ro.disconnect(); }, []);
  useEffect(() => () => stop(), []);

  const LANE_X = 120;  // (the lanes' names on the left)
  const ww = Math.max(100, w - LANE_X);
  const xOf = (t: number) => LANE_X + ((t - win.a) / (win.b - win.a)) * ww;
  const tOf = (x: number) => win.a + ((x - LANE_X) / ww) * (win.b - win.a);

  // ---- listening ----
  function stop() { cancelAnimationFrame(raf.current); if (audio.current) { audio.current.pause(); URL.revokeObjectURL(audio.current.src); audio.current = null; } setCursor(null); }
  const play = (t0: number, t1: number) => {
    stop();
    if (!mix) return;
    t0 = Math.max(mix.a, t0); t1 = Math.min(mix.b, t1);
    if (t1 - t0 < 0.02) return;
    const el = new Audio(wavOf(mix.mix.subarray(Math.round((t0 - mix.a) * SR), Math.round((t1 - mix.a) * SR))));
    (el as any).preservesPitch = true; el.playbackRate = speed * (half ? 0.5 : 1); el.loop = loop;
    audio.current = el;
    const tick = () => { if (audio.current !== el) return; setCursor(t0 + el.currentTime); raf.current = requestAnimationFrame(tick); };
    el.onended = () => { if (audio.current === el) stop(); };
    el.play().then(tick).catch(stop);
  };
  const cur = sel >= 0 ? pts[sel] : null;
  const startPt = pts.find((p) => p.role === 'start'), endPt = pts.find((p) => p.role === 'end');
  const upTo = (t: number) => play(t - 1.5 * (half ? 0.6 : 1) * speed, t);
  const fromPt = (t: number) => play(t, t + 1.5 * speed);
  const whole = () => (startPt && endPt ? play(startPt.t, endPt.t) : play(win.a, win.b));

  // ---- points ----
  const show = (t: number) => onSeek(Math.min(Math.round(total * fps) - 1, Math.floor(t * fps + 1e-6)));  // (the picture of that moment, in the big viewer)
  // (one or two points: their roles follow the order - autoRoles; three or more keep their own)
  const settle = (n: Point[]) => (n.length <= 2 ? autoRoles(n) : n.slice().sort((x, y) => x.t - y.t));
  const add = (t: number) => {
    t = +Math.max(0, Math.min(total, t)).toFixed(4);
    const n = settle([...pts, { t, role: 'ref' }]);
    setPts(n); setSel(n.findIndex((q) => q.t === t)); show(t);
  };
  const move = (i: number, t: number) => {
    t = +Math.max(0, Math.min(total, t)).toFixed(4);
    const n = settle(pts.map((q, k) => (k === i ? { ...q, t } : q)));
    setPts(n); setSel(n.findIndex((q) => q.t === t)); show(t);
  };
  const del = (i: number) => { setPts(settle(pts.filter((_, k) => k !== i))); setSel(-1); };

  const down = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const r = box.current!.getBoundingClientRect(), x = e.clientX - r.left;
    if (x < LANE_X) return;
    const hit = pts.findIndex((p) => Math.abs(xOf(p.t) - x) <= 6);
    if (hit < 0) { add(tOf(x)); return; }
    setSel(hit); show(pts[hit].t);
    const x0 = e.clientX, t0 = pts[hit].t, per = (win.b - win.a) / ww;
    let i = hit;
    const mv = (m: MouseEvent) => {
      const t = +Math.max(0, Math.min(total, t0 + (m.clientX - x0) * per)).toFixed(4);
      setPts((ps) => { const n = settle(ps.map((q, k) => (k === i ? { ...q, t } : q))); i = n.findIndex((q) => q.t === t); setSel(i); return n; });
      show(t);
    };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up);
  };
  const zoom = (k: number, at = (win.a + win.b) / 2) => {
    const span = Math.max(0.3, Math.min(12, (win.b - win.a) * k)), f = (at - win.a) / (win.b - win.a);
    let a = at - span * f; a = Math.max(0, Math.min(total - span, a));
    setWin({ a, b: Math.min(total, a + span) });
  };
  const pan = (k: number) => { const span = win.b - win.a; const a = Math.max(0, Math.min(total - span, win.a + span * k)); setWin({ a, b: a + span }); };
  const wheel = (e: React.WheelEvent) => {
    const r = box.current!.getBoundingClientRect();
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) pan((e.deltaX || e.deltaY) > 0 ? 0.15 : -0.15);
    else zoom(e.deltaY > 0 ? 1.25 : 0.8, tOf(e.clientX - r.left));
  };

  // ---- save / close ----
  const result = (): Note => {
    const s = pts.slice().sort((x, y) => x.t - y.t);
    if (!s.length) { const { points, ...rest } = note as any; return { ...rest, text: words.trim() || note.text }; }
    const at = Math.floor(s[0].t * fps + 1e-6), last = s[s.length - 1];
    const auto = s.map((p) => `${ROLE_WORD[p.role]}${p.label ? ` (${p.label})` : ''} ${fmtMs(p.t / speed)}`).join(', ');
    return { ...note, at, ...(s.length > 1 ? { end: Math.max(at + 1, Math.ceil(last.t * fps - 1e-6)) } : { end: undefined }),
      text: words.trim() || `Exact points: ${auto}`, points: s.map((p) => ({ t: p.t, role: p.role, ...(p.label?.trim() ? { label: p.label.trim() } : {}) })) } as any;
  };
  const changed = JSON.stringify(pts) !== JSON.stringify(pointsOf(note).slice().sort((x, y) => x.t - y.t)) || words.trim() !== (note.text || '').trim();
  const save = () => { stop(); if (pts.length || words.trim()) onSave(result()); onClose(); };
  const close = () => { stop(); if (changed && (pts.length || words.trim())) onSave(result()); onClose(); };  // (closing keeps what he marked, as the note window does)

  const keys = (e: React.KeyboardEvent) => {
    const typing = (e.target as HTMLElement).matches('input, textarea');
    e.stopPropagation();  // (the editor's own keys stay out - Space, arrows, Delete)
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save(); return; }
    if (typing) return;
    if (e.key === ' ') { e.preventDefault(); if (audio.current) stop(); else if (cur) (e.shiftKey ? fromPt(cur.t) : upTo(cur.t)); else whole(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && cur) { e.preventDefault(); const d = (e.shiftKey ? 1 / fps : 0.01 * speed) * (e.key === 'ArrowLeft' ? -1 : 1); move(sel, cur.t + d); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && cur) { e.preventDefault(); del(sel); }
    else if (e.key === 'Tab' && pts.length) { e.preventDefault(); const i = (sel + (e.shiftKey ? -1 : 1) + pts.length) % pts.length; setSel(i); show(pts[i].t); }
  };

  // ---- drawing ----
  // the lines: only the layers heard in what the window shows (an effect a second later: no empty line)
  const lanes = useMemo(() => (mix?.lanes || []).filter((ln) => {
    let pk = 0; for (let i = Math.max(0, Math.round((win.a - mix!.a) * SR)), e = Math.min(ln.data.length, Math.round((win.b - mix!.a) * SR)); i < e; i += 4) pk = Math.max(pk, Math.abs(ln.data[i]));
    return pk > 0.002;
  }), [mix, win.a, win.b]);
  const pic = useMemo(() => !!videoAt(project, urls, (win.a + win.b) / 2) || !!videoAt(project, urls, win.a), [win.a, win.b]);
  const STRIP = pic ? 72 : 0, LANE_H = lanes.length > 3 ? 46 : 64, AXIS = 22 + STRIP, H = AXIS + Math.max(1, lanes.length) * LANE_H;
  // the film strip: a frame every thumb's width, at its moment (the frame's left edge = its time)
  const [strip, setStrip] = useState<{ x: number; w: number; src: string }[]>([]);
  useEffect(() => {
    if (!pic) { setStrip([]); return; }
    let live = true;
    const tw = Math.round((STRIP - 6) * 9 / 16), n = Math.max(1, Math.ceil(ww / tw));
    setStrip(Array.from({ length: n }, (_, i) => ({ x: LANE_X + i * tw, w: tw, src: '' })));
    (async () => { for (let i = 0; i < n && live; i++) {
      const at = videoAt(project, urls, win.a + ((i * tw) / ww) * (win.b - win.a));
      if (!at) continue;
      const src = await grab(at.url, at.s, STRIP - 6);
      if (live && src) setStrip((l) => l.map((x, k) => (k === i ? { ...x, src } : x)));
    } })();
    return () => { live = false; };
  }, [pic, win.a, win.b, ww]);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const dpr = devicePixelRatio || 1; c.width = w * dpr; c.height = H * dpr;
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
    if (!mix) return;
    const css = getComputedStyle(c), line = css.getPropertyValue('--edge').trim() || '#333', dim = css.getPropertyValue('--faint').trim() || '#777';
    // the time axis, as he sees it (at the project's speed): a tick a step that leaves ~90 px between labels
    const span = (win.b - win.a) / speed, steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5], st = steps.find((s) => (s / span) * ww >= 90) || 5;
    g.font = '11px system-ui'; g.fillStyle = dim; g.strokeStyle = line;
    for (let s = Math.ceil(win.a / speed / st) * st; s <= win.b / speed; s += st) {
      const x = xOf(s * speed); g.fillRect(x, 16, 1, 6); g.fillText(s < 60 ? s.toFixed(st < 0.1 ? 3 : st < 1 ? 2 : 1) : fmtMs(s), x + 3, 12);
      g.globalAlpha = 0.25; g.fillRect(x, AXIS - STRIP, 1, H - AXIS + STRIP); g.globalAlpha = 1;
    }
    lanes.forEach((ln, k) => {
      const y0 = AXIS + k * LANE_H, mid = y0 + LANE_H / 2;
      g.fillStyle = line; g.fillRect(0, y0, w, 1);
      g.fillStyle = dim; g.fillText(ln.name.slice(0, 16), 8, mid + 4);
      let peak = 1e-4; for (let i = Math.round((win.a - mix.a) * SR), e = Math.round((win.b - mix.a) * SR); i < e; i++) peak = Math.max(peak, Math.abs(ln.data[i] || 0));
      const scale = (LANE_H / 2 - 4) / Math.min(1, peak * 1.05);
      g.fillStyle = k % 2 ? '#e0a95a' : '#6fb3e0';
      for (let x = 0; x < ww; x++) {
        const i0 = Math.round((win.a + (x / ww) * (win.b - win.a) - mix.a) * SR), i1 = Math.max(i0 + 1, Math.round((win.a + ((x + 1) / ww) * (win.b - win.a) - mix.a) * SR));
        let lo = 0, hi = 0; for (let i = i0; i < i1; i++) { const v = ln.data[i] || 0; if (v < lo) lo = v; if (v > hi) hi = v; }
        g.fillRect(LANE_X + x, mid - hi * scale, 1, Math.max(1, (hi - lo) * scale));
      }
    });
  }, [mix, lanes, win.a, win.b, w, H, STRIP]);

  const shown = useMemo(() => pts.map((p, i) => ({ p, i, x: xOf(p.t) })).filter((o) => o.x >= LANE_X - 1 && o.x <= w + 1), [pts, win.a, win.b, w]);
  const dur = startPt && endPt ? (endPt.t - startPt.t) / speed : null;
  const btn = (label: string, title: string, on: () => void, dis = false, act = false) =>
    <button className={`btn ${act ? 'primary' : 'ghost'}`} title={title} disabled={dis} onClick={on}>{label}</button>;

  return createPortal(
    <div className="mx-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="mx" onKeyDown={keys} tabIndex={-1} ref={(el) => { if (el && !el.contains(document.activeElement)) el.focus(); }}>
        <div className="mx-h">
          <b>Mark exactly</b>
          <span className="mx-sub">{isNew ? 'a new note' : 'on this note'} · move over it = that moment's picture in the viewer · click = a point (by picture, by sound or both) · one point = a reference point, two = start and end</span>
          <div className="grow" />
          <button className="btn ghost icon" title="Close (Esc) - what you marked is kept" onClick={close}>✕</button>
        </div>
        <div className="mx-tools">
          {btn('◀', 'Earlier (Shift+wheel)', () => pan(-0.4))}{btn('▶', 'Later (Shift+wheel)', () => pan(0.4))}
          {btn('−', 'Zoom out (wheel)', () => zoom(1.5))}{btn('+', 'Zoom in (wheel)', () => zoom(1 / 1.5, cur?.t))}
          <span className="mx-win">{fmtMs(win.a / speed)} – {fmtMs(win.b / speed)}</span>
          <div className="grow" />
          {btn('▶| Up to the point', 'Play the second and a half before the chosen point, stopping exactly on it (Space)', () => cur && upTo(cur.t), !cur || !mix)}
          {btn('|▶ From the point', 'Play from the chosen point on (Shift+Space)', () => cur && fromPt(cur.t), !cur || !mix)}
          {btn(startPt && endPt ? '▶ Start to end' : '▶ All shown', startPt && endPt ? 'Play from the start point to the end point' : 'Play what the window shows', whole, !mix)}
          {btn('■', 'Stop (Space)', stop, cursor == null)}
          <label className="mx-tg" title="Play again and again"><input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop</label>
          <label className="mx-tg" title="Half speed, the pitch kept"><input type="checkbox" checked={half} onChange={(e) => setHalf(e.target.checked)} /> ½ speed</label>
        </div>
        <div className="mx-wave" ref={box} onMouseDown={down} onWheel={wheel} style={{ height: H }}
          onMouseMove={(e) => { if (e.buttons) return; const x = e.clientX - box.current!.getBoundingClientRect().left; if (x >= LANE_X) { setHover(tOf(x)); show(tOf(x)); } }}
          onMouseLeave={() => { setHover(null); if (cur) show(cur.t); }}>
          <canvas ref={canvas} style={{ width: '100%', height: H }} />
          {pic && <div className="mx-strip" style={{ top: 22, height: STRIP - 2 }}><span>Picture</span>
            {strip.map((s, i) => <div key={i} style={{ left: s.x, width: s.w }}>{s.src && <img src={s.src} alt="" />}</div>)}</div>}
          {loading && <div className="mx-load">{mix ? 'Loading…' : 'Loading the sound…'}</div>}
          {!loading && !lanes.length && <div className="mx-load">No sound here - ◀ ▶ or zoom out</div>}
          {shown.map(({ p, i, x }) => <div key={i} className={`mx-pt ${p.role} ${i === sel ? 'on' : ''}`} style={{ left: x }}>
            <span>{ROLE_WORD[p.role]}{p.label ? ` · ${p.label}` : ''}</span></div>)}
          {cursor != null && <div className="mx-cur" style={{ left: xOf(cursor) }} />}
          {hover != null && cursor == null && <div className="mx-hov" style={{ left: xOf(hover) }}><span>{fmtMs(hover / speed)}</span></div>}
        </div>
        <div className="mx-foot">
          <div className="mx-list">
            {!pts.length && <div className="help" style={{ margin: 0 }}>Click on the wave where the moment is. Then ← → move it by 10 ms (Shift: a frame), Space plays up to it, Delete removes it, Tab goes to the next point.</div>}
            {pts.map((p, i) => <div key={i} className={`mx-row ${i === sel ? 'on' : ''}`} onClick={() => { setSel(i); show(p.t); }}>
              <i className={`mx-dot ${p.role}`} />
              <select className="field" style={{ width: 82, flex: "none" }} value={p.role} onClick={(e) => e.stopPropagation()} onChange={(e) => setPts(pts.map((q, k) => (k === i ? { ...q, role: e.target.value as Point['role'] } : q)))}>
                <option value="start">Start</option><option value="end">End</option><option value="ref">Point</option></select>
              <span className="mx-t">{fmtMs(p.t / speed)}</span>
              <input className="field" dir="auto" placeholder="label (optional) - e.g. end of ההכרה" value={p.label || ''} onClick={(e) => e.stopPropagation()}
                onChange={(e) => setPts(pts.map((q, k) => (k === i ? { ...q, label: e.target.value } : q)))} />
              <button className="btn ghost icon" title="Remove (Delete)" onClick={(e) => { e.stopPropagation(); del(i); }}>✕</button>
            </div>)}
            {dur != null && <div className="mx-dur">Start to end: {dur.toFixed(3)} s</div>}
          </div>
          <div className="mx-words">
            <textarea className="field" dir="auto" rows={3} value={words} onChange={(e) => setWords(e.target.value)} placeholder="What to do here (optional) - Ctrl+Enter saves" />
            <div className="mx-acts"><div className="grow" />
              <button className="btn ghost" onClick={() => { stop(); onClose(); }}>Cancel</button>
              <button className="btn primary" disabled={!pts.length && !words.trim()} onClick={save}>Save</button></div>
          </div>
        </div>
      </div>
    </div>, document.body);
}
