/**
 * Petites fonctions PURES pour la légende : savoir si un hashtag y figure déjà,
 * l'ajouter ou le retirer d'un toucher (pastilles sous le champ de texte).
 */

/** Limite d'Instagram pour une légende (la plus courante des grands réseaux). */
export const CAPTION_MAX_LENGTH = 2200;

/** Caractères qui prolongent un hashtag (lettres, accents, chiffres, tiret bas). */
const WORD = 'A-Za-z0-9_\\u00C0-\\u024F';

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Le hashtag entier, sans confondre `#Rome` avec `#RomeAntique`. */
function tagPattern(tag: string, flags: string): RegExp {
  return new RegExp(`(^|[^${WORD}#])${escapeRegExp(tag)}(?![${WORD}])`, flags);
}

/** `true` si la légende contient déjà ce hashtag (sans tenir compte des majuscules). */
export function captionHasTag(caption: string, tag: string): boolean {
  if (!tag) return false;
  return tagPattern(tag, 'i').test(caption);
}

/** Ajoute le hashtag à la fin de la légende, sur la ligne des hashtags s'il y en a une. */
export function addCaptionTag(caption: string, tag: string): string {
  if (!tag || captionHasTag(caption, tag)) return caption;
  const base = caption.replace(/\s+$/, '');
  if (!base) return tag;
  const lastLine = base.slice(base.lastIndexOf('\n') + 1);
  return lastLine.includes('#') ? `${base} ${tag}` : `${base}\n\n${tag}`;
}

/** Retire toutes les occurrences du hashtag, sans laisser d'espaces en double. */
export function removeCaptionTag(caption: string, tag: string): string {
  if (!tag) return caption;
  return caption
    .replace(tagPattern(tag, 'gi'), '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]+(?=#)/gm, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\s+$/, '');
}

/** Bascule : retire le hashtag s'il est présent, l'ajoute sinon. */
export function toggleCaptionTag(caption: string, tag: string): string {
  return captionHasTag(caption, tag) ? removeCaptionTag(caption, tag) : addCaptionTag(caption, tag);
}
