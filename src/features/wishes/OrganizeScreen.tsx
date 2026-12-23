import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { useTripContext, type TripContext } from '@/data/hooks';
import { applyHints, type WishHint } from '@/domain/aiHints';
import { formatDayLong, formatMonthYear, formatTime, todayISO } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import { matchingWish, toFixedEvent, type LocalEvent } from '@/domain/localEvents';
import { profilesForViewer } from '@/domain/interests';
import { canView, GROUP, PRIVATE } from '@/domain/permissions';
import {
  collectDraftWishes,
  draftDays,
  draftProgram,
  type DraftDay,
  type DraftSlot,
  type DraftWish,
  type FixedEvent,
  type FreeMoment,
  type PlannedItem,
} from '@/domain/programDraft';
import { seaLevelOf, wantsSea, type DaySea } from '@/domain/sea';
import type { DayWeather, WeatherKind } from '@/domain/weather';
import { errorMessage } from '@/features/common/errorMessage';
import { discoverPath } from '@/features/discover/discoverDisplay';
import { clearSlotTarget, setSlotTarget } from '@/features/discover/slotTarget';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { levelLabel, useTripBudget } from '@/features/discover/useTripBudget';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { AiHelpError, askWishHints } from '@/services/aiHelp';
import { haptics } from '@/services/haptics';
import { eventsSearchUrl, findLocalEvents, LocalEventsError, openEventLink } from '@/services/localEvents';
import { isBackendConfigured } from '@/services/sync/client';
import { addDraftToPlanning, type DraftPlanItem } from '@/services/program';
import { findPlace, tripSea, tripWeather, type TripWeather } from '@/services/weather';
import {
  Badge,
  Button,
  Card,
  CheckCircle,
  Divider,
  EmptyState,
  Icon,
  InfoButton,
  Screen,
  ScreenHeader,
  SwitchRow,
  PressableScale,
  Text,
  useTheme,
  useToast,
  type IconName,
} from '@/ui';

import { LocalEventsSection } from './LocalEventsSection';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

const WEATHER_ICONS: Record<WeatherKind, IconName> = {
  sun: 'sunny-outline',
  cloud: 'partly-sunny-outline',
  fog: 'cloud-outline',
  drizzle: 'rainy-outline',
  rain: 'rainy-outline',
  snow: 'snow-outline',
  storm: 'thunderstorm-outline',
};

const slotKey = (slot: DraftSlot) => (slot.kind === 'wish' ? slot.wish.key : slot.kind === 'event' ? slot.event.key : slot.meal);
const slotId = (slot: DraftSlot) => `${slot.startsAt}|${slotKey(slot)}`;

/** « Déjeuner », ou « Dîner : Fruits de mer » quand une envie à table remplit le repas. */
type DayRow =
  | { at: string; slot: DraftSlot; free?: undefined; planned?: undefined }
  | { at: string; free: FreeMoment; slot?: undefined; planned?: undefined }
  | { at: string; planned: PlannedItem; slot?: undefined; free?: undefined };

/** Les lignes d'une journée dans l'ordre des heures : ce qui est déjà au programme, ce qui est proposé ET les cases vides. */
function dayRows(day: DraftDay): DayRow[] {
  const rows: DayRow[] = [
    ...day.slots.map((slot) => ({ at: slot.startsAt, slot })),
    ...day.free.map((free) => ({ at: free.startsAt, free })),
    ...day.planned.map((planned) => ({ at: planned.startsAt, planned })),
  ];
  return rows.sort((a, b) => a.at.localeCompare(b.at));
}

/** Repas réservé mais vide : ni lieu ni envie, « à choisir ». */
const isEmptyMeal = (slot: DraftSlot) => slot.kind === 'meal' && !slot.wish;

function slotTitle(slot: DraftSlot): string {
  if (slot.kind === 'wish') return slot.wish.title;
  if (slot.kind === 'event') return slot.event.title;
  const meal = t(`wishes.organizeScreen.${slot.meal}`);
  return slot.wish ? `${meal} : ${slot.wish.title}` : meal;
}

