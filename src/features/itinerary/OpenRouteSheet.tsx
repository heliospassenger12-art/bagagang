import { useState } from 'react';
import { View } from 'react-native';

import {
  appleMapsRouteUrl,
  googleMapsRouteUrl,
  routeStops,
  suggestedTravelMode,
  type GeoPoint,
  type TravelMode,
} from '@/domain/itinerary';
import { t, tn } from '@/i18n';
import { Sheet, Text, useTheme } from '@/ui';

import { MapAppButtons } from './MapAppButtons';
import { TravelModeControl } from './TravelModeControl';

export interface OpenRouteSheetProps {
  visible: boolean;
  onClose: () => void;
  /** « Ouvrir la journée » ou « Ouvrir le parcours ». */
  title: string;
  /** Lieux placés, dans l'ordre des heures (uniquement ceux que l'identité affichée voit). */
  path: readonly GeoPoint[];
  /** Longueur du tracé : sert à proposer « à pied » ou « en voiture ». */
  totalMeters: number;
}

/**
 * « Ouvrir la journée dans Google Maps / Plans » : un seul lien qui passe par tous les lieux
 * placés, dans l'ordre. Le lien ne contient que des coordonnées (ni titres, ni noms).
 */
export function OpenRouteSheet({ visible, onClose, title, path, totalMeters }: OpenRouteSheetProps) {
  const { spacing } = useTheme();
  const [mode, setMode] = useState<TravelMode>('walking');
  // À chaque ouverture : à pied pour une balade, en voiture pour un long parcours.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setMode(suggestedTravelMode(totalMeters));
  }

  const stops = routeStops(path);
  const enough = stops.points.length >= 2;

  return (
    <Sheet visible={visible} onClose={onClose} title={title} testID="open-route-sheet">
      <View style={{ gap: spacing.lg }}>
        {enough ? (
          <>
            <View style={{ gap: spacing.xs }}>
              <Text variant="body" testID="open-route-stops">
                {tn('itinerary.links.dayStops', stops.points.length)}
              </Text>
              {stops.truncated ? (
                <Text variant="footnote" tone="secondary">
                  {t('itinerary.links.truncated')}
                </Text>
              ) : null}
            </View>
            <TravelModeControl value={mode} onChange={setMode} testID="open-route-mode" />
            {/* Google Maps d'abord : il comprend les lieux intermédiaires sur tous les téléphones. */}
            <MapAppButtons
              appleUrl={appleMapsRouteUrl(path, mode)}
              googleUrl={googleMapsRouteUrl(path, mode)}
              primary="google"
              onOpened={onClose}
              testID="open-route"
            />
            {stops.points.length > 2 ? (
              <Text variant="footnote" tone="secondary">
                {t('itinerary.links.appleNote')}
              </Text>
            ) : null}
          </>
        ) : (
          <Text variant="body" tone="secondary" testID="open-route-need-two">
            {t('itinerary.links.needTwo')}
          </Text>
        )}
      </View>
    </Sheet>
  );
}
