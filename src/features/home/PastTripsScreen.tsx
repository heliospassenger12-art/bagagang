import { router } from 'expo-router';
import { View } from 'react-native';

import { t } from '@/i18n';
import { Card, EmptyState, Icon, ListRow, ScreenHeader, useTheme } from '@/ui';

import { TripsBoard } from './TripsBoard';
import { useMyTrips } from './useMyTrips';

/** « Mes anciens voyages » (`/past`, une pochette du carrousel) : les voyages terminés, puis leurs photos et cartes. */
export function PastTripsScreen() {
  const { spacing } = useTheme();
  const mine = useMyTrips();
  const none = mine.past.length === 0;
  return (
    <TripsBoard
      when="past"
      mine={mine}
      testID="past-trips"
      header={<ScreenHeader title={t('onboarding.ways.past.title')} back />}
      top={none ? <EmptyState icon="images-outline" title={t('home.noPast')} message={t('home.noPastHint')} testID="past-empty" /> : <View style={{ height: spacing.sm }} />}
      bottom={
        none ? null : (
          <Card padding="none" style={{ marginHorizontal: spacing.lg }}>
            <ListRow
              title={t('home.memories')}
              subtitle={t('home.memoriesHint')}
              left={<Icon name="heart-outline" tone="primary" />}
              onPress={() => router.push('/memories')}
              chevron
              testID="open-memories"
            />
          </Card>
        )
      }
    />
  );
}
