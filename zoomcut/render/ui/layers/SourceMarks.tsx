// Marking exact points on the SOURCE (his ask, 2026-12-31): "the marking is almost always on the source video the clips
// were made from - to mark exactly what to cut", "I need to choose when I put a mark and when I only move the cursor",
// and "it's only for a note - a human aid for the cases Claude gets stuck". So: a strip under the take in Media's big
// window (VideoPeek - opened from a take in Media or from a clip on the timeline): the take's wave, a cursor, marks.
//   - click / drag on the strip = ONLY the cursor (the picture and the sound follow it); a mark only on purpose:
//     [ = start, ] = end, M = a point, at the cursor (or the buttons). Drag a mark's line to move it.
//   - ← → = 10 ms, Shift = a frame; Space plays / pauses (the window's own); "Up to the mark" plays 1.5 s and stops on it
//   - then his words + "Send to Claude": a note with `marks: [{asset, s, role, label?}]` - s = seconds of the SOURCE file
//     (3 decimals), nothing converted. tools/notes.mjs prints them and where each plays on the timeline.
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PeekMedia } from './VideoPeek';
import { notesOf, saveNotes, newNote, Note } from './Notes';
import { perSecOf } from '../../src/layers/clock.js';
import { Send } from './api';

export type Mark = { asset: string; s: number; role: 'start' | 'end' | 'ref'; label?: string };
const ROLE = { start: 'Start', end: 'End', ref: 'Point' } as const;
const SR = 8000;  // (the server's light copy: /api/p/<id>/peaks)
export const fmtS = (s: number) => { const ms = Math.round(Math.max(0, s) * 1000); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
const peaksCache = new Map<string, Promise<Int16Array | null>>();

/** where a second of the take plays on the timeline (the first clip that shows / plays it), in frames - or null */
export function timelineAt(project: any, asset: string, s: number): number | null {
  const fps = project.canvas.fps || 30;
  const hits: { f: number; v: boolean }[] = [];
  for (const l of project.layers || []) {
    if (l.kind !== 'video' && l.kind !== 'audio') continue;
    for (const it of l.items || []) {
      if (it.asset !== asset || it.in == null) continue;
      const ps = perSecOf(project, l, it) || 1, a = it.in, b = it.in + (it.dur / fps) * ps;
      if (s >= a && s < b) hits.push({ f: it.from + ((s - a) / ps) * fps, v: l.kind === 'video' });
    }
  }
  hits.sort((x, y) => Number(y.v) - Number(x.v) || x.f - y.f);
  return hits.length ? hits[0].f : null;
}

/** A video's sound when it was separated from it (his ask, 2026-12-31: "a video clip linked to its sound, even if it was
 *  separated"): the sound clip that shares the picture clip's `link` (the builders link a picture and its voice), else a
 *  sound clip of the same file under it. off = seconds to add to the video's time to get the sound file's time (they run
 *  together on the timeline). From one clip (opened from the timeline) or any clip of that take (opened from Media).
 *  null = none (the file's own sound, or a Zoom take's `audio` wav, plays as before). */
export function linkedSound(project: any, videoAsset: string, clip?: { layer: string; item: string }): { asset: string; off: number } | null {
  const fps = project.canvas.fps || 30, layers = project.layers || [];
  const vids: { l: any; it: any }[] = [];
  for (const l of layers) if (l.kind === 'video') for (const it of l.items || []) if (it.asset === videoAsset && (!clip || (l.id === clip.layer && it.id === clip.item))) vids.push({ l, it });
  for (const sameLink of [true, false]) for (const { l: vl, it: v } of vids) {
    for (const l of layers) {
      if (l.kind !== 'audio') continue;
      for (const a of l.items || []) {
        if (!a.asset || a.hidden) continue;
        const hit = sameLink ? !!v.link && a.link === v.link : a.asset === videoAsset && a.from < v.from + v.dur && a.from + a.dur > v.from;
        if (!hit) continue;
        const pv = perSecOf(project, vl, v) || 1, pa = perSecOf(project, l, a) || 1;
        if (Math.abs(pv - pa) > 1e-3) continue;  // (a different speed: not one moment for one moment)
        if (a.asset === videoAsset) return null;  // (the file's own sound - it plays by itself)
        return { asset: a.asset, off: ((a.in ?? 0) - (a.from / fps) * pa) - ((v.in ?? 0) - (v.from / fps) * pv) };
      }
    }
  }
  return null;
}

export function SourceMarks({ ep, project, asset, send, frame, start, sound }: { ep: string; project: any; asset: string; send: Send; frame: number; start?: number;
  sound?: { asset: string; off: number } | null }) {
  const off = sound?.off || 0;  // (the wave of the linked sound, lined up with the video's time)
  const media = useContext(PeekMedia);
  const fps = project.canvas.fps || 30, dur0 = project.assets?.[asset]?.duration || 0;
  const [peaks, setPeaks] = useState<Int16Array | null>(null);
  const [failed, setFailed] = useState(false);
  const dur = dur0 || (peaks ? peaks.length / SR - off : 1);
  const [t, setT] = useState(start || 0);  // the cursor (seconds of the take)
  const [win, setWin] = useState(() => { const a = Math.max(0, (start || 0) - 0.5); return { a, b: a + 4 }; });
  const [marks, setMarks] = useState<Mark[]>([]);
  const [sel, setSel] = useState(-1);
  const [words, setWords] = useState('');
  const [sent, setSent] = useState('');
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(1000);
  const stopAt = useRef<number | null>(null);

  useEffect(() => {
    const u = `/api/p/${ep}/peaks?a=${encodeURIComponent(sound?.asset || asset)}`;
    if (!peaksCache.has(u)) peaksCache.set(u, fetch(u).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => new Int16Array(b)).catch(() => { peaksCache.delete(u); return null; }));
    let live = true;
    peaksCache.get(u)!.then((p) => { if (!live) return; if (p) setPeaks(p); else setFailed(true); });
    return () => { live = false; };
  }, [ep, asset, sound?.asset]);
  useEffect(() => { const ro = new ResizeObserver(() => setW(box.current?.clientWidth || 1000)); if (box.current) ro.observe(box.current); return () => ro.disconnect(); }, []);

  // the cursor follows the file (playing, or moved by its own bar); the window keeps it in sight; "up to the mark" stops on it
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const m = media?.current;
      if (m) {
        const now = m.currentTime;
        if (stopAt.current != null && !m.paused && now >= stopAt.current) { m.pause(); m.currentTime = stopAt.current; stopAt.current = null; }
        setT((x) => (Math.abs(x - m.currentTime) > 1e-4 ? m.currentTime : x));
        if (!m.paused) setWin((v) => (now > v.b - (v.b - v.a) * 0.05 || now < v.a ? { a: now - (v.b - v.a) * 0.1, b: now + (v.b - v.a) * 0.9 } : v));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [media]);

  const seekTo = (s: number) => { const m = media?.current; s = Math.max(0, Math.min(dur, s)); stopAt.current = null; if (m) { m.pause(); m.currentTime = s; } setT(s); };
  const put = (role: Mark['role']) => {
    const s = +t.toFixed(3);
    const n = [...marks.filter((m) => !(role !== 'ref' && m.role === role)), { asset, s, role }].sort((x, y) => x.s - y.s);  // (one start, one end)
    setMarks(n); setSel(n.findIndex((m) => m.s === s && m.role === role)); setSent('');
  };
  const cur = sel >= 0 ? marks[sel] : null;
  const upTo = (s: number) => { const m = media?.current; if (!m) return; m.currentTime = Math.max(0, s - 1.5); stopAt.current = s; m.play().catch(() => {}); };

  // keys (caught before the window's own and the editor's): [ ] M put marks, arrows move the cursor, Delete a mark
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tg = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
      const key = e.key;
      const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
      if (key === '[') { stop(); put('start'); }
      else if (key === ']') { stop(); put('end'); }
      else if (key === 'm' || key === 'M' || key === 'צ') { stop(); put('ref'); }
      else if (key === 'ArrowLeft' || key === 'ArrowRight') { stop(); seekTo(t + (e.shiftKey ? 1 / fps : 0.01) * (key === 'ArrowLeft' ? -1 : 1)); }
      else if ((key === 'Delete' || key === 'Backspace') && cur) { stop(); setMarks(marks.filter((_, i) => i !== sel)); setSel(-1); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });

  // ---- the strip: the whole take on top (the window boxed), the window's wave under it ----
  const OV = 14, H = 120;
  const xOf = (s: number) => ((s - win.a) / (win.b - win.a)) * w;
  const sOf = (x: number) => win.a + (x / w) * (win.b - win.a);
  const down = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const r = box.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (y < OV) { const s = (x / w) * dur, span = win.b - win.a; setWin({ a: Math.max(0, s - span / 2), b: Math.max(0, s - span / 2) + span }); seekTo(s); return; }  // (the whole take: jump there)
    const hit = marks.findIndex((m) => Math.abs(xOf(m.s) - x) <= 6);
    if (hit >= 0) {  // a mark's line: drag it
      setSel(hit);
      const mv = (ev: MouseEvent) => { const s = +Math.max(0, Math.min(dur, sOf(ev.clientX - r.left))).toFixed(3); setMarks((ms) => ms.map((m, i) => (i === hit ? { ...m, s } : m))); seekTo(s); };
      const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); setMarks((ms) => { const n = ms.slice().sort((a, b) => a.s - b.s); setSel(n.indexOf(ms[hit])); return n; }); };
      addEventListener('mousemove', mv); addEventListener('mouseup', up);
      return;
    }
    seekTo(sOf(x));  // anywhere else: only the cursor, and it scrubs while held
    const mv = (ev: MouseEvent) => seekTo(sOf(ev.clientX - r.left));
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
    addEventListener('mousemove', mv); addEventListener('mouseup', up);
  };
  const zoom = (k: number, at = t) => { const span = Math.max(0.2, Math.min(Math.max(1, dur), (win.b - win.a) * k)), f = (at - win.a) / (win.b - win.a); const a = Math.max(0, Math.min(Math.max(0, dur - span), at - span * f)); setWin({ a, b: a + span }); };
  const wheel = (e: React.WheelEvent) => {
    const r = box.current!.getBoundingClientRect(), span = win.b - win.a;
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { const a = Math.max(0, Math.min(Math.max(0, dur - span), win.a + span * ((e.deltaX || e.deltaY) > 0 ? 0.15 : -0.15))); setWin({ a, b: a + span }); }
    else zoom(e.deltaY > 0 ? 1.25 : 0.8, sOf(e.clientX - r.left));
  };

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const dpr = devicePixelRatio || 1; c.width = w * dpr; c.height = H * dpr;
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, H);
    const dim = '#8a847e';
    // the whole take, thin, the window boxed
    if (peaks) {
      g.fillStyle = '#4a5560';
      const per = (dur * SR) / w;
      for (let x = 0; x < w; x++) { let pk = 0; for (let i = Math.max(0, Math.floor(x * per + off * SR)), e = Math.min(peaks.length, Math.floor((x + 1) * per + off * SR)); i < e; i += 8) pk = Math.max(pk, Math.abs(peaks[i])); const h = Math.max(1, (pk / 32768) * (OV - 2)); g.fillRect(x, OV - 1 - h, 1, h); }
      g.strokeStyle = '#f0b44c'; g.lineWidth = 1; g.strokeRect((win.a / dur) * w + 0.5, 0.5, Math.max(2, ((win.b - win.a) / dur) * w), OV - 1);
    }
    // the time ticks
    const span = win.b - win.a, steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 30], st = steps.find((s) => (s / span) * w >= 80) || 30;
    g.font = '10px system-ui'; g.fillStyle = dim;
    for (let s = Math.ceil(win.a / st) * st; s <= win.b; s += st) { const x = xOf(s); g.globalAlpha = 0.25; g.fillRect(x, OV + 14, 1, H - OV - 14); g.globalAlpha = 1; g.fillText(st < 1 ? (s % 60).toFixed(st < 0.1 ? 2 : 1) : fmtS(s).slice(0, -4), x + 3, OV + 11); }
    // the wave of the window
    if (peaks) {
      const mid = OV + 14 + (H - OV - 14) / 2, half = (H - OV - 14) / 2 - 3;
      let top = 1; for (let i = Math.max(0, Math.floor((win.a + off) * SR)), e = Math.min(peaks.length, Math.floor((win.b + off) * SR)); i < e; i++) top = Math.max(top, Math.abs(peaks[i]));
      const k = half / top;
      g.fillStyle = '#6fb3e0';
      for (let x = 0; x < w; x++) {
        const i0 = Math.max(0, Math.floor((sOf(x) + off) * SR)), i1 = Math.min(peaks.length, Math.max(i0 + 1, Math.floor((sOf(x + 1) + off) * SR)));
        let lo = 0, hi = 0; for (let i = i0; i < i1; i++) { const v = peaks[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
        g.fillRect(x, mid - hi * k, 1, Math.max(1, (hi - lo) * k));
      }
    }
  }, [peaks, win.a, win.b, w, off]);

  const startM = marks.find((m) => m.role === 'start'), endM = marks.find((m) => m.role === 'end');
  const send_ = () => {
    if (!marks.length) return;
    const first = timelineAt(project, asset, marks[0].s), last = marks.length > 1 ? timelineAt(project, asset, marks[marks.length - 1].s) : null;
    const at = Math.floor(first ?? frame), auto = marks.map((m) => `${ROLE[m.role]}${m.label ? ` (${m.label})` : ''} ${fmtS(m.s)}`).join(', ');
    const n: Note = { ...newNote(at, last != null && last > at ? Math.ceil(last) : undefined), text: words.trim() || `Marks on ${project.assets?.[asset]?.label || asset}: ${auto}`,
      marks: marks.map((m) => ({ asset, s: m.s, role: m.role, ...(m.label?.trim() ? { label: m.label.trim() } : {}) })) } as any;
    saveNotes(send, [...notesOf(project), n], 'note (marks)');
    setSent(first != null ? `Sent to Claude - a note at ${fmtS(first / fps / (+project.speed || 1)).slice(0, -2)} on the timeline` : 'Sent to Claude - a note (this part of the take is not on the timeline)');
    setMarks([]); setSel(-1); setWords('');
  };

  return (
    <div className="smk">
      <div className="smk-h">
        <b>Mark on the source</b>{sound && <span className="smk-help" title="The sound was separated from this video - it plays and shows with it">+ its sound: {project.assets?.[sound.asset]?.label || String(project.assets?.[sound.asset]?.src || sound.asset).split('/').pop()}</span>}
        <span className="smk-t">{fmtS(t)}</span>
        <span className="smk-help">click / drag = the cursor only · <kbd>[</kbd> start · <kbd>]</kbd> end · <kbd>M</kbd> point · ← → 10 ms (Shift: a frame) · Space play</span>
        <div className="grow" />
        <button className="btn ghost" title="Zoom out (wheel)" onClick={() => zoom(1.5)}>−</button>
        <button className="btn ghost" title="Zoom in (wheel)" onClick={() => zoom(1 / 1.5)}>+</button>
      </div>
      <div className="smk-strip" ref={box} onMouseDown={down} onWheel={wheel} style={{ height: H }}>
        <canvas ref={canvas} style={{ width: '100%', height: H }} />
        {!peaks && <div className="smk-load">{failed ? 'No sound in this file' : 'Loading the sound…'}</div>}
        {marks.map((m, i) => { const x = xOf(m.s); return x < -2 || x > w + 2 ? null : (
          <div key={i} className={`smk-mk ${m.role} ${i === sel ? 'on' : ''}`} style={{ left: x, top: OV }}><span>{ROLE[m.role]}{m.label ? ` · ${m.label}` : ''}</span></div>); })}
        {(() => { const x = xOf(t); return x >= 0 && x <= w ? <div className="smk-cur" style={{ left: x, top: OV }} /> : null; })()}
      </div>
      <div className="smk-foot">
        <div className="smk-btns">
          <button className="btn" onClick={() => put('start')} title="A start mark at the cursor ([)">[ Start</button>
          <button className="btn" onClick={() => put('end')} title="An end mark at the cursor (])">] End</button>
          <button className="btn" onClick={() => put('ref')} title="A point at the cursor (M)">Point</button>
          <button className="btn ghost" disabled={!cur && !marks.length} onClick={() => upTo((cur || marks[marks.length - 1]).s)} title="Play the second and a half before the chosen mark and stop on it">▶| Up to the mark</button>
          {startM && endM && <button className="btn ghost" onClick={() => { const m = media?.current; if (m) { m.currentTime = startM.s; stopAt.current = endM.s; m.play().catch(() => {}); } }}>▶ Start to end</button>}
        </div>
        <div className="smk-list">
          {marks.map((m, i) => <div key={i} className={`smk-row ${i === sel ? 'on' : ''}`} onClick={() => { setSel(i); seekTo(m.s); }}>
            <i className={`smk-dot ${m.role}`} /><b>{ROLE[m.role]}</b><span className="smk-ts">{fmtS(m.s)}</span>
            <input className="field" dir="auto" placeholder="label (optional)" value={m.label || ''} onClick={(e) => e.stopPropagation()} onChange={(e) => setMarks(marks.map((q, k) => (k === i ? { ...q, label: e.target.value } : q)))} />
            <button className="btn ghost icon" title="Remove (Delete)" onClick={(e) => { e.stopPropagation(); setMarks(marks.filter((_, k) => k !== i)); setSel(-1); }}>✕</button>
          </div>)}
          {startM && endM && <div className="smk-dur">Start to end: {(endM.s - startM.s).toFixed(3)} s</div>}
        </div>
        <div className="smk-send">
          <textarea className="field" dir="auto" rows={2} value={words} onChange={(e) => setWords(e.target.value)} placeholder="What to do with it, for Claude (e.g. cut from the start to the end)" />
          <div className="smk-acts">{sent && <span className="smk-ok">✓ {sent}</span>}<div className="grow" /><button className="btn primary" disabled={!marks.length} onClick={send_}>Send to Claude</button></div>
        </div>
      </div>
    </div>
  );
}
