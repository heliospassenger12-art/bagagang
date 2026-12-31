import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { ID } from '@/domain/types';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

import { ChecklistDetailContent, type FrozenChecklist } from './ChecklistDetailContent';

/** Retour à l'onglet Listes (ou ouverture directe de l'onglet si la page a été chargée seule, sur le web). */
function backToLists(tripId: ID): void {
  if (router.canGoBack()) router.back();
  else router.replace(`/trip/${tripId}/lists`);
}

/**
 * Détail d'une liste. Ce composant ne fait que vérifier que la liste existe
 * encore ET que l'identité affichée a le droit de la voir ; sinon il montre un
 * état vide avec un bouton retour (liste supprimée, repassée en privé…).
 */
export default function ChecklistDetailScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ listId?: string | string[] }>();
  const listId = Array.isArray(params.listId) ? params.listId[0] : params.listId;
  const live = useRow('checklists', listId);
  // Pendant la suppression par son propriétaire, on garde l'image de la liste le temps que l'écran se referme.
  const [frozen, setFrozen] = useState<FrozenChecklist | null>(null);

  if (!ctx) return <TripUnavailable />;

  const visible = live && live.tripId === ctx.tripId && canView(live, ctx.me.id, ctx.trip) ? live : undefined;
  const list = visible ?? frozen?.list;

  if (!list) {
    return (
      <Screen
        header={<ScreenHeader look="lists" title={t('checklists.title')} back={() => backToLists(ctx.tripId)} />}
        testID="list-unavailable">
        <View style={styles.center}>
          <EmptyState
            sticker="trunk"
            title={t('checklists.unavailable.title')}
            message={t('checklists.unavailable.message')}
            actionLabel={t('checklists.unavailable.back')}
            onAction={() => backToLists(ctx.tripId)}
          />
        </View>
      </Screen>
    );
  }

  return (
    <ChecklistDetailContent
      ctx={ctx}
      list={list}
      frozenItems={visible ? undefined : frozen?.items}
      onFreeze={setFrozen}
      onBack={() => backToLists(ctx.tripId)}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
