import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

const DURATION = 750;

/**
 * Un montant qui monte (ou descend) jusqu'à sa vraie valeur. `children` reçoit la valeur du moment, à mettre en forme ; la
 * première et la dernière image montrent toujours un nombre entier. « Réduire les animations » : la valeur directement.
 */
export function CountUp({ value, children }: { value: number; children: (shown: number) => React.ReactNode }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (reduced) return;
    const start = from.current;
    if (start === value) return;
    let frame = 0;
    let begun: number | null = null;
    const step = (now: number) => {
      begun ??= now;
      const t = Math.min(1, (now - begun) / DURATION);
      const next = t === 1 ? value : Math.round(start + (value - start) * (1 - Math.pow(1 - t, 4)));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduced, value]);
  return children(reduced ? value : shown);
}
