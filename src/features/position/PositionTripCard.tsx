import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { t, tn } from '@/i18n';
import { AvatarStack, Card, Icon, Text, useTheme } from '@/ui';

import { untilText } from './positionDisplay';
import { CARD_MS, usePositions } from './usePositions';

/** Sur la page du voyage, seulement quand quelqu'un me montre où il est, ou que je le montre. */
export function PositionTripCard({ ctx }: { ctx: TripContext }) {
  const { spacing } = useTheme();
  const { seen, mine, now } = usePositions(ctx, CARD_MS);
  const people = seen.flatMap(({ userId }) => ctx.usersById[userId] ?? []);
  if (people.length === 0 && mine.length === 0) return null;
  const [first, second] = people;
  const title =
    people.length === 0
      ? t('position.card.mine')
      : people.length === 2
        ? t('position.card.seenTwo', { first: first.name, last: second.name })
        : people.length === 1
          ? t('position.card.seen.one', { name: first.name })
          : tn('position.card.seen', people.length - 1, { name: first.name });
  const last = Math.max(...mine.map(({ endsAt }) => endsAt));
  const detail = mine.length === 0 ? null : people.length === 0 ? untilText(last, now) : t('position.card.mine');
  return (
    <Card onPress={() => router.push(`/trip/${ctx.tripId}/where` as Href)} accessibilityLabel={[title, detail, t('position.title')].filter(Boolean).join('. ')} testID="position-trip-card">
      <View style={[styles.row, { gap: spacing.md }]}>
        {people.length > 0 ? <AvatarStack users={people} size={34} max={3} /> : <Icon name="location" size={26} tone="accent" />}
        <View style={styles.flex}>
          <Text variant="subhead" weight="semibold" numberOfLines={2}>
            {title}
          </Text>
          {detail ? (
            <Text variant="footnote" tone="secondary" numberOfLines={1}>
              {detail}
            </Text>
          ) : null}
        </View>
        <Icon name="chevron-forward" size={18} tone="tertiary" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1, minWidth: 0 } });
