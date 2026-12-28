import { router } from 'expo-router';

import type { ID } from '@/domain/types';
import { t, tn } from '@/i18n';
import { RoundIcon } from '@/ui';

export { RoundIcon };

/** Le cœur : mes envies et celles du gang. */
export function WishesHeart({ tripId, count }: { tripId: ID; count: number }) {
  return (
    <RoundIcon
      icon="heart"
      tone="accent"
      count={count}
      onPress={() => router.push(`/trip/${tripId}/wishes?show=mine`)}
      accessibilityLabel={count > 0 ? tn('discover.explore.heartA11y', count) : t('discover.explore.heart')}
      testID="explore-wishes"
    />
  );
}
