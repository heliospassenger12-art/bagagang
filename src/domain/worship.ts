/** Lieux de culte : le catalogue les range tous sous « church », leur nom dit souvent autre chose. */
export type WorshipKind = 'synagogue' | 'mosque' | 'temple';

const WORDS: Record<WorshipKind, RegExp> = {
  synagogue: /\b(synagogue|sinagoga|synagoge|stadttempel)\b/,
  mosque: /\b(mosquee|mosque|mezquita|moschea|moschee|camii|masjid)\b/,
  temple: /\b(temple|pagode|pagoda|wat)\b/,
};
/** « Cathédrale-mosquée de Cordoue » ou « Église du Temple » : le nom dit déjà « église », on n'y touche pas. */
const CHURCH = /\b(eglise|cathedrale|basilique|chapelle|abbaye|church|cathedral|chiesa|iglesia)\b/;
/** D'autres noms d'église, plus faibles : « Temple Saint-Étienne » reste un temple. */
const CHURCH_TOO = /\b(saint|sainte|st|sankt|san|santa|santo|sant|prieure|collegiale|chapel|abbey|basilica|igreja|ermita|\w*kirche|\w*kerk|kirke|kyrka|kosciol)\b/;
/** D'anciennes églises devenues mosquées (Sainte-Sophie d'Istanbul, de Nicosie, Saint-Sauveur-in-Chora) : on ne tranche pas. */
const CHANGED = /\b(sophie|sophia|chora)\b/;

const plainOf = (name: string): string => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Synagogue, mosquée ou temple d'après les mots entiers du nom ; `null` si le nom ne le dit pas. */
export function worshipKindOf(name: string): WorshipKind | null {
  const plain = plainOf(name);
  if (CHURCH.test(plain)) return null;
  return (Object.keys(WORDS) as WorshipKind[]).find((kind) => WORDS[kind].test(plain)) ?? null;
}

/** Pour un relevé qui mélange tous les cultes : le nom dit aussi « église ». `null` s'il ne dit rien, ou deux cultes à la fois. */
export function sacredKindOf(name: string): WorshipKind | 'church' | null {
  const plain = plainOf(name);
  if (CHANGED.test(plain)) return null;
  if (CHURCH.test(plain)) return WORDS.mosque.test(plain) || WORDS.synagogue.test(plain) ? null : 'church';
  return worshipKindOf(name) ?? (CHURCH_TOO.test(plain) ? 'church' : null);
}
