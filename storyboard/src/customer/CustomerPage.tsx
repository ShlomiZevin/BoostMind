// The customer's page of a script (shlomiverse.com/script/<id>, the approved "Sunburst" design, 2026-12-04):
// a dark Shlomiverse frame, the script itself on a white card (scene by scene, each line with the speaker's face), the
// comment threads under their lines inside the card, and the approval in a side panel (desktop) / a status row at the top
// and a sticky bottom bar with a sheet (phone). Same logic as before - the comments are useThread (InlineComments.tsx),
// the approval is useApproval (ScriptApproval.tsx), saving and the stale-approval check are useRemoteScript.
// Also his "customer view" (preview): exactly this page, read-only, with a way back to editing.
// And HIS OWN page of the script (`own` = his owner key, not the preview - 2026-12-04, instead of the old editor): the same
// page with a few more tools (OwnerTools.tsx) - the title / subtitle / description edited in place, the columns and their
// cells, the approvers, the customer's details and link, and his hand on every comment. No approve button, no print.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EditText, SaveState, SetupBox, AddApprover, useApprovers, colsOf, OwnerActs } from './OwnerTools';
import { MediaBox } from './MediaBox';
import { numHe } from '../components/ScriptHome';
import { useCtx } from '../context/StoryboardContext';
import { useApproval, dayHe } from '../components/ScriptApproval';
import { useThread } from '../components/InlineComments';
import { lengthHe } from '../components/SceneInfo';
import { getSceneDuration } from '../hooks/useTiming';
import { Icon } from '../components/Icon';
import { LOGO } from '../art';
import type { Comment, EndCap, Line, Scene, SpeakerConfig } from '../types';
import './customer.css';

// OPTIONS TO CHOOSE FROM (his ask 2026-12-17): lines carrying `ch` are one option of a choice; the customer's pick is an
// approval under "pick:<g>:<o>" (techietech-api/scriptboard.js + scriptreview.js)
const pickKey = (g: string, o: string) => `pick:${g}:${o}`;
type Opt = { o: string; t: string; n: string; lines: Line[] };
type Seg = { line: Line; i: number } | { g: string; opts: Opt[]; i: number };
function segsOf(lines: Line[]): Seg[] {
  const out: Seg[] = [];
  lines.forEach((l, i) => {
    if (!l.ch) { out.push({ line: l, i }); return; }
    const last = out[out.length - 1];
    const grp = last && 'g' in last && last.g === l.ch.g ? last : null;
    const g = grp || (out.push({ g: l.ch.g, opts: [], i }), out[out.length - 1] as Extract<Seg, { g: string }>);
    let o = g.opts.find((x) => x.o === l.ch!.o);
    if (!o) { o = { o: l.ch.o, t: l.ch.t, n: l.ch.n || '', lines: [] }; g.opts.push(o); }
    o.lines.push(l);
  });
  return out;
}
// who picked which option of choice g
const pickedBy = (approvals: Record<string, string[]>, g: string, o: string) => approvals[pickKey(g, o)] || [];
// the choices nobody picked yet (their ids, in order)
const unpickedOf = (scenes: Scene[], approvals: Record<string, string[]>) => {
  const gs = [...new Set(scenes.flatMap((s) => s.lines.filter((l) => l.ch).map((l) => l.ch!.g)))];
  return gs.filter((g) => !Object.keys(approvals || {}).some((k) => k.startsWith(`pick:${g}:`) && (approvals[k] || []).length));
};
// one way through the script (each choice as picked, else its first option) - the length counts a choice once
function oneWay(scenes: Scene[], approvals: Record<string, string[]>): Scene[] {
  const picked: Record<string, string> = {}, first: Record<string, string> = {};
  for (const [k, v] of Object.entries(approvals || {})) { const m = /^pick:([^:]+):(.+)$/.exec(k); if (m && (v || []).length) picked[m[1]] = m[2]; }
  return scenes.map((s) => ({ ...s, lines: s.lines.filter((l) => { if (!l.ch) return true; if (!first[l.ch.g]) first[l.ch.g] = l.ch.o; return (picked[l.ch.g] || first[l.ch.g]) === l.ch.o; }) }));
}
// to the first choice nobody picked (the approve button asks for a pick first)
function toChoice(g: string) {
  const el = document.querySelector(`[data-choice="${g}"]`) as HTMLElement | null;
  if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}

const hasWords = (l: Line) => !!String(l.text || '').trim() || Object.values(l.fields || {}).some((v) => String(v || '').trim());
const fine = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: fine)').matches;

