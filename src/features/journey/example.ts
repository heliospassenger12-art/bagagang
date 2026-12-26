/**
 * L'exemple de « Qui est en route ? » : cinq amis inventés, cinq véhicules, un temps différent pour chacun. Rien n'est
 * enregistré ni envoyé, et l'écran écrit que c'est un exemple.
 *
 * Tout se passe le même jour, réglé sur le coucher du soleil d'aujourd'hui : l'avion décolle dans la lumière dorée et se
 * pose de nuit, en été comme en hiver.
 */
import { AIRPORTS } from '@/data/airports';
import type { Journey, JourneyPlace, JourneyVehicle } from '@/domain/journey';
import type { JourneySky } from '@/domain/journeySky';
import { AVATAR_COLORS, sameName } from '@/domain/users';
import { sunAt } from '@/earth/sun';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { t } from '@/i18n';

import { filmOf, type Scene } from './film';

export interface ExampleRide {
  id: string;
  name: string;
  color: string;
  journey: Journey;
  skies: readonly JourneySky[];
  film: Scene[];
}

export interface Example {
  rides: ExampleRide[];
  /** Tout le monde sur la carte : un moment où les cinq avancent. */
  together: Scene;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CLEAR = { clouds: 0, rain: 0, snow: 0, fog: 0, storm: 0 };

type Weather = Partial<Omit<JourneySky, 'at'>>;

interface Trip {
  vehicle: JourneyVehicle;
  from: string;
  to: string;
  color: number;
  /** Départ et arrivée, en minutes depuis le coucher du soleil. */
  leaves: number;
  lands: number;
  /** Part du trajet déjà faite quand on le regarde. */
  opens: number;
  /** Le temps au départ, puis à l'arrivée. `cold` : de décembre à mars. */
  weather: (cold: boolean) => readonly [Weather, Weather];
}

/** Ajaccio → Luxembourg : l'exemple donné par le propriétaire du projet. */
const TRIPS: readonly Trip[] = [
  { vehicle: 'plane', from: 'Ajaccio', to: 'Luxembourg', color: 1, leaves: -35, lands: 65, opens: 0, weather: () => [{ clouds: 0.3 }, { clouds: 0.2 }] },
  { vehicle: 'train', from: 'Paris', to: 'Luxembourg', color: 2, leaves: -110, lands: 20, opens: 0.3, weather: () => [{ clouds: 0.9, rain: 0.7 }, { clouds: 0.85, rain: 0.5 }] },
  // Il ne neige pas en juillet : l'été, un orage.
  { vehicle: 'car', from: 'Strasbourg', to: 'Luxembourg', color: 3, leaves: -130, lands: 25, opens: 0.22, weather: (cold) => (cold ? [{ clouds: 0.8, snow: 0.75 }, { clouds: 0.8, snow: 0.5 }] : [{ clouds: 1, rain: 0.8, storm: 1 }, { clouds: 0.7, rain: 0.3 }]) },
  { vehicle: 'coach', from: 'Lyon', to: 'Luxembourg', color: 6, leaves: -400, lands: 45, opens: 0.1, weather: () => [{ clouds: 0.7, fog: 0.85 }, { clouds: 0.5 }] },
  { vehicle: 'boat', from: 'Bastia', to: 'Nice', color: 4, leaves: -330, lands: 60, opens: 0.03, weather: () => [{ clouds: 0.1 }, { clouds: 0.15 }] },
];

/** Le coucher du soleil d'aujourd'hui à Luxembourg. */
export function sunsetOf(now: number): number {
  const noon = Math.floor(now / DAY) * DAY + 11.5 * 60 * MINUTE;
  for (let at = noon; at < noon + 12 * 60 * MINUTE; at += 5 * MINUTE) if (sunAt(6.13, 49.61, at).height < 0) return at;
  return noon + 6 * 60 * MINUTE;
}

function placeOf(name: string, vehicle: JourneyVehicle): JourneyPlace | null {
  const point = vehicle === 'plane' ? AIRPORTS.find((airport) => airport.name === name)?.point : knownStopPoint(name);
  return point ? { name, latitude: point.latitude, longitude: point.longitude, timezone: name === 'Luxembourg' ? 'Europe/Luxembourg' : 'Europe/Paris' } : null;
}

/** `taken` : les prénoms du gang. Personne ne doit croire que sa vraie amie Léa est dans l'avion. */
export function exampleOf(now: number, taken: readonly string[]): Example {
  const sunset = sunsetOf(now);
  const month = new Date(sunset).getUTCMonth();
  const cold = month === 11 || month < 3;
  const names = t('journey.example.names')
    .split(', ')
    .filter((name) => !taken.some((other) => sameName(other, name)));
  const rides = TRIPS.flatMap(({ vehicle, from, to, color, leaves, lands, opens, weather }, i): ExampleRide[] => {
    const [start, end] = [placeOf(from, vehicle), placeOf(to, vehicle)];
    if (!start || !end) return [];
    const [departs, arrives] = [sunset + leaves * MINUTE, sunset + lands * MINUTE];
    const journey: Journey = { vehicle, from: start, to: end, departsAt: new Date(departs).toISOString(), arrivesAt: new Date(arrives).toISOString() };
    const [before, after] = weather(cold);
    return [
      {
        id: `example-${vehicle}`,
        name: names[i] ?? t(`journey.vehicle.${vehicle}`),
        color: AVATAR_COLORS[color],
        journey,
        skies: [
          { ...CLEAR, ...before, at: departs },
          { ...CLEAR, ...after, at: arrives },
        ],
        film: filmOf(journey, opens),
      },
    ];
  });
  return { rides, together: { from: sunset - 27 * MINUTE, to: sunset + 65 * MINUTE, speed: 60 } };
}
