// A file big, in a window over the editor: a video or a sound plays (with sound, seekable), a picture shows large.
// Media opens it from any file's picture; the "Who is this?" list from a take's. Everything about the file (marks,
// a note, putting it on the timeline) goes in this window - the panels stay as they are. Esc or a click outside closes.
import React, { createContext, useEffect } from 'react';

/** the window's playing file - the marking strip under it (SourceMarks.tsx) moves it and listens to it */
export const PeekMedia = createContext<React.MutableRefObject<HTMLMediaElement | null> | null>(null);
import './peek.css';

export function VideoPeek({ src, audio, audioOffset, name, sub, kind = 'video', start, end, text, onClose, children, actions, below }: {
  src: string; name: string; sub?: string; kind?: string; onClose: () => void;
  audio?: string;                // a video whose file has no sound of its own (a Zoom take's clip): its sound, played in step
  audioOffset?: number;          // a SEPARATED sound (SourceMarks linkedSound): its file's time = the video's + this; the video's own sound off
  start?: number; end?: number;  // (a timeline clip: its piece of the file - it starts there and stops once at its end)
  text?: string;                 // kind 'text': words, shown big
  children?: React.ReactNode;  // under the file: its marks / pickers
  actions?: React.ReactNode;   // buttons beside Close
  below?: React.ReactNode;     // a full-width row under the file and its side (the marking strip)
}) {
  // the window owns Esc and Space while it is open (caught first: Esc no longer also unpicks the clip behind it, Space
  // plays / pauses this file, not the video behind)
  const media = React.useRef<HTMLMediaElement | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); }
      else if (e.code === 'Space' && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) {
        e.stopImmediatePropagation(); e.preventDefault();
        const m = media.current; if (m) m.paused ? m.play() : m.pause();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  // a clip's piece: start at its first second, stop once where it ends (play again = the rest of the file)
  const piece = (e: React.SyntheticEvent<HTMLMediaElement>) => { if (start) e.currentTarget.currentTime = start; };
  const stopped = React.useRef(false);
  const atEnd = (e: React.SyntheticEvent<HTMLMediaElement>) => {
    const m = e.currentTarget;
    if (end != null && !stopped.current && m.currentTime >= end) { stopped.current = true; m.pause(); }
  };
  // the picture's sound from its own file (a Zoom take = picture only + a wav): the sound follows the video - play,
  // pause, seek, speed, volume; re-aligned when it drifts. The server answers 404 when the file has its own sound.
  const snd = React.useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const v = media.current, a = snd.current;
    if (!audio || kind !== 'video' || !v || !a) return;
    const off = audioOffset || 0, linked = audioOffset != null;
    if (linked) v.muted = true;  // (the separated sound is the one heard)
    const align = () => { const want = v.currentTime + off; if (want >= 0 && Math.abs(a.currentTime - want) > 0.12) a.currentTime = want; };
    const go = () => { if (a.error) return; align(); a.playbackRate = v.playbackRate; if (!v.paused && v.currentTime + off >= 0) a.play().catch(() => {}); };
    const stop = () => a.pause();
    const vol = () => { a.volume = v.volume; if (!linked) a.muted = v.muted; };
    const on: [string, () => void][] = [['play', go], ['playing', go], ['pause', stop], ['waiting', stop], ['ended', stop],
      ['seeked', go], ['ratechange', go], ['volumechange', vol], ['timeupdate', () => { if (!v.paused) align(); }]];
    for (const [e, f] of on) v.addEventListener(e, f);
    a.addEventListener('canplay', go, { once: true });
    return () => { for (const [e, f] of on) v.removeEventListener(e, f); a.pause(); };
  }, [audio, kind, audioOffset]);
  return (
    <PeekMedia.Provider value={media}>
    <div className="vp" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`vp-box vp-${kind} ${below ? 'vp-below' : ''}`}>
        {kind === 'image' ? <div className="vp-media"><img src={src} alt="" /></div>
          : kind === 'text' ? <div className="vp-words he" dir="auto">{text}</div>
          : kind === 'audio' ? <div className="vp-snd"><div className="vp-ic">♪</div><audio ref={media as any} src={src} controls autoPlay onLoadedMetadata={piece} onTimeUpdate={atEnd} /></div>
          : <div className="vp-media"><video ref={media as any} src={src} controls autoPlay playsInline onLoadedMetadata={piece} onTimeUpdate={atEnd} />
            {audio && <audio ref={snd} src={audio} preload="auto" hidden />}</div>}
        <div className="vp-side">
          <div className="vp-n"><div className="vp-name he">{name}</div>{sub && <div className="vp-sub">{sub}</div>}</div>
          {children}
          <div className="vp-bar">
            <div style={{ flex: 1 }} />
            {actions}
            <button className="btn ghost" onClick={onClose}>Close</button>
          </div>
        </div>
        {below && <div className="vp-row">{below}</div>}
      </div>
    </div>
    </PeekMedia.Provider>
  );
}

// a file's picture that opens it big when clicked
export function PeekThumb({ src, onPlay, className = 'm-thumb' }: { src: string; onPlay: () => void; className?: string }) {
  const [bad, setBad] = React.useState(false);  // (no picture yet - a file still on its way: a quiet tile, never a broken image)
  return (
    <button className="vp-th" title="Open it big" onClick={(e) => { e.stopPropagation(); onPlay(); }}>
      {bad ? <span className={className + ' thumb-wait'} /> : <img className={className} loading="lazy" src={src} alt="" onError={() => setBad(true)} />}<span className="vp-play">▶</span>
    </button>
  );
}
