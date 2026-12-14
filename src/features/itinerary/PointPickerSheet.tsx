import { useState } from 'react';
import { View } from 'react-native';

import { formatCoordinates, regionForPoints, type GeoPoint } from '@/domain/itinerary';
import { t } from '@/i18n';
import { Button, Sheet, Text, useTheme } from '@/ui';

import { POINT_PICKER_MAP, PointPickerMap } from './PointPickerMap';

export interface PointPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Point déjà choisi (l'épingle y est posée à l'ouverture). */
  initial: GeoPoint | null;
  /** Sans point choisi : endroit sur lequel ouvrir la carte (un autre lieu du voyage). */
  around: GeoPoint | null;
  onConfirm: (point: GeoPoint) => void;
  /** Navigateur : passer à la saisie de coordonnées. */
  onTypeInstead: () => void;
}

/**
 * « Placer sur la carte » : on touche la carte, on ajuste l'épingle en la faisant glisser, puis
 * on valide. Dans un navigateur, la feuille explique que la carte n'existe que sur le téléphone.
 */
export function PointPickerSheet({ visible, onClose, title, initial, around, onConfirm, onTypeInstead }: PointPickerSheetProps) {
  const { spacing } = useTheme();
  const [draft, setDraft] = useState<GeoPoint | null>(initial);
  // À chaque ouverture, l'épingle repart du point enregistré.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(initial);
  }

  const center = initial ?? around;
  // Autour d'un point déjà choisi : vue de quartier ; autour d'un autre lieu du voyage : vue de ville.
  const region = center ? regionForPoints([center], { minDelta: initial ? 0.012 : 0.08 }) : null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        POINT_PICKER_MAP ? (
          <Button
            title={t('itinerary.picker.confirm')}
            icon="checkmark"
            onPress={() => {
              if (draft) onConfirm(draft);
            }}
            disabled={!draft}
            fullWidth
            size="lg"
            testID="point-picker-confirm"
          />
        ) : (
          <Button
            title={t('itinerary.point.typeCoordinates')}
            icon="keypad-outline"
            onPress={onTypeInstead}
            fullWidth
            size="lg"
            testID="point-picker-type-instead"
          />
        )
      }
      testID="point-picker-sheet">
      <View style={{ gap: spacing.md }}>
        {POINT_PICKER_MAP ? (
          <Text variant="footnote" tone="secondary">
            {t('itinerary.picker.instructions')}
          </Text>
        ) : null}
        <PointPickerMap value={draft} onChange={setDraft} initialRegion={region} height={320} />
        {POINT_PICKER_MAP ? (
          <Text variant="subhead" tone={draft ? 'default' : 'secondary'} selectable testID="point-picker-value">
            {draft ? t('itinerary.picker.chosen', { coordinates: formatCoordinates(draft) }) : t('itinerary.picker.none')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
