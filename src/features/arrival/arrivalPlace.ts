import { AIRPORTS } from '@/data/airports';
import { DESTINATION_COUNTRIES } from '@/data/destinations';
import type { Airport } from '@/domain/airportAccess';
import { arrivalAirportOf, emergencyNumbers, has112, type EmergencyNumber } from '@/domain/arrival';
import type { GeoPoint } from '@/domain/itinerary';
import { draftJourney } from '@/domain/journeyPlan';
import type { PlanEvent, Trip } from '@/domain/types';
import { readingBook } from '@/features/journey/placeBook';

export interface ArrivalPlace {
  airport: Airport | null;
  /** L'aéroport, la ville ou la gare reconnus ; vide sinon. Jamais ce que la personne a écrit : ce peut être une adresse. */
  name: string;
  point: GeoPoint | null;
  /** Pays, seulement s'il est sûr. */
  country: string | null;
  numbers: readonly EmergencyNumber[];
}

/** Chaque pays de l'app a son fuseau. */
const countryOfZone = (zone: string): string | null => Object.entries(DESTINATION_COUNTRIES).find(([, { timezone }]) => timezone === zone)?.[0] ?? null;

/** Où l'on arrive, lu sur le billet sans réseau : un train de retour n'arrive pas à la destination du voyage. `tripCountries` : `useTripCountries`. */
export function arrivalPlaceOf(event: PlanEvent, trip: Pick<Trip, 'destination' | 'timezone'>, tripCountries: readonly string[]): ArrivalPlace {
  const airport = event.type === 'flight' ? arrivalAirportOf(event, AIRPORTS) : null;
  if (airport) return { airport, name: airport.name, point: airport.point, country: airport.country, numbers: emergencyNumbers(airport.country) };
  const to = draftJourney(event, readingBook(trip, { rails: null, world: null }))?.to ?? null;
  const country = to && countryOfZone(to.timezone);
  // Lieu non reconnu : le 112 seulement, qui répond dans toute l'Europe ; les numéros d'un pays demandent d'en être sûr.
  const numbers = country ? emergencyNumbers(country) : tripCountries.length > 0 && tripCountries.every(has112) ? (['112'] as const) : [];
  return { airport: null, name: to?.name ?? '', point: to && { latitude: to.latitude, longitude: to.longitude }, country, numbers };
}
