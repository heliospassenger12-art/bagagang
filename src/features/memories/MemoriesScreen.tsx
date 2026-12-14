import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useCurrentUser, useIsImpersonating, useUsersById } from '@/data/hooks';
import {
  countMemories,
  featuredMemories,
  filterMemories,
  isMemoryFilter,
  suggestedTrip,
  tripMemoryCounts,
  type FeaturedMemory,
  type MemoryCounts,
  type MemoryFilter,
  type TripMemories,
} from '@/domain/memories';
import type { Album, ID, User } from '@/domain/types';
import { firstParam } from '@/features/albums/albumModel';
import { montagePath } from '@/features/montage';
import { postcardPath } from '@/features/postcards';
import { CurrentUserChip, SimulationBanner } from '@/features/trip';
import { t, tn, type TKey } from '@/i18n';
import { Button, Chip, EmptyState, Screen, ScreenHeader, Text, useTheme, type IconName } from '@/ui';

import { FeaturedRow } from './FeaturedRow';
import { mediaPath } from './memoriesPaths';
import { countsLine } from './memoriesText';
import { MemoriesNote } from './MemoriesNote';
import { MemoryFilterBar } from './MemoryFilterBar';
import { MemoryShortcuts } from './MemoryShortcuts';
import { TripMemoriesSection } from './TripMemoriesSection';
import { useMemories } from './useMemories';

/** Sur un très grand écran (web), le contenu ne s'étale pas sur toute la largeur. */
const MAX_WIDTH = 720;

/**
 * « Souvenirs » (`/memories`) : tout ce que l'identité affichée garde dans l'app, tous voyages
 * confondus et voyages terminés compris : cartes postales, vidéos, albums et favoris.
 * Paramètres facultatifs : `?trip=<id>` (un seul voyage) et `?filter=postcards|videos|albums|favorites`.
 */
export function MemoriesScreen() {
  const me = useCurrentUser();
  const params = useLocalSearchParams<{ trip?: string | string[]; filter?: string | string[] }>();
  const filter = firstParam(params.filter);
  // Voyage auquel l'écran se limite. Ce n'est qu'un contexte de navigation (d'où l'on vient) : il est
  // gardé ici, hors du contenu, pour qu'un voyage « effacé » le reste quand on change d'identité.
  const [scopeId, setScopeId] = useState<ID | null>(firstParam(params.trip) ?? null);

  if (!me) {
    return (
      <Screen header={<ScreenHeader title={t('memories.title')} back />} testID="memories">
        <View style={styles.center}>
          <EmptyState icon="heart-outline" title={t('memories.title')} message={t('memories.noIdentity')} />
        </View>
      </Screen>
    );
  }
  return (
    <MemoriesContent
      // `key` : en changeant d'identité (« Je suis… »), le filtre choisi repart de zéro.
      key={me.id}
      me={me}
      scopeId={scopeId}
      onScopeChange={setScopeId}
      initialFilter={isMemoryFilter(filter) ? filter : 'all'}
    />
  );
}

interface MemoriesContentProps {
  me: User;
  /** Voyage demandé (adresse `?trip=`, ou « Tout voir » d'une rubrique) ; `null` : tous les voyages. */
  scopeId: ID | null;
  onScopeChange: (tripId: ID | null) => void;
  initialFilter: MemoryFilter;
}

/** Titre, message et icône de l'état vide de chaque filtre. */
const EMPTY: Record<Exclude<MemoryFilter, 'all'>, { icon: IconName; title: TKey; message: TKey }> = {
  postcards: { icon: 'mail-outline', title: 'memories.empty.postcardsTitle', message: 'memories.empty.postcardsMessage' },
  videos: { icon: 'videocam-outline', title: 'memories.empty.videosTitle', message: 'memories.empty.videosMessage' },
  albums: { icon: 'images-outline', title: 'memories.empty.albumsTitle', message: 'memories.empty.albumsMessage' },
  favorites: { icon: 'heart-outline', title: 'memories.empty.favoritesTitle', message: 'memories.empty.favoritesMessage' },
};

