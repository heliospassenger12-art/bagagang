import { Image } from 'expo-image';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canBroadcastMedia } from '@/domain/permissions';
import type { PostcardPhoto } from '@/domain/postcards';
import type { Album, MediaItem } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { t } from '@/i18n';
import { uriFor } from '@/services/files';
import {
  capturePostcardPhoto,
  importPostcardPhotoFromMedia,
  pickPostcardPhotos,
  type PostcardPickResult,
} from '@/services/postcards';
import { Button, EmptyState, Icon, ListRow, Sheet, Text, useTheme, useToast } from '@/ui';

import { askAlbumPhotoConsent } from '../albumPhotoConsent';

export interface PhotoSourceSheetProps {
  visible: boolean;
  onClose: () => void;
  ctx: TripContext;
  /**
   * Reçoit la COPIE de la photo, prête à être posée sur la carte.
   * `consentFrom` : prénom de l'auteur quand la photo est celle d'un autre participant.
   */
  onPhoto: (photo: PostcardPhoto, consentFrom: string | null) => void;
}

interface Choice {
  media: MediaItem;
  album: Album;
  /** Auteur à qui demander son accord (`null` : c'est ma photo). */
  authorName: string | null;
}

/** Une rangée de la grille : la liste ne crée que les rangées proches de l'écran. */
interface Row {
  key: string;
  items: Choice[];
}

const COLUMNS = 3;
const GAP = 4;

