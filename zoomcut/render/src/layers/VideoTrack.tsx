// A video layer in the EDITOR, played the way the editor needs it: seamless cuts and every edit live.
// Not one <OffthreadVideo> per item (every cut would mount and seek a new element - an empty or old frame at each
// cut): each asset gets two persistent <video> copies (clock.js decides which plays which item), kept on screen and
// hidden by opacity (never unmounted / visibility:hidden - Chrome drops a hidden video's frame), the next item's copy
// waits already seeked, and a copy is shown only once its frame is decoded - till then the last frame holds.
// The copies follow the Player's frame: playing = they play (corrected when they drift), paused / a jump = an exact
// seek. Every asset is downloaded once into memory (ui/preload.ts) - no empty frame where the browser hadn't fetched.
// The export never uses this (its videos go through ffmpeg); a still rendered by Remotion gets OffthreadVideo.
import React, { useEffect, useMemo, useRef } from 'react';
import { Img, OffthreadVideo, Sequence, getRemotionEnvironment, staticFile, useCurrentFrame } from 'remotion';
import { fitBox, backdropBox, itemOpacity } from './geometry.js';
import { partsOf, activeAt, activeParts, nextUses, copiesOf, srcAt } from './clock.js';
import { usePreloaded } from '../../ui/preload';
import type { LayersProps } from '../Layers';

// the look: CSS saturate / contrast / brightness, then (warm, smooth) an SVG filter - the one-camera engine's own
// matrix and soft focus (lesson.py look_matrix / look_soft; the export: pipeline/look.py)
const lookId = (l?: any) => (l && (l.warm || l.smooth) ? `lk_${String(+(l.warm || 0)).replace(/\W/g, '_')}_${String(+(l.smooth || 0)).replace(/\W/g, '_')}` : '');
const lookFilter = (l?: any) => {
  if (!l || !Object.keys(l).length) return undefined;
  const k = lookId(l);
  return `saturate(${l.saturate ?? 1}) contrast(${l.contrast ?? 1}) brightness(${l.brightness ?? 1})${k ? ` url(#${k})` : ''}`;
};
/** The SVG filters the looks of these items need (warm = R/G/B gains, smooth = a soft focus mixed in). */
const LookDefs: React.FC<{ looks: any[] }> = ({ looks }) => {
  const uniq = [...new Map(looks.filter((l) => lookId(l)).map((l) => [lookId(l), l])).values()];
  if (!uniq.length) return null;
  return <svg width="0" height="0" style={{ position: 'absolute' }}>{uniq.map((l) => {
    const w = +(l.warm || 0), sm = +(l.smooth || 0), sigma = 4 * sm, amt = 0.65 * sm;
    return <filter key={lookId(l)} id={lookId(l)} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
      <feColorMatrix in="SourceGraphic" type="matrix" values={`${1 + w} 0 0 0 0 0 ${1 + w / 3} 0 0 0 0 0 ${1 - w} 0 0 0 0 0 1 0`} result="c" />
      <feGaussianBlur in="c" stdDeviation={sigma} result="b" />
      <feComposite in="b" in2="c" operator="arithmetic" k1={0} k2={amt} k3={1 - amt} k4={0} result="mix" />
      <feComposite in="mix" in2="SourceAlpha" operator="in" />
    </filter>;
  })}</svg>;
};
const isCut = (key: string) => /:(eyes_|face_)?fg$/.test(key);
// mirror (props.mirror - a book he holds up reads right): the take's picture flips left <-> right and so does its
// framing, so he stays where he is on screen; the set behind him and every text never flip. The export does the same
// (export_layers: hflip + the mirrored crop)
const FLIP = { transform: 'scaleX(-1)' } as const;
const mirrored = (b: any, box: any, props: any) => (props.mirror ? { ...b, left: box.w - b.left - b.width } : b);
// the cut-out, LIVE (the take files carry his matte as it is): matte_cut = the halo threshold, a' = (a - c) / (255 - c)
// (pipeline/cutout.py applies the same curve in the export); keep.below = the desk's band of the take kept in front
// (+ the asset's still mask of the objects on it); the side fade when his picture doesn't reach the frame's edges
const MatteDefs: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const u = [...new Set(cuts.filter((c) => c > 0 && c < 255))];
  if (!u.length) return null;
  return <svg width="0" height="0" style={{ position: 'absolute' }}>{u.map((c) => (
    <filter key={c} id={`mc_${c}`} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
      <feComponentTransfer><feFuncA type="linear" slope={255 / (255 - c)} intercept={-c / (255 - c)} /></feComponentTransfer>
    </filter>))}</svg>;
};
// (a LUMINANCE mask: the still mask is a grey PNG with no alpha - white = kept, as lesson.py keep_png writes it; read by
// alpha it was all opaque. The band's gradient goes black -> white to match)
const keepMask = (below: number | undefined, still: string) => {
  const parts = [below != null && below < 1 ? `linear-gradient(to bottom, black ${(below * 100).toFixed(2)}%, white ${(below * 100).toFixed(2)}%)` : '',
    still ? `url("${still}")` : ''].filter(Boolean);
  return parts.length ? { maskImage: parts.join(', '), WebkitMaskImage: parts.join(', '), maskMode: 'luminance', maskSize: '100% 100%', WebkitMaskSize: '100% 100%',
    maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskComposite: 'add', WebkitMaskComposite: 'source-over' } as React.CSSProperties : null;
};
const RAMP = 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)';

