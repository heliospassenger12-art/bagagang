import { useState } from 'react';
import { View } from 'react-native';

import { regionForPoints, samePoint, type GeoPoint } from '@/domain/itinerary';
import { Notice } from '@/features/share/Notice';
import { t } from '@/i18n';
import type { AddressAnswer } from '@/services/addressSearch';
import { Button, Sheet, Text, useTheme } from '@/ui';

import { MAP_FIRST, POINT_PICKER_MAP, PointPickerMap } from './PointPickerMap';

export interface PointPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Point déjà choisi (l'épingle y est posée à l'ouverture). */
  initial: GeoPoint | null;
  /** Sans point choisi : endroit sur lequel ouvrir la carte (un autre lieu du voyage). */
  around: GeoPoint | null;
  /** Adresse ou nom déjà noté : rappelé au-dessus de la carte, où l'on place le point à l'œil. */
  placeText?: string;
  /** Site : l'adresse peut être cherchée (`abroad` : par OpenStreetMap, sinon par l'État). `answer` à `null` : pas encore demandé. */
  address?: { sent: string; abroad?: boolean; answer: AddressAnswer | 'searching' | null; onSearch: () => void } | null;
  onConfirm: (point: GeoPoint, source: 'map' | 'address') => void;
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
 * « Placer sur la carte » : on touche la carte (la Terre en 3D), on touche ailleurs pour ajuster, puis on
 * valide. L'adresse notée est rappelée au-dessus. En France, sur le site, elle peut être cherchée (`address`) : l'épingle
 * se pose dessus, et la feuille dit ce qui a été trouvé et où l'adresse est partie. Sinon elle n'est envoyée nulle part.
 * Hors ligne, la carte s'ouvre quand même (des rues déjà vues peuvent rester en mémoire), avec une
 * note et deux autres moyens qui marchent sans réseau : la position GPS et la saisie de coordonnées.
 */
export function PointPickerSheet({
  visible,
  onClose,
  title,
  initial,
  around,
  placeText = '',
  address = null,
  onConfirm,
  onTypeInstead,
  offline = false,
  onUseMyPosition,
  onClosed,
}: PointPickerSheetProps) {
  const { spacing } = useTheme();
  const offlineMap = POINT_PICKER_MAP && offline;
  const [draft, setDraft] = useState<GeoPoint | null>(initial);
  /** La personne a posé l'épingle avant la réponse : on ne la lui déplace pas. */
  const [early, setEarly] = useState(false);
  // À chaque ouverture, l'épingle repart du point enregistré.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(initial);
      setEarly(false);
    }
  }

  const answer = address?.answer ?? null;
  const found = typeof answer === 'object' && !early ? answer : null;
  // L'adresse trouvée passe devant le point d'avant, jusqu'à ce qu'on touche la carte.
  const moved = !samePoint(draft, initial);
  const point = found && !moved ? found.point : draft;
  const center = found?.point ?? initial ?? around;
  // Autour d'un point précis : vue de quartier ; autour d'un autre lieu du voyage : vue de ville.
  const region = center ? regionForPoints([center], { minDelta: found || initial ? 0.012 : 0.08 }) : null;
  const place = placeText.trim();
  const instructions =
    answer === 'searching'
      ? t('itinerary.picker.searching', { place: address?.sent ?? place })
      : found && !moved
        ? t(found.exact ? 'itinerary.picker.found' : 'itinerary.picker.foundStreet', { place: found.label })
        : answer === 'none'
          ? t('itinerary.picker.notFound', { place: address?.sent ?? place })
          : answer === 'down'
            ? t('itinerary.picker.searchDown')
            : place
              ? t('itinerary.picker.instructionsFor', { place })
              : t('itinerary.picker.instructions');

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
              if (point) onConfirm(point, point === found?.point ? 'address' : 'map');
            }}
            disabled={!point}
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
          <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite" testID="point-picker-instructions">
            {instructions}
          </Text>
        ) : null}
        {address && answer === null ? (
          <View style={{ gap: spacing.xs, alignItems: 'flex-start' }}>
            <Button title={t('itinerary.point.searchAddress')} icon="search-outline" variant="tonal" size="sm" onPress={address.onSearch} testID="point-picker-search" />
            <Text variant="caption" tone="tertiary">
              {t(address.abroad ? 'itinerary.point.toOsm' : 'itinerary.point.toState')}
            </Text>
          </View>
        ) : null}
        {/* Hors ligne, la carte rétrécit pour laisser la place à la note et aux deux autres moyens. */}
        <PointPickerMap
          value={point}
          onChange={(next) => {
            if (answer === 'searching') setEarly(true);
            setDraft(next);
          }}
          initialRegion={region}
          about={found?.label}
          height={offlineMap ? 220 : 320}
        />
        {POINT_PICKER_MAP ? (
          <Text variant="subhead" tone={point ? 'default' : 'secondary'} testID="point-picker-value">
            {t(point ? 'itinerary.picker.chosen' : 'itinerary.picker.none')}
          </Text>
        ) : null}
        {MAP_FIRST && !offlineMap ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {onUseMyPosition ? (
              <Button title={t('itinerary.picker.myPosition')} icon="locate-outline" variant="tonal" size="sm" onPress={onUseMyPosition} testID="point-picker-position" />
            ) : null}
            <Button title={t('itinerary.picker.typeInstead')} variant="ghost" size="sm" onPress={onTypeInstead} testID="point-picker-type" />
          </View>
        ) : null}
        <Text variant="caption" tone="tertiary">
          {t(answer === null ? 'itinerary.picker.privacy' : address?.abroad ? 'itinerary.picker.privacyOsm' : 'itinerary.picker.privacySent')}
        </Text>
      </View>
    </Sheet>
  );
}
