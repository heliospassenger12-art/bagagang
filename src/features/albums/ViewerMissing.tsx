import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { MediaItem } from '@/domain/types';
import { missingFileText, useMissingFile } from '@/features/common/useSharedFiles';
import { Icon, Text, useTheme } from '@/ui';

export interface ViewerMissingProps {
  media: Pick<MediaItem, 'tripId' | 'file' | 'kind'>;
  /** Prénom de l'auteur ; absent : c'est moi. */
  authorName?: string;
}

/** Page de la visionneuse dont le fichier n'est pas (encore) ici : on dit s'il arrive, ou sur quel appareil il est. */
export function ViewerMissing({ media, authorName }: ViewerMissingProps) {
  const { colors } = useTheme();
  const state = useMissingFile(media.tripId, media.file);
  const coming = state === 'opening' || state === 'arriving';
  return (
    <View style={styles.missing} testID={`viewer-missing-${state}`}>
      {coming ? (
        <ActivityIndicator color={colors.onMedia} />
      ) : (
        <Icon name={media.kind === 'video' ? 'videocam-off-outline' : 'image-outline'} size={40} tone="inverse" />
      )}
      {state === 'opening' ? null : (
        <Text variant="callout" tone="inverse" align="center">
          {missingFileText(state, authorName)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
});
