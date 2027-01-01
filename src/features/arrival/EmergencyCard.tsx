import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { EmergencyNumber } from '@/domain/arrival';
import { haversineMeters } from '@/domain/itinerary';
import { DAILY_RADIUS_KM } from '@/domain/places';
import { dailyPlaces } from '@/domain/tripCatalog';
import { dailyPath } from '@/features/stay/stayDisplay';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { t } from '@/i18n';
import { callEmergency } from '@/services/calls';
import { haptics } from '@/services/haptics';
import { searchOnMap } from '@/services/places';
import { Button, Card, PressableScale, Text, tonePalette, useTheme, useToast } from '@/ui';

import type { ArrivalPlace } from './arrivalPlace';

/**
 * Tout en haut de « Je suis arrivé » : les numéros d'urgence du pays, puis de quoi se soigner. BagaGang ne connaît ni les médecins ni les
 * hôpitaux : ils se cherchent dans l'appli de cartes, avec ce mot et le nom de la ville. Les pharmacies déjà sur le téléphone s'ouvrent ici.
 */
export function EmergencyCard({ ctx, place }: { ctx: TripContext; place: ArrivalPlace }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { daily } = useStayCatalog(ctx, { auto: false });
  const { name, numbers, point } = place;
  // Celles du séjour, si c'est bien là qu'on arrive.
  const pharmacies = !!daily && !!point && haversineMeters(point, daily.point) <= DAILY_RADIUS_KM * 1000 && dailyPlaces(daily, 'pharmacy').length > 0;

  const call = async (entry: EmergencyNumber) => {
    if ((await callEmergency(entry)) === 'unavailable') toast.show(t(entry.who === 'text' ? 'arrival.emergencyTextFailed' : 'arrival.emergencyFailed', { number: entry.number }), { tone: 'danger' });
  };
  const find = async (words: string) => {
    if (await searchOnMap(words, name)) haptics.light();
    else toast.show(t('arrival.linkFailed'), { tone: 'danger' });
  };
  const cares = [
    { key: 'doctor', onPress: () => void find(t('arrival.care.doctor')) },
    { key: 'pharmacy', onPress: () => (pharmacies ? router.push(`${dailyPath(ctx.tripId)}?first=pharmacy`) : void find(t('arrival.care.pharmacy'))) },
    { key: 'hospital', onPress: () => void find(t('arrival.care.hospital')) },
  ] as const;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="title2" accessibilityRole="header">
        {t('arrival.emergency')}
      </Text>
      <Card padding="md" testID="arrival-emergency">
        <View style={{ gap: spacing.md }}>
          {numbers.length > 0 ? (
            <View style={[styles.row, { gap: spacing.sm }]}>
              {numbers.map((entry) => (
                <NumberTile key={entry.number} entry={entry} alone={numbers.length === 1} onPress={() => void call(entry)} />
              ))}
            </View>
          ) : null}
          <View style={[styles.row, { gap: spacing.sm }]}>
            {cares.map(({ key, onPress }) => (
              <Button key={key} title={t(`arrival.care.${key}`)} size="sm" variant="secondary" onPress={onPress} accessibilityLabel={t('arrival.care.a11y', { what: t(`arrival.care.${key}`) })} style={styles.grow} testID={`arrival-care-${key}`} />
            ))}
          </View>
        </View>
      </Card>
    </View>
  );
}

/** Le numéro en grand et qui répond : on le lit aussi pour le composer soi-même. */
function NumberTile({ entry, alone, onPress }: { entry: EmergencyNumber; alone: boolean; onPress: () => void }) {
  const { number } = entry;
  const theme = useTheme();
  const palette = tonePalette(theme, 'danger');
  const main = entry.who === 'all';
  const color = main ? palette.onSolid : palette.fg;
  const who = t(`arrival.numbers.${entry.who}`);
  return (
    <PressableScale
      onPress={onPress}
      haptic="medium"
      accessibilityRole="button"
      accessibilityLabel={t(entry.who === 'text' ? 'arrival.numbers.textA11y' : 'arrival.numbers.callA11y', { number, who })}
      style={[styles.tile, main && styles.main, { borderRadius: theme.radius.md, backgroundColor: main ? palette.solid : palette.soft }]}
      testID={`arrival-${number}`}>
      <Text variant="title2" style={{ color }}>
        {number}
      </Text>
      <Text variant="caption" align="center" style={{ color }}>
        {alone ? t(number === '112' ? 'arrival.numbers.alone' : 'arrival.numbers.aloneHere') : who}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  grow: { flexGrow: 1 },
  tile: { flexGrow: 1, flexBasis: 50, minHeight: 60, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  // Le numéro unique sur toute la largeur : le premier que l'on cherche, et les mots des autres ont leur place.
  main: { flexBasis: '100%' },
});
