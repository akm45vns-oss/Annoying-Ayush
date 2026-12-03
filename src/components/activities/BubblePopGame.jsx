import React, { useState, useEffect, useRef } from 'react';
import { X, Trophy, Timer, Sparkles } from 'lucide-react';
import { soundManager } from '../../utils/audioEffects';
import MiniGameRewards from './MiniGameRewards';

export default function BubblePopGame({ onFinish, onClose, gfName = 'Babe' }) {
  const [bubbles, setBubbles] = useState([]);
  const [poppedCount, setPoppedCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isGameOver, setIsGameOver] = useState(false);
  const timerRef = useRef(null);
  const spawnRef = useRef(null);

  useEffect(() => {
    // Timer
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          clearInterval(spawnRef.current);
          setIsGameOver(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Bubble spawner
    spawnRef.current = setInterval(() => {
      const colors = ['#ff80ab', '#80d8ff', '#ffd180', '#b9f6ca', '#ea80fc'];
      const now = Date.now();
      const speed = 3 + Math.random() * 3;
      const newBubble = {
        id: Math.random() + now,
        x: Math.floor(10 + Math.random() * 80),
        restPosition: Math.floor(10 + Math.random() * 65),
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.floor(45 + Math.random() * 30),
        speed,
        expiresAt: now + speed * 1000
      };
      setBubbles((prev) => [...prev.filter((bubble) => bubble.expiresAt > now), newBubble]);
    }, 600);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (spawnRef.current) clearInterval(spawnRef.current);
    };
  }, []);

  const handlePopBubble = (bubbleId) => {
    soundManager.playPop();
    setPoppedCount((c) => c + 1);
    setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
  };

  const handleClaim = () => {
    onFinish(poppedCount * 10);
  };

  return (
    <div className="activity-modal-backdrop" onClick={onClose}>
      <div 
        className="activity-game-container bubble-pop-game"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Bubble Pop Mini-Game"
      >
        <div className="game-top-bar">
          <div className="game-stat-pill">
            <Timer size={16} />
            <span>{timeLeft}s</span>
          </div>
          <div className="game-title-badge">Bubble Pop 🫧</div>
          <div className="game-stat-pill score">
            <Trophy size={16} />
            <span>{poppedCount}</span>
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

        {!isGameOver ? (
          <div className="bubble-arena">
            {bubbles.map((b) => (
              <button
                key={b.id}
                type="button"
                className="floating-bubble"
                style={{
                  left: `min(${b.x}%, calc(100% - ${b.size}px))`,
                  '--rest-position': `${b.restPosition}%`,
                  width: `${b.size}px`,
                  height: `${b.size}px`,
                  backgroundColor: b.color + '44',
                  borderColor: b.color,
                  animationDuration: `${b.speed}s`
                }}
                onClick={() => handlePopBubble(b.id)}
                onAnimationEnd={() => setBubbles((prev) => prev.filter((bubble) => bubble.id !== b.id))}
                aria-label="Pop bubble"
              >
                <div className="bubble-shine" />
              </button>
            ))}
          </div>
        ) : (
          <div className="game-summary-card">
            <div className="summary-trophy">🫧</div>
            <h3 className="summary-title">{poppedCount} Bubbles Popped!</h3>
            <p className="summary-score">Awesome popping frenzy, {gfName}! 💖</p>
            <MiniGameRewards score={poppedCount * 10} />
            <button 
              type="button" 
              className="claim-reward-btn"
              onClick={handleClaim}
            >
              <Sparkles size={18} />
              <span>Great Job! Continue</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
