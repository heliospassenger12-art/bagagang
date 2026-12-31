import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { searchPlaces } from '@/domain/places';
import { eventPlaceKinds, FEW_IDEAS, featuredThemes, fittingEvents, fittingThemes, isWildStyle, tripStyle, trustsNearby, type Nearby } from '@/domain/themeGroups';
import { resortReachKm } from '@/domain/resortStay';
import { SWIPE_DECK_SIZE, swipeCenter, swipePool } from '@/domain/swipe';
import { isFromProfile } from '@/domain/profile';
import type { InterestTheme } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useNearby } from '@/features/stay/useNearby';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { addWish, removeWish, toggleMyTheme } from '@/services/discover';
import { toggleEventTaste, useEventTastes } from '@/services/eventTastes';
import { haptics } from '@/services/haptics';
import {
  Badge,
  Button,
  Card,
  Divider,
  Icon,
  IconButton,
  ListRow,
  Screen,
  ScreenHeader,
  SectionHeader,
  SelectRow,
  Text,
  TextField,
  useTheme,
  useToast,
  VisibilityBadge,
} from '@/ui';

import { BudgetEditor } from './BudgetEditor';
import { TeamEstimateCard } from './TeamEstimateCard';
import { kindLabel, placePath, programPath, swipePath } from './discoverDisplay';
import { PlaceThumb } from './PlaceThumb';
import { ThemePicker } from './ThemePicker';
import { TripStyleTitle } from './TripStyleTitle';
import { useDiscoverData } from './useDiscoverData';
import { useSwipeCandidates } from './useSwipeCandidates';
import { useWishShare } from './useWishShare';

/**
 * « Mes goûts » : thèmes aimés, lieux incontournables, et qui les voit (privé par défaut).
 * Avec `?welcome=1`, c'est l'étape facultative qui suit la création d'un voyage : on peut passer,
 * s'organiser seul, ou partager tout de suite avec le groupe.
 * Avec `?then=ideas` (étape « Envies » du fil, premier temps), il ne reste que les thèmes et leur partage : un
 * bouton en bas enchaîne sur « Ça vous tente ? ».
 */
export function InterestsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <InterestsContent key={ctx.me.id} ctx={ctx} />;
}

function InterestsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, members } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const params = useLocalSearchParams<{ welcome?: string | string[]; then?: string | string[] }>();
  const welcome = (Array.isArray(params.welcome) ? params.welcome[0] : params.welcome) === '1';
  const toIdeas = (Array.isArray(params.then) ? params.then[0] : params.then) === 'ideas';
  const data = useDiscoverData(ctx);
  const { myRow, places } = data;
  const [query, setQuery] = useState('');
  // La loupe des thèmes : `null` = fermée.
  const [themeQuery, setThemeQuery] = useState<string | null>(null);

  const style = tripStyle(trip);
  // En pleine nature, « Musées » venu de ma fiche ne compte pas (il reste gardé pour les autres voyages).
  const themes = useMemo(() => fittingThemes(myRow?.themes ?? [], style), [myRow, style]);
  const savedTastes = useEventTastes(tripId, me.id);
  const eventTastes = useMemo(() => fittingEvents(savedTastes, style), [savedTastes, style]);
  // Le catalogue peut finir d'arriver pendant qu'on choisit : dès le premier choix, la liste ne bouge plus sous le doigt.
  const nearbyNow = useNearby(ctx, places);
  const [settled, setSettled] = useState<{ nearby: Nearby | null } | null>(null);
  const nearby = settled ? settled.nearby : nearbyNow;
  const settle = () => setSettled((value) => value ?? { nearby: nearbyNow });
  // Combien d'idées « Ça vous tente ? » aurait à montrer (mêmes règles) : s'il y en a peu, on le dit AVANT.
  const candidates = useSwipeCandidates(ctx, places, data.resort);
  const known = useMemo(() => {
    const lodgings = data.steps.filter((step) => step.event.type === 'lodging').map((step) => ({ ownerId: step.event.ownerId, point: step.point }));
    const center = swipeCenter(lodgings, data.city?.center ?? data.center, me.id, data.reachKm);
    // Des envies à dates (concert, festival) ont leur suite, même sans lieu connu.
    if (eventTastes.some((taste) => eventPlaceKinds([taste]).length === 0)) return FEW_IDEAS;
    const wanted = themes.length + eventTastes.length > 0 ? themes : featuredThemes(style);
    return swipePool(candidates, { themes: wanted, kinds: eventPlaceKinds(eventTastes), profiles: data.profiles, center, reachKm: data.reachKm, closeKm: data.resort && center ? resortReachKm(candidates, center.point, [SWIPE_DECK_SIZE, SWIPE_DECK_SIZE]) : null }).length;
  }, [candidates, data, eventTastes, me.id, themes, style]);
  const wild = isWildStyle(style);
  const wishes = useMemo(() => myRow?.wishes ?? [], [myRow]);
  const visibility = myRow?.visibility ?? 'private';
  const results = useMemo(() => {
    if (query.trim().length < 2) return [];
    const taken = new Set(wishes.map((wish) => wish.placeId));
    return searchPlaces(places, query).filter((place) => !taken.has(place.id)).slice(0, 6);
  }, [places, query, wishes]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const toggle = (theme: InterestTheme) => {
    settle();
    void run(() => toggleMyTheme(tripId, theme, me.id));
  };

  // Le choix est écrit sur cette page : un ajout ne le redemande pas.
  const { share } = useWishShare(ctx);

  const finish = async (group: boolean | null) => {
    if (group !== null) await share(group);
    else if (myRow) toast.show(t('discover.interests.saved'), { tone: 'success' });
    router.replace(`/trip/${tripId}`);
  };

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="wishes"
          sticker="cones"
          title={welcome ? t('discover.interests.welcomeTitle') : toIdeas ? t('discover.interests.stepTitle') : t('discover.interests.title')}
          back={!welcome}
          right={
            welcome ? (
              <Button title={t('discover.interests.skip')} variant="ghost" size="sm" onPress={() => void finish(null)} testID="interests-skip" />
            ) : undefined
          }
        />
      }
      footer={
        toIdeas ? (
          <View style={{ gap: spacing.xs }}>
            {known > 0 ? (
              <Button title={t('discover.interests.toIdeas')} variant="accent" size="lg" fullWidth onPress={() => router.replace(swipePath(tripId))} testID="interests-next" />
            ) : null}
            {known < FEW_IDEAS ? (
              <Button
                title={t('discover.tripStyles.toProgram')}
                variant={known > 0 ? 'ghost' : 'accent'}
                size={known > 0 ? 'md' : 'lg'}
                fullWidth
                onPress={() => router.replace(programPath(tripId))}
                testID="interests-program"
              />
            ) : null}
          </View>
        ) : undefined
      }
      testID="interests-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        {welcome ? (
          <Card testID="interests-welcome">
            <Badge text={t('discover.interests.welcomeStep')} tone="primary" />
            <Text variant="callout" tone="secondary" style={{ marginTop: spacing.sm }}>
              {t('discover.interests.welcomeBody')}
            </Text>
          </Card>
        ) : null}

        {/* --- Thèmes ----------------------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <TripStyleTitle trip={trip} meId={me.id} searching={themeQuery !== null} onToggleSearch={() => setThemeQuery((value) => (value === null ? '' : null))} />
          {themeQuery === null ? null : (
            <TextField
              accessibilityLabel={t('discover.themeSearch.open')}
              placeholder={t('discover.themeSearch.placeholder')}
              value={themeQuery}
              onChangeText={setThemeQuery}
              left={<Icon name="search-outline" size={18} tone="tertiary" />}
              autoFocus
              autoCorrect={false}
              maxLength={40}
              returnKeyType="search"
              testID="theme-search"
            />
          )}
          {toIdeas && known < FEW_IDEAS ? (
            <Text variant="callout" tone="secondary" testID="interests-few">
              {t(known > 0 ? (wild ? 'discover.tripStyles.fewWild' : 'discover.tripStyles.few') : wild ? 'discover.tripStyles.noneWild' : 'discover.tripStyles.none')}
            </Text>
          ) : null}
          {themes.length + eventTastes.length > 0 ? (
            <Text variant="footnote" tone="secondary" testID="interests-count">
              {tn('discover.interests.selectedCount', themes.length + eventTastes.length)}
            </Text>
          ) : null}
          {isFromProfile(myRow) ? (
            <Text variant="footnote" tone="secondary" testID="interests-from-profile">
              {t('discover.interests.fromProfile')}
            </Text>
          ) : null}
          <ThemePicker
            // Autre genre de voyage : les catégories mises en avant se rouvrent.
            key={style}
            style={style}
            nearby={nearby}
            query={themeQuery ?? ''}
            themes={themes}
            onToggle={toggle}
            events={{ chosen: eventTastes, onToggle: (taste) => {
                settle();
                void run(() => toggleEventTaste(tripId, taste, me.id));
              } }}
          />
          {trustsNearby(style, nearby) ? (
            <Text variant="footnote" tone="secondary" testID="interests-nearby">
              {t('discover.interests.nearby')}
            </Text>
          ) : null}
        </View>

        {/* --- Budget (privé ; se montre à part, jamais avec les goûts) ----------------------- */}
        {toIdeas ? null : (
          <>
            <BudgetEditor ctx={ctx} />
            <TeamEstimateCard ctx={ctx} budgetLink={false} />
          </>
        )}

        {/* --- Incontournables -------------------------------------------------------- */}
        {toIdeas ? null : (
          <View style={{ gap: spacing.sm }}>
            <SectionHeader title={t('discover.interests.wishesTitle')} style={{ marginTop: 0, marginBottom: 0 }} />
            <Card padding="none">
              {wishes.length === 0 ? (
                <Text tone="secondary" style={{ padding: spacing.lg }}>
                  {t('discover.interests.wishesEmpty')}
                </Text>
              ) : (
                wishes.map((wish, index) => (
                  <View key={wish.placeId}>
                    {index > 0 ? <Divider inset={spacing.lg} /> : null}
                    <ListRow
                      title={wish.name}
                      left={<Icon name="heart" tone="accent" />}
                      onPress={() => router.push(placePath(tripId, wish.placeId))}
                      right={
                        <IconButton
                          icon="close-circle-outline"
                          onPress={() => void run(() => removeWish(tripId, wish.placeId, me.id))}
                          accessibilityLabel={t('discover.interests.removeWish', { name: wish.name })}
                          testID={`wish-remove-${wish.placeId}`}
                        />
                      }
                      testID={`wish-${wish.placeId}`}
                    />
                  </View>
                ))
              )}
            </Card>
            {places.length > 0 ? (
              <TextField
                label={t('discover.interests.searchLabel')}
                placeholder={t('discover.interests.searchPlaceholder')}
                value={query}
                onChangeText={setQuery}
                left={<Icon name="search-outline" size={18} tone="tertiary" />}
                autoCorrect={false}
                returnKeyType="search"
                testID="wish-search"
              />
            ) : (
              <Text variant="footnote" tone="secondary">
                {t('discover.interests.searchNoCity')}
              </Text>
            )}
            {query.trim().length >= 2 ? (
              <Card padding="none" testID="wish-results">
                {results.length === 0 ? (
                  <Text tone="secondary" style={{ padding: spacing.lg }}>
                    {t('discover.interests.searchNoResult')}
                  </Text>
                ) : (
                  results.map((place, index) => (
                    <View key={place.id}>
                      {index > 0 ? <Divider inset={spacing.lg} /> : null}
                      <ListRow
                        title={place.name}
                        subtitle={kindLabel(place.kind, place.topKind, place.name)}
                        left={<PlaceThumb place={place} size={44} />}
                        right={<Icon name="add-circle" size={26} tone="primary" />}
                        accessibilityLabel={t('discover.interests.addWish', { name: place.name })}
                        onPress={() =>
                          void run(async () => {
                            await addWish(tripId, place, me.id);
                            haptics.success();
                            setQuery('');
                          })
                        }
                        testID={`wish-add-${place.id}`}
                      />
                    </View>
                  ))
                )}
              </Card>
            ) : null}
          </View>
        )}

        {/* --- Qui voit mes goûts ? (étape du fil, seul en voyage : personne à qui le dire) --- */}
        {toIdeas && members.length < 2 ? null : (
          <View style={{ gap: spacing.sm }}>
            <View style={styles.between}>
              <Text variant="title2" accessibilityRole="header">
                {t('discover.interests.shareTitle')}
              </Text>
              <VisibilityBadge visibility={visibility} sharedWithCount={myRow?.sharedWith.length ?? 0} editable={false} />
            </View>
            {welcome ? (
              <View style={{ gap: spacing.sm }}>
                <Button
                  title={t('discover.interests.welcomeShare')}
                  icon="people-outline"
                  onPress={() => void finish(true)}
                  fullWidth
                  testID="interests-welcome-share"
                />
                <Button
                  title={t('discover.interests.welcomeAlone')}
                  icon="lock-closed-outline"
                  variant="secondary"
                  onPress={() => void finish(false)}
                  fullWidth
                  testID="interests-welcome-alone"
                />
                <Text variant="footnote" tone="secondary">
                  {`${t('discover.interests.sharePrivateHint')} ${t('discover.interests.shareGroupHint')}`}
                </Text>
              </View>
            ) : (
              <Card padding="none">
                <SelectRow
                  title={t('discover.interests.sharePrivate')}
                  subtitle={t('discover.interests.sharePrivateHint')}
                  left={<Icon name="lock-closed-outline" tone="secondary" />}
                  selected={visibility === 'private'}
                  onPress={() => void share(false)}
                  testID="interests-share-private"
                />
                <Divider inset={spacing.lg} />
                <SelectRow
                  title={t('discover.interests.shareGroup')}
                  subtitle={t('discover.interests.shareGroupHint')}
                  left={<Icon name="people-outline" tone="secondary" />}
                  selected={visibility === 'group'}
                  onPress={() => void share(true)}
                  testID="interests-share-group"
                />
              </Card>
            )}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
