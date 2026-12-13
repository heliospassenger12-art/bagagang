import { StyleSheet, View } from 'react-native';

import { t, type TKey } from '@/i18n';
import { EmptyState, Screen, ScreenHeader, type IconName } from '@/ui';

import { CurrentUserChip } from './CurrentUserChip';

export type PlaceholderFeature = 'lists' | 'expenses' | 'albums' | 'chat' | 'planning' | 'tickets';

export interface FeaturePlaceholderProps {
  /** Fonctionnalité annoncée : choisit le titre et l'icône. */
  feature: PlaceholderFeature;
  /**
   * `true` pour un écran poussé au-dessus des onglets (planning, billets) :
   * affiche le bouton retour et réserve la marge du bas de l'iPhone.
   */
  pushed?: boolean;
}

const FEATURES: Record<PlaceholderFeature, { title: TKey; icon: IconName }> = {
  lists: { title: 'trip.tabs.lists', icon: 'checkbox-outline' },
  expenses: { title: 'trip.tabs.expenses', icon: 'wallet-outline' },
  albums: { title: 'trip.tabs.albums', icon: 'images-outline' },
  chat: { title: 'trip.tabs.chat', icon: 'chatbubbles-outline' },
  planning: { title: 'trip.tabs.planning', icon: 'calendar-outline' },
  tickets: { title: 'trip.tabs.tickets', icon: 'ticket-outline' },
};

/**
 * Écran d'attente « Bientôt disponible », utilisé par les routes dont la
 * fonctionnalité n'est pas encore branchée. Chaque équipe remplace le contenu
 * de son fichier de route par son véritable écran.
 */
export function FeaturePlaceholder({ feature, pushed = false }: FeaturePlaceholderProps) {
  const { title, icon } = FEATURES[feature];
  return (
    <Screen
      edges={pushed ? ['top', 'bottom'] : ['top']}
      header={<ScreenHeader title={t(title)} back={pushed} right={<CurrentUserChip />} />}
      testID={`placeholder-${feature}`}>
      <View style={styles.center}>
        <EmptyState icon={icon} title={t('trip.placeholder.title')} message={t('trip.placeholder.message')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
