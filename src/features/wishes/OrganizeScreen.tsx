import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { useTripContext, type TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { applyHints, type WishHint } from '@/domain/aiHints';
import { formatDayLong, formatDayShort, formatMonthYear, formatTime, todayISO } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import { matchingWish, toFixedEvent, type LocalEvent } from '@/domain/localEvents';
import { profilesForViewer } from '@/domain/interests';
import { canView, GROUP, PRIVATE } from '@/domain/permissions';
import { AGENDA_HOUR_HEIGHT, agendaOffset, moveSpan } from '@/domain/dayAgenda';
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
import { discoverPath, findPlace as findKnownPlace, themesPath } from '@/features/discover/discoverDisplay';
import { clearSlotTarget, setSlotTarget } from '@/features/discover/slotTarget';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { levelLabel, useTripBudget } from '@/features/discover/useTripBudget';
import { planEventWhen } from '@/features/planning/excursionDisplay';
import { capitalize, planEventPath } from '@/features/planning/planDisplay';
import { TripUnavailable, useNextPrepStep, usePrepReturn } from '@/features/trip';
import { t, tn } from '@/i18n';
import { AiHelpError, askWishHints } from '@/services/aiHelp';
import { haptics } from '@/services/haptics';
import { orientation } from '@/services/orientation';
import { eventsSearchUrl, findLocalEvents, LocalEventsError, openEventLink } from '@/services/localEvents';
import { isBackendConfigured } from '@/services/sync/client';
import { addDraftToPlanning, type DraftPlanItem } from '@/services/program';
import { findPlace, tripSea, tripWeather, type TripWeather } from '@/services/weather';
import {
  Badge,
  Button,
  Card,
  CheckCircle,
  Chip,
  Divider,
  EmptyState,
  Icon,
  InfoButton,
  Screen,
  ScreenHeader,
  SegmentedControl,
  SwitchRow,
  PressableScale,
  Text,
  useTheme,
  useToast,
  type IconName,
} from '@/ui';

import { WIDE_HOUR } from '@/features/common/AgendaBoard';
import { AGENDA_GUTTER, DayAgenda, type AgendaBlock } from '@/features/common/DayAgenda';
import { LocalEventsSection } from './LocalEventsSection';
import { isRoadTrip } from '@/domain/roadTrip';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';
import { dayLegs, legPoints, plannedPoints, RideLine, rideText, stayBases, useRideSheet, withAnswer } from '@/features/rides';
import { useRides } from '@/services/rides';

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
interface DayRect {
  day: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
/** La date sous le doigt (avec un peu de marge au-dessus et en dessous), ou `null`. */
const dayAt = (rects: readonly DayRect[], x: number, y: number) =>
  rects.find((rect) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y - 8 && y <= rect.y + rect.height + 8)?.day ?? null;

/** Identité d'un créneau. Déplacé à la main, il garde celle d'origine (`oid`) : ses coches le suivent. */
const slotId = (slot: DraftSlot & { oid?: string }) => slot.oid ?? `${slot.startsAt}|${slotKey(slot)}`;
const slotTestID = (slot: DraftSlot) => `organize-slot-${slot.kind === 'meal' ? `${slot.day}-${slot.meal}` : slotKey(slot)}`;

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

const rowKeyOf = (row: DayRow) => (row.free ? `free-${row.free.moment}` : row.planned ? `planned-${row.planned.id}` : slotId(row.slot));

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
 * « Ajouter au planning ». Deux vues au choix, retenue sur ce téléphone : « Agenda » (une journée de 6 h à minuit,
 * par défaut) et « Liste » (toutes les journées à la suite). Mêmes données, mêmes gestes.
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
  const fromThread = usePrepReturn()?.step === 'program';
  const goNext = useNextPrepStep(ctx, 'program');
  const { spacing, colors } = useTheme();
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
  const eventById = useMemo(() => new Map(events.map((event) => [event.id, event])), [events]);
  /** Heures d'un événement déjà prévu ; « Heure à préciser » pour une excursion sans heure de rendez-vous. */
  const plannedTime = (item: PlannedItem) => {
    const event = eventById.get(item.id);
    const time = `${formatTime(item.startsAt, trip.timezone)} – ${formatTime(item.endsAt, trip.timezone)}`;
    return event ? planEventWhen(event, time, isRoadTrip(trip.destination)) : time;
  };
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
      // Un resto vu dans « Ça vous tente ? » vient du catalogue du séjour : sans lui, il serait placé hors des repas.
      (placeId) => byId.get(placeId) ?? findKnownPlace(placeId) ?? null,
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

  const baseDraft = useMemo(
    () =>
      weather
        ? draftProgram({
            days, timezone: trip.timezone, events, weather: weather.days, wishes, fixed, tripStart: trip.startDate,
            bases: stayBases(days, trip, events, center, knownStopPoint),
            plannedPoints: plannedPoints(events),
          })
        : null,
    [weather, days, trip, events, wishes, fixed, center],
  );

  // Créneaux déplacés à la main sur l'agenda (appui long puis glisser) : jour et heures choisis, par identité d'origine.
  const [moves, setMoves] = useState<Map<string, { day: string; startsAt: string; endsAt: string }>>(new Map());
  const draft = useMemo(() => {
    if (!baseDraft || moves.size === 0) return baseDraft;
    const all = baseDraft.days.flatMap((day) => day.slots).map((slot) => {
      const oid = slotId(slot);
      const moved = moves.get(oid);
      return moved ? { ...slot, ...moved, oid } : slot;
    });
    return {
      ...baseDraft,
      days: baseDraft.days.map((day) => {
        const slots = all.filter((slot) => slot.day === day.day).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
        // Une case vide recouverte par un créneau déplacé n'est plus proposée.
        const free = day.free.filter((moment) => !slots.some((slot) => slot.startsAt < moment.endsAt && slot.endsAt > moment.startsAt));
        return { ...day, slots, free };
      }),
    };
  }, [baseDraft, moves]);
  // Téléphone tourné (ou écran large) : plusieurs jours côte à côte, quatre au plus à l'écran.
  useFocusEffect(
    useCallback(() => {
      orientation.allowLandscape();
      return () => orientation.lockPortrait();
    }, []),
  );
  const window = useWindowDimensions();
  const sideBySide = days.length > 1 && window.width > window.height && window.width >= 560;
  const columnWidth = Math.max(150, Math.floor((window.width - spacing.lg * 2 - AGENDA_GUTTER) / Math.min(days.length, 4)));
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  // Jour dont un créneau est en train d'être glissé : sa colonne passe au-dessus des autres.
  const [dragDay, setDragDay] = useState<string | null>(null);
  const dayTabs = useRef(new Map<string, { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void } | null>());
  const dayRects = useRef<DayRect[]>([]);

  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  // Repas « à choisir » (sans lieu ni envie) : PAS cochés d'office, on les coche si on y tient.
  const [checkedMeals, setCheckedMeals] = useState<Set<string>>(new Set());
  // `null` : pas encore touché ; « pour le groupe » d'office seulement si tout ce qui est coché l'est déjà.
  const [forGroupChoice, setForGroupChoice] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const view = useSession((state) => state.organizeView ?? 'agenda');
  // Téléphone tourné : toujours l'agenda, sans le choix Agenda / Liste (la place manque en hauteur).
  const low = sideBySide && window.height < 500;
  const asAgenda = view === 'agenda' || low;
  const [pickedDay, setPickedDay] = useState<string | null>(null);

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

  // Comment aller d'un endroit au suivant : seulement entre ce que l'on garde.
  const legs = useMemo(
    () =>
      new Map(
        (draft?.days ?? []).map((day) => [
          day.day,
          dayLegs(day, { rowKey: slotId, kept: (slot) => !unchecked.has(slotId(slot)), events, timezone: trip.timezone, homeName: t('rides.home') }),
        ]),
      ),
    [draft, unchecked, events, trip.timezone],
  );
  const { find: findRide } = useRides(tripId, useMemo(() => legPoints([...legs.values()]), [legs]));
  const rideSheet = useRideSheet();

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
      // Venu du fil « Préparer le voyage » : l'étape est faite, on enchaîne (après la dernière : la page du voyage).
      if (fromThread) goNext();
      else router.dismissTo(`/trip/${tripId}/planning`);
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

  /** Le trajet qui mène à cette ligne, depuis l'endroit d'avant (ou le logement, le matin). */
  const rideTo = (day: string, row: DayRow) => {
    const leg = row.free ? undefined : legs.get(day)?.get(rowKeyOf(row));
    return leg ? withAnswer(leg, findRide) : null;
  };

  const listDay = (day: DraftDay) => (
    <View key={day.day} style={{ gap: spacing.sm }} testID={`organize-day-${day.day}`}>
      <DayHeading day={day} sea={seaDays.get(day.day)} />
      <Card padding="none">
        {dayRows(day).map((row, index) => {
          const ride = rideTo(day.day, row);
          return (
          <View key={rowKeyOf(row)}>
            {ride ? <RideLine step={ride} onPress={() => rideSheet.open(ride)} /> : index > 0 ? <Divider inset={spacing.lg} /> : null}
            {row.free ? (
              <FreeRow day={day.day} free={row.free} timezone={trip.timezone} onChoose={() => chooseFor(day.day, row.free)} />
            ) : row.planned ? (
              <PlannedRow item={row.planned} title={titleById.get(row.planned.id) ?? ''} time={plannedTime(row.planned)} />
            ) : (
              <SlotRow
                mealNote={mealNote}
                withRide={!!ride}
                slot={row.slot}
                timezone={trip.timezone}
                checked={isChecked(row.slot)}
                onToggle={(next) => toggle(row.slot, next)}
                onFindFood={() => router.dismissTo(discoverPath(tripId))}
                onOpenEvent={(url) => void openLink(url)}
              />
            )}
          </View>
          );
        })}
      </Card>
    </View>
  );

  /** Les blocs d'une journée pour l'agenda : mêmes lignes et mêmes gestes que la liste. */
  const blocksOf = (day: DraftDay): AgendaBlock[] =>
    dayRows(day).map((row): AgendaBlock => {
      const span = row.free ?? row.planned ?? row.slot;
      const time = `${formatTime(span.startsAt, trip.timezone)} – ${formatTime(span.endsAt, trip.timezone)}`;
      const ride = rideTo(day.day, row);
      const rideExtra = ride
        ? { label: `↳ ${rideText(ride.answer)}`, accessibilityLabel: t('rides.a11y', { from: ride.from.name, to: ride.to.name, ways: rideText(ride.answer) }), onPress: () => rideSheet.open(ride), testID: `ride-${ride.key}` }
        : undefined;
      const base = { startsAt: span.startsAt, endsAt: span.endsAt, time };
      if (row.free) {
        const title = t(`wishes.organizeScreen.free.${row.free.moment}`);
        return {
          ...base,
          key: `free-${row.free.moment}`,
          title,
          icon: 'add',
          tone: 'neutral',
          empty: true,
          action: t('wishes.organizeScreen.choose'),
          onPress: () => chooseFor(day.day, row.free),
          accessibilityLabel: t('wishes.organizeScreen.freeA11y', { title, time }),
          testID: `organize-free-${day.day}-${row.free.moment}`,
        };
      }
      if (row.planned) {
        const { id } = row.planned;
        const when = plannedTime(row.planned);
        const title = titleById.get(id) ?? '';
        return {
          ...base,
          time: when,
          key: `planned-${id}`,
          title,
          icon: 'calendar',
          tone: 'success',
          onPress: () => router.push(planEventPath(tripId, id)),
          accessibilityLabel: t('wishes.organizeScreen.plannedA11y', { time: when, title }),
          testID: `organize-planned-${id}`,
          extra: rideExtra,
        };
      }
      const { slot } = row;
      const title = slotTitle(slot);
      const checked = isChecked(slot);
      return {
        ...base,
        key: slotId(slot),
        title,
        icon: 'checkmark-circle',
        tone: slot.kind === 'meal' ? 'warning' : slot.kind === 'event' ? 'accent' : 'primary',
        checked,
        onPress: () => {
          haptics.selection();
          toggle(slot, !checked);
        },
        accessibilityLabel: t('wishes.organizeScreen.slotA11y', { time, title }),
        testID: slotTestID(slot),
        // Ces fonctions ne lisent les repères (`dayTabs`, `dayRects`) qu'au moment du geste, jamais pendant l'affichage.
        /* eslint-disable react-hooks/refs */
        drag:
          slot.kind === 'event'
            ? undefined
            : {
                timeAt: (dy) => {
                  const span = moveSpan(slot, day.day, dy, trip.timezone);
                  return `${formatTime(span.startsAt, trip.timezone)} – ${formatTime(span.endsAt, trip.timezone)}`;
                },
                onStart: () => {
                  setDragDay(day.day);
                  // Où sont les dates à l'écran, pour pouvoir lâcher le créneau dessus.
                  dayRects.current = [];
                  dayTabs.current.forEach((node, tab) => node?.measureInWindow((x, y, width, height) => dayRects.current.push({ day: tab, x, y, width, height })));
                },
                onMove: (x, y) => setHoverDay(dayAt(dayRects.current, x, y)),
                onDrop: ({ dx, dy, x, y }) => {
                  setHoverDay(null);
                  setDragDay(null);
                  const index = days.indexOf(day.day);
                  const onTab = dayAt(dayRects.current, x, y);
                  // Lâché sur une date : ce jour-là, aux mêmes heures. Glissé franchement à gauche ou à droite : la veille ou le
                  // lendemain, aux mêmes heures. Sinon : une autre heure du même jour.
                  const sideways = Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy);
                  // Jours côte à côte : on lâche dans la colonne voulue, à l'heure voulue.
                  const target = sideBySide ? days[index + Math.round(dx / columnWidth)] : (onTab ?? (sideways ? days[index + (dx < 0 ? -1 : 1)] : day.day));
                  if (!target) {
                    haptics.warning();
                    return;
                  }
                  const span = moveSpan(slot, target, target === day.day || sideBySide ? dy : 0, trip.timezone);
                  if (target === day.day && span.startsAt === slot.startsAt) return;
                  setMoves((current) => new Map(current).set(slotId(slot), { day: target, ...span }));
                  haptics.success();
                  if (target !== day.day && !sideBySide) {
                    setPickedDay(target);
                    toast.show(t('wishes.organizeScreen.movedTo', { day: formatDayLong(target) }));
                  }
                },
              },
        /* eslint-enable react-hooks/refs */
        extra:
          slot.kind === 'event'
            ? { label: t('wishes.events.open'), accessibilityLabel: t('wishes.events.openA11y', { title }), onPress: () => void openLink(slot.event.url), testID: `organize-slot-open-${slot.event.key}` }
            : slot.kind === 'meal' && !slot.wish
              ? { label: t('wishes.organizeScreen.findPlace'), onPress: () => router.dismissTo(discoverPath(tripId)), testID: `organize-food-${slot.day}-${slot.meal}` }
              : rideExtra,
      };
    });

  const shownDay = draft?.days.find((day) => day.day === pickedDay) ?? draft?.days[0];
  // Heures du matin masquées : les mêmes pour toutes les colonnes (une heure avant le tout premier bloc).
  const firstTops = (draft?.days ?? []).flatMap((day) => dayRows(day).map((row) => agendaOffset((row.free ?? row.planned ?? row.slot).startsAt, day.day, trip.timezone)));
  const commonSkip = firstTops.length > 0 ? Math.max(0, Math.floor(Math.max(0, Math.min(...firstTops)) / AGENDA_HOUR_HEIGHT) - 1) : 2;
  const week = draft ? (
    <View style={{ gap: spacing.sm }} testID="organize-week">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
        {draft.days.map((day, index) => (
          <View key={day.day} style={{ width: columnWidth + (index === 0 ? AGENDA_GUTTER : 0), zIndex: dragDay === day.day ? 10 : 0 }} testID={`organize-day-${day.day}`}>
            <Text variant="subhead" weight="semibold" numberOfLines={1} accessibilityRole="header" style={{ marginLeft: index === 0 ? AGENDA_GUTTER : 4 }}>
              {capitalize(formatDayShort(day.day))}
            </Text>
            <DayAgenda day={day.day} today={today} timezone={trip.timezone} blocks={blocksOf(day)} skip={commonSkip} compact={index > 0} hourHeight={WIDE_HOUR} testID={`organize-agenda-${day.day}`} />
          </View>
        ))}
      </ScrollView>
    </View>
  ) : null;
  const agenda = sideBySide ? week : shownDay ? (
    <View style={{ gap: spacing.sm }} testID={`organize-day-${shownDay.day}`}>
      {days.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.lg - 2 }} accessibilityRole="tablist" testID="organize-days">
          {days.map((day) => (
            <View
              key={day}
              ref={(node) => {
                dayTabs.current.set(day, node);
              }}
              collapsable={false}
              style={[styles.dayTab, { borderColor: hoverDay === day ? colors.primary : 'transparent' }]}>
              <Chip
                label={capitalize(formatDayShort(day))}
                selected={day === shownDay.day}
                onPress={() => setPickedDay(day)}
                accessibilityLabel={formatDayLong(day)}
                testID={`organize-tab-${day}`}
              />
            </View>
          ))}
        </ScrollView>
      ) : null}
      <DayHeading day={shownDay} sea={seaDays.get(shownDay.day)} />
      <Text variant="footnote" tone="secondary">
        {t('wishes.organizeScreen.agendaHint')}
        {days.length > 1 ? ` ${t('wishes.organizeScreen.turnHint')}` : ''}
      </Text>
      <DayAgenda day={shownDay.day} today={today} timezone={trip.timezone} blocks={blocksOf(shownDay)} testID="organize-agenda" />
    </View>
  ) : null;

  const extras = (
    <>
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
    </>
  );

  // Sans envie et sans rien de coché, pas de bouton « Ajouter 0 créneau » : l'écran invite à choisir.
  const footer =
    !draft || (wishes.length === 0 && checkedSlots.length === 0) ? undefined : (
      <Button
        title={tn('wishes.organizeScreen.addToPlanning', checkedSlots.length)}
        icon="calendar"
        onPress={() => void save()}
        disabled={saving || checkedSlots.length === 0}
        fullWidth
        testID="organize-add"
      />
    );

  return (
    <Screen scroll header={header} footer={footer} testID="organize-screen">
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
                    icon="heart-outline"
                    size="sm"
                    onPress={() => router.push(themesPath(tripId))}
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
            {weather && weather.status !== 'ok' && !low ? (
              <Text variant="footnote" tone="secondary" testID="organize-weather-note">
                {weather.status === 'unavailable' ? t('wishes.organizeScreen.noWeather') : t('wishes.organizeScreen.offlineWeather')}
              </Text>
            ) : null}

            {low ? null : (
            <SegmentedControl
              options={[
                { value: 'agenda', label: t('wishes.organizeScreen.agenda'), icon: 'calendar-outline' },
                { value: 'list', label: t('wishes.organizeScreen.list'), icon: 'list-outline' },
              ]}
              value={view}
              onChange={(next) => session.set({ organizeView: next })}
              accessibilityLabel={t('wishes.organizeScreen.viewA11y')}
              testID="organize-view"
            />
            )}

            {asAgenda ? agenda : extras}

            {draft.clashes.length > 0 ? (
              <Card testID="organize-clashes">
                <Text variant="headline">{t('wishes.events.clashTitle')}</Text>
                <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t('wishes.events.clashHint')}
                </Text>
                <Text style={{ marginTop: spacing.sm }}>{draft.clashes.map((event) => event.title).join(' · ')}</Text>
              </Card>
            ) : null}

            {/* Agenda : la journée d'abord, les coups de main ensuite. Liste : l'affichage d'origine, dans l'ordre. */}
            {asAgenda ? null : draft.days.map(listDay)}
            {asAgenda ? extras : null}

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
          </>
        )}
      </View>
      {rideSheet.sheet}
    </Screen>
  );
}

