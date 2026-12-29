import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { SocialFormat } from '@/domain/social';
import type { MediaItem } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import { Icon, motion, Text, useTheme } from '@/ui';

/** Hauteur maximale de l'aperçu : un 9:16 pleine largeur prendrait tout l'écran. */
const MAX_HEIGHT = 340;

export interface FormatPreviewProps {
  media: MediaItem;
  format: SocialFormat;
}

/** Proportion (largeur / hauteur) du média lui-même, bornée pour rester lisible à l'écran. */
function naturalRatio(media: Pick<MediaItem, 'width' | 'height'>): number {
  if (media.width <= 0 || media.height <= 0) return 1;
  return Math.min(2, Math.max(0.5, media.width / media.height));
}

/**
 * Grand aperçu du média dans un cadre à la proportion choisie. L'image remplit
 * le cadre en restant centrée (`cover`) : c'est exactement le recadrage centré
 * que produira `prepareForShare`. En « Original » et pour une vidéo, on montre
 * le média entier.
 */
export function FormatPreview({ media, format }: FormatPreviewProps) {
  useFilesArrival();
  const { colors, spacing, radius } = useTheme();
  const [available, setAvailable] = useState(0);

  const isVideo = media.kind === 'video';
  // Les vidéos ne sont jamais recadrées : le cadre garde leur proportion.
  const cropped = !isVideo && format.ratio !== null;
  const ratio = cropped && format.ratio ? format.ratio : naturalRatio(media);
  const targetWidth = Math.min(available, MAX_HEIGHT * ratio);
  const targetHeight = ratio > 0 ? targetWidth / ratio : 0;

  // Le cadre glisse d'une proportion à l'autre au lieu de sauter.
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  useEffect(() => {
    if (targetWidth <= 0) return;
    // Première mesure : on pose le cadre directement, sans animation depuis zéro.
    const animate = width.get() > 0;
    const config = { duration: motion.slow, easing: motion.easeOut };
    width.set(animate ? withTiming(targetWidth, config) : targetWidth);
    height.set(animate ? withTiming(targetHeight, config) : targetHeight);
  }, [targetWidth, targetHeight, width, height]);
  const frameStyle = useAnimatedStyle(() => ({ width: width.get(), height: height.get() }));

  const uri = uriFor(isVideo ? media.thumbnailFile : media.file);
  // Adresse dont le chargement a échoué (fichier absent de cet appareil) : on affiche « Aperçu indisponible ».
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = !!uri && failedUri !== uri;
  const note = isVideo
    ? t('share.format.previewVideo')
    : cropped
      ? t('share.format.previewCropped')
      : t('share.format.previewOriginal');

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        onLayout={(event) => setAvailable(Math.floor(event.nativeEvent.layout.width))}
        style={[styles.stage, { minHeight: MAX_HEIGHT, borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}>
        <Animated.View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('share.format.previewA11y', { label: format.label })}
          testID="share-preview"
          style={[styles.frame, { borderRadius: radius.md, backgroundColor: colors.border }, frameStyle]}>
          {showImage ? (
            <Image
              source={{ uri }}
              contentFit={cropped ? 'cover' : 'contain'}
              cachePolicy="memory-disk"
              transition={120}
              onError={() => setFailedUri(uri)}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={[StyleSheet.absoluteFill, styles.center, { gap: spacing.xs }]}>
              <Icon name={isVideo ? 'videocam' : 'image-outline'} size={32} tone="tertiary" />
              <Text variant="caption" tone="secondary">
                {t('share.format.previewMissing')}
              </Text>
            </View>
          )}
          <View
            style={[
              styles.tag,
              { backgroundColor: colors.overlay, top: spacing.sm, left: spacing.sm, gap: spacing.xs, borderRadius: radius.pill },
            ]}>
            {isVideo ? <Icon name="play" size={12} color={colors.onMedia} /> : null}
            <Text variant="caption" weight="semibold" tone="inverse">
              {isVideo ? t('share.format.video') : format.label}
            </Text>
          </View>
        </Animated.View>
      </View>
      <Text variant="footnote" tone="secondary" align="center" testID="share-preview-note">
        {note}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  frame: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  tag: { position: 'absolute', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4 },
});
