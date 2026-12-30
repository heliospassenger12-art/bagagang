import { Stack } from 'expo-router/stack';

import { TripIdProvider, useTripContext } from '@/data/hooks';
import { parseISODate } from '@/domain/dates';
import { PrepReturnFab } from '@/features/trip';
import { useTripTowns } from '@/services/towns';
import { useDateScope, useTheme } from '@/ui';

/** Les calendriers de ce voyage repartent de la dernière date choisie, sinon de son premier jour. */
function TripDateScope() {
  const ctx = useTripContext();
  useDateScope(ctx?.tripId ?? null, ctx ? parseISODate(ctx.trip.startDate) : null);
  return null;
}

/** Les villes du voyage se lisent dès qu'il s'ouvre : leur point et leur pays servent partout. */
function TripTowns() {
  useTripTowns(useTripContext()?.trip.destination ?? '');
  return null;
}

/**
 * Navigation d'un voyage : une pile d'écrans dont le premier est le groupe
 * d'onglets `(tabs)`. Tout fichier ajouté dans ce dossier (ex.
 * `list/[listId].tsx`, `planning/index.tsx`) s'ouvre donc PAR-DESSUS les
 * onglets, avec le geste de retour habituel.
 */
export default function TripLayout() {
  const theme = useTheme();
  return (
    // Tous les écrans du voyage (onglets compris) retrouvent le voyage courant grâce à ce fournisseur.
    <TripIdProvider>
      <Stack
        screenOptions={{
          // Les écrans affichent leur propre en-tête (`ScreenHeader`).
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      {/* Étape ouverte depuis « Préparer le voyage » : coche de retour, en bas à droite. */}
      <PrepReturnFab />
      <TripDateScope />
      <TripTowns />
    </TripIdProvider>
  );
}
