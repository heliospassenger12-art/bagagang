/**
 * La carte de lieu qu'on regarde dans une bande qui défile : au début la première, à la fin la dernière, entre les
 * deux celle du milieu.
 */
export function cardInView(offset: number, viewport: number, content: number, card: { first: number; width: number; gap: number; count: number }): number {
  if (card.count < 1) return -1;
  const most = content - viewport;
  const progress = most > 0 ? Math.min(1, Math.max(0, offset / most)) : 0;
  const start = card.first + card.width / 2;
  const eye = offset + start + (viewport - 2 * start) * progress;
  return Math.min(card.count - 1, Math.max(0, Math.round((eye - start) / (card.width + card.gap))));
}