// a person with no picture: their initial on a colour of their own (the same name = the same colour)
function hueOf(name: string) { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
function Initial({ name, color, className = '' }: { name: string; color?: string; className?: string }) {
  const style = color ? { background: color } : { background: `hsl(${hueOf(name)} 42% 42%)` };
  return <span className={`cv-av ${className}`} style={style} aria-hidden="true">{(name.trim()[0] || '?').toUpperCase()}</span>;
}
function Face({ name, src, color }: { name: string; src?: string; color?: string }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <Initial name={name} color={color} />;
  return <span className="cv-av"><img src={src} alt="" loading="lazy" onError={() => setBad(true)} /></span>;
}

// who is in the script, with a link to each one's page on the site - the customer gets to know how they talk before reading (his ask 2026-12-08)
function CastStrip({ scenes, speakers }: { scenes: Scene[]; speakers: SpeakerConfig[] }) {
  const { data } = useCtx();
  const pages = data.pages || {};
  const names = [...new Set(scenes.flatMap((s) => s.lines.filter((l) => l.type !== 'direction').map((l) => speakers.find((x) => x.id === l.speaker)?.name || '')))].filter((n) => n && pages[n]);
  if (!names.length) return null;
  return (
    <div className="cv-cast">
      <span className="cv-cast-t">הכירו את הדמויות</span>
      <div className="cv-cast-row">
        {names.map((n) => (
          <a key={n} className="cv-cast-a" href={pages[n]} target="_blank" rel="noopener" title={`הדף של ${n} בשלומיוורס - הסרטונים שלו, ואיך הוא מדבר`}>
            <Face name={n} src={data.faces?.[n]} color={speakers.find((x) => x.name === n)?.color} /><b>{n}</b><Icon n="chevLeft" size={14} />
          </a>
        ))}
      </div>
    </div>
  );
}

// the round pill: one pill; with earlier rounds it opens a short list - the current round, then each earlier one (his ask 2026-12-08)
function RoundPick({ round, of, past, onPick }: { round: number; of: number; past: { n: number; at: number | null }[]; onPick: (n: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', off); window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', off); window.removeEventListener('keydown', esc); };
  }, [open]);
  const label = <>סבב {round}{round <= of ? ` מתוך ${of}` : ''}</>;
  if (!past.length) return <span className="cv-pill on"><Icon n="round" size={15} />{label}</span>;
  const day = (t: number | null) => (t ? new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : '');
  return (
    <div className="cv-rp" ref={ref}>
      <button className={`cv-pill on cv-rp-btn${open ? ' open' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" title="מעבר בין הסבבים">
        <Icon n="round" size={15} />{label}<Icon n="chevDown" size={15} />
      </button>
      {open && (
        <div className="cv-rp-menu" role="menu">
          <span className="cv-rp-t">הסבבים של התסריט</span>
          <button role="menuitem" className="cv-rp-i on" onClick={() => setOpen(false)}><b>סבב {round}</b><span>הנוכחי</span><Icon n="check" size={15} /></button>
          {[...past].reverse().map((p) => (
            <button key={p.n} role="menuitem" className="cv-rp-i" onClick={() => { setOpen(false); onPick(p.n); }}>
              <b>סבב {p.n}</b><span>{day(p.at) ? `נשלח ב־${day(p.at)}` : 'עם ההערות'}</span><Icon n="chevLeft" size={15} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// an earlier round, read-only (his ask 2026-12-08): the script as it was then, each line with that round's comments under it,
// and a mark on a line that changed or left since; the words around it at the end
type Past = { n: number; at: number | null; title: string; subtitle: string; scenes: Scene[]; speakers: SpeakerConfig[]; columns: { id: string; name: string }[];
  pov: string; caption: string; end: (EndCap | string)[]; faces: Record<string, string>; pages: Record<string, string>; comments: Comment[] };
function PastRound({ n, onClose }: { n: number; onClose: () => void }) {
  const { data, script } = useCtx();
  const [p, setP] = useState<Past | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  useEffect(() => {
    if (!script?.sid) return;
    fetch(`/script-api?id=${encodeURIComponent(script.sid)}&round=${n}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(r))).then(setP).catch(() => setErr(true));
  }, [n, script?.sid]);
  const nowText = new Map(data.scenes.flatMap((s) => s.lines.map((l) => [l.id, String(l.text || '').trim()])));
  const cols = (p?.columns || []).length ? p!.columns : [{ id: 'text', name: '' }];
  const val = (l: Line, id: string, i: number) => String((i === 0 ? l.text || l.fields?.[id] : l.fields?.[id]) || '').trim();
  const day = p?.at ? new Date(p.at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : '';
  const ends = endsOf(p?.end);
  const notes = (id: string) => (p?.comments || []).filter((c) => c.lineId === id);
  const Note = ({ c }: { c: Comment }) => (
    <div className={`cv-c${c.owner ? ' own' : ''}`}>
      {c.owner ? <span className="cv-av cv-av-verse"><img src={LOGO} alt="" /></span> : <Initial name={c.author} />}
      <div className="cv-c-b"><div className="cv-c-h"><b>{c.author}</b>{c.owner && <span className="cv-tag">שלומיוורס</span>}<time>{when(c.createdAt)}</time>{c.resolved && <span className="cv-past-ok"><Icon n="check" size={12} />טופל</span>}</div><p>{c.text}</p></div>
    </div>
  );
  return createPortal(<div className="cv cv-portal">
    <div className="cv-past" role="dialog" aria-modal="true" aria-label={`סבב ${n}`}>
      <div className="cv-past-bar">
        <div><b>סבב {n}</b><span>{day ? `כפי שנשלח ב־${day} · ` : ''}לקריאה בלבד</span></div>
        <button className="cv-past-back" onClick={onClose}>לסבב {script?.round}<Icon n="chevLeft" size={15} /></button>
      </div>
      <div className="cv-past-in">
        {err ? <p className="cv-past-msg">לא הצלחנו לטעון את סבב {n}.</p> : !p ? <p className="cv-past-msg">טוען...</p> : <>
          <h1>{p.title}</h1>
          {p.subtitle && <p className="cv-sub">{p.subtitle}</p>}
          <article className="cv-card cv-past-card">
            {p.scenes.map((sc, si) => (
              <section key={sc.id} className="cv-scene">
                <header className="cv-scene-h"><span className="cv-scene-n">סצנה {si + 1}{p.scenes.length > 1 ? ` מתוך ${p.scenes.length}` : ''}</span><h2>{sc.title}</h2></header>
                {sc.lines.filter(hasWords).map((l) => {
                  const dir = l.type === 'direction', sp = p.speakers.find((x) => x.id === l.speaker), name = dir ? 'בימוי' : sp?.name || '';
                  const was = String(l.text || '').trim(), now = nowText.get(l.id);
                  const mark = now === undefined ? 'ירדה' : now !== was ? 'השתנתה' : '';
                  const ns = notes(l.id);
                  return (
                    <div key={l.id} className={`cv-line${dir ? ' dir' : ''}${ns.length ? ' has' : ''}`}>
                      <div className="cv-row">
                        {dir ? <span className="cv-dir-ic" aria-hidden="true"><Icon n="clapper" size={18} /></span> : <Face name={name} src={p.faces?.[name]} color={sp?.color} />}
                        <div className="cv-txt">
                          {!dir && <b className="cv-who" style={{ color: sp?.color }}>{name}</b>}
                          {mark && <span className={`cv-past-mk${now === undefined ? ' gone' : ''}`}>{mark} בסבב {script?.round}</span>}
                          {cols.map((c, i) => { const v = val(l, c.id, i); return v ? <p key={c.id} className="cv-say">{cols.length > 1 && i > 0 ? <span className="cv-col">{c.name}: </span> : null}{v}</p> : null; })}
                        </div>
                      </div>
                      {ns.length > 0 && <div className="cv-thread open cv-past-th">{ns.map((c) => <Note key={c.id} c={c} />)}</div>}
                    </div>
                  );
                })}
              </section>
            ))}
            <div className="cv-end">סוף התסריט · סבב {n}</div>
          </article>
          {(p.pov || ends.length > 0 || p.caption) && (
            <section className="cv-past-around">
              {p.pov && <div><span className="cv-ar-l">הטקסט על הסרטון</span><p>{p.pov}</p>{notes('pov').map((c) => <Note key={c.id} c={c} />)}</div>}
              {ends.map((e, i) => <div key={i}><span className="cv-ar-l">כיתוב סיום {i + 1}{(p as Past & { qr?: string }).qr && i === ends.length - 1 ? ' · עם QR' : ''}</span><p>{e.text || e.see}</p>{notes(`end-${i + 1}`).map((c) => <Note key={c.id} c={c} />)}</div>)}
              {p.caption && <div><span className="cv-ar-l">הכיתוב לרשתות</span><p>{p.caption}</p></div>}
            </section>
          )}
        </>}
      </div>
    </div></div>, document.body);
}

function when(t: number) {
  const d = new Date(t), now = new Date();
  const hm = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === now.toDateString() ? `היום ${hm}` : `${d.getDate()}/${d.getMonth() + 1} ${hm}`;
}

