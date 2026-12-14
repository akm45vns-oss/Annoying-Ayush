import { useEffect, useState } from 'react';
import { RotateCcw, LayoutGrid } from 'lucide-react';

export default function GameResultActions({ game, value, unit, lowerWins, onReplay, onFinish }) {
  const key = 'annoying_ayush_best_' + game;
  const [previous] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null && Number.isFinite(Number(raw)) && Number(raw) >= 0 ? Number(raw) : null;
    } catch {
      return null;
    }
  });
  const improved = previous === null || (lowerWins ? value < previous : value > previous);
  const best = improved ? value : previous;
  useEffect(() => {
    if (improved) {
      try { localStorage.setItem(key, String(best)); } catch { /* Private browsing */ }
    }
  }, [best, improved, key]);

  return (
    <div className="result-actions">
      <p role="status">{improved && previous !== null ? 'New best!' : 'Personal best'} {unit === 'round' ? 'Round ' + best : best + ' ' + unit}</p>
      <div>
        <button type="button" className="result-menu" onClick={onFinish}><LayoutGrid size={16} /> Games</button>
        <button type="button" className="claim-reward-btn" onClick={onReplay}><RotateCcw size={16} /> Play again</button>
      </div>
    </div>
  );
}
