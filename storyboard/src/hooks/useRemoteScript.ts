// A client's script (shlomiverse.com/script/<id>): the same Storyboard, but the board comes from the server
// (techietech-api/scriptreview.js, fed by Shlomiverse Studio) and never from the open `storyboards` collection.
// All of useStoryboard's logic is reused (comments, approvals); only loading and saving go to /script-api.
// The server takes only what is this reviewer's: their new comments, deleting their own, their name in approvals.
import { useEffect, useRef, useState, useCallback } from 'react';
import { useStoryboard } from './useStoryboard';
import { StoryboardConfig, Comment } from '../types';

const API = '/script-api';
export interface ScriptMeta { round: number; rounds: number; status: string; approvedAt: number | null; approvedBy: string[]; brand: string; logo: string; sentAt: number | null; error?: string }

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

  const apply = useCallback((r: any) => {
    const { comments, round, rounds, status, approvedAt, approvedBy, brand, logo, sentAt, ...board } = r;
    sbRef.current.replaceAll(board as StoryboardConfig, comments as Comment[]);
    setMeta({ round, rounds, status, approvedAt, approvedBy: approvedBy || [], brand, logo, sentAt });
  }, []);

  const fetchIt = useCallback(async () => {
    if (busy.current || sbRef.current.dirty) return;
    try {
      const r = await fetch(`${API}?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
      if (!r.ok) { setMeta((m) => ({ ...m, error: r.status === 404 ? 'missing' : 'error' })); return; }
      const j = await r.json();
      if (!busy.current && !sbRef.current.dirty) apply(j);
    } catch { /* offline - try again on the next tick */ }
    finally { setLoaded(true); }
  }, [id, apply]);

  useEffect(() => {
    fetchIt();
    const t = setInterval(() => { if (document.visibilityState === 'visible') fetchIt(); }, 20000);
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

  return { ...sb, loaded, saving, meta, saveAs };
}
