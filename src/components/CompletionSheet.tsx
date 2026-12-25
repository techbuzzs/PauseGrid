import { Trophy } from 'lucide-react';
import { formatDuration } from '../lib/date';

interface CompletionSheetProps {
  title: string;
  subtitle: string;
  elapsedSeconds: number;
  streak: number;
  thirdStatLabel: string;
  thirdStatValue: string;
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
  accent?: 'sage' | 'slate';
  statLabelsOverride?: {
    first: string;
    firstValue: string;
    second: string;
  };
}

export function CompletionSheet({
  title,
  subtitle,
  elapsedSeconds,
  streak,
  thirdStatLabel,
  thirdStatValue,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
  accent = 'sage',
  statLabelsOverride,
}: CompletionSheetProps) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="sheet-win-title">
      <div className="sheet-card">
        <div className="sheet-trophy" aria-hidden="true">
          <Trophy size={28} />
        </div>
        <div>
          <h2 className="sheet-title" id="sheet-win-title">
            {title}
          </h2>
          <p className="sheet-subtitle">{subtitle}</p>
        </div>
        <div className="sheet-stats">
          <div>
            <div className="sheet-stat-val tabular">
              {statLabelsOverride ? statLabelsOverride.firstValue : formatDuration(elapsedSeconds)}
            </div>
            <div className="sheet-stat-lbl">
              {statLabelsOverride ? statLabelsOverride.first : 'Time'}
            </div>
          </div>
          <div>
            <div className="sheet-stat-val tabular">{streak}</div>
            <div className="sheet-stat-lbl">
              {statLabelsOverride ? statLabelsOverride.second : 'Day Streak'}
            </div>
          </div>
          <div>
            <div className="sheet-stat-val tabular">{thirdStatValue}</div>
            <div className="sheet-stat-lbl">{thirdStatLabel}</div>
          </div>
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn btn-ghost" id="btn-sheet-secondary" onClick={onSecondary}>
            {secondaryLabel}
          </button>
          <button
            type="button"
            className={`btn ${accent === 'slate' ? 'btn-slate' : 'btn-sage'}`}
            id="btn-sheet-primary"
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