export function CustomerPage() {
  const { data, script, comments, preview, setMode, setActiveLineId, owner, updateMeta } = useCtx();
  const own = owner && !preview;
  const ap = useApproval();
  const [sheet, setSheet] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [pastN, setPastN] = useState(0);  // an earlier round open (read-only)
  const closeHelp = () => { setHelp(false); try { localStorage.setItem(HELP_SEEN, '1'); } catch { /* */ } };
  useEffect(() => {   // the first visit of a customer (not his page, not a closed script): the window opens by itself
    if (!script || owner || preview || script.status !== 'open') return;
    try { if (localStorage.getItem(HELP_SEEN) !== '1') setHelp(true); } catch { /* */ }
  }, [!!script, owner, preview]);  // eslint-disable-line react-hooks/exhaustive-deps
  // the script alone, the comments folded (his ask 2026-12-04) - remembered on this browser; a line's count still opens its thread
  const [quiet, setQuiet] = useState(() => { try { return localStorage.getItem('cv-quiet') === '1'; } catch { return false; } });
  const fold = () => setQuiet((q) => { try { localStorage.setItem('cv-quiet', q ? '0' : '1'); } catch { /* */ } return !q; });
  const jumpRef = useRef(-1);
  if (!script) return null;

  const closed = !own && script.status !== 'open';
  // the length = the spoken words only (the first column - a "נראה" cell isn't said)
  const total = oneWay(data.scenes, data.approvals).reduce((n, sc) => n + getSceneDuration(sc, data.timing, [{ id: 'text', name: '' }], data.speakers), 0);
  const scenes = data.scenes.map((s) => ({ ...s, lines: s.lines.filter(hasWords) })).filter((s) => s.lines.length);
  const order = [...scenes.flatMap((s) => s.lines.map((l) => l.id)), ...fieldIds(data)];  // (+ the text on the video / end captions - they take comments too)
  const open = comments.filter((c) => !c.resolved && !c.owner && order.includes(c.lineId));  // (the customers' own - his replies aren't "comments on the script")
  const noted = order.filter((id) => open.some((c) => c.lineId === id));
  const print = () => setTimeout(() => window.print(), 50);

  // the panel's "next comment": the lines that have comments, one after another
  const jump = () => {
    if (!noted.length) return;
    jumpRef.current = (jumpRef.current + 1) % noted.length;
    const id = noted[jumpRef.current];
    const el = [...document.querySelectorAll(`[data-line-id="${id}"]`)].find((x) => (x as HTMLElement).offsetParent);
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.remove('flash'); void (el as HTMLElement).offsetWidth; el.classList.add('flash');
  };

  return (
    <div className={`cv ${closed ? 'cv-closed' : ''}${quiet ? ' cv-quiet' : ''}`}>
      {preview && <div className="cv-preview" role="note"><span>תצוגה מקדימה: כך הלקוח רואה את התסריט</span><button onClick={() => { setActiveLineId(null); setMode('edit'); }}>חזרה לעריכה</button></div>}

      <header className={`cv-hero${own ? ' cv-own' : ''}`}>
        {own ? (
          <div className="cv-otop">
            {/* a customer's script goes back to its customer (Backstage → /customers/<id>/ - the scripts are inside it, 2026-12-06) */}
            {script.cslug ? <a className="cv-home" href={`/customers/${script.cslug}/`}><Icon n="chevRight" size={16} />{script.brand || 'הלקוח'}</a>
              : <a className="cv-home" href="/script/"><Icon n="chevRight" size={16} />כל התסריטים</a>}
            <div className="cv-tools">
              <SaveState />
              {comments.some((c) => !c.resolved && order.includes(c.lineId)) && (
                <button className={`cv-chip${quiet ? ' on' : ''}`} onClick={fold} aria-pressed={quiet} title={quiet ? 'להציג את ההערות מתחת לשורות' : 'לקרוא את התסריט בלי ההערות'}>
                  <Icon n="comment" size={15} /><span className="cv-wide">{quiet ? 'הצגת הערות' : 'הסתרת הערות'}</span>
                </button>
              )}
              <span className="cv-oacts"><OwnerActs chip /></span>
            </div>
          </div>
        ) : <div className="cv-tools">
          {ap.reviewerName && !preview && !closed && (
            <button className="cv-chip" onClick={() => setNameOpen(true)} title="החלפת שם"><Icon n="user" size={15} /><span>{ap.reviewerName}</span></button>
          )}
          {comments.some((c) => !c.resolved && order.includes(c.lineId)) && (
            <button className={`cv-chip${quiet ? ' on' : ''}`} onClick={fold} aria-pressed={quiet} title={quiet ? 'להציג את ההערות מתחת לשורות' : 'לקרוא את התסריט בלי ההערות'}>
              <Icon n="comment" size={15} /><span className="cv-wide">{quiet ? 'הצגת הערות' : 'הסתרת הערות'}</span>
            </button>
          )}
          {!closed && <button className="cv-chip cv-q" onClick={() => setHelp(true)} title="איך זה עובד" aria-label="איך זה עובד">?</button>}
          <button className="cv-chip" onClick={print} title="הדפסה או שמירה כ־PDF"><Icon n="print" size={15} /><span className="cv-wide">הדפסה</span></button>
        </div>}
        <div className="cv-logos">
          {(script.logo || script.brand) && (
            <span className="cv-client">
              {script.logo ? <img className="cv-brand-img" src={script.logo} alt={script.brand || ''} /> : <span className="cv-brand">{script.brand}</span>}{/* the logo alone when there is one (his ask 2026-12-06) */}
            </span>
          )}
          {(script.logo || script.brand) && <i aria-hidden="true">×</i>}
          <img className="cv-verse" src={LOGO} alt="שלומיוורס" />
        </div>
        {!!script.num && <div className="cv-num">{numHe(script.num, script.of || 0)}</div>}
        {own ? (
          <>
            <h1><EditText single className="cv-ed-h1" value={data.title} max={160} label="שם התסריט" placeholder="שם התסריט" onSave={(v) => v && updateMeta({ title: v })} /></h1>
            <EditText single className="cv-sub" value={data.subtitle} max={200} label="שורה מתחת לשם" placeholder="שורה מתחת לשם (לא חובה)" onSave={(v) => updateMeta({ subtitle: v })} />
          </>
        ) : <h1>{data.title}</h1>}
        {!own && data.subtitle && <p className="cv-sub">{data.subtitle}</p>}
        <div className="cv-pills">
          <RoundPick round={script.round} of={script.rounds} past={data.past || []} onPick={setPastN} />
          <span className="cv-pill"><Icon n="clock" size={15} />{lengthHe(data.lengthSec || total)}</span>
          <span className="cv-pill"><Icon n="layers" size={15} />{scenes.length === 1 ? 'סצנה אחת' : `${scenes.length} סצנות`}</span>
        </div>
        <CastStrip scenes={scenes} speakers={data.speakers} />
        {data.description && <p className="cv-desc cv-print-only">{data.description}</p>}
      </header>

      <div className={`cv-body${own || data.pov || data.caption || (data.end || []).length ? ' has-meta' : ''}`}>
        {/* wide desktop: the video's own words on the right of the script, the approval on the left (his ask 2026-12-06) */}
        <aside className="cv-meta" aria-label="על הסרטון">
          <div className="cv-side-in"><AroundBox where="d" /><BrandBox where="d" /></div>
        </aside>
        <main className="cv-main">
          <AboutBox where="m" />
          <MobileStatus />
          <article className="cv-card" aria-label="התסריט">
            {scenes.map((scene, i) => <CvScene key={scene.id} scene={scene} index={i} total={scenes.length} speakers={data.speakers} closed={closed} />)}
            <div className="cv-end">סוף התסריט</div>
          </article>
          <MediaBox />
          <AroundBox where="m" />
          <BrandBox where="m" />
          <PrintStatus />
        </main>
        <aside className="cv-side" aria-label={own ? 'הגדרות התסריט' : 'אישור התסריט'}>
          <div className="cv-side-in">
            <AboutBox where="d" />
            <AroundBox where="d" />
            <BrandBox where="d" />
            <StatusBox />
            {noted.length > 0 && (
              <section className="cv-box cv-notes">
                <span><Icon n="comment" size={16} /><b>{open.length}</b> {open.length === 1 ? 'הערה על התסריט' : 'הערות על התסריט'}</span>
                <button className="cv-link" onClick={jump}>{noted.length > 1 ? 'להערה הבאה' : 'להערה'}<Icon n="chevLeft" size={15} /></button>
              </section>
            )}
            {own ? <SetupBox /> : <ApproveAction />}
          </div>
        </aside>
      </div>

      <MobileBar onOpen={() => setSheet(true)} />
      {sheet && <Sheet onClose={() => setSheet(false)} title={own ? 'הגדרות התסריט' : ap.approved ? 'התסריט אושר' : 'אישור התסריט'}>
        {own ? <><StatusBox /><SetupBox bare /></> : <><StatusBox bare /><ApproveAction onPickFirst={() => setSheet(false)} /></>}
      </Sheet>}
      {nameOpen && <NameModal onClose={() => setNameOpen(false)} />}
      {help && <HelpModal onClose={closeHelp} />}
      {pastN > 0 && <PastRound n={pastN} onClose={() => setPastN(0)} />}
    </div>
  );
}

/* ---------- the script ---------- */

function CvScene({ scene, index, total, speakers, closed }: { scene: Scene; index: number; total: number; speakers: SpeakerConfig[]; closed: boolean }) {
  return (
    <section className="cv-scene">
      <header className="cv-scene-h">
        <span className="cv-scene-n">סצנה {index + 1}{total > 1 ? ` מתוך ${total}` : ''}</span>
        <h2>{scene.title}</h2>
      </header>
      {segsOf(scene.lines).map((sg) => ('g' in sg
        ? <CvChoice key={sg.g} g={sg.g} opts={sg.opts} sceneId={scene.id} speakers={speakers} closed={closed} />
        : <CvLine key={sg.line.id} line={sg.line} sceneId={scene.id} first={sg.i === 0} speakers={speakers} closed={closed} />))}
    </section>
  );
}

