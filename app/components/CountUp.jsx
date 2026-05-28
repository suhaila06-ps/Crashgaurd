'use client';

import { useState, useEffect } from 'react';

export default function CountUp({ value, duration = 800 }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const target = Math.max(0, Math.floor(value || 0));
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      setDisplay(Math.floor(target * p));
      if (p < 1) requestAnimationFrame(tick);
      else setDisplay(target);
    };
    requestAnimationFrame(tick);
  }, [value, duration]);

  return <span>{display}</span>;
}
