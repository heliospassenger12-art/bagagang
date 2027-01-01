/**
 * Ce qui a été importé (« Déjà réservé ? Importer »), en attendant d'être ajouté au voyage : une
 * réservation par document choisi, les documents d'une même réservation étant réunis. Tout reste modifiable.
 */
import { bookingCity, bookingStayCity } from '@/data/bookingTowns';
import { ALL_COUNTRIES, BOOKING_PLACES, writtenPlace } from '@/data/destinations';
import {
  arrivalCityIn,
  citiesIn,
  emptyBooking,
  emptyOuting,
  isEmptyBooking,
  isJourneyKind,
  parseBooking,
  stationCity,
  ticketTypeOfBooking,
  type BookingDraft,
  type BookingKind,
} from '@/domain/bookingImport';
import { shortPlace, type BookingLeg } from '@/domain/bookingLegs';
import { addDays, diffDays, formatDateRange, todayISO } from '@/domain/dates';
import { destinationDefaults, type Destination } from '@/domain/destinations';
import { formatMoney, parseAmountInput } from '@/domain/money';
import { formatRoute, MAX_ROUTE_STOPS } from '@/domain/roadTrip';
import { rentalKindOf, type Stay } from '@/domain/savedStays';
import type { CurrencyCode, ISODate, TicketType } from '@/domain/types';
import { excursionKindLabel } from '@/features/planning/excursionDisplay';
import type { TicketDetection } from '@/features/tickets/ticketModel';
import { t, tn } from '@/i18n';
import type { BookingImportInput, ImportTicketInput } from '@/services/bookingImport';
import type { PickedDocument } from '@/services/documents';

import type { TripFormValues } from './tripFormModel';

export interface PendingTicket {
  document: PickedDocument;
  detection: TicketDetection;
}

/** Une réservation reconnue. */
export interface PendingItem {
  id: string;
  /** Texte lu (mail, PDF, capture) : sert à trouver la destination. */
  text: string;
  booking: BookingDraft;
  /** Prix tel que tapé ou trouvé (« 1012,50 »), dans `booking.currency` ou la devise du voyage. */
  amountText: string;
  tickets: PendingTicket[];
  /** « Enregistrer ce logement » : le garder aussi dans « Mes logements ». */
  keepStay?: boolean;
}

export interface PendingImport {
  items: PendingItem[];
}

/** Réservations espacées de plus de deux mois : ce n'est plus le même voyage (vieux billet choisi par erreur). */
const SAME_TRIP_DAYS = 60;

const KIND_OF_TICKET: Record<TicketType, BookingKind> = {
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  boat: 'boat',
  concert: 'activity',
  hotel: 'lodging',
  other: 'other',
};

export function pendingTickets(pending: PendingImport | null): PendingTicket[] {
  return pending?.items.flatMap((item) => item.tickets) ?? [];
}

// ---------------------------------------------------------------------------
// D'un document à une réservation, puis réunion des documents d'une même réservation
// ---------------------------------------------------------------------------

/** Mail collé. */
export function itemFromText(id: string, text: string, today: ISODate): PendingItem {
  const booking = parseBooking(text, today);
  return { id, text, booking, amountText: amountTextOf(booking), tickets: [] };
}

/** Document choisi, avec ce que son code-barres, sa carte Wallet ou son texte ont donné. */
export function itemFromDocument(id: string, ticket: PendingTicket, text: string, today: ISODate): PendingItem {
  const { detection } = ticket;
  const booking = text.trim() ? parseBooking(text, today) : emptyBooking();
  if (booking.kind === 'other') booking.kind = KIND_OF_TICKET[detection.type];
  if (detection.source === 'boardingPass') {
    // Le code-barres est sûr, le texte lu sur l'image l'est moins : gares et heures d'un autre jour ne sont pas les siennes.
    if (booking.startDate !== detection.day) delete booking.outbound;
    delete booking.inbound;
    booking.kind = 'flight';
    booking.startDate = detection.day;
    booking.startTime = detection.time;
    booking.endDate = null;
    booking.endTime = null;
    delete booking.dateChoices;
  }
  // Référence sûre d'une carte d'embarquement ou d'une carte Wallet.
  if ((detection.source === 'boardingPass' || detection.source === 'pkpass') && detection.reference) booking.reference = detection.reference;
  return { id, text, booking, amountText: amountTextOf(booking), tickets: [ticket] };
}

