import React from 'react';
import { getMiniGameRewards } from '../../utils/progressionStorage';

export default function MiniGameRewards({ score }) {
  const { affection, xp } = getMiniGameRewards(score);
  return (
    <div className="summary-rewards">
      <span>💖 +{affection}% Affection</span>
      <span>⭐ +{xp} XP</span>
    </div>
  );
}