// a choice: its options side by side (stacked on a phone), each with its title, its word, its lines (comments as usual) and
// one button - the customer marks one; his page shows who picked what
const LETTERS = 'אבגדהוזחטי';
function CvChoice({ g, opts, sceneId, speakers, closed }: { g: string; opts: Opt[]; sceneId: string; speakers: SpeakerConfig[]; closed: boolean }) {
  const { data, owner, preview, reviewerName, setReviewerName, pick, save } = useCtx();
  const look = owner;  // his page / his customer view: who picked what, nothing to press
  const [asking, setAsking] = useState<string | null>(null);  // the option waiting for a name
  const [nameInput, setNameInput] = useState('');
  const [all, setAll] = useState(false);  // a picked choice opened again ("בחירת גרסה אחרת")
  const approvals = data.approvals || {};
  const mine = (o: string) => !!reviewerName && pickedBy(approvals, g, o).includes(reviewerName);
  const any = opts.some((x) => pickedBy(approvals, g, x.o).length);
  const go = (o: string, name: string) => {
    if (reviewerName !== name) setReviewerName(name);
    const off = mine(o) && name === reviewerName;  // (a second tap on their own pick takes it back)
    pick(g, off ? '' : o, name);
    setAsking(null);
    if (!off) setAll(false);  // picked: the version goes back into the conversation
    setTimeout(() => save(), 50);
  };
  const tap = (o: string) => (reviewerName ? go(o, reviewerName) : setAsking(o));
  const unpick = () => { if (!reviewerName) return; pick(g, '', reviewerName); setTimeout(() => save(), 50); };  // their pick taken back
  const can = !look && !closed;
  // picked (his ask 2026-12-17): the chosen version reads as part of the conversation - a slim mark above its lines, and a
  // way to see / choose the other version(s) again
  const chosen = opts.find((x) => mine(x.o)) || opts.find((x) => pickedBy(approvals, g, x.o).length);
  if (chosen && !all) {
    const by = pickedBy(approvals, g, chosen.o), me = mine(chosen.o);
    return (
      <div className="cv-chosen" data-choice={g}>
        <div className="cv-chosen-h">
          <span className="cv-chosen-ic" aria-hidden="true"><Icon n="check" size={13} /></span>
          <span className="cv-chosen-t">{me ? 'הגרסה שבחרתם' : 'הגרסה שנבחרה'}: <b>{chosen.t}</b>{!me && by.length > 0 && <small> · {by.join(', ')}</small>}</span>
          <span className="cv-chosen-acts">
            <button className="cv-chosen-x" onClick={() => setAll(true)}>{can ? 'בחירת גרסה אחרת' : `כל ${opts.length === 2 ? 'שתי' : opts.length} הגרסאות`}</button>
            {can && me && <button className="cv-chosen-x cv-chosen-off" onClick={() => { unpick(); setAll(true); }}>ביטול הבחירה</button>}
          </span>
        </div>
        {chosen.lines.map((line, i) => <CvLine key={line.id} line={line} sceneId={sceneId} first={i === 0} speakers={speakers} closed={closed} />)}
      </div>
    );
  }
  return (
    <div className={`cv-choice${any ? ' has-pick' : ''}`} data-choice={g}>
      <div className="cv-choice-h">
        <span className="cv-choice-ic" aria-hidden="true"><Icon n="layers" size={16} /></span>
        <b>לבחירתכם</b>
        <span>{opts.length === 2 ? 'שתי גרסאות' : `${opts.length} גרסאות`} לקטע הזה{can ? ' · בוחרים אחת' : ''}</span>
        {any && <button className="cv-chosen-x cv-choice-back" onClick={() => setAll(false)}>סגירה</button>}
      </div>
      <div className={`cv-opts n${Math.min(opts.length, 3)}`}>
        {opts.map((op, k) => {
          const by = pickedBy(approvals, g, op.o), on = by.length > 0, me = mine(op.o);
          return (
            <div key={op.o} className={`cv-opt${on ? ' on' : ''}${me ? ' me' : ''}`}>
              <div className="cv-opt-h">
                <span className="cv-opt-l" aria-hidden="true">{on ? <Icon n="check" size={15} /> : LETTERS[k] || k + 1}</span>
                <div className="cv-opt-tt"><b>{op.t}</b>{op.n && <p>{op.n}</p>}</div>
              </div>
              <div className="cv-opt-b">
                {op.lines.map((line, i) => <CvLine key={line.id} line={line} sceneId={sceneId} first={i === 0} speakers={speakers} closed={closed} />)}
              </div>
              <div className="cv-opt-f">
                {can ? (
                  <button className={`cv-opt-pick${me ? ' me' : ''}`} onClick={() => tap(op.o)} aria-pressed={me}>
                    {me ? <><Icon n="check" size={16} />בחרתם בגרסה הזו</> : 'בוחרים בגרסה הזו'}
                  </button>
                ) : look && !on ? <span className="cv-opt-none">{preview ? 'כאן הלקוח בוחר' : 'לא נבחרה'}</span> : null}
                {can && me && <button className="cv-chosen-x cv-opt-off" onClick={unpick}>ביטול הבחירה</button>}
                {on && !(me && by.length === 1) && <span className="cv-opt-by"><Icon n="check" size={13} />{me ? `נבחרה גם ע״י ${by.filter((n) => n !== reviewerName).join(', ')}` : `נבחרה ע״י ${by.join(', ')}`}</span>}
              </div>
              {asking === op.o && (
                <div className="cv-name cv-opt-name">
                  <span>בשם מי בוחרים?</span>
                  <div className="cv-name-row">
                    {(data.approvers || []).map((a) => <button key={a} type="button" className="cv-name-pick" onClick={() => go(op.o, a)}>{a}</button>)}
                    <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={60} placeholder={(data.approvers || []).length ? 'או שם אחר' : 'השם שלך'}
                      onKeyDown={(e) => { if (e.key === 'Enter' && nameInput.trim().length > 1) go(op.o, nameInput.trim()); }} />
                    <button type="button" className="cv-send" disabled={nameInput.trim().length < 2} onClick={() => go(op.o, nameInput.trim())}>בחירה</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CvLine({ line, sceneId, first, speakers, closed }: { line: Line; sceneId: string; first: boolean; speakers: SpeakerConfig[]; closed: boolean }) {
  const { data, activeLineId, setActiveLineId, owner, preview, updateLineField } = useCtx();
  const own = owner && !preview;
  const { unresolved } = useThread(line.id, sceneId);
  const isDirection = line.type === 'direction';
  const sp = speakers.find((s) => s.id === line.speaker) || speakers.find((s) => s.id === 'direction');
  const name = isDirection ? 'בימוי' : sp?.name || '';
  const open = activeLineId === line.id;
  const n = unresolved.length;
  const columns = colsOf(data.columns);
  // the first column = the spoken words (line.text - what the Studio's Reader edits); the others = the line's own cells
  const value = (colId: string, i: number) => (i === 0 ? line.text || line.fields?.[colId] || '' : line.fields?.[colId] || '');
  const cells = columns.map((c, i) => ({ c, i, v: String(value(c.id, i) || '').trim() })).filter((x) => x.v || (own && x.i > 0));
  const toggle = () => setActiveLineId(open ? null : line.id);
  const canOpen = !closed || n > 0;
  const tog = (line as { together?: boolean }).together;

  return (
    <div className={`cv-line${isDirection ? ' dir' : ''}${n ? ' has' : ''}${open ? ' open' : ''}${sp?.isSilent ? ' silent' : ''}`} data-line-id={line.id}>
      <div className="cv-row" onClick={(e) => {
        if (!canOpen || (e.target as HTMLElement).closest('a, button, textarea, input')) return;  // (a tap on the phone too - "לוחצים על שורה כדי להעיר עליה")
        if (String(window.getSelection?.() || '').trim()) return;  // selecting words to copy - not a click on the line
        toggle();
      }}>
        {isDirection ? <span className="cv-dir-ic" aria-hidden="true"><Icon n="clapper" size={18} /></span> : data.pages?.[name] ? <a className="cv-av-a" href={data.pages[name]} target="_blank" rel="noopener" title={`הדף של ${name} בשלומיוורס`} aria-label={`הדף של ${name} בשלומיוורס`}><Face name={name} src={data.faces?.[name]} color={sp?.color} /></a> : <Face name={name} src={data.faces?.[name]} color={sp?.color} />}
        <div className="cv-txt">
          {!isDirection && <b className="cv-who" style={{ color: sp?.color }}>{name}</b>}
          {tog && first && <span className="cv-tog">בו זמנית</span>}
          {cells.map(({ c, i, v }) => (own && i > 0 ? (
            <div key={c.id} className="cv-cell"><span className="cv-col">{c.name}</span>
              <EditText className="cv-ed-cell" value={line.fields?.[c.id] || ''} label={`${c.name} - ${name}`} placeholder={c.name} max={4000}
                onSave={(nv) => updateLineField(sceneId, line.id, c.id, nv)} />
            </div>
          ) : (
            <p key={c.id} className="cv-say">{columns.length > 1 && i > 0 ? <span className="cv-col">{c.name}: </span> : null}{v}</p>
          )))}
        </div>
        {canOpen && (
          <button className={`cv-cm${n ? ' on' : ''}`} onClick={toggle} aria-expanded={open}
            aria-label={n ? `${n} הערות על השורה` : 'הערה על השורה'} title={n ? 'הערות על השורה' : 'הערה על השורה'}>
            <Icon n="comment" size={17} />{n > 0 ? <b>{n}</b> : <span className="cv-cm-t">הערה</span>}
          </button>
        )}
      </div>
      {(n > 0 || open) && <CvThread line={line} sceneId={sceneId} open={open} closed={closed} />}
    </div>
  );
}

function CvThread({ line, sceneId, open, closed }: { line: Line; sceneId: string; open: boolean; closed: boolean }) {
  const { reviewerName, setReviewerName, data, preview, setActiveLineId } = useCtx();
  const { mine, unresolved, resolved, canDelete, remove, submit, resolve } = useThread(line.id, sceneId);  // (mine = his own page: straight to the record)
  const [input, setInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [askDel, setAskDel] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const needsName = !reviewerName && !mine;
  const name = mine ? 'שלומי' : reviewerName || nameInput.trim();
  const ready = !!input.trim() && name.length >= 2;
  const writing = open && !preview && (mine || !closed);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      boxRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      taRef.current?.focus({ preventScroll: true });
    }, 40);
    return () => clearTimeout(t);
  }, [open]);

  const send = () => {
    if (!ready) return;
    if (needsName) setReviewerName(name);
    submit(input, name);
    setInput('');
  };
  const close = () => { setActiveLineId(null); setInput(''); };

  const item = (c: Comment) => (
    <div key={c.id} className={`cv-c${c.owner ? ' own' : ''}`}>
      {c.owner ? <span className="cv-av cv-av-verse"><img src={LOGO} alt="" /></span> : <Initial name={c.author} />}
      <div className="cv-c-b">
        <div className="cv-c-h"><b>{c.author}</b>{c.owner && <span className="cv-tag">שלומיוורס</span>}<time>{when(c.createdAt)}</time>
          {(mine || !closed) && canDelete(c) && (askDel === c.id
            ? <span className="cv-c-del"><button className="danger" onClick={() => { setAskDel(null); remove(c.id); }}>למחוק</button><button onClick={() => setAskDel(null)}>ביטול</button></span>
            : <span className="cv-c-del">
                {mine && !c.owner && (c.resolved
                  ? <button onClick={() => resolve(c.id, false)}>להחזיר</button>
                  : <button className="ok" onClick={() => resolve(c.id)}><Icon n="check" size={12} />טופל</button>)}
                <button onClick={() => setAskDel(c.id)}>מחיקה</button>
              </span>)}
        </div>
        <p>{c.text}</p>
      </div>
    </div>
  );

  return (
    <div ref={boxRef} className={`cv-thread${open ? ' open' : ''}`}>
      {unresolved.map(item)}
      {open && resolved.length > 0 && (
        <details className="cv-resolved"><summary>טופלו ({resolved.length})</summary>{resolved.map(item)}</details>
      )}
      {open && preview && <p className="cv-ro">כך הלקוח רואה את ההערות. כדי להגיב, חזרו לעריכה.</p>}
      {writing ? (
        <div className="cv-compose">
          <textarea ref={taRef} value={input} rows={2} maxLength={2000}
            placeholder={mine ? (unresolved.length ? 'תשובה ללקוח...' : 'הערה על השורה - הלקוח יראה אותה') : unresolved.length ? 'תגובה...' : 'מה תרצו לשנות או לשאול על השורה הזאת?'}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { e.preventDefault(); close(); }
              else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || (fine() && !e.shiftKey))) { e.preventDefault(); send(); }
            }} />
          {needsName && (
            <div className="cv-name">
              <span>השם שלך, כדי שנדע מי כתב</span>
              <div className="cv-name-row">
                {(data.approvers || []).map((a) => (
                  <button key={a} type="button" className={`cv-name-pick${nameInput.trim() === a ? ' on' : ''}`} onClick={() => setNameInput(a)}>{a}</button>
                ))}
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} maxLength={60}
                  placeholder={(data.approvers || []).length ? 'או שם אחר' : 'השם שלך'}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} />
              </div>
            </div>
          )}
          <div className="cv-compose-f">
            <span className="cv-keys">Enter לשליחה · Shift+Enter לשורה חדשה</span>
            <button type="button" className="cv-link" onClick={close}>ביטול</button>
            <button type="button" className="cv-send" disabled={!ready} onClick={send}><Icon n="send" size={15} />שליחה</button>
          </div>
        </div>
      ) : !open && !closed && !preview ? (
        <button className="cv-reply" onClick={() => setActiveLineId(line.id)}>תגובה</button>
      ) : null}
    </div>
  );
}

