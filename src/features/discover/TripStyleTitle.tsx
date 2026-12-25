import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { tripStyle } from '@/domain/themeGroups';
import type { ID, Trip, TripType } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { updateTrip } from '@/services/trips';
import { ActionSheet, Button, COVER_BY_TRIP_TYPE, IconButton, Text, useTheme, useToast, type IconName } from '@/ui';

const CHOICES: readonly { type: TripType; icon: IconName }[] = [
  { type: 'city', icon: 'business-outline' },
  { type: 'weekend', icon: 'cafe-outline' },
  { type: 'trek', icon: 'trail-sign-outline' },
  { type: 'beach', icon: 'sunny-outline' },
  { type: 'boat', icon: 'boat-outline' },
  { type: 'ski', icon: 'snow-outline' },
  { type: 'other', icon: 'compass-outline' },
];

/**
 * « Pour votre bivouac » : à quel voyage s'adaptent les thèmes. La création ne demande pas le genre du voyage (trois
 * questions, pas plus) : « Changer » le règle ici, en un toucher. C'est le TYPE du voyage, celui de « Modifier le
 * voyage » : la valise suit aussi. L'illustration ne change que si c'était celle du type.
 */
export function TripStyleTitle({ trip, meId, searching, onToggleSearch }: { trip: Trip; meId: ID; searching: boolean; onToggleSearch: () => void }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const choose = async (type: TripType) => {
    try {
      await updateTrip(trip.id, { type, ...(trip.coverKey === COVER_BY_TRIP_TYPE[trip.type] ? { coverKey: COVER_BY_TRIP_TYPE[type] } : {}) }, meId);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  return (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <Text variant="title2" accessibilityRole="header" style={styles.flex} testID="interests-style">
        {t(`discover.tripStyles.${tripStyle(trip)}`)}
      </Text>
      <Button title={t('discover.tripStyles.change')} variant="ghost" size="sm" onPress={() => setOpen(true)} accessibilityLabel={t('discover.tripStyles.changeA11y')} testID="interests-style-change" />
      <IconButton icon={searching ? 'close' : 'search'} onPress={onToggleSearch} accessibilityLabel={t(searching ? 'discover.themeSearch.close' : 'discover.themeSearch.open')} testID="theme-search-toggle" />
      <ActionSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={t('discover.tripStyles.changeTitle')}
        actions={CHOICES.map(({ type, icon }) => ({ key: type, label: t(`trip.form.types.${type}`), icon, onPress: () => void choose(type) }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
