import { Stack } from 'expo-router/stack';

import { TripIdProvider } from '@/data/hooks';
import { PrepReturnFab } from '@/features/trip';
import { useTheme } from '@/ui';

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
    </TripIdProvider>
  );
}
