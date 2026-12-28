import { HelpCircle, Sparkles, X } from 'lucide-react';
import { GAME_GUIDES, type GameGuideId } from '../lib/guides';

interface HowToPlaySheetProps {
  gameId: GameGuideId;
  onClose: () => void;
}

export function HowToPlaySheet({ gameId, onClose }: HowToPlaySheetProps) {
  const guide = GAME_GUIDES[gameId];
  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-title"
      onClick={onClose}
    >
      <div className="sheet-card howto-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header-row">
          <div className="howto-heading">
            <span className="howto-badge" aria-hidden="true">
              <HelpCircle size={18} />
            </span>
            <div>
              <h2 className="sheet-title" id="howto-title" style={{ textAlign: 'left', margin: 0 }}>
                {guide.title}
              </h2>
              <p className="howto-subtitle">How to play</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn bordered"
            onClick={onClose}
            aria-label="Close guide"
          >
            <X size={18} />
          </button>
        </div>

        <p className="howto-goal">{guide.goal}</p>

        <ol className="howto-steps">
          {guide.steps.map((step, idx) => (
            <li key={idx} className="howto-step">
              <span className="howto-step-num" aria-hidden="true">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="howto-tip">
          <Sparkles size={15} className="howto-tip-icon" aria-hidden="true" />
          <span>{guide.tip}</span>
        </div>

        <button
          type="button"
          className="btn-primary full"
          onClick={onClose}
          id="btn-howto-close"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
