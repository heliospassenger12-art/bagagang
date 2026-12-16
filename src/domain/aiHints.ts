/**
 * Coup de main de l'IA pour « Organiser le séjour » : la partie PURE, testée dans aiHints.test.ts.
 *
 * L'IA ne place rien et n'invente rien : pour chaque envie DÉJÀ écrite par le groupe, elle donne une
 * durée, le meilleur moment de la journée et si cela se fait dehors. Le placement reste fait par
 * `draftProgram` (mêmes règles : météo, repas, planning existant). Tout ce qui revient est revérifié
 * ici : une envie inconnue est ignorée, les durées sont bornées, un champ bizarre est jeté.
 *
 * Ce qui part au serveur : le nom de la destination, le mois du voyage et le TITRE des envies.
 * Jamais un prénom, un numéro ni une position.
 */
import type { DraftWish, WishMoment } from './programDraft';
import type { ISODate } from './types';

export const AI_MAX_WISHES = 40;
export const AI_MIN_MINUTES = 30;
export const AI_MAX_MINUTES = 300;

export type HintMoment = WishMoment | 'meal' | 'any';
export const HINT_MOMENTS: readonly HintMoment[] = ['morning', 'afternoon', 'evening', 'meal', 'any'];

export interface WishHint {
  key: string;
  durationMin: number;
  moment: HintMoment;
  outdoor: boolean | null;
}

export interface AiHintsRequest {
  tripId: string;
  destination: string;
  /** Mois du voyage (1 à 12) : une plage en janvier n'est pas une plage en août. */
  month: number;
  wishes: { key: string; title: string }[];
}

/** Ce qui part au serveur (rien d'autre). `null` s'il n'y a rien à demander. */
export function hintsRequest(
  tripId: string,
  destination: string,
  startDate: ISODate,
  wishes: readonly DraftWish[],
): AiHintsRequest | null {
  const list = wishes.slice(0, AI_MAX_WISHES).map((wish) => ({ key: wish.key.slice(0, 120), title: wish.title.slice(0, 80) }));
  if (list.length === 0) return null;
  const month = Number(startDate.slice(5, 7));
  return {
    tripId,
    destination: destination.trim().slice(0, 80),
    month: month >= 1 && month <= 12 ? month : 1,
    wishes: list,
  };
}

/** Réponse du serveur → indications sûres, seulement pour les envies demandées. */
export function sanitizeHints(raw: unknown, knownKeys: readonly string[]): WishHint[] {
  const list = raw && typeof raw === 'object' ? (raw as { wishes?: unknown }).wishes : null;
  if (!Array.isArray(list)) return [];
  const known = new Set(knownKeys);
  const seen = new Set<string>();
  const hints: WishHint[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const { key, durationMin, moment, outdoor } = item as Record<string, unknown>;
    if (typeof key !== 'string' || !known.has(key) || seen.has(key)) continue;
    if (typeof durationMin !== 'number' || !Number.isFinite(durationMin)) continue;
    if (typeof moment !== 'string' || !(HINT_MOMENTS as readonly string[]).includes(moment)) continue;
    seen.add(key);
    hints.push({
      key,
      // Par tranches de 30 min, entre 30 min et 5 h.
      durationMin: Math.min(AI_MAX_MINUTES, Math.max(AI_MIN_MINUTES, Math.round(durationMin / 30) * 30)),
      moment: moment as HintMoment,
      outdoor: typeof outdoor === 'boolean' ? outdoor : null,
    });
  }
  return hints;
}

/**
 * Envies complétées par l'IA. Ce que le groupe ou le catalogue a déjà dit reste prioritaire :
 * une durée connue n'est pas remplacée, un « dehors / à l'abri » choisi non plus.
 */
export function applyHints(wishes: readonly DraftWish[], hints: readonly WishHint[]): DraftWish[] {
  const byKey = new Map(hints.map((hint) => [hint.key, hint]));
  return wishes.map((wish) => {
    const hint = byKey.get(wish.key);
    if (!hint) return wish;
    return {
      ...wish,
      durationMin: wish.durationMin ?? hint.durationMin,
      outdoor: wish.outdoor ?? hint.outdoor,
      meal: wish.meal || hint.moment === 'meal',
      ...(hint.moment === 'morning' || hint.moment === 'afternoon' || hint.moment === 'evening' ? { moment: hint.moment } : {}),
    };
  });
}

/** Même voyage, mêmes envies (dans n'importe quel ordre) → même réponse, pas de nouvel appel. */
export function hintsCacheKey(request: AiHintsRequest): string {
  const titles = request.wishes.map((wish) => `${wish.key}=${wish.title}`).sort();
  return `${request.tripId}|${request.destination}|${request.month}|${titles.join('|')}`;
}
