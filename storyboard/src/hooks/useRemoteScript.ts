// A client's script (shlomiverse.com/script/<id>): the same Storyboard, but the board comes from the server
// (techietech-api/scriptreview.js, fed by Shlomiverse Studio) and never from the open `storyboards` collection.
// All of useStoryboard's logic is reused (comments, approvals); only loading and saving go to /script-api.
// The server takes only what is this reviewer's: their new comments, deleting their own, their name in approvals.
// ONE script, two views (2026-12-03): on HIS browser (the Backstage owner key) the same page is the script's editor - every
// change saves by itself (op save, a new rev) and reaches the Studio's Reader; edits made in the Studio show up here.
// Nothing is lost (2026-12-04): a change made while a save is on its way goes up right after it; the Studio saved first =
// his changes are put on top of the newer script (by line) and saved again; the customer approves only what they see.
import { useEffect, useRef, useState, useCallback } from 'react';
import { useStoryboard } from './useStoryboard';
import { StoryboardConfig, Comment } from '../types';

const API = '/script-api';
export interface ScriptMeta { rev?: number; updatedAt?: number | null; round: number; rounds: number; status: string; approvedAt: number | null; approvedBy: string[]; brand: string; logo: string; sentAt: number | null; num?: number; of?: number; cslug?: string; link?: string; error?: string; sid?: string }

// a short message at the bottom of the page (App renders it) - never a browser alert in front of a customer
export function toast(text: string) { window.dispatchEvent(new CustomEvent('sb-toast', { detail: text })); }

// his owner key - the one Backstage keeps on this site (or #k=<key> once)
export function ownerKey(): string | null {
  try {
    const m = /[#&]k=([^&]+)/.exec(location.hash);
    if (m) { localStorage.setItem('owner-key', decodeURIComponent(m[1])); history.replaceState(null, '', location.pathname + location.search); }
    return localStorage.getItem('owner-key');
  } catch { return null; }
}

const KEYS = 'sb-script-keys';
export const keysGet = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEYS) || '{}'); } catch { return {}; } };
const keysSet = (k: Record<string, string>) => { try { localStorage.setItem(KEYS, JSON.stringify(k)); } catch { /* private window */ } };

// a line is "his edit" when its words / speaker / cells differ from the board it was loaded with
const lineSig = (l: any) => JSON.stringify([l.type, l.speaker || '', l.text || '', l.fields || null, l.together || false, l.durationOverride ?? null]);

// his changes (base -> mine) put on top of a newer board (theirs), line by line, by id
function rebase(base: StoryboardConfig, mine: StoryboardConfig, theirs: StoryboardConfig): StoryboardConfig {
  const out: StoryboardConfig = JSON.parse(JSON.stringify(theirs));
  const baseLine = new Map(base.scenes.flatMap((s) => s.lines.map((l) => [l.id, l])));
  const mineLine = new Map(mine.scenes.flatMap((s) => s.lines.map((l) => [l.id, l])));
  const baseScene = new Map(base.scenes.map((s) => [s.id, s]));
  // removed scenes and lines
  out.scenes = out.scenes.filter((s) => !(baseScene.has(s.id) && !mine.scenes.some((m) => m.id === s.id)));
  for (const s of out.scenes) s.lines = s.lines.filter((l) => !(baseLine.has(l.id) && !mineLine.has(l.id)));
  // new scenes, renamed scenes
  mine.scenes.forEach((ms, i) => {
    let s = out.scenes.find((x) => x.id === ms.id);
    if (!s && !baseScene.has(ms.id)) { s = { ...ms, lines: [] }; out.scenes.splice(Math.min(i, out.scenes.length), 0, s); }
    if (!s) return;
    const bs = baseScene.get(ms.id);
    if (bs && bs.title !== ms.title) s.title = ms.title;
    if (bs && !!bs.highlight !== !!ms.highlight) s.highlight = ms.highlight;
    // edited and new lines
    ms.lines.forEach((ml, li) => {
      const bl = baseLine.get(ml.id);
      const at = out.scenes.flatMap((x) => x.lines.map((l) => ({ x, l }))).find((p) => p.l.id === ml.id);
      if (bl) { if (at && lineSig(bl) !== lineSig(ml)) Object.assign(at.l, JSON.parse(JSON.stringify(ml))); return; }
      if (at) return;
      const prev = li ? ms.lines[li - 1].id : null;
      const pi = prev ? s!.lines.findIndex((l) => l.id === prev) : -1;
      s!.lines.splice(prev ? (pi >= 0 ? pi + 1 : s!.lines.length) : 0, 0, JSON.parse(JSON.stringify(ml)));
    });
  });
  out.scenes = out.scenes.filter((s) => s.lines.length);
  // speakers he added or recoloured; the title; the approvers
  const bsp = new Map(base.speakers.map((p) => [p.id, JSON.stringify(p)]));
  for (const p of mine.speakers) {
    if (bsp.get(p.id) === JSON.stringify(p)) continue;
    const i = out.speakers.findIndex((x) => x.id === p.id);
    if (i >= 0) out.speakers[i] = p; else out.speakers.push(p);
  }
  for (const k of ['title', 'subtitle', 'description', 'pov', 'caption'] as const) if (base[k] !== mine[k]) (out as any)[k] = mine[k];
  if (JSON.stringify(base.end || []) !== JSON.stringify(mine.end || [])) out.end = mine.end;
  out.approvers = mine.approvers;
  if (JSON.stringify(base.columns || null) !== JSON.stringify(mine.columns || null)) out.columns = mine.columns;  // (his columns setup)
  return out;
}

