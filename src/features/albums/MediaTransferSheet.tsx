import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import type { Album, ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t, tn } from '@/i18n';
import { copyMedia, moveMedia } from '@/services/albums';
import { haptics } from '@/services/haptics';
import { Icon, ListRow, Sheet, Text, useTheme, useToast, VisibilityBadge, visibilityMeta } from '@/ui';

import { ownerText } from './albumText';
import { useTargetAlbums } from './useAlbumData';

export type TransferMode = 'move' | 'copy';

export interface MediaTransferSheetProps {
  ctx: TripContext;
  visible: boolean;
  mode: TransferMode;
  /** Médias à déplacer ou à copier. */
  mediaIds: readonly ID[];
  /** Album de départ (il n'est pas proposé comme destination). */
  sourceAlbumId: ID | undefined;
  onClose: () => void;
  /** Appelé une fois la feuille refermée après un déplacement ou une copie réussis. */
  onDone?: (mode: TransferMode, target: Album) => void;
}

interface Outcome {
  mode: TransferMode;
  target: Album;
  count: number;
}

/**
 * Feuille « Déplacer vers… / Copier dans… » : liste des albums où l'identité
 * affichée peut ajouter des médias. Un refus du service (par ex. « seul
 * l'auteur peut montrer sa photo à plus de personnes ») est expliqué DANS la
 * feuille : un toast serait caché dessous sur iPhone.
 */
export function MediaTransferSheet({
  ctx,
  visible,
  mode,
  mediaIds,
  sourceAlbumId,
  onClose,
  onDone,
}: MediaTransferSheetProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const toast = useToast();
  const { me, usersById } = ctx;
  const targets = useTargetAlbums(ctx, sourceAlbumId);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Résultat gardé jusqu'à la fermeture réelle de la feuille, pour afficher le message ensuite.
  const outcome = useRef<Outcome | null>(null);

  const pick = async (target: Album) => {
    if (busy || mediaIds.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const result =
        mode === 'move'
          ? await moveMedia(mediaIds, target.id, me.id)
          : await copyMedia(mediaIds, target.id, me.id);
      haptics.success();
      outcome.current = { mode, target, count: result.length };
      onClose();
    } catch (failure) {
      haptics.warning();
      setError(
        errorMessage(failure, {
          'needs-author': mode === 'move' ? t('albums.transfer.moveNeedsAuthor') : t('albums.transfer.copyNeedsAuthor'),
          forbidden: t('albums.transfer.forbidden'),
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClosed = () => {
    setError(null);
    const result = outcome.current;
    outcome.current = null;
    if (!result) return;
    toast.show(
      tn(result.mode === 'move' ? 'albums.transfer.moved' : 'albums.transfer.copied', result.count, {
        album: result.target.name,
      }),
      { tone: 'success' },
    );
    onDone?.(result.mode, result.target);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      onClosed={handleClosed}
      title={mode === 'move' ? t('albums.transfer.moveTitle') : t('albums.transfer.copyTitle')}
      scroll
      padded={false}
      testID="media-transfer-sheet">
      <View style={{ paddingBottom: spacing.sm }}>
        {error ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.error,
              {
                backgroundColor: colors.dangerSoft,
                borderRadius: radius.md,
                marginHorizontal: spacing.lg,
                marginBottom: spacing.sm,
                padding: spacing.md,
                gap: spacing.sm,
              },
            ]}
            testID="media-transfer-error">
            <Icon name="alert-circle" size={20} tone="danger" />
            <Text variant="footnote" tone="danger" style={styles.flex}>
              {error}
            </Text>
          </View>
        ) : null}
        {targets.length === 0 ? (
          <Text variant="callout" tone="secondary" align="center" style={{ padding: spacing.xl }}>
            {t('albums.transfer.empty')}
          </Text>
        ) : (
          targets.map((album) => (
            <ListRow
              key={album.id}
              title={album.name}
              subtitle={ownerText(album, usersById[album.ownerId], me.id)}
              left={<Icon name="images-outline" size={22} tone="secondary" />}
              // Le badge compte ici : copier vers un album vu par plus de monde élargit le public de la photo.
              right={<VisibilityBadge visibility={album.visibility} sharedWithCount={album.sharedWith.length} />}
              onPress={() => void pick(album)}
              disabled={busy}
              accessibilityLabel={t('albums.transfer.rowA11y', {
                name: album.name,
                visibility: visibilityMeta(theme, album.visibility).label,
              })}
              testID={`media-transfer-target-${album.id}`}
            />
          ))
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  error: { flexDirection: 'row', alignItems: 'flex-start' },
});
