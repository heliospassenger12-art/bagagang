/** « Au hasard » : un avatar tiré au sort, mais jamais habillé n'importe comment. */
import { AVATAR_OPTIONS, PLAIN_LOOK, type AvatarLook } from './options';

type Cloth = AvatarLook['topColor'];
/** Haut, bas, chaussures, petite touche : des couleurs qui vont ensemble. */
const OUTFITS: readonly (readonly [Cloth, Cloth, Cloth, Cloth])[] = [
  ['coral', 'denim', 'white', 'sun'], ['lagoon', 'sand', 'brown', 'coral'], ['sun', 'navy', 'white', 'coral'], ['white', 'denim', 'coral', 'lagoon'], ['pink', 'navy', 'white', 'sun'],
  ['green', 'sand', 'brown', 'white'], ['navy', 'sand', 'white', 'coral'], ['burgundy', 'denim', 'brown', 'sand'], ['lilac', 'denim', 'white', 'sun'], ['sky', 'navy', 'coral', 'white'],
  ['khaki', 'black', 'sand', 'coral'], ['mint', 'denim', 'sand', 'pink'], ['orange', 'navy', 'white', 'lagoon'], ['sand', 'lagoon', 'coral', 'sun'],
];
const DARK_HAIR = ['black', 'black', 'darkBrown', 'darkBrown', 'brown'] as const;
const LIGHT_HAIR = ['black', 'darkBrown', 'brown', 'chestnut', 'lightBrown', 'darkBlond', 'blond', 'ginger', 'auburn', 'grey'] as const;
const FUN_HAIR = ['pink', 'lagoon', 'blue', 'purple', 'red', 'platinum'] as const;
const DARK_SKIN: ReadonlySet<AvatarLook['skin']> = new Set(['s7', 's8', 's9', 's10', 's11', 's12']);

/**
 * `next` : un nombre entre 0 et 1 (`Math.random` dans l'app, une suite fixe dans les tests).
 * Jamais de casque audio : on ne comprend pas d'où il sort (retour du propriétaire). Ne tire jamais au sort ce qui est trop personnel : fauteuil roulant, appareil auditif, foulard, turban.
 */
export function randomLook(next: () => number, keep: AvatarLook = PLAIN_LOOK): AvatarLook {
  const one = <T,>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(next() * list.length))] as T;
  const maybe = <T,>(chance: number, list: readonly T[], otherwise: T): T => (next() < chance ? one(list) : otherwise);
  const O = AVATAR_OPTIONS;
  const skin = one(O.skin);
  const [topColor, bottomColor, shoesColor, accent] = one(OUTFITS);
  const hairColor = next() < 0.12 ? one(FUN_HAIR) : one<AvatarLook['hairColor']>(DARK_SKIN.has(skin) ? DARK_HAIR : LIGHT_HAIR);
  const top = one(O.top);
  const pattern = maybe(0.45, O.pattern.slice(1), 'plain');
  const hat = maybe(0.3, O.hat.filter((kind) => kind !== 'none' && kind !== 'scarf' && kind !== 'turban' && kind !== 'helmet' && kind !== 'goggles' && kind !== 'headphones'), 'none');
  return {
    ...PLAIN_LOOK,
    skin,
    face: one(O.face),
    ears: one(O.ears),
    freckles: maybe(0.25, O.freckles.slice(1), 'none'),
    spot: maybe(0.15, O.spot.slice(1), 'none'),
    blush: maybe(0.8, ['soft'] as const, 'none' as AvatarLook['blush']),
    eyes: one(O.eyes),
    eyeColor: DARK_SKIN.has(skin) ? one(O.eyeColor.slice(0, 4)) : one(O.eyeColor),
    lashes: one(O.lashes),
    brows: one(O.brows.filter((kind) => kind !== 'mono')),
    nose: one(O.nose),
    noseSize: one(O.noseSize),
    // Toujours un visage souriant.
    mouth: one(['smile', 'smile', 'smile', 'laugh', 'soft', 'soft', 'teeth'] as const),
    mouthSize: one(O.mouthSize),
    hair: one(O.hair.filter((style) => style !== 'balding' && style !== 'bald')),
    hairColor,
    beard: maybe(0.22, O.beard.slice(1), 'none'),
    hat,
    hatColor: accent,
    glasses: maybe(0.28, O.glasses.slice(1), 'none'),
    glassesColor: one(['black', 'gold', 'brown', 'coral', 'lagoon'] as const),
    earrings: maybe(0.3, O.earrings.slice(1), 'none'),
    build: one(O.build),
    height: one(O.height),
    pose: one(O.pose),
    top,
    topColor,
    pattern,
    patternColor: accent,
    jacket: pattern === 'plain' && top !== 'dress' && top !== 'longDress' && top !== 'hoodie' ? maybe(0.35, O.jacket.slice(1), 'none') : 'none',
    jacketColor: accent === 'white' ? bottomColor : accent,
    bottom: one(O.bottom),
    bottomColor,
    shoes: one(O.shoes.filter((kind) => kind !== 'bare')),
    shoesColor,
    socks: maybe(0.3, O.socks.slice(1), 'none'),
    neck: maybe(0.35, O.neck.filter((kind) => kind !== 'none' && kind !== 'headphones'), 'none'),
    neckColor: accent,
    bag: maybe(0.3, O.bag.slice(1), 'none'),
    bagColor: accent,
    item: maybe(0.4, O.item.slice(1), 'none'),
    itemColor: accent === topColor ? bottomColor : accent,
    // Ce qui est personnel ne se tire pas au sort.
    stance: keep.stance,
    aid: keep.aid,
    backdrop: keep.backdrop,
  };
}
