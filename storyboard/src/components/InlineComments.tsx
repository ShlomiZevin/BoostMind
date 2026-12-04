import { useState, useRef, useEffect } from 'react';
import { useCtx } from '../context/StoryboardContext';
import { keysGet } from '../hooks/useRemoteScript';

const cid = () => 'c_' + Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, '').padEnd(6, '0');

interface Props {
  lineId: string;
  sceneId: string;
}

// one line's comments and what this viewer may do with them - shared by the edit view (below) and the customer's page (customer/)
export function useThread(lineId: string, sceneId: string) {
  const {
    comments, addComment, resolveComment, deleteComment,
    reviewerName, mode, save, script, owner, preview, note,
  } = useCtx();
  const mine = !!script && owner && !preview;  // his own page on a client's script: his actions go straight to the record
  const lineComments = comments
    .filter(c => c.lineId === lineId)
    .sort((a, b) => a.createdAt - b.createdAt);
  const unresolved = lineComments.filter(c => !c.resolved);
  const resolved = lineComments.filter(c => c.resolved);
  // a customer deletes only what they wrote on this device (the server checks the same key)
  const canDelete = (c: { id: string; author: string }) => (mine ? true : script ? !preview && c.author === reviewerName && !!keysGet()[c.id] : mode === 'edit' || c.author === reviewerName);
  const resolve = (id: string, on = true) => { if (mine) note(on ? 'resolve' : 'unresolve', id); else { resolveComment(id); setTimeout(() => save(), 100); } };
  const remove = (id: string) => { if (mine) note('delete', id); else { deleteComment(id); setTimeout(() => save(), 100); } };
  // as = the name to write as (the customer's page asks for it together with the first comment)
  const submit = (raw: string, as?: string) => {
    const text = raw.trim();
    if (!text) return;
    if (mine) { note('add', cid(), { lineId, sceneId, text, author: 'שלומי' }); return; }
    addComment(lineId, sceneId, as || reviewerName || 'אנונימי', text);
    setTimeout(() => save(), 100);
  };
  return { mine, lineComments, unresolved, resolved, canDelete, resolve, remove, submit };
}

export function InlineComments({ lineId, sceneId }: Props) {
  const { activeLineId, reviewerName, setReviewerName, mode, data, preview } = useCtx();
  const { mine, unresolved: unresolvedComments, resolved: resolvedComments, canDelete, resolve, remove: removeIt, submit } = useThread(lineId, sceneId);
  const [askDel, setAskDel] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const needsName = !reviewerName && !mine;

  const isOpen = activeLineId === lineId;

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => boxRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      if (needsName && nameRef.current) nameRef.current.focus();
      else if (inputRef.current) inputRef.current.focus();
    }
  }, [isOpen, needsName]);

  // Highlight the parent line on comment hover
  function highlightLine(on: boolean) {
    const lineEl = document.querySelector(`[data-line-id="${lineId}"]`);
    if (lineEl) {
      if (on) lineEl.classList.add('comment-hover');
      else lineEl.classList.remove('comment-hover');
    }
  }

  if (!isOpen) return null;

  const remove = (id: string) => { setAskDel(null); removeIt(id); };
  const delBtn = (id: string) => (askDel === id
    ? <><button className="ic-danger" onClick={() => remove(id)}>למחוק</button><button onClick={() => setAskDel(null)}>ביטול</button></>
    : <button onClick={() => setAskDel(id)}>מחיקה</button>);

  function handleSubmit() {
    if (!input.trim()) return;
    submit(input);
    setInput('');
  }

  return (
    <div
      ref={boxRef}
      className="inline-comments"
      onMouseEnter={() => highlightLine(true)}
      onMouseLeave={() => highlightLine(false)}
    >
      {unresolvedComments.map(c => (
        <div key={c.id} className={`ic-item ${c.author === reviewerName ? 'me' : ''}`}>
          <div className="ic-meta">
            <span className="ic-author">{c.author}</span>
            <span className="ic-time">{formatTime(c.createdAt)}</span>
          </div>
          <div className="ic-text">{c.text}</div>
          <div className="ic-actions">
            {mode === 'edit' && <button onClick={() => resolve(c.id)}>טופל</button>}
            {canDelete(c) && delBtn(c.id)}
          </div>
        </div>
      ))}

      {resolvedComments.length > 0 && (
        <details className="ic-resolved">
          <summary>טופלו ({resolvedComments.length})</summary>
          {resolvedComments.map(c => (
            <div key={c.id} className="ic-item resolved">
              <div className="ic-meta">
                <span className="ic-author">{c.author}</span>
              </div>
              <div className="ic-text">{c.text}</div>
              <div className="ic-actions">
                {mine && <button onClick={() => resolve(c.id, false)}>לא טופל</button>}
                {canDelete(c) && delBtn(c.id)}
              </div>
            </div>
          ))}
        </details>
      )}

      {preview ? (
        <div className="ic-preview">כך הלקוח רואה את ההערות. כדי להגיב, חזרו לעריכה.</div>
      ) : needsName ? (
        <div className="ic-name-prompt">
          <span className="ic-name-label">מה השם שלך?</span>
          {(data.approvers || []).length > 0 && (
            <div className="ic-approver-buttons">
              {data.approvers.map(a => (
                <button key={a} className="ic-approver-btn" onClick={() => setReviewerName(a)}>{a}</button>
              ))}
            </div>
          )}
          <div className="ic-name-row">
            <input
              ref={nameRef}
              type="text"
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              placeholder="או שם אחר..."
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (nameInput.trim()) setReviewerName(nameInput.trim());
                }
              }}
            />
            <button
              className="ic-send"
              disabled={!nameInput.trim()}
              onClick={() => setReviewerName(nameInput.trim())}
            >המשך</button>
          </div>
        </div>
      ) : (
        <div className="ic-input">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={mine ? 'תשובה ללקוח' : 'הערה על השורה'}
            rows={3}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleSubmit(); }
            }}
          />
          <div className="ic-input-footer">
            <span className="ic-writing-as">{mine ? 'שלומי' : reviewerName}</span>
            <button className="ic-send" onClick={handleSubmit} disabled={!input.trim()}>שלח</button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}
