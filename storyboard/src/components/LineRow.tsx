import { useRef, useCallback, useState } from 'react';
import { Icon } from './Icon';
import { Line, SpeakerConfig } from '../types';
import { useCtx } from '../context/StoryboardContext';
import { InlineComments } from './InlineComments';
import { TimingBadge } from './TimingBadge';
import { Tooltip } from './Tooltip';
import { Stopwatch } from './Stopwatch';

interface Props {
  line: Line;
  sceneId: string;
  index: number;
  speakers: SpeakerConfig[];
  totalLines: number;
}

export function LineRow({ line, sceneId, index, speakers, totalLines }: Props) {
  const {
    data, mode, insertLine, deleteLine, updateLineField,
    activeLineId, setActiveLineId, comments, showComments, timingMode,
    selectedLines, toggleSelectLine, reviewerName, approve, unapprove, save, customer, updateLine,
  } = useCtx();
  const [whoOpen, setWhoOpen] = useState(false);

  const columns = data.columns || [{ id: 'text', name: 'טקסט', width: '1fr' }];
  const isDirection = line.type === 'direction';
  const speaker = speakers.find(s => s.id === line.speaker) || speakers.find(s => s.id === 'direction');
  const isSilent = speaker?.isSilent || false;
  const lineComments = comments.filter(c => c.lineId === line.id && !c.resolved);
  const isActive = activeLineId === line.id;
  const isSelected = selectedLines.has(line.id);
  const [deleteModal, setDeleteModal] = useState(false);
  const approvers = data.approvers || [];
  const lineApprovals = (data.approvals || {})[line.id] || [];
  const isApprover = approvers.includes(reviewerName);
  const iApprovedLine = lineApprovals.includes(reviewerName);

  const speakerStyle = isDirection
    ? { color: '#E97316', background: '#FFF7ED' }
    : { color: speaker?.color || '#7C3AED', background: speaker?.bgColor || '#F5F0FF' };

  const gridCols = `24px 85px ${columns.map(c => c.width || '1fr').join(' ')}`;
  // the customer's page: an empty line (one he is still writing) isn't shown
  if (customer && !String(line.text || '').trim() && !Object.values(line.fields || {}).some((v) => String(v || '').trim())) return null;

  function getFieldValue(columnId: string, colIndex: number): string {
    if (columnId === 'text') return line.text || '';
    // For the first column, fall back to line.text (legacy data)
    if (colIndex === 0 && !line.fields?.[columnId] && line.text) return line.text;
    return line.fields?.[columnId] || '';
  }

  return (
    <>
      {mode === 'edit' && (
        <div className={`insert-between ${index === 0 ? 'first' : ''}`}>
          <button
            className="insert-between-btn"
            onClick={() => insertLine(sceneId, index)}
            title="הוסף שורה כאן"
          >+</button>
        </div>
      )}

      <div
        className={`line ${isDirection ? 'direction' : ''} ${isActive ? 'active' : ''} ${isSelected ? 'selected' : ''} ${isSilent ? 'silent' : ''} ${(line as any).together ? 'tog' : ''} ${lineComments.length ? 'cm-on' : ''}`}
        data-line-id={line.id}
      >
        {(line as any).together && index === 0 && <div className="tog-label">בו זמנית</div>}
        <div className={`line-main ${columns.length === 1 ? 'cols-1' : ''}`} style={{ gridTemplateColumns: gridCols }}>
          {mode === 'edit' ? (
            <div className="line-checkbox" onClick={e => { e.stopPropagation(); toggleSelectLine(line.id); }}>
              <Icon n={isSelected ? 'boxOn' : 'box'} />
            </div>
          ) : !customer && approvers.length > 0 ? (
            <div className="line-approve-cell-wrap"><Tooltip text={lineApprovals.length > 0
              ? approvers.map(n => `${lineApprovals.includes(n) ? '✓' : '○'} ${n}`).join('\n')
              : isApprover ? 'לחץ לאישור' : ''}>
              <div
                className={`line-approve-cell ${iApprovedLine ? 'approved' : ''} ${lineApprovals.length > 0 && !iApprovedLine ? 'others-approved' : ''}`}
                onClick={isApprover ? () => {
                  if (iApprovedLine) unapprove(line.id, reviewerName);
                  else approve(line.id, reviewerName);
                  setTimeout(() => save(), 300);
                } : undefined}
              >
                {iApprovedLine ? (
                  <span className="lac-check">✓</span>
                ) : isApprover ? (
                  <span className="lac-hint"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12.5l5 5 9-11"/></svg></span>
                ) : lineApprovals.length > 0 ? (
                  <span className="lac-check others">✓</span>
                ) : null}
              </div>
            </Tooltip></div>
          ) : (
            <div className="line-checkbox-placeholder" />
          )}
          <div className="line-speaker-wrap" style={{ background: speakerStyle.background }}>
            <div
              className="line-speaker"
              style={speakerStyle}
              onClick={mode === 'edit' ? () => setWhoOpen(!whoOpen) : undefined}
              title={mode === 'edit' ? 'מי אומר את השורה' : undefined}
            >
              <div className="dot" style={{ background: speakerStyle.color }} />
              {isDirection ? 'בימוי' : speaker?.name || ''}
            </div>
            {whoOpen && mode === 'edit' && (
              <div className="who-pick" onMouseLeave={() => setWhoOpen(false)}>
                {speakers.map(sp => (
                  <button key={sp.id} style={{ color: sp.color }} className={sp.id === (isDirection ? 'direction' : line.speaker) ? 'on' : ''}
                    onClick={() => { setWhoOpen(false); updateLine(sceneId, line.id, sp.isDirection ? { speaker: sp.id, type: 'direction' } : { speaker: sp.id, type: 'dialogue' }); }}>
                    <i style={{ background: sp.color }} />{sp.isDirection ? 'בימוי' : sp.name}
                  </button>
                ))}
              </div>
            )}
            {!timingMode && !customer && (
              <div className="line-timing" onClick={e => e.stopPropagation()}>
                <TimingBadge line={line} sceneId={sceneId} />
              </div>
            )}
          </div>

          {columns.map((col, colIdx) => (
            <FieldCell
              key={col.id}
              value={getFieldValue(col.id, colIdx)}
              placeholder={col.name}
              editable={mode === 'edit'}
              isDirection={isDirection}
              onChange={(val) => updateLineField(sceneId, line.id, col.id, val)}
            />
          ))}

          {showComments && (
            <button className={`line-cm ${lineComments.length ? 'has' : ''}`} aria-label="הערה" onClick={(e) => { e.stopPropagation(); setActiveLineId(isActive ? null : line.id); }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>{lineComments.length > 0 && <b>{lineComments.length}</b>}
            </button>
          )}

          <div className="line-actions">
            {showComments && (
              <button
                className={`line-btn ${lineComments.length > 0 ? 'has-comments' : ''}`}
                onClick={(e) => { e.stopPropagation(); setActiveLineId(isActive ? null : line.id); }}
              >
                <Icon n="comment" />
              </button>
            )}
            {mode === 'edit' && totalLines > 1 && (
              <button className="line-btn" onClick={() => setDeleteModal(true)}><Icon n="trash" /></button>
            )}
          </div>
        </div>
        {timingMode && <Stopwatch line={line} sceneId={sceneId} />}
        {showComments && <InlineComments lineId={line.id} sceneId={sceneId} />}
      </div>
      {deleteModal && (
        <div className="modal-overlay" onClick={() => setDeleteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>מחיקת שורה</h3>
            <p>למחוק את השורה?</p>
            <div className="modal-buttons">
              <button className="btn btn-danger" onClick={() => { deleteLine(sceneId, line.id); setDeleteModal(false); }}>מחיקה</button>
              <button className="btn btn-outline modal-cancel" onClick={() => setDeleteModal(false)}>ביטול</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Editable cell for each column
function FieldCell({ value, placeholder, editable, isDirection, onChange }: {
  value: string;
  placeholder: string;
  editable: boolean;
  isDirection: boolean;
  onChange: (val: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const handleBlur = useCallback(() => {
    if (!ref.current) return;
    const newVal = ref.current.innerText.trim();
    if (newVal !== value) onChange(newVal);
  }, [value, onChange]);

  return (
    <div
      ref={ref}
      data-col={placeholder} className={`line-field ${value ? '' : 'empty'} ${isDirection ? 'direction-text' : ''}`}
      contentEditable={editable}
      suppressContentEditableWarning
      data-placeholder={editable ? placeholder : ''}
      onBlur={handleBlur}
      onKeyDown={e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ref.current?.blur(); }
      }}
    >
      {value}
    </div>
  );
}
