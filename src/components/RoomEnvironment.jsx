import React from 'react';
import { getRoomThemeById } from '../utils/roomSettings';

export default function RoomEnvironment({ themeId, lightingMode }) {
  const theme = getRoomThemeById(themeId);
  const portrait = theme.id === 'studio' ? 'portrait' : `${theme.id}-portrait`;
  return (
    <div className={`scenery light-${lightingMode}`} style={{ backgroundColor: theme.wallColor }} aria-hidden="true">
      <picture key={theme.id}>
        <source media="(max-aspect-ratio: 9/10)" srcSet={`/studio/${portrait}.webp`} />
        <img fetchPriority="high" className={`room-art art-${theme.id}`} src={`/studio/${theme.id}.webp`} alt="" draggable="false" />
      </picture>
    </div>
  );
}