function hasTwoDates(booking: BookingDraft): boolean {
  return Boolean(booking.endDate && booking.endDate !== booking.startDate);
}

/** Même réservation : même référence et des jours qui vont ensemble (un retour à part reste à part). */
function sameBooking(a: BookingDraft, b: BookingDraft): boolean {
  const reference = (booking: BookingDraft) => booking.reference.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  if (!reference(a) || reference(a) !== reference(b)) return false;
  if (a.kind !== b.kind && a.kind !== 'other' && b.kind !== 'other') return false;
  if (!a.startDate || !b.startDate) return true;
  return a.startDate === b.startDate || a.startDate === b.endDate || a.endDate === b.startDate;
}

/** Ce que les documents disent de l'excursion, réuni ; rien pour une autre réservation. */
function mergedOuting(a: BookingDraft, b: BookingDraft): Pick<BookingDraft, 'outing'> {
  if (!a.outing || !b.outing) return a.outing || b.outing ? { outing: a.outing ?? b.outing } : {};
  return {
    outing: {
      kind: a.outing.kind === 'other' ? b.outing.kind : a.outing.kind,
      provider: a.outing.provider || b.outing.provider,
      startTime: a.outing.startTime ?? b.outing.startTime,
      bring: a.outing.bring.length ? a.outing.bring : b.outing.bring,
      otherAddress: a.outing.otherAddress || b.outing.otherAddress,
    },
  };
}

/** Gares et arrivées : celles du document qui mène, complétées par l'autre s'il parle du même départ. */
function legsOf(a: BookingDraft, b: BookingDraft, sameStart: boolean): Pick<BookingDraft, 'outbound' | 'inbound'> {
  const outbound = a.outbound ?? (sameStart ? b.outbound : undefined);
  const inbound = a.inbound ?? (sameStart && (!a.endDate || a.endDate === b.endDate) ? b.inbound : undefined);
  return { ...(outbound ? { outbound } : {}), ...(inbound ? { inbound } : {}) };
}

function mergeItems(first: PendingItem, second: PendingItem): PendingItem {
  // La confirmation complète (deux dates, ou une date tout court) mène ; l'autre comble les trous.
  const score = ({ booking }: PendingItem) => (hasTwoDates(booking) ? 2 : booking.startDate ? 1 : 0);
  const [main, other] = score(second) > score(first) ? [second, first] : [first, second];
  const a = main.booking;
  const b = other.booking;
  const sameStart = a.startDate === null || a.startDate === b.startDate;
  const priced = a.amountMinor !== null ? a : b;
  return {
    id: first.id,
    text: [main.text, other.text].filter((text) => text.trim()).join('\n'),
    booking: {
      kind: a.kind === 'other' ? b.kind : a.kind,
      ...(a.name || b.name ? { name: a.name || b.name } : {}),
      provider: a.provider || b.provider,
      startDate: a.startDate ?? b.startDate,
      endDate: a.endDate ?? (sameStart ? b.endDate : null),
      startTime: a.startTime ?? (sameStart ? b.startTime : null),
      endTime: a.endTime ?? (sameStart ? b.endTime : null),
      amountMinor: priced.amountMinor,
      currency: priced.currency,
      address: a.address || b.address,
      reference: a.reference || b.reference,
      ...legsOf(a, b, sameStart),
      ...mergedOuting(a, b),
      // L'autre document donne un jour sûr : plus rien à demander.
      ...(a.dateChoices && (b.dateChoices || !b.startDate) ? { dateChoices: a.dateChoices } : {}),
    },
    amountText: main.amountText || other.amountText,
    tickets: [...first.tickets, ...second.tickets],
    ...(first.keepStay || second.keepStay ? { keepStay: true } : {}),
  };
}

