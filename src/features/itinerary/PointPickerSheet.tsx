import { useState } from 'react';
import { View } from 'react-native';

import { formatCoordinates, regionForPoints, type GeoPoint } from '@/domain/itinerary';
import { Notice } from '@/features/share/Notice';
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
  /** Navigateur, ou hors ligne : passer à la saisie de coordonnées. */
  onTypeInstead: () => void;
  /** Téléphone hors ligne à l'ouverture : le fond de carte peut manquer, on le dit et on propose d'autres moyens. */
  offline?: boolean;
  /** Hors ligne : utiliser la position GPS (elle marche sans réseau). */
  onUseMyPosition?: () => void;
  /** Feuille complètement refermée (pour enchaîner sur une autre feuille : iOS n'en ouvre pas deux à la fois). */
  onClosed?: () => void;
}

/**
 * « Placer sur la carte » : on touche la carte, on ajuste l'épingle en la faisant glisser, puis
 * on valide. Dans un navigateur, la feuille explique que la carte n'existe que sur le téléphone.
 * Hors ligne, la carte s'ouvre quand même (des rues déjà vues peuvent rester en mémoire), avec une
 * note et deux autres moyens qui marchent sans réseau : la position GPS et la saisie de coordonnées.
 */
export function PointPickerSheet({
  visible,
  onClose,
  title,
  initial,
  around,
  onConfirm,
  onTypeInstead,
  offline = false,
  onUseMyPosition,
  onClosed,
}: PointPickerSheetProps) {
  const { spacing } = useTheme();
  // La note hors ligne ne concerne que la vraie carte (dans un navigateur, il n'y en a pas).
  const offlineMap = POINT_PICKER_MAP && offline;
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
      onClosed={onClosed}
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
        {offlineMap ? (
          <View style={{ gap: spacing.sm }}>
            <Notice
              icon="cloud-offline-outline"
              tone="warning"
              lines={[t('itinerary.picker.offlineNote')]}
              testID="point-picker-offline-note"
            />
            {onUseMyPosition ? (
              <Button
                title={t('itinerary.point.myPosition')}
                icon="locate-outline"
                variant="secondary"
                onPress={onUseMyPosition}
                fullWidth
                testID="point-picker-offline-position"
              />
            ) : null}
            <Button
              title={t('itinerary.point.typeCoordinates')}
              icon="keypad-outline"
              variant="secondary"
              onPress={onTypeInstead}
              fullWidth
              testID="point-picker-offline-type"
            />
          </View>
        ) : null}
        {POINT_PICKER_MAP ? (
          <Text variant="footnote" tone="secondary">
            {t('itinerary.picker.instructions')}
          </Text>
        ) : null}
        {/* Hors ligne, la carte rétrécit pour laisser la place à la note et aux deux autres moyens. */}
        <PointPickerMap value={draft} onChange={setDraft} initialRegion={region} height={offlineMap ? 220 : 320} />
        {POINT_PICKER_MAP ? (
          <Text variant="subhead" tone={draft ? 'default' : 'secondary'} selectable testID="point-picker-value">
            {draft ? t('itinerary.picker.chosen', { coordinates: formatCoordinates(draft) }) : t('itinerary.picker.none')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