function time(value: string): number {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

interface AlbumPhotoTileProps {
  choice: Choice;
  size: number;
  disabled: boolean;
  onPick: (choice: Choice) => void;
}

/** Vignette d'une photo d'album ; celle d'un autre participant garde son prénom bien visible. */
const AlbumPhotoTile = memo(function AlbumPhotoTile({ choice, size, disabled, onPick }: AlbumPhotoTileProps) {
  useFilesArrival();
  const { colors, radius } = useTheme();
  const uri = uriFor(choice.media.file);
  const label =
    choice.authorName !== null
      ? t('postcards.editor.photos.photoBy', { name: choice.authorName })
      : t('postcards.editor.photos.myPhoto');
  return (
    <Pressable
      onPress={() => onPick(choice)}
      disabled={disabled}
      style={[styles.tile, { width: size, height: size, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }]}
      accessibilityRole="button"
      accessibilityLabel={`${label} · ${choice.album.name}`}
      testID={`postcard-album-photo-${choice.media.id}`}>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          cachePolicy="memory-disk"
          recyclingKey={choice.media.id}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {choice.authorName !== null ? (
        // Photo d'un autre participant : son prénom reste affiché sur la vignette.
        <View style={[styles.author, { backgroundColor: colors.overlay }]}>
          <Text variant="caption" weight="semibold" numberOfLines={1} style={{ color: colors.onPrimary }}>
            {choice.authorName}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
});

/**
 * D'où vient la photo : un album du voyage, la photothèque du téléphone ou l'appareil photo.
 * Pour les albums, seules les PHOTOS que l'identité affichée voit et peut diffuser sont proposées ;
 * celles d'un autre participant portent son prénom, et la toucher demande d'abord si l'on a son
 * accord (même modèle que les montages). Le service revérifie ces droits au moment de la copie.
 * La grille est une liste paresseuse : un voyage de plusieurs centaines de photos s'ouvre sans
 * créer toutes les vignettes d'un coup.
 */
export function PhotoSourceSheet({ visible, onClose, ctx, onPhoto }: PhotoSourceSheetProps) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [view, setView] = useState<'sources' | 'albums'>('sources');
  const [busy, setBusy] = useState(false);
  const albums = useRows('albums', (album) => album.tripId === tripId, [tripId]);
  const media = useRows('media', (item) => item.tripId === tripId && item.kind === 'photo', [tripId]);

  const choices = useMemo(() => {
    const byId = new Map(albums.map((album) => [album.id, album]));
    const list: Choice[] = [];
    for (const item of media) {
      const album = byId.get(item.albumId);
      const decision = canBroadcastMedia(item, album, me.id, trip);
      if (!album || !decision.allowed) continue;
      list.push({ media: item, album, authorName: decision.needsAuthorConsent ? (usersById[item.authorId]?.name ?? '') : null });
    }
    return list.sort((a, b) => time(b.media.takenAt) - time(a.media.takenAt) || b.media.id.localeCompare(a.media.id));
  }, [albums, media, me.id, trip, usersById]);

  const close = () => {
    setView('sources');
    onClose();
  };

  /** Photothèque ou appareil : le service copie la photo, on la pose et on ferme. */
  const use = (result: PostcardPickResult, deniedMessage: string) => {
    if (result.status === 'ok' && result.photos[0]) {
      onPhoto(result.photos[0], null);
      close();
    } else if (result.status === 'denied') {
      toast.show(deniedMessage, { tone: 'danger' });
      close();
    } else if (result.status === 'unavailable') {
      toast.show(t('postcards.editor.photos.cameraUnavailable'), { tone: 'danger' });
      close();
    } else if (result.status === 'error') {
      toast.show(t('postcards.editor.photos.importFailed'), { tone: 'danger' });
      close();
    }
  };

  const fromLibrary = () => {
    if (busy) return;
    setBusy(true);
    // Pas d'attente avant d'ouvrir le sélecteur : un navigateur le bloquerait.
    pickPostcardPhotos(tripId, me.id, 1)
      .then((result) => use(result, t('postcards.editor.photos.importFailed')))
      .catch((error: unknown) => {
        toast.show(errorMessage(error), { tone: 'danger' });
        close();
      })
      .finally(() => setBusy(false));
  };

  const fromCamera = () => {
    if (busy) return;
    setBusy(true);
    capturePostcardPhoto(tripId, me.id)
      .then((result) => use(result, t('postcards.editor.photos.cameraDenied')))
      .catch((error: unknown) => {
        toast.show(errorMessage(error), { tone: 'danger' });
        close();
      })
      .finally(() => setBusy(false));
  };

  const fromAlbum = async (choice: Choice) => {
    if (busy) return;
    setBusy(true);
    // Photo d'un autre participant : on demande d'abord si l'on a son accord. Refus : rien n'est
    // copié, la liste reste ouverte pour choisir une autre photo.
    let authorConsent = false;
    if (choice.authorName !== null) {
      authorConsent = await askAlbumPhotoConsent(choice.authorName);
      if (!authorConsent) {
        setBusy(false);
        return;
      }
    }
    try {
      // Le service revérifie que cette identité a le droit d'utiliser cette photo (et l'accord déclaré).
      const imported = await importPostcardPhotoFromMedia(tripId, choice.media.id, me.id, { authorConsent });
      onPhoto(imported.photo, imported.needsAuthorConsent ? (usersById[imported.authorId]?.name ?? '') : null);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
      close();
    }
  };

  // Les vignettes gardent une fonction stable (elles ne se redessinent pas pour rien) qui appelle
  // toujours la version à jour de `fromAlbum`.
  const latestFromAlbum = useRef(fromAlbum);
  useEffect(() => {
    latestFromAlbum.current = fromAlbum;
  });
  const pick = useCallback((choice: Choice) => void latestFromAlbum.current(choice), []);

  const rows = useMemo(() => {
    const list: Row[] = [];
    for (let start = 0; start < choices.length; start += COLUMNS) {
      const items = choices.slice(start, start + COLUMNS);
      list.push({ key: items.map((choice) => choice.media.id).join('|'), items });
    }
    return list;
  }, [choices]);

  // La feuille occupe toute la largeur de l'écran, moins ses marges : la taille des cases est connue d'avance.
  const tile = Math.max(0, Math.floor((windowWidth - spacing.lg * 2 - GAP * (COLUMNS - 1)) / COLUMNS));
  const rowHeight = tile + GAP;
  // Hauteur fixe : dans une feuille, une liste sans hauteur s'écraserait à zéro. Peu de photos : juste ce qu'il faut.
  const listHeight = Math.min(Math.round(windowHeight * 0.56), rows.length * rowHeight);
  const hasOthers = choices.some((choice) => choice.authorName !== null);

  const renderRow = ({ item }: { item: Row }) => (
    <View style={[styles.row, { gap: GAP, marginBottom: GAP }]}>
      {item.items.map((choice) => (
        <AlbumPhotoTile key={choice.media.id} choice={choice} size={tile} disabled={busy} onPick={pick} />
      ))}
    </View>
  );

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={view === 'albums' ? t('postcards.editor.photos.albumsTitle') : t('postcards.editor.photos.sourceTitle')}
      // Vue « albums » : c'est la liste qui défile (une liste paresseuse ne doit pas être dans un ScrollView).
      scroll={view === 'sources'}
      testID="postcard-photo-sheet">
      {view === 'sources' ? (
        <View style={{ gap: spacing.xs }}>
          <ListRow
            left={<Icon name="albums-outline" size={22} tone="primary" />}
            title={t('postcards.editor.photos.fromAlbums')}
            onPress={() => setView('albums')}
            chevron
            testID="postcard-photo-albums"
          />
          <ListRow
            left={<Icon name="images-outline" size={22} tone="primary" />}
            title={t('postcards.editor.photos.fromLibrary')}
            onPress={fromLibrary}
            testID="postcard-photo-library"
          />
          <ListRow
            left={<Icon name="camera-outline" size={22} tone="primary" />}
            title={t('postcards.editor.photos.fromCamera')}
            onPress={fromCamera}
            testID="postcard-photo-camera"
          />
          <Text variant="footnote" tone="secondary">
            {t('postcards.editor.photos.albumsNote')}
          </Text>
        </View>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Button
            title={t('postcards.editor.photos.backToSources')}
            icon="chevron-back"
            variant="ghost"
            size="sm"
            onPress={() => setView('sources')}
            testID="postcard-photo-back"
          />
          {choices.length === 0 ? (
            <EmptyState icon="images-outline" title={t('postcards.editor.photos.albumsEmpty')} testID="postcard-photo-albums-empty" />
          ) : (
            <>
              <Text variant="footnote" tone="secondary">
                {hasOthers ? t('postcards.editor.photos.consentNote') : t('postcards.editor.photos.albumsNote')}
              </Text>
              <FlatList
                data={rows}
                keyExtractor={(row) => row.key}
                renderItem={renderRow}
                // `busy` et la taille des cases ne sont pas dans `data` : sans cela, les cases déjà
                // affichées ne seraient pas redessinées (bouton désactivé pendant la copie).
                extraData={`${busy}-${tile}`}
                getItemLayout={(_, index) => ({ length: rowHeight, offset: rowHeight * index, index })}
                initialNumToRender={6}
                maxToRenderPerBatch={4}
                windowSize={5}
                showsVerticalScrollIndicator={false}
                style={{ height: listHeight }}
                testID="postcard-photo-albums-list"
              />
            </>
          )}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  tile: { overflow: 'hidden' },
  author: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 2 },
});
