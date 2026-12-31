import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canBroadcastMedia, canManage, canManageMedia, canMoveMedia, canView } from '@/domain/permissions';
import type { ID, MediaItem } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { newPostcardPath } from '@/features/postcards/postcardContext';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { toggleFavorite, updateAlbum } from '@/services/albums';
import {
  ActionSheet,
  EmptyState,
  IconButton,
  Screen,
  ScreenHeader,
  Text,
  useSafeInsets,
  useTheme,
  useToast,
  VisibilityBadge,
  type ActionSheetAction,
} from '@/ui';

import { clampIndex, firstParam, parseSort, previewFile, selectMedia, sortMedia, type MediaSort } from './albumModel';
import { authorText, takenDayText } from './albumText';
import { FavoriteButton } from './FavoriteButton';
import { MediaTransferSheet, type TransferMode } from './MediaTransferSheet';
import { useAlbumMedia } from './useAlbumData';
import { useMediaActions } from './useMediaActions';
import { ViewerPhotoPage } from './ViewerPhotoPage';
import { ViewerVideoPage } from './ViewerVideoPage';

// Seule couleur fixe de la fonctionnalité : une visionneuse est noire, en thème clair comme en sombre.
const VIEWER_BACKGROUND = '#000000';
const CLEAR = 'transparent';
/** Hauteur utile des barres (hors encoche), réservée autour des vidéos. */
const TOP_BAR = 60;
const BOTTOM_BAR = 68;

/** Visionneuse plein écran : on feuillette les médias visibles d'un album, dans l'ordre de la grille. */
export default function MediaViewerScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{
    mediaId?: string | string[];
    sort?: string | string[];
    fav?: string | string[];
  }>();
  if (!ctx) return <TripUnavailable />;
  const mediaId = firstParam(params.mediaId) ?? '';
  return (
    <ViewerContent
      // Autre média ou autre identité : on repart d'une visionneuse neuve.
      key={`${mediaId}-${ctx.me.id}`}
      ctx={ctx}
      mediaId={mediaId}
      sort={parseSort(params.sort)}
      favoritesOnly={firstParam(params.fav) === '1'}
    />
  );
}

interface ViewerContentProps {
  ctx: TripContext;
  mediaId: ID;
  sort: MediaSort;
  favoritesOnly: boolean;
}

