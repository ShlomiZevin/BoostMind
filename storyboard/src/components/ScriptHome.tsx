// shlomiverse.com/script/ - his scripts per customer (2026-12-03: "customer, and below it, like folders, the scripts").
// Only on his browser (the Backstage owner key). A script opens in edit mode; the customer's link is the same page.
// A script gets its customer in the Studio's Reader ("Customer" button) - one record, the Reader and this page both write it.
import { useEffect, useState } from 'react';
import { ownerKey } from '../hooks/useRemoteScript';
import { LOGO } from '../art';

interface Row { id: string; title: string; brand: string; status: string; comments: number; updatedAt: number | null; people: string[]; off: boolean; test: boolean; link: string; num: number; of: number; logo: string }

// the page's own address of a link (the preview channel stays on the preview)
const here = (link: string) => { try { return new URL(link).pathname.replace(/^\/collab\//, '/customers/'); } catch { return link; } };   // his address of a customer's script (2026-12-06)
// the customer of a folder (from its scripts' addresses) - the folder opens the customer's page, where its scripts live now
const custOf = (list: Row[]) => { for (const r of list) { const m = /\/collab\/([a-z0-9-]+)\//.exec(r.link || ''); if (m) return m[1]; } return ''; };
export const numHe = (num: number, of: number) => (num ? `תסריט ${num}${of >= num ? ` מתוך ${of}` : ''}` : '');

const day = (t: number | null) => (t ? new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }) : '');

export function ScriptHome() {
  const [key, setKey] = useState(() => ownerKey());
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState('');
  const [draft, setDraft] = useState('');

  useEffect(() => { document.title = 'תסריטים ללקוחות · שלומיוורס'; }, []);
  useEffect(() => {
    if (!key) return;
    fetch('/script-api', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify({ op: 'list' }) })
      .then(async (r) => {
        if (r.status === 401) { try { localStorage.removeItem('owner-key'); } catch { /* */ } setKey(null); return; }
        const j = await r.json();
        setRows((j.reviews as Row[]).filter((x) => !x.off && !x.test));
      })
      .catch(() => setErr('לא נטען - בדקו את החיבור'));
  }, [key]);

  if (!key) {
    return (
      <div className="sh-page">
        <div className="sh-key">
          <img src={LOGO} alt="שלומיוורס" />
          <b>תסריטים ללקוחות</b>
          <p>הדף הזה רק שלך. אם פתחת פעם את מאחורי הקלעים בדפדפן הזה - הוא נפתח לבד.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; try { localStorage.setItem('owner-key', draft.trim()); } catch { /* */ } setKey(draft.trim()); }}>
            <input type="password" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="המפתח של מאחורי הקלעים" dir="ltr" />
            <button className="btn btn-save">כניסה</button>
          </form>
        </div>
      </div>
    );
  }

  const groups = new Map<string, Row[]>();
  for (const r of rows || []) { const k = r.brand || 'שלומיוורס'; /* (no customer = a Shlomiverse sketch) */ if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(r); }
  for (const list of groups.values()) list.sort((a, b) => (a.num || 99) - (b.num || 99) || (b.updatedAt || 0) - (a.updatedAt || 0));

  async function copy(r: Row) {
    try { await navigator.clipboard.writeText(r.link); setCopied(r.id); setTimeout(() => setCopied(''), 1500); } catch { /* */ }
  }

  return (
    <div className="sh-page">
      <header className="sh-top">
        <img src={LOGO} alt="שלומיוורס" />
        <div>
          <h1>תסריטים ללקוחות</h1>
          <p>כל תסריט כאן הוא אותו תסריט שבסטודיו - שינוי באחד מופיע בשני. הלקוח מקבל את אותו קישור, במצב תגובות ואישור.</p>
        </div>
      </header>
      {err && <div className="sh-empty">{err}</div>}
      {!rows && !err && <div className="sh-empty">טוען...</div>}
      {rows && !rows.length && <div className="sh-empty">עוד אין תסריטים ללקוחות. בסטודיו, בדף הקריאה של התסריט: הכפתור Customer מצמיד אותו ללקוח, והוא מופיע כאן.</div>}
      {[...groups.entries()].map(([brand, list]) => {
        const waiting = list.reduce((n, r) => n + r.comments, 0);
        return (
          <section key={brand} className={`sh-folder ${shut[brand] ? 'shut' : ''}`}>
            <button className="sh-folder-head" onClick={() => setShut((s) => ({ ...s, [brand]: !s[brand] }))}>
              {list.find((r) => r.logo) ? <img className="sh-logo" src={list.find((r) => r.logo)!.logo} alt="" />
                : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 6.5h6l2 2h10v10.5H3z" /></svg>}
              <b>{brand}</b>
              {custOf(list) && <a className="sh-cust" href={`/customers/${custOf(list)}/`} onClick={(e) => e.stopPropagation()}>דף הלקוח</a>}
              <span className="sh-count">{list.length} {list.length === 1 ? 'תסריט' : 'תסריטים'}</span>
              {waiting > 0 && <span className="sh-new">{waiting} הערות</span>}
              <svg className="sh-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            {!shut[brand] && (
              <div className="sh-list">
                {list.map((r) => (
                  <div key={r.id} className="sh-row">
                    <a className="sh-open" href={here(r.link)}>
                      <b>{r.num ? <span className="sh-num">{numHe(r.num, r.of)}</span> : null}{r.title}</b>
                      <span className="sh-meta">
                        <span className={`sh-st ${r.status === 'approved' ? 'ok' : r.comments ? 'turn' : ''}`}>{r.status === 'approved' ? 'אושר' : r.comments ? `${r.comments} ${r.comments === 1 ? 'הערה מחכה' : 'הערות מחכות'} לך` : 'ממתין ללקוח'}</span>
                        {r.people.length > 0 && <span>{r.people.join(', ')}</span>}
                        <span>עודכן {day(r.updatedAt)}</span>
                      </span>
                    </a>
                    <button className="btn btn-outline sh-copy" onClick={() => copy(r)}>{copied === r.id ? '✓ הועתק' : 'לינק ללקוח'}</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
