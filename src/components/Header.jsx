import React, { useRef } from 'react';
import { Settings, Volume2, VolumeX } from 'lucide-react';
import { soundManager } from '../utils/audioEffects';

export default function Header({ onOpenSettings, onUnlockSecretHeart, daysTogether, isMuted, onToggleMute }) {
  const taps = useRef({ count: 0, last: 0 });

  function tapHeart() {
    soundManager.playPop();
    const now = Date.now();
    const count = now - taps.current.last < 3500 ? taps.current.count + 1 : 1;
    taps.current = { count: count % 5, last: now };
    if (count === 5) onUnlockSecretHeart();
  }

  return (
    <header className="game-header">
      <div className="brand">
        <h1 className="game-title">Annoying <span>Ayush</span></h1>
        <button className="together" type="button" onClick={tapHeart} aria-label="Secret heart button">
          <span className="toy toy-heart" aria-hidden="true" />
          {daysTogether === null ? 'Together' : `${daysTogether} days together`}
        </button>
      </div>
      <div className="header-actions">
        <button type="button" className="round-control" onClick={onToggleMute}
          aria-label={isMuted ? 'Turn sound on' : 'Mute sound'} title={isMuted ? 'Turn sound on' : 'Mute sound'}>
          {isMuted ? <VolumeX /> : <Volume2 />}
        </button>
        <button className="round-control settings-toggle-btn" type="button" onClick={onOpenSettings}
          aria-label="Open settings" title="Settings">
          <Settings />
        </button>
      </div>
    </header>
  );
}
