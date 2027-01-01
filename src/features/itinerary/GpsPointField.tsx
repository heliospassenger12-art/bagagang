import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import type { ID, ISODate } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Icon, Text, useTheme } from '@/ui';

import { PointChooser, type PointBusy, type PointSource } from './PointChooser';

export interface GpsPointFieldProps {
  /** « Le lieu », « Le départ », « L'arrivée ». */
  label: string;
  value: GeoPoint | null;
  onChange: (point: GeoPoint | null, source: PointSource) => void;
  /** Texte du champ « Lieu » correspondant (pour « Chercher l'adresse »). */
  placeText: string;
  around: GeoPoint | null;
  day: ISODate | null;
  stepId?: ID | null;
  /** Préfixe des testID (`<prefix>-button`, `<prefix>-value`). */
  testID: string;
}

/** Une ligne « Sur la carte » d'un formulaire : placé ou non, et le bouton qui ouvre les façons de le placer. Jamais de coordonnées. `GpsPointSection` montre `AddressNote` dessous. */
export function GpsPointField({ label, value, onChange, placeText, around, day, stepId = null, testID }: GpsPointFieldProps) {
  const { colors, spacing } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState<PointBusy>(null);

  return (
    <View style={[styles.row, { gap: spacing.md, paddingVertical: spacing.sm }]}>
      <Icon name={value ? 'location' : 'location-outline'} size={22} tone={value ? 'primary' : 'tertiary'} />
      <View style={styles.flex}>
        <Text variant="footnote" tone="secondary">
          {label}
        </Text>
        <Text variant="subhead" weight={value ? 'medium' : 'regular'} tone={value ? 'default' : 'secondary'} testID={`${testID}-value`}>
          {t(value ? 'planning.gps.placed' : 'planning.gps.none')}
        </Text>
        {busy ? (
          <View style={[styles.busy, { gap: spacing.sm }]} accessibilityRole="progressbar">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text variant="footnote" tone="secondary">
              {busy === 'locating' ? t('planning.gps.locating') : t('planning.gps.searching')}
            </Text>
          </View>
        ) : null}
      </View>
      <Button
        title={value ? t('planning.gps.change') : t('planning.gps.choose')}
        variant="tonal"
        size="sm"
        onPress={() => setMenuOpen(true)}
        disabled={busy !== null}
        accessibilityLabel={t(value ? 'planning.gps.changeLabel' : 'planning.gps.chooseLabel', { label })}
        testID={`${testID}-button`}
      />
      <PointChooser
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={label}
        value={value}
        placeText={placeText}
        around={around}
        day={day}
        stepId={stepId}
        noted
        onChange={onChange}
        onBusyChange={setBusy}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  busy: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
});