export function useRemoteScript(id: string) {
  const sb = useStoryboard('', { remote: true });
  const [meta, setMeta] = useState<ScriptMeta>({ round: 0, rounds: 2, status: 'open', approvedAt: null, approvedBy: [], brand: '', logo: '', sentAt: null });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const again = useRef(false);  // a save was asked for while one was on its way
  const metaRef = useRef(meta);
  metaRef.current = meta;
  const sbRef = useRef(sb);
  sbRef.current = sb;

  const revRef = useRef(0);
  const seenRef = useRef<number | null>(null);  // the record's updatedAt as last shown (a customer's comment changes it, not the rev)
  const baseRef = useRef<StoryboardConfig | null>(null);  // the board as loaded - what his edits are measured against
  const [owner] = useState(() => !!ownerKey());
  const apply = useCallback((r: any) => {
    const { comments, round, rounds, rev, updatedAt, status, approvedAt, approvedBy, brand, logo, sentAt, num, of, cslug, link, id: _id, ...board } = r;
    sbRef.current.replaceAll(board as StoryboardConfig, comments as Comment[]);
    baseRef.current = JSON.parse(JSON.stringify(board));
    revRef.current = rev || 1;
    seenRef.current = updatedAt ?? null;
    setMeta({ rev, updatedAt, round, rounds, status, approvedAt, approvedBy: approvedBy || [], brand, logo, sentAt, num, of, cslug, link, sid: _id });
  }, []);

  // typing in a line right now (a line's words are taken on blur) - a reload would pull it from under him
  const typing = () => { const a = document.activeElement as HTMLElement | null; return !!a && (a.isContentEditable || a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };

  const getIt = useCallback(async () => {
    const r = await fetch(`${API}?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
    if (!r.ok) throw Object.assign(new Error('get'), { status: r.status });
    return r.json();
  }, [id]);

  const fetchIt = useCallback(async () => {
    if (busy.current || sbRef.current.dirty) return;
    try {
      const j = await getIt();
      const news = j.rev !== revRef.current || j.updatedAt !== seenRef.current;
      if (!busy.current && !sbRef.current.dirty && news && !(owner && typing())) apply(j);
    } catch (e: any) { if (e && e.status) setMeta((m) => ({ ...m, error: e.status === 404 ? 'missing' : 'error' })); /* offline - the next tick */ }
    finally { setLoaded(true); }
  }, [getIt, apply, owner]);

  useEffect(() => {
    fetchIt();
    const t = setInterval(() => { if (document.visibilityState === 'visible') fetchIt(); }, owner ? 8000 : 20000);
    const v = () => { if (document.visibilityState === 'visible') fetchIt(); };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [fetchIt]);

  const unchangedSince = (snap: { data: any; comments: any }) => { const n = sbRef.current.current(); return n.data === snap.data && n.comments === snap.comments; };

  // the reviewer's save: their state goes up, the server's merged state comes back
  const saveAs = useCallback(async (name: string): Promise<void> => {
    if (!name || metaRef.current.status !== 'open') return;
    if (busy.current) { again.current = true; return; }
    busy.current = true; setSaving(true);
    const snap = sbRef.current.current();
    const { data, comments } = snap;
    const keys = keysGet();
    for (const c of comments) if (c.author === name && !keys[c.id]) keys[c.id] = Math.random().toString(36).slice(2, 14);
    keysSet(keys);
    let retry = false;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ op: 'review', id, round: metaRef.current.round, rev: revRef.current, name, comments, approvals: data.approvals, globalApprovals: data.globalApprovals, keys }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        if (unchangedSince(snap)) { sbRef.current.markClean(); apply(j); } else again.current = true;  // (written meanwhile: goes up now, with this)
      } else {
        sbRef.current.markClean();
        try { apply(await getIt()); } catch { /* the next tick */ }  // (the newer script now - straight, not through the dirty check)
        toast(j.error === 'closed' ? 'התסריט כבר אושר.' : j.error === 'changed' ? 'התסריט עודכן הרגע - עברו על השינויים לפני האישור.'
          : j.error === 'round' ? 'נשלחה גרסה חדשה של התסריט - היא מוצגת עכשיו.' : 'לא נשמר - נסו שוב.');
      }
    } catch { retry = true; toast('אין חיבור - ננסה לשמור שוב בעוד כמה שניות.'); }
    busy.current = false; setSaving(false);
    if (again.current) { again.current = false; return saveAs(name); }
    if (retry) setTimeout(() => { if (sbRef.current.dirty) saveAs(name); }, 5000);
  }, [id, apply, getIt]);

  // his edit (the owner key): the whole board goes up; the server patches the Studio's text with it
  const post = useCallback(async (key: string, data: StoryboardConfig, baseRev: number) => fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` },
    body: JSON.stringify({ op: 'save', id, from: 'web', baseRev, title: data.title, subtitle: data.subtitle || '', description: data.description || '', pov: data.pov || '', caption: data.caption || '', end: data.end || [], approvers: data.approvers || [], board: { speakers: data.speakers, scenes: data.scenes, columns: data.columns } }) }), [id]);
  const saveBoard = useCallback(async (): Promise<void> => {
    const key = ownerKey();
    if (!key || !sbRef.current.dirty) return;
    if (busy.current) { again.current = true; return; }
    busy.current = true; setSaving(true);
    const snap = sbRef.current.current();
    try {
      let r = await post(key, snap.data, revRef.current), j = await r.json().catch(() => ({}));
      if (!r.ok && j.error === 'changed') {  // the Studio saved first: his changes go on top of the newer script
        const fresh = await getIt();
        const { comments: _c, round: _r, rounds: _rs, rev, updatedAt: _u, status: _s, approvedAt: _a, approvedBy: _b, brand: _br, logo: _l, sentAt: _se, num: _n, of: _o, cslug: _cs, link: _lk, id: _i, ...theirs } = fresh;
        const merged = rebase(baseRef.current || snap.data, snap.data, theirs as StoryboardConfig);
        r = await post(key, merged, rev); j = await r.json().catch(() => ({}));
        if (r.ok) { const now = await getIt(); if (unchangedSince(snap)) { sbRef.current.markClean(); apply(now); } toast('התסריט השתנה גם בסטודיו - השינויים שלך נוספו על הגרסה החדשה.'); }
      } else if (r.ok) {
        revRef.current = j.rev;
        if (unchangedSince(snap)) { sbRef.current.markClean(); baseRef.current = JSON.parse(JSON.stringify(snap.data)); } else again.current = true;
      }
      if (!r.ok) toast('לא נשמר - ננסה שוב.');
    } catch { toast('אין חיבור - ננסה לשמור שוב.'); }
    busy.current = false; setSaving(false);
    if (again.current) { again.current = false; return saveBoard(); }
  }, [post, getIt, apply]);

  // his hand on a comment (handled / not / deleted / his reply) - straight to the record, for everyone
  const note = useCallback(async (act: 'resolve' | 'unresolve' | 'delete' | 'add', comment: string, extra: Record<string, string> = {}) => {
    const key = ownerKey();
    if (!key) return false;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify({ op: 'note', id, act, comment, ...extra }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast('לא נשמר - נסו שוב.'); return false; }
      if (!sbRef.current.dirty) apply(j); else sbRef.current.replaceComments(j.comments);
      return true;
    } catch { toast('אין חיבור - נסו שוב.'); return false; }
  }, [id, apply]);

  // his customer details on this script (the customer's name, its name in the address, script N of M, the logo) - op set
  const setInfo = useCallback(async (patch: Record<string, string | number>) => {
    const key = ownerKey();
    if (!key) return false;
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify({ op: 'set', id, ...patch }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(j.error === 'taken' ? 'כבר יש ללקוח הזה תסריט עם המספר הזה.' : j.error === 'cslug' ? 'השם בכתובת: אותיות באנגלית, ספרות ומקף.' : 'לא נשמר - נסו שוב.'); return false; }
      const now = await getIt();
      setMeta((m) => ({ ...m, brand: now.brand, logo: now.logo, num: now.num, of: now.of, cslug: now.cslug, link: now.link }));
      return true;
    } catch { toast('אין חיבור - נסו שוב.'); return false; }
  }, [id, getIt]);

  // his "next round": the round as it is now is kept (the customer can open it), approvals start over (op round)
  const nextRound = useCallback(async () => {
    const key = ownerKey();
    if (!key) return false;
    if (sbRef.current.dirty) await saveBoard();
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Key ${key}` }, body: JSON.stringify({ op: 'round', id, baseRev: revRef.current }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(j.error === 'changed' ? 'התסריט עודכן הרגע - נסו שוב.' : 'לא נשמר - נסו שוב.'); return false; }
      apply(await getIt());
      toast(`נפתח סבב ${j.round} - הסבב הקודם נשמר והלקוח יכול לפתוח אותו.`);
      return true;
    } catch { toast('אין חיבור - נסו שוב.'); return false; }
  }, [id, apply, getIt, saveBoard]);

  return { ...sb, loaded, saving, meta, saveAs, saveBoard, note, owner, setInfo, nextRound };
}