// Rows waiting at a cut (2026-11-09, dialogue - one video row per character): at a strip cut the outgoing row has
// nothing active, the incoming row may need a moment for its first frame. One row used to keep its last frame by
// itself; across rows the outgoing one hid at once and the picture showed only the background. Now a row that just
// went out keeps its last frame (a few frames at most) while another row is still waiting for its first one.
const WAITING = new Set<string>(), WAKE = new Set<() => void>();
const setWaiting = (id: string, on: boolean) => {
  if (on === WAITING.has(id)) return;
  if (on) WAITING.add(id); else WAITING.delete(id);
  queueMicrotask(() => { for (const w of WAKE) w(); });  // (after this row's own look - never inside it)
};
const HOLD_MAX = 12;  // frames a row keeps its last frame for another (then it goes - never a stuck picture)
const PRE = 8;        // frames before its cut a waiting copy starts playing (hidden), so it comes in already running
// drift while playing: within 2 frames nothing; a little off = the copy runs a little faster / slower until it is back
// (a seek is a visible jump); past 0.5 s (a jump, a slow page) it seeks. Two limits (2026-11-10, rosenblum-1-v3 at
// 1.4x: a frozen picture with the sound running, the last short pieces wrong): the speed-up stays within 25% (at a fast
// project speed 1.5x of it asked the PC to decode a cut-out at 2.1x - it fell further behind), and a piece that can't be
// caught up before it ends (a short one, near its end) seeks - catching up 0.25 s a second, a lag over a quarter of
// what's left of it never closes
const DEAD = 2, JUMP = 0.5, CATCH = 0.25;
// A seek that never ends (2026-11-10, rosenblum-1-v3: a seek to 179.43 s of the take's VP9-alpha cut-out never fired
// 'seeked' in Chrome, and every later seek of that element hung too - copy #1 froze in every other piece): the element is
// reloaded and sent there again; hung there a second time, the spot is remembered for the file and every copy lands just
// after it instead. SLOW IS NOT STUCK (2026-12-01, haredit-7: 46 copies seek at once when the project opens, each took
// over 0.6 s, 89-242 were "stuck", reloaded - which made the others slower - and their spots skipped for the whole page:
// the picture ran up to 1 s ahead of the sound and jumped back). So a seek's time counts only while few others seek or
// load, never before the file's metadata, and a first hang never skips anything.
const STUCK_MS = 600, SKIP = 0.25;  // (a good seek of a take here: ~30 ms)
const STUCK_MAX = 6000;             // (whatever else goes on: this long and it is looked at anyway)
const BUSY = 4;                     // copies seeking / loading at once: above this nobody is called stuck, and waiting copies queue
const AVOID = new Map<string, [number, number][]>();  // file -> spots a seek hangs in, [from, to] seconds
const HUNG = new Map<string, number>();               // "file@second" -> how many times a seek there hung
const VIDEOS = new Set<HTMLVideoElement>();           // every copy of every row
const seeks = new WeakMap<HTMLVideoElement, { t: number; began: number; at: number; alone: number }>();
const busyNow = (but?: HTMLVideoElement) => { let n = 0; for (const v of VIDEOS) if (v !== but && (v.seeking || (v.readyState < 1 && v.networkState === 2))) n++; return n; };
const clear = (src: string, t: number) => {  // (past every spot it falls in - one spot's end can be inside another)
  for (let moved = true; moved;) { moved = false; for (const [a, b] of AVOID.get(src) || []) if (t >= a && t < b) { t = b; moved = true; } }
  return t;
};
const seekTo = (el: HTMLVideoElement, t: number) => { el.currentTime = clear(el.currentSrc || el.src, t); };
const unstick = (el: HTMLVideoElement) => {  // true = it was stuck and is loading again
  if (!el.seeking || el.readyState < 1) { seeks.delete(el); return false; }
  const now = performance.now(), s = seeks.get(el);
  if (!s || Math.abs(s.t - el.currentTime) > 0.001) { seeks.set(el, { t: el.currentTime, began: now, at: now, alone: 0 }); return false; }
  if (busyNow(el) < BUSY) s.alone += Math.min(now - s.at, 450);  // (a page that was held up is not time the seek had)
  s.at = now;
  if (s.alone < STUCK_MS && now - s.began < STUCK_MAX) return false;
  const src = el.currentSrc || el.src, t = el.currentTime, key = `${src}@${t.toFixed(1)}`, times = (HUNG.get(key) || 0) + 1;
  HUNG.set(key, times);
  if (times > 1) AVOID.set(src, [...(AVOID.get(src) || []), [t - 0.1, t + SKIP]]);
  const rate = el.playbackRate;
  el.removeAttribute('src'); el.load(); el.src = src; el.playbackRate = rate;
  seekTo(el, t);
  seeks.delete(el);
  console.warn(`[VideoTrack] a seek to ${t.toFixed(2)} s never ended - reloaded${times > 1 ? `, skipping to ${clear(src, t).toFixed(2)} s` : ''}`);
  return true;
};
let queued = false;  // (a waiting copy of some row didn't seek because others were: every row looks again when one ends)

