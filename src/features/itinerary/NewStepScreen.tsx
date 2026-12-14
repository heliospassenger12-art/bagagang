import { useLocalSearchParams } from 'expo-router';

import { useTripContext } from '@/data/hooks';
import { isValidISODate } from '@/domain/dates';
import { toGeoPoint } from '@/domain/itinerary';
import { PlanEventForm } from '@/features/planning/PlanEventForm';
import { TripUnavailable } from '@/features/trip';

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/**
 * « Ajouter une étape » depuis l'itinéraire : le formulaire du planning, avec le jour choisi et,
 * après un appui long sur la carte, le point GPS déjà remplis. L'étape est PRIVÉE par défaut.
 */
export default function NewStepScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ day?: string | string[]; lat?: string | string[]; lng?: string | string[] }>();
  if (!ctx) return <TripUnavailable />;

  // Les paramètres viennent de l'adresse : on ne garde que ce qui est valide.
  const day = first(params.day);
  const lat = first(params.lat);
  const lng = first(params.lng);
  const point = lat !== '' && lng !== '' ? toGeoPoint(Number(lat), Number(lng)) : null;

  return (
    <PlanEventForm
      ctx={ctx}
      origin="itinerary"
      preset={{ type: 'activity', day: isValidISODate(day) ? day : null, point }}
    />
  );
}
