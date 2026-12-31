import { View } from 'react-native';

import { useCurrentUser } from '@/data/hooks';
import { goBackOr } from '@/features/planning/planDisplay';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader, useTheme } from '@/ui';

import { ProfileTastes } from './ProfileTastes';

/** « Mes goûts » (depuis « Mon compte », hors d'un voyage) : les goûts de la fiche personnelle. */
export function TastesScreen() {
  const me = useCurrentUser();
  const { spacing } = useTheme();
  return (
    <Screen scroll header={<ScreenHeader look="wishes" sticker="cones" large title={t('profile.tastes')} back={() => goBackOr('/')} />} testID="tastes-screen">
      {me ? (
        <View key={me.id} style={{ paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
          <ProfileTastes me={me} title={false} />
        </View>
      ) : (
        <EmptyState sticker="cones" title={t('profile.tastes')} />
      )}
    </Screen>
  );
}