// lag: drawn that many frames back (the Ghost trail effect lays such a copy over the picture - its own copies)
export const VideoTrack: React.FC<{ p: LayersProps; layer: any; backdrop: any; lag?: number }> = ({ p, layer, backdrop, lag = 0 }) => {
  const f = Math.max(0, useCurrentFrame() - lag);
  const fps = p.project.canvas.fps;
  const assets = p.project.assets || {};
  // a cut-out plays the transparent "fg" file - over its photo (a backdrop layer: a call tile), or with props.cutout true
  // over whatever is drawn below (a one-camera set); otherwise the preview (or the source)
  const bdImg = backdrop?.props?.asset && assets[backdrop.props.asset] ? backdrop : null;
  // eye contact (props.eyes, default on when the take has it): the corrected copy of the same frames - "eyes" / "eyes_fg".
  // A face swap (props.face, a beta - default on when the take has it) comes first: "face" / "face_fg" (export_layers too)
  const variantOf = (it: any) => {
    const r = { ...(layer.props || {}), ...it };
    const cut = (bdImg ? r.cutout !== false : r.cutout === true) && p.urls[`${it.asset}:fg`];
    if (r.face !== false && p.urls[`${it.asset}:${cut ? 'face_fg' : 'face'}`]) return cut ? 'face_fg' : 'face';
    const eyes = r.eyes !== false && p.urls[`${it.asset}:${cut ? 'eyes_fg' : 'eyes'}`];
    return cut ? (eyes ? 'eyes_fg' : 'fg') : (eyes ? 'eyes' : 'preview');
  };
  const parts = useMemo(() => partsOf(layer.items, fps, variantOf), [layer.items, layer.props, fps, !!bdImg, p.urls]);
  const copies = useMemo(() => copiesOf(parts), [parts]);
  const urlOf = (key: string) => {  // "asset:variant" -> the file
    const [asset, variant] = key.split(':');
    return p.urls[`${asset}:${variant}`] || p.urls[asset] || '';
  };
  // (the other eyes version is held in memory too, so Original / Corrected switches without a wait)
  const other = (key: string) => { const [a, v] = key.split(':'); const o = { eyes: 'preview', preview: 'eyes', eyes_fg: 'fg', fg: 'eyes_fg', face: 'preview', face_fg: 'fg' }[v]; return o && p.urls[`${a}:${o}`] ? `${a}:${o}` : ''; };
  // the kept desk shows the take AS FILMED under a cut-out: fg -> preview, eyes_fg -> eyes, face_fg -> face (not other(),
  // which is the other cut-out - and '' without eye contact, so the desk never drew; haredit-4, 2026-11-04)
  const raw = (key: string) => { const [a, v] = key.split(':'); const o = ({ fg: ['preview'], eyes_fg: ['eyes', 'preview'], face_fg: ['face', 'preview'] } as any)[v]?.find((x: string) => p.urls[`${a}:${x}`]); return o ? `${a}:${o}` : ''; };
  const [blobs] = usePreloaded(useMemo(() => [...new Set(Object.values(copies).flatMap((k: string) => [urlOf(k), other(k) && urlOf(other(k)),
    p.urls[`${k.split(':')[0]}:keep`] && raw(k) && urlOf(raw(k))]).filter(Boolean))], [copies, p.urls]));

  const els = useRef<Record<string, HTMLVideoElement | null>>({});
  const boxes = useRef<Record<string, HTMLDivElement | null>>({});
  const lit = useRef<Record<string, any>>({});  // the copies on screen now -> the item each shows
  const last = useRef<{ copies: Record<string, any>; f: number }>({ copies: {}, f: -1e9 });  // shown last while active
  const litOpacity = (it: any, f: number) => itemOpacity(it, layer.props || {}, Math.min(f, it.from + it.dur - 1), fps);
  // stacking: an item's z first, then its order (the later of two overlapping items is on top - it fades in over)
  const stackOf = (it: any, parts: any[]) => (it.z ?? 0) * 10000 + parts.indexOf(parts.find((x: any) => x.id === it.id)) + 1;
  const live = useRef<any>({});
  live.current = { parts, f, playing: !!(p as any).playing, rate: (p as any).playbackRate || 1 };  // (LayersProps.playing / playbackRate: the editor sets them)

  // keep each copy where it should be, and light the ones on screen (direct DOM: no extra React render per frame).
  // Items may overlap (a dissolve: the next one fades in over the one ending) - every item at this frame plays,
  // each in its copy, the later one on top.
  // a browser plays a video at 1/16x .. 16x only - any other rate throws NotSupportedError and the whole preview went
  // black (2026-12-17, hani-kitchen-midrag: rate 0.02, a 5-frame near-freeze). Slower than that = shown frame by frame
  // (paused + sought, like a held frame); every rate set goes through here.
  const setRate = (el: HTMLVideoElement, r: number) => { const c = Math.min(16, Math.max(1 / 16, r || 1)); if (el.playbackRate !== c) { try { el.playbackRate = c; } catch {} } };
  const sync = () => {
    const { parts, f, playing, rate } = live.current;
    const act = activeParts(parts, f);
    const waits = nextUses(parts, f);
    const held = last.current;  // (what this row showed last, kept a moment for a row still waiting - below)
    const keep = (copy: string) => !!held.copies[copy] && f >= held.f && f - held.f < HOLD_MAX;
    const next = (ek: string) => { const c = ek.split('~')[0]; return act[c] ? -1 : waits[c]?.from ?? Infinity; };
    for (const ek of Object.keys(els.current).sort((a, b) => next(a) - next(b))) {
      const el = els.current[ek];
      const copy = ek.split('~')[0];  // (a keep-desk twin plays exactly as its copy)
      if (!el || !(copy in copies)) continue;
      if (unstick(el)) continue;
      const file = el.currentSrc || el.src;
      const A = act[copy];
      if (A) {
        const want = clear(file, Math.min(srcAt(A, f, fps), (el.duration || Infinity) - 0.04));
        const r = rate * (A.rate ?? 1);
        const still = A.rate === 0 || Math.abs(r) < 1 / 16;  // a held frame (rate 0) or slower than a browser plays: frame by frame
        const off = el.currentTime - want;
        if (playing && !still) {
          const left = (A.from + A.dur - f) / fps / Math.max(0.1, rate);  // (seconds of this piece still to play)
          if (!el.seeking && Math.abs(off) > Math.min(JUMP, Math.max(DEAD / fps, left * CATCH))) { seekTo(el, want); setRate(el, r); }
          else {  // (a little behind / ahead: catch up by speed, never a jump)
            const k = Math.abs(off) * fps <= DEAD ? 1 : Math.min(1 + CATCH, Math.max(1 - CATCH, 1 - off * 1.5));
            if (Math.abs(el.playbackRate - r * k) > 0.005) setRate(el, r * k);
          }
          if (el.paused) el.play().catch(() => {});
        } else {
          if (!still) setRate(el, r);
          if (!el.seeking && Math.abs(off) > 0.5 / fps) seekTo(el, want);
          if (!el.paused) el.pause();
        }
      } else {
        const n = waits[copy];
        const lead = n ? (n.from - f) / fps : Infinity, from = n ? clear(file, (n.in ?? 0) - lead * (n.rate ?? 1)) : 0;
        if (n && playing && n.rate !== 0 && Math.abs(rate * (n.rate ?? 1)) >= 1 / 16 && lead <= PRE / fps && from >= 0 && !keep(copy)) {
          // (its cut is a moment away: it plays already - hidden - and arrives at its first frame on time)
          const r = rate * (n.rate ?? 1);
          setRate(el, r);
          if (!el.seeking && Math.abs(el.currentTime - from) > 0.12) seekTo(el, from);
          if (el.paused) el.play().catch(() => {});
          continue;
        }
        if (!el.paused) el.pause();  // (an old copy freezes on its last frame - never plays on past its cut)
        if (keep(copy)) continue;  // (it may still be shown for a row that is waiting - no seek away yet)
        const at = n ? clear(file, n.in ?? 0) : 0;  // (where it waits for its next piece)
        // (a waiting copy seeks only when few others do - all at once each took seconds; what is on screen never waits)
        if (n && !el.seeking && Math.abs(el.currentTime - at) > 0.04) { if (busyNow() < BUSY || lead < 1) seekTo(el, at); else queued = true; }
      }
    }
    // on screen: an active copy once its frame is there (one already lit stays lit while it seeks); while a new one is
    // still coming and nothing of the layer is lit, the copies lit before hold their last frame
    const before = lit.current, now: Record<string, any> = {};
    for (const [copy, A] of Object.entries(act)) {
      const el = els.current[copy];
      if (before[copy] || (el && el.readyState >= 2 && !el.seeking)) now[copy] = A;
    }
    const nAct = Object.keys(act).length;
    setWaiting(layer.id, playing && !!nAct && !Object.keys(now).length);
    if (nAct && !Object.keys(now).length) Object.assign(now, before);
    // (nothing of this row now, but it showed something a moment ago and another row is still waiting for its first
    // frame: keep showing that - the picture never drops to the background alone at a cut)
    else if (!nAct && playing && Object.keys(held.copies).some(keep) && [...WAITING].some((id) => id !== layer.id)) Object.assign(now, held.copies);
    if (nAct && Object.keys(now).length) last.current = { copies: now, f };
    lit.current = now;
    const dbg = (window as any).__vtDebug;  // (tools/flicker_test.mjs: what it meant to show)
    if (dbg) dbg[layer.id] = { f, active: Object.keys(act).join(','), lit: Object.keys(now).join(','), playing };
    for (const copy of Object.keys(copies)) {
      const b = boxes.current[copy];
      if (!b) continue;
      const it = now[copy];
      b.style.opacity = it ? String(litOpacity(it, f)) : '0';
      if (it) b.style.zIndex = String(stackOf(it, parts));
    }
  };
  useEffect(sync);  // every frame the Player draws
  // one ref callback per copy (a new one each frame would re-attach listeners every frame); listeners once per element
  const refFns = useRef<Record<string, (el: HTMLVideoElement | null) => void>>({});
  const hooked = useRef(new WeakSet<HTMLVideoElement>());
  const syncRef = useRef(sync);
  syncRef.current = sync;
  // (another row starts / stops waiting for its first frame: this one looks again - keep its last frame or let it go)
  useEffect(() => { const w = () => syncRef.current(); WAKE.add(w); return () => { WAKE.delete(w); setWaiting(layer.id, false); }; }, [layer.id]);
  // (paused, nothing draws a new frame: a seek that never ends is still looked at, so it is caught - unstick())
  useEffect(() => {
    const t = setInterval(() => { if (queued || Object.values(els.current).some((el) => el?.seeking)) syncRef.current(); }, 400);
    return () => clearInterval(t);
  }, []);
  const refEl = (copy: string) => (refFns.current[copy] ??= (el) => {
    if (el && !hooked.current.has(el)) {
      hooked.current.add(el);
      for (const ev of ['loadeddata', 'seeked', 'canplay']) el.addEventListener(ev, () => {
        syncRef.current();
        if (queued) { queued = false; for (const w of WAKE) w(); }
      });
    }
    const old = els.current[copy];
    if (old && old !== el) VIDEOS.delete(old);
    if (el) VIDEOS.add(el);
    els.current[copy] = el;
  });

  if (getRemotionEnvironment().isRendering) return <StillRun p={p} layer={layer} parts={parts} f={f} bd={bdImg} />;

  // each copy sits in the box of the item it plays now (or waits for); its geometry is that item's
  const act = activeParts(parts, f);
  const waits = nextUses(parts, f);
  return <>
    <LookDefs looks={[layer.props?.look, ...(layer.items || []).map((i: any) => i.look)]} />
    <MatteDefs cuts={[layer.props?.matte_cut ?? 0, ...(layer.items || []).map((i: any) => i.matte_cut ?? 0)]} />
    {Object.entries(copies as Record<string, string>).map(([copy, key]) => {
      const it = act[copy] || waits[copy] || parts.filter((x: any) => x.copy === copy).at(-1);
      const props = { ...(layer.props || {}), ...it };
      const asset = assets[it.asset];
      const box = it.box || layer.props?.box;
      if (!asset || !box) return null;
      const b = mirrored(fitBox(asset, box, props), box, props);
      const src = blobs[urlOf(key)] || urlOf(key);
      const fg = isCut(key);
      return (
        <div key={copy} data-layer={layer.id} data-copy={copy} ref={(el) => { boxes.current[copy] = el; }} style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h,
          overflow: 'hidden', borderRadius: props.radius ?? 0, pointerEvents: 'none',
          // (React draws what the clock decided last - a re-render never puts out a lit copy; sync() then corrects it)
          zIndex: lit.current[copy] ? stackOf(lit.current[copy], parts) : (it.z ?? 0) * 10000,
          opacity: lit.current[copy] ? litOpacity(lit.current[copy], f) : 0 }}>
          {fg ? (
            <div style={{ position: 'absolute', left: b.left, top: b.top, width: b.width, height: b.height, overflow: 'hidden', filter: lookFilter(props.look),
              // (his picture smaller than the frame: its sides fade, as the export does)
              ...(props.side_ramp && (box.x > 0.5 || box.x + box.w < p.project.canvas.w - 0.5) ? { maskImage: RAMP, WebkitMaskImage: RAMP } : {}) }}>  {/* (only where the layer asks - never on call tiles) */}
              {bdImg && (() => {
                const img = assets[bdImg.props.asset];
                const g = backdropBox(img, b.width, b.height, bdImg.props, { x0: -b.left, y0: -b.top, w: box.w, h: box.h });
                const u = p.urls[bdImg.props.asset];
                return <img src={u} alt="" style={{ position: 'absolute', left: g.left, top: g.top, width: g.width, height: g.height, maxWidth: 'none' }} />;
              })()}
              <video ref={refEl(copy)} src={src} muted playsInline preload="auto"
                style={{ position: 'absolute', left: 0, top: 0, width: b.width, height: b.height, maxWidth: 'none', ...(props.mirror ? FLIP : {}),
                  filter: (props.matte_cut ?? 0) > 0 ? `url(#mc_${props.matte_cut})` : undefined }} />
              {(() => {  // the kept desk: the same moment of the take as filmed, shown where the desk is
                const km = keepMask(props.keep?.below, p.urls[`${it.asset}:keep`] || '');
                const o = raw(key);
                if (!km || !o) return null;
                return <video ref={refEl(`${copy}~k`)} src={blobs[urlOf(o)] || urlOf(o)} muted playsInline preload="auto"
                  style={{ position: 'absolute', left: 0, top: 0, width: b.width, height: b.height, maxWidth: 'none', ...km, ...(props.mirror ? FLIP : {}) }} />;
              })()}
            </div>
          ) : (
            <video ref={refEl(copy)} src={src} muted playsInline preload="auto"
              style={{ position: 'absolute', left: b.left, top: b.top, width: b.width, height: b.height, maxWidth: 'none', filter: lookFilter(props.look), ...(props.mirror ? FLIP : {}) }} />
          )}
        </div>
      );
    })}
  </>;
};

