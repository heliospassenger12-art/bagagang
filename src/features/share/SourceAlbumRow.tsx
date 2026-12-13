import { StyleSheet, View } from 'react-native';

import type { Album, User } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, Text, useTheme, VisibilityBadge } from '@/ui';

export interface SourceAlbumRowProps {
  album: Album;
  /** Propriétaire de l'album, à passer seulement si ce n'est PAS l'identité affichée. */
  owner: User | undefined;
}

/**
 * Rappel de l'album d'origine et de son état privé / partagé (lecture seule :
 * le partage d'un album se règle dans l'album, pas ici).
 */
export function SourceAlbumRow({ album, owner }: SourceAlbumRowProps) {
  const { spacing } = useTheme();

  return (
    <View style={{ gap: spacing.xs }} testID={`share-source-${album.id}`}>
      <View style={[styles.row, { gap: spacing.sm }]}>
        <Icon name="images-outline" size={20} tone="secondary" />
        <View style={styles.texts}>
          <Text variant="subhead" weight="semibold" numberOfLines={1}>
            {t('share.source.album', { name: album.name })}
          </Text>
          {owner ? (
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {t('share.source.ownedBy', { name: owner.name })}
            </Text>
          ) : null}
        </View>
        <VisibilityBadge
          visibility={album.visibility}
          sharedWithCount={album.sharedWith.length}
          editable={false}
          testID={`share-source-badge-${album.visibility}`}
        />
      </View>
      {album.visibility === 'private' ? (
        <Text variant="caption" tone="secondary">
          {t('share.source.privateHint')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1 },
});
