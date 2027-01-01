import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import { useSyncState } from '@/data/syncState';
import { useTripContext, type TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { useTownBook } from '@/data/townBook';
import { applyHints, type WishHint } from '@/domain/aiHints';
import { formatDayLong, formatDayShort, formatMonthYear, formatTime, todayISO } from '@/domain/dates';
import { matchingWish, toFixedEvent, type LocalEvent } from '@/domain/localEvents';
import { profilesForViewer } from '@/domain/interests';
import { canView, PRIVATE, type ShareSettings } from '@/domain/permissions';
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
  type MealKind,
  type PlannedItem,
  type SlotTarget,
} from '@/domain/programDraft';
import { isTransport } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';
import { datedStops, parseRoute, stopOnDay } from '@/domain/roadTrip';
import type { DaySea } from '@/domain/sea';
import { answerOf } from '@/domain/stepVoices';
import { oftenShutThen } from '@/domain/visitHours';
import { errorMessage } from '@/features/common/errorMessage';
import { SaveFor, useTogether } from '@/features/common/SaveFor';
import { discoverPath, findPlace as findKnownPlace, themesPath } from '@/features/discover/discoverDisplay';
import { familyPath } from '@/features/discover/explore';
import { clearSlotTarget, setSlotTarget } from '@/features/discover/slotTarget';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { useShelves } from '@/features/discover/useShelves';
import { levelLabel, useTripBudget } from '@/features/discover/useTripBudget';
import { planEventWhen } from '@/features/planning/excursionDisplay';
import { capitalize } from '@/features/planning/planDisplay';
import { myTimePath, useMyTime, useOthersLegs } from '@/features/planning/useGangTime';
import { TripUnavailable, useNextPrepStep, usePrepReturn } from '@/features/trip';
import { t, tn } from '@/i18n';
import { AiHelpError, askWishHints } from '@/services/aiHelp';
import { haptics } from '@/services/haptics';
import { orientation } from '@/services/orientation';
import { eventsSearchUrl, findLocalEvents, LocalEventsError, openEventLink } from '@/services/localEvents';
import { isBackendConfigured } from '@/services/sync/client';
import { addDraftToPlanning, type DraftPlanItem } from '@/services/program';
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
  PressableScale,
  Text,
  useTheme,
  useToast,
} from '@/ui';