function MemoriesContent({ me, scopeId, onScopeChange, initialFilter }: MemoriesContentProps) {
  const { spacing } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const impersonating = useIsImpersonating();
  const usersById = useUsersById();
  const listRef = useRef<FlatList<TripMemories>>(null);

  // Tout passe par `buildMemories` : voyages dont `me` est participant, et ce qu'il a le droit d'y voir.
  const groups = useMemories(me.id);
  const [filter, setFilter] = useState<MemoryFilter>(initialFilter);

  // Voyage demandé inconnu, ou dont `me` ne fait pas partie : on n'en dit rien (ni nom, ni pastille)
  // et on montre tout. `groups` ne contient que les voyages de `me` : c'est lui qui fait la règle.
  const scopeGroup = scopeId ? groups.find((group) => group.trip.id === scopeId) : undefined;
  const scoped = useMemo(() => (scopeGroup ? [scopeGroup] : groups), [scopeGroup, groups]);
  const counts = useMemo(() => countMemories(scoped), [scoped]);
  const countsByTrip = useMemo(() => {
    const map = new Map<ID, MemoryCounts>();
    for (const group of scoped) map.set(group.trip.id, tripMemoryCounts(group));
    return map;
  }, [scoped]);
  const shown = useMemo(() => filterMemories(scoped, filter), [scoped, filter]);
  const featured = useMemo(() => (filter === 'all' ? featuredMemories(scoped) : []), [scoped, filter]);
  // Albums visibles (tous voyages) : une vidéo ou un favori reprend le badge de son album, quel que soit le filtre.
  const albumsById = useMemo(() => {
    const map = new Map<ID, Album>();
    for (const group of scoped) for (const entry of group.albums) map.set(entry.album.id, entry.album);
    return map;
  }, [scoped]);
  const tripsWithMemories = useMemo(() => filterMemories(scoped, 'all').length, [scoped]);
  const target = scopeGroup?.trip ?? suggestedTrip(groups.map((group) => group.trip));

  const hasTrips = groups.length > 0;
  const hasMemories = counts.all > 0;
  const screenWidth = Math.min(windowWidth, MAX_WIDTH);
  const contentWidth = Math.max(0, screenWidth - spacing.lg * 2);

  const toTop = () => listRef.current?.scrollToOffset({ offset: 0, animated: false });

  const changeFilter = (next: MemoryFilter) => {
    setFilter(next);
    toTop();
  };

  // « Tout voir » d'une rubrique : on reste sur le voyage où l'on a touché le lien.
  const seeAll = (next: MemoryFilter, tripId: ID) => {
    setFilter(next);
    if (groups.length > 1) onScopeChange(tripId);
    toTop();
  };

  const openFeatured = useCallback((item: FeaturedMemory) => {
    if (item.kind === 'postcard') router.push(postcardPath(item.trip.id, item.postcard.id));
    else if (item.kind === 'montage') router.push(montagePath(item.trip.id, item.montage.id));
    else router.push(mediaPath(item.trip.id, item.media.id));
  }, []);

  const header = (
    <ScreenHeader
      title={t('memories.title')}
      subtitle={impersonating ? t('memories.subtitleAs', { name: me.name }) : undefined}
      back
      right={<CurrentUserChip />}
    />
  );

  // --- Aucun voyage : rien à garder pour l'instant -------------------------------------------
  if (!hasTrips) {
    return (
      <Screen header={header} scroll testID="memories">
        <SimulationBanner />
        <View style={styles.center}>
          <EmptyState
            icon="heart-outline"
            title={t('memories.empty.noTripTitle')}
            message={impersonating ? t('memories.empty.noTripMessageAs', { name: me.name }) : t('memories.empty.noTripMessage')}
            actionLabel={impersonating ? t('memories.empty.backHome') : t('memories.empty.createTrip')}
            onAction={() => (impersonating ? router.dismissTo('/') : router.push('/trip/new'))}
            testID="memories-empty-no-trip"
          />
        </View>
      </Screen>
    );
  }

  const summary = hasMemories
    ? `${tn('memories.counts.trips', tripsWithMemories)} · ${countsLine(counts)}`
    : t('memories.counts.none');

  const listHeader = (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.lg }}>
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <SimulationBanner />
        <View style={{ gap: spacing.xs }}>
          <Text variant="callout" tone="secondary">
            {impersonating ? t('memories.summary.introAs', { name: me.name }) : t('memories.summary.intro')}
          </Text>
          <Text variant="footnote" weight="semibold" tone="secondary" testID="memories-summary">
            {summary}
          </Text>
        </View>
        {scopeGroup && groups.length > 1 ? (
          // Écran ouvert pour UN voyage (depuis le voyage, ou par « Tout voir ») : on peut tout réafficher.
          <View style={[styles.scope, { gap: spacing.sm }]} testID="memories-scope">
            <Chip
              label={scopeGroup.trip.name}
              accessibilityLabel={t('memories.scope.only', { trip: scopeGroup.trip.name })}
              icon="airplane-outline"
              selected
              style={styles.scopeChip}
            />
            <Button
              title={t('memories.scope.showAll')}
              accessibilityLabel={t('memories.scope.showAllA11y')}
              variant="ghost"
              size="sm"
              onPress={() => onScopeChange(null)}
              testID="memories-scope-clear"
            />
          </View>
        ) : null}
      </View>
      {hasMemories ? <MemoryFilterBar value={filter} onChange={changeFilter} counts={counts} /> : null}
      {featured.length > 0 ? (
        <FeaturedRow
          items={featured}
          albumsById={albumsById}
          usersById={usersById}
          meId={me.id}
          screenWidth={screenWidth}
          onOpen={openFeatured}
        />
      ) : null}
    </View>
  );

  // --- Rien pour ce filtre (ou aucun souvenir du tout) : on explique quoi faire ---------------
  // Écran limité à UN voyage (pastille affichée) : le message parle de ce voyage, pas de tous.
  const inTrip = scopeGroup && groups.length > 1 ? scopeGroup.trip.name : null;
  let emptyMessage: string;
  if (inTrip) {
    emptyMessage = impersonating
      ? t('memories.empty.messageInTripAs', { trip: inTrip, name: me.name })
      : t('memories.empty.messageInTrip', { trip: inTrip });
  } else {
    emptyMessage = impersonating ? t('memories.empty.messageAs', { name: me.name }) : t('memories.empty.message');
  }
  const empty = (
    <View style={{ paddingHorizontal: spacing.lg, gap: spacing.lg }}>
      {!hasMemories || filter === 'all' ? (
        <EmptyState
          icon="heart-outline"
          title={inTrip ? t('memories.empty.titleInTrip') : t('memories.empty.title')}
          message={emptyMessage}
          testID="memories-empty"
        />
      ) : (
        <EmptyState
          icon={EMPTY[filter].icon}
          title={t(EMPTY[filter].title)}
          message={t(EMPTY[filter].message)}
          testID={`memories-empty-${filter}`}
        />
      )}
      {/* D'abord de quoi créer ce souvenir ; « tout afficher » n'est qu'une sortie de secours. */}
      {target ? <MemoryShortcuts trip={target} filter={hasMemories ? filter : 'all'} /> : null}
      {hasMemories && filter !== 'all' ? (
        <Button
          title={t('memories.empty.showAll')}
          variant="ghost"
          onPress={() => changeFilter('all')}
          style={styles.showAll}
          testID="memories-empty-show-all"
        />
      ) : null}
    </View>
  );

  return (
    <Screen
      header={header}
      padded={false}
      // Le bas de la liste passe sous la barre de l'iPhone : c'est la marge de fin de liste qui la dégage.
      edges={['top']}
      testID="memories">
      <FlatList
        ref={listRef}
        data={shown}
        keyExtractor={(group) => group.trip.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={
          <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl }}>
            <MemoriesNote />
          </View>
        }
        // Peu de voyages dessinés d'avance : une carte postale est redessinée à partir de son dessin.
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={5}
        contentContainerStyle={[styles.content, { maxWidth: MAX_WIDTH, paddingTop: spacing.xs, paddingBottom: spacing.xxl * 2 }]}
        renderItem={({ item, index }) => (
          <View style={{ paddingHorizontal: spacing.lg, marginTop: index > 0 ? spacing.xxl : 0 }}>
            <TripMemoriesSection
              group={item}
              counts={countsByTrip.get(item.trip.id) ?? tripMemoryCounts(item)}
              filter={filter}
              me={me}
              usersById={usersById}
              albumsById={albumsById}
              contentWidth={contentWidth}
              onSeeAll={(next) => seeAll(next, item.trip.id)}
            />
          </View>
        )}
        testID="memories-list"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  content: { flexGrow: 1, width: '100%', alignSelf: 'center' },
  scope: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  scopeChip: { flexShrink: 1 },
  showAll: { alignSelf: 'center' },
});