/** Ajoute une réservation, réunie avec celle qu'elle complète (carte d'embarquement + confirmation…). */
export function addItem(items: readonly PendingItem[], next: PendingItem): PendingItem[] {
  const index = items.findIndex((item) => sameBooking(item.booking, next.booking));
  if (index !== -1) return items.map((item, at) => (at === index ? mergeItems(item, next) : item));
  // Aller et retour en deux documents : le même total, écrit sur les deux, ne se compte qu'une fois.
  const paid = items.some(
    (item) => item.booking.reference !== '' && item.booking.reference === next.booking.reference && item.amountText === next.amountText,
  );
  return [...items, paid ? { ...next, amountText: '' } : next];
}

function ticketDay(detection: TicketDetection): ISODate | null {
  return detection.day ?? (detection.startsAt ? detection.startsAt.slice(0, 10) : null);
}

/** Premier et dernier jour d'une réservation, ou `null` si aucune date n'a été lue. */
export function itemDays(item: PendingItem): { start: ISODate; end: ISODate } | null {
  const { startDate, endDate } = item.booking;
  const start = startDate ?? item.tickets.map((ticket) => ticketDay(ticket.detection)).find((day) => day !== null) ?? null;
  return start ? { start, end: endDate && endDate > start ? endDate : start } : null;
}