/** Titre d'une journée, avec sa météo (et la mer) : le même en agenda et en liste. */
function DayHeading({ day, sea }: { day: DraftDay; sea?: DaySea }) {
  return (
    <>
      <View style={[styles.row, styles.between]}>
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          {formatDayLong(day.day)}
        </Text>
        {day.weather ? <WeatherPill weather={day.weather} /> : null}
      </View>
      {sea ? <SeaPill sea={sea} /> : null}
    </>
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
  withRide,
}: {
  slot: DraftSlot;
  timezone: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
  onFindFood: () => void;
  onOpenEvent: (url: string) => void;
  /** Texte « Restaurant à choisir ensemble », avec le niveau de prix du budget s'il y en a un. */
  mealNote: string;
  /** Le trajet est écrit juste au-dessus : inutile de redire que c'est tout près. */
  withRide: boolean;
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
        testID={slotTestID(slot)}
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
        ) : slot.kind === 'wish' && slot.reason && !(withRide && slot.reason === 'nearby') ? (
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
function PlannedRow({ item, title, time }: { item: PlannedItem; title: string; time: string }) {
  const { spacing } = useTheme();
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
  dayTab: { borderWidth: 2, borderRadius: 999, padding: 1 },
  between: { justifyContent: 'space-between' },
  wrap: { flexWrap: 'wrap' },
  flex: { flex: 1 },
  plannedIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  empty: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
});
