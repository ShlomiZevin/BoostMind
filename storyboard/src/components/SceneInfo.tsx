import { LOGO } from '../art';
import { useCtx } from '../context/StoryboardContext';

export function SceneInfo() {
  const { data, mode, updateMeta, script } = useCtx();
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
            ? <div className="sc-state ok"><b>התסריט אושר</b><span>{script.approvedBy.join(', ')}{script.approvedAt ? ` · ${day(script.approvedAt)}` : ''}</span></div>
            : <div className="sc-state"><b>סבב {script.round}{script.round <= script.rounds ? ` מתוך ${script.rounds}` : ''}</b><span>הערה על כל שורה · אישור בסוף העמוד</span></div>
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
        placeholder="שם הסטוריבורד..."
      />
      <input
        className="si-input si-subtitle"
        value={data.subtitle}
        onChange={e => updateMeta({ subtitle: e.target.value })}
        placeholder="כותרת משנה..."
      />
      <textarea
        className="si-input si-description"
        value={data.description}
        onChange={e => updateMeta({ description: e.target.value })}
        placeholder="תיאור הסצנה..."
        rows={3}
      />
    </div>
  );
}
