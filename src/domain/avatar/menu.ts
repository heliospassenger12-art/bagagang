/**
 * L'écran de création de l'avatar, sans rien d'affiché : ce qui se règle ensemble, ce qui a un effet en ce moment, ce que
 * change un choix, et le cadre à montrer pour bien le voir.
 */
import { frameOf } from './body';
import { HAT_FIT } from './extras';
import { frameOnHead } from './head';
import { choicesOf, type AvatarLook, type AvatarPart } from './options';

/** `color` : des pastilles ; `tile` : son propre avatar avec chaque choix ; `level` : petit, moyen, grand. */
export type AvatarRowKind = 'color' | 'tile' | 'level';
export interface AvatarRow {
  part: AvatarPart;
  kind: AvatarRowKind;
}
const rows = (kind: AvatarRowKind, ...parts: AvatarPart[]): AvatarRow[] => parts.map((part) => ({ part, kind }));
const colors = (...parts: AvatarPart[]) => rows('color', ...parts);
const tiles = (...parts: AvatarPart[]) => rows('tile', ...parts);
const levels = (...parts: AvatarPart[]) => rows('level', ...parts);

/** Une page = une rangée de couleurs ou deux, puis les dessins, puis les petits réglages. */
export const AVATAR_PAGES = {
  skin: [...colors('skin'), ...tiles('freckles', 'spot', 'blush', 'age')],
  shape: [...tiles('face', 'ears'), ...colors('aid')],
  eyes: [...colors('eyeColor'), ...tiles('eyes'), ...levels('eyeSize', 'eyeGap', 'eyeHeight')],
  lashes: [...colors('shadow'), ...tiles('lashes')],
  brows: [...colors('browColor'), ...tiles('brows'), ...levels('browHeight')],
  nose: [...tiles('nose'), ...levels('noseSize')],
  mouth: [...colors('lipColor'), ...tiles('mouth'), ...levels('mouthSize')],
  hair: [...colors('hairColor', 'hairTips'), ...tiles('hair')],
  beard: [...colors('beardColor'), ...tiles('beard')],
  hat: [...colors('hatColor'), ...tiles('hat')],
  build: tiles('build', 'height', 'stance'),
  pose: tiles('pose'),
  top: [...colors('topColor', 'bottomColor'), ...tiles('top'), ...colors('patternColor'), ...tiles('pattern')],
  jacket: [...colors('jacketColor'), ...tiles('jacket')],
  bottom: [...colors('bottomColor'), ...tiles('bottom')],
  shoes: [...colors('shoesColor', 'socks'), ...tiles('shoes')],
  glasses: [...colors('glassesColor'), ...tiles('glasses')],
  jewels: [...colors('jewel'), ...tiles('earrings', 'piercing')],
  neck: [...colors('neckColor', 'jewel'), ...tiles('neck')],
  bag: [...colors('bagColor'), ...tiles('bag')],
  item: [...colors('itemColor'), ...tiles('item')],
  backdrop: tiles('backdrop'),
} satisfies Record<string, readonly AvatarRow[]>;
export type AvatarPage = keyof typeof AVATAR_PAGES;

export const AVATAR_SECTIONS = {
  face: ['skin', 'shape', 'eyes', 'lashes', 'brows', 'nose', 'mouth'],
  hair: ['hair', 'beard', 'hat'],
  body: ['build', 'pose'],
  clothes: ['top', 'jacket', 'bottom', 'shoes'],
  extras: ['glasses', 'jewels', 'neck', 'bag', 'item'],
  scene: ['backdrop'],
} as const satisfies Record<string, readonly AvatarPage[]>;
export type AvatarSection = keyof typeof AVATAR_SECTIONS;

