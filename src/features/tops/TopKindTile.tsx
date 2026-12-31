import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_COVERS } from '@/data/catalog/tops/covers';
import { decodeCommonsPhoto, thumbUrl, type PlacePhoto } from '@/domain/placePhotos';
import { TOP_KINDS, type TopKind } from '@/domain/tops';
import { t } from '@/i18n';
import { FramedTile, Icon, RemoteImage, roundColor, solid } from '@/ui';

import { TOP_ICONS } from './topKinds';

export const COVERS = Object.fromEntries(
  TOP_KINDS.map((kind) => {
    const { photo } = TOP_COVERS[kind];
    return [kind, photo ? decodeCommonsPhoto(photo) : null];
  }),
) as Record<TopKind, PlacePhoto | null>;

/** Hauteur de l'image d'une tuile, deux par ligne. */
export const PICTURE = 112;

/** La photo posée comme une carte postale : un bord blanc, à peine penchée. Sans photo (ou sans réseau), le dessin du genre. */
export function CardPicture({ uri, kind, tilt = 0, children }: { uri: string | undefined; kind: TopKind; tilt?: number; children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  const { fill, ink } = roundColor(TOP_KINDS.indexOf(kind) + 3);
  return (
    <View style={[styles.card, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={[styles.photo, { backgroundColor: fill }]}>
        <Icon name={solid(TOP_ICONS[kind])} size={36} color={ink} />
        {uri && !failed ? <RemoteImage source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors /> : null}
      </View>
      {children}
    </View>
  );
}

/** Penchée d'un côté, puis de l'autre. */
export const tiltOf = (index: number) => (index % 2 === 0 ? -1.5 : 1.5);

/** Une catégorie, en carte postale. `country` : ouvre directement le top de ce pays. `width` : sa taille dans une rangée à faire défiler. */
export function KindTile({ kind, country, width }: { kind: TopKind; country?: string; width?: number }) {
  const cover = COVERS[kind];
  const index = TOP_KINDS.indexOf(kind);
  return (
    <FramedTile
      label={t(`tops.kinds.${kind}`)}
      colors={roundColor(index)}
      width={width}
      previewHeight={PICTURE}
      lines={2}
      onPress={() => router.push(`/tops/${kind}${country ? `?country=${country}` : ''}`)}
      testID={`top-kind-${kind}`}>
      <CardPicture uri={cover ? thumbUrl(cover, 500) : undefined} kind={kind} tilt={tiltOf(index)} />
    </FramedTile>
  );
}

const styles = StyleSheet.create({
  card: { width: '96%', height: '95%', padding: 4, borderRadius: 8, backgroundColor: '#FFFFFF' },
  photo: { flex: 1, borderRadius: 5, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
