/** Le manège des pochettes : des pochettes sur un cercle, on tourne sans jamais arriver au bout. Calculs purs. */

/** Les places du manège. À deux pochettes, chacune y est deux fois : il y a toujours une voisine de chaque côté. */
export function seatsOf<T>(ways: readonly T[]): readonly T[] {
  return ways.length === 2 ? [...ways, ...ways] : ways;
}

/** Écart d'une pochette au centre, en pochettes : 0 = devant, −1 = à gauche, 1 = à droite. */
export function ringOffset(index: number, position: number, count: number): number {
  'worklet';
  const turned = (((index - position + count / 2) % count) + count) % count;
  return turned - count / 2;
}

/** La pochette devant nous. */
export function frontOf(position: number, count: number): number {
  'worklet';
  return ((Math.round(position) % count) + count) % count;
}

/** Où s'arrête le manège après un geste : jamais plus d'une pochette à la fois, et un petit coup de doigt suffit. */
export function settle(from: number, position: number, speed: number): number {
  'worklet';
  const start = Math.round(from);
  const moved = position - start;
  const pushed = Math.abs(speed) > 0.9 ? Math.sign(speed) : Math.abs(moved) > 0.28 ? Math.sign(moved) : 0;
  // Le doigt est revenu en arrière : on ne l'emmène pas dans l'autre sens.
  if (pushed !== 0 && Math.abs(moved) > 0.05 && Math.sign(moved) !== pushed) return start;
  return start + pushed;
}

/** Le chemin le plus court vers une pochette. */
export function nearest(index: number, position: number, count: number): number {
  return Math.round(position + ringOffset(index, position, count));
}

export interface Pose {
  x: number;
  turn: number;
  scale: number;
  opacity: number;
}

/** Place d'une pochette à l'écran, `reach` étant l'écart entre la pochette de devant et ses voisines. */
export function poseAt(offset: number, reach: number): Pose {
  'worklet';
  const far = Math.abs(offset);
  return {
    x: Math.sin(Math.min(1.5, far) * (Math.PI / 3)) * Math.sign(offset) * (reach / Math.sin(Math.PI / 3)),
    turn: -offset * 40,
    scale: 1 - 0.27 * Math.min(1, far) - 0.2 * Math.max(0, far - 1),
    // Au dos du manège, elle passe d'un bord à l'autre : on ne doit pas la voir sauter.
    opacity: far < 1.1 ? 1 : Math.max(0, 1 - (far - 1.1) / 0.32),
  };
}