const SIZES = ['small', 'medium', 'large'] as const;
const HEIGHTS = ['low', 'medium', 'high'] as const;
/** Rangés autrement à l'écran que dans la recette : les peaux de la plus claire à la plus foncée, les tailles du petit au grand. */
const SHOWN: { readonly [Part in AvatarPart]?: readonly AvatarLook[Part][] } = {
  skin: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12'],
  blush: ['none', 'soft', 'strong'],
  ears: SIZES,
  eyeSize: SIZES,
  eyeGap: ['close', 'medium', 'far'],
  eyeHeight: HEIGHTS,
  browHeight: HEIGHTS,
  noseSize: SIZES,
  mouthSize: SIZES,
  height: ['short', 'medium', 'tall'],
};
/** Les choix d'un réglage, dans l'ordre où on les montre. */
export const shownChoices = (part: AvatarPart): readonly string[] => SHOWN[part] ?? choicesOf(part);

/** Un seul vêtement du cou aux pieds : le bas ne se voit pas. */
const ONE_PIECE: ReadonlySet<AvatarLook['top']> = new Set(['dress', 'longDress', 'jumpsuit']);
const wearsJewel = (look: AvatarLook) => (look.earrings !== 'none' && look.hat !== 'scarf') || look.piercing !== 'none';
/** Les chaussettes dépassent : jambes nues, ou chaussures ouvertes. */
const showsSocks = (look: AvatarLook) => {
  if (look.shoes === 'bare' || look.shoes === 'boots') return false;
  const bareLegs = look.top === 'dress' || (!ONE_PIECE.has(look.top) && look.top !== 'dungarees' && (look.bottom === 'shorts' || look.bottom === 'skirt' || look.bottom === 'leggings'));
  return bareLegs || look.shoes === 'sandals' || look.shoes === 'flats';
};

/** Ce réglage change-t-il quelque chose sur l'avatar tel qu'il est ? Sinon, sa rangée ne s'affiche pas. */
export function hasEffect(look: AvatarLook, page: AvatarPage, part: AvatarPart): boolean {
  switch (part) {
    case 'eyeColor':
      return look.eyes !== 'smiling' && look.eyes !== 'calm';
    case 'ears':
    case 'aid':
    case 'earrings':
      return look.hat !== 'scarf';
    case 'hairTips':
      return look.hair !== 'shaved' && look.hair !== 'bald';
    case 'beardColor':
      return look.beard !== 'none';
    case 'hatColor':
      return look.hat !== 'none';
    case 'glassesColor':
      return look.glasses !== 'none';
    case 'jewel':
      return page === 'neck' ? look.neck === 'necklace' || look.neck === 'pearls' : wearsJewel(look);
    case 'neckColor':
      return look.neck !== 'none' && look.neck !== 'necklace' && look.neck !== 'pearls';
    case 'bagColor':
      return look.bag !== 'none';
    case 'itemColor':
      return look.item !== 'none';
    case 'jacketColor':
      return look.jacket !== 'none';
    case 'patternColor':
      return look.pattern !== 'plain' || look.top === 'jersey';
    case 'bottomColor':
      // Sur la page du haut, c'est la couleur de la salopette.
      return page === 'top' ? look.top === 'dungarees' : !ONE_PIECE.has(look.top);
    case 'shoesColor':
      return look.shoes !== 'bare';
    case 'socks':
      return showsSocks(look);
    default:
      return true;
  }
}

/** Les rangées d'une page, sans celles qui ne changeraient rien. */
export const rowsOf = (look: AvatarLook, page: AvatarPage): AvatarRow[] => AVATAR_PAGES[page].filter(({ part }) => hasEffect(look, page, part));

/** Ce choix est-il celui qu'on porte ? Sous une robe, aucun pantalon ne l'est. */
export const isWorn = (look: AvatarLook, part: AvatarPart, choice: string): boolean => look[part] === choice && !(part === 'bottom' && (ONE_PIECE.has(look.top) || look.top === 'dungarees'));

/** L'avatar avec un choix de plus. Prendre un pantalon remplace la robe : un choix se voit toujours. */
export function wear(look: AvatarLook, part: AvatarPart, choice: string): AvatarLook {
  if (!choicesOf(part).includes(choice)) return look;
  const next = { ...look, [part]: choice } as AvatarLook;
  if (part === 'bottom' && (ONE_PIECE.has(look.top) || look.top === 'dungarees')) next.top = 'tee';
  return next;
}