import { NOTE_HEIGHT, NoteLine, WIDE_HOUR, type AgendaNote } from '@/features/common/AgendaBoard';
import { AGENDA_GUTTER, DayAgenda, type AgendaBlock } from '@/features/common/DayAgenda';
import { SeaPill, useDayWeather, WeatherPill } from '@/features/weather';
import { LocalEventsSection } from './LocalEventsSection';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';
import { dayLegs, legPoints, plannedPoints, RideLine, rideText, stayBases, useRideSheet, withAnswer } from '@/features/rides';
import { useNeedsAccess } from '@/services/companions';
import { useRides } from '@/services/rides';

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
  const found = useDiscoverData(ctx);
  const { profiles, places, center } = found;
  const sights = useShelves(ctx, found).find(({ key }) => key === 'see');
  // Budget : les repas « à choisir » rappellent le niveau de prix qui tient dans l'enveloppe (repère).
  const budgetMax = useTripBudget(ctx).levels.max;
  const mealNote = budgetMax
    ? t('budget.mealNote', { level: levelLabel(budgetMax.mealLevel) })
    : t('wishes.organizeScreen.mealNote');
  const allEvents = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const events = useMemo(() => allEvents.filter((event) => canView(event, me.id, trip)), [allEvents, me.id, trip]);

  // Ce qui prend mon temps : là où je vais, et tous mes trajets, même ceux qui ne sont que dans mes billets ou dits au gang.
  // Le train d'un autre ne me prend rien : il fait seulement attendre le gang avant de visiter.
  const mine = useMyTime(ctx);
  const others = useOthersLegs(ctx);
  const taken = useMemo(() => {
    const ids = new Set(mine.map(({ id }) => id));
    // « Je n'y vais pas » : ce moment-là reste à moi.
    return [...mine, ...events.filter((event) => !isTransport(event.type) && !ids.has(event.id) && answerOf(event, me.id) !== false)];
  }, [mine, events, me.id]);
  const takenById = useMemo(() => new Map(taken.map((one) => [one.id, one])), [taken]);
  const eventById = useMemo(() => new Map(events.map((event) => [event.id, event])), [events]);
  const titleOf = (id: string) => takenById.get(id)?.title ?? '';
  /** Heures de ce qui est déjà prévu : jamais une arrivée que personne n'a écrite ; « Heure à préciser » quand on ne sait que le jour. */
  const plannedTime = (item: PlannedItem) => {
    if (item.untimed) return t('planning.timeMissing');
    const event = eventById.get(item.id);
    const start = formatTime(item.startsAt, trip.timezone);
    const time = item.open ? start : `${start} – ${formatTime(item.endsAt, trip.timezone)}`;
    return event ? planEventWhen(event, time, trip) : time;
  };
  /** Sa fiche au programme, mon billet, ou le trajet dit au gang. */
  const openPlanned = (id: string) => {
    const one = takenById.get(id);
    router.push(myTimePath(tripId, { id, page: one && 'page' in one ? one.page : undefined }) as Href);
  };
  // Revenu sur la proposition : la case qu'on voulait remplir n'est plus en attente.
  useEffect(() => clearSlotTarget(), []);

  const book = useTownBook((state) => state.byName);
  const today = todayISO(new Date(), trip.timezone);
  const days = useMemo(() => draftDays(trip.startDate, trip.endDate, today), [trip.startDate, trip.endDate, today]);
  /** Road trip : la ville où l'on est ce jour-là, quand on la connaît. */
  const stopOf = useMemo(() => {
    const stops = datedStops(parseRoute(trip.destination), trip.startDate);
    return (day: string) => stopOnDay(stops, day, trip.endDate)?.name ?? null;
  }, [trip.destination, trip.startDate, trip.endDate]);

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
  // Aucune envie notée : plutôt que des cases vides, on part des lieux les plus connus d'ici (deux par jour). Rien n'est gardé comme envie.
  const starters = useMemo(() => {
    if (baseWishes.length > 0 || !sights) return [];
    const byId = new Map(sights.places.map(({ place }) => [place.id, place]));
    const picks = sights.places.filter(({ place }) => !days.every((day) => oftenShutThen(place, day))).slice(0, Math.min(days.length * 2, 12));
    const profile = { userId: me.id, themes: [], shared: false, wishes: picks.map(({ place }) => ({ placeId: place.id, name: place.name, latitude: place.latitude, longitude: place.longitude, addedAt: '' })) };
    return collectDraftWishes([profile], events.map((event) => event.title), (placeId) => byId.get(placeId) ?? null);
  }, [baseWishes, sights, days, me.id, events]);
  const wishes = useMemo(() => (hints ? applyHints(baseWishes, hints) : baseWishes.length > 0 ? baseWishes : starters), [baseWishes, hints, starters]);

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

  const { weather, seaDays, point } = useDayWeather(trip, days, focus, center, today);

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
      // Road trip : ceux de l'étape regardée, les jours où l'on y est.
      const there = days.filter((day) => stopOf(day) === focus);
      const found = await findLocalEvents(tripId, point, there.length > 0 ? there : days, me.id);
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
            days, timezone: trip.timezone, events: taken, others, people: trip.memberIds.length, weather: weather.days, wishes, fixed, tripStart: trip.startDate,
            // Aller simple : on ne sait pas quand on rentre.
            travelDays: { first: true, last: !trip.oneWay },
            bases: stayBases(days, trip, events, center, knownStopPoint),
            plannedPoints: plannedPoints(taken),
          })
        : null,
    // `book` : le point d'une étape arrive avec sa ville.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [weather, days, trip, events, taken, others, wishes, fixed, center, book],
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
  const together = useTogether(trip, me.id);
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

  // Gorges, grottes, parcs de plein air : souvent fermés à cette saison, et la carte ne l'écrit pas.
  const shutThen = checkedSlots.flatMap((slot) =>
    slot.kind === 'wish' && slot.wish.point && oftenShutThen({ name: slot.wish.title, kind: slot.wish.kind, hours: slot.wish.hours, latitude: slot.wish.point.latitude }, slot.day) ? [slot.wish.title] : [],
  );

  const narrowSources = checkedSlots.some((slot) => slot.kind !== 'event' && !!slot.wish && baseWishes.length > 0 && !groupWishKeys.has(slot.wish.key));

  // Case vide ou repas à choisir : Explorer s'ouvre en sachant pour quel moment et dans quelle ville ; pour un repas, droit aux tables.
  const chooseFor = (day: string, moment: SlotTarget['moment']) => {
    setSlotTarget({ tripId, userId: me.id, day, moment, stop: stopOf(day) });
    router.dismissTo(discoverPath(tripId));
    if (moment === 'lunch' || moment === 'dinner') router.push(familyPath(tripId, 'eat') as Href);
  };

  // Comment aller d'un endroit au suivant : seulement entre ce que l'on garde.
  const legs = useMemo(
    () =>
      new Map(
        (draft?.days ?? []).map((day) => [
          day.day,
          dayLegs(day, { rowKey: slotId, kept: (slot) => !unchecked.has(slotId(slot)), events: taken, timezone: trip.timezone, homeName: t('rides.home') }),
        ]),
      ),
    [draft, unchecked, taken, trip.timezone],
  );
  const needsAccess = useNeedsAccess(tripId, me.id);
  const { find: findRide } = useRides(tripId, useMemo(() => legPoints([...legs.values()]), [legs]), needsAccess);
  const rideSheet = useRideSheet(needsAccess);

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

  const save = async (share: ShareSettings = PRIVATE) => {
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
      await addDraftToPlanning(tripId, items, share, me.id);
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
      look="wishes"
      sticker="hotAir"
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
        <EmptyState sticker="hotAir" title={t('wishes.organizeScreen.noDays')} testID="organize-no-days" />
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
      <DayHeading day={day} place={stopOf(day.day)} sea={seaDays.get(day.day)} />
      <Card padding="none">
        {dayRows(day).map((row, index) => {
          const ride = rideTo(day.day, row);
          return (
          <View key={rowKeyOf(row)}>
            {ride ? <RideLine step={ride} onPress={() => rideSheet.open(ride)} /> : index > 0 ? <Divider inset={spacing.lg} /> : null}
            {row.free ? (
              <FreeRow day={day.day} free={row.free} timezone={trip.timezone} onChoose={() => chooseFor(day.day, row.free.moment)} />
            ) : row.planned ? (
              <PlannedRow item={row.planned} title={titleOf(row.planned.id)} time={plannedTime(row.planned)} />
            ) : (
              <SlotRow
                mealNote={mealNote}
                withRide={!!ride}
                slot={row.slot}
                timezone={trip.timezone}
                checked={isChecked(row.slot)}
                onToggle={(next) => toggle(row.slot, next)}
                onFindFood={(meal) => chooseFor(day.day, meal)}
                onOpenEvent={(url) => void openLink(url)}
              />
            )}
          </View>
          );
        })}
      </Card>
    </View>
  );

  /** Prévu ce jour-là sans qu'on sache l'heure : une ligne au-dessus de la grille, jamais un bloc à minuit. */
  const notesOf = (day: DraftDay): AgendaNote[] =>
    day.planned
      .filter(({ untimed }) => untimed)
      .map((item) => ({ key: item.id, day: day.day, title: titleOf(item.id), note: plannedTime(item), icon: 'calendar', onPress: () => openPlanned(item.id), testID: `organize-planned-${item.id}` }));
  const gridRows = (day: DraftDay) => dayRows(day).filter((row) => !row.planned?.untimed);

  /** Les blocs d'une journée pour l'agenda : mêmes lignes et mêmes gestes que la liste. */
  const blocksOf = (day: DraftDay): AgendaBlock[] =>
    gridRows(day).map((row): AgendaBlock => {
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
          onPress: () => chooseFor(day.day, row.free.moment),
          accessibilityLabel: t('wishes.organizeScreen.freeA11y', { title, time }),
          testID: `organize-free-${day.day}-${row.free.moment}`,
        };
      }
      if (row.planned) {
        const { id } = row.planned;
        const when = plannedTime(row.planned);
        const title = titleOf(id);
        return {
          ...base,
          time: when,
          key: `planned-${id}`,
          title,
          icon: 'calendar',
          tone: 'success',
          onPress: () => openPlanned(id),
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
              ? { label: t('wishes.organizeScreen.findPlace'), onPress: () => chooseFor(day.day, slot.meal), testID: `organize-food-${slot.day}-${slot.meal}` }
              : rideExtra,
      };
    });

  const shownDay = draft?.days.find((day) => day.day === pickedDay) ?? draft?.days[0];
  // Heures du matin masquées : les mêmes pour toutes les colonnes (une heure avant le tout premier bloc).
  const firstTops = (draft?.days ?? []).flatMap((day) => gridRows(day).map((row) => agendaOffset((row.free ?? row.planned ?? row.slot).startsAt, day.day, trip.timezone)));
  const commonSkip = firstTops.length > 0 ? Math.max(0, Math.floor(Math.max(0, Math.min(...firstTops)) / AGENDA_HOUR_HEIGHT) - 1) : 2;
  // Côte à côte, chaque colonne garde la même place au-dessus de sa grille : les heures restent alignées.
  const noteRows = Math.max(0, ...(draft?.days ?? []).map((day) => notesOf(day).length));
  const week = draft ? (
    <View style={{ gap: spacing.sm }} testID="organize-week">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
        {draft.days.map((day, index) => (
          <View key={day.day} style={{ width: columnWidth + (index === 0 ? AGENDA_GUTTER : 0), zIndex: dragDay === day.day ? 10 : 0 }} testID={`organize-day-${day.day}`}>
            <Text variant="subhead" weight="semibold" numberOfLines={1} accessibilityRole="header" style={{ marginLeft: index === 0 ? AGENDA_GUTTER : 4 }}>
              {capitalize(formatDayShort(day.day))}
            </Text>
            {noteRows > 0 ? (
              <View style={{ height: noteRows * NOTE_HEIGHT, marginLeft: index === 0 ? AGENDA_GUTTER : 4 }}>
                {notesOf(day).map((item) => (
                  <NoteLine key={item.key} item={item} short />
                ))}
              </View>
            ) : null}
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
                role="tab"
                accessibilityLabel={formatDayLong(day)}
                testID={`organize-tab-${day}`}
              />
            </View>
          ))}
        </ScrollView>
      ) : null}
      <DayHeading day={shownDay} place={stopOf(shownDay.day)} sea={seaDays.get(shownDay.day)} />
      <Text variant="footnote" tone="secondary">
        {t('wishes.organizeScreen.agendaHint')}
        {days.length > 1 ? ` ${t('wishes.organizeScreen.turnHint')}` : ''}
      </Text>
      {notesOf(shownDay).map((item) => (
        <NoteLine key={item.key} item={item} />
      ))}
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
      <SaveFor
        title={tn('wishes.organizeScreen.addToPlanning', checkedSlots.length)}
        ask={together}
        note={narrowSources ? t('wishes.organizeScreen.gangNote') : null}
        icon="calendar"
        size="md"
        loading={saving}
        disabled={checkedSlots.length === 0}
        onSave={(share) => void save(share)}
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
            {baseWishes.length === 0 ? (
              <Card testID="organize-empty">
                <Text variant="headline" accessibilityRole="header">
                  {t(starters.length > 0 ? 'wishes.organizeScreen.starterTitle' : 'wishes.organizeScreen.emptyTitle')}
                </Text>
                <Text variant="callout" tone="secondary" style={{ marginTop: spacing.xs }}>
                  {t(starters.length > 0 ? 'wishes.organizeScreen.starterBody' : 'wishes.organizeScreen.emptyBody')}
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
            {shutThen.length > 0 && !low ? (
              <Text variant="footnote" tone="secondary" testID="organize-season">
                {t('wishes.organizeScreen.season', { names: shutThen.join(', ') })}
              </Text>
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
          </>
        )}
      </View>
      {rideSheet.sheet}
    </Screen>
  );
}

/** Titre d'une journée, avec sa météo (et la mer) : le même en agenda et en liste. */
/** « jeudi 20 mai · Sagres » : la ville du jour, pour un road trip. */
function DayHeading({ day, place, sea }: { day: DraftDay; place: string | null; sea?: DaySea }) {
  return (
    <>
      <View style={[styles.row, styles.between]}>
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          {place ? `${formatDayLong(day.day)} · ${shortPlaceName(place)}` : formatDayLong(day.day)}
        </Text>
        {day.weather ? <WeatherPill weather={day.weather} testID={`organize-weather-${day.day}`} /> : null}
      </View>
      {sea ? <SeaPill sea={sea} testID={`organize-sea-${day.day}`} /> : null}
    </>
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
  onFindFood: (meal: MealKind) => void;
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
        <Button title={t('wishes.organizeScreen.findPlace')} variant="ghost" size="sm" onPress={() => onFindFood(slot.meal)} testID={`organize-food-${slot.day}-${slot.meal}`} />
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