/**
 * « Organiser » : brouillon de programme fait à partir des envies que la personne voit (les siennes
 * et celles partagées), de la météo et du planning. Rien n'est écrit tant qu'on ne touche pas
 * « Ajouter au planning ».
 */
export function OrganizeScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <OrganizeContent key={ctx.me.id} ctx={ctx} />;
}

function OrganizeContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  // Road trip : météo et événements de l'étape regardée.
  const focus = useFocusDestination(trip);
  const { spacing } = useTheme();
  const toast = useToast();
  const { profiles, places, center } = useDiscoverData(ctx);
  // Budget : les repas « à choisir » rappellent le niveau de prix qui tient dans l'enveloppe (repère).
  const budgetMax = useTripBudget(ctx).levels.max;
  const mealNote = budgetMax
    ? t('budget.mealNote', { level: levelLabel(budgetMax.mealLevel) })
    : t('wishes.organizeScreen.mealNote');
  const allEvents = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const events = useMemo(() => allEvents.filter((event) => canView(event, me.id, trip)), [allEvents, me.id, trip]);

  const titleById = useMemo(() => new Map(events.map((event) => [event.id, event.title])), [events]);
  // Revenu sur la proposition : la case qu'on voulait remplir n'est plus en attente.
  useEffect(() => clearSlotTarget(), []);

  const today = todayISO(new Date(), trip.timezone);
  const days = useMemo(() => draftDays(trip.startDate, trip.endDate, today), [trip.startDate, trip.endDate, today]);
  const daysKey = days.join(',');

  const baseWishes = useMemo(() => {
    const byId = new Map(places.map((place) => [place.id, place]));
    return collectDraftWishes(
      profiles,
      events.map((event) => event.title),
      (placeId) => byId.get(placeId) ?? null,
    );
  }, [profiles, places, events]);

  // Envies que TOUT le groupe voit déjà : seules celles-là peuvent aller au planning « pour le groupe »
  // sans élargir le partage choisi par leur auteur.
  const interestRows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const groupWishKeys = useMemo(() => {
    const byId = new Map(places.map((place) => [place.id, place]));
    const groupRows = interestRows.filter((row) => row.visibility === 'group');
    const shared = collectDraftWishes(profilesForViewer(groupRows, trip, me.id), [], (placeId) => byId.get(placeId) ?? null);
    return new Set(shared.map((wish) => wish.key));
  }, [interestRows, places, trip, me.id]);

  // Coup de main de l'IA : seulement connecté, voyage en ligne, en son nom (voir src/services/aiHelp.ts).
  const aiAvailable = useSyncState(
    (state) => isBackendConfigured() && state.accountUserId === me.id && state.onlineTripIds.includes(tripId),
  );
  const [hints, setHints] = useState<WishHint[] | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const wishes = useMemo(() => (hints ? applyHints(baseWishes, hints) : baseWishes), [baseWishes, hints]);

  const askAi = async () => {
    setAiBusy(true);
    try {
      const result = await askWishHints(tripId, baseWishes, me.id);
      setHints(result);
      setUnchecked(new Set());
      haptics.success();
    } catch (error) {
      const message = error instanceof AiHelpError ? t(`wishes.organizeScreen.aiProblem.${error.problem}`) : errorMessage(error);
      toast.show(message, { tone: 'danger' });
    } finally {
      setAiBusy(false);
    }
  };

  // Météo : centre de la ville du catalogue ou des étapes placées, sinon la destination cherchée par son nom.
  const [weather, setWeather] = useState<TripWeather | null>(null);
  const [point, setPoint] = useState<GeoPoint | null>(null);
  // La mer (eau, vagues) : seulement pour un voyage « Plage » ou « Bateau ».
  const [seaDays, setSeaDays] = useState<Map<string, DaySea>>(new Map());
  const withSea = wantsSea(trip.type);
  const centerKey = center ? `${center.latitude},${center.longitude}` : '';
  useEffect(() => {
    let alive = true;
    if (days.length === 0) return;
    void (async () => {
      const found: GeoPoint | null = center ?? (await findPlace(focus));
      if (alive) setPoint(found);
      const result: TripWeather = found
        ? await tripWeather(found, days, trip.timezone, today)
        : { days: [], status: 'unavailable' };
      if (alive) setWeather(result);
      if (found && withSea) {
        const sea = await tripSea(found, days, trip.timezone, today);
        if (alive) setSeaDays(new Map(sea.days.map((item) => [item.day, item])));
      }
    })();
    return () => {
      alive = false;
    };
    // `days` et `center` sont suivis par leurs clés (mêmes valeurs = pas de nouvel appel).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysKey, centerKey, focus, trip.timezone, today, withSea]);

  // Événements locaux (concerts, spectacles…) : mêmes conditions que l'IA (src/services/localEvents.ts).
  const [localEvents, setLocalEvents] = useState<LocalEvent[] | null>(null);
  const [eventsBusy, setEventsBusy] = useState(false);
  const [chosenEvents, setChosenEvents] = useState<Set<string>>(new Set());
  const eventMatches = useMemo(() => {
    const result = new Map<string, DraftWish>();
    for (const event of localEvents ?? []) {
      const wish = matchingWish(event, wishes);
      if (wish) result.set(event.id, wish);
    }
    return result;
  }, [localEvents, wishes]);
  const fixed = useMemo(
    () =>
      (localEvents ?? [])
        .filter((event) => chosenEvents.has(event.id))
        .map((event) => toFixedEvent(event, trip.timezone, eventMatches.get(event.id)?.key ?? null))
        .filter((event): event is FixedEvent => event !== null),
    [localEvents, chosenEvents, trip.timezone, eventMatches],
  );

  const findEvents = async () => {
    setEventsBusy(true);
    try {
      const found = await findLocalEvents(tripId, point, days, me.id);
      setLocalEvents(found);
    } catch (error) {
      const message = error instanceof LocalEventsError ? t(`wishes.events.problem.${error.problem}`) : errorMessage(error);
      toast.show(message, { tone: 'danger' });
    } finally {
      setEventsBusy(false);
    }
  };

  const toggleEvent = (event: LocalEvent, next: boolean) => {
    const copy = new Set(chosenEvents);
    if (next) copy.add(event.id);
    else copy.delete(event.id);
    setChosenEvents(copy);
  };

  const openLink = async (url: string) => {
    if (!(await openEventLink(url))) toast.show(t('wishes.events.cannotOpen'), { tone: 'danger' });
  };

  const draft = useMemo(
    () =>
      weather
        ? draftProgram({ days, timezone: trip.timezone, events, weather: weather.days, wishes, fixed, tripStart: trip.startDate })
        : null,
    [weather, days, trip.timezone, trip.startDate, events, wishes, fixed],
  );

  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  // Repas « à choisir » (sans lieu ni envie) : PAS cochés d'office, on les coche si on y tient.
  const [checkedMeals, setCheckedMeals] = useState<Set<string>>(new Set());
  // `null` : pas encore touché ; « pour le groupe » d'office seulement si tout ce qui est coché l'est déjà.
  const [forGroupChoice, setForGroupChoice] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const isChecked = (slot: DraftSlot) => (isEmptyMeal(slot) ? checkedMeals.has(slotId(slot)) : !unchecked.has(slotId(slot)));
  const checkedSlots = useMemo(
    () =>
      draft
        ? draft.days
            .flatMap((day) => day.slots)
            .filter((slot) => (isEmptyMeal(slot) ? checkedMeals.has(slotId(slot)) : !unchecked.has(slotId(slot))))
        : [],
    [draft, unchecked, checkedMeals],
  );

  const narrowSources = checkedSlots.some((slot) => slot.kind !== 'event' && !!slot.wish && !groupWishKeys.has(slot.wish.key));
  const forGroup = forGroupChoice ?? !narrowSources;

  // Case vide touchée : Explorer s'ouvre en sachant pour quel moment, avec le partage de la proposition.
  const chooseFor = (day: string, free: FreeMoment) => {
    setSlotTarget({ tripId, userId: me.id, day, moment: free.moment, visibility: forGroup ? 'group' : 'private' });
    router.dismissTo(discoverPath(tripId));
  };

  const toggle = (slot: DraftSlot, next: boolean) => {
    if (isEmptyMeal(slot)) {
      const meals = new Set(checkedMeals);
      if (next) meals.add(slotId(slot));
      else meals.delete(slotId(slot));
      setCheckedMeals(meals);
      return;
    }
    const copy = new Set(unchecked);
    if (next) copy.delete(slotId(slot));
    else copy.add(slotId(slot));
    setUnchecked(copy);
  };

  const save = async () => {
    if (checkedSlots.length === 0) {
      toast.show(t('wishes.organizeScreen.nothingChecked'));
      return;
    }
    const items: DraftPlanItem[] = checkedSlots.map((slot) =>
      slot.kind === 'wish'
        ? { title: slot.wish.title, startsAt: slot.startsAt, endsAt: slot.endsAt, point: slot.wish.point }
        : slot.kind === 'event'
          ? {
              title: slot.event.title,
              startsAt: slot.startsAt,
              endsAt: slot.endsAt,
              point: slot.event.point,
              location: slot.event.venue,
              notes: t('wishes.events.planNote', { url: slot.event.url }),
            }
          : {
            title: slotTitle(slot),
            startsAt: slot.startsAt,
            endsAt: slot.endsAt,
            point: slot.wish?.point ?? null,
            notes: slot.wish ? '' : mealNote,
            noReminder: !slot.wish,
          },
    );
    setSaving(true);
    try {
      await addDraftToPlanning(tripId, items, forGroup ? GROUP : PRIVATE, me.id);
      haptics.success();
      toast.show(tn('wishes.organizeScreen.addedToast', items.length), { tone: 'success' });
      router.dismissTo(`/trip/${tripId}/planning`);
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <ScreenHeader
      title={t('wishes.organizeScreen.title')}
      back
      right={
        <InfoButton title={t('wishes.organizeScreen.title')} lines={[t('wishes.organizeScreen.info')]} testID="organize-info" />
      }
    />
  );

  if (days.length === 0) {
    return (
      <Screen header={header} testID="organize-screen">
        <EmptyState icon="calendar-outline" title={t('wishes.organizeScreen.noDays')} testID="organize-no-days" />
      </Screen>
    );
  }

  return (
    <Screen scroll header={header} testID="organize-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        {!draft ? (
          <View style={[styles.row, { gap: spacing.sm, padding: spacing.lg }]} testID="organize-loading">
            <ActivityIndicator />
            <Text tone="secondary">{t('wishes.organizeScreen.loading')}</Text>
          </View>
        ) : (
          <>
            {wishes.length === 0 ? (
              <Card testID="organize-empty">
                <Text variant="headline" accessibilityRole="header">
                  {t('wishes.organizeScreen.emptyTitle')}
                </Text>
                <Text variant="callout" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t('wishes.organizeScreen.emptyBody')}
                </Text>
                <View style={[styles.row, styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
                  <Button
                    title={t('wishes.organizeScreen.openWishes')}
                    icon="bulb-outline"
                    size="sm"
                    onPress={() => router.dismissTo(`/trip/${tripId}/wishes?show=mine`)}
                    testID="organize-open-wishes"
                  />
                  <Button
                    title={t('wishes.organizeScreen.openIdeas')}
                    icon="compass-outline"
                    variant="secondary"
                    size="sm"
                    onPress={() => router.dismissTo(discoverPath(tripId))}
                    testID="organize-open-ideas"
                  />
                </View>
              </Card>
            ) : null}
            {weather && weather.status !== 'ok' ? (
              <Text variant="footnote" tone="secondary" testID="organize-weather-note">
                {weather.status === 'unavailable' ? t('wishes.organizeScreen.noWeather') : t('wishes.organizeScreen.offlineWeather')}
              </Text>
            ) : null}

            {aiAvailable ? (
              <View style={[styles.row, { gap: spacing.sm }]}>
                {hints ? (
                  <View testID="organize-ai-done">
                    <Badge text={t('wishes.organizeScreen.aiDone')} tone="primary" />
                  </View>
                ) : (
                  <Button
                    title={aiBusy ? t('wishes.organizeScreen.aiBusy') : t('wishes.organizeScreen.ai')}
                    icon="sparkles-outline"
                    variant="secondary"
                    size="sm"
                    accessibilityLabel={t('wishes.organizeScreen.aiA11y')}
                    onPress={() => void askAi()}
                    disabled={aiBusy}
                    testID="organize-ai"
                  />
                )}
                <InfoButton title={t('wishes.organizeScreen.aiInfoTitle')} lines={[t('wishes.organizeScreen.aiInfo')]} testID="organize-ai-info" />
              </View>
            ) : null}

            <LocalEventsSection
              available={aiAvailable}
              events={localEvents}
              busy={eventsBusy}
              chosen={chosenEvents}
              matches={eventMatches}
              onFind={() => void findEvents()}
              onToggle={toggleEvent}
              onOpen={(event) => void openLink(event.url)}
              onSearchWeb={() => void openLink(eventsSearchUrl(focus, formatMonthYear(days[0])))}
            />

            {draft.clashes.length > 0 ? (
              <Card testID="organize-clashes">
                <Text variant="headline">{t('wishes.events.clashTitle')}</Text>
                <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t('wishes.events.clashHint')}
                </Text>
                <Text style={{ marginTop: spacing.sm }}>{draft.clashes.map((event) => event.title).join(' · ')}</Text>
              </Card>
            ) : null}

            {draft.days.map((day) => (
              <View key={day.day} style={{ gap: spacing.sm }} testID={`organize-day-${day.day}`}>
                <View style={[styles.row, styles.between]}>
                  <Text variant="headline" accessibilityRole="header" style={styles.flex}>
                    {formatDayLong(day.day)}
                  </Text>
                  {day.weather ? <WeatherPill weather={day.weather} /> : null}
                </View>
                {seaDays.get(day.day) ? <SeaPill sea={seaDays.get(day.day) as DaySea} /> : null}
                <Card padding="none">
                  {dayRows(day).map((row, index) => (
                    <View key={row.free ? `free-${row.free.moment}` : row.planned ? `planned-${row.planned.id}` : slotId(row.slot)}>
                      {index > 0 ? <Divider inset={spacing.lg} /> : null}
                      {row.free ? (
                        <FreeRow day={day.day} free={row.free} timezone={trip.timezone} onChoose={() => chooseFor(day.day, row.free)} />
                      ) : row.planned ? (
                        <PlannedRow item={row.planned} title={titleById.get(row.planned.id) ?? ''} timezone={trip.timezone} />
                      ) : (
                        <SlotRow
                          mealNote={mealNote}
                          slot={row.slot}
                          timezone={trip.timezone}
                          checked={isChecked(row.slot)}
                          onToggle={(next) => toggle(row.slot, next)}
                          onFindFood={() => router.dismissTo(discoverPath(tripId))}
                          onOpenEvent={(url) => void openLink(url)}
                        />
                      )}
                    </View>
                  ))}
                </Card>
              </View>
            ))}

            {draft.leftOver.length > 0 ? (
              <Card testID="organize-leftover">
                <Text variant="headline">{t('wishes.organizeScreen.leftOverTitle')}</Text>
                <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t('wishes.organizeScreen.leftOverHint')}
                </Text>
                <Text style={{ marginTop: spacing.sm }}>{draft.leftOver.map((wish) => wish.title).join(' · ')}</Text>
              </Card>
            ) : null}

            <Card padding="none">
              <SwitchRow
                label={t('wishes.organizeScreen.forGroup')}
                description={narrowSources ? t('wishes.organizeScreen.forGroupNarrow') : t('wishes.organizeScreen.forGroupHint')}
                icon="people-outline"
                value={forGroup}
                onValueChange={setForGroupChoice}
                testID="organize-for-group"
              />
            </Card>

            {/* Sans envie et sans rien de coché, pas de bouton « Ajouter 0 créneau » : l'écran invite à choisir. */}
            {wishes.length === 0 && checkedSlots.length === 0 ? null : (
              <Button
                title={tn('wishes.organizeScreen.addToPlanning', checkedSlots.length)}
                icon="calendar"
                onPress={() => void save()}
                disabled={saving || checkedSlots.length === 0}
                fullWidth
                testID="organize-add"
              />
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

function WeatherPill({ weather }: { weather: DayWeather }) {
  const { spacing } = useTheme();
  const source = weather.source === 'forecast' ? t('wishes.organizeScreen.weatherForecast') : t('wishes.organizeScreen.weatherLastYear');
  const max = weather.tMax === null ? '–' : Math.round(weather.tMax);
  const min = weather.tMin === null ? '–' : Math.round(weather.tMin);
  return (
    <View
      style={[styles.row, { gap: spacing.xs }]}
      accessible
      accessibilityLabel={t('wishes.organizeScreen.weatherA11y', {
        day: formatDayLong(weather.day),
        kind: t(`wishes.kind.${weather.kind}`),
        max,
        min,
        source,
      })}
      testID={`organize-weather-${weather.day}`}>
      <Icon name={WEATHER_ICONS[weather.kind]} size={18} tone="secondary" />
      <Text variant="footnote">{`${max}° / ${min}°`}</Text>
      <Text variant="caption" tone="tertiary">
        {source}
      </Text>
    </View>
  );
}

function SeaPill({ sea }: { sea: DaySea }) {
  const { spacing } = useTheme();
  const source = sea.source === 'forecast' ? t('wishes.organizeScreen.weatherForecast') : t('wishes.organizeScreen.weatherLastYear');
  const level = seaLevelOf(sea.waveMax);
  const parts = [
    sea.waterTemp !== null ? t('wishes.organizeScreen.seaWater', { temp: Math.round(sea.waterTemp) }) : null,
    level ? t(`wishes.organizeScreen.seaLevel.${level}`) : null,
  ].filter((part): part is string => !!part);
  return (
    <View
      style={[styles.row, { gap: spacing.xs }]}
      accessible
      accessibilityLabel={t('wishes.organizeScreen.seaA11y', { text: parts.join(', '), source })}
      testID={`organize-sea-${sea.day}`}>
      <Icon name="water-outline" size={18} tone="secondary" />
      <Text variant="footnote">{parts.join(' · ')}</Text>
      <Text variant="caption" tone="tertiary">
        {source}
      </Text>
    </View>
  );
}

function SlotRow({
  slot,
  timezone,
  checked,
  onToggle,
  onFindFood,
  onOpenEvent,
  mealNote,
}: {
  slot: DraftSlot;
  timezone: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
  onFindFood: () => void;
  onOpenEvent: (url: string) => void;
  /** Texte « Restaurant à choisir ensemble », avec le niveau de prix du budget s'il y en a un. */
  mealNote: string;
}) {
  const { spacing } = useTheme();
  const time = `${formatTime(slot.startsAt, timezone)} – ${formatTime(slot.endsAt, timezone)}`;
  const title = slotTitle(slot);
  const toChoose = slot.kind === 'meal' && !slot.wish;
  return (
    <View style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}>
      <CheckCircle
        checked={checked}
        onToggle={onToggle}
        accessibilityLabel={t('wishes.organizeScreen.slotA11y', { time, title })}
        testID={`organize-slot-${slot.kind === 'meal' ? `${slot.day}-${slot.meal}` : slotKey(slot)}`}
      />
      <View style={[styles.flex, { gap: 2 }]}>
        <Text variant="footnote" tone="secondary">
          {time}
        </Text>
        <Text variant="body" weight={toChoose ? 'regular' : 'semibold'}>
          {title}
        </Text>
        {toChoose ? (
          <Text variant="footnote" tone="secondary">
            {mealNote}
          </Text>
        ) : slot.kind === 'event' ? (
          <View style={styles.row}>
            <Badge text={t('wishes.events.badge')} tone="primary" />
          </View>
        ) : slot.kind === 'wish' && slot.reason ? (
          <View style={styles.row}>
            <Badge text={t(`wishes.organizeScreen.reason.${slot.reason}`)} tone={slot.reason === 'shelter' ? 'neutral' : 'success'} />
          </View>
        ) : null}
      </View>
      {slot.kind === 'event' ? (
        <Button
          title={t('wishes.events.open')}
          variant="ghost"
          size="sm"
          accessibilityLabel={t('wishes.events.openA11y', { title })}
          onPress={() => onOpenEvent(slot.event.url)}
          testID={`organize-slot-open-${slot.event.key}`}
        />
      ) : null}
      {toChoose ? (
        <Button title={t('wishes.organizeScreen.findPlace')} variant="ghost" size="sm" onPress={onFindFood} testID={`organize-food-${slot.day}-${slot.meal}`} />
      ) : null}
    </View>
  );
}

/** Déjà au programme : la case est remplie. Rien à cocher (l'événement existe déjà). */
function PlannedRow({ item, title, timezone }: { item: PlannedItem; title: string; timezone: string }) {
  const { spacing } = useTheme();
  const time = `${formatTime(item.startsAt, timezone)} – ${formatTime(item.endsAt, timezone)}`;
  return (
    <View
      style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}
      accessible
      accessibilityLabel={t('wishes.organizeScreen.plannedA11y', { time, title })}
      testID={`organize-planned-${item.id}`}>
      <View style={styles.plannedIcon}>
        <Icon name="calendar" size={20} tone="success" />
      </View>
      <View style={[styles.flex, { gap: 2 }]}>
        <Text variant="footnote" tone="secondary">
          {time}
        </Text>
        <Text variant="body" weight="semibold">
          {title}
        </Text>
        <View style={styles.row}>
          <Badge text={t('wishes.organizeScreen.planned')} tone="success" />
        </View>
      </View>
    </View>
  );
}

/** Case vide : rien n'est prévu à ce moment-là. Toucher ouvre les idées ; on peut aussi la laisser libre. */
function FreeRow({ day, free, timezone, onChoose }: { day: string; free: FreeMoment; timezone: string; onChoose: () => void }) {
  const { spacing, colors } = useTheme();
  const time = `${formatTime(free.startsAt, timezone)} – ${formatTime(free.endsAt, timezone)}`;
  const title = t(`wishes.organizeScreen.free.${free.moment}`);
  return (
    <PressableScale
      onPress={onChoose}
      accessibilityRole="button"
      accessibilityLabel={t('wishes.organizeScreen.freeA11y', { title, time })}
      testID={`organize-free-${day}-${free.moment}`}>
      <View style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}>
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Icon name="add" size={16} tone="secondary" />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <Text variant="footnote" tone="secondary">
            {time}
          </Text>
          <Text variant="body" tone="secondary">
            {title}
          </Text>
        </View>
        <Text variant="callout" weight="semibold" tone="primary">
          {t('wishes.organizeScreen.choose')}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
  plannedIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  empty: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
