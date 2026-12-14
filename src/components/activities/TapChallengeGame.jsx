import React, { useState } from 'react';
import { X, Trophy, Timer } from 'lucide-react';
import useGameClock from './useGameClock';
import GameResultActions from './GameResultActions';
import { soundManager } from '../../utils/audioEffects';

const getRandomTarget = () => {
  return {
    id: Math.random(),
    x: Math.floor(15 + Math.random() * 70),
    y: Math.floor(37 + Math.random() * 42),
    art: ['heart', 'wings', 'kiss'][Math.floor(Math.random() * 3)]
  };
};

export default function TapChallengeGame({ onFinish, onReplay, onClose, gfName = 'Babe' }) {
  const [score, setScore] = useState(0);
  const timeLeft = useGameClock(25);
  const gameState = timeLeft ? 'playing' : 'ended';
  const [target, setTarget] = useState(getRandomTarget);

  const handleTapTarget = (e) => {
    e.stopPropagation();
    if (gameState !== 'playing') return;
    soundManager.playPop();
    setScore((s) => s + 10);
    setTarget(getRandomTarget());
  };

  return (
    <div className="activity-modal-backdrop" onClick={onClose}>
      <div 
        className="activity-game-container tap-challenge-game"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Tap Challenge Mini-Game"
      >
        <div className="game-top-bar">
          <div className="game-stat-pill">
            <Timer size={16} />
            <span>{timeLeft}s</span>
          </div>
          <div className="game-title-badge">Tap Challenge 🎯</div>
          <div className="game-stat-pill score">
            <Trophy size={16} />
            <span>{score}</span>
          </div>
          <button 
            type="button" 
            className="game-exit-btn" 
            onClick={onClose}
            aria-label="Exit game"
          >
            <X size={18} />
          </button>
        </div>

        {gameState === 'playing' ? (
          <div className="game-tap-arena">
            <p className="arena-instruction">Tap each target before time runs out!</p>
            <button
              type="button"
              key={target.id}
              className="challenge-tap-target bounce-pop"
              style={{ left: `${target.x}%`, top: `${target.y}%` }}
              onClick={handleTapTarget}
              aria-label="Tap target"
            >
              <span className={`toy toy-${target.art}`} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="game-summary-card">
            <div className="summary-trophy">🏆</div>
            <h3 className="summary-title">Time's Up, {gfName}!</h3>
            <p className="summary-score">Final Score: <strong>{score}</strong> pts</p>
            <GameResultActions game="tap" value={score} unit="pts" onReplay={onReplay} onFinish={onFinish} />
          </div>
        )}
      </div>
    </div>
  );
}
