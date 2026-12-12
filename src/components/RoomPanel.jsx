import React from 'react';
import { X, Check, Sun, Sunset, Moon } from 'lucide-react';
import { ROOM_THEMES } from '../utils/roomSettings';
import { saveProgression } from '../utils/progressionStorage';
import { soundManager } from '../utils/audioEffects';

const lighting = [
  ['day', 'Daylight', Sun], ['sunset', 'Sunset', Sunset], ['night', 'Night', Moon]
];

export default function RoomPanel({ onClose, progression, onUpdateProgression }) {
  const { currentTheme, currentLighting } = progression.room;
  function changeRoom(changes) {
    soundManager.playPop();
    const updated = { ...progression, room: { ...progression.room, ...changes } };
    saveProgression(updated);
    onUpdateProgression(updated);
  }

  return (
    <section className="room-editor" aria-label="Room and lighting">
      <div className="sheet-header">
        <h2 className="sheet-title">Your room</h2>
        <button type="button" className="sheet-close-btn" onClick={onClose} aria-label="Close room settings"><X /></button>
      </div>
      <div className="room-options">
        <div className="light-options" role="group" aria-label="Lighting">
          {lighting.map(([id, title, Icon]) => (
            <button type="button" key={id} aria-pressed={currentLighting === id}
              onClick={() => changeRoom({ currentLighting: id })}>
              <Icon size={18} />{title}
            </button>
          ))}
        </div>
        <div className="room-previews">
          {ROOM_THEMES.map(theme => (
            <button type="button" key={theme.id} aria-pressed={currentTheme === theme.id}
              onClick={() => changeRoom({ currentTheme: theme.id })}>
              <img src={`/studio/${theme.id}.webp`} alt="" />
              {currentTheme === theme.id && <Check className="theme-check" size={24} strokeWidth={3} />}
              {theme.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
