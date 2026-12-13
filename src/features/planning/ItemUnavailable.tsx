import { StyleSheet, View } from 'react-native';

import { EmptyState, Screen, ScreenHeader } from '@/ui';

export interface ItemUnavailableProps {
  /** Titre de l'en-tête (« Planning », « Billets »). */
  headerTitle: string;
  title: string;
  message: string;
  backLabel: string;
  onBack: () => void;
  testID?: string;
}

/**
 * État vide affiché quand l'élément ouvert n'existe plus ou n'est plus visible
 * par l'identité affichée (supprimé, repassé en privé, changement de « Je suis… »).
 * L'écran ne plante pas : il explique et propose de revenir en arrière.
 */
export function ItemUnavailable({ headerTitle, title, message, backLabel, onBack, testID }: ItemUnavailableProps) {
  return (
    <Screen header={<ScreenHeader title={headerTitle} back={onBack} />} testID={testID}>
      <View style={styles.center}>
        <EmptyState icon="eye-off-outline" title={title} message={message} actionLabel={backLabel} onAction={onBack} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
