import React from 'react';
import { X } from 'lucide-react';

const EMOTES_CATALOG = [
  { id: 'kiss', label: 'Blow Kiss', art: 'kiss' },
  { id: 'hug', label: 'Warm Hug', art: 'bear' },
  { id: 'blush', label: 'Shy Blush', art: 'blush' },
  { id: 'cuddle', label: 'Cuddle', art: 'moon' },
  { id: 'laugh', label: 'Giggle', art: 'laugh' },
  { id: 'dance', label: 'Dance', art: 'notes' },
  { id: 'sleeping', label: 'Sleep', art: 'sleep' },
  { id: 'celebrating', label: 'Celebrate', art: 'celebrate' },
  { id: 'thinking', label: 'Think', art: 'think' },
  { id: 'surprised', label: 'Surprised', art: 'surprised' },
  { id: 'annoyed', label: 'Pout', art: 'pout' },
  { id: 'loveNote', label: 'Love Note', art: 'letter' }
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
            <h2 className="sheet-title">Actions</h2>
            <p className="sheet-subtitle">{gfName} & {ayushName}</p>
          </div>
          <button 
            type="button" 
            className="sheet-close-btn" 
            onClick={onClose}
            aria-label="Close actions"
          >
            <X size={20} />
          </button>
        </div>

        {/* Emotes Trigger Grid */}
        <div className="profile-section">
          <div className="emotes-grid">
            {EMOTES_CATALOG.map((emote) => (
              <button
                key={emote.id}
                type="button"
                className="emote-pill-btn"
                onClick={() => handleEmoteClick(emote.id)}
              >
                <span className={`toy toy-${emote.art}`} aria-hidden="true" />
                <span className="emote-label">{emote.label}</span>
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