/* ---------- the approval ---------- */

function ApproverList() {
  const ap = useApproval();
  const { owner, preview } = useCtx();
  const edit = owner && !preview && !ap.approved;  // his own page: who has to approve, + / x
  const { remove } = useApprovers();
  const add = edit ? <AddApprover /> : null;
  if (!ap.people.length) return <><p className="cv-muted">{ap.look ? 'לא הוגדרו מאשרים - מי שפותח את הקישור מאשר בשמו.' : 'כותבים שם ומאשרים - ומכאן התסריט עובר לצילום.'}</p>{add}</>;
  return (
    <>
    <ul className="cv-people">
      {ap.people.map((n) => {
        const ok = ap.done.includes(n);
        return (
          <li key={n} className={ok ? 'ok' : ''}>
            <Initial name={n} />
            <span className="cv-p-name">{n}</span>
            <span className="cv-p-end">
              {ok && !ap.look && n === ap.reviewerName && !ap.approved && <button className="cv-link cv-undo" disabled={ap.saving} onClick={() => ap.undo(n)}>ביטול</button>}
              <span className={`cv-p-state${ok ? ' ok' : ''}`}>{ok ? <><Icon n="check" size={14} />אושר</> : 'טרם אושר'}</span>
              {edit && <button className="cv-p-x" onClick={() => remove(n)} aria-label={`הסרת ${n} מהמאשרים`} title="הסרה"><Icon n="x" size={13} /></button>}
            </span>
          </li>
        );
      })}
    </ul>
    {add}
    </>
  );
}

function StatusBox({ bare }: { bare?: boolean }) {
  const ap = useApproval();
  if (!ap.script) return null;
  if (ap.approved) {
    return (
      <section className={`cv-box cv-done${bare ? ' bare' : ''}`}>
        <span className="cv-done-mark" aria-hidden="true"><Icon n="check" size={26} /></span>
        <h2>התסריט אושר</h2>
        <p>{ap.script.approvedBy.join(' · ')}{ap.script.approvedAt ? ` · ${dayHe(ap.script.approvedAt)}` : ''}</p>
        <p className="cv-done-next">תודה! מכאן ממשיכים לצילום.</p>
      </section>
    );
  }
  return (
    <section className={`cv-box cv-status${bare ? ' bare' : ''}`}>
      {!bare && <h2><Icon n="people" size={17} />סטטוס אישור</h2>}
      <ApproverList />
    </section>
  );
}

// "how this works" - a window behind the "?" in the top bar; opens by itself only the first time a customer comes in (his note
// 2026-12-06: the box in the panel just took room)
const HELP_SEEN = 'cv-help-seen';
function HelpModal({ onClose }: { onClose: () => void }) {
  const { named } = useApproval();
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="cv-back" onClick={onClose} />
      <div className="cv-modal cv-help" role="dialog" aria-modal="true" aria-label="איך זה עובד">
        <button className="cv-x" onClick={onClose} aria-label="סגירה"><Icon n="x" size={20} /></button>
        <h2>איך זה עובד</h2>
        <ol className="cv-next">
          <li><span>קוראים את התסריט</span></li>
          <li><span>לוחצים על שורה כדי להעיר עליה</span></li>
          <li><span>{named.length > 1 ? 'כשכל המאשרים מאשרים, התסריט עובר לצילום' : 'מאשרים - והתסריט עובר לצילום'}</span></li>
        </ol>
        <button className="cv-approve" onClick={onClose}>הבנתי</button>
      </div>
    </>
  );
}

