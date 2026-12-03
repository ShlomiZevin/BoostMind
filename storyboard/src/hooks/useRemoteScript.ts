// A client's script (shlomiverse.com/script/<id>): the same Storyboard, but the board comes from the server
// (techietech-api/scriptreview.js, fed by Shlomiverse Studio) and never from the open `storyboards` collection.
// All of useStoryboard's logic is reused (comments, approvals); only loading and saving go to /script-api.
// The server takes only what is this reviewer's: their new comments, deleting their own, their name in approvals.
// ONE script, two views (2026-12-03): on HIS browser (the Backstage owner key) the same page is the script's editor - every
// change saves by itself (op save, a new rev) and reaches the Studio's Reader; edits made in the Studio show up here.
import { useEffect, useRef, useState, useCallback } from 'react';
import { useStoryboard } from './useStoryboard';
import { StoryboardConfig, Comment } from '../types';

const API = '/script-api';
export interface ScriptMeta { rev?: number; round: number; rounds: number; status: string; approvedAt: number | null; approvedBy: string[]; brand: string; logo: string; sentAt: number | null; error?: string }

// his owner key - the one Backstage keeps on this site (or #k=<key> once)
export function ownerKey(): string | null {
  try {
    const m = /[#&]k=([^&]+)/.exec(location.hash);
    if (m) { localStorage.setItem('owner-key', decodeURIComponent(m[1])); history.replaceState(null, '', location.pathname + location.search); }
    return localStorage.getItem('owner-key');
  } catch { return null; }
}

const KEYS = 'sb-script-keys';
const keysGet = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}'); } catch { return {}; } };
const keysSet = (k: Record<string, string>) => { try { localStorage.setItem(KEYS, JSON.stringify(k)); } catch { /* private window */ } };

export function useRemoteScript(id: string) {
  const sb = useStoryboard('', { remote: true });
  const [meta, setMeta] = useState<ScriptMeta>({ round: 0, rounds: 2, status: 'open', approvedAt: null, approvedBy: [], brand: '', logo: '', sentAt: null });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const sbRef = useRef(sb);
  sbRef.current = sb;

  const revRef = useRef(0);
  const [owner] = useState(() => !!ownerKey());
  const apply = useCallback((r: any) => {
    const { comments, round, rounds, rev, updatedAt, status, approvedAt, approvedBy, brand, logo, sentAt, ...board } = r;
    sbRef.current.replaceAll(board as StoryboardConfig, comments as Comment[]);
    revRef.current = rev || 1;
    setMeta({ rev, round, rounds, status, approvedAt, approvedBy: approvedBy || [], brand, logo, sentAt });
  }, []);

  const fetchIt = useCallback(async () => {
    if (busy.current || sbRef.current.dirty) return;
    try {
      const r = await fetch(`${API}?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!r.ok) { setMeta((m) => ({ ...m, error: r.status === 404 ? 'missing' : 'error' })); return; }
      const j = await r.json();
      if (!busy.current && !sbRef.current.dirty && (j.rev !== revRef.current || !owner)) apply(j);
    } catch { /* offline - try again on the next tick */ }
    finally { setLoaded(true); }
  }, [id, apply, owner]);

  useEffect(() => {
    fetchIt();
    const t = setInterval(() => { if (document.visibilityState === 'visible') fetchIt(); }, owner ? 8000 : 20000);
    const v = () => { if (document.visibilityState === 'visible') fetchIt(); };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [fetchIt]);

  // the reviewer's save: their state goes up, the server's merged state comes back
  const saveAs = useCallback(async (name: string) => {
    if (!name || metaRef.current.status !== 'open') return;
    busy.current = true; setSaving(true);
    const { data, comments } = sbRef.current.current();
    const keys = keysGet();
    for (const c of comments) if (c.author === name && !keys[c.id]) keys[c.id] = Math.random().toString(36).slice(2, 14);
    keysSet(keys);
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op: 'review', id, round: metaRef.current.round, name, comments, approvals: data.approvals, globalApprovals: data.globalApprovals, keys }) });
      const j = await r.json().catch(() => ({}));
      sbRef.current.markClean();
      if (r.ok) apply(j);
      else { busy.current = false; await fetchIt(); if (j.error === 'closed' || j.error === 'round') alert(j.error === 'closed' ? 'התסריט כבר אושר.' : 'נשלחה גרסה חדשה של התסריט - היא מוצגת עכשיו.'); }
    } catch { alert('לא נשמר - בדקו את החיבור ונסו שוב.'); }
    busy.current = false; setSaving(false);
  }, [id, apply, fetchIt]);

  // his edit (the owner key): the whole board goes up; the server writes the Studio's text from it. Someone saved first
  // (the Studio) = the newer script is loaded, his last change is not lost silently - he is told.
  const saveBoard = useCallback(async () => {
    const key = ownerKey();
    if (!key || busy.current || !sbRef.current.dirty) return;
    busy.current = true; setSaving(true);
    const { data } = sbRef.current.current();
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` },
        body: JSON.stringify({ op: 'save', id, from: 'web', baseRev: revRef.current, title: data.title, approvers: data.approvers || [], board: { speakers: data.speakers, scenes: data.scenes, columns: data.columns } }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { revRef.current = j.rev; sbRef.current.markClean(); }
      else if (j.error === 'changed') { sbRef.current.markClean(); busy.current = false; await fetchIt(); alert('התסריט השתנה בסטודיו בזמן שערכת - מוצגת הגרסה החדשה. השינוי האחרון שלך לא נשמר.'); }
      else alert('לא נשמר - נסו שוב.');
    } catch { /* offline - the next change tries again */ }
    busy.current = false; setSaving(false);
  }, [id, fetchIt]);

  return { ...sb, loaded, saving, meta, saveAs, saveBoard, owner };
}
