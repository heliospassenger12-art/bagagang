/** Lieux de culte : le catalogue les range tous sous « church », leur nom dit souvent autre chose. */
export type WorshipKind = 'synagogue' | 'mosque' | 'temple';

const WORDS: Record<WorshipKind, RegExp> = {
  synagogue: /\b(synagogue|sinagoga|synagoge|stadttempel)\b/,
  mosque: /\b(mosquee|mosque|mezquita|moschea|moschee|camii|masjid)\b/,
  temple: /\b(temple|pagode|pagoda|wat)\b/,
};
/** « Cathédrale-mosquée de Cordoue » ou « Église du Temple » : le nom dit déjà « église », on n'y touche pas. */
const CHURCH = /\b(eglise|cathedrale|basilique|chapelle|abbaye|church|cathedral|chiesa|iglesia)\b/;

/** Synagogue, mosquée ou temple d'après les mots entiers du nom ; `null` si le nom ne le dit pas. */
export function worshipKindOf(name: string): WorshipKind | null {
  const plain = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (CHURCH.test(plain)) return null;
  return (Object.keys(WORDS) as WorshipKind[]).find((kind) => WORDS[kind].test(plain)) ?? null;
}
