import { StyleSheet, View } from 'react-native';

import type { StayEvent } from '@/domain/seasonalEvents';
import type { ID } from '@/domain/types';
import { t, tn } from '@/i18n';
import { InfoButton, MoreOptions, Text, useTheme } from '@/ui';

import { SeasonalEventCard } from './SeasonalEventCard';

/**
 * Les rendez-vous ÉPHÉMÈRES d'une ville, à part des lieux « toute l'année » :
 * `during` = ceux qui croisent le séjour (bloc ouvert, en haut), sinon « Dans l'année » (bloc rangé).
 */
export function SeasonalEventsBlock({
  mode,
  items,
  cityName,
  tripId,
  meId,
  onWished,
}: {
  mode: 'during' | 'later';
  items: readonly StayEvent[];
  cityName: string;
  tripId: ID;
  meId: ID;
  onWished: () => void;
}) {
  const { spacing } = useTheme();
  if (items.length === 0) return null;
  const cards = items.map((item) => (
    <SeasonalEventCard key={item.event.id} item={item} cityName={cityName} tripId={tripId} meId={meId} during={mode === 'during'} onWished={onWished} />
  ));
  if (mode === 'later') {
    return (
      <MoreOptions title={t('discover.seasonal.laterTitle')} summary={tn('discover.seasonal.count', items.length)} testID="discover-seasonal-later">
        <View style={{ gap: spacing.sm }}>
          <Text variant="footnote" tone="secondary">
            {t('discover.seasonal.laterHint')}
          </Text>
          {cards}
        </View>
      </MoreOptions>
    );
  }
  return (
    <View style={{ gap: spacing.sm }} testID="discover-seasonal-during">
      <View style={styles.between}>
        <Text variant="title2" accessibilityRole="header" style={styles.flex}>
          {t('discover.seasonal.duringTitle')}
        </Text>
        <InfoButton title={t('discover.seasonal.infoTitle')} lines={[t('discover.seasonal.info'), t('discover.seasonal.infoDates')]} testID="discover-seasonal-info" />
      </View>
      {cards}
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flex: { flex: 1 },
});
