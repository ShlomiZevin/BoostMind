// His own view of a customer script (2026-12-04): the customer's page (CustomerPage.tsx) with a few more tools, in the
// same look - the hero's words edited where they stand, the script's setup (columns, customer details, the link, the
// customer view) and the approvers. The words themselves are edited in the Studio's Reader, never here.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCtx } from '../context/StoryboardContext';
import { Icon } from '../components/Icon';
import type { ColumnConfig } from '../types';

const MAX_COLS = 4;  // (the server keeps 4)
const DEFAULT_COLS: ColumnConfig[] = [{ id: 'text', name: 'טקסט', width: '1fr' }];
export const colsOf = (c?: ColumnConfig[]) => (c && c.length ? c : DEFAULT_COLS);

// a text edited where it stands: looks like the text, a dashed line on hover / focus, saved when he leaves it
export function EditText({ value, onSave, placeholder, className = '', single = false, label, max = 2000 }: {
  value: string; onSave: (v: string) => void; placeholder: string; className?: string; single?: boolean; label?: string; max?: number;
}) {
  const [v, setV] = useState(value || '');
  const [on, setOn] = useState(false);
  const skip = useRef(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (!on) setV(value || ''); }, [value, on]);
  const fit = () => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px`; };
  useLayoutEffect(fit, [v]);
  useEffect(() => {
    window.addEventListener('resize', fit);
    const t = setTimeout(fit, 300);  // (after the web font arrives)
    return () => { window.removeEventListener('resize', fit); clearTimeout(t); };
  }, []);
  const done = () => {
    setOn(false);
    if (skip.current) { skip.current = false; setV(value || ''); return; }
    const out = single ? v.replace(/\s*\n\s*/g, ' ').trim() : v.trim();
    setV(out);
    if (out !== (value || '').trim()) onSave(out);
  };
  return (
    <textarea ref={ref} className={`cv-ed ${className}`} rows={1} value={v} placeholder={placeholder} aria-label={label || placeholder} maxLength={max}
      onFocus={() => setOn(true)} onBlur={done} onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') { e.preventDefault(); skip.current = true; e.currentTarget.blur(); }
        else if (e.key === 'Enter' && (single || e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.blur(); }
      }} />
  );
}

// saving: the context saves his changes by itself a second after he stops
export function SaveState() {
  const { saving, dirty } = useCtx();
  return <span className={`cv-saved${saving || dirty ? ' busy' : ''}`} role="status">{saving || dirty ? 'שומר...' : <><Icon n="check" size={14} />נשמר</>}</span>;
}

// who has to approve: add (+) / remove (x) - the same people list as the customer's status box
export function useApprovers() {
  const { data, updateMeta } = useCtx();
  const list = data.approvers || [];
  const add = (n: string) => { const v = n.trim(); if (v.length < 2 || list.includes(v) || list.length >= 6) return false; updateMeta({ approvers: [...list, v] }); return true; };
  const remove = (n: string) => updateMeta({ approvers: list.filter((a) => a !== n) });
  return { list, add, remove, full: list.length >= 6 };
}

export function AddApprover() {
  const { add, full } = useApprovers();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState('');
  if (full) return null;
  if (!open) return <button className="cv-add" onClick={() => setOpen(true)}><Icon n="plus" size={14} />מאשר/ת</button>;
  const go = () => { if (add(v)) { setV(''); setOpen(false); } };
  return (
    <div className="cv-add-row">
      <input className="cv-mini" autoFocus value={v} maxLength={60} placeholder="השם" aria-label="שם המאשר/ת"
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') { setV(''); setOpen(false); } }}
        onBlur={() => { if (!v.trim()) setOpen(false); }} />
      <button className="cv-mini-btn" disabled={v.trim().length < 2} onMouseDown={(e) => e.preventDefault()} onClick={go}>הוספה</button>
    </div>
  );
}

/* ---------- the script's setup ---------- */

function InfoField({ label, value, onSave, ltr, num, placeholder }: { label: string; value: string; onSave: (v: string) => Promise<boolean>; ltr?: boolean; num?: boolean; placeholder?: string }) {
  const [v, setV] = useState(value);
  const [on, setOn] = useState(false);
  useEffect(() => { if (!on) setV(value); }, [value, on]);
  const done = async () => {
    setOn(false);
    const out = v.trim();
    if (out === value) return;
    if (!(await onSave(out))) setV(value);
  };
  return (
    <label className={`cv-if${num ? ' num' : ''}`}>
      <span>{label}</span>
      <input className="cv-mini" value={v} dir={ltr || num ? 'ltr' : undefined} inputMode={num ? 'numeric' : undefined} placeholder={placeholder}
        onFocus={() => setOn(true)} onBlur={done} onChange={(e) => setV(num ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    </label>
  );
}

function ColName({ col, onSave }: { col: ColumnConfig; onSave: (name: string) => void }) {
  const [v, setV] = useState(col.name);
  useEffect(() => setV(col.name), [col.name]);
  return (
    <input className="cv-colname" value={v} maxLength={40} aria-label="שם העמודה" onChange={(e) => setV(e.target.value)}
      onBlur={() => { const n = v.trim(); if (n && n !== col.name) onSave(n); else setV(col.name); }}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { setV(col.name); setTimeout(() => (e.target as HTMLInputElement).blur()); } }} />
  );
}

export function SetupBox({ bare }: { bare?: boolean }) {
  const { data, script, updateMeta, setInfo, nextRound } = useCtx();
  const [askRound, setAskRound] = useState(false);
  const cols = colsOf(data.columns);
  const [ask, setAsk] = useState<{ next: ColumnConfig[]; n: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  if (!script) return null;

  // the lines whose cells a change would throw away (a copy of the spoken words isn't a cell of its own)
  const lost = (next: ColumnConfig[]) => {
    const keep = new Set(next.map((c, i) => (i === 0 ? 'text' : c.id)));
    return data.scenes.flatMap((s) => s.lines).filter((l) => Object.entries(l.fields || {})
      .some(([k, v]) => !keep.has(k) && String(v || '').trim() && String(v).trim() !== String(l.text || '').trim())).length;
  };
  // the first column is always the spoken words (line.text); cells of columns that are gone go too
  const commit = (raw: ColumnConfig[]) => {
    const next = raw.map((c, i) => ({ ...c, id: i === 0 ? 'text' : c.id, width: c.width || '1fr' }));
    const keep = new Set(next.map((c) => c.id));
    const scenes = data.scenes.map((s) => ({ ...s, lines: s.lines.map((l) => {
      if (!l.fields || Object.keys(l.fields).every((k) => keep.has(k))) return l;
      const f = Object.fromEntries(Object.entries(l.fields).filter(([k]) => keep.has(k)));
      const { fields: _f, ...rest } = l;
      return Object.keys(f).length ? { ...rest, fields: f } : rest;
    }) }));
    updateMeta({ columns: next, scenes });
    setAsk(null);
  };
  const change = (next: ColumnConfig[]) => { const n = lost(next); if (n) setAsk({ next, n }); else commit(next); };

  const one = cols.length === 1;
  const two = cols.length === 2 && cols[0].name === 'נשמע' && cols[1].name === 'נראה';
  const setOne = () => change([{ id: 'text', name: one ? cols[0].name : 'טקסט', width: '1fr' }]);
  const setTwo = () => change([{ id: 'text', name: 'נשמע', width: '1fr' }, { id: cols[1] && cols[1].id !== 'text' ? cols[1].id : 'seen', name: 'נראה', width: '1fr' }]);
  const addCol = () => {
    const n = newName.trim();
    if (!n || cols.length >= MAX_COLS) return;
    commit([...cols, { id: `c${Math.random().toString(36).slice(2, 8)}`, name: n, width: '1fr' }]);
    setNewName(''); setAdding(false);
  };

  return (
    <section className={`cv-box cv-setup${bare ? ' bare' : ''}`}>
      {!bare && <h2><Icon n="gear" size={17} />הגדרות התסריט</h2>}

      <div className="cv-set-l">עמודות</div>
      <div className="cv-seg" role="group" aria-label="עמודות">
        <button className={one ? 'on' : ''} aria-pressed={one} onClick={setOne}>עמודה אחת</button>
        <button className={two ? 'on' : ''} aria-pressed={two} onClick={setTwo}>נשמע + נראה</button>
      </div>
      <ul className="cv-cols">
        {cols.map((c, i) => (
          <li key={c.id}>
            <ColName col={c} onSave={(name) => commit(cols.map((x) => (x.id === c.id ? { ...x, name } : x)))} />
            {i === 0 ? <span className="cv-col-tag">הטקסט</span>
              : <button className="cv-col-x" onClick={() => change(cols.filter((x) => x.id !== c.id))} aria-label={`הסרת העמודה ${c.name}`} title="הסרה"><Icon n="x" size={14} /></button>}
          </li>
        ))}
      </ul>
      {ask && (
        <div className="cv-ask" role="alert">
          <span>{ask.n === 1 ? 'בשורה אחת' : `ב־${ask.n} שורות`} יש טקסט בעמודה שתוסר. להסיר?</span>
          <button className="danger" onClick={() => commit(ask.next)}>להסיר</button>
          <button onClick={() => setAsk(null)}>ביטול</button>
        </div>
      )}
      {cols.length < MAX_COLS && (adding ? (
        <div className="cv-add-row">
          <input className="cv-mini" autoFocus value={newName} maxLength={40} placeholder="שם העמודה" aria-label="שם העמודה החדשה"
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addCol(); else if (e.key === 'Escape') { setNewName(''); setAdding(false); } }}
            onBlur={() => { if (!newName.trim()) setAdding(false); }} />
          <button className="cv-mini-btn" disabled={!newName.trim()} onMouseDown={(e) => e.preventDefault()} onClick={addCol}>הוספה</button>
        </div>
      ) : <button className="cv-add" onClick={() => setAdding(true)}><Icon n="plus" size={14} />עמודה</button>)}
      <p className="cv-hint"><Icon n="pen" size={14} />עריכת הטקסט - ברידר בסטודיו</p>

      <div className="cv-set-l">סבב</div>
      {askRound ? (
        <div className="cv-ask" role="alert">
          <span>לפתוח את סבב {script.round + 1}? סבב {script.round} נשמר כמו שהוא, הלקוח יוכל לפתוח אותו עם ההערות, והאישורים מתחילים מחדש.</span>
          <button className="danger" onClick={() => { setAskRound(false); nextRound(); }}>לפתוח</button>
          <button onClick={() => setAskRound(false)}>ביטול</button>
        </div>
      ) : <button className="cv-add" onClick={() => setAskRound(true)}><Icon n="round" size={14} />פתיחת סבב {script.round + 1}</button>}

      <details className="cv-det">
        <summary><span>פרטי הלקוח</span><small>{[script.brand, script.num ? `תסריט ${script.num}${script.of ? ` מתוך ${script.of}` : ''}` : ''].filter(Boolean).join(' · ')}</small><Icon n="chevDown" size={16} /></summary>
        <div className="cv-det-b">
          <InfoField label="שם הלקוח" value={script.brand || ''} onSave={(v) => setInfo({ brand: v })} />
          <InfoField label="השם בכתובת" value={script.cslug || ''} ltr placeholder="latin-name" onSave={(v) => setInfo({ cslug: v.toLowerCase() })} />
          <div className="cv-if-pair">
            <InfoField label="תסריט" num value={script.num ? String(script.num) : ''} onSave={(v) => setInfo({ num: Number(v) || 0 })} />
            <InfoField label="מתוך" num value={script.of ? String(script.of) : ''} onSave={(v) => setInfo({ of: Number(v) || 0 })} />
          </div>
          <InfoField label="לוגו (קישור)" value={script.logo || ''} ltr placeholder="https://" onSave={(v) => setInfo({ logo: v })} />
          <InfoField label="אורך בשניות (ריק = מחושב מהמילים)" num value={data.lengthSec ? String(data.lengthSec) : ''} onSave={(v) => setInfo({ lengthSec: Number(v) || 0 })} />
          <InfoField label="QR בכיתוב הסיום האחרון (קישור לתמונה)" value={data.qr || ''} ltr placeholder="https://" onSave={(v) => setInfo({ qr: v })} />
        </div>
      </details>

      {bare && <div className="cv-set-acts"><OwnerActs /></div>}
    </section>
  );
}

// the link to send the customer + "what the customer sees" - chips in the hero (computer), buttons in the sheet (phone)
export function OwnerActs({ chip }: { chip?: boolean }) {
  const { script, setMode, setActiveLineId } = useCtx();
  const [copied, setCopied] = useState(false);
  if (!script) return null;
  const link = script.link || `${location.origin}${location.pathname}`;
  const copy = () => { navigator.clipboard?.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => { /* */ }); };
  const look = () => { setActiveLineId(null); setMode('review'); window.scrollTo({ top: 0 }); };
  const cls = chip ? 'cv-chip' : 'cv-set-btn';
  return (
    <>
      <button className={cls} onClick={look} title="כך הלקוח רואה את התסריט"><Icon n="eye" size={15} /><span>תצוגת לקוח</span></button>
      <button className={`${cls}${copied ? ' done' : ''}`} onClick={copy} title={link}><Icon n={copied ? 'check' : 'link'} size={15} /><span>{copied ? 'הקישור הועתק' : 'העתקת הקישור ללקוח'}</span></button>
    </>
  );
}
