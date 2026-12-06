import { useState, useEffect } from 'react';
import { StoryboardProvider, useCtx } from './context/StoryboardContext';
import { Topbar } from './components/Topbar';
import { SceneInfo } from './components/SceneInfo';
import { SceneGroup } from './components/SceneGroup';
import { SpeakerManager } from './components/SpeakerManager';
import { ColumnManager } from './components/ColumnManager';
import { ApproverManager } from './components/ApproverManager';
import { ApprovalBar } from './components/ApprovalBar';
import { ReviewerIdentity } from './components/ReviewerIdentity';
import { ScriptPrint } from './components/ScriptPrint';
import { TimingBar } from './components/TimingSettings';
import { Dashboard } from './components/Dashboard';
import { Prompter } from './components/Prompter';
import { ScriptHome } from './components/ScriptHome';
import { ScriptApproval } from './components/ScriptApproval';
import { CustomerPage } from './customer/CustomerPage';

// the page's short messages (saved / not saved / changed meanwhile) - instead of a browser alert
function Toast() {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const h = (e: Event) => { setMsg((e as CustomEvent).detail); clearTimeout(t); t = setTimeout(() => setMsg(''), 5000); };
    window.addEventListener('sb-toast', h);
    return () => { window.removeEventListener('sb-toast', h); clearTimeout(t); };
  }, []);
  return msg ? <div className="sb-toast" role="status" onClick={() => setMsg('')}>{msg}</div> : null;
}
import './app.css';

function StoryboardContent() {
  const { data, loaded, script, owner, mode, customer } = useCtx();
  const closed = !!script && script.status !== 'open' && !(owner && mode === 'edit');
  // a client's script on HIS browser = the customer's page with his tools (customer/OwnerTools.tsx), not the old editor
  const cvPage = !!script && (customer || owner);
  useEffect(() => { document.body.classList.toggle('sb-closed', closed); document.body.classList.toggle('sb-script', !!script); document.body.classList.toggle('sb-edit', !!script && mode === 'edit' && !cvPage); document.body.classList.toggle('sb-customer', cvPage); }, [closed, script, mode, cvPage]);
  useEffect(() => { if (script && data.title) document.title = `${data.title} · שלומיוורס`; }, [script, data.title]);
  const [prompterOpen, setPrompterOpen] = useState(false);
  const [scriptPrintMode, setScriptPrintMode] = useState<'all' | 'by-speaker'>('all');

  if (script?.error) {
    return <div className="loading script-missing"><img src="/verse/logo-160.png" alt="שלומיוורס" /><b>{script.error === 'missing' ? 'הקישור הזה לא פעיל' : 'משהו השתבש - נסו לרענן'}</b></div>;
  }
  if (!loaded || (script && !script.round)) {
    return <div className="loading">טוען...</div>;
  }

  // the customer's page (and his "customer view" of it, and his own page of the script) - its own layout, customer/CustomerPage.tsx
  if (cvPage) {
    return (
      <>
        <CustomerPage />
        <Toast />
      </>
    );
  }

  return (
    <>
      {prompterOpen && <Prompter onClose={() => setPrompterOpen(false)} />}
      <Topbar onOpenPrompter={() => setPrompterOpen(true)} onScriptPrint={(mode) => setScriptPrintMode(mode)} />
      {!script && <ReviewerIdentity />}
      <div className="layout">
        <div className="main-content">
          <SceneInfo />
          <div className="managers-row">
            <SpeakerManager />
            <ColumnManager />
            <ApproverManager />
          </div>
          {!script && <ApprovalBar />}
          {!customer && !script && <TimingBar />}
          {data.scenes.map((scene, i) => (
            <SceneGroup key={scene.id} scene={scene} index={i} speakers={data.speakers} totalScenes={data.scenes.length} />
          ))}
          {script && <ScriptApproval />}
        </div>
      </div>
      <ScriptPrint mode={scriptPrintMode} />
      <Toast />
    </>
  );
}

// shlomiverse.com/script/<id> = a client's script from Shlomiverse Studio (through the server only - see useRemoteScript)
const SCRIPT = /^\/script\/([a-z0-9-]{4,61})\/?$/.exec(window.location.pathname);
// shlomiverse.com/collab/<customer>/scripts/<script no. or id> = the same, at the customer's own address (his ask 2026-12-04)
// shlomiverse.com/customers/<customer>/scripts/<n> = his address of the same page (Backstage's customer -> its scripts, 2026-12-06)
const COLLAB = /^\/(?:collab|customers)\/([a-z0-9-]{2,40})\/scripts\/([a-z0-9-]{1,61})\/?$/.exec(window.location.pathname);
const MINE = /^\/customers\//.test(window.location.pathname);

// the address -> the script's id (once), then the same page as /script/<id>
function CollabScript({ onGoHome }: { onGoHome: () => void }) {
  const [id, setId] = useState<string | null>(null);
  const [miss, setMiss] = useState(false);
  useEffect(() => {
    fetch(`/script-api?c=${COLLAB![1]}&s=${COLLAB![2]}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((j) => setId(j.id)).catch(() => setMiss(true));
  }, []);
  if (miss) return <div className="loading script-missing"><img src="/verse/logo-160.png" alt="שלומיוורס" /><b>הקישור הזה לא פעיל</b></div>;
  if (!id) return <div className="loading">טוען...</div>;
  return <StoryboardProvider key={id} storyboardId={`script:${id}`} onGoHome={onGoHome}><StoryboardContent /></StoryboardProvider>;
}

function getIdFromUrl(): string | null {
  if (SCRIPT) return `script:${SCRIPT[1]}`;
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}

export default function App() {
  const [boardId, setBoardId] = useState<string | null>(getIdFromUrl());

  function openBoard(id: string) {
    const params = new URLSearchParams(window.location.search);
    params.set('id', id);
    window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);
    setBoardId(id);
  }

  function goHome() {
    if (MINE && COLLAB) { window.location.href = `/customers/${COLLAB[1]}/`; return; }   // back = the customer
    if (SCRIPT || COLLAB) { window.location.href = '/script/'; return; }
    window.history.pushState({}, '', window.location.pathname);
    setBoardId(null);
  }

  // Handle browser back/forward
  useState(() => {
    const handler = () => setBoardId(getIdFromUrl());
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  });

  // Review mode without id → redirect to default board
  const params = new URLSearchParams(window.location.search);
  const isReview = params.get('review') === 'true';
  if (/^\/script\/?$/.test(window.location.pathname)) return <ScriptHome />;
  if (COLLAB) return <CollabScript onGoHome={goHome} />;
  if (window.location.pathname.startsWith('/script') && !SCRIPT) {
    return <div className="loading script-missing"><img src="/verse/logo-160.png" alt="שלומיוורס" /><b>הקישור הזה לא פעיל</b></div>;
  }
  if (isReview && !boardId) {
    params.set('id', 'wolt-storyboard-1');
    window.location.replace(`${window.location.pathname}?${params.toString()}`);
    return <div className="loading">מעביר...</div>;
  }

  if (!boardId) {
    return <Dashboard onOpen={openBoard} />;
  }

  return (
    <StoryboardProvider key={boardId} storyboardId={boardId} onGoHome={goHome}>
      <StoryboardContent />
    </StoryboardProvider>
  );
}
