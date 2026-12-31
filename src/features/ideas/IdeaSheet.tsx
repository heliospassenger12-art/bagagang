import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { Idea } from '@/domain/ideas';
import { appleMapsPlaceUrl, googleMapsPlaceUrl } from '@/domain/itinerary';
import { placePhones } from '@/domain/phone';
import { photoCredit } from '@/domain/placePhotos';
import { t } from '@/i18n';
import { PlaceDrawing } from '@/features/discover/PlacePhotoHeader';
import { PlaceLinkButtons } from '@/features/discover/PlaceLinkButtons';
import { usePlacePhoto } from '@/features/discover/usePlacePhoto';
import { DetailRow } from '@/features/planning/DetailRow';
import { hoursLabel } from '@/features/stay/stayDisplay';
import { openOfficialLink } from '@/services/officialLinks';
import { openMapLink } from '@/services/places';
import { Button, RemoteImage, Sheet, Text, useTheme, useToast } from '@/ui';

import { ideaWhere, placeKind, placeWarning } from './ideaDisplay';

export interface IdeaSheetProps {
  idea: Pick<Idea, 'place' | 'country' | 'town'> | null;
  visible: boolean;
  onClose: () => void;
  onClosed: () => void;
  onCreateTrip: () => void;
}

/** L'article français, sinon l'anglais : Wikidata choisit et y mène. */
const articleUrl = (wikidata: string) => `https://www.wikidata.org/wiki/Special:GoToLinkedPage?site=frwiki,enwiki&itemid=${encodeURIComponent(wikidata)}`;

/** Un lieu : sa photo (créditée), sa petite phrase, « Créer un voyage ici », la carte et l'article. */
export function IdeaSheet({ idea, visible, onClose, onClosed, onCreateTrip }: IdeaSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const place = idea?.place ?? null;
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const openMap = async () => {
    if (!place) return;
    const url = Platform.OS === 'ios' ? appleMapsPlaceUrl(place, place.name) : googleMapsPlaceUrl(place);
    if (!(await openMapLink(url))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };
  const openArticle = async (url: string) => {
    if (!(await openOfficialLink(url))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };
  const article = place?.wikidata && /^Q\d+$/.test(place.wikidata) ? articleUrl(place.wikidata) : null;

  return (
    <Sheet visible={visible} onClose={onClose} onClosed={onClosed} title={place?.name ?? ''} scroll testID="idea-place">
      {idea && place ? (
        <View style={{ gap: spacing.md }}>
          <Text tone="secondary">{[placeKind(place), ideaWhere(idea)].filter(Boolean).join(' · ')}</Text>
          {photo && failedUrl !== photo.url ? (
            <View style={{ gap: spacing.xs }}>
              <RemoteImage
                source={{ uri: photo.url }}
                style={[styles.photo, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
                resizeMode="cover"
                onError={() => setFailedUrl(photo.url)}
                accessibilityLabel={t('inspiration.photoA11y', { name: place.name })}
                accessibilityIgnoresInvertColors
                testID="idea-photo"
              />
              <Text variant="caption" tone="tertiary">
                {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
              </Text>
            </View>
          ) : (
            <PlaceDrawing place={place} />
          )}
          {place.address ? <DetailRow icon="location-outline" label={t('discover.place.address')} value={place.address} /> : place.near ? <DetailRow icon="location-outline" label={t('discover.place.address')} value={t('discover.place.near', { address: place.near })} /> : null}
          {place.hours ? <DetailRow icon="time-outline" label={t('discover.place.hours')} value={hoursLabel(place) ?? place.hours} /> : null}
          {place.phone ? <DetailRow icon="call-outline" label={t('discover.place.phone')} value={placePhones(place.phone)} /> : null}
          {place.odd ? <Text>{`${place.odd.charAt(0).toUpperCase()}${place.odd.slice(1)}.`}</Text> : null}
          <Button title={t('ideas.createHere')} icon="airplane-outline" onPress={onCreateTrip} fullWidth testID="idea-create-trip" />
          {idea.town ? (
            <Text variant="footnote" tone="secondary" align="center">
              {t('ideas.createFrom', { town: idea.town })}
            </Text>
          ) : null}
          <PlaceLinkButtons place={place} city={idea.town} />
          <Button title={t('tops.map')} icon="map-outline" variant="secondary" onPress={() => void openMap()} fullWidth testID="idea-map" />
          {article ? <Button title={t('ideas.article')} icon="book-outline" variant="secondary" onPress={() => void openArticle(article)} fullWidth testID="idea-article" /> : null}
          <Text variant="footnote" tone="secondary">
            {place.source === 'osm' ? t('discover.place.indicative') : placeWarning(place)}
          </Text>
          {place.source === 'osm' ? (
            <Text variant="caption" tone="tertiary">
              {t('discover.osm.credit')}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ photo: { width: '100%', height: 220 } });
