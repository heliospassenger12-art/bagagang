import { Image } from 'expo-image';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import type { MediaItem, Montage } from '@/domain/types';
import { previewFile } from '@/features/albums/albumModel';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { uriFor } from '@/services/files';
import { Icon, useTheme } from '@/ui';

export interface MontageThumbnailProps {
  montage: Pick<Montage, 'id' | 'resultFile' | 'resultThumbnailFile'>;
  /** Premier média de la sélection que l'identité affichée a le droit de voir (jamais un autre). */
  cover?: Pick<MediaItem, 'kind' | 'file' | 'thumbnailFile'>;
  /** Largeur en points, ou `'100%'` pour remplir la carte qui la contient. */
  width: DimensionValue;
  height: number;
  /** Coins droits (la vignette est collée au bord d'une carte qui arrondit déjà ses coins). */
  square?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Vignette d'un montage : l'image de la vidéo terminée si elle existe, sinon le premier média
 * visible de la sélection, sinon une icône. Un rond « lecture » signale une vidéo terminée.
 */
export function MontageThumbnail({ montage, cover, width, height, square = false, style }: MontageThumbnailProps) {
  useFilesArrival();
  const { colors, radius } = useTheme();
  const uri = uriFor(montage.resultThumbnailFile) ?? (cover ? uriFor(previewFile(cover)) : null);
  const done = !!montage.resultFile;
  const shortest = typeof width === 'number' ? Math.min(width, height) : height;
  const badge = Math.max(24, Math.min(44, Math.round(shortest * 0.42)));

  return (
    <View
      style={[
        styles.frame,
        { width, height, borderRadius: square ? 0 : radius.md, backgroundColor: colors.surfaceAlt },
        style,
      ]}
      testID={`montage-thumbnail-${montage.id}`}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={`${montage.id}-${uri}`}
          transition={120}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Icon name={done ? 'videocam' : 'film-outline'} size={Math.round(badge * 0.9)} tone="tertiary" />
      )}
      {done && uri ? (
        <View
          style={[styles.play, { width: badge, height: badge, borderRadius: badge / 2, backgroundColor: colors.overlay }]}>
          <Icon name="play" size={Math.round(badge * 0.5)} color={colors.onMedia} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
});
