/**
 * Hooks de lecture partagés par tous les écrans : utilisateur courant,
 * voyage affiché, participants.
 */
import { useLocalSearchParams } from 'expo-router';
import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';

import type { ID, Trip, User } from '@/domain/types';

import { useRow, useTable } from './db';
import { useCurrentUserId, useSession } from './session';

export function useUser(id: ID | null | undefined): User | undefined {
  return useRow('users', id);
}

/** Identité affichée (celle choisie dans « Je suis… »). */
export function useCurrentUser(): User | undefined {
  return useUser(useCurrentUserId());
}

/** `true` quand on regarde l'app à la place d'un autre participant (simulation). */
export function useIsImpersonating(): boolean {
  return useSession((state) => !!state.currentUserId && state.currentUserId !== state.deviceUserId);
}

export function useUsersById(): Record<ID, User> {
  return useTable('users');
}

export function useTrip(tripId: ID | null | undefined): Trip | undefined {
  return useRow('trips', tripId);
}

/** Participants du voyage, dans l'ordre de `trip.memberIds`. */
export function useTripMembers(tripId: ID | null | undefined): User[] {
  const trip = useTrip(tripId);
  const users = useUsersById();
  return useMemo(
    () => (trip ? trip.memberIds.map((id) => users[id]).filter((user): user is User => !!user) : []),
    [trip, users],
  );
}

/** Identifiant du voyage, transmis par les mises en page `trip/[tripId]` à tous leurs écrans. */
const TripIdContext = createContext<ID | null>(null);

/**
 * Identifiant du voyage affiché (`/trip/[tripId]/...`).
 *
 * Un écran ne reçoit du routeur que les paramètres de SA route : un onglet ouvert en touchant la barre
 * d'onglets n'a donc pas de `tripId` à lui (seul l'onglet d'arrivée en a un). On complète avec la valeur
 * fournie par la mise en page du voyage (`TripIdProvider`), qui, elle, le connaît toujours.
 */
export function useTripIdParam(): ID {
  const params = useLocalSearchParams<{ tripId?: string | string[] }>();
  const inherited = useContext(TripIdContext);
  const value = Array.isArray(params.tripId) ? params.tripId[0] : params.tripId;
  return value || inherited || '';
}

/** À placer dans les mises en page de `trip/[tripId]` : donne le voyage courant à tous les écrans enfants. */
export function TripIdProvider({ children }: { children: ReactNode }) {
  const tripId = useTripIdParam();
  return createElement(TripIdContext.Provider, { value: tripId || null }, children);
}

export interface TripContext {
  tripId: ID;
  trip: Trip;
  /** Identité affichée. */
  me: User;
  members: User[];
  usersById: Record<ID, User>;
}

/**
 * Tout ce dont un écran de voyage a besoin. Renvoie `null` si le voyage
 * n'existe plus, si aucun utilisateur n'est choisi, ou si l'identité affichée
 * ne participe pas à ce voyage : l'écran doit alors afficher un état vide
 * (ou revenir en arrière). Aucun écran ne montre donc un voyage à un non-participant.
 */
export function useTripContext(): TripContext | null {
  const tripId = useTripIdParam();
  const trip = useTrip(tripId);
  const me = useCurrentUser();
  const members = useTripMembers(tripId);
  const usersById = useUsersById();
  return useMemo(
    () => (trip && me && trip.memberIds.includes(me.id) ? { tripId, trip, me, members, usersById } : null),
    [tripId, trip, me, members, usersById],
  );
}

/** Nom à afficher pour un utilisateur (« Vous » pour l'identité courante). */
export function displayName(user: User | undefined, currentUserId: ID | null, youLabel: string): string {
  if (!user) return '?';
  return user.id === currentUserId ? youLabel : user.name;
}
