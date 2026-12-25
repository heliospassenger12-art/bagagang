import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { decodeCommonsPhoto, thumbUrl } from '@/domain/placePhotos';
import { Icon, useTheme, RemoteImage } from '@/ui';

/** Petite photo devant « Les tops » (créditée dans « Les tops », Auteurs des photos). Sans réseau : l'icône. */
export function TopsThumb() {
  const { radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const cover = TOP_COVERS.beach.photo;
  const photo = cover ? decodeCommonsPhoto(cover) : null;
  if (!photo || failed) return <Icon name="trophy-outline" tone="primary" />;
  return (
    <RemoteImage
      source={{ uri: thumbUrl(photo) }}
      style={[styles.image, { borderRadius: radius.sm }]}
      resizeMode="cover"
      onError={() => setFailed(true)}
      accessibilityIgnoresInvertColors
      testID="tops-thumb"
    />
  );
}

const styles = StyleSheet.create({ image: { width: 34, height: 34, marginHorizontal: -6 } });
