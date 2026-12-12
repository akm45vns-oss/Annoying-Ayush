import React, { useState } from 'react';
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
  { id: 'tap_challenge', title: 'Tap Challenge', art: 'target' },
  { id: 'memory_match', title: 'Memory Match', art: 'cards' },
  { id: 'reaction_test', title: 'Reaction Speed', art: 'bolt' },
  { id: 'dance_copy', title: 'Dance Copy', art: 'shoes' },
  { id: 'bubble_pop', title: 'Bubble Pop', art: 'bubbles' },
  { id: 'rps', title: 'Rock Paper Scissors', art: 'scissors' },
  { id: 'guess_sound', title: 'Guess the Sound', art: 'speaker' },
  { id: 'quick_quiz', title: 'Quick Quiz', art: 'question' }
];

export default function ActivityHub({
  isOpen,
  onClose,
  gfName = 'Babe',
  ayushName = 'Ayush'
}) {
  const [activeGameId, setActiveGameId] = useState(null);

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

      {/* ACTIVE MODAL MINI-GAME */}
      {activeGameId === 'tap_challenge' && (
        <TapChallengeGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
        />
      )}
      {activeGameId === 'memory_match' && (
        <MemoryMatchGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
        />
      )}
      {activeGameId === 'reaction_test' && (
        <ReactionTestGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
        />
      )}
      {activeGameId === 'bubble_pop' && (
        <BubblePopGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
        />
      )}
      {activeGameId === 'rps' && (
        <RockPaperScissorsGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
          ayushName={ayushName}
        />
      )}
      {activeGameId === 'dance_copy' && (
        <DanceCopyGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
          ayushName={ayushName}
        />
      )}
      {activeGameId === 'guess_sound' && (
        <GuessTheSoundGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
        />
      )}
      {activeGameId === 'quick_quiz' && (
        <QuickQuizGame
          onFinish={handleFinishGame}
          onClose={() => setActiveGameId(null)}
          gfName={gfName}
          ayushName={ayushName}
        />
      )}
    </>
  );
}
