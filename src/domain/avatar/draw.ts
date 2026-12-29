/** Assemble l'avatar, du plus loin au plus près. */
import { bodyLayers, frameOf } from './body';
import { aidShapes, bagShapes, glassesShapes, HAT_FIT, hatOf, itemShapes, jewelShapes, neckShapes } from './extras';
import { beard, hairLayers } from './hair';
import { ears, faceBase, features, headLines, mouthOf } from './head';
import type { AvatarShape } from './kit';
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

/** L'avatar en pied. `blink` : les yeux fermés, le temps d'un clignement. */
export function drawAvatar(look: AvatarLook, blink = false): AvatarDrawing {
  const frame = frameOf(look);
  const body = bodyLayers(look, frame);
  const bag = bagShapes(look, frame);
  const item = itemShapes(look, frame);
  const head = headShapes(look, blink);
  const wide = look.item === 'none' && look.stance === 'standing' ? 200 : 244;
  return {
    shapes: [...item.behind, ...head.behind, ...body.behind, ...bag.behind, ...body.legs, ...body.torso, ...neckShapes(look), ...bag.front, ...item.front.filter(() => look.item === 'float'), ...body.arms, ...body.front, ...item.front.filter(() => look.item !== 'float'), ...head.front],
    view: [120 - wide / 2, 2, wide, frame.floor + 8],
  };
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