function ApproveAction({ onPickFirst }: { onPickFirst?: () => void }) {
  const ap = useApproval();
  const { data } = useCtx();
  const [asking, setAsking] = useState<string | null>(null);
  const [needPick, setNeedPick] = useState(false);
  const [picking, setPicking] = useState(false);
  const [nameInput, setNameInput] = useState('');
  if (!ap.script || ap.approved) return null;

  const pending = ap.people.filter((n) => !ap.done.includes(n));
  const me = ap.reviewerName;
  const mePending = !!me && pending.includes(me);
  const meDone = !!me && ap.done.includes(me);
  const go = (n: string) => { setAsking(null); setPicking(false); ap.go(n); };
  const pick = (n: string) => (n === me ? go(n) : setAsking(n));

  if (ap.look) {
    return (
      <div className="cv-act">
        <button className="cv-approve" disabled><Icon n="check" size={20} />אישור התסריט</button>
        <p className="cv-muted">{ap.preview ? (ap.named.length ? 'כאן המאשרים מאשרים את התסריט.' : 'כאן הלקוח כותב את שמו ומאשר.') : 'האישור הוא של הלקוח.'}</p>
      </div>
    );
  }
  if (!ap.named.length && !me) {
    const ok = nameInput.trim().length > 1;
    return (
      <div className="cv-act">
        <label className="cv-label" htmlFor="cv-approve-name">מי מאשר/ת?</label>
        <input id="cv-approve-name" className="cv-field" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="השם שלך" maxLength={60}
          onKeyDown={(e) => { if (e.key === 'Enter' && ok) ap.setReviewerName(nameInput.trim()); }} />
        <button className="cv-approve" disabled={!ok} onClick={() => ap.setReviewerName(nameInput.trim())}>המשך לאישור</button>
      </div>
    );
  }
  if (asking) {
    return (
      <div className="cv-act cv-confirm">
        <p>לאשר את התסריט בשם <b>{asking}</b>?</p>
        <button className="cv-approve" disabled={ap.saving} onClick={() => go(asking)}><Icon n="check" size={20} />כן, לאשר בשם {asking}</button>
        <button className="cv-link" onClick={() => setAsking(null)}>לא עכשיו</button>
      </div>
    );
  }
  if (picking) {
    return (
      <div className="cv-act cv-confirm">
        <p>בשם מי מאשרים?</p>
        <div className="cv-picks">{pending.map((n) => <button key={n} className="cv-pick" onClick={() => pick(n)}><Initial name={n} />{n}</button>)}</div>
        <button className="cv-link" onClick={() => setPicking(false)}>ביטול</button>
      </div>
    );
  }
  if (meDone && pending.length) {
    return (
      <div className="cv-act">
        <p className="cv-wait"><Icon n="check" size={16} />אישרת את התסריט. מחכים לאישור של {pending.join(' ו')}.</p>
        <button className="cv-link" onClick={() => (pending.length === 1 ? setAsking(pending[0]) : setPicking(true))}>לאשר בשם {pending.length === 1 ? pending[0] : 'מישהו אחר'}</button>
      </div>
    );
  }
  const unpicked = unpickedOf(data.scenes, data.approvals);
  return (
    <div className="cv-act">
      <button className="cv-approve" disabled={ap.saving || !pending.length}
        onClick={() => {
          if (unpicked.length) { setNeedPick(true); onPickFirst?.(); setTimeout(() => toChoice(unpicked[0]), onPickFirst ? 260 : 0); return; }  // a version first
          if (mePending) go(me); else if (pending.length === 1) setAsking(pending[0]); else setPicking(true);
        }}>
        <Icon n="check" size={20} />אישור התסריט
      </button>
      {unpicked.length > 0 && needPick ? <p className="cv-pickfirst"><Icon n="layers" size={14} />קודם בוחרים גרסה בקטע &quot;לבחירתכם&quot;</p>
        : mePending && <p className="cv-muted">מאשרים בשם {me}</p>}
    </div>
  );
}

/* ---------- the phone: a status row at the top, the approve bar at the bottom ---------- */

// "a few words to the customer" (the record's description) as a box beside the script - what this video is about, what the
// next ones will cover (his ask 2026-12-06). Desktop: the top of the side panel; phone / tablet: a card above the script.
// His page: edited in the box (ChatGPT writes it too - save_script description).
function AboutBox({ where }: { where: 'd' | 'm' }) {
  const { data, owner, preview, updateMeta } = useCtx();
  const own = owner && !preview;
  if (!own && !String(data.description || '').trim()) return null;
  return (
    <section className={`cv-box cv-about cv-about-${where}`} aria-label="על הסרטון הזה">
      <h2><img className="cv-about-mark" src={LOGO} alt="" />על הסרטון הזה</h2>
      {own ? <EditText className="cv-about-t" value={data.description} label="על הסרטון הזה (ללקוח)" placeholder="כמה מילים ללקוח: על מה הסרטון הזה, ומה יבוא בסרטונים הבאים" max={3000} onSave={(v) => updateMeta({ description: v })} />
        : <p className="cv-about-t">{data.description}</p>}
    </section>
  );
}

