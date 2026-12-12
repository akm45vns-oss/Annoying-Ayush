import React from 'react';
import { soundManager } from '../utils/audioEffects';

const shortcuts = [
  { id: 'wardrobe', label: 'Wardrobe', art: 'shirt' },
  { id: 'room', label: 'Room', art: 'chair' },
  { id: 'activities', label: 'Games', art: 'pad' },
  { id: 'profile', label: 'Actions', art: 'stars' }
];

export default function BottomNavigation({ onSelectNav }) {
  return (
    <nav className="stage-shortcuts" aria-label="Main Navigation">
      {shortcuts.map(({ id, label, art }) => (
        <button type="button" key={id} className={`shortcut shortcut-${id}`}
          onClick={() => {
            soundManager.playPop();
            onSelectNav(id);
          }}>
          <span className={`toy toy-${art}`} aria-hidden="true" />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
