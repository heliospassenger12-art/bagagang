import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { canManage, canManageMedia, canMoveMedia, GROUP, type ShareSettings } from '@/domain/permissions';
import type { Album, ID, MediaItem } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { shareItemToChat } from '@/features/common/shareToChat';
import { newMontagePath } from '@/features/montage/montagePaths';
import { t, tn } from '@/i18n';
import { addMediaToAlbum, deleteAlbum, setAlbumShare } from '@/services/albums';
import { haptics } from '@/services/haptics';
import { isFleeting } from '@/services/files';
import { captureWithCamera, deleteImportedMedia, pickFromLibrary } from '@/services/media';
import {
  ActionSheet,
  Button,
  Card,
  confirm,
  EmptyState,
  Fab,
  Icon,
  memoryColors,
  RoundIcon,
  Screen,
  ScreenHeader,
  StickerTop,
  Text,
  useBackCloses,
  useTheme,
  useToast,
  VisibilityPicker,
  type ActionSheetAction,
} from '@/ui';

import { AlbumHeader } from './AlbumHeader';
import { countMedia, dePrefix, selectMedia, toggleId, type MediaSort } from './albumModel';
import { countsText, takenDayText } from './albumText';
import { backToAlbums } from './AlbumUnavailable';
import { importFailureMessage, type ImportSource } from './importMessage';
import { MediaTile } from './MediaTile';
import { MediaTransferSheet, type TransferMode } from './MediaTransferSheet';
import { SelectionBar } from './SelectionBar';
import { useAlbumMedia } from './useAlbumData';
import { useAlbumNote } from './useAlbumNote';
import { useMediaActions } from './useMediaActions';

const COLUMNS = 3;
const GAP = 2;
/** Sur un très grand écran (web), on évite des vignettes géantes. */
const MAX_GRID_WIDTH = 720;

export interface AlbumDetailContentProps {
  ctx: TripContext;
  album: Album;
  /** Prévenu juste avant la suppression de l'album (l'écran va se refermer). */
  onClosing: () => void;
}

