import { useState } from 'react';
import { View } from 'react-native';

import {
  appleMapsDirectionsUrl,
  formatCoordinates,
  googleMapsDirectionsUrl,
  type GeoPoint,
  type TravelMode,
} from '@/domain/itinerary';
import { t } from '@/i18n';
import { SegmentedControl, Sheet, Text, useTheme } from '@/ui';

import { MapAppButtons } from './MapAppButtons';
import { TravelModeControl } from './TravelModeControl';

export interface GoTarget {
  key: 'start' | 'end';
  /** « Départ », « Arrivée » (choix affiché quand il y a deux destinations). */
  label: string;
  /** Nom lisible du lieu (ou titre de l'étape). */
  name: string;
  point: GeoPoint;
}

export interface GoThereSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Une destination, ou deux pour un transport (départ et arrivée). Vide : la feuille reste fermée. */
  targets: readonly GoTarget[];
}

/**
 * « Y aller » : ouvre un itinéraire depuis la position actuelle vers le lieu, dans Plans ou
 * Google Maps, à pied, en voiture ou en transports. Rien n'est envoyé par Escale : on ne fait
 * qu'ouvrir un lien dans l'app de cartes.
 */
export function GoThereSheet({ visible, onClose, targets }: GoThereSheetProps) {
  const { spacing } = useTheme();
  const [mode, setMode] = useState<TravelMode>('walking');
  const [targetKey, setTargetKey] = useState<GoTarget['key']>('start');
  // À chaque ouverture, on repart de la première destination.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setTargetKey(targets[0]?.key ?? 'start');
  }

  const target = targets.find((candidate) => candidate.key === targetKey) ?? targets[0];

  return (
    <Sheet visible={visible && !!target} onClose={onClose} title={t('itinerary.links.goThereTitle')} testID="go-there-sheet">
      {target ? (
        <View style={{ gap: spacing.lg }}>
          {targets.length > 1 ? (
            <SegmentedControl
              options={targets.map((candidate) => ({ value: candidate.key, label: candidate.label }))}
              value={target.key}
              onChange={setTargetKey}
              accessibilityLabel={t('itinerary.links.targetLabel')}
              testID="go-there-target"
            />
          ) : null}
          <View style={{ gap: spacing.xs }}>
            <Text variant="headline" numberOfLines={2} testID="go-there-name">
              {target.name}
            </Text>
            <Text variant="footnote" tone="secondary" selectable testID="go-there-coordinates">
              {t('itinerary.links.coordinates', { coordinates: formatCoordinates(target.point) })}
            </Text>
          </View>
          <TravelModeControl value={mode} onChange={setMode} testID="go-there-mode" />
          <MapAppButtons
            appleUrl={appleMapsDirectionsUrl(target.point, mode)}
            googleUrl={googleMapsDirectionsUrl(target.point, mode)}
            onOpened={onClose}
            testID="go-there"
          />
          <Text variant="footnote" tone="secondary">
            {t('itinerary.links.fromHere')}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}
