import React from 'react';
import { X } from 'lucide-react';
import { soundManager } from '../utils/audioEffects';

const EMOTES_CATALOG = [
  { id: 'kiss', label: 'Blow Kiss', icon: '💋', desc: 'Sweet romantic kiss' },
  { id: 'hug', label: 'Warm Hug', icon: '🤗', desc: 'Heartfelt warm embrace' },
  { id: 'blush', label: 'Shy Blush', icon: '😳', desc: 'Rosy shy cheeks' },
  { id: 'cuddle', label: 'Cuddle', icon: '🧸', desc: 'Cozy snuggles' },
  { id: 'laugh', label: 'Giggle', icon: '😂', desc: 'Cheerful laughter' },
  { id: 'dance', label: 'Dance', icon: '🕺', desc: 'Groovy moves' },
  { id: 'sleeping', label: 'Sleep', icon: '😴', desc: 'Peaceful snooze' },
  { id: 'celebrating', label: 'Celebrate', icon: '🎉', desc: 'Victory cheer' },
  { id: 'thinking', label: 'Think', icon: '🤔', desc: 'Deep contemplation' },
  { id: 'surprised', label: 'Surprised', icon: '😲', desc: 'Astonished look' },
  { id: 'annoyed', label: 'Pout', icon: '😒', desc: 'Mock annoyed pout' }
];

export default function ProfilePanel({
  isOpen,
  onClose,
  onTriggerEmote,
  gfName = 'Babe',
  ayushName = 'Ayush'
}) {
  if (!isOpen) return null;

  const handleEmoteClick = (emoteId) => {
    soundManager.playPop();
    if (onTriggerEmote) {
      onTriggerEmote(emoteId);
    }
  };

  return (
    <div className="bottom-sheet-backdrop" onClick={onClose}>
      <div 
        className="bottom-sheet-card profile-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Character actions"
      >
        <div className="sheet-handle" />

        <div className="sheet-header">
          <div className="sheet-title-group">
            <h2 className="sheet-title">Character Actions</h2>
            <p className="sheet-subtitle">{gfName} & {ayushName}</p>
          </div>
          <button 
            type="button" 
            className="sheet-close-btn" 
            onClick={onClose}
            aria-label="Close profile"
          >
            <X size={20} />
          </button>
        </div>

        {/* Emotes Trigger Grid */}
        <div className="profile-section">
          <h3 className="section-title">Character Emotes & Poses 🎭</h3>
          <p className="section-desc">Tap any emote to make {ayushName} perform it on stage!</p>
          <div className="emotes-grid">
            {EMOTES_CATALOG.map((emote) => (
              <button
                key={emote.id}
                type="button"
                className="emote-pill-btn"
                onClick={() => handleEmoteClick(emote.id)}
              >
                <span className="emote-icon">{emote.icon}</span>
                <span className="emote-label">{emote.label}</span>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
