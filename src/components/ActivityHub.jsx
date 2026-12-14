import React, { useEffect, useState } from 'react';
import { X, Play } from 'lucide-react';
import { soundManager } from '../utils/audioEffects';
import TapChallengeGame from './activities/TapChallengeGame';
import MemoryMatchGame from './activities/MemoryMatchGame';
import ReactionTestGame from './activities/ReactionTestGame';
import BubblePopGame from './activities/BubblePopGame';
import RockPaperScissorsGame from './activities/RockPaperScissorsGame';
import DanceCopyGame from './activities/DanceCopyGame';
import GuessTheSoundGame from './activities/GuessTheSoundGame';
import QuickQuizGame from './activities/QuickQuizGame';

const ACTIVITIES_LIST = [
  { id: 'tap_challenge', Game: TapChallengeGame, title: 'Tap Challenge', art: 'target' },
  { id: 'memory_match', Game: MemoryMatchGame, title: 'Memory Match', art: 'cards' },
  { id: 'reaction_test', Game: ReactionTestGame, title: 'Reaction Speed', art: 'bolt' },
  { id: 'dance_copy', Game: DanceCopyGame, title: 'Dance Copy', art: 'shoes' },
  { id: 'bubble_pop', Game: BubblePopGame, title: 'Bubble Pop', art: 'bubbles' },
  { id: 'rps', Game: RockPaperScissorsGame, title: 'Rock Paper Scissors', art: 'scissors' },
  { id: 'guess_sound', Game: GuessTheSoundGame, title: 'Guess the Sound', art: 'speaker' },
  { id: 'quick_quiz', Game: QuickQuizGame, title: 'Quick Quiz', art: 'question' }
];

export default function ActivityHub({
  isOpen,
  onClose,
  soundEnabled,
  onEnableSound,
  gfName = 'Babe',
  ayushName = 'Ayush'
}) {
  const [activeGameId, setActiveGameId] = useState(null);

  const [attempt, setAttempt] = useState(0);
  const Game = ACTIVITIES_LIST.find(activity => activity.id === activeGameId)?.Game;

  useEffect(() => {
    if (!isOpen) return;
    const goBack = event => {
      if (event.key !== 'Escape') return;
      if (activeGameId) setActiveGameId(null);
      else onClose();
    };
    window.addEventListener('keydown', goBack);
    return () => window.removeEventListener('keydown', goBack);
  }, [isOpen, activeGameId, onClose]);

  if (!isOpen) return null;

  const handleLaunchGame = (gameId) => {
    soundManager.playPop();
    setActiveGameId(gameId);
  };

  const handleFinishGame = () => {
    soundManager.playFanfare();
    setActiveGameId(null);
  };

  return (
    <>
      {!activeGameId && (
        <div className="bottom-sheet-backdrop" onClick={onClose}>
          <div 
            className="bottom-sheet-card activity-hub-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Activities and Mini-Games"
          >
            <div className="sheet-handle" />

            <div className="sheet-header">
              <div className="sheet-title-group">
                <h2 className="sheet-title">Mini-games</h2>
              </div>
              <button 
                type="button" 
                className="sheet-close-btn" 
                onClick={onClose}
                aria-label="Close activities hub"
              >
                <X size={20} />
              </button>
            </div>

            <div className="activities-grid">
              {ACTIVITIES_LIST.map((act) => (
                <button type="button" key={act.id} className="activity-card"
                  onClick={() => handleLaunchGame(act.id)} aria-label={`Play ${act.title}`}>
                  <span className={`toy toy-${act.art}`} aria-hidden="true" />
                  <span className="activity-name">{act.title}</span>
                  <Play size={17} fill="currentColor" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {Game && (
        <Game
          key={attempt}
          onReplay={() => setAttempt(n => n + 1)}
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
          ayushName={ayushName}
          soundEnabled={soundEnabled}
          onEnableSound={onEnableSound}
        />
      )}
    </>
  );
}
