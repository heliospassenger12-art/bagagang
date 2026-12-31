import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, useTripIdParam } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { ID } from '@/domain/types';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { clearShareCache } from '@/services/share';
import { EmptyState, Screen, ScreenHeader, type IconName } from '@/ui';

import { ShareComposer } from './ShareComposer';
import {
  buildShareSelection,
  parseIdList,
  resolveRequestedIds,
  sourceAlbums,
  summarizeExcluded,
} from './shareSelection';
import { excludedLines } from './shareText';

/**
 * Écran « Partager vers les réseaux » (`/trip/[tripId]/share`).
 * Ouvert par les albums avec `?mediaIds=a,b,c` (des médias précis) ou
 * `?albumId=…` (tout un album). Cet écran-ci lit les données et applique les
 * règles de diffusion ; le formulaire lui-même est dans `ShareComposer`.
 */
export default function ShareComposerScreen() {
  const ctx = useTripContext();
  const tripId = useTripIdParam();
  const params = useLocalSearchParams<{ mediaIds?: string | string[]; albumId?: string | string[] }>();
  const mediaIdsParam = Array.isArray(params.mediaIds) ? params.mediaIds.join(',') : (params.mediaIds ?? '');
  const albumIdParam = (Array.isArray(params.albumId) ? params.albumId[0] : params.albumId) || null;

  const albums = useRows('albums', (album) => album.tripId === tripId, [tripId]);
  const media = useRows('media', (item) => item.tripId === tripId, [tripId]);
  // Médias retirés à la main dans la bande du haut.
  const [removedIds, setRemovedIds] = useState<ReadonlySet<ID>>(() => new Set<ID>());

  // En quittant l'écran, on efface les fichiers recadrés préparés pour le partage.
  useEffect(
    () => () => {
      void clearShareCache();
    },
    [],
  );

  const me = ctx?.me;
  const trip = ctx?.trip;
  // La sélection reçue appartient à la personne qui a ouvert l'écran. Si l'on change d'identité ici
  //, l'autre personne ne doit rien en apprendre, pas même le nombre de médias.
  const [openedBy] = useState<ID | null>(() => ctx?.me.id ?? null);
  const sameIdentity = !!me && me.id === openedBy;

  // « Tout l'album » n'est accepté que pour un album que l'identité affichée
  // voit : sinon on ne révèle même pas combien de médias il contient.
  const requestedAlbum = albumIdParam ? albums.find((album) => album.id === albumIdParam) : undefined;
  const albumVisible = !!requestedAlbum && !!me && canView(requestedAlbum, me.id, trip);

  const requestedIds = useMemo(
    () =>
      resolveRequestedIds({
        mediaIds: sameIdentity ? parseIdList(mediaIdsParam) : [],
        albumId: sameIdentity && albumVisible ? albumIdParam : null,
        media,
      }),
    [mediaIdsParam, albumVisible, albumIdParam, media, sameIdentity],
  );

  // Toutes les lignes d'albums sont données au contrôle (il en a besoin pour
  // dire POURQUOI un média est refusé) ; seuls les albums visibles sont affichés.
  const selection = useMemo(
    () =>
      me && trip ? buildShareSelection({ requestedIds, media, albums, userId: me.id, trip, removedIds }) : null,
    [requestedIds, media, albums, me, trip, removedIds],
  );

  if (!ctx || !selection) return <TripUnavailable />;

  const remove = (ids: readonly ID[]) =>
    setRemovedIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.add(id));
      return next;
    });

  if (selection.shareable.length > 0) {
    return (
      <ShareComposer
        // `key` : changer d'identité remet à zéro l'accord coché, la légende et l'étape en cours.
        key={ctx.me.id}
        trip={ctx.trip}
        me={ctx.me}
        usersById={ctx.usersById}
        selection={selection}
        sources={sourceAlbums(selection.shareable, albums).filter((album) => canView(album, ctx.me.id, ctx.trip))}
        onRemove={remove}
      />
    );
  }

  // Rien à partager : on explique pourquoi, sans jamais planter.
  let empty: { icon: IconName; title: string; message: string };
  if (!sameIdentity) {
    empty = { icon: 'share-social-outline', title: t('share.empty.noneTitle'), message: t('share.empty.noneMessage') };
  } else if (removedIds.size > 0) {
    empty = { icon: 'images-outline', title: t('share.empty.clearedTitle'), message: t('share.empty.clearedMessage') };
  } else if (selection.excluded.length > 0) {
    empty = {
      icon: 'lock-closed-outline',
      title: t('share.empty.blockedTitle'),
      // Le décompte d'abord (« 1 média exclu du partage. »), puis la raison : sans lui la phrase n'a pas de sujet.
      message: [
        `${tn('share.excluded.title', selection.excluded.length)}.`,
        ...excludedLines(summarizeExcluded(selection.excluded)),
      ].join(' '),
    };
  } else if (albumIdParam && !mediaIdsParam && !albumVisible) {
    empty = { icon: 'lock-closed-outline', title: t('share.empty.albumGoneTitle'), message: t('share.empty.albumGoneMessage') };
  } else if (albumVisible) {
    empty = { icon: 'images-outline', title: t('share.empty.noneTitle'), message: t('share.empty.albumEmptyMessage') };
  } else {
    empty = { icon: 'share-social-outline', title: t('share.empty.noneTitle'), message: t('share.empty.noneMessage') };
  }

  return (
    <Screen
      header={<ScreenHeader look="photos" sticker="selfie" large title={t('share.title')} back right={<CurrentUserChip />} />}
      testID="share-empty-screen">
      <View style={styles.center}>
        <EmptyState
          sticker="snapshots"
          title={empty.title}
          message={empty.message}
          actionLabel={t('share.empty.back')}
          onAction={() => (router.canGoBack() ? router.back() : router.replace(`/trip/${tripId}`))}
          testID="share-empty"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
});
