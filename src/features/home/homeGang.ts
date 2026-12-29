import { FLIGHT_SEATS, readAvatar } from '@/domain/avatar';
import type { ID, Trip, User } from '@/domain/types';

/**
 * Qui est dans l'avion en haut de l'accueil : ceux qui ont créé leur avatar, moi d'abord, puis le gang de mes prochains
 * voyages. Personne : les voyageurs des pochettes gardent leur place. Les personnages de l'exemple (inventés) ne montent
 * qu'avec quelqu'un de vrai, derrière lui.
 */
export function homeGang(me: User | null | undefined, trips: readonly Trip[], usersById: Readonly<Record<ID, User | undefined>>): User[] {
  const met = [me, ...trips.flatMap((trip) => trip.memberIds.map((id) => usersById[id]))];
  const drawn = new Map(met.flatMap((user) => (user?.avatar && readAvatar(user.avatar) ? [[user.id, user] as const] : [])));
  const real = [...drawn.values()].filter((user) => !user.isSimulated);
  if (real.length === 0) return [];
  return [...real, ...[...drawn.values()].filter((user) => user.isSimulated)].slice(0, FLIGHT_SEATS);
}
