/**
 * Centres d'intérêt et envies du groupe : logique PURE (aucun import React ni Expo), testée dans
 * interests.test.ts.
 *
 * Chaque participant a, pour un voyage, une ligne `TripInterests` : ses thèmes préférés et ses
 * « envies » (lieux incontournables). Elle est PRIVÉE par défaut.
 *
 * Deux usages, deux règles :
 * - les SUGGESTIONS faites à une personne tiennent compte de ses propres goûts (même privés : ils ne
 *   sortent pas de son écran) et des goûts que les autres ont partagés avec elle (`profilesForViewer`) ;
 * - l'ACCORD DU GROUPE (« Nos envies communes ») ne compte QUE ce qui est partagé (`groupAgreement`) :
 *   ce qu'une personne garde pour elle n'y laisse aucune trace, pas même un compteur.
 */
import { canView } from './permissions';
import type { ID, InterestTheme, Trip, TripInterests, WishIdea, WishPlace } from './types';

/** Tous les thèmes, dans l'ordre d'affichage (du plus courant au plus particulier). */
export const INTEREST_THEMES: readonly InterestTheme[] = [
  'monuments',
  'museums',
  'history',
  'art',
  'localFood',
  'streetFood',
  'cafes',
  'markets',
  'viewpoints',
  'nature',
  'photo',
  'localCulture',
  'shopping',
  'nightlife',
  'beaches',
  'water',
  'sport',
  'family',
  'funParks',
  'games',
  'thrills',
  'wellness',
  'fitness',
  'snow',
];

/** Thèmes « manger » : servent à choisir les restaurants proposés après une activité. */
export const FOOD_THEMES: readonly InterestTheme[] = ['localFood', 'streetFood', 'cafes', 'markets'];

export function isInterestTheme(value: unknown): value is InterestTheme {
  return typeof value === 'string' && (INTEREST_THEMES as readonly string[]).includes(value);
}

/** Thèmes nettoyés : connus, sans doublon, dans l'ordre d'affichage. */
export function normalizeThemes(themes: readonly unknown[]): InterestTheme[] {
  const wanted = new Set(themes.filter(isInterestTheme));
  return INTEREST_THEMES.filter((theme) => wanted.has(theme));
}

/** Goûts d'une personne, tels que la personne affichée a le droit de les connaître. */
export interface InterestProfile {
  userId: ID;
  themes: InterestTheme[];
  wishes: WishPlace[];
  /** Envies écrites en vrac. */
  ideas?: WishIdea[];
  /** « Pourquoi pas » : pas des envies, mais la personne suivrait le groupe. */
  maybes?: WishPlace[];
  /** `true` si la ligne est partagée (au groupe ou à certains), `false` si privée. */
  shared: boolean;
  /** Lieux que la personne affichée a refusés : ses thèmes ne les lui proposent plus. Vient de SON téléphone, jamais de la ligne partagée. */
  passed?: readonly string[];
}

function toProfile(row: TripInterests): InterestProfile {
  return {
    userId: row.ownerId,
    themes: normalizeThemes(row.themes),
    wishes: row.wishes,
    ideas: row.ideas ?? [],
    maybes: row.maybes ?? [],
    shared: row.visibility !== 'private',
  };
}

/** Lignes du voyage dont le propriétaire participe encore (dans l'ordre des participants). */
function rowsOfTrip(rows: readonly TripInterests[], trip: Pick<Trip, 'id' | 'memberIds'>): TripInterests[] {
  const order = new Map(trip.memberIds.map((id, index) => [id, index]));
  return rows
    .filter((row) => row.tripId === trip.id && order.has(row.ownerId))
    .sort((a, b) => (order.get(a.ownerId) ?? 0) - (order.get(b.ownerId) ?? 0));
}

/** Ligne de la personne pour ce voyage (ou `undefined`). */
export function interestsOf(
  rows: readonly TripInterests[],
  tripId: ID,
  userId: ID,
): TripInterests | undefined {
  return rows.find((row) => row.tripId === tripId && row.ownerId === userId);
}

/** Combien d'envies une personne a : lieux, idées écrites et « pourquoi pas ». Le même nombre sur le cœur et dans la liste. */
export function wishCountOf(row: Pick<TripInterests, 'wishes' | 'ideas' | 'maybes'> | undefined): number {
  return (row?.wishes.length ?? 0) + (row?.ideas?.length ?? 0) + (row?.maybes?.length ?? 0);
}

/**
 * Profils servant aux suggestions de `viewerId` : sa propre ligne (même privée) et celles que les
 * autres ont partagées avec lui. Une ligne privée d'un autre n'est jamais lue. `passed` : ce que LUI a refusé.
 */
export function profilesForViewer(
  rows: readonly TripInterests[],
  trip: Pick<Trip, 'id' | 'memberIds'>,
  viewerId: ID,
  passed: readonly string[] = [],
): InterestProfile[] {
  return rowsOfTrip(rows, trip)
    .filter((row) => row.ownerId === viewerId || (row.visibility !== 'private' && canView(row, viewerId, trip)))
    .map((row) => (row.ownerId === viewerId && passed.length > 0 ? { ...toProfile(row), passed } : toProfile(row)));
}

