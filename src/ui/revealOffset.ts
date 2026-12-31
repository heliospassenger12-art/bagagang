export interface Span {
  top: number;
  bottom: number;
}

/**
 * Où faire défiler pour que `element` tienne dans `frame` (mesures à l'écran), ou `null` s'il y est déjà. Trop grand pour tenir : on montre
 * son début.
 */
export function revealOffset(offset: number, frame: Span, element: Span, margin: number): number | null {
  // Rien de mesuré (élément démonté) : ne pas bouger.
  if (frame.bottom <= frame.top || element.bottom <= element.top) return null;
  const down = element.bottom + margin - frame.bottom;
  const up = element.top - margin - frame.top;
  const move = up < 0 ? up : Math.min(down, up);
  return Math.abs(move) < 1 || (up >= 0 && down <= 0) ? null : Math.max(0, offset + move);
}
