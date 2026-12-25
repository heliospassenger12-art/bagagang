import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { thumbUrl } from '@/domain/placePhotos';
import type { Place } from '@/domain/places';
import { t } from '@/i18n';
import { Icon, RemoteImage, Text, useTheme } from '@/ui';

import { KIND_ICONS } from './discoverDisplay';
import { usePlacePhoto } from './usePlacePhoto';

/**
 * Miniature d'un lieu : sa photo Wikimedia Commons si elle existe (crédit sur la fiche du lieu),
 * sinon l'icône de son type. Image qui ne charge pas (pas de réseau) : l'icône revient.
 * Une ILLUSTRATION (plat typique, pas le lieu lui-même) porte toujours la mention « Illustration ».
 */
export function PlaceThumb({ place, size = 48 }: { place: Place; size?: number }) {
  const { colors, radius } = useTheme();
  const photo = usePlacePhoto(place);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = photo !== null && failedUrl !== photo.url;
  return (
    <View
      style={[styles.box, { width: size, height: size, backgroundColor: colors.primarySoft, borderRadius: radius.md }]}
      testID={showPhoto ? 'place-thumb-photo' : 'place-thumb-icon'}>
      {showPhoto ? (
        <RemoteImage
          source={{ uri: size > 100 ? photo.url : thumbUrl(photo) }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailedUrl(photo.url)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Icon name={KIND_ICONS[place.kind]} size={Math.round(size / 2)} tone="primary" />
      )}
      {showPhoto && photo.illustration ? (
        <View
          style={[styles.band, { backgroundColor: colors.inverseSurface }]}
          accessible
          accessibilityLabel={t('discover.place.illustrationA11y', { dish: photo.illustration })}
          testID="place-thumb-illustration">
          <Text variant="caption" style={[styles.bandText, { color: colors.onInverseSurface }]} numberOfLines={1} adjustsFontSizeToFit>
            {t('discover.place.illustration')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  band: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 1, alignItems: 'center', opacity: 0.85 },
  bandText: { fontSize: 9, lineHeight: 12 },
});