// what goes around the video (his asks 2026-12-06): one short card - a row per field (the text on the video, each end caption,
// the social caption), cut to a line or two; a tap opens the whole thing in a window with its comments (and his editing).
// Desktop: the right column; narrower: the left panel; phone: under the script.
function AroundBox({ where }: { where: 'd' | 'm' }) {
  const { data, owner, preview } = useCtx();
  const own = owner && !preview;
  const [open, setOpen] = useState<string | null>(null);   // 'pov' | 'end-<n>' | 'caption'
  const [ends, setEnds] = useState(false);
  const pov = String(data.pov || '').trim(), caption = String(data.caption || '').trim(), end = endsOf(data.end);
  if (!own && !pov && !caption && !end.length) return null;
  return (
    <section className={`cv-box cv-around cv-around-${where}${!pov && !caption && !end.length ? ' cv-around-none' : ''}`} aria-label="מסביב לסרטון">
      <h2>מסביב לסרטון</h2>
      {(own || pov) && <div className="cv-ar-sec"><span className="cv-ar-l">הטקסט על הסרטון</span>
        <ARow id="pov" onOpen={setOpen} lead={<span className="cv-mini-phone"><i /></span>} text={pov || 'הוספת הטקסט על הסרטון'} empty={!pov} /></div>}
      {(own || end.length > 0) && <div className="cv-ar-sec"><span className="cv-ar-l">כיתובי סיום{own && end.length > 0 && <button className="cv-link cv-ar-edit" onClick={() => setEnds(true)}>עריכה</button>}</span>
        {end.map((e, i) => <ARow key={i} id={`end-${i + 1}`} onOpen={setOpen} lead={<b className="cv-ar-n">{i + 1}</b>} text={e.text || e.see || ''} pic={!!e.see} qr={!!data.qr && i === end.length - 1} />)}
        {own && !end.length && <ARow id="" onOpen={() => setEnds(true)} lead={<b className="cv-ar-n">+</b>} text="הוספת כיתובי סיום" empty />}</div>}
      {(own || caption) && <div className="cv-ar-sec"><span className="cv-ar-l">הכיתוב לרשתות</span>
        <button className="cv-mini-post" onClick={() => setOpen('caption')}><span className="cv-post-h"><img src={LOGO} alt="" /><b>shlomiverse</b></span><span className={`cv-clamp2${caption ? '' : ' empty'}`}>{caption || 'הוספת הכיתוב לרשתות'}</span></button></div>}
      {/* the windows go to the page's top level - inside the sticky column the script card painted over them (2026-12-06) */}
      {open && createPortal(<div className="cv cv-portal"><FieldModal id={open} onClose={() => setOpen(null)} onEditEnds={() => { setOpen(null); setEnds(true); }} /></div>, document.body)}
      {ends && createPortal(<div className="cv cv-portal"><EndModal onClose={() => setEnds(false)} /></div>, document.body)}
    </section>
  );
}
// the customer's own box (his ask 2026-12-08): the link they want in the comment under the post, and their own text for the post -
// they write it here, he gets it on Telegram and in ChatGPT (get_script); on his page it is read-only with copy buttons
function BrandBox({ where }: { where: 'd' | 'm' }) {
  const { data, owner, preview, script, reviewerName, setReviewerName } = useCtx();
  const own = owner && !preview;
  const fb = data.fromBrand || null;
  const [link, setLink] = useState(fb?.link || '');
  const [cap, setCap] = useState(fb?.caption || '');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<typeof fb>(fb);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => { setSaved(fb); if (!busy) { setLink(fb?.link || ''); setCap(fb?.caption || ''); } }, [fb?.at]);  // eslint-disable-line react-hooks/exhaustive-deps
  if (!script) return null;
  const closed = script.status !== 'open';
  const who = reviewerName || name.trim();
  const dirty = link.trim() !== (saved?.link || '') || cap.trim() !== (saved?.caption || '');
  const copy = (k: string, v: string) => navigator.clipboard?.writeText(v).then(() => { setCopied(k); setTimeout(() => setCopied(''), 1800); }).catch(() => { /* */ });
  const save = async () => {
    setErr('');
    if (link.trim() && !/^https?:\/\/\S+$/i.test(link.trim())) { setErr('הקישור צריך להתחיל ב־https://'); return; }
    if (who.length < 2) { setErr('כתבו את השם שלכם'); return; }
    setBusy(true);
    try {
      const r = await fetch('/script-api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'brand', id: script.sid, name: who, link: link.trim(), caption: cap.trim() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setErr(j.error === 'link' ? 'הקישור צריך להתחיל ב־https://' : 'לא נשמר - נסו שוב.');
      else { setSaved(j.fromBrand); if (!reviewerName) setReviewerName(who); }
    } catch { setErr('אין חיבור - נסו שוב.'); }
    setBusy(false);
  };
  if (own || preview) {
    if (!fb || (!fb.link && !fb.caption)) return own ? (
      <section className={`cv-box cv-brand cv-brand-${where}`}><h2><Icon n="link" size={16} />מהלקוח לפוסט</h2><p className="cv-brand-empty">כאן הלקוח מוסיף את הקישור לתגובה מתחת לפוסט ואת הטקסט שלו לפוסט. עוד לא מילאו.</p></section>) : null;
    return (
      <section className={`cv-box cv-brand cv-brand-${where}`}>
        <h2><Icon n="link" size={16} />מהלקוח לפוסט</h2>
        {fb.link && <div className="cv-brand-f"><span className="cv-ar-l">הקישור לתגובה</span><div className="cv-brand-ro"><a href={fb.link} target="_blank" rel="noopener" dir="ltr">{fb.link}</a><button className="cv-link" onClick={() => copy('l', fb.link)}>{copied === 'l' ? 'הועתק' : 'העתקה'}</button></div></div>}
        {fb.caption && <div className="cv-brand-f"><span className="cv-ar-l">הטקסט שלהם לפוסט</span><div className="cv-brand-ro"><p>{fb.caption}</p><button className="cv-link" onClick={() => copy('c', fb.caption)}>{copied === 'c' ? 'הועתק' : 'העתקה'}</button></div></div>}
        <p className="cv-brand-by">{fb.by}{fb.at ? ` · ${when(fb.at)}` : ''}</p>
      </section>
    );
  }
  if (closed && !fb) return null;
  return (
    <section className={`cv-box cv-brand cv-brand-${where}`}>
      <h2><Icon n="link" size={16} />מכם לפוסט</h2>
      <p className="cv-brand-hint">הקישור שתרצו בתגובה מתחת לפוסט, והטקסט שלכם לפוסט - נכניס אותם כמו שהם.</p>
      <label className="cv-brand-f"><span className="cv-ar-l">קישור לתגובה מתחת לפוסט</span>
        <input className="cv-mini" dir="ltr" value={link} disabled={closed} maxLength={500} placeholder="https://" onChange={(e) => setLink(e.target.value)} /></label>
      <label className="cv-brand-f"><span className="cv-ar-l">הטקסט שלכם לפוסט</span>
        <textarea className="cv-mini cv-brand-ta" value={cap} disabled={closed} maxLength={3000} rows={4} placeholder="הטקסט שתרצו שיופיע בפוסט" onChange={(e) => setCap(e.target.value)} /></label>
      {!closed && !reviewerName && dirty && <label className="cv-brand-f"><span className="cv-ar-l">השם שלכם</span><input className="cv-mini" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>}
      {err && <p className="cv-brand-err">{err}</p>}
      {!closed && <div className="cv-brand-act">
        {saved && !dirty ? <span className="cv-brand-ok"><Icon n="check" size={14} />נשמר{saved.by ? ` · ${saved.by}` : ''}</span> : <span />}
        <button className="cv-send" disabled={!dirty || busy} onClick={save}>{busy ? 'שומר...' : 'שמירה'}</button>
      </div>}
    </section>
  );
}

