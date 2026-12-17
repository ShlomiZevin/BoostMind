import { createContext, useContext, ReactNode, useState, useEffect, useRef } from 'react';
import { useStoryboard } from '../hooks/useStoryboard';
import { useRemoteScript, ScriptMeta } from '../hooks/useRemoteScript';
import { ViewMode, StoryboardConfig, Comment, ColumnConfig, Line, Version } from '../types';

interface StoryboardContextValue {
  data: StoryboardConfig;
  comments: Comment[];
  mode: ViewMode;
  reviewerName: string;
  setReviewerName: (name: string) => void;
  saving: boolean;
  dirty: boolean;
  loaded: boolean;
  activeLineId: string | null;
  setActiveLineId: (id: string | null) => void;
  showComments: boolean;
  setShowComments: (v: boolean) => void;
  save: () => Promise<void>;
  updateMeta: (updates: Partial<StoryboardConfig>) => void;
  updateLine: (sceneId: string, lineId: string, updates: Partial<Line>) => void;
  updateLineField: (sceneId: string, lineId: string, columnId: string, value: string) => void;
  setColumns: (columns: ColumnConfig[]) => void;
  insertLine: (sceneId: string, atIndex: number) => string;
  deleteLine: (sceneId: string, lineId: string) => void;
  cycleSpeaker: (sceneId: string, lineId: string) => void;
  addSpeaker: (name: string, color: string, bgColor: string) => void;
  toggleSpeakerDirection: (speakerId: string) => void;
  toggleSpeakerSilent: (speakerId: string) => void;
  removeSpeaker: (speakerId: string) => void;
  updateSceneTitle: (sceneId: string, title: string) => void;
  toggleSceneHighlight: (sceneId: string) => void;
  addScene: (afterIndex: number) => void;
  deleteScene: (sceneId: string) => void;
  approve: (key: string, approverName: string) => void;
  unapprove: (key: string, approverName: string) => void;
  approveAll: (approverName: string) => void;
  unapproveAll: (approverName: string) => void;
  pick: (g: string, o: string, name: string) => void;  // a customer's pick among a choice's options
  addComment: (lineId: string, sceneId: string, author: string, text: string) => Comment;
  resolveComment: (commentId: string) => void;
  deleteComment: (commentId: string) => void;
  versions: Version[];
  saveVersion: (name: string) => void;
  restoreVersion: (versionId: string) => void;
  setViewingLive: () => void;
  deleteVersion: (versionId: string) => void;
  onGoHome: () => void;
  timingMode: boolean;
  setTimingMode: (v: boolean) => void;
  selectedLines: Set<string>;
  toggleSelectLine: (lineId: string) => void;
  selectScene: (sceneId: string) => void;
  clearSelection: () => void;
  selectAll: () => void;
  // a client's script (shlomiverse.com/script/<id>): its round and status; null = a regular board
  script: ScriptMeta | null;
  owner: boolean;  // his browser on a client's script: edit mode, autosave, "the customer's view" toggle
  setMode: (m: ViewMode) => void;
  customer: boolean;  // a client's script as the customer sees it (the customer, or his "customer view")
  preview: boolean;   // his "customer view": exactly their page, but nothing he does there is sent as them
  note: (act: 'resolve' | 'unresolve' | 'delete' | 'add', comment: string, extra?: Record<string, string>) => Promise<boolean>;
  setInfo: (patch: Record<string, string | number>) => Promise<boolean>;
  nextRound: () => Promise<boolean>;
}

const Ctx = createContext<StoryboardContextValue | null>(null);

export function useCtx() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('Missing StoryboardProvider');
  return ctx;
}

// (the provider is keyed by the board id, so a mount is always one kind - the hook order never changes)
export function StoryboardProvider({ children, storyboardId, onGoHome }: { children: ReactNode; storyboardId: string; onGoHome: () => void }) {
  const remote = storyboardId.startsWith('script:');
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const r = remote ? useRemoteScript(storyboardId.slice(7)) : null;
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const sb = r || useStoryboard(storyboardId);
  const owner = !!(r && r.owner);
  const [mode, setMode] = useState<ViewMode>(remote && !owner ? 'review' : 'edit');
  const [reviewerName, setReviewerNameState] = useState(() => localStorage.getItem('sb-reviewer-name') || '');
  const nameRef = useRef(reviewerName);  // (a save right after picking a name goes as that name)

  function setReviewerName(name: string) {
    nameRef.current = name;
    setReviewerNameState(name);
    if (name) localStorage.setItem('sb-reviewer-name', name);
    else localStorage.removeItem('sb-reviewer-name');
  }
  const [activeLineId, setActiveLineId] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(true);
  const [timingMode, setTimingMode] = useState(false);
  const [selectedLines, setSelectedLines] = useState<Set<string>>(new Set());

  function toggleSelectLine(lineId: string) {
    setSelectedLines(prev => {
      const next = new Set(prev);
      if (next.has(lineId)) next.delete(lineId);
      else next.add(lineId);
      return next;
    });
  }

  function selectScene(sceneId: string) {
    const scene = sb.data.scenes.find(s => s.id === sceneId);
    if (!scene) return;
    setSelectedLines(prev => {
      const next = new Set(prev);
      const allSelected = scene.lines.every(l => next.has(l.id));
      scene.lines.forEach(l => allSelected ? next.delete(l.id) : next.add(l.id));
      return next;
    });
  }

  function clearSelection() { setSelectedLines(new Set()); }

  function selectAll() {
    const all = new Set<string>();
    sb.data.scenes.forEach(s => s.lines.forEach(l => all.add(l.id)));
    setSelectedLines(prev => prev.size === all.size ? new Set() : all);
  }

  // a client's script with no approvers named: whoever reviews may approve (the first full approval closes it)
  // (never on his browser - a name left there from testing would be saved as an approver)
  const data = r && !owner && !(sb.data.approvers || []).length && reviewerName ? { ...sb.data, approvers: [reviewerName] } : sb.data;

  // a client's script saves as the reviewer (the server keeps only what is theirs)
  const save = r ? (owner ? (mode === 'edit' ? r.saveBoard : async () => {}) : () => r.saveAs(nameRef.current)) : sb.save;
  const customer = !!r && mode === 'review', preview = customer && owner;
  const note = r ? r.note : async () => false;

  // leaving with a change not saved yet: the browser asks first
  useEffect(() => {
    if (!r) return;
    const h = (e: BeforeUnloadEvent) => { if (sb.dirty || sb.saving) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [r, sb.dirty, sb.saving]);

  // his edits save by themselves (a second after he stops)
  useEffect(() => {
    if (!r || !owner || mode !== 'edit' || !sb.dirty) return;
    const t = setTimeout(() => r.saveBoard(), 1200);
    return () => clearTimeout(t);
  }, [r, owner, mode, sb.dirty, sb.data]);

  // URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('review') === 'true' || (remote && !owner)) setMode('review');
    if (params.get('name')) setReviewerName(params.get('name')!);
  }, []);

  // Ctrl+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [save]);

  return (
    <Ctx.Provider value={{
      ...sb, data, save, mode, setMode, owner, customer, preview, note, setInfo: r ? r.setInfo : async () => false, nextRound: r ? r.nextRound : async () => false, reviewerName, setReviewerName, script: r ? r.meta : null,
      activeLineId, setActiveLineId,
      showComments, setShowComments, onGoHome,
      timingMode, setTimingMode,
      selectedLines, toggleSelectLine, selectScene, clearSelection, selectAll,
    }}>
      {children}
    </Ctx.Provider>
  );
}
