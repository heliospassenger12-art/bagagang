import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Image, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useSession } from '@/data/session';
import { useTripContext, type TripContext } from '@/data/hooks';
import { photoCredit } from '@/domain/placePhotos';
import { familiesOf, inFamily, snowyFor, type ExploreKey, type FamilyKey } from '@/domain/families';
import { formatDistance, type GeoPoint } from '@/domain/itinerary';
import { POLAR_IDEAS, polarCard, polarKeyOf, polarKeysFor } from '@/domain/polarIdeas';
import { scorePlace, type RankedPlace } from '@/domain/places';
import { tripDurationDays } from '@/domain/dates';
import { mustQuota, mustsLeft, swipeCenter, swipeDeck, swipeKey, swipePool, themesWithoutIdeas, type SwipeAction } from '@/domain/swipe';
import { eventPlaceKinds, featuredThemes, FEW_IDEAS, fittingEvents, fittingThemes, isWildStyle, tripStyle } from '@/domain/themeGroups';
import { ideaKey } from '@/domain/wishes';
import { excursionsPath } from '@/features/planning/excursionDisplay';
import { PrepNextButton, TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { addMaybe, addWish, joinIdea, removeIdea, removeMaybe, removeWish, skipPlace, unskipPlace } from '@/services/discover';
import { useEventTastes } from '@/services/eventTastes';
import { addPolarPhotos } from '@/services/aroundPlaces';
import { haptics } from '@/services/haptics';
import { knownPlacePhoto, loadPlacePhoto } from '@/services/placePhotos';
import { Button, Card, EmptyState, Icon, InfoButton, PressableScale, RemoteImage, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';
import { brand } from '@/ui/brand';

import { durationLabel, joinNames, kindLabel, placePath, priceLabel, programPath, themeLabel, themesPath } from './discoverDisplay';
import { EscaleStars } from './EscaleStars';
import { EventTastesCard } from './EventTastesCard';
import { FamilyPills } from './FamilyPills';
import { kindDrawing } from './kindArt';
import { PlainCard } from './PlainCard';
import { WishesHeart } from './RoundIcon';
import { useDiscoverData } from './useDiscoverData';
import { usePlacePhoto } from './usePlacePhoto';
import { useSwipeCandidates } from './useSwipeCandidates';

type Action = SwipeAction;

/** Distance (en points) au-delà de laquelle un glissement vaut « J'aime » ou « Passer ». */
const SWIPE_THRESHOLD = 90;

addPolarPhotos((key) => t(`discover.polar.${key}`));

/**
 * « Ça vous tente ? » : les idées de MES thèmes une par une, en grand, les plus proches du logement d'abord (sans
 * logement placé : du centre de la destination, et on le dit). Second temps de l'étape « Envies ». Quatre réponses, chacune avec son geste ET son bouton :
 * droite (cœur) = envie ; haut (étoile) = INCONTOURNABLE, un par jour de voyage au plus ; bas = « Pourquoi pas »
 * (pas mon choix, mais je suis) ; gauche (croix) = passer. Un « Passer » reste sur le téléphone : personne ne
 * voit ce qu'un autre a refusé. À la fin : ce qui tente aussi les autres.
 */
export function SwipeScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <SwipeContent key={ctx.me.id} ctx={ctx} />;
}

function SwipeContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me, usersById } = ctx;
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const { width, height } = useWindowDimensions();
  const tripDays = tripDurationDays(trip.startDate, trip.endDate);
  const data = useDiscoverData(ctx);
  const mustLeft = mustsLeft(data.myRow?.wishes ?? [], tripDays);
  const skipped = useSession((state) => state.skippedPlacesByKey?.[swipeKey(tripId, me.id)]);

  // Le paquet est tiré UNE fois à l'ouverture (et quand on demande à revoir les idées passées) :
  // aimer une carte ne doit pas rebattre les suivantes.
  const [round, setRound] = useState(0);
  // « Voir aussi les autres idées » : tous les thèmes, même plus loin.
  const [wide, setWide] = useState(false);
  // Une famille touchée en haut (« Nature ») : toutes ses idées, quels que soient mes thèmes.
  const [family, setFamily] = useState<FamilyKey | null>(null);
  const open = wide || family !== null;
  // « Événements » : stades, théâtres et cinémas entrent dans les cartes ; ce qui a une date vient après, à la fin.
  // Rien de choisi : ce qui va avec ce genre de voyage (pas de musées pour un bivouac). « Voir aussi… » élargit.
  const style = tripStyle(trip);
  const wild = isWildStyle(style);
  const eventTastes = fittingEvents(useEventTastes(tripId, me.id), style);
  const kinds = eventPlaceKinds(eventTastes);
  const mine = fittingThemes(data.myRow?.themes ?? [], style);
  const themes = mine.length + eventTastes.length > 0 ? mine : featuredThemes(style);
  // Seulement des envies à dates (concert, festival) : pas de cartes, on va droit à « Vos événements ».
  const datesOnly = mine.length === 0 && eventTastes.length > 0 && kinds.length === 0;
  const center = useMemo(
    () => swipeCenter(data.steps.filter((step) => step.event.type === 'lodging').map((step) => ({ ownerId: step.event.ownerId, point: step.point })), data.city?.center ?? data.center, me.id, data.reachKm),
    [data.steps, data.city, data.center, data.reachKm, me.id],
  );
  const candidates = useSwipeCandidates(ctx, data.places);
  // Le catalogue du séjour peut arriver juste après l'ouverture : on le prend tant que rien n'est répondu.
  const [history, setHistory] = useState<{ placeId: string; action: Action }[]>([]);
  const [drawn, setDrawn] = useState(candidates.length);
  if (history.length === 0 && drawn !== candidates.length) setDrawn(candidates.length);
  const families = useMemo(
    () => {
      const all = swipePool(candidates, { themes: [], kinds: [], profiles: data.profiles, center, wide: true, reachKm: data.reachKm });
      return familiesOf(all, style, snowyFor(style, data.resort !== null, trip.startDate, all));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drawn, center, style, data.resort],
  );
  /** Les lieux où tirer les cartes : la famille choisie, sinon mes thèmes, sinon tout. */
  const poolOf = (all: boolean) =>
    swipePool(family ? candidates.filter((place) => inFamily(family, place)) : candidates, { themes, kinds, profiles: data.profiles, center, wide: all, reachKm: data.reachKm });
  // Grand Nord : ce qu'on vient y faire (traîneau, rennes, aurores…) passe en premier, si ça va avec les thèmes.
  const themeKey = themes.join();
  const polar = useMemo(
    () =>
      data.center && !datesOnly
        ? polarKeysFor(data.center, trip.startDate, trip.endDate).map((key) => polarCard(key, t(`discover.polar.${key}`), data.center as GeoPoint)).filter((card) => wide || mine.length === 0 || card.themes.some((theme) => themes.includes(theme)))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.center, trip.startDate, trip.endDate, datesOnly, wide, themeKey],
  );
  const deck = useMemo(
    () => {
      const noted = new Set((data.myRow?.ideas ?? []).map((idea) => idea.key));
      const first = (family ? [] : polar)
        .filter((card) => !noted.has(ideaKey(card.name)) && !(skipped ?? []).includes(card.id))
        .map((place): RankedPlace => ({ place, distanceMeters: null, ...scorePlace(place, data.profiles, null) }));
      return [...first, ...swipeDeck(datesOnly && !open ? [] : poolOf(open), {
        wishedIds: [...(data.myRow?.wishes ?? []), ...(data.myRow?.maybes ?? [])].map((wish) => wish.placeId),
        skippedIds: skipped ?? [],
        ...(open ? {} : { themes, kinds }),
        hasPhoto: (entry) => !!knownPlacePhoto(entry.place),
        // `undefined` : photo jamais demandée (elle se charge avec la carte) ; sélection de l'app : l'icône suffit.
        canShow: (entry) => entry.place.source === 'catalog' || knownPlacePhoto(entry.place) === undefined,
        // Un thème choisi sans aucune photo (bars, restaurants…) : le lieu avec son icône, plutôt que rien.
        iconOnly: () => true,
      })];
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, wide, family, drawn],
  );
  const [index, setIndex] = useState(0);
  const current: RankedPlace | undefined = deck[index];
  const next = deck[index + 1];

  // La photo suivante se charge pendant qu'on regarde celle-ci.
  useEffect(() => {
    if (!next) return;
    void loadPlacePhoto(next.place).then((found) => (found ? Image.prefetch(found.url) : undefined)).catch(() => undefined);
  }, [next]);
  const photo = usePlacePhoto(current?.place ?? null);

  const [pan] = useState(() => new Animated.ValueXY());
  // Verrou pendant qu'une carte s'envole.
  const [busy, setBusy] = useState(false);

  const commit = async (action: Action) => {
    if (!current) return;
    const idea = polarKeyOf(current.place.id);
    try {
      // Une activité n'a pas de lieu : on note l'envie, écrite.
      if (idea && action !== 'skip') await joinIdea(tripId, { title: current.place.name, outdoor: POLAR_IDEAS[idea].outdoor }, me.id);
      else if (action === 'like') await addWish(tripId, current.place, me.id);
      else if (action === 'must') await addWish(tripId, current.place, me.id, { must: true });
      else if (action === 'maybe') await addMaybe(tripId, current.place, me.id);
      else await skipPlace(tripId, current.place.id, me.id);
    } catch {
      toast.show(t('discover.swipe.full'), { icon: 'heart-dislike-outline' });
      return;
    }
    setHistory((list) => [...list, { placeId: current.place.id, action }]);
    setIndex((value) => value + 1);
  };

  const decide = (action: Action) => {
    if (!current || busy) return;
    if (polarKeyOf(current.place.id) && (action === 'must' || action === 'maybe')) {
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      return;
    }
    if (action === 'must' && mustLeft <= 0) {
      // Plus d'incontournable disponible : la carte revient, rien n'est enregistré.
      toast.show(tn('discover.swipe.mustNone', mustQuota(tripDays)), { icon: 'star-outline' });
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      return;
    }
    setBusy(true);
    if (action === 'must') haptics.success();
    else if (action === 'like') haptics.light();
    else haptics.selection();
    const exit =
      action === 'like' ? { x: width * 1.3, y: 0 } : action === 'skip' ? { x: -width * 1.3, y: 0 } : action === 'must' ? { x: 0, y: -height } : { x: 0, y: height };
    Animated.timing(pan, { toValue: exit, duration: 180, useNativeDriver: false }).start(() => {
      void commit(action).finally(() => {
        pan.setValue({ x: 0, y: 0 });
        setBusy(false);
      });
    });
  };
  // Le geste est refait à chaque carte : il agit toujours sur la carte affichée.
  const responder = useMemo(
    () =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8,
      onPanResponderMove: (_event, gesture) => pan.setValue({ x: gesture.dx, y: gesture.dy }),
      onPanResponderRelease: (_event, gesture) => {
        // Le sens dominant du geste décide : côté = envie / passer, haut = incontournable, bas = pourquoi pas.
        const sideways = Math.abs(gesture.dx) >= Math.abs(gesture.dy);
        if (sideways && gesture.dx > SWIPE_THRESHOLD) decide('like');
        else if (sideways && gesture.dx < -SWIPE_THRESHOLD) decide('skip');
        else if (!sideways && gesture.dy < -SWIPE_THRESHOLD) decide('must');
        else if (!sideways && gesture.dy > SWIPE_THRESHOLD) decide('maybe');
        else Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
      },
      onPanResponderTerminate: () => Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [current, busy, mustLeft],
  );

  const undo = async () => {
    const last = history[history.length - 1];
    if (!last || busy) return;
    const idea = polarKeyOf(last.placeId);
    if (idea && last.action !== 'skip') await removeIdea(tripId, ideaKey(t(`discover.polar.${idea}`)), me.id);
    else if (last.action === 'like' || last.action === 'must') await removeWish(tripId, last.placeId, me.id);
    else if (last.action === 'maybe') await removeMaybe(tripId, last.placeId, me.id);
    else await unskipPlace(tripId, me.id, last.placeId);
    setHistory((list) => list.slice(0, -1));
    setIndex((value) => Math.max(0, value - 1));
  };

  const restart = async () => {
    await unskipPlace(tripId, me.id);
    setHistory([]);
    setIndex(0);
    setRound((value) => value + 1);
  };

  /** Le paquet suivant : ni ce qu'on a aimé, ni ce qu'on a passé. */
  const again = () => {
    setHistory([]);
    setIndex(0);
    setRound((value) => value + 1);
  };

  const pickFamily = (key: ExploreKey | null) => {
    if (busy) return;
    setHistory([]);
    setIndex(0);
    setFamily(key as FamilyKey | null);
  };

  const widen = () => {
    setHistory([]);
    setIndex(0);
    setWide(true);
  };

  const likedIds = history.filter((item) => item.action === 'like' || item.action === 'must').map((item) => item.placeId);
  const mustCount = history.filter((item) => item.action === 'must').length;
  const maybeCount = history.filter((item) => item.action === 'maybe').length;
  const header = (
    <ScreenHeader
      title={t('discover.swipe.title')}
      subtitle={current ? t('discover.swipe.progress', { current: index + 1, total: deck.length }) : undefined}
      back
      right={
        <>
        <PrepNextButton />
        <WishesHeart tripId={tripId} count={(data.myRow?.wishes.length ?? 0) + (data.myRow?.ideas?.length ?? 0)} />
        </>
      }
    />
  );
  const pills =
    families.length > 1 ? <FamilyPills families={families} value={family} onChange={pickFamily} anyLabel={mine.length > 0 ? t('discover.explore.forMe') : t('discover.families.any')} testID="swipe-family" /> : null;

  // --- Fin du paquet (ou rien à proposer) -------------------------------------------------------
  if (!current) {
    const others = data.profiles.filter((profile) => profile.userId !== me.id);
    const shared = deck
      .filter((entry) => likedIds.includes(entry.place.id))
      .map((entry) => ({
        entry,
        names: others.filter((profile) => profile.wishes.some((wish) => wish.placeId === entry.place.id)).map((profile) => usersById[profile.userId]?.name ?? '?'),
      }))
      .filter((item) => item.names.length > 0);
    const nothing = candidates.length + polar.length === 0;
    const more = !open && !nothing && themes.length + eventTastes.length > 0;
    // Aucun lieu connu pour ces thèmes ici : on le dit (ce n'est pas « déjà tout vu »).
    const known = datesOnly ? 0 : poolOf(false).length + polar.length;
    const seenIds = new Set([...(data.myRow?.wishes ?? []), ...(data.myRow?.maybes ?? [])].map((wish) => wish.placeId).concat(skipped ?? []));
    const left = datesOnly && !open ? 0 : poolOf(open).filter(({ place }) => !seenIds.has(place.id) && (place.source === 'catalog' || !open || knownPlacePhoto(place) !== null)).length;
    const missing = open || datesOnly || nothing ? [] : themesWithoutIdeas([...polar.map((place) => ({ place }) as RankedPlace), ...poolOf(false)], mine);
    const noMatch = more && deck.length === 0 && known === 0;
    // Bivouac, petit village… : on le dit, et on propose la suite utile.
    const few = !open && !datesOnly && known < FEW_IDEAS && (deck.length === 0 || wild);
    return (
      <Screen scroll padded={false} header={header} testID="swipe-screen">
        {pills}
        <View style={{ gap: spacing.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
          <EmptyState
            icon={likedIds.length > 0 ? 'heart' : 'checkmark-circle-outline'}
            title={nothing ? t('discover.swipe.noneTitle') : noMatch && datesOnly ? t('discover.eventTastes.title') : noMatch ? t('discover.swipe.noMatchTitle') : deck.length === 0 ? t('discover.swipe.emptyTitle') : t('discover.swipe.doneTitle')}
            message={(nothing || noMatch) && wild && !datesOnly ? t('discover.tripStyles.noneWild') : nothing ? t('discover.swipe.noneHint') : noMatch && datesOnly ? t('discover.eventTastes.datesOnly') : noMatch ? t('discover.swipe.noMatchHint') : deck.length === 0 ? t(more ? 'discover.swipe.themesDone' : 'discover.swipe.emptyHint') : likedIds.length === 0 ? t('discover.swipe.doneNone') : tn('discover.swipe.doneLiked', likedIds.length)}
            testID="swipe-done"
          />
          {mustCount + maybeCount > 0 ? (
            <Text variant="callout" tone="secondary" align="center" testID="swipe-summary">
              {[mustCount > 0 ? tn('discover.swipe.doneMust', mustCount) : null, maybeCount > 0 ? tn('discover.swipe.doneMaybe', maybeCount) : null].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
          {missing.length > 0 && !noMatch ? (
            <Text variant="callout" tone="secondary" align="center" testID="swipe-missing">
              {t('discover.swipe.missing', { themes: missing.map(themeLabel).join(', ') })}
            </Text>
          ) : null}
          {family ? <Button title={t('discover.explore.otherFamilies')} variant="accent" icon="shuffle" onPress={() => pickFamily(null)} testID="swipe-any-family" /> : null}
          <EventTastesCard tripId={tripId} tastes={eventTastes} data={data} />
          {shared.length > 0 ? (
            <Card testID="swipe-shared">
              <Text variant="headline" accessibilityRole="header">
                {t('discover.swipe.sharedTitle')}
              </Text>
              <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                {shared.map(({ entry, names }) => (
                  <View key={entry.place.id} style={[styles.row, { gap: spacing.sm }]}>
                    <Icon name="heart" size={16} tone="accent" />
                    <Text variant="callout" style={styles.flex}>
                      {entry.place.name}
                      <Text variant="footnote" tone="secondary">{`  ${t('discover.swipe.sharedWith', { names: joinNames(names) })}`}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
          {few ? <Button title={t('discover.tripStyles.toProgram')} variant="accent" icon="calendar-outline" onPress={() => router.replace(programPath(tripId))} testID="swipe-program" /> : null}
          {nothing ? (
            <>
              <Button title={t('discover.swipe.explore')} variant={few ? 'tonal' : undefined} icon="compass-outline" onPress={() => router.navigate(`/trip/${tripId}/discover`)} testID="swipe-explore" />
              <Button title={t('discover.swipe.writeWish')} variant="tonal" icon="create-outline" onPress={() => router.replace(`/trip/${tripId}/wishes?show=mine&add=1`)} testID="swipe-write" />
            </>
          ) : (
            <Text variant="footnote" tone="secondary" align="center">
              {t('discover.swipe.privacy')}
            </Text>
          )}
          {deck.length > 0 && left > 0 ? <Button title={t('discover.swipe.again')} icon="albums-outline" variant="accent" onPress={again} testID="swipe-again" /> : null}
          {more ? <Button title={t('discover.swipe.wider')} variant={noMatch && !few ? 'accent' : 'tonal'} icon="albums-outline" onPress={widen} testID="swipe-wider" /> : null}
          {noMatch ? <Button title={t('discover.swipe.changeThemes')} variant="tonal" onPress={() => router.replace(themesPath(tripId))} testID="swipe-themes" /> : null}
          {nothing || noMatch ? null : <Button title={t('discover.swipe.seeWishes')} icon="heart-outline" onPress={() => router.replace(`/trip/${tripId}/wishes?show=mine`)} testID="swipe-see-wishes" />}
          {history.length > 0 ? (
            <Button title={t('discover.swipe.undo')} variant="ghost" icon="arrow-undo-outline" onPress={() => void undo()} testID="swipe-undo-end" />
          ) : null}
          {(skipped?.length ?? 0) > 0 ? (
            <Button title={t('discover.swipe.restart')} variant="ghost" icon="refresh-outline" onPress={() => void restart()} testID="swipe-restart" />
          ) : null}
        </View>
      </Screen>
    );
  }

  // --- Carte en cours ------------------------------------------------------------------------
  const { place, likedBy, wishedBy, mustBy, distanceMeters } = current;
  const distance = center?.kind === 'lodging' && distanceMeters !== null ? t('discover.swipe.distance', { distance: formatDistance(distanceMeters) }) : null;
  const idea = polarKeyOf(place.id) !== null;
  const facts = [idea ? t('discover.polar.label') : kindLabel(place.kind, place.topKind, place.name), distance, durationLabel(place.durationMin) || null, place.price !== null ? priceLabel(place.price) : null].filter(
    (part): part is string => !!part,
  );
  const nameOf = (id: string) => (id === me.id ? t('discover.group.you') : (usersById[id]?.name ?? '?'));
  const peopleWithThemes = data.profiles.filter((profile) => profile.themes.length > 0).length;
  const reason =
    mustBy.length > 0
      ? mustBy.length === 1 && mustBy[0] === me.id
        ? t('discover.screen.mustMine')
        : t('discover.screen.mustOf', { names: joinNames(mustBy.map(nameOf)) })
      : wishedBy.length > 0
      ? wishedBy.length === 1 && wishedBy[0] === me.id
        ? t('discover.screen.wishMine')
        : t('discover.screen.wishOf', { names: joinNames(wishedBy.map(nameOf)) })
      : likedBy.length > 0
        ? likedBy.length === peopleWithThemes && peopleWithThemes > 1
          ? t('discover.screen.matchEveryone')
          : // Seul (ou seul concerné) : tout vient de mes thèmes, inutile de l'écrire sur chaque carte.
            likedBy.length === 1 && likedBy[0] === me.id
            ? null
            : t('discover.screen.matchFor', { names: joinNames(likedBy.map(nameOf)) })
        : null;
  const rotate = pan.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-12deg', '-1.5deg', '9deg'] });
  const likeOpacity = pan.x.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });
  const skipOpacity = pan.x.interpolate({ inputRange: [-SWIPE_THRESHOLD, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const mustOpacity = pan.y.interpolate({ inputRange: [-SWIPE_THRESHOLD, -20], outputRange: [1, 0], extrapolate: 'clamp' });
  const maybeOpacity = pan.y.interpolate({ inputRange: [20, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: 'clamp' });

  const footer = (
    <View style={{ gap: spacing.xs, paddingBottom: spacing.sm }}>
      <View style={[styles.actions, { gap: spacing.sm }]}>
        <RoundButton icon="close" label={t('discover.swipe.skip')} caption={t('discover.swipe.skipShort')} size={68} background={colors.surface} color={colors.textSecondary} border={colors.border} onPress={() => decide('skip')} testID="swipe-skip" />
        {idea ? null : <RoundButton icon="thumbs-up-outline" label={t('discover.swipe.maybe')} caption={t('discover.swipe.maybeShort')} size={48} background={colors.surface} color={colors.primary} border={colors.border} onPress={() => decide('maybe')} testID="swipe-maybe" />}
        <RoundButton
          icon="arrow-undo"
          label={t('discover.swipe.undo')}
          caption={t('discover.swipe.undoShort')}
          size={40}
          background={colors.surfaceAlt}
          color={history.length > 0 ? colors.textSecondary : colors.border}
          disabled={history.length === 0}
          onPress={() => void undo()}
          testID="swipe-undo"
        />
        {idea ? null : <RoundButton
          icon="star"
          label={tn('discover.swipe.mustA11y', mustLeft)}
          caption={t('discover.swipe.mustShort', { count: mustLeft })}
          size={48}
          background={mustLeft > 0 ? colors.primary : colors.surfaceAlt}
          color={mustLeft > 0 ? colors.onPrimary : colors.border}
          onPress={() => decide('must')}
          testID="swipe-must"
        />}
        <RoundButton icon="heart" label={t('discover.swipe.like')} caption={t('discover.swipe.likeShort')} size={68} background={colors.accent} color={colors.onAccent} onPress={() => decide('like')} testID="swipe-like" />
      </View>
    </View>
  );

  return (
    <Screen header={header} footer={footer} padded={false} testID="swipe-screen">
      {pills}
      {/* Une ligne : d'où l'on regarde, et de quoi changer ses thèmes (premier temps de l'étape). */}
      <View style={[styles.row, styles.between, { paddingHorizontal: spacing.lg, gap: spacing.md }]}>
        <Text variant="footnote" tone="secondary" numberOfLines={2} style={styles.flex} testID="swipe-around">
          {center?.kind === 'lodging' ? t('discover.swipe.aroundLodging') : t('discover.swipe.aroundCenter', { place: data.placeName })}
        </Text>
        <PressableScale onPress={() => router.replace(themesPath(tripId))} accessibilityRole="button" style={[styles.row, styles.details]} testID="swipe-themes">
          <Text variant="footnote" weight="semibold" tone="primary">
            {t('discover.swipe.changeThemes')}
          </Text>
        </PressableScale>
        <InfoButton
          title={t('discover.swipe.title')}
          lines={[t('discover.swipe.helpLike'), tn('discover.swipe.helpMust', mustQuota(tripDays)), t('discover.swipe.helpMaybe'), t('discover.swipe.helpSkip'), t('discover.swipe.privacy')]}
          testID="swipe-info"
        />
      </View>
      <View style={[styles.flex, { marginHorizontal: spacing.xl, marginTop: spacing.sm, marginBottom: spacing.md }]}>
      <View style={[StyleSheet.absoluteFill, styles.under, { backgroundColor: brand.colors.soleil, borderRadius: 28 }]} />
      {/* La photo prend toute la carte ; le nom et les infos sont posés dessus, en bas. */}
      <Animated.View
        {...responder.panHandlers}
        style={[
          styles.card,
          { transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }], borderRadius: 28, backgroundColor: colors.surfaceAlt },
        ]}
        testID={`swipe-card-${place.id}`}>
        {photo ? (
          <RemoteImage
            source={{ uri: photo.url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            accessibilityLabel={photo.illustration ? t('discover.place.illustrationA11y', { dish: photo.illustration }) : t('discover.place.photoA11y', { name: place.name })}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <PlainCard key={place.id} place={place} />
        )}
        {photo?.illustration || (!photo && kindDrawing(place)) ? (
          <View style={[styles.badge, { backgroundColor: colors.inverseSurface, borderRadius: radius.pill, paddingHorizontal: spacing.sm }]}>
            <Text variant="caption" weight="semibold" style={{ color: colors.onInverseSurface }}>
              {t('discover.place.illustration')}
            </Text>
          </View>
        ) : null}
        <Animated.View style={[styles.stamp, styles.stampLike, { opacity: likeOpacity, borderColor: colors.accent, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="accent">
            {t('discover.swipe.likeStamp')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampSkip, { opacity: skipOpacity, borderColor: colors.textSecondary, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="secondary">
            {t('discover.swipe.skipStamp')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampMust, { opacity: mustOpacity, borderColor: colors.primary, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="primary">
            {t('discover.swipe.mustStamp')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampMaybe, { opacity: maybeOpacity, borderColor: colors.primary, backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <Text variant="headline" tone="primary">
            {t('discover.swipe.maybeStamp')}
          </Text>
        </Animated.View>
        <View style={[styles.caption, { backgroundColor: colors.overlay, padding: spacing.lg, gap: 2 }]}>
          {reason ? (
            <Text variant="caption" weight="semibold" numberOfLines={1} style={{ color: colors.onMedia }}>
              {reason}
            </Text>
          ) : null}
          <Text variant="title" numberOfLines={2} style={{ color: colors.onMedia }}>
            {place.name}
          </Text>
          <Text variant="subhead" numberOfLines={1} style={{ color: colors.onMedia }}>
            {facts.join(' · ')}
          </Text>
          <View style={[styles.row, styles.between, { marginTop: spacing.xs }]}>
            {idea ? <View /> : <EscaleStars place={place} onMedia />}
            <PressableScale
              onPress={() => router.push(idea ? excursionsPath(tripId) : placePath(tripId, place.id))}
              accessibilityRole="button"
              accessibilityLabel={t(idea ? 'discover.polar.find' : 'discover.swipe.details')}
              style={[styles.row, styles.details, { gap: spacing.xs }]}
              testID="swipe-details">
              <Text variant="callout" weight="semibold" style={{ color: colors.onMedia }}>
                {t(idea ? 'discover.polar.find' : 'discover.swipe.details')}
              </Text>
              <Icon name="chevron-forward" size={16} color={colors.onMedia} />
            </PressableScale>
          </View>
          {photo ? (
            <Text variant="caption" numberOfLines={1} style={{ color: colors.onMedia }}>
              {t('discover.place.photoCredit', { credit: photoCredit(photo) })}
            </Text>
          ) : null}
        </View>
      </Animated.View>
      </View>
    </Screen>
  );
}

function RoundButton({
  icon,
  label,
  caption,
  background,
  color,
  border,
  size = 64,
  disabled = false,
  onPress,
  testID,
}: {
  icon: 'close' | 'heart' | 'arrow-undo' | 'star' | 'thumbs-up-outline';
  label: string;
  /** Un ou deux mots sous le bouton : on n'a pas à deviner les gestes. */
  caption: string;
  background: string;
  color: string;
  border?: string;
  size?: number;
  disabled?: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} style={styles.roundWrap} testID={testID}>
      <View style={[styles.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: background, borderColor: border ?? 'transparent', borderWidth: border ? 1 : 0 }]}>
        <Icon name={icon} size={Math.round(size * 0.45)} color={color} />
      </View>
      <Text variant="caption" tone="secondary" numberOfLines={1}>
        {caption}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  under: { transform: [{ rotate: '3deg' }] },
  card: { flex: 1, overflow: 'hidden' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  details: { minHeight: 44 },
  badge: { position: 'absolute', top: 8, left: 8, paddingVertical: 3, opacity: 0.9 },
  stamp: { position: 'absolute', top: 16, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 6 },
  stampLike: { left: 16, transform: [{ rotate: '-8deg' }] },
  stampSkip: { right: 16, transform: [{ rotate: '8deg' }] },
  stampMust: { top: '40%', alignSelf: 'center' },
  stampMaybe: { top: 64, alignSelf: 'center' },
  actions: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  roundWrap: { alignItems: 'center', gap: 2, minWidth: 56, minHeight: 44 },
  round: { alignItems: 'center', justifyContent: 'center' },
});
