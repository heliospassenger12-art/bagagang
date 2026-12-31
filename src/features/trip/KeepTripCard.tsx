import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { session, useSession } from '@/data/session';
import { useIsTripOnline } from '@/data/syncState';
import type { Trip } from '@/domain/types';
import { InstallSheet } from '@/features/home/InstallSheet';
import { t } from '@/i18n';
import { isOnlyHere } from '@/services/luggage';
import { isPlainSafari, onIphone } from '@/services/webApp';
import { Button, Card, IconButton, Text, useTheme } from '@/ui';

const SAID = 'keep';

/**
 * Safari d'un iPhone, site pas encore posé sur l'écran d'accueil : ce voyage peut s'effacer. Dit une fois par voyage, avec de quoi le
 * garder ; plus rien ensuite. Un voyage en ligne revient avec le compte : pas de carte.
 */
export function KeepTripCard({ trip }: { trip: Trip }) {
  const { colors, spacing } = useTheme();
  const [here] = useState(() => onIphone() && isPlainSafari());
  const online = useIsTripOnline(trip.id);
  const said = useSession((state) => state.dismissedStepsByTrip?.[trip.id]?.includes(SAID) ?? false);
  const [sheet, setSheet] = useState<'none' | 'open' | 'closing'>('none');
  // La feuille ouverte vit dans la carte : elle reste le temps de se refermer.
  if (!here || online || (said && sheet === 'none') || !isOnlyHere(trip)) return null;

  const done = () => session.dismissStep(trip.id, SAID);
  // Dit dès le toucher : on part poser l'icône sans repasser par ici.
  const keep = () => {
    done();
    setSheet('open');
  };
  return (
    <Card testID="keep-trip" style={{ backgroundColor: colors.warningSoft }}>
      <View style={[styles.row, { gap: spacing.md }]}>
        <Image source={require('@/assets/images/icon.png')} style={styles.icon} accessible={false} accessibilityIgnoresInvertColors />
        <Text style={styles.words}>{t('trip.keep.why')}</Text>
        <IconButton icon="close" size="sm" onPress={done} accessibilityLabel={t('trip.keep.close')} testID="keep-trip-close" />
      </View>
      <Button title={t('trip.keep.action')} onPress={keep} fullWidth style={{ marginTop: spacing.md }} testID="keep-trip-action" />
      <InstallSheet guide="iphone" visible={sheet === 'open'} onClose={() => setSheet('closing')} onClosed={() => setSheet('none')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 48, height: 48, borderRadius: 11 },
  words: { flex: 1 },
});