export interface ThemeVote {
  theme: InterestTheme;
  /** Personnes qui ont partagé ce thème (dans l'ordre des participants). */
  userIds: ID[];
}

export interface WishVote {
  wish: WishPlace;
  userIds: ID[];
  /** Parmi `userIds`, ceux pour qui c'est un incontournable. */
  mustIds: ID[];
  /** Personnes qui ont répondu « Pourquoi pas » (elles ne comptent pas dans `userIds`). */
  maybeIds: ID[];
}

export interface IdeaVote {
  idea: WishIdea;
  userIds: ID[];
}

export interface GroupAgreement {
  /** Personnes dont les goûts sont partagés et visibles (elles seules comptent). */
  contributors: ID[];
  /** Thèmes partagés, du plus populaire au moins populaire. */
  themes: ThemeVote[];
  /** Combien de personnes ont partagé des thèmes : « tout le monde » ne se dit que si c'est tout le gang. */
  tasters: number;
  /** Thèmes aimés par TOUTES ces personnes (si elles sont au moins deux). */
  commonThemes: InterestTheme[];
  /** Envies partagées, les plus demandées d'abord. */
  wishes: WishVote[];
  /** Envies écrites en vrac et partagées, les plus demandées d'abord. */
  ideas: IdeaVote[];
}

/**
 * Accord du groupe vu par `viewerId` : seules les lignes PARTAGÉES et visibles par lui comptent,
 * y compris la sienne (s'il garde ses goûts privés, ils ne sont pas dans l'accord : l'écran l'invite
 * à les partager).
 */
export function groupAgreement(
  rows: readonly TripInterests[],
  trip: Pick<Trip, 'id' | 'memberIds'>,
  viewerId: ID,
): GroupAgreement {
  const shared = rowsOfTrip(rows, trip).filter(
    (row) => row.visibility !== 'private' && canView(row, viewerId, trip),
  );
  const contributors = shared
    .filter((row) => row.themes.length > 0 || row.wishes.length > 0 || (row.ideas ?? []).length > 0)
    .map((row) => row.ownerId);

  const themeVotes = new Map<InterestTheme, ID[]>();
  const wishVotes = new Map<string, WishVote>();
  const ideaVotes = new Map<string, IdeaVote>();
  for (const row of shared) {
    for (const theme of normalizeThemes(row.themes)) {
      themeVotes.set(theme, [...(themeVotes.get(theme) ?? []), row.ownerId]);
    }
    for (const wish of row.wishes) {
      let vote = wishVotes.get(wish.placeId);
      if (!vote) {
        vote = { wish, userIds: [], mustIds: [], maybeIds: [] };
        wishVotes.set(wish.placeId, vote);
      }
      if (!vote.userIds.includes(row.ownerId)) vote.userIds.push(row.ownerId);
      if (wish.must && !vote.mustIds.includes(row.ownerId)) vote.mustIds.push(row.ownerId);
    }
    for (const idea of row.ideas ?? []) {
      const vote = ideaVotes.get(idea.key);
      if (vote) {
        if (!vote.userIds.includes(row.ownerId)) vote.userIds.push(row.ownerId);
      } else {
        ideaVotes.set(idea.key, { idea, userIds: [row.ownerId] });
      }
    }
  }

  const order = (theme: InterestTheme) => INTEREST_THEMES.indexOf(theme);
  const themes = Array.from(themeVotes, ([theme, userIds]) => ({ theme, userIds })).sort(
    (a, b) => b.userIds.length - a.userIds.length || order(a.theme) - order(b.theme),
  );
  const tasters = shared.filter((row) => normalizeThemes(row.themes).length > 0).length;
  const commonThemes = tasters >= 2 ? themes.filter((vote) => vote.userIds.length === tasters).map((vote) => vote.theme) : [];
  // « Pourquoi pas » : compté seulement pour un lieu que quelqu'un veut vraiment.
  for (const row of shared) {
    for (const maybe of row.maybes ?? []) {
      const vote = wishVotes.get(maybe.placeId);
      if (vote && !vote.userIds.includes(row.ownerId) && !vote.maybeIds.includes(row.ownerId)) vote.maybeIds.push(row.ownerId);
    }
  }
  // Les incontournables d'abord, puis les plus demandées ; à égalité, celles qui ont le plus de « pourquoi pas ».
  const wishes = Array.from(wishVotes.values()).sort(
    (a, b) =>
      b.mustIds.length - a.mustIds.length ||
      b.userIds.length - a.userIds.length ||
      b.maybeIds.length - a.maybeIds.length ||
      a.wish.name.localeCompare(b.wish.name, 'fr'),
  );
  const ideas = Array.from(ideaVotes.values()).sort(
    (a, b) => b.userIds.length - a.userIds.length || a.idea.title.localeCompare(b.idea.title, 'fr'),
  );
  return { contributors, themes, tasters, commonThemes, wishes, ideas };
}