function ViewerContent({ ctx, mediaId, sort, favoritesOnly }: ViewerContentProps) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  const toast = useToast();
  const { width, height } = useWindowDimensions();
  const { saveToPhotos, removeMedia } = useMediaActions(ctx);

  // --- Quel album, quels médias --------------------------------------------
  const opened = useRow('media', mediaId);
  // L'album est retenu à l'ouverture : si le média affiché est supprimé, on sait encore quel album feuilleter.
  const [albumId] = useState<ID | undefined>(() => opened?.albumId);
  const liveAlbum = useRow('albums', albumId);
  const album = liveAlbum && liveAlbum.tripId === tripId && canView(liveAlbum, me.id, trip) ? liveAlbum : undefined;
  const allMedia = useAlbumMedia(ctx, album);

  // L'ordre est figé à l'ouverture : retirer un favori ne fait pas sauter la photo qu'on regarde.
  const [order] = useState<ID[]>(() => {
    const filtered = selectMedia(allMedia, { sort, favoritesOnly, userId: me.id }).map((item) => item.id);
    if (filtered.includes(mediaId)) return filtered;
    const all = sortMedia(allMedia, sort).map((item) => item.id);
    return all.includes(mediaId) ? all : [];
  });
  const items = useMemo(() => {
    const byId = new Map(allMedia.map((item) => [item.id, item]));
    return order.map((id) => byId.get(id)).filter((item): item is MediaItem => !!item);
  }, [order, allMedia]);

  // --- Page affichée ---------------------------------------------------------
  const [cursor, setCursor] = useState(() => ({ id: mediaId, position: Math.max(0, order.indexOf(mediaId)) }));
  const found = items.findIndex((item) => item.id === cursor.id);
  // Le média affiché vient d'être supprimé ou déplacé : on reste à la même place dans la liste.
  const index = found >= 0 ? found : clampIndex(cursor.position, items.length);
  const current: MediaItem | undefined = items[index];
  const currentId = current?.id;
  // Page sur laquelle le défilement s'est arrêté (sert à remettre le zoom à zéro sur les autres).
  const [settledId, setSettledId] = useState<ID>(mediaId);

  const listRef = useRef<FlatList<MediaItem>>(null);
  const count = items.length;
  const lastCount = useRef(count);
  useEffect(() => {
    if (lastCount.current === count) return;
    lastCount.current = count;
    // La liste a raccourci : on recale le défilement sur la page courante.
    if (count > 0) listRef.current?.scrollToOffset({ offset: index * width, animated: false });
  }, [count, index, width]);

  const pageAt = (event: NativeSyntheticEvent<NativeScrollEvent>): MediaItem | undefined => {
    if (width <= 0) return undefined;
    return items[clampIndex(event.nativeEvent.contentOffset.x / width, items.length)];
  };
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const item = pageAt(event);
    if (item && item.id !== currentId) setCursor({ id: item.id, position: items.indexOf(item) });
  };
  const onSettled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const item = pageAt(event);
    if (item) setSettledId(item.id);
  };

  // --- Fermeture -------------------------------------------------------------
  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace(albumId ? `/trip/${tripId}/album/${albumId}` : `/trip/${tripId}/albums`);
  }, [albumId, tripId]);

  // Plus rien à montrer (dernier média supprimé, album repassé en privé) : on referme sans message d'erreur.
  const hadMedia = order.length > 0;
  const nothingLeft = items.length === 0;
  useEffect(() => {
    if (hadMedia && nothingLeft) close();
  }, [hadMedia, nothingLeft, close]);

  // --- Barres et feuilles ----------------------------------------------------
  const [barsHidden, setBarsHidden] = useState(false);
  // Écran recouvert par un autre (partage, album…) : la vidéo en cours ne doit pas continuer à jouer derrière.
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const toggleBars = useCallback(() => setBarsHidden((hidden) => !hidden), []);
  const [moreOpen, setMoreOpen] = useState(false);
  const [transfer, setTransfer] = useState<{ open: boolean; mode: TransferMode }>({ open: false, mode: 'copy' });
  const [saving, setSaving] = useState(false);

  if (!current || !album) {
    // On avait des médias : l'écran est en train de se refermer, on reste sur le fond noir.
    if (hadMedia) return <View style={[styles.root, { backgroundColor: VIEWER_BACKGROUND }]} testID="media-viewer-closing" />;
    return (
      <Screen header={<ScreenHeader look="photos" title={t('albums.title')} back={close} />} testID="media-unavailable">
        <View style={styles.center}>
          <EmptyState
            sticker="instant"
            title={t('albums.viewer.unavailableTitle')}
            message={t('albums.viewer.unavailableMessage')}
            actionLabel={t('albums.viewer.back')}
            onAction={close}
          />
        </View>
      </Screen>
    );
  }

  const isFavorite = current.favoriteBy.includes(me.id);
  const isVideo = current.kind === 'video';
  // Sur une vidéo, les barres restent : un toucher sert aux commandes de lecture du téléphone.
  const showBars = !barsHidden || isVideo;

  // --- Actions ---------------------------------------------------------------
  const favorite = async () => {
    try {
      await toggleFavorite(current.id, me.id);
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('albums.viewer.favoriteForbidden') }), { tone: 'danger' });
    }
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveToPhotos([current]);
    } finally {
      setSaving(false);
    }
  };

  const setCover = async () => {
    try {
      await updateAlbum(album.id, { coverMediaId: current.id }, me.id);
      toast.show(t('albums.viewer.coverSet'), { tone: 'success', icon: 'image-outline' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('albums.form.forbidden') }), { tone: 'danger' });
    }
  };

  // Carte postale : seulement avec une PHOTO que l'on a le droit de diffuser (le service le revérifie
  // en copiant la photo, et l'éditeur rappelle de demander l'accord de l'auteur si ce n'est pas la mienne).
  const canMakePostcard = current.kind === 'photo' && canBroadcastMedia(current, album, me.id, trip).allowed;

  const moreActions: ActionSheetAction[] = [
    ...(canMakePostcard
      ? ([
          {
            key: 'postcard',
            label: t('albums.viewer.makePostcard'),
            icon: 'mail-outline',
            onPress: () => router.push(newPostcardPath(tripId, current.id)),
          },
        ] satisfies ActionSheetAction[])
      : []),
    // Réservé au propriétaire de l'album, et aux médias qui ont une image (photo, vidéo avec miniature).
    ...(canManage(album, me.id) && previewFile(current)
      ? ([
          {
            key: 'cover',
            label: t('albums.viewer.setCover'),
            icon: 'image-outline',
            onPress: () => void setCover(),
            disabled: album.coverMediaId === current.id,
          },
        ] satisfies ActionSheetAction[])
      : []),
    ...(canMoveMedia(current, me.id)
      ? ([
          {
            key: 'move',
            label: t('albums.viewer.move'),
            icon: 'arrow-redo-outline',
            onPress: () => setTransfer({ open: true, mode: 'move' }),
          },
        ] satisfies ActionSheetAction[])
      : []),
    {
      key: 'copy',
      label: t('albums.viewer.copy'),
      icon: 'copy-outline',
      onPress: () => setTransfer({ open: true, mode: 'copy' }),
    },
    ...(canManageMedia(current, album, me.id)
      ? ([
          {
            key: 'delete',
            label: t('albums.viewer.delete'),
            icon: 'trash-outline',
            destructive: true,
            onPress: () => void removeMedia([current], album),
          },
        ] satisfies ActionSheetAction[])
      : []),
  ];

  const renderPage = ({ item }: { item: MediaItem }) => {
    const authorName = item.authorId === me.id ? undefined : (usersById[item.authorId]?.name ?? '?');
    return item.kind === 'video' ? (
      <ViewerVideoPage
        media={item}
        authorName={authorName}
        width={width}
        height={height}
        active={focused && item.id === current.id}
        topInset={insets.top + TOP_BAR}
        bottomInset={insets.bottom + BOTTOM_BAR}
      />
    ) : (
      <ViewerPhotoPage
        media={item}
        authorName={authorName}
        width={width}
        height={height}
        settled={item.id === settledId}
        onToggleBars={toggleBars}
      />
    );
  };

  const day = takenDayText(current, trip);
  const position = t('albums.viewer.position', { index: index + 1, total: items.length });

  return (
    <View style={[styles.root, { backgroundColor: VIEWER_BACKGROUND }]} testID="media-viewer">
      {/* Ouverture en fondu sur fond noir, et heure / batterie en blanc tant que la visionneuse est là. */}
      <Stack.Screen options={{ animation: 'fade', contentStyle: { backgroundColor: VIEWER_BACKGROUND } }} />
      <StatusBar style="light" hidden={!showBars} animated />

      <FlatList
        // `key` : si l'écran tourne, la liste est recréée à la bonne largeur, sur la même page.
        key={width}
        ref={listRef}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderPage}
        extraData={`${current.id}-${settledId}-${focused}`}
        horizontal
        pagingEnabled
        initialScrollIndex={index}
        getItemLayout={(_, itemIndex) => ({ length: width, offset: width * itemIndex, index: itemIndex })}
        onScroll={onScroll}
        onMomentumScrollEnd={onSettled}
        scrollEventThrottle={32}
        showsHorizontalScrollIndicator={false}
        // Peu de pages gardées en mémoire : une photo plein écran pèse lourd.
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        testID="viewer-pager"
      />

      {showBars ? (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.top}>
          <LinearGradient
            colors={[colors.overlay, CLEAR]}
            style={[
              styles.bar,
              {
                paddingTop: insets.top + spacing.xs,
                paddingBottom: spacing.lg,
                paddingHorizontal: spacing.md,
                gap: spacing.sm,
              },
            ]}>
            <IconButton
              icon="close"
              tone="inverse"
              filled
              onPress={close}
              accessibilityLabel={t('albums.viewer.close')}
              testID="viewer-close"
            />
            <View style={styles.titles}>
              <Text variant="headline" tone="inverse" align="center" numberOfLines={1} testID="viewer-title">
                {authorText(current, usersById[current.authorId], me.id)}
              </Text>
              <Text variant="caption" tone="inverse" align="center" numberOfLines={1} testID="viewer-subtitle">
                {day ? `${day} · ${position}` : position}
              </Text>
            </View>
            {/* Rappel de qui voit ce média : il suit le partage de son album. */}
            <View style={styles.side}>
              <VisibilityBadge
                visibility={album.visibility}
                sharedWithCount={album.sharedWith.length}
                compact
                editable={false}
                testID="viewer-visibility"
              />
            </View>
          </LinearGradient>
        </Animated.View>
      ) : null}

      {showBars ? (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.bottom}>
          <LinearGradient
            colors={[CLEAR, colors.overlay]}
            style={[
              styles.bar,
              styles.actions,
              { paddingTop: spacing.lg, paddingBottom: insets.bottom + spacing.sm, paddingHorizontal: spacing.lg },
            ]}>
            <FavoriteButton active={isFavorite} onPress={() => void favorite()} testID="viewer-favorite" />
            <IconButton
              icon="share-outline"
              tone="inverse"
              size="lg"
              onPress={() => router.push(`/trip/${tripId}/share?mediaIds=${current.id}`)}
              accessibilityLabel={t('albums.viewer.share')}
              testID="viewer-share"
            />
            {saving ? (
              <View style={styles.busy} accessibilityRole="progressbar" accessibilityLabel={t('albums.viewer.save')}>
                <ActivityIndicator color={colors.onMedia} />
              </View>
            ) : (
              <IconButton
                icon="download-outline"
                tone="inverse"
                size="lg"
                onPress={() => void save()}
                accessibilityLabel={t('albums.viewer.save')}
                testID="viewer-save"
              />
            )}
            <IconButton
              icon="ellipsis-horizontal"
              tone="inverse"
              size="lg"
              onPress={() => setMoreOpen(true)}
              accessibilityLabel={t('albums.viewer.more')}
              testID="viewer-more"
            />
          </LinearGradient>
        </Animated.View>
      ) : null}

      {/* Feuilles toujours présentes : on pilote `visible`. */}
      <ActionSheet visible={moreOpen} onClose={() => setMoreOpen(false)} actions={moreActions} />
      <MediaTransferSheet
        ctx={ctx}
        visible={transfer.open}
        mode={transfer.mode}
        mediaIds={[current.id]}
        sourceAlbumId={album.id}
        onClose={() => setTransfer((state) => ({ ...state, open: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  bar: { flexDirection: 'row', alignItems: 'center' },
  actions: { justifyContent: 'space-between' },
  titles: { flex: 1, gap: 1 },
  side: { width: 40, alignItems: 'center' },
  busy: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
