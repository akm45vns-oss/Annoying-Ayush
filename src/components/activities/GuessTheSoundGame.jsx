import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Volume2, Trophy } from 'lucide-react';
import GameResultActions from './GameResultActions';
import { soundManager } from '../../utils/audioEffects';

const SOUND_LIBRARY = [
  { id: 'kiss', name: 'Sweet Kiss 💋', icon: '💋', play: () => soundManager.playKiss() },
  { id: 'boing', name: 'Funny Boing 🤪', icon: '🤾', play: () => soundManager.playBoing() },
  { id: 'laugh', name: 'Playful Giggle 🤣', icon: '😂', play: () => soundManager.playLaugh() },
  { id: 'fanfare', name: 'Victory Fanfare 🎺', icon: '🎺', play: () => soundManager.playFanfare() },
  { id: 'purr', name: 'Cozy Purr 🐱', icon: '😻', play: () => soundManager.playCuddleHum() },
  { id: 'boop', name: 'Nose Boop 👃', icon: '✨', play: () => soundManager.playBoop() },
  { id: 'pop', name: 'Bubble Pop 🫧', icon: '🎈', play: () => soundManager.playPop() }
];

const getRandomRoundData = () => {
  const target = SOUND_LIBRARY[Math.floor(Math.random() * SOUND_LIBRARY.length)];
  const others = SOUND_LIBRARY.filter((s) => s.id !== target.id);
  const shuffledOthers = [...others].sort(() => 0.5 - Math.random()).slice(0, 3);
  const roundOptions = [...shuffledOthers, target].sort(() => 0.5 - Math.random());
  return { target, options: roundOptions };
};

export default function GuessTheSoundGame({ onFinish, onReplay, soundEnabled, onEnableSound, onClose, gfName = 'Babe' }) {
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [roundData, setRoundData] = useState(getRandomRoundData);
  const [selectedOption, setSelectedOption] = useState(null);
  const advanceTimer = useRef(null);
  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  const [isAnswered, setIsAnswered] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const autoPlayTimeoutRef = useRef(null);

  const totalRounds = 5;
  const currentSound = roundData.target;
  const options = roundData.options;

  const startNextRound = useCallback(() => {
    setIsAnswered(false);
    setSelectedOption(null);
    const nextData = getRandomRoundData();
    setRoundData(nextData);

  }, []);

  useEffect(() => {
    if (!soundEnabled || isGameOver || isAnswered) return;
    autoPlayTimeoutRef.current = setTimeout(() => {
      currentSound.play();
    }, 400);
    return () => {
      if (autoPlayTimeoutRef.current) clearTimeout(autoPlayTimeoutRef.current);
    };
  }, [roundData, currentSound, soundEnabled, isGameOver, isAnswered]);

  const handleReplay = () => {
    if (currentSound) {
      currentSound.play();
    }
  };

  const handleSelectOption = (opt) => {
    if (isAnswered) return;
    setIsAnswered(true);
    setSelectedOption(opt.id);

    if (opt.id === currentSound.id) {
      soundManager.playChime();
      setScore((s) => s + 20);
    } else {
      soundManager.playBoing();
    }

    // Advance to next round or end game
    advanceTimer.current = setTimeout(() => {
      if (round >= totalRounds) {
        setIsGameOver(true);
      } else {
        setRound((r) => r + 1);
        startNextRound();
      }
    }, 1200);
  };

  return (
    <div className="activity-modal-backdrop" onClick={onClose}>
      <div 
        className="activity-game-container guess-sound-game"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Guess the Sound Mini-Game"
      >
        <div className="game-top-bar">
          <div className="game-stat-pill">
            <span>Round {round}/{totalRounds}</span>
          </div>
          <div className="game-title-badge">Guess the Sound 🎵</div>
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

        {!soundEnabled ? (
          <div className="game-summary-card">
            <Volume2 size={36} />
            <h3 className="summary-title">Sound is off</h3>
            <p className="summary-score">This game needs sound effects. Turn them on in the game settings to hear each clue.</p>
            <button type="button" className="claim-reward-btn" onClick={onEnableSound}>Turn on sound &amp; play</button>
          </div>
        ) : !isGameOver ? (
          <div className="sound-game-body">
            <p className="arena-instruction">Listen carefully and identify the sound!</p>

            <div className="sound-play-card">
              <button 
                type="button"
                className="sound-listen-btn pulse-glow"
                onClick={handleReplay}
                aria-label="Play sound again"
              >
                <Volume2 size={36} />
                <span>Replay Sound 🔊</span>
              </button>
            </div>

            <div className="sound-options-grid">
              {options.map((opt) => {
                let statusClass = '';
                if (isAnswered) {
                  if (opt.id === currentSound.id) {
                    statusClass = 'correct';
                  } else if (opt.id === selectedOption) {
                    statusClass = 'wrong';
                  }
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`sound-option-card ${statusClass}`}
                    onClick={() => handleSelectOption(opt)}
                    disabled={isAnswered}
                  >
                    <span className="sound-opt-icon">{opt.icon}</span>
                    <span className="sound-opt-name">{opt.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="game-summary-card">
            <div className="summary-trophy">🎵</div>
            <h3 className="summary-title">Game Finished, {gfName}!</h3>
            <p className="summary-score">Final Score: <strong>{score}</strong> / 100 pts</p>
            <GameResultActions game="sound" value={score} unit="pts" onReplay={onReplay} onFinish={onFinish} />
          </div>
        )}
      </div>
    </div>
  );
}
