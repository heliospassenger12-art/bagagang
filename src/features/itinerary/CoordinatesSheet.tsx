import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatCoordinates, formatCoordinatesPlain, parseCoordinates, type GeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { Button, Icon, Sheet, Text, TextField, useTheme } from '@/ui';

export interface CoordinatesSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Point déjà choisi : ses coordonnées sont proposées, prêtes à être corrigées. */
  initial: GeoPoint | null;
  onConfirm: (point: GeoPoint) => void;
}

/** Liens raccourcis (« maps.app.goo.gl/… ») : ils ne contiennent pas de coordonnées. */
const SHORT_LINK = /(maps\.app\.goo\.gl|goo\.gl\/maps|maps\.apple\/p\/|apple\.co\/)/i;

/**
 * Saisie ou collage de coordonnées : décimales (« 41.9028, 12.4964 », virgule française
 * acceptée), degrés-minutes-secondes, ou lien copié depuis Plans / Google Maps.
 * Ce qui est compris s'affiche au fur et à mesure, avant de valider.
 */
export function CoordinatesSheet({ visible, onClose, initial, onConfirm }: CoordinatesSheetProps) {
  const { spacing } = useTheme();
  const [text, setText] = useState(initial ? formatCoordinatesPlain(initial) : '');
  // À chaque ouverture, le champ repart du point enregistré.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setText(initial ? formatCoordinatesPlain(initial) : '');
  }

  const typed = text.trim();
  const parsed = parseCoordinates(typed);
  // On ne signale une erreur qu'une fois la saisie assez avancée (pas dès le premier chiffre).
  const problem =
    parsed || typed.length < 6 ? undefined : SHORT_LINK.test(typed) ? t('itinerary.coordinates.shortLink') : t('itinerary.coordinates.invalid');

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('itinerary.coordinates.title')}
      footer={
        <Button
          title={t('itinerary.coordinates.confirm')}
          icon="checkmark"
          onPress={() => {
            if (parsed) onConfirm(parsed);
          }}
          disabled={!parsed}
          fullWidth
          size="lg"
          testID="coordinates-confirm"
        />
      }
      testID="coordinates-sheet">
      <View style={{ gap: spacing.md }}>
        <TextField
          label={t('itinerary.coordinates.label')}
          placeholder={t('itinerary.coordinates.placeholder')}
          value={text}
          onChangeText={setText}
          error={problem}
          helper={t('itinerary.coordinates.helper')}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => {
            if (parsed) onConfirm(parsed);
          }}
          maxLength={600}
          testID="coordinates-input"
        />
        {parsed ? (
          <View style={[styles.row, { gap: spacing.sm }]} accessibilityRole="text" testID="coordinates-understood">
            <Icon name="checkmark-circle" size={20} tone="success" />
            <Text variant="subhead" weight="semibold" tone="success" style={styles.flex}>
              {t('itinerary.coordinates.understood', { coordinates: formatCoordinates(parsed) })}
            </Text>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
