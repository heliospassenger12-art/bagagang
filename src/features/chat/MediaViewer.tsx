import { Image } from 'expo-image';
import { Modal, StyleSheet, View } from 'react-native';

import { deviceTimeZone, formatTime } from '@/domain/dates';
import type { ChatMessage } from '@/domain/types';
import { t } from '@/i18n';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { darkColors, IconButton, Text, useBackCloses, useSafeInsets, useTheme } from '@/ui';

import { VideoPane } from './VideoPane';

export interface MediaViewerProps {
  /** Message photo/vidéo à afficher, ou `null` quand la visionneuse est fermée. */
  message: ChatMessage | null;
  senderName: string;
  /** Média envoyé par l'identité affichée (« Votre photo » plutôt que « Photo de Vous »). */
  mine: boolean;
  onClose: () => void;
}

/**
 * Visionneuse plein écran d'une photo ou d'une vidéo du chat. C'est une
 * fenêtre posée par-dessus l'écran (pas une route) : le fil de discussion
 * reste en place derrière. Le fond est toujours sombre, en thème clair comme
 * en thème sombre, pour bien voir l'image.
 */
export function MediaViewer({ message, senderName, mine, onClose }: MediaViewerProps) {
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const uri = useLocalFileUri(message?.mediaFile);
  useBackCloses(!!message, onClose);
  const isVideo = message?.kind === 'video';
  const caption = message ? message.text.trim() : '';

  return (
    <Modal visible={!!message} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.root, { backgroundColor: darkColors.background }]} testID="chat-viewer">
        <View
          style={[
            styles.bar,
            { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },
          ]}>
          <IconButton
            icon="close"
            tone="inverse"
            filled
            onPress={onClose}
            accessibilityLabel={t('chat.viewer.close')}
            testID="chat-viewer-close"
          />
          {message ? (
            <View style={styles.texts}>
              <Text variant="subhead" weight="semibold" tone="inverse" numberOfLines={1}>
                {mine
                  ? t(isVideo ? 'chat.viewer.videoMine' : 'chat.viewer.photoMine')
                  : t(isVideo ? 'chat.viewer.videoBy' : 'chat.viewer.photoBy', { name: senderName })}
              </Text>
              <Text variant="caption" tone="inverse" style={styles.dim}>
                {formatTime(message.createdAt, deviceTimeZone())}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Sans légende, c'est la zone de l'image qui évite la barre du bas de l'iPhone. */}
        <View style={[styles.stage, { paddingBottom: caption ? 0 : insets.bottom }]}>
          {!message ? null : !uri ? (
            <Text variant="callout" tone="inverse">
              {t('chat.bubble.mediaMissing')}
            </Text>
          ) : isVideo ? (
            <VideoPane key={uri} uri={uri} />
          ) : (
            <Image source={{ uri }} style={styles.image} contentFit="contain" accessibilityLabel={t('chat.bubble.photo')} />
          )}
        </View>

        {caption ? (
          <View style={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.lg, paddingTop: spacing.sm }}>
            <Text variant="callout" tone="inverse" align="center">
              {caption}
            </Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1, minWidth: 0 },
  dim: { opacity: 0.7 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  image: { flex: 1, alignSelf: 'stretch' },
});
