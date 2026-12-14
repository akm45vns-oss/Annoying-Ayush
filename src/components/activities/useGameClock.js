import { useEffect, useState } from 'react';

// Calculate from elapsed time so slow frames cannot stretch a round.
export default function useGameClock(seconds) {
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    const end = performance.now() + seconds * 1000;
    let timer;
    function tick() {
      const ms = end - performance.now();
      const left = Math.max(0, Math.ceil(ms / 1000));
      setRemaining(left);
      if (left) timer = setTimeout(tick, ms - (left - 1) * 1000);
    }
    timer = setTimeout(tick, 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  return remaining;
}