/** Contenu d'un album visible : en-tête, grille de vignettes, ajout, sélection multiple et menu. */
export function AlbumDetailContent({ ctx, album, onClosing }: AlbumDetailContentProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const { width: windowWidth } = useWindowDimensions();
  const { saveToPhotos, removeMedia } = useMediaActions(ctx);

  const albumId = album.id;
  const isOwner = canManage(album, me.id);
  const owner = usersById[album.ownerId];

  // --- Médias affichés -----------------------------------------------------
  const allMedia = useAlbumMedia(ctx, album);
  const [sort, setSort] = useState<MediaSort>('newest');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const media = useMemo(
    () => selectMedia(allMedia, { sort, favoritesOnly, userId: me.id }),
    [allMedia, sort, favoritesOnly, me.id],
  );
  const counts = useMemo(() => countMedia(allMedia), [allMedia]);
  const note = useAlbumNote(ctx, album, allMedia);

  // --- Sélection multiple --------------------------------------------------
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ID[]>([]);
  // On ne garde que ce qui est encore affiché (un média a pu être supprimé ou filtré entre-temps).
  const selected = useMemo(() => media.filter((item) => selectedIds.includes(item.id)), [media, selectedIds]);
  const canDeleteSelection = selected.some((item) => canManageMedia(item, album, me.id));
  // Rien de coché : « Déplacer » reste à sa place s'il y a au moins une photo à moi.
  const canMoveSelection =
    selected.length > 0 ? selected.every((item) => canMoveMedia(item, me.id)) : media.some((item) => canMoveMedia(item, me.id));

  const exitSelection = useCallback(() => {
    setSelecting(false);
    setSelectedIds([]);
  }, []);

  // Le retour du téléphone quitte d'abord la sélection, au lieu de fermer l'album.
  useBackCloses(selecting, exitSelection);

  // --- Feuilles et états d'attente -----------------------------------------
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [transfer, setTransfer] = useState<{ open: boolean; mode: TransferMode }>({ open: false, mode: 'copy' });
  // Compteur (et non vrai / faux) : deux imports peuvent se chevaucher.
  const [importing, setImporting] = useState(0);
  const [download, setDownload] = useState<{ done: number; total: number } | null>(null);
  const [savingSelection, setSavingSelection] = useState(false);

  // --- Ouvrir / sélectionner -----------------------------------------------
  const openMedia = useCallback(
    (item: MediaItem) => {
      if (selecting) {
        haptics.selection();
        setSelectedIds((ids) => toggleId(ids, item.id));
        return;
      }
      // La visionneuse reprend le même tri et le même filtre que la grille.
      router.push(`/trip/${tripId}/media/${item.id}?sort=${sort}${favoritesOnly ? '&fav=1' : ''}`);
    },
    [selecting, tripId, sort, favoritesOnly],
  );

  const startSelection = useCallback(
    (item: MediaItem) => {
      if (selecting) return;
      haptics.medium();
      setSelecting(true);
      setSelectedIds([item.id]);
    },
    [selecting],
  );

  // --- Ajouter des photos / vidéos -----------------------------------------
  const runImport = async (source: ImportSource) => {
    setImporting((count) => count + 1);
    try {
      const result = source === 'library' ? await pickFromLibrary() : await captureWithCamera({ mode: source });
      if (result.status !== 'ok') {
        const message = importFailureMessage(result, source);
        if (message) toast.show(message, { tone: 'danger' });
        return;
      }
      if (result.items.length === 0) {
        toast.show(t('albums.add.nothing'), { tone: 'danger' });
        return;
      }
      try {
        await addMediaToAlbum(albumId, result.items, me.id);
        haptics.success();
        // Site : plus de place dans le navigateur. On le dit tout de suite, plutôt que de laisser découvrir un album vide.
        if (result.items.some((item) => isFleeting(item.file))) toast.show(t('albums.add.fleeting'), { tone: 'danger' });
        else toast.show(tn('albums.add.done', result.items.length), { tone: 'success' });
      } catch (error) {
        // L'album n'accepte plus mes médias (supprimé, repassé en privé) : pas de fichiers orphelins.
        await Promise.all(result.items.map((item) => deleteImportedMedia(item)));
        toast.show(errorMessage(error, { forbidden: t('albums.add.forbidden') }), { tone: 'danger' });
      }
    } finally {
      setImporting((count) => Math.max(0, count - 1));
    }
  };

  const addActions: ActionSheetAction[] = [
    {
      key: 'library',
      label: t('albums.detail.fromLibrary'),
      icon: 'images-outline',
      onPress: () => void runImport('library'),
    },
    { key: 'photo', label: t('albums.detail.takePhoto'), icon: 'camera-outline', onPress: () => void runImport('photo') },
    {
      key: 'video',
      label: t('albums.detail.recordVideo'),
      icon: 'videocam-outline',
      onPress: () => void runImport('video'),
    },
  ];

  // --- Partage de l'album --------------------------------------------------
  // Le service refuse d'élargir le public d'un album qui contient les photos d'un autre : on l'explique.
  const describeShareError = (error: unknown) =>
    errorMessage(error, {
      forbidden: t('albums.share.forbidden'),
      'needs-author': t('albums.share.needsAuthor'),
      invalid: t('albums.share.keepsAuthors'),
    });
  const changeShare = async (next: ShareSettings) => {
    await setAlbumShare(albumId, next, me.id);
  };

  // Depuis le menu « Partage » : même réglage que le badge, avec le message de confirmation.
  const changeShareFromMenu = (next: ShareSettings) => {
    const becamePrivate = next.visibility === 'private';
    changeShare(next)
      .then(() => {
        haptics.light();
        toast.show(becamePrivate ? t('common.visibility.madePrivate') : t('common.visibility.madeShared'), {
          icon: becamePrivate ? 'lock-closed' : 'people',
        });
      })
      .catch((error: unknown) => {
        toast.show(describeShareError(error), { tone: 'danger' });
      });
  };

  // --- Montage vidéo ---------------------------------------------------------
  // Ouvre la création d'un montage avec tout l'album (ou les médias cochés) déjà dans la sélection.
  // L'écran du montage ne garde que ce que l'identité affichée a le droit de diffuser.
  const makeMontage = (mediaIds?: ID[]) =>
    router.push(newMontagePath(tripId, mediaIds ? { mediaIds } : { albumId }));

  // --- Actions du menu -----------------------------------------------------
  const downloadAlbum = async () => {
    if (download) return;
    setDownload({ done: 0, total: allMedia.length });
    try {
      await saveToPhotos(allMedia, (done, total) => setDownload({ done, total }));
    } finally {
      setDownload(null);
    }
  };

  const sendToChat = async () => {
    const result = await shareItemToChat({
      tripId,
      me,
      item: album,
      type: 'album',
      ownerName: owner?.name ?? '?',
      makeGroup: () => setAlbumShare(albumId, GROUP, me.id),
    });
    if (result === 'sent') {
      haptics.success();
      toast.show(t('albums.chat.sent'), { tone: 'success', icon: 'chatbubble-ellipses-outline' });
    } else if (result === 'failed') {
      toast.show(t('albums.chat.failed'), { tone: 'danger' });
    }
  };

  const removeAlbum = async () => {
    const accepted = await confirm({
      title: t('albums.deleteAlbum.title'),
      message:
        counts.total > 0
          ? t('albums.deleteAlbum.message', { name: album.name, counts: countsText(counts) })
          : t('albums.deleteAlbum.messageEmpty', { name: album.name }),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!accepted) return;
    try {
      onClosing();
      await deleteAlbum(albumId, me.id);
      haptics.success();
      toast.show(t('albums.deleteAlbum.done'), { icon: 'trash-outline' });
      backToAlbums(tripId);
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('albums.deleteAlbum.forbidden') }), { tone: 'danger' });
    }
  };

  const menuActions: ActionSheetAction[] = [
    ...(isOwner
      ? ([
          {
            key: 'edit',
            label: t('albums.menu.edit'),
            icon: 'create-outline',
            onPress: () => router.push(`/trip/${tripId}/album/${albumId}/edit`),
          },
          { key: 'share', label: t('albums.menu.share'), icon: 'people-outline', onPress: () => setShareOpen(true) },
        ] satisfies ActionSheetAction[])
      : []),
    {
      key: 'select',
      label: t('albums.menu.select'),
      icon: 'checkmark-circle-outline',
      onPress: () => setSelecting(true),
      disabled: media.length === 0,
    },
    {
      key: 'download',
      label: t('albums.menu.download'),
      icon: 'download-outline',
      onPress: () => void downloadAlbum(),
      disabled: counts.total === 0 || !!download,
    },
    {
      key: 'montage',
      label: t('albums.menu.montage'),
      icon: 'film-outline',
      onPress: () => makeMontage(),
      disabled: counts.total === 0,
    },
    {
      key: 'social',
      label: t('albums.menu.social'),
      icon: 'share-social-outline',
      onPress: () => router.push(`/trip/${tripId}/share?albumId=${albumId}`),
      disabled: counts.total === 0,
    },
    {
      key: 'chat',
      label: t('albums.menu.chat'),
      icon: 'chatbubble-ellipses-outline',
      onPress: () => void sendToChat(),
    },
    ...(isOwner
      ? ([
          {
            key: 'delete',
            label: t('albums.menu.delete'),
            icon: 'trash-outline',
            destructive: true,
            onPress: () => void removeAlbum(),
          },
        ] satisfies ActionSheetAction[])
      : []),
  ];

  // --- Actions sur la sélection --------------------------------------------
  const shareSelection = () => {
    const ids = selected.map((item) => item.id).join(',');
    exitSelection();
    router.push(`/trip/${tripId}/share?mediaIds=${ids}`);
  };

  const montageFromSelection = () => {
    const ids = selected.map((item) => item.id);
    exitSelection();
    makeMontage(ids);
  };

  const saveSelection = async () => {
    if (savingSelection) return;
    setSavingSelection(true);
    try {
      await saveToPhotos(selected);
      exitSelection();
    } finally {
      setSavingSelection(false);
    }
  };

  const deleteSelection = async () => {
    if (await removeMedia(selected, album)) exitSelection();
  };

  // --- Grille --------------------------------------------------------------
  const gridWidth = Math.min(windowWidth, MAX_GRID_WIDTH);
  const tileSize = (gridWidth - GAP * (COLUMNS - 1)) / COLUMNS;

  const renderTile = ({ item }: { item: MediaItem }) => {
    const mine = item.authorId === me.id;
    const author = usersById[item.authorId];
    const kind = item.kind === 'video' ? t('albums.tile.video') : t('albums.tile.photo');
    const date = takenDayText(item, trip);
    const favorite = item.favoriteBy.includes(me.id);
    const base = mine
      ? t('albums.tile.a11yMine', { kind, date })
      : t('albums.tile.a11yOther', { kind, de: dePrefix(author?.name ?? '?'), name: author?.name ?? '?', date });
    return (
      <MediaTile
        media={item}
        size={tileSize}
        author={mine ? undefined : author}
        favorite={favorite}
        selecting={selecting}
        selected={selecting && selectedIds.includes(item.id)}
        label={favorite ? `${base}, ${t('albums.tile.favorite')}` : base}
        onPress={openMedia}
        onLongPress={startSelection}
      />
    );
  };

  const empty =
    counts.total === 0 ? (
      <EmptyState
        sticker="instant"
        title={t('albums.detail.emptyTitle')}
        message={t('albums.detail.emptyMessage')}
        actionLabel={t('albums.detail.add')}
        onAction={() => setAddOpen(true)}
        testID="album-empty"
      />
    ) : (
      <EmptyState
        icon="heart-outline"
        title={t('albums.detail.emptyFavoritesTitle')}
        message={t('albums.detail.emptyFavoritesMessage')}
        actionLabel={t('albums.detail.showAll')}
        onAction={() => setFavoritesOnly(false)}
        testID="album-empty-favorites"
      />
    );

  // Lien vers les montages : les photos et vidéos de cet album, à assembler puis à monter dans CapCut.
  const souvenir =
    counts.total > 0 && !selecting ? (
      <View style={{ padding: spacing.lg, paddingTop: spacing.xl }}>
        <Card elevated={false} padding="md" testID="album-montage">
          <View style={[styles.row, styles.top, { gap: spacing.md }]}>
            <Icon name="film-outline" size={22} tone="primary" />
            <View style={[styles.flex, { gap: spacing.xs }]}>
              <Text variant="callout" weight="semibold">
                {t('albums.detail.montageTitle')}
              </Text>
              <Text variant="footnote" tone="secondary">
                {t('albums.detail.montageMessage')}
              </Text>
              <Button
                title={t('albums.detail.montageAction')}
                icon="film-outline"
                variant="tonal"
                size="sm"
                onPress={() => makeMontage()}
                style={[styles.start, { marginTop: spacing.xs }]}
                testID="album-make-montage"
              />
            </View>
          </View>
        </Card>
      </View>
    ) : null;

  const header = selecting ? (
    <ScreenHeader
      title={selected.length > 0 ? tn('albums.selection.count', selected.length) : t('albums.selection.none')}
      right={
        <Button
          title={t('albums.selection.cancel')}
          variant="ghost"
          size="sm"
          onPress={exitSelection}
          testID="album-selection-cancel"
        />
      }
    />
  ) : null;
  const top = selecting ? null : (
    <StickerTop
      title={album.name}
      colors={memoryColors.memories}
      back={() => backToAlbums(tripId)}
      right={
        <RoundIcon
          icon="ellipsis-horizontal"
          accessibilityLabel={t('albums.detail.menu')}
          onPress={() => setMenuOpen(true)}
          testID="album-menu"
        />
      }
    />
  );

  return (
    <Screen
      // Sans marge latérale : les vignettes vont d'un bord à l'autre de l'écran.
      padded={false}
      edges={selecting ? ['top', 'bottom'] : ['bottom']}
      header={header}
      footer={
        selecting ? (
          <SelectionBar
            count={selected.length}
            canDelete={canDeleteSelection}
            canMove={canMoveSelection}
            saving={savingSelection}
            onShare={shareSelection}
            onMontage={montageFromSelection}
            onMove={() => setTransfer({ open: true, mode: 'move' })}
            onCopy={() => setTransfer({ open: true, mode: 'copy' })}
            onSave={() => void saveSelection()}
            onDelete={() => void deleteSelection()}
          />
        ) : undefined
      }
      // Album vide : son bouton au centre suffit.
      floating={
        selecting || counts.total === 0 ? undefined : (
          <Fab
            icon="add"
            label={t('albums.detail.add')}
            accessibilityLabel={t('albums.detail.addA11y')}
            onPress={() => setAddOpen(true)}
            testID="album-add"
          />
        )
      }
      testID="album-screen">
      {top}
      <FlatList
        data={media}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        renderItem={renderTile}
        // Les vignettes dépendent aussi de la sélection : sans ceci, la liste ne les redessinerait pas.
        extraData={selecting ? selectedIds : null}
        columnWrapperStyle={{ gap: GAP }}
        ListHeaderComponent={
          <AlbumHeader
            ctx={ctx}
            album={album}
            counts={counts}
            note={note}
            sort={sort}
            onToggleSort={() => setSort((value) => (value === 'newest' ? 'oldest' : 'newest'))}
            favoritesOnly={favoritesOnly}
            onToggleFavorites={() => setFavoritesOnly((value) => !value)}
            onChangeShare={isOwner ? changeShare : undefined}
            importing={importing > 0}
            download={download}
          />
        }
        ListEmptyComponent={<View style={styles.empty}>{empty}</View>}
        ListFooterComponent={souvenir ?? undefined}
        showsVerticalScrollIndicator={false}
        initialNumToRender={18}
        windowSize={7}
        style={{ backgroundColor: colors.background }}
        // Place pour le bouton « Ajouter » : la dernière rangée ne reste pas cachée dessous.
        contentContainerStyle={[styles.content, { maxWidth: MAX_GRID_WIDTH, gap: GAP, paddingBottom: selecting ? spacing.lg : 96 }]}
      />

      {/* Feuilles toujours présentes : on pilote `visible` (c'est ce qui permet l'animation de fermeture). */}
      <ActionSheet
        visible={addOpen}
        onClose={() => setAddOpen(false)}
        title={t('albums.detail.addTitle')}
        actions={addActions}
      />
      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={album.name} actions={menuActions} />
      <VisibilityPicker
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        value={{ visibility: album.visibility, sharedWith: album.sharedWith }}
        onChange={changeShareFromMenu}
        members={members}
        ownerId={album.ownerId}
        canEdit={isOwner}
        ownerName={owner?.name}
      />
      <MediaTransferSheet
        ctx={ctx}
        visible={transfer.open}
        mode={transfer.mode}
        mediaIds={selected.map((item) => item.id)}
        sourceAlbumId={albumId}
        onClose={() => setTransfer((state) => ({ ...state, open: false }))}
        onDone={exitSelection}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  start: { alignSelf: 'flex-start' },
  content: { flexGrow: 1, width: '100%', alignSelf: 'center' },
  empty: { flex: 1, justifyContent: 'center', paddingVertical: 24 },
});
