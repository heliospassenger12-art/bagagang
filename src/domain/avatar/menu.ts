/**
 * L'écran de création de l'avatar, sans rien d'affiché : ce qui se règle ensemble, ce qui a un effet en ce moment, ce que
 * change un choix, et le cadre à montrer pour bien le voir.
 */
import { frameOf } from './body';
import { HAT_FIT } from './extras';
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
  mouth: [...colors('lipColor'), ...tiles('mouth'), ...levels('lips')],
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
      return look.eyes !== 'smiling';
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

/**
 * Ce qu'on enlève le temps d'une page, pour voir ce qu'on règle : le chapeau devant les cheveux ou les sourcils, la veste
 * devant le haut.
 * Rien n'est changé dans l'avatar : tout revient à la page suivante.
 */
export function uncovered(look: AvatarLook, page: AvatarPage): AvatarLook {
  if ((page === 'hair' && HAT_FIT[look.hat] !== 'over') || (page === 'brows' && HAT_FIT[look.hat] === 'press')) return { ...look, hat: 'none' };
  if (page === 'top' && look.jacket !== 'none') return { ...look, jacket: 'none' };
  return look;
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
    case 'beard':
    case 'glasses':
    case 'jewels':
      return [58, 38, 124, 124];
    case 'hair':
    case 'hat':
      return [30, 4, 180, 196];
    case 'top':
    case 'jacket':
    case 'neck':
    case 'bag':
      return [30, 118, 180, 172];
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

/** Ce que montre la vignette d'un réglage : un carré serré sur ce qui change. `null` : en pied, sur une vignette plus haute. */
export function tileView(look: AvatarLook, part: AvatarPart): AvatarView | 'portrait' | null {
  const { ankle, floor } = frameOf(look);
  switch (part) {
    case 'eyes':
    case 'lashes':
      return [86, 72, 68, 68];
    case 'brows':
      return [84, 58, 72, 72];
    case 'nose':
      return [93, 84, 54, 54];
    case 'mouth':
      return [92, 104, 56, 56];
    case 'piercing':
      return [86, 62, 72, 72];
    case 'ears':
    case 'earrings':
      return [136, 82, 62, 62];
    case 'freckles':
    case 'spot':
    case 'blush':
      return [80, 82, 80, 80];
    case 'face':
    case 'age':
    case 'glasses':
    case 'beard':
      return [66, 48, 108, 108];
    case 'hair':
      return [36, 10, 168, 168];
    case 'hat':
      return 'portrait';
    case 'top':
      // Une robe se reconnaît à sa longueur : on recule un peu.
      return ONE_PIECE.has(look.top) || look.top === 'dungarees' ? [20, 132, 200, 200] : [50, 134, 140, 140];
    case 'pattern':
    case 'jacket':
    case 'neck':
      return [50, 134, 140, 140];
    case 'bag':
      return [34, 124, 172, 172];
    case 'bottom':
      return [120 - (floor - 214) / 2, 216, floor - 214, floor - 214];
    case 'shoes':
      return [72, ankle - 60, 96, 96];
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
      return { ...next, glasses: 'none', beard: 'none', ...(COVERING.has(next.hair) ? { hair: 'lowBun' } : {}) };
    case 'hair':
      return { ...next, hat: HAT_FIT[next.hat] === 'over' ? next.hat : 'none', pose: 'relaxed', item: 'none', neck: 'none' };
    case 'ears':
    case 'earrings':
      // De près, l'oreille seule : aucune mèche ne la cache.
      return { ...next, hair: 'crop', hat: 'none', glasses: 'none', ...(part === 'ears' ? { earrings: 'none', aid: 'none' } : {}) };
    case 'freckles':
    case 'spot':
    case 'blush':
    case 'age':
    case 'eyes':
    case 'lashes':
    case 'nose':
    case 'mouth':
    case 'beard':
      return { ...next, glasses: 'none' };
    case 'brows':
    case 'piercing':
      return { ...next, glasses: 'none', hat: HAT_FIT[next.hat] === 'press' ? 'none' : next.hat };
    case 'top':
    case 'pattern':
      return { ...next, jacket: 'none', neck: 'none', bag: 'none', pose: 'relaxed', item: 'none' };
    case 'jacket':
      return { ...next, neck: 'none', bag: 'none', pose: 'relaxed', item: 'none' };
    case 'neck':
    case 'bag':
      return { ...next, pose: 'relaxed', item: 'none' };
    case 'bottom':
    case 'shoes':
      return { ...next, item: 'none', bag: 'none', pose: 'relaxed' };
    case 'pose':
      return { ...next, item: 'none' };
    default:
      return next;
  }
}