// a still rendered by Remotion (not the editor, not the export's videos): the item at this frame, frame-exact
const StillRun: React.FC<{ p: LayersProps; layer: any; parts: any[]; f: number; bd: any }> = ({ p, layer, parts, f, bd }) => {
  const ai = activeAt(parts, f);
  if (ai < 0) return null;
  const it = parts[ai], props = { ...(layer.props || {}), ...it };
  const asset = p.project.assets[it.asset], box = it.box || layer.props?.box;
  if (!asset || !box) return null;
  const b = mirrored(fitBox(asset, box, props), box, props);
  const u = (k: string) => (p.urls[k] ? (p.static ? staticFile(p.urls[k]) : p.urls[k]) : '');
  const startFrom = Math.round((it.in ?? 0) * p.project.canvas.fps);
  return (
    <div style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, overflow: 'hidden', borderRadius: props.radius ?? 0,
      opacity: itemOpacity(it, layer.props || {}, f, p.project.canvas.fps), zIndex: it.z ?? 0 }}>
      <LookDefs looks={[props.look]} />
      {isCut(it.key) ? (
        <div style={{ position: 'absolute', left: b.left, top: b.top, width: b.width, height: b.height, overflow: 'hidden', filter: lookFilter(props.look) }}>
          {bd && (() => { const img = p.project.assets[bd.props.asset]; const g = backdropBox(img, b.width, b.height, bd.props, { x0: -b.left, y0: -b.top, w: box.w, h: box.h });
            return <Img src={u(bd.props.asset)} style={{ position: 'absolute', left: g.left, top: g.top, width: g.width, height: g.height, maxWidth: 'none' }} />; })()}
          <Sequence from={it.from} layout="none"><OffthreadVideo src={u(it.key)} transparent startFrom={startFrom} muted playbackRate={it.rate || 1}
            style={{ position: 'absolute', left: 0, top: 0, width: b.width, height: b.height, maxWidth: 'none', ...(props.mirror ? FLIP : {}) }} /></Sequence>
        </div>
      ) : (
        <Sequence from={it.from} layout="none"><OffthreadVideo src={u(it.key) || u(it.asset)} startFrom={startFrom} muted playbackRate={it.rate || 1}
          style={{ position: 'absolute', left: b.left, top: b.top, width: b.width, height: b.height, maxWidth: 'none', filter: lookFilter(props.look), ...(props.mirror ? FLIP : {}) }} /></Sequence>
      )}
    </div>
  );
};