/** Dans l'ordre du voyage ; ce qui reste à compléter passe à la fin. */
export function sortItems(items: readonly PendingItem[]): PendingItem[] {
  const key = (item: PendingItem) => `${itemDays(item)?.start ?? '9999'} ${item.booking.startTime ?? ''}`;
  return [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

/** Rien n'a pu être lu : le document sera gardé dans Billets, mais ne va pas tout seul au programme. */
export function needsHelp(item: PendingItem): boolean {
  return itemDays(item) === null;
}

/**
 * Ouvert depuis « Où dormez-vous ? » : un document illisible (capture, scan) est quand même le logement. On le range
 * comme tel, avec les dates du voyage ; tout reste modifiable. Un trajet ou une visite reconnus ne changent pas.
 */
export function asStay(item: PendingItem, stay: { start: ISODate; end: ISODate }): PendingItem {
  const { booking } = item;
  if (booking.kind !== 'lodging' && booking.kind !== 'other') return item;
  const { dateChoices, ...sure } = booking;
  // Photo illisible : un nombre lu tout seul (« 4 ») n'est pas un prix.
  const blurry = !booking.startDate && !booking.provider && !booking.reference && !booking.address;
  const startDate = booking.startDate ?? stay.start;
  const endDate = booking.endDate ?? (stay.end > startDate ? stay.end : addDays(startDate, 1));
  const asked = dateChoices ? { dateChoices } : {};
  return { ...item, ...(blurry ? { amountText: '' } : {}), booking: { ...sure, ...asked, kind: 'lodging', startDate, endDate } };
}

/** Ce que « Mes logements » garderait de cette réservation : sorte, nom, adresse, jamais les dates ni le prix. `null` : pas un logement. */
export function stayOf({ booking }: PendingItem): Stay | null {
  if (booking.kind !== 'lodging') return null;
  const name = (booking.name ?? '').trim();
  return { who: 'rental', kind: rentalKindOf(name, booking.provider), name, address: booking.address.trim() };
}

/** Les logements que l'on a demandé de garder. */
export function staysToKeep(items: readonly PendingItem[]): Stay[] {
  return items.flatMap((item) => (item.keepStay ? (stayOf(item) ?? []) : []));
}

// ---------------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------------

export function bookingCurrency(item: PendingItem, tripCurrency: CurrencyCode): CurrencyCode {
  return item.booking.currency ?? tripCurrency;
}

function amountOf(item: PendingItem, tripCurrency: CurrencyCode): number | null {
  const amount = parseAmountInput(item.amountText, bookingCurrency(item, tripCurrency));
  return amount && amount > 0 ? amount : null;
}

export function itemPrice(item: PendingItem, tripCurrency: CurrencyCode): string {
  const amount = amountOf(item, tripCurrency);
  return amount === null ? '' : formatMoney(amount, bookingCurrency(item, tripCurrency));
}

/** Quelque chose à enregistrer ? */
export function hasImportContent(item: PendingItem, tripCurrency: CurrencyCode): boolean {
  const { booking } = item;
  return item.tickets.length > 0 || !isEmptyBooking({ ...booking, amountMinor: amountOf(item, tripCurrency) });
}

/** « Train Paris Est → Strasbourg », quand les deux gares sont écrites. */
function routeTitle(kind: BookingKind, leg: BookingLeg | undefined): string | null {
  if (!isJourneyKind(kind) || !leg?.from || !leg.to) return null;
  return t('trip.import.route', { kind: t(`trip.import.kind.${kind}`), from: shortPlace(leg.from), to: shortPlace(leg.to) });
}

export function itemTitle(item: PendingItem): string {
  const { kind, name, outing, outbound } = item.booking;
  const route = routeTitle(kind, outbound);
  if (route) return route;
  if (kind === 'lodging' && name) return name;
  const provider = (kind === 'excursion' && outing?.provider) || item.booking.provider;
  // « Safari » en dit plus que « Excursion ».
  const label = kind === 'excursion' && outing ? excursionKindLabel(outing.kind) : t(`trip.import.kind.${kind}`);
  if (provider) return t('trip.import.eventTitle', { kind: label, provider });
  // Musée, visite, réservation inconnue : le nom du fichier en dit plus que « Réservation ».
  const named = kind === 'other' || kind === 'activity' || (kind === 'excursion' && (outing?.kind ?? 'other') === 'other') ? item.tickets[0]?.detection : undefined;
  return named && named.source !== 'photoText' && named.title.trim() ? named.title.trim() : label;
}

/** Résumé d'un import validé : « 4 réservations », « 11–19 juin 2027 ». */
export function importSummary(pending: PendingImport): string[] {
  const { items } = pending;
  const parts = [items.length === 1 ? itemTitle(items[0]) : tn('trip.import.bookings', items.length)];
  const range = tripDays(items);
  if (range) parts.push(formatDateRange(range.start, range.end));
  return parts;
}

// ---------------------------------------------------------------------------
// Ce que l'import remplit dans « Nouveau voyage »
// ---------------------------------------------------------------------------

/** Dates du voyage : du premier au dernier jour réservé, sans les documents d'une tout autre période. */
export function tripDays(items: readonly PendingItem[]): { start: ISODate; end: ISODate } | null {
  const days = items
    .map(itemDays)
    .filter((entry) => entry !== null)
    .sort((a, b) => (a.start < b.start ? -1 : 1));
  const groups: { start: ISODate; end: ISODate; count: number }[] = [];
  for (const { start, end } of days) {
    const last = groups.at(-1);
    if (last && diffDays(last.end, start) <= SAME_TRIP_DAYS) {
      last.end = end > last.end ? end : last.end;
      last.count += 1;
    } else groups.push({ start, end, count: 1 });
  }
  // À égalité, la période la plus tardive : la plus ancienne est sans doute un billet déjà utilisé.
  if (!groups.length) return null;
  const { start, end } = groups.reduce((best, group) => (group.count >= best.count ? group : best));
  return { start, end };
}

/**
 * Où va-t-on ? D'abord là où l'on DORT (plusieurs villes : un road trip), puis les activités, puis
 * l'arrivée du premier trajet. Jamais la ville de départ ; dans le doute, rien.
 */
export function destinationOf(items: readonly PendingItem[]): { name: string; main: Destination } | null {
  const range = tripDays(items);
  const inTrip = sortItems(items).filter((item) => {
    const days = itemDays(item);
    return !days || !range || (days.start >= range.start && days.start <= range.end);
  });
  const of = (kinds: readonly BookingKind[]) => inTrip.filter((item) => kinds.includes(item.booking.kind));

  const stays: { city: Destination; nights: number | null }[] = [];
  for (const item of of(['lodging'])) {
    const city = bookingStayCity(item.booking.address, item.text);
    const days = itemDays(item);
    const nights = days && days.end > days.start ? diffDays(days.start, days.end) : null;
    const last = stays.at(-1);
    if (!city) continue;
    if (last?.city.name === city.name) last.nights = last.nights !== null && nights !== null ? last.nights + nights : null;
    else stays.push({ city, nights });
  }
  if (stays.length > 1 && stays.length <= MAX_ROUTE_STOPS) {
    return { name: formatRoute(stays.map(({ city, nights }) => ({ name: writtenPlace(city), nights }))), main: stays[0].city };
  }
  if (stays.length) return { name: writtenPlace(stays[0].city), main: stays[0].city };

  for (const item of of(['activity', 'excursion', 'other'])) {
    const city = bookingStayCity(item.booking.address, item.text);
    if (city) return { name: writtenPlace(city), main: city };
  }
  const journeys = of(['flight', 'train', 'bus', 'boat', 'car']);
  for (const item of journeys) {
    const { kind, outbound } = item.booking;
    const read = stationCity(outbound?.to ?? '', BOOKING_PLACES);
    const city = bookingCity(read ?? arrivalCityIn(item.text, BOOKING_PLACES), read ? (outbound?.to ?? '') : item.text, { kind, from: outbound?.from ?? '' });
    if (city) return { name: writtenPlace(city), main: city };
  }
  // Voiture louée sur place : la seule ville citée.
  for (const item of journeys.filter((entry) => entry.booking.kind === 'car')) {
    const cities = citiesIn(item.text, BOOKING_PLACES);
    const city = cities.length === 1 ? bookingCity(cities[0], item.text) : null;
    if (city) return { name: writtenPlace(city), main: city };
  }
  return null;
}

/** Destination (si rien n'est déjà écrit), nom (s'il est vide) et dates du voyage. */
export function formPatchFrom(pending: PendingImport, values: TripFormValues): Partial<TripFormValues> {
  const patch: Partial<TripFormValues> = {};
  const found = destinationOf(pending.items);
  if (found && !values.destination.trim()) {
    const { timezone, currency } = destinationDefaults(found.main, ALL_COUNTRIES);
    patch.destination = found.name;
    if (timezone) patch.timezone = timezone;
    if (currency) patch.baseCurrency = currency;
  }
  const range = tripDays(pending.items);
  if (range) {
    patch.startDate = range.start;
    // Un seul billet d'aller : son jour n'est pas un retour. Un retour déjà choisi est gardé s'il tient encore.
    const only = pending.items.length === 1 ? pending.items[0].booking : null;
    const outbound = only !== null && isJourneyKind(only.kind) && !isRoundTrip(only);
    if (!outbound) Object.assign(patch, { endDate: range.end, oneWay: false });
    else if (!values.endDate || values.endDate <= range.start) Object.assign(patch, { endDate: null, oneWay: true });
  }
  return patch;
}

// ---------------------------------------------------------------------------
// Ce qu'on demande au service d'enregistrer
// ---------------------------------------------------------------------------

/** Trajet avec deux dates, ou avec un retour écrit le même jour : un aller et un retour (un logement, lui, couvre tout le séjour). */
export function isRoundTrip(booking: BookingDraft): boolean {
  return isJourneyKind(booking.kind) && booking.endDate !== null && (hasTwoDates(booking) || booking.inbound !== undefined);
}

/**
 * Le formulaire d'un billet n'a qu'une date et un lieu : le retour, l'arrivée ou le départ du logement y seraient perdus sans
 * qu'on le voie. Quand le document les dit, on garde toute la réservation.
 */
export function needsWholeBooking({ booking }: PendingItem): boolean {
  if (booking.kind === 'lodging') return hasTwoDates(booking);
  return isRoundTrip(booking) || (isJourneyKind(booking.kind) && booking.startDate !== null && booking.outbound !== undefined);
}

/** « … (aller) » et « … (retour) », ou les deux routes quand les gares sont écrites. */
function roundTripTitles(booking: BookingDraft, title: string): { title: string; returnTitle: string } {
  const out = routeTitle(booking.kind, booking.outbound);
  const back = routeTitle(booking.kind, booking.inbound);
  if (out && back) return { title: out, returnTitle: back };
  return { title: t('trip.import.outbound', { title }), returnTitle: t('trip.import.return', { title }) };
}

function ticketInput(item: PendingItem, { document, detection }: PendingTicket, planned: boolean): ImportTicketInput {
  const { booking } = item;
  // Un seul document, connu par son texte : les corrections faites à l'écran valent aussi pour lui.
  const follows = item.tickets.length === 1 && detection.source !== 'boardingPass' && !detection.startsAt;
  const type = follows ? (ticketTypeOfBooking(booking.kind) ?? 'other') : detection.type;
  return {
    type,
    title: follows || detection.source === 'pdfText' || detection.source === 'photoText' ? itemTitle(item) : detection.title.trim() || itemTitle(item),
    file: document.file,
    fileKind: document.fileKind,
    fileName: document.fileName,
    barcode: detection.barcode,
    startsAt: detection.startsAt,
    day: follows ? booking.startDate : detection.day,
    time: follows ? booking.startTime : detection.time,
    location: follows ? (isJourneyKind(booking.kind) && booking.outbound?.from) || booking.address.trim() : detection.location,
    reference: follows ? booking.reference.trim() : detection.reference,
    seat: detection.seat,
    passengerName: detection.passengerName,
    planned,
  };
}

/** Détails d'une excursion ; une adresse dont le texte ne dit pas que c'est le rendez-vous va dans les notes. */
function outingInput({ kind, outing, provider }: BookingDraft) {
  if (kind !== 'excursion') return {};
  const details = outing ?? emptyOuting();
  return {
    outing: { ...details, provider: details.provider || provider },
    notes: details.otherAddress ? t('trip.import.otherAddress', { address: details.otherAddress }) : '',
  };
}

/** Deux billets pour le même départ (un par voyageur) ne font qu'une ligne au programme. */
function eventKey({ kind, startDate, startTime, address }: BookingDraft): string | null {
  const place = kind === 'lodging' ? address.trim().toLowerCase() : '';
  if (!startDate || !(kind === 'lodging' ? place : startTime)) return null;
  return [kind, startDate, startTime, place].join('|');
}

/** Une demande par réservation. */
export function toImportInputs(pending: PendingImport, tripCurrency: CurrencyCode): BookingImportInput[] {
  const seen = new Set<string>();
  return sortItems(pending.items).map((item) => {
    const { booking } = item;
    const title = itemTitle(item);
    const amount = amountOf(item, tripCurrency);
    const key = eventKey(booking);
    const repeated = key !== null && seen.has(key);
    if (key) seen.add(key);
    // Carte Wallet : c'est le billet lui-même, daté à la minute, qui va au programme.
    const dated = !booking.startDate && item.tickets.some((ticket) => ticket.detection.startsAt);
    return {
      event:
        booking.startDate && !repeated
          ? {
              kind: booking.kind,
              title,
              startDate: booking.startDate,
              endDate: booking.endDate,
              startTime: booking.startTime,
              endTime: booking.endTime,
              address: booking.address.trim(),
              reference: booking.reference.trim(),
              ...outingInput(booking),
              ...(isJourneyKind(booking.kind) ? { outbound: booking.outbound, inbound: booking.inbound } : {}),
              ...(isRoundTrip(booking) ? roundTripTitles(booking, title) : {}),
            }
          : null,
      expense:
        amount !== null
          ? { title, amountMinor: amount, currency: bookingCurrency(item, tripCurrency), date: booking.startDate ?? todayISO(), kind: booking.kind }
          : null,
      tickets: item.tickets.map((ticket) => ticketInput(item, ticket, !dated && booking.startDate !== null)),
    };
  });
}

/** Prix trouvé, écrit comme on le taperait (« 1012,50 »). */
export function amountTextOf(booking: BookingDraft): string {
  if (booking.amountMinor === null || !booking.currency) return '';
  return formatMoney(booking.amountMinor, booking.currency, { compact: true })
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '');
}
