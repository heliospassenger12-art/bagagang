import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { formatCoordinates, type GeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { Button, Icon, Text, useTheme } from '@/ui';

import { PointChooser, type PointBusy, type PointSource } from './PointChooser';

export interface GpsPointFieldProps {
  /** « Point du lieu », « Point de départ », « Point d'arrivée ». */
  label: string;
  value: GeoPoint | null;
  onChange: (point: GeoPoint | null, source: PointSource) => void;
  /** Texte du champ « Lieu » correspondant (pour « Chercher l'adresse »). */
  placeText: string;
  around: GeoPoint | null;
  /** Préfixe des testID (`<prefix>-button`, `<prefix>-value`). */
  testID: string;
}

/** Une ligne « point GPS » d'un formulaire : l'état du point et le bouton qui ouvre les façons de le choisir. */
export function GpsPointField({ label, value, onChange, placeText, around, testID }: GpsPointFieldProps) {
  const { colors, spacing } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState<PointBusy>(null);
  const coordinates = value ? formatCoordinates(value) : '';

  return (
    <View style={[styles.row, { gap: spacing.md, paddingVertical: spacing.sm }]}>
      <Icon name={value ? 'location' : 'location-outline'} size={22} tone={value ? 'primary' : 'tertiary'} />
      <View style={styles.flex}>
        <Text variant="footnote" tone="secondary">
          {label}
        </Text>
        <Text variant="subhead" weight={value ? 'medium' : 'regular'} tone={value ? 'default' : 'secondary'} selectable={!!value} testID={`${testID}-value`}>
          {value ? coordinates : t('planning.gps.none')}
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
        accessibilityLabel={
          value ? t('planning.gps.changeLabel', { label, coordinates }) : t('planning.gps.chooseLabel', { label })
        }
        testID={`${testID}-button`}
      />
      <PointChooser
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={label}
        value={value}
        placeText={placeText}
        around={around}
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
