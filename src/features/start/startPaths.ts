import type { Href } from 'expo-router';

import { diffDays, lastTripDay, todayISO, tripStatus } from '@/domain/dates';
import type { ISODate, Trip } from '@/domain/types';
import type { SortedTrips } from '@/features/home/sortTrips';

/** Où mène chaque pochette du carrousel. */
export const START_PATHS = {
  organize: '/trip/new',
  ideas: '/ideas',
  // L'accueil : c'est lui, la liste des voyages en cours et à venir.
  future: '/',
  past: '/past',
} as const satisfies Record<string, Href>;

export type StartWay = keyof typeof START_PATHS;
/** Toujours les quatre, même sans voyage : on voit d'emblée tout ce qu'on peut faire (demande du propriétaire, 28/12). */
export const START_WAYS: readonly StartWay[] = ['organize', 'ideas', 'future', 'past'];
/** Pendant un voyage : le sien d'abord, on n'est pas là pour en organiser un autre. */
export const TRAVEL_WAYS: readonly StartWay[] = ['future', 'past', 'organize', 'ideas'];
/** Au retour : ses souvenirs d'abord. Le même manège, tourné : chaque pochette garde ses voisines. */
export const BACK_WAYS: readonly StartWay[] = ['past', 'organize', 'ideas', 'future'];
/** « Au retour » dure deux semaines (30/12, notre conseil : modifiable). */
export const BACK_DAYS = 14;

/** Rentré depuis deux semaines au plus. Aller simple : compté depuis le jour où il rejoint les anciens. */
export function justBack(trip: Trip, today: ISODate = todayISO()): boolean {
  const days = diffDays(lastTripDay(trip), today);
  return days >= 1 && days <= BACK_DAYS;
}

/**
 * Les quatre pochettes, celle de devant en premier : ses voyages pendant un voyage, « Mes anciens voyages » au retour
 * s'il n'y a rien en cours, à venir ni épinglé, sinon « Mon voyage de A à Z ».
 */
export function startWays({ current, past }: SortedTrips, today: ISODate = todayISO()): readonly StartWay[] {
  if (current.some((trip) => tripStatus(trip, today) === 'ongoing')) return TRAVEL_WAYS;
  return current.length === 0 && past.some((trip) => justBack(trip, today)) ? BACK_WAYS : START_WAYS;
}
