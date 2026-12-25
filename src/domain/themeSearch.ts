/**
 * La loupe des thèmes : « chien », « bière » ou « concert » retrouvent le thème qui en parle. Logique pure : les mots
 * viennent du dictionnaire (`discover.themeSearch.words`), rien n'est envoyé nulle part.
 */
import { foldText } from './airportAccess';

export interface SearchableTheme {
  key: string;
  label: string;
  /** Autres mots qui y mènent, séparés par des virgules. */
  words: string;
}

const LITTLE_WORDS = new Set(['a', 'au', 'aux', 'd', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les', 'ou', 'un', 'une']);

const wordsOf = (text: string) => foldText(text.replace(/œ/gi, 'oe')).split(' ').filter(Boolean);
/** « chiens » cherche aussi « chien ». */
const singular = (word: string) => (word.length > 3 ? word.replace(/[sx]$/, '') : word);

/** Thèmes trouvés, ceux dont le NOM répond d'abord ; chaque mot tapé doit être le début d'un mot connu. Rien de tapé : vide. */
export function searchThemes<T extends SearchableTheme>(themes: readonly T[], query: string): T[] {
  const typed = wordsOf(query);
  const useful = typed.filter((word) => !LITTLE_WORDS.has(word));
  const wanted = (useful.length > 0 ? useful : typed).map(singular);
  if (wanted.length === 0 || wanted.join('').length < 2) return [];
  const answers = (text: string) => {
    const known = wordsOf(text);
    return wanted.every((word) => known.some((one) => one.startsWith(word)));
  };
  const named = themes.filter((theme) => answers(theme.label));
  return [...named, ...themes.filter((theme) => !named.includes(theme) && answers(`${theme.label} ${theme.words}`))];
}