function ARow({ id, onOpen, lead, text, empty, pic, qr }: { id: string; onOpen: (id: string) => void; lead: ReactNode; text: string; empty?: boolean; pic?: boolean; qr?: boolean }) {
  const { unresolved } = useThread(id || '-', FIELD_SCENE);
  return (
    <button className={`cv-arow${empty ? ' empty' : ''}`} onClick={() => onOpen(id)} data-line-id={id || undefined}>
      {lead}<span className="cv-clamp1">{text}</span>
      {pic && <Icon n="film" size={13} />}
      {qr && <span className="cv-qr-tag">QR</span>}
      {unresolved.length > 0 && <span className="cv-ar-c"><Icon n="comment" size={12} />{unresolved.length}</span>}
      <Icon n="chevLeft" size={15} />
    </button>
  );
}
// the window: the whole field, drawn as what it is, with its comments (the text on the video / end captions); his editing in it
function FieldModal({ id, onClose, onEditEnds }: { id: string; onClose: () => void; onEditEnds: () => void }) {
  const { data, owner, preview, updateMeta, script } = useCtx();
  const own = owner && !preview;
  const closed = !!script && script.status !== 'open';
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const n = id.startsWith('end-') ? Number(id.slice(4)) : 0, e = n ? endsOf(data.end)[n - 1] : null;
  const title = id === 'pov' ? 'הטקסט על הסרטון' : id === 'caption' ? 'הכיתוב לרשתות' : `כיתוב סיום ${n}`;
  return (
    <>
      <div className="cv-back" onClick={onClose} />
      <div className="cv-modal cv-fm" role="dialog" aria-modal="true" aria-label={title}>
        <button className="cv-x" onClick={onClose} aria-label="סגירה"><Icon n="x" size={20} /></button>
        <h2>{title}</h2>
        {id === 'pov' && <div className="cv-phone"><div className="cv-phone-in">
          {own ? <EditText className="cv-pov-t" value={data.pov || ''} label="הטקסט על הסרטון" placeholder="הטקסט שמופיע על הסרטון" max={400} onSave={(v) => updateMeta({ pov: v })} />
            : <p className="cv-pov-t">{data.pov}</p>}</div></div>}
        {e && <>
          <div className="cv-poster cv-poster-big"><b>{n}</b>{e.text && <span>{e.text}</span>}{data.qr && n === endsOf(data.end).length && <img className="cv-qr" src={data.qr} alt="QR" />}</div>
          {data.qr && n === endsOf(data.end).length && <p className="cv-qr-note"><Icon n="check" size={13} />הקוד מופיע על הפוסטר הזה</p>}
          {e.see && <div className="cv-fm-see"><span className="cv-ar-l"><Icon n="film" size={13} />מה רואים שם</span><p>{e.see}</p></div>}
          {own && <button className="cv-ar-btn" onClick={onEditEnds}><Icon n="pen" size={15} />עריכת כיתובי הסיום</button>}
        </>}
        {id === 'caption' && <div className="cv-post"><div className="cv-post-h"><img src={LOGO} alt="" /><b>shlomiverse</b></div>
          {own ? <EditText className="cv-post-t" value={data.caption || ''} label="הכיתוב לרשתות" placeholder="הטקסט של הפוסט, עם האשטגים" max={3000} onSave={(v) => updateMeta({ caption: v })} />
            : <p className="cv-post-t">{String(data.caption || '').split(/(#[^\s#]+)/).map((x, i) => (x.startsWith('#') ? <em key={i}>{x}</em> : x))}</p>}</div>}
        {id !== 'caption' && <div className="cv-fm-talk"><span className="cv-ar-l"><Icon n="comment" size={13} />הערות</span>
          <div className="cv-field-thread"><CvThread line={{ id } as Line} sceneId={FIELD_SCENE} open={!closed || own} closed={closed} /></div></div>}
      </div>
    </>
  );
}
// comments on the words around the script: the text on the video ('pov') and each end caption ('end-<n>') take comments like a
// line - the same thread, the same approval round; the server knows these ids (targetsOf)
const fieldIds = (d: { pov?: string; end?: (EndCap | string)[] }) => [...(String(d.pov || '').trim() ? ['pov'] : []), ...(d.end || []).map((_, i) => `end-${i + 1}`)];
const FIELD_SCENE = 'around';

// end captions: {text, see}; an old one is a plain string (its text)
const endsOf = (a?: (EndCap | string)[]): EndCap[] => (a || []).map((x) => (typeof x === 'string' ? { text: x, see: '' } : { text: x.text || '', see: x.see || '' })).filter((x) => x.text.trim() || (x.see || '').trim());
// his window for the end captions (his ask 2026-12-06: several lines each + what is seen there): one card per caption
function EndModal({ onClose }: { onClose: () => void }) {
  const { data, updateMeta } = useCtx();
  const [items, setItems] = useState<EndCap[]>(() => { const e = endsOf(data.end); return e.length ? e : [{ text: '', see: '' }]; });
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const set = (i: number, k: keyof EndCap, v: string) => setItems((a) => a.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => setItems((a) => { const b = [...a]; const [x] = b.splice(i, 1); b.splice(i + d, 0, x); return b; });
  const save = () => { updateMeta({ end: items.map((x) => ({ text: x.text.trim(), see: (x.see || '').trim() })).filter((x) => x.text || x.see) }); onClose(); };
  return (
    <>
      <div className="cv-back" onClick={onClose} />
      <div className="cv-modal cv-endm" role="dialog" aria-modal="true" aria-label="כיתובי סיום">
        <button className="cv-x" onClick={onClose} aria-label="סגירה"><Icon n="x" size={20} /></button>
        <h2>כיתובי סיום</h2>
        <p className="cv-muted">מה מופיע אחרי הסרטון, לפי הסדר: הטקסט, ומה רואים שם.</p>
        <div className="cv-endm-list">
          {items.map((x, i) => (
            <div key={i} className="cv-endm-item">
              <div className="cv-endm-h"><b>{i + 1}</b><span>כיתוב סיום</span>
                <span className="cv-endm-acts">
                  {i > 0 && <button onClick={() => move(i, -1)} aria-label="למעלה" title="למעלה"><Icon n="chevDown" size={15} /></button>}
                  <button onClick={() => setItems((a) => a.filter((_, j) => j !== i))} aria-label="מחיקה" title="מחיקה"><Icon n="trash" size={15} /></button>
                </span>
              </div>
              <label>הטקסט<textarea rows={3} value={x.text} maxLength={800} placeholder="המילים על המסך - כמה שורות שצריך" onChange={(e) => set(i, 'text', e.target.value)} /></label>
              <label>מה רואים שם<textarea rows={2} value={x.see || ''} maxLength={800} placeholder="איזו תמונה, מי מופיע, הלוגו..." onChange={(e) => set(i, 'see', e.target.value)} /></label>
            </div>
          ))}
        </div>
        <button className="cv-endm-add" onClick={() => setItems((a) => [...a, { text: '', see: '' }])}><Icon n="plus" size={15} />עוד כיתוב סיום</button>
        <div className="cv-endm-f"><button className="cv-link" onClick={onClose}>ביטול</button><button className="cv-approve" onClick={save}>שמירה</button></div>
      </div>
    </>
  );
}

function MobileStatus() {
  const ap = useApproval();
  const { owner, preview } = useCtx();
  const own = owner && !preview;
  const [open, setOpen] = useState(false);
  if (!ap.script) return null;
  const pending = ap.people.filter((n) => !ap.done.includes(n));
  const line = ap.approved ? `${ap.script.approvedBy.join(' · ')}${ap.script.approvedAt ? ` · ${dayHe(ap.script.approvedAt)}` : ''}`
    : ap.people.length ? ap.people.map((n) => `${n} - ${ap.done.includes(n) ? 'אושר' : 'טרם אושר'}`).join(' · ') : own ? 'לא הוגדרו מאשרים' : 'כותבים שם ומאשרים בסוף';
  return (
    <section className={`cv-mstatus${open ? ' open' : ''}${ap.approved ? ' ok' : ''}`}>
      <button className="cv-mstatus-h" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className={`cv-mstatus-ic${ap.approved || (ap.people.length && !pending.length) ? ' ok' : ''}`}><Icon n={ap.approved ? 'check' : 'people'} size={16} /></span>
        <span className="cv-mstatus-t"><b>{ap.approved ? 'התסריט אושר' : 'סטטוס אישור'}</b><small>{line}</small></span>
        <span className="cv-chev"><Icon n="chevDown" size={18} /></span>
      </button>
      {open && <div className="cv-mstatus-b">{!ap.approved && <ApproverList />}{ap.approved && <p className="cv-done-next">תודה! מכאן ממשיכים לצילום.</p>}</div>}
    </section>
  );
}

function MobileBar({ onOpen }: { onOpen: () => void }) {
  const ap = useApproval();
  const { owner, preview } = useCtx();
  if (!ap.script) return null;
  if (owner && !preview) return <div className="cv-bar"><button className="cv-bar-set" onClick={onOpen}><Icon n="gear" size={18} />הגדרות התסריט</button></div>;
  const me = ap.reviewerName;
  const pending = ap.people.filter((n) => !ap.done.includes(n));
  const waiting = !!me && ap.done.includes(me) && pending.length > 0;
  return (
    <div className="cv-bar">
      {ap.approved
        ? <button className="cv-bar-ok" onClick={onOpen}><Icon n="check" size={18} />התסריט אושר</button>
        : waiting
          ? <button className="cv-bar-wait" onClick={onOpen}><Icon n="check" size={18} />אישרת · מחכים ל{pending.join(' ו')}</button>
          : <button className="cv-approve" onClick={onOpen}><Icon n="check" size={20} />אישור התסריט</button>}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="cv-back" onClick={onClose} />
      <div className="cv-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="cv-grab" />
        <div className="cv-sheet-h"><h2>{title}</h2><button className="cv-x" onClick={onClose} aria-label="סגירה"><Icon n="x" size={20} /></button></div>
        <div className="cv-sheet-b">{children}</div>
      </div>
    </>
  );
}

function NameModal({ onClose }: { onClose: () => void }) {
  const { reviewerName, setReviewerName, data } = useCtx();
  const [v, setV] = useState(reviewerName);
  const ok = v.trim().length > 1;
  const done = (n: string) => { setReviewerName(n); onClose(); };
  return (
    <>
      <div className="cv-back" onClick={onClose} />
      <div className="cv-modal" role="dialog" aria-modal="true" aria-label="החלפת שם">
        <button className="cv-x" onClick={onClose} aria-label="סגירה"><Icon n="x" size={20} /></button>
        <h2>בשם מי כותבים?</h2>
        <p className="cv-muted">ההערות והאישור יופיעו בשם הזה.</p>
        {(data.approvers || []).length > 0 && <div className="cv-picks">{data.approvers.map((a) => <button key={a} className={`cv-pick${a === reviewerName ? ' on' : ''}`} onClick={() => done(a)}><Initial name={a} />{a}</button>)}</div>}
        <input className="cv-field" autoFocus value={v} onChange={(e) => setV(e.target.value)} maxLength={60} placeholder="שם אחר" onKeyDown={(e) => { if (e.key === 'Enter' && ok) done(v.trim()); }} />
        <button className="cv-approve" disabled={!ok} onClick={() => done(v.trim())}>שמירה</button>
      </div>
    </>
  );
}

// on paper: who approved, under the script
function PrintStatus() {
  const ap = useApproval();
  if (!ap.script) return null;
  return (
    <div className="cv-print-status">
      {ap.approved ? <>אושר: {ap.script.approvedBy.join(' · ')}{ap.script.approvedAt ? ` · ${dayHe(ap.script.approvedAt)}` : ''}</>
        : ap.people.length ? <>אישור: {ap.people.map((n) => `${n} - ${ap.done.includes(n) ? 'אושר' : 'טרם אושר'}`).join(' · ')}</> : null}
    </div>
  );
}