/** Ce qu'on met ou qu'on enlève sans rien changer d'autre. */
const EXTRAS = ['hat', 'glasses', 'neck', 'bag', 'item', 'jacket', 'earrings', 'piercing'] as const satisfies readonly AvatarPart[];
/** Ce que l'avatar porte en plus, à enlever d'un toucher. */
export const wornExtras = (look: AvatarLook): (typeof EXTRAS)[number][] => EXTRAS.filter((part) => look[part] !== 'none');

/** Un chapeau posé sur la tête (casquette, paille…). Une fleur ou un casque audio ne gêne pas ; un foulard ne s'enlève pas pour rien. */
const wearsHat = (look: AvatarLook) => HAT_FIT[look.hat] === 'press';
const DARK_GLASSES: ReadonlySet<AvatarLook['glasses']> = new Set(['sunRound', 'sunSquare', 'sunAviator', 'heart']);
const FACE_PAGES: ReadonlySet<AvatarPage> = new Set(['skin', 'shape', 'eyes', 'lashes', 'brows', 'nose', 'mouth']);

/**
 * Ce qu'on enlève le temps d'une page, pour voir ce qu'on règle : le chapeau et les lunettes de soleil devant le
 * visage, le chapeau devant les cheveux, la veste devant le haut.
 * Rien n'est changé dans l'avatar : tout revient à la page suivante.
 */
export function uncovered(look: AvatarLook, page: AvatarPage): AvatarLook {
  if (page === 'hair') return HAT_FIT[look.hat] === 'over' ? look : { ...look, hat: 'none' };
  if (page === 'top') return look.jacket === 'none' ? look : { ...look, jacket: 'none' };
  if (!FACE_PAGES.has(page) || !(wearsHat(look) || DARK_GLASSES.has(look.glasses))) return look;
  return { ...look, hat: wearsHat(look) ? 'none' : look.hat, glasses: DARK_GLASSES.has(look.glasses) ? 'none' : look.glasses };
}

export type AvatarView = readonly [x: number, y: number, width: number, height: number];

/** Cadre de la scène, en grand, pour chaque page. `null` : l'avatar en pied. */
export function pageView(look: AvatarLook, page: AvatarPage): AvatarView | null {
  const { ankle, floor } = frameOf(look);
  switch (page) {
    case 'skin':
    case 'shape':
    case 'eyes':
    case 'lashes':
    case 'brows':
    case 'nose':
    case 'mouth':
      return frameOnHead(-68, -74, 136);
    case 'beard':
    case 'glasses':
    case 'jewels':
      return wearsHat(look) ? frameOnHead(-84, -96, 168) : frameOnHead(-68, -74, 136);
    case 'hair':
    case 'hat':
      return frameOnHead(-90, -96, 180);
    case 'top':
    case 'jacket':
    case 'neck':
    case 'bag':
      // Du haut de la tête aux hanches : couper le visage en deux serait laid.
      return [28, 40, 184, 232];
    case 'bottom':
      return [30, 212, 180, floor - 204];
    case 'shoes':
      return [50, ankle - 66, 140, 96];
    case 'build':
    case 'pose':
    case 'item':
    case 'backdrop':
      return null;
  }
}

/** Hauteur d'une vignette pour une largeur de 1 : carrée, plus haute quand on y voit tout le corps. */
export const tileShape = (part: AvatarPart): number => (['build', 'height', 'stance', 'pose', 'item', 'backdrop'].includes(part) ? 1.5 : 1);

