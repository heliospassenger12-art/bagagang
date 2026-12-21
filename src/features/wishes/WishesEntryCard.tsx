import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { GroupAgreement } from '@/domain/interests';
import type { ID, TripInterests } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Card, Icon, Text, useTheme } from '@/ui';

export interface WishesEntryCardProps {
  tripId: ID;
  agreement: GroupAgreement;
  myRow: TripInterests | null | undefined;
}

/**
 * En tête d'« Activités » : les envies, à portée de main. « Mes envies » (même privées, je les vois)
 * et « Les envies du groupe » (seulement celles qui sont partagées) ouvrent l'écran Envies.
 */
export function WishesEntryCard({ tripId, agreement, myRow }: WishesEntryCardProps) {
  const { spacing } = useTheme();
  const mine = (myRow?.ideas?.length ?? 0) + (myRow?.wishes.length ?? 0);
  const group = agreement.ideas.length + agreement.wishes.length;
  const open = (show: 'mine' | 'group') => router.push(`/trip/${tripId}/wishes?show=${show}`);
  return (
    <Card testID="discover-wishes">
      <View style={[styles.row, { gap: spacing.sm, marginBottom: spacing.sm }]}>
        <Icon name="bulb-outline" tone="accent" />
        <Text variant="headline" style={styles.flex}>
          {t('wishes.title')}
        </Text>
      </View>
      <View style={{ gap: spacing.sm }}>
        <Button
          title={t('wishes.entry.mine', { count: mine })}
          variant="tonal"
          size="sm"
          icon="person-outline"
          onPress={() => open('mine')}
          fullWidth
          testID="discover-wishes-mine"
        />
        <Button
          title={t('wishes.entry.group', { count: group })}
          variant="tonal"
          size="sm"
          icon="people-outline"
          onPress={() => open('group')}
          fullWidth
          testID="discover-wishes-group"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
