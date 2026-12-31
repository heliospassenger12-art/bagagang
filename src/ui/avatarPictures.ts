/**
 * Les portraits déjà dessinés, gardés en mémoire : la même personne apparaît souvent dix fois sur un écran.
 * Rien n'est enregistré : c'est la recette (un court texte) qui voyage, le dessin se refait partout.
 */
import { backdropShapes, cropTo, drawAvatar, drawFlight, drawPortrait, forSize, placeBackdrop, readAvatar, tileShape, tileView, type AvatarAct, type AvatarDrawing, type AvatarPart } from '@/domain/avatar';

interface Drawn {
  most: number;
  kept: Map<string, AvatarDrawing | null>;
}
const portraits: Drawn = { most: 80, kept: new Map() };
/** Les vignettes de l'écran de création, à part : elles sont nombreuses et ne doivent pas chasser les portraits. */
const tiles: Drawn = { most: 240, kept: new Map() };

function remember({ most, kept }: Drawn, key: string, make: () => AvatarDrawing | null): AvatarDrawing | null {
  const known = kept.get(key);
  if (known !== undefined) {
    // Remis en fin de file : les plus anciens sortent d'abord.
    kept.delete(key);
    kept.set(key, known);
    return known;
  }
  const made = make();
  kept.set(key, made);
  if (kept.size > most) kept.delete(kept.keys().next().value as string);
  return made;
}

/** Le portrait rond d'une recette, décor compris. `null` : pas d'avatar, ou recette illisible (on montre les initiales). */
export function portraitOf(recipe: string | null | undefined, color: string, size: number): AvatarDrawing | null {
  if (!recipe) return null;
  // Trois finesses suffisent : liste, carte, grand.
  const detail = size <= 32 ? 32 : size <= 64 ? 64 : 160;
  return remember(portraits, `${recipe}|${color}|${detail}`, () => {
    const look = readAvatar(recipe);
    if (!look) return null;
    const { shapes, view } = drawPortrait(look);
    return { shapes: forSize([...placeBackdrop(backdropShapes(look, color), view), ...shapes], detail / view[2]), view };
  });
}

/** L'avatar en pied, sans décor. */
export function figureOf(recipe: string | null | undefined): AvatarDrawing | null {
  if (!recipe) return null;
  return remember(portraits, `${recipe}|pied`, () => {
    const look = readAvatar(recipe);
    return look ? drawAvatar(look) : null;
  });
}

/** Ses gestes quand il arrive (« Qui vient ? »), à part : ils ne servent que le temps d'une entrée. */
const moves: Drawn = { most: 60, kept: new Map() };
/** Taille, en points par unité du dessin, où ces gestes se voient : un adulte fait 150 points de haut au plus. */
const MOVE_SCALE = 0.4;

export function moveOf(recipe: string, act: AvatarAct): AvatarDrawing | null {
  return remember(moves, `${recipe}|${act}`, () => {
    const look = readAvatar(recipe);
    if (!look) return null;
    const { shapes, view } = drawAvatar(look, false, act);
    return { shapes: forSize(shapes, MOVE_SCALE), view };
  });
}

/** Le gang dans l'avion en papier, du plus près du nez au plus loin (haut de l'accueil). `null` : aucun avatar lisible. */
export function flightOf(recipes: readonly (string | null | undefined)[]): AvatarDrawing | null {
  return remember(portraits, `vol|${recipes.join('|')}`, () => {
    const looks = recipes.flatMap((recipe) => readAvatar(recipe) ?? []);
    return looks.length > 0 ? drawFlight(looks) : null;
  });
}

/** La vignette d'un choix : l'avatar (déjà habillé de ce choix), cadré sur ce qui change. `width` : largeur en points. */
export function tileOf(recipe: string, part: AvatarPart, color: string, width: number): AvatarDrawing | null {
  return remember(tiles, `${recipe}|${part}|${color}|${Math.round(width)}`, () => {
    const look = readAvatar(recipe);
    if (!look) return null;
    const close = tileView(look, part);
    if (close === 'portrait') {
      const { shapes, view } = drawPortrait(look);
      return { shapes: forSize(shapes, width / view[2]), view };
    }
    const full = drawAvatar(look);
    if (close) return { shapes: forSize(cropTo(full.shapes, close), width / close[2]), view: close };
    const [, top, , tall] = full.view;
    const wide = tall / tileShape(part);
    const view = [120 - wide / 2, top, wide, tall] as const;
    const scene = part === 'backdrop' ? placeBackdrop(backdropShapes(look, color), view) : [];
    return { shapes: forSize([...scene, ...full.shapes], width / wide), view };
  });
}