/** Ce que montre la vignette d'un réglage : un cadre serré sur ce qui change. `null` : en pied, sur une vignette plus haute. */
export function tileView(look: AvatarLook, part: AvatarPart): AvatarView | 'portrait' | null {
  const { ankle, floor } = frameOf(look);
  switch (part) {
    case 'eyes':
    case 'lashes':
      return frameOnHead(-34, -33, 68);
    case 'brows':
      return frameOnHead(-36, -44, 72);
    case 'nose':
      return frameOnHead(-27, -16, 54);
    case 'mouth':
      return frameOnHead(-28, 3, 56);
    case 'piercing':
      return frameOnHead(-36, -38, 72);
    case 'freckles':
    case 'spot':
    case 'blush':
      return frameOnHead(-40, -22, 80);
    case 'ears':
    case 'earrings':
    case 'face':
    case 'age':
    case 'glasses':
    case 'beard':
      return frameOnHead(-55, -54, 110);
    case 'hair':
      return frameOnHead(-84, -92, 168);
    case 'hat':
      return 'portrait';
    case 'top':
      // Une robe se reconnaît à sa longueur : on recule un peu. Toujours sous le menton.
      return ONE_PIECE.has(look.top) || look.top === 'dungarees' ? [22, 149, 196, 196] : [52, 149, 136, 136];
    case 'pattern':
    case 'jacket':
    case 'neck':
      return [52, 149, 136, 136];
    case 'bag':
      return [34, 149, 172, 172];
    case 'bottom':
      return [120 - (floor - 214) / 2, 216, floor - 214, floor - 214];
    case 'shoes':
      return [72, ankle - 60, 96, 96];
    case 'build':
      // Des épaules aux genoux : c'est là que les silhouettes diffèrent.
      return [56, 149, 128, 192];
    case 'item':
      // Ce qui tient dans la main se regarde de près ; une planche ou des skis, en entier.
      return look.item === 'icecream' || look.item === 'cup' || look.item === 'map' ? [40, 42, 160, 240] : null;
    default:
      return null;
  }
}

/** Coiffures qui cachent le contour du visage. */
const COVERING: ReadonlySet<AvatarLook['hair']> = new Set(['bob', 'bobFringe', 'wavyMid', 'curlyMid', 'long', 'longFringe', 'longWavy', 'longCurly', 'locs', 'boxBraids']);

/** L'avatar dessiné sur la vignette d'un choix : ce qui cacherait le choix est écarté. */
export function tileLook(look: AvatarLook, part: AvatarPart, choice: string): AvatarLook {
  const next = wear(look, part, choice);
  switch (part) {
    case 'face':
      return { ...next, glasses: 'none', beard: 'none', hat: wearsHat(next) ? 'none' : next.hat, ...(COVERING.has(next.hair) ? { hair: 'lowBun' } : {}) };
    case 'hair':
      return { ...next, hat: HAT_FIT[next.hat] === 'over' ? next.hat : 'none', pose: 'relaxed', item: 'none', neck: 'none' };
    case 'ears':
    case 'earrings':
      // Aucune mèche devant l'oreille.
      return { ...next, hair: 'crop', hat: 'none', glasses: 'none', ...(part === 'ears' ? { earrings: 'none', aid: 'none' } : {}) };
    case 'freckles':
    case 'spot':
    case 'blush':
    case 'age':
    case 'eyes':
    case 'lashes':
    case 'brows':
    case 'nose':
    case 'mouth':
    case 'beard':
    case 'piercing':
      return { ...next, glasses: 'none', hat: wearsHat(next) ? 'none' : next.hat };
    case 'top':
    case 'pattern':
      return { ...next, jacket: 'none', neck: 'none', bag: 'none', pose: 'relaxed', item: 'none' };
    case 'jacket':
      return { ...next, neck: 'none', bag: 'none', pose: 'relaxed', item: 'none' };
    case 'neck':
    case 'bag':
      return { ...next, pose: 'relaxed', item: 'none' };
    case 'build':
      return { ...next, jacket: 'none', neck: 'none', bag: 'none', pose: 'relaxed', item: 'none' };
    case 'bottom':
    case 'shoes':
      return { ...next, item: 'none', bag: 'none', pose: 'relaxed' };
    case 'pose':
      return { ...next, item: 'none' };
    default:
      return next;
  }
}
