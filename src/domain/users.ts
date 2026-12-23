/** Avatars et voyageurs de démonstration. */

/**
 * Prénom affiché tant que la personne n'a pas donné le sien (« Passer » à la première ouverture). Il est redemandé au
 * moment d'inviter ou de rejoindre, quand d'autres vont le lire.
 */
export const UNNAMED = 'Moi';

export function isUnnamed(user: { name: string } | null | undefined): boolean {
  return !!user && user.name.trim() === UNNAMED;
}

/** Couleurs d'avatar : assez foncées pour que des initiales blanches restent lisibles. */
export const AVATAR_COLORS: string[] = [
  '#0A7E8C',
  '#F2603F',
  '#6B5BD2',
  '#1E9E6A',
  '#C2478E',
  '#B87A00',
  '#2F6FD0',
  '#8A5A44',
  '#D6453D',
  '#4B7F52',
];

export function pickAvatarColor(index: number): string {
  const safe = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return AVATAR_COLORS[safe % AVATAR_COLORS.length];
}

/**
 * Initiales affichées dans l'avatar : « Jean-Marc Dupont » → « JD »,
 * « Léa » → « LÉ ». Compatible avec les émojis (on ne coupe pas un caractère en deux).
 */
export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/[\s\-_.]+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  const first = Array.from(parts[0]);
  if (parts.length === 1) return first.slice(0, 2).join('').toLocaleUpperCase('fr-FR');
  const last = Array.from(parts[parts.length - 1]);
  return `${first[0] ?? ''}${last[0] ?? ''}`.toLocaleUpperCase('fr-FR');
}

/** Faux voyageurs ajoutés aux voyages pour tester les vues privées et partagées. */
export const SIMULATED_TRAVELERS: { name: string; color: string }[] = [
  { name: 'Léa', color: '#F2603F' },
  { name: 'Malik', color: '#6B5BD2' },
  { name: 'Chloé', color: '#1E9E6A' },
];

/** Compare deux prénoms sans tenir compte des majuscules, des accents ni des espaces autour. */
export function sameName(a: string, b: string): boolean {
  const normalize = (value: string) =>
    value
      .trim()
      .toLocaleLowerCase('fr-FR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  return normalize(a) === normalize(b);
}

/** Prénoms de rechange, pris quand un vrai utilisateur porte déjà le prénom d'un voyageur simulé. */
const SPARE_TRAVELER_NAMES = ['Nora', 'Théo', 'Sarah', 'Yanis'];

/**
 * Les trois faux voyageurs à utiliser, sans homonyme : si le propriétaire du téléphone s'appelle déjà
 * « Léa », la voyageuse simulée devient « Nora » (deux « Léa » seraient impossibles à distinguer dans
 * les comptes et le chat). `realNames` = prénoms des vrais utilisateurs du téléphone.
 */
export function simulatedTravelersFor(realNames: readonly string[]): { name: string; color: string }[] {
  const isTaken = (candidate: string) => realNames.some((name) => sameName(name, candidate));
  const spares = SPARE_TRAVELER_NAMES.filter((spare) => !isTaken(spare));
  return SIMULATED_TRAVELERS.map((traveler) => {
    if (!isTaken(traveler.name)) return traveler;
    const name = spares.shift();
    return name ? { name, color: traveler.color } : traveler;
  });
}
