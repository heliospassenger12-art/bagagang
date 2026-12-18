import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import type { Place } from '@/domain/places';
import { Icon, useTheme } from '@/ui';

import { KIND_ICONS } from './discoverDisplay';
import { usePlacePhoto } from './usePlacePhoto';

/**
 * Miniature d'un lieu : sa photo Wikimedia Commons si elle existe (crédit sur la fiche du lieu),
 * sinon l'icône de son type. Image qui ne charge pas (pas de réseau) : l'icône revient.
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
        <Image
          source={{ uri: photo.url }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailedUrl(photo.url)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Icon name={KIND_ICONS[place.kind]} size={Math.round(size / 2)} tone="primary" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
