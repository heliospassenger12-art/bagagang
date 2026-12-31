/** Assemble l'avatar, du plus loin au plus près. */
import { bodyLayers, frameOf } from './body';
import { aidShapes, bagShapes, glassesShapes, HAT_FIT, hatOf, itemShapes, jewelShapes, neckShapes } from './extras';
import { beard, hairLayers } from './hair';
import { ears, faceBase, features, headLines, mouthOf } from './head';
import { boundsOf, ellipse, type AvatarShape } from './kit';
import { bendLegs, liftOf, type AvatarAct } from './moves';
import type { AvatarLook } from './options';

export interface AvatarDrawing {
  shapes: AvatarShape[];
  /** Cadre à montrer : x, y, largeur, hauteur. */
  view: readonly [number, number, number, number];
}

function headShapes(look: AvatarLook, blink = false): { behind: AvatarShape[]; front: AvatarShape[] } {
  const fit = HAT_FIT[look.hat];
  const hair = fit === 'hide' ? { back: [], front: [], shadow: [] } : hairLayers(look, fit === 'press');
  const hat = hatOf(look);
  const covered = look.hat === 'scarf';
  return {
    behind: headLines([...hat.behind, ...hair.back]),
    front: headLines([
      ...(covered ? [] : [...ears(look), ...aidShapes(look)]),
      ...faceBase(look),
      ...hair.shadow,
      ...beard(look),
      ...features(look, blink),
      ...mouthOf(look),
      ...jewelShapes(covered ? { ...look, earrings: 'none' } : look),
      ...(covered ? [...hat.front, ...glassesShapes(look)] : [...glassesShapes(look), ...hair.front, ...hat.front]),
    ]),
  };
}

/**
 * Retire les traits trop fins pour se voir à cette taille (`scale` : points d'écran par unité du dessin) : un petit portrait
 * dans une liste se dessine avec moitié moins de tracés, et il est plus net.
 */
export function forSize(shapes: readonly AvatarShape[], scale: number): AvatarShape[] {
  return shapes.filter((shape) => shape.fill !== undefined || (shape.width ?? 1) * scale >= 0.42);
}

/** Haut du cadre en pied : juste au-dessus du plus haut chapeau. */
const TOP = 28;

/** Ce qui est posé par terre à côté de lui ne vole pas avec lui : il le retrouve une fois arrivé. */
const LEFT_BEHIND: ReadonlySet<AvatarLook['item']> = new Set(['suitcase', 'surfboard', 'skis', 'poles', 'guitar', 'ball']);

/** L'avatar en pied. `blink` : les yeux fermés, le temps d'un clignement. `act` : son geste quand il arrive. */
export function drawAvatar(chosen: AvatarLook, blink = false, act: AvatarAct = 'stand'): AvatarDrawing {
  const look: AvatarLook = act !== 'stand' && LEFT_BEHIND.has(chosen.item) ? { ...chosen, item: 'none' } : chosen;
  const frame = frameOf(look, act);
  const still = bodyLayers(look, frame);
  const cloth = look.top === 'longDress' || (look.top !== 'dress' && look.top !== 'jumpsuit' && look.top !== 'dungarees' && look.bottom === 'longSkirt');
  // Assis, les jambes ne bougent pas.
  const legs = (shapes: readonly AvatarShape[]): AvatarShape[] => (frame.seated ? [...shapes] : bendLegs(shapes, act, { ankle: frame.ankle, axis: frame.hip * 0.5 + 2.4, cloth }));
  const body = { ...still, legs: legs(still.legs), torso: legs(still.torso) };
  const bag = bagShapes(look, frame);
  const item = itemShapes(look, frame);
  const head = headShapes(look, blink);
  const wide = act === 'stand' && look.item === 'none' && look.stance === 'standing' ? 200 : 244;
  return {
    shapes: [...item.behind, ...head.behind, ...body.behind, ...bag.behind, ...body.legs, ...body.torso, ...neckShapes(look), ...bag.front, ...item.front.filter(() => look.item === 'float'), ...body.arms, ...body.front, ...item.front.filter(() => look.item !== 'float'), ...head.front],
    view: [120 - wide / 2, TOP, wide, frame.floor - (frame.seated ? 0 : liftOf(act, frame.ankle)) + 10 - TOP],
  };
}

/** L'ombre au sol, sous les pieds ou les roues. */
export function groundShadow(look: AvatarLook): AvatarShape {
  const { floor } = frameOf(look);
  return { d: ellipse(120, floor + 1, look.stance === 'standing' ? 56 : 72, 6.5), fill: '#0B1418', opacity: 0.17 };
}

/** Ne garde que ce qui touche le cadre : la vignette d'un œil n'a pas besoin des chaussures. */
export function cropTo(shapes: readonly AvatarShape[], [x, y, w, h]: AvatarDrawing['view']): AvatarShape[] {
  return shapes.filter(({ d, width = 0 }) => {
    const [left, up, right, down] = boundsOf(d);
    return right + width >= x && left - width <= x + w && down + width >= y && up - width <= y + h;
  });
}

/** Hauteur où le portrait s'arrête, sous les épaules. */
const BUST = 168;

/**
 * Le plus petit rond posé sur `BUST` qui contient toute la tête, coiffure et chapeau compris : le visage reste le plus
 * grand possible. Ce qui tombe à côté du cou (cheveux longs) peut être coupé.
 */
function roundCrop(shapes: readonly AvatarShape[]): number {
  let radius = 51;
  for (const { d } of shapes) {
    for (const [, px, py] of d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
      const up = BUST - Number(py);
      if (up < 56) continue;
      const aside = Number(px) - 120;
      radius = Math.max(radius, (aside * aside + up * up) / (2 * up));
    }
  }
  return Math.min(140, Math.ceil(radius * 2) + 3);
}

/** Le portrait rond : tête et épaules seulement. */
export function drawPortrait(look: AvatarLook): AvatarDrawing {
  const frame = frameOf({ ...look, pose: 'relaxed', item: 'none', stance: 'standing' });
  const body = bodyLayers({ ...look, pose: 'relaxed', item: 'none', stance: 'standing' }, frame);
  const bag = bagShapes(look, frame);
  const head = headShapes(look);
  const size = roundCrop([...head.behind, ...head.front]);
  return {
    shapes: [...head.behind, ...body.behind, ...bag.behind, ...body.torso, ...neckShapes(look), ...bag.front, ...body.arms, ...head.front],
    view: [120 - size / 2, BUST - size, size, size],
  };
}
