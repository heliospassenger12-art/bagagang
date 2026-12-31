/**
 * Les gestes d'un avatar qui arrive (« Qui vient ? ») : en l'air, à la réception, en pleine course, un salut. Même personne, mêmes
 * habits, même visage : seuls les bras et les jambes bougent. Les jambes se plient en déformant ce qui est déjà dessiné (peau,
 * pantalon, jupe, chaussures), un nouvel habit n'a donc rien à prévoir.
 */
import { HEAD_X } from './head';
import { mapPath, type AvatarShape } from './kit';

export const AVATAR_ACTS = ['stand', 'jump', 'land', 'runLeft', 'runRight', 'greet'] as const;
export type AvatarAct = (typeof AVATAR_ACTS)[number];

/** Une jambe pliée : part de sa longueur gardée, écart du genou et du pied vers l'extérieur, pointe du pied (radians). */
interface Leg {
  long: number;
  knee: number;
  foot: number;
  tilt: number;
}
const STRAIGHT: Leg = { long: 1, knee: 0, foot: 0, tilt: 0 };
const LIFTED: Leg = { long: 0.6, knee: 7, foot: -3, tilt: 0.12 };
/** Sous une robe ou une jupe longue, le genou monte moins : l'ourlet reste un ourlet. */
const LIFTED_UNDER_CLOTH: Leg = { long: 0.8, knee: 5, foot: -1, tilt: 0.12 };
/** À droite du dessin, puis à gauche. */
const LEGS: Partial<Record<AvatarAct, readonly [Leg, Leg]>> = {
  jump: [{ long: 0.8, knee: 11, foot: 15, tilt: 0.34 }, { long: 0.8, knee: 11, foot: 15, tilt: 0.34 }],
  land: [{ long: 0.76, knee: 15, foot: 10, tilt: 0 }, { long: 0.76, knee: 15, foot: 10, tilt: 0 }],
  runLeft: [LIFTED, STRAIGHT],
  runRight: [STRAIGHT, LIFTED],
};

/** Les jambes commencent ici ; au-dessus, rien ne bouge. */
const HIPS = 258;
/** De part et d'autre de l'axe, une jupe passe en douceur d'une jambe à l'autre. */
const SEAM = 6;

function bent({ long, knee, foot, tilt }: Leg, side: 1 | -1, ankle: number, axis: number, x: number, y: number): [number, number] {
  const part = Math.min(1, (y - HIPS) / (ankle - HIPS));
  const out = side * (knee * Math.sin(Math.PI * part) + foot * part);
  if (y <= ankle) return [x + out, HIPS + (y - HIPS) * long];
  // Sous la cheville, le pied reste entier : il tourne, il ne se tord pas.
  const [dx, dy, a] = [x - side * axis, y - ankle, -tilt * side];
  return [side * axis + dx * Math.cos(a) - dy * Math.sin(a) + out, HIPS + (ankle - HIPS) * long + dx * Math.sin(a) + dy * Math.cos(a)];
}

/** De combien le sol remonte vers le corps quand les deux jambes sont pliées. */
export function liftOf(act: AvatarAct, ankle: number): number {
  const legs = LEGS[act];
  return legs ? (1 - Math.max(legs[0].long, legs[1].long)) * (ankle - HIPS) : 0;
}

/** Plie les jambes de tout ce qui descend sous les hanches. `axis` : écart entre l'axe du corps et une cheville ; `cloth` : robe ou jupe longue. */
export function bendLegs(shapes: readonly AvatarShape[], act: AvatarAct, { ankle, axis, cloth }: { ankle: number; axis: number; cloth: boolean }): AvatarShape[] {
  const plan = LEGS[act];
  if (!plan) return [...shapes];
  const legs = plan.map((leg) => (cloth && leg === LIFTED ? LIFTED_UNDER_CLOTH : leg)) as [Leg, Leg];
  const put = (d: string): string =>
    mapPath(d, (px, py) => {
      if (py <= HIPS) return [px, py];
      const x = px - HEAD_X;
      const share = Math.max(0, Math.min(1, (x + SEAM) / (SEAM * 2)));
      const right = bent(legs[0], 1, ankle, axis, x, py);
      const left = bent(legs[1], -1, ankle, axis, x, py);
      return [HEAD_X + right[0] * share + left[0] * (1 - share), right[1] * share + left[1] * (1 - share)];
    });
  return shapes.map((shape) => ({ ...shape, d: put(shape.d), ...(shape.clip ? { clip: put(shape.clip) } : {}) }));
}
