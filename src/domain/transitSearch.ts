/**
 * Retrouver son moyen de transport dans le plan d'une ville : par numéro (« 27 », « bus 27 », « T3 »), par genre
 * (« tram »), par destination ou par arrêt. Tout se passe sur le téléphone : rien de ce qu'on écrit ne part ailleurs.
 */
import { linesHere, LIVE_KINDS, samePlace, type LiveKind, type LiveLine, type LivePlan, type LiveStop } from './liveTransit';

export interface LineHit {
  line: LiveLine;
  /** La destination qui a répondu, quand ce n'est ni le numéro ni le titre de la ligne. */
  to: string | null;
}
export interface StopHit {
  stop: LiveStop;
  /** Tout ce qui passe à cet endroit. */
  lines: readonly LiveLine[];
}
export interface TransitHits {
  lines: readonly LineHit[];
  stops: readonly StopHit[];
  /** Vrai : la liste est coupée, il y en a d'autres. */
  moreLines: boolean;
  moreStops: boolean;
  /** Ce qu'on a écrit ressemble plus à un arrêt qu'à une ligne. */
  stopsFirst: boolean;
}

/** Les mots de chaque genre, déjà choisis par la langue de l'app : « métro », « tramway », « ferry »… */
export type KindWords = Readonly<Record<LiveKind, string>>;

const MOST_LINES = 30;
const MOST_STOPS = 10;

/** Les lettres barrées ou collées que la décomposition des accents laisse entières. */
const LETTERS: Record<string, string> = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', þ: 'th' };
/** « Łódź–Główna » → « lodz glowna ». Garde les autres alphabets. */
export const foldWords = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[øłđðıßæœþ]/g, (letter) => LETTERS[letter])
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const wordsOf = (text: string) => foldWords(text).split(' ').filter(Boolean);
/** « Ligne 3 », « n° 3 » : ces mots-là ne disent rien de la ligne. */
const EMPTY = new Set(['ligne', 'lignes', 'line', 'n', 'no', 'numero']);

interface Index {
  lines: readonly { line: LiveLine; name: string; words: readonly string[]; ends: readonly { to: string; words: readonly string[] }[] }[];
  stops: readonly { stop: LiveStop; text: string; words: readonly string[]; rail: boolean }[];
}
const indexes = new WeakMap<LivePlan, Index>();

/** Tout ce qui se cherche, mis en forme une seule fois par plan (jusqu'à 5 000 arrêts). */
function indexOf(plan: LivePlan): Index {
  const known = indexes.get(plan);
  if (known) return known;
  const rail = new Set(plan.lines.filter((line) => line.kind !== 'bus').flatMap((line) => line.ways.flatMap((way) => way.stops)));
  const index: Index = {
    lines: plan.lines.map((line) => ({
      line,
      name: wordsOf(line.name).join(''),
      words: wordsOf(line.title),
      // Les deux bouts : la destination affichée, et le nom de l'arrêt où la course commence et finit.
      ends: [...new Set(line.ways.flatMap(({ to, stops }) => [to, ...(stops.length > 1 ? [plan.stops[stops[stops.length - 1]].name, plan.stops[stops[0]].name] : [])]))]
        .filter(Boolean)
        .map((to) => ({ to, words: wordsOf(to) })),
    })),
    stops: plan.stops.map((stop) => {
      const words = wordsOf(stop.name);
      return { stop, text: words.join(' '), words, rail: rail.has(stop.index) };
    }),
  };
  indexes.set(plan, index);
  return index;
}

const starts = (words: readonly string[], token: string) => words.some((word) => word.startsWith(token));

