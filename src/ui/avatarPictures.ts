/**
 * Les portraits déjà dessinés, gardés en mémoire : la même personne apparaît souvent dix fois sur un écran.
 * Rien n'est enregistré : c'est la recette (un court texte) qui voyage, le dessin se refait partout.
 */
import { backdropShapes, drawAvatar, drawPortrait, forSize, placeBackdrop, readAvatar, type AvatarDrawing } from '@/domain/avatar';

const MOST = 80;
const drawn = new Map<string, AvatarDrawing | null>();

function remember(key: string, make: () => AvatarDrawing | null): AvatarDrawing | null {
  const known = drawn.get(key);
  if (known !== undefined) {
    // Remis en fin de file : les plus anciens sortent d'abord.
    drawn.delete(key);
    drawn.set(key, known);
    return known;
  }
  const made = make();
  drawn.set(key, made);
  if (drawn.size > MOST) drawn.delete(drawn.keys().next().value as string);
  return made;
}

/** Le portrait rond d'une recette, décor compris. `null` : pas d'avatar, ou recette illisible (on montre les initiales). */
export function portraitOf(recipe: string | null | undefined, color: string, size: number): AvatarDrawing | null {
  if (!recipe) return null;
  // Trois finesses suffisent : liste, carte, grand.
  const detail = size <= 32 ? 32 : size <= 64 ? 64 : 160;
  return remember(`${recipe}|${color}|${detail}`, () => {
    const look = readAvatar(recipe);
    if (!look) return null;
    const { shapes, view } = drawPortrait(look);
    return { shapes: forSize([...placeBackdrop(backdropShapes(look, color), view), ...shapes], detail / view[2]), view };
  });
}

/** L'avatar en pied, sans décor. */
export function figureOf(recipe: string | null | undefined): AvatarDrawing | null {
  if (!recipe) return null;
  return remember(`${recipe}|pied`, () => {
    const look = readAvatar(recipe);
    return look ? drawAvatar(look) : null;
  });
}
