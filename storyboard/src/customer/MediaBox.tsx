// The media in the video (his ask, 2026-12-18): what goes into the video besides the people - slides, prints for shirts, pictures,
// sounds, clips - so the customer sees exactly what will be used. The files are the script's media folder (scriptreview.js, the
// same one his ChatGPT fills through the verse MCP and the Studio brings into the project). The customer sees the files and his
// caption under each; on his own page he adds files, writes the captions, hides one from the customer, or removes it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCtx } from '../context/StoryboardContext';
import { ownerKey } from '../hooks/useRemoteScript';
import { Icon } from '../components/Icon';
import { EditText } from './OwnerTools';

export type MediaItem = { id: string; name: string; note: string; type: 'picture' | 'sound' | 'video'; ext: string; url?: string; hidden?: boolean };
const API = '/script-api';
const MAX = 7 * 1024 * 1024;   // what one upload from the page can carry (bigger: through the Studio / a session)

async function own(body: Record<string, unknown>) {
  const key = ownerKey();
  if (!key) throw new Error('key');
  const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'server');
  return j;
}
const b64 = (f: File) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(f); });
const urlOf = (sid: string, m: MediaItem) => m.url || `${API}?id=${encodeURIComponent(sid)}&media=${m.id}`;

function Thumb({ m, src, onOpen }: { m: MediaItem; src: string; onOpen: () => void }) {
  if (m.type === 'picture') return <button className="cv-md-pic" onClick={onOpen} aria-label={`הגדלה: ${m.note || m.name}`}><img src={src} alt={m.note || m.name} loading="lazy" /></button>;
  if (m.type === 'video') return <video className="cv-md-vid" src={src} controls preload="metadata" playsInline />;
  return <div className="cv-md-snd"><Icon n="sound" size={22} /><audio src={src} controls preload="none" /></div>;
}

export function MediaBox() {
  const { data, owner, preview, script } = useCtx();
  const mine = owner && !preview;
  const sid = script?.sid || '';
  const [list, setList] = useState<MediaItem[] | null>(null);   // his full list (hidden ones too) - his page only
  const [blobs, setBlobs] = useState<Record<string, string>>({});  // a hidden file's picture on his page (it has no public address)
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [big, setBig] = useState<{ src: string; cap: string } | null>(null);
  const [sure, setSure] = useState('');   // the file whose remove button was pressed once
  const pick = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => { if (mine && sid) try { setList((await own({ op: 'mediaList', id: sid })).media); } catch { /* the next try */ } }, [mine, sid]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {   // the pictures of hidden files, read with his key
    if (!list) return;
    for (const m of list) if (m.hidden && m.type !== 'sound' && !blobs[m.id]) {
      own({ op: 'mediaFile', id: sid, mid: m.id }).then((f) => {
        const bin = Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0));
        setBlobs((b) => ({ ...b, [m.id]: URL.createObjectURL(new Blob([bin], { type: m.type === 'video' ? 'video/mp4' : `image/${m.ext === 'jpg' ? 'jpeg' : m.ext}` })) }));
      }).catch(() => { /* */ });
    }
  }, [list]);  // eslint-disable-line react-hooks/exhaustive-deps

  if (!script) return null;
  const items: MediaItem[] = mine ? list || [] : (data as unknown as { media?: MediaItem[] }).media || [];
  if (!mine && !items.length) return null;

  const act = async (k: string, body: Record<string, unknown>) => {
    setBusy(k); setErr('');
    try { setList((await own({ id: sid, ...body })).media); } catch (e) { setErr((e as Error).message === 'key' ? 'צריך את מפתח הבעלים בדפדפן הזה.' : 'לא נשמר - נסו שוב.'); }
    setBusy('');
  };
  const add = async (files: FileList | null) => {
    if (!files) return;
    for (const f of Array.from(files)) {
      if (f.size > MAX) { setErr(`"${f.name}" גדול מדי להעלאה מכאן (עד 7MB) - דרך הסטודיו.`); continue; }
      await act('add', { op: 'mediaAdd', data: await b64(f), name: f.name.replace(/\.[^.]+$/, '') });
    }
    if (pick.current) pick.current.value = '';
  };
  const src = (m: MediaItem) => (m.hidden ? blobs[m.id] || '' : urlOf(sid, m));

  return (
    <section className="cv-box cv-media" aria-label="המדיה בסרטון">
      <h2><Icon n="image" size={18} />המדיה בסרטון</h2>
      <p className="cv-md-lead">{mine ? 'מה שייכנס לסרטון מלבד הדמויות - שקפים, הדפסים, תמונות, סאונד. מתחת לכל קובץ: למה הוא ישמש בסרטון. הלקוח רואה את הקובץ ואת ההסבר.' : 'כל מה שייכנס לסרטון מלבד הדמויות.'}</p>
      {items.length > 0 && (
        <ul className="cv-md-grid">
          {items.map((m) => (
            <li key={m.id} className={`cv-md-it cv-md-${m.type}${m.hidden ? ' off' : ''}`}>
              {src(m) ? <Thumb m={m} src={src(m)} onOpen={() => setBig({ src: src(m), cap: m.note || m.name })} /> : <div className="cv-md-wait" />}
              {mine ? (
                <>
                  <EditText single className="cv-md-cap" value={m.note} max={300} label={`למה זה ישמש בסרטון: ${m.name}`} placeholder="למה זה ישמש בסרטון?" onSave={(v) => act('n' + m.id, { op: 'mediaSet', mid: m.id, note: v })} />
                  <div className="cv-md-acts">
                    {m.hidden && <span className="cv-md-hid">מוסתר מהלקוח</span>}
                    <button className="cv-link" disabled={!!busy} onClick={() => act('h' + m.id, { op: 'mediaSet', mid: m.id, hidden: !m.hidden })}><Icon n="eye" size={15} />{m.hidden ? 'להציג ללקוח' : 'להסתיר'}</button>
                    <button className="cv-link cv-md-del" disabled={!!busy} onClick={() => { if (sure !== m.id) { setSure(m.id); setTimeout(() => setSure((s) => (s === m.id ? '' : s)), 4000); } else { setSure(''); act('d' + m.id, { op: 'mediaDel', mid: m.id }); } }}>
                      <Icon n="trash" size={15} />{sure === m.id ? 'למחוק?' : 'מחיקה'}</button>
                  </div>
                </>
              ) : (m.note || m.name) && <p className="cv-md-cap">{m.note || m.name}</p>}
            </li>
          ))}
        </ul>
      )}
      {mine && (
        <>
          <input ref={pick} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,audio/mpeg,audio/wav,video/mp4" hidden onChange={(e) => add(e.target.files)} />
          <button className="cv-md-add" disabled={!!busy} onClick={() => pick.current?.click()}><Icon n="plus" size={16} />{busy === 'add' ? 'מעלה...' : 'הוספת מדיה'}</button>
        </>
      )}
      {err && <p className="cv-md-err" role="alert">{err}</p>}
      {big && createPortal(
        <div className="cv cv-portal"><div className="cv-md-big" role="dialog" aria-label={big.cap} onClick={() => setBig(null)}>
          <button className="cv-x" aria-label="סגירה"><Icon n="x" size={20} /></button>
          <img src={big.src} alt={big.cap} /><p>{big.cap}</p>
        </div></div>, document.body)}
    </section>
  );
}
