/** Avatars et voyageurs de démonstration. */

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
