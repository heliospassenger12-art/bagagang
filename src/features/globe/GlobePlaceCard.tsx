import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { FillTown } from '@/domain/globeFill';
import { photoCredit } from '@/domain/placePhotos';
import { shortPlaceName } from '@/domain/placeNames';
import type { Place } from '@/domain/places';
import { kindLabel } from '@/features/discover/discoverDisplay';
import { EscaleStars } from '@/features/discover/EscaleStars';
import { PlaceThumb } from '@/features/discover/PlaceThumb';
import { usePlaceLinks } from '@/features/discover/usePlaceLinks';
import { usePlacePhoto } from '@/features/discover/usePlacePhoto';
import { t } from '@/i18n';
import { fillDetails, townBeside } from '@/services/globeFill';
import { openOfficialLink } from '@/services/officialLinks';
import { townTextAt } from '@/services/towns';
import { Button, IconButton, Text, useTheme, useToast } from '@/ui';

import { cityOfPlace } from './globeData';

interface GlobePlaceCardProps {
  place: Place;
  fly: ReactNode;
  close: ReactNode;
  onCreateTrip: (destination: string) => void;
  createLabel: string;
  picking: boolean;
  cityText: (name: string) => string;
}

/** Ce que les fichiers du site savent de plus sur ce lieu, et la ville à côté de laquelle il est. */
function useDetails(place: Place): { place: Place; town: FillTown | null } {
  const [found, setFound] = useState<{ id: string; place: Place; town: FillTown | null } | null>(null);
  useEffect(() => {
    let here = true;
    Promise.all([place.city ? place : fillDetails(place), place.city ? null : townBeside(place)]).then(
      ([full, town]) => {
        if (here) setFound({ id: place.id, place: full, town });
      },
      // Sans réseau, l'épingle a déjà son nom et son genre.
      () => undefined,
    );
    return () => {
      here = false;
    };
  }, [place]);
  return found?.id === place.id ? found : { place, town: null };
}

/** La fiche d'un lieu touché sur le globe : sa photo et son auteur, où il est, son site, et le voyage que l'on peut y créer. */
export function GlobePlaceCard({ place: touched, fly, close, onCreateTrip, createLabel, picking, cityText }: GlobePlaceCardProps) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { place, town } = useDetails(touched);
  const photo = usePlacePhoto(place);
  const { site } = usePlaceLinks(place);
  const city = cityOfPlace(place);
  const beside = city?.name ?? (town ? shortPlaceName(town.name) : null);
  const facts = [place.hours, place.address].filter(Boolean).join(' · ');
  const create = () => {
    if (city) onCreateTrip(cityText(city.name));
    else if (town) void townTextAt(town.name, town).then(onCreateTrip, () => onCreateTrip(town.name));
  };
  const openSite = async () => {
    if (site && !(await openOfficialLink(site))) toast.show(t('tops.cannotOpen'), { tone: 'danger' });
  };
  return (
    <>
      <View style={[styles.row, { gap: spacing.md }]}>
        <PlaceThumb place={place} size={72} />
        <View style={styles.flex}>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {kindLabel(place.kind, place.topKind, place.name)}
            {beside ? ` · ${beside}` : ''}
          </Text>
          <Text variant="headline" numberOfLines={2}>
            {place.name}
          </Text>
          {place.fame || place.city ? <EscaleStars place={place} /> : null}
        </View>
        {fly}
        {close}
      </View>
      {place.description || facts ? (
        <Text variant="footnote" tone="secondary" numberOfLines={3}>
          {place.description || facts}
        </Text>
      ) : null}
      {beside || site ? (
        <View style={[styles.row, { gap: spacing.sm }]}>
          {beside ? <Button title={createLabel} size="sm" variant={picking ? 'primary' : 'secondary'} onPress={create} style={styles.flex} testID="globe-create-trip" /> : null}
          {site ? <IconButton icon="globe-outline" onPress={() => void openSite()} accessibilityLabel={t('globe.site', { name: place.name })} testID="globe-place-site" /> : null}
        </View>
      ) : null}
      {photo && !photo.illustration ? (
        <Text variant="caption" tone="tertiary" numberOfLines={1} testID="globe-place-credit">
          {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
