import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ChatMessage } from '@/domain/types';
import { t } from '@/i18n';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { Icon, Text, useTheme } from '@/ui';

import { formatDuration, mediaBox } from './chatModel';

export interface MediaThumbnailProps {
  message: ChatMessage;
  senderName: string;
  /** Média envoyé par l'identité affichée (« Votre photo » plutôt que « Photo de Vous »). */
  mine: boolean;
  /** Largeur maximale de la vignette (70 % de l'écran). */
  maxWidth: number;
  onPress: () => void;
  onLongPress: () => void;
}

const MAX_HEIGHT = 320;

/**
 * Vignette d'une photo ou d'une vidéo dans une bulle, aux proportions du
 * média. Une vidéo montre son image d'aperçu, un triangle « lecture » et sa durée.
 */
export function MediaThumbnail({ message, senderName, mine, maxWidth, onPress, onLongPress }: MediaThumbnailProps) {
  const { colors, radius, spacing } = useTheme();
  const isVideo = message.kind === 'video';
  const box = mediaBox(message.mediaWidth, message.mediaHeight, maxWidth, MAX_HEIGHT);
  // Photo : le fichier lui-même. Vidéo : son image d'aperçu (absente dans un navigateur).
  const uri = useLocalFileUri(isVideo ? message.mediaThumbnailFile : message.mediaFile);
  const duration = formatDuration(message.durationMs);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      accessibilityRole="imagebutton"
      accessibilityLabel={
        mine
          ? t(isVideo ? 'chat.bubble.videoMine' : 'chat.bubble.photoMine')
          : t(isVideo ? 'chat.bubble.videoFrom' : 'chat.bubble.photoFrom', { name: senderName })
      }
      testID={isVideo ? 'chat-media-video' : 'chat-media-photo'}
      style={[styles.frame, box, { borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <Icon name={isVideo ? 'videocam-outline' : 'image-outline'} size={32} tone="tertiary" />
      )}
      {isVideo ? (
        <>
          <View style={[styles.play, { backgroundColor: colors.overlay }]}>
            <Icon name="play" size={26} color={colors.onMedia} style={styles.playGlyph} />
          </View>
          {duration ? (
            <View
              style={[
                styles.duration,
                { backgroundColor: colors.overlay, borderRadius: radius.sm, paddingHorizontal: spacing.xs + 2 },
              ]}>
              <Text variant="caption" tone="inverse" weight="semibold">
                {duration}
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  // Le triangle paraît décentré dans un rond : on le pousse d'un cheveu vers la droite.
  playGlyph: { marginLeft: 3 },
  duration: { position: 'absolute', left: 8, bottom: 8, paddingVertical: 2 },
});
