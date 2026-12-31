import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { MediaItem } from '@/domain/types';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';

import { ViewerMissing } from './ViewerMissing';

export interface ViewerPhotoPageProps {
  media: MediaItem;
  /** Prénom de l'auteur ; absent : c'est moi. */
  authorName?: string;
  width: number;
  height: number;
  /** Le défilement s'est arrêté sur cette page (sert à annuler le zoom une fois la photo quittée). */
  settled: boolean;
  /** Un toucher sur la photo affiche ou masque les barres. */
  onToggleBars: () => void;
}

/** Une page de la visionneuse : la photo entière, ajustée à l'écran. */
export const ViewerPhotoPage = memo(function ViewerPhotoPage({
  media,
  authorName,
  width,
  height,
  settled,
  onToggleBars,
}: ViewerPhotoPageProps) {
  const uri = useLocalFileUri(media.file);
  const size = { width, height };

  // Quand on a quitté cette photo (elle n'est plus à l'écran), on change `zoomKey` : la zone de zoom
  // est recréée et la photo retrouve sa taille normale pour la prochaine fois.
  const [wasSettled, setWasSettled] = useState(settled);
  const [zoomKey, setZoomKey] = useState(0);
  if (settled !== wasSettled) {
    setWasSettled(settled);
    if (!settled) setZoomKey((key) => key + 1);
  }

  const photo = (
    <Pressable
      onPress={onToggleBars}
      accessibilityRole="imagebutton"
      accessibilityLabel={t('albums.viewer.toggleBars')}
      style={size}
      testID={`viewer-photo-${media.id}`}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={media.id}
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <ViewerMissing media={media} authorName={authorName} />
      )}
    </Pressable>
  );

  // Zoom à deux doigts : c'est le zoom natif des listes défilantes d'iOS (rien à installer).
  // Android et le navigateur n'ont pas d'équivalent aussi simple : la photo y reste ajustée à l'écran.
  if (Platform.OS !== 'ios') return <View style={size}>{photo}</View>;

  return (
    <ScrollView
      key={zoomKey}
      style={size}
      contentContainerStyle={size}
      maximumZoomScale={3}
      minimumZoomScale={1}
      bouncesZoom
      centerContent
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}>
      {photo}
    </ScrollView>
  );
});