/** Ce qui répond à ces mots, le plus probable d'abord ; à égalité, ce qui roule en ce moment. `null` : rien d'écrit. */
export function searchPlan(plan: LivePlan, text: string, kindWords: KindWords, running?: ReadonlyMap<LiveLine, number> | null): TransitHits | null {
  const typed = wordsOf(text);
  if (typed.length === 0) return null;
  const useful = typed.filter((word) => !EMPTY.has(word));
  const said = useful.length > 0 ? useful : typed;
  const index = indexOf(plan);

  // --- Le genre : « bus 27 » ne cherche que des bus ------------------------------
  const vocabulary = LIVE_KINDS.map((kind) => ({ kind, words: wordsOf(kindWords[kind]) }));
  const kindOf = (word: string) => vocabulary.find(({ words }) => words.includes(word))?.kind;
  const kinds = new Set(said.map(kindOf).filter((kind) => kind !== undefined));
  const rest = said.filter((word) => kindOf(word) === undefined);
  // « tra » : peut-être « tram » ou « train », en dernier.
  const almost = new Set(said.length === 1 && said[0].length > 1 ? vocabulary.filter(({ words }) => starts(words, said[0])).map(({ kind }) => kind) : []);

  // --- Les lignes ----------------------------------------------------------------
  const compact = rest.join('');
  // Une ligne peut s'appeler « Bus C » : le genre fait alors partie de son nom.
  const whole = said.join('');
  const lines: (LineHit & { rank: number })[] = [];
  for (const { line, name, words, ends } of index.lines) {
    if (kinds.size > 0 && name.startsWith(whole)) {
      lines.push({ line, to: null, rank: name === whole ? 0 : 1 });
      continue;
    }
    if (kinds.size > 0 && !kinds.has(line.kind)) continue;
    // Une lettre seule est un nom de ligne : « a » ne ramène pas toutes les destinations en A.
    const fits = (among: readonly string[]) => rest.every((word) => word === name || (word.length > 1 && starts(among, word)));
    if (rest.length === 0 || name === compact) lines.push({ line, to: null, rank: 0 });
    else if (name.startsWith(compact)) lines.push({ line, to: null, rank: 1 });
    else if (fits(words)) lines.push({ line, to: null, rank: 2 });
    else {
      const end = ends.find((one) => fits(one.words));
      if (end) lines.push({ line, to: end.to, rank: 2 });
      else if (compact.length > 1 && /\d/.test(compact) && name.includes(compact)) lines.push({ line, to: null, rank: 3 });
      else if (almost.has(line.kind)) lines.push({ line, to: null, rank: 4 });
    }
  }
  lines.sort((a, b) => a.rank - b.rank || Number(!!running?.has(b.line)) - Number(!!running?.has(a.line)));

  // --- Les arrêts ------------------------------------------------------------------
  const stopsFor = (tokens: readonly string[]) => {
    const whole = tokens.join(' ');
    if (whole.length < 2) return [];
    return index.stops
      .filter(({ words }) => tokens.every((token) => starts(words, token)))
      .map((one) => ({ ...one, rank: one.text === whole ? 0 : one.text.startsWith(whole) ? 1 : 2 }))
      .sort((a, b) => a.rank - b.rank || Number(b.rail) - Number(a.rail) || a.text.length - b.text.length);
  };
  let found = stopsFor(typed);
  // « tram Perrache » : l'arrêt s'appelle « Perrache ».
  if (found.length === 0 && rest.length > 0 && rest.length < typed.length) found = stopsFor(rest);
  const stops: StopHit[] = [];
  const seen = new Set<number>();
  let moreStops = false;
  for (const { stop } of found) {
    if (seen.has(stop.index)) continue;
    if (stops.length === MOST_STOPS) {
      moreStops = true;
      break;
    }
    // Les quais et les stations du même endroit ne font qu'une réponse.
    for (const same of samePlace(plan, stop.index)) seen.add(same);
    stops.push({ stop, lines: linesHere(plan, stop.index) });
  }

  return {
    lines: lines.slice(0, MOST_LINES).map(({ line, to }) => ({ line, to })),
    stops,
    moreLines: lines.length > MOST_LINES,
    moreStops,
    stopsFirst: stops.length > 0 && found[0].rank < 2 && (lines[0]?.rank ?? 9) > 1,
  };
}
