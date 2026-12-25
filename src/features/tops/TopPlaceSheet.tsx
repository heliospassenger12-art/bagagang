import { useState } from 'react';
import { Image, Platform, StyleSheet, View } from 'react-native';

import { appleMapsPlaceUrl, googleMapsPlaceUrl } from '@/domain/itinerary';
import { photoCredit } from '@/domain/placePhotos';
import { WORLD_SCOPE, type TopKind, type TopPlace } from '@/domain/tops';
import { usePlacePhoto } from '@/features/discover/usePlacePhoto';
import { t } from '@/i18n';
import { openOfficialLink } from '@/services/officialLinks';
import { openMapLink } from '@/services/places';
import { Button, Sheet, Text, useTheme, useToast } from '@/ui';

import { placeWhere } from './topNames';

export interface TopPlaceSheetProps {
  place: TopPlace | null;
  kind: TopKind;
  visible: boolean;
  onClose: () => void;
  onClosed: () => void;
  onCreateTrip: (place: TopPlace) => void;
}

/** Un lieu d'un top : sa photo (créditée), la carte, l'article, et « Créer un voyage ici ». */
export function TopPlaceSheet({ place, kind, visible, onClose, onClosed, onCreateTrip }: TopPlaceSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  // Photo demandée seulement quand la feuille s'ouvre : la liste n'en charge aucune.
  const photo = usePlacePhoto(
    place && visible && place.hasPhoto ? { id: `top-${place.id}`, source: 'catalog', wikidata: place.id } : null,
  );
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const openMap = async () => {
    if (!place?.point) return;
    const url = Platform.OS === 'ios' ? appleMapsPlaceUrl(place.point, place.name) : googleMapsPlaceUrl(place.point);
    if (!(await openMapLink(url))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };
  const openArticle = async (url: string) => {
    if (!(await openOfficialLink(url))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };

  return (
    <Sheet visible={visible} onClose={onClose} onClosed={onClosed} title={place?.name ?? ''} scroll testID="top-place">
      {place ? (
        <View style={{ gap: spacing.md }}>
          <Text tone="secondary">{placeWhere(place, WORLD_SCOPE)}</Text>
          {photo && failedUrl !== photo.url ? (
            <View style={{ gap: spacing.xs }}>
              <Image
                source={{ uri: photo.url }}
                style={[styles.photo, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
                resizeMode="cover"
                onError={() => setFailedUrl(photo.url)}
                accessibilityLabel={t('inspiration.photoA11y', { name: place.name })}
                accessibilityIgnoresInvertColors
                testID="top-photo"
              />
              <Text variant="caption" tone="tertiary">
                {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
              </Text>
            </View>
          ) : null}
          <Button title={t('tops.createTrip')} icon="airplane-outline" onPress={() => onCreateTrip(place)} fullWidth testID="top-create-trip" />
          {place.point ? (
            <Button title={t('tops.map')} icon="map-outline" variant="secondary" onPress={() => void openMap()} fullWidth testID="top-map" />
          ) : null}
          {place.articleUrl ? (
            <Button
              title={t('tops.article')}
              icon="book-outline"
              variant="secondary"
              onPress={() => void openArticle(place.articleUrl ?? '')}
              fullWidth
              testID="top-article"
            />
          ) : null}
          {kind !== 'park' ? (
            <Text variant="footnote" tone="secondary">
              {t(kind === 'beach' ? 'tops.infoMissing' : 'tops.infoHike')}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ photo: { width: '100%', height: 200 } });
