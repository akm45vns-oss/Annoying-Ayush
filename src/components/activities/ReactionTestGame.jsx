import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import GameResultActions from './GameResultActions';
import { soundManager } from '../../utils/audioEffects';

export default function ReactionTestGame({ onFinish, onReplay, onClose, gfName = 'Babe' }) {
  const [state, setState] = useState('waiting'); // 'waiting' | 'ready' | 'tapped' | 'early'
  const [reactionTime, setReactionTime] = useState(null);
  const startTimeRef = useRef(0);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (state !== 'waiting') return;
    // Schedule random trigger between 1.5s and 4.0s
    const delay = 1500 + Math.random() * 2500;
    timeoutRef.current = setTimeout(() => {
      soundManager.playChime();
      startTimeRef.current = Math.round(performance.now());
      setState('ready');
    }, delay);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [state]);

  const handleClickArena = () => {
    if (state === 'waiting') {
      // Tapped too early
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      soundManager.playBoing();
      setState('early');
    } else if (state === 'ready') {
      const diff = Math.round(performance.now()) - startTimeRef.current;
      soundManager.playChime();
      setReactionTime(diff);
      setState('tapped');
    }
  };

  const handleRetry = () => {
    setState('waiting');
    setReactionTime(null);
  };

  const canTap = state === 'waiting' || state === 'ready';
  return (
    <div className="activity-modal-backdrop" onClick={onClose}>
      <div 
        className="activity-game-container reaction-test-game"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Reaction Speed Test Mini-Game"
      >
        <div className="game-top-bar">
          <div className="game-title-badge">Reaction Test ⚡</div>
          <button 
            type="button" 
            className="game-exit-btn" 
            onClick={onClose}
            aria-label="Exit game"
          >
            <X size={18} />
          </button>
        </div>

        <div 
          className={`reaction-arena ${state}`}
          role={canTap ? 'button' : undefined}
          tabIndex={canTap ? 0 : undefined}
          onKeyDown={event => {
            if (canTap && !event.repeat && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault();
              handleClickArena();
            }
          }}
          onClick={handleClickArena}
        >
          {state === 'waiting' && (
            <div className="reaction-prompt">
              <span className="reaction-emoji">⏳</span>
              <h3>Wait for Green...</h3>
              <p>Don't tap yet!</p>
            </div>
          )}

          {state === 'ready' && (
            <div className="reaction-prompt">
              <span className="reaction-emoji">💥</span>
              <h3>TAP NOW!</h3>
            </div>
          )}

          {state === 'early' && (
            <div className="reaction-prompt">
              <span className="reaction-emoji">⚠️</span>
              <h3>Too early!</h3>
              <p>Patience, {gfName}! Wait for green.</p>
              <button 
                type="button" 
                className="retry-btn" 
                onClick={(e) => { e.stopPropagation(); handleRetry(); }}
              >
                Try Again
              </button>
            </div>
          )}

          {state === 'tapped' && (
            <div className="game-summary-card">
              <div className="summary-trophy">⚡</div>
              <h3 className="summary-title">{reactionTime} ms!</h3>
              <p className="summary-score">
                {reactionTime < 280 ? 'Lightning reflexes! ⚡' : 'Great timing! 💕'}
              </p>
              <GameResultActions game="reaction" value={reactionTime} unit="ms" lowerWins onReplay={onReplay} onFinish={onFinish} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
