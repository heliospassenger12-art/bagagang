import { View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader, useTheme } from '@/ui';

import { PapersCard } from './PapersCard';

/** « Mes papiers » (depuis « Mon compte ») : carte d'identité, passeport, autorisations rangés sur ce téléphone. */
export default function PapersScreen() {
  const me = useCurrentUser();
  const { spacing } = useTheme();
  return (
    <Screen scroll header={<ScreenHeader look="papers" sticker="trunk" large title={t('entry.papers.title')} back={() => goBackOr('/')} />} testID="papers-screen">
      {me ? (
        // `key` : repart de zéro quand on change d'identité.
        <View key={me.id} style={{ paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
          <PapersCard rule={null} userId={me.id} titled={false} />
        </View>
      ) : (
        <EmptyState sticker="trunk" title={t('entry.papers.title')} />
      )}
    </Screen>
  );
}
