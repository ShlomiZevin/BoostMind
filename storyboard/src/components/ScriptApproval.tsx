import { useState } from 'react';
import { useCtx } from '../context/StoryboardContext';

// The customer's approval (shlomiverse.com/script/<id>): ONE card at the end of the script - who has to approve, who
// already did, one button. What they approve is the whole script as they see it (the server refuses an approval made on
// an older version). Named approvers: each approves by their name; none named: whoever reviews, with the name they give.
// The customer's own page (customer/CustomerPage.tsx) shows the same thing in its side panel / bottom sheet; this card is
// what his edit view shows at the end of the script.

// who approves, who did, and the two acts - shared by this card (his edit view) and the customer's page (customer/)
export function useApproval() {
  const { data, reviewerName, setReviewerName, approveAll, unapproveAll, save, script, saving, owner, preview } = useCtx();
  const look = owner;  // his page (edit or customer view): the same card, nothing to press - approving is theirs
  const named = data.approvers || [];
  const done = data.globalApprovals || [];
  const approved = script?.status === 'approved';
  const people = named.length ? named : !look && reviewerName ? [reviewerName] : [];
  const go = (name: string) => {
    if (reviewerName !== name) setReviewerName(name);
    approveAll(name);
    setTimeout(() => save(), 50);
  };
  const undo = (name: string) => { unapproveAll(name); setTimeout(() => save(), 50); };
  return { script, look, preview, named, done, approved, people, go, undo, saving, reviewerName, setReviewerName };
}

export const dayHe = (t: number | null) => (t ? new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' }) : '');

export function ScriptApproval() {
  const { script, look, preview, named, done, approved, people, go: approve, undo, saving, reviewerName, setReviewerName } = useApproval();
  const [asking, setAsking] = useState<string | null>(null);  // the name being confirmed
  const [nameInput, setNameInput] = useState('');
  if (!script) return null;
  const day = dayHe;

  if (approved) {
    return (
      <section className="sa sa-done" id="approval">
        <div className="sa-mark" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
        <h3>התסריט אושר</h3>
        <p>{script.approvedBy.join(' · ')}{script.approvedAt ? ` · ${day(script.approvedAt)}` : ''}</p>
        <p className="sa-next">תודה! מכאן ממשיכים לצילום.</p>
      </section>
    );
  }

  const go = (name: string) => { approve(name); setAsking(null); };

  return (
    <section className="sa" id="approval">
      <h3>אישור התסריט</h3>
      <p className="sa-sub">{named.length > 1 ? 'התסריט עובר לצילום כשכל המאשרים אישרו.' : 'אחרי האישור התסריט עובר לצילום.'} הערות אפשר להשאיר על כל שורה גם לפני.</p>

      {people.length > 0 && (
        <ul className="sa-list">
          {people.map((n) => {
            const ok = done.includes(n);
            return (
              <li key={n} className={ok ? 'ok' : ''}>
                <span className="sa-who">{n}</span>
                {look ? <span className="sa-state">{ok ? <b>✓ אושר</b> : <i>ממתין</i>}</span> : ok ? (
                  <span className="sa-state"><b>✓ אושר</b>{n === reviewerName && <button className="sa-undo" disabled={saving} onClick={() => undo(n)}>ביטול</button>}</span>
                ) : asking === n ? (
                  <span className="sa-confirm">
                    <button className="sa-btn" disabled={saving} onClick={() => go(n)}>כן, לאשר בשם {n}</button>
                    <button className="sa-undo" onClick={() => setAsking(null)}>לא עכשיו</button>
                  </span>
                ) : (
                  <span className="sa-state"><i>ממתין</i><button className="sa-btn" onClick={() => (n === reviewerName ? go(n) : setAsking(n))}>אישור</button></span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {look && !named.length && <p className="sa-sub">{preview ? 'כאן הלקוח כותב את שמו ומאשר.' : 'לא הוגדרו מאשרים - מי שפותח את הקישור מאשר בשמו.'}</p>}
      {!look && !named.length && !reviewerName && (
        <div className="sa-name">
          <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="השם שלך" maxLength={60}
            onKeyDown={(e) => { if (e.key === 'Enter' && nameInput.trim().length > 1) setReviewerName(nameInput.trim()); }} />
          <button className="sa-btn" disabled={nameInput.trim().length < 2} onClick={() => setReviewerName(nameInput.trim())}>המשך לאישור</button>
        </div>
      )}
    </section>
  );
}
