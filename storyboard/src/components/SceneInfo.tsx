import { LOGO } from '../art';
import { useCtx } from '../context/StoryboardContext';
import { getSceneDuration } from '../hooks/useTiming';

// how long it will run, the way a person says it (not "30s")
export function lengthHe(sec: number) {
  const s = Math.max(5, Math.round(sec / 5) * 5);
  if (s < 60) return `כ־${s} שניות`;
  const m = Math.floor(s / 60), r = s % 60;
  return r ? `כ־${m}:${String(r).padStart(2, '0')} דקות` : m === 1 ? 'כדקה' : `כ־${m} דקות`;
}

export function SceneInfo() {
  const { data, mode, updateMeta, script } = useCtx();
  const total = data.scenes.reduce((n, sc) => n + getSceneDuration(sc, data.timing, data.columns, data.speakers), 0);
  const day = (t: number | null) => (t ? new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' }) : '');

  if (mode !== 'edit') {
    return (
      <div className="scene-info">
        {script ? (
          <div className="lgs">
            {script.logo ? <><img src={script.logo} alt={script.brand} /><i>×</i></> : script.brand ? <><span className="brand-name">{script.brand}</span><i>×</i></> : null}
            <img src={LOGO} alt="שלומיוורס" />
          </div>
        ) : <div className="lgs"><img src={LOGO} alt="שלומיוורס" /></div>}
        <h2>{data.title}</h2>
        <div className="tagline">{data.subtitle}</div>
        <div className="setup">{data.description}</div>
        {script && (
          script.status === 'approved'
            ? <div className="sc-state ok"><b>✓ התסריט אושר</b><span>{script.approvedBy.join(' · ')}{script.approvedAt ? ` · ${day(script.approvedAt)}` : ''}</span></div>
            : <div className="sc-state">
                <div className="sc-meta"><b>סבב {script.round}{script.round <= script.rounds ? ` מתוך ${script.rounds}` : ''}</b><span>אורך משוער {lengthHe(total)}</span></div>
                <ol className="sc-steps"><li>קוראים</li><li>מעירים על כל שורה בלחיצה על <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-label="הערה"><path d="M4 5h16v11H9l-5 4z"/></svg></li><li><a href="#approval">מאשרים בסוף העמוד</a></li></ol>
              </div>
        )}
      </div>
    );
  }

  return (
    <div className="scene-info">
      <input
        className="si-input si-title"
        value={data.title}
        onChange={e => updateMeta({ title: e.target.value })}
        placeholder={script ? "שם התסריט" : "שם הסטוריבורד..."}
      />
      <input
        className="si-input si-subtitle"
        value={data.subtitle}
        onChange={e => updateMeta({ subtitle: e.target.value })}
        placeholder={script ? "שורה מתחת לשם (לא חובה)" : "כותרת משנה..."}
      />
      <textarea
        className="si-input si-description"
        value={data.description}
        onChange={e => updateMeta({ description: e.target.value })}
        placeholder={script ? "כמה מילים ללקוח לפני התסריט (לא חובה)" : "תיאור הסצנה..."}
        rows={3}
      />
    </div>
  );
}
