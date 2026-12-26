/** L'exemple de « Où est le gang ? » : quatre personnes inventées autour de la destination. Rien n'est gardé ni envoyé. */
import { mainDestination } from '@/domain/roadTrip';
import { AVATAR_COLORS, sameName } from '@/domain/users';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { t } from '@/i18n';

import type { MapPerson } from './positionDisplay';

/** Écart au centre (degrés) et âge de la position (minutes). */
const SPOTS = [
  { north: 0.0021, east: -0.0018, minutes: 0, color: 1 },
  { north: -0.0012, east: 0.0027, minutes: 1, color: 3 },
  { north: 0.0034, east: 0.0031, minutes: 4, color: 4 },
  { north: -0.0031, east: -0.0029, minutes: 23, color: 6 },
] as const;

export function examplePeople(destination: string, taken: readonly string[], now: number): MapPerson[] {
  const center = knownStopPoint(mainDestination(destination)) ?? knownStopPoint('Lyon');
  if (!center) return [];
  const names = t('position.example.names').split(', ').filter((name) => !taken.some((other) => sameName(other, name)));
  return SPOTS.map(({ north, east, minutes, color }, index) => {
    const at = now - minutes * 60_000;
    return {
      id: `exemple-${index}`,
      name: names[index],
      color: AVATAR_COLORS[color],
      fix: { latitude: center.latitude + north, longitude: center.longitude + east, accuracy: 10, at },
      at,
    };
  });
}
