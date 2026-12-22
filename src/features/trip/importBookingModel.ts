/**
 * Ce qui a été importé à la création d'un voyage, en attendant « Créer le voyage » :
 * le mail collé (déjà lu et retouché) et les billets choisis (fichiers déjà copiés dans l'app).
 */
import { DESTINATION_COUNTRIES, DESTINATIONS } from '@/data/destinations';
import { destinationIn, type BookingDraft } from '@/domain/bookingImport';
import { formatDateRange, todayISO } from '@/domain/dates';
import { destinationDefaults } from '@/domain/destinations';
import { formatMoney, parseAmountInput } from '@/domain/money';
import type { CurrencyCode, ISODate } from '@/domain/types';
import type { TicketDetection } from '@/features/tickets/ticketModel';
import { t } from '@/i18n';
import type { BookingImportInput, ImportTicketInput } from '@/services/bookingImport';
import type { PickedDocument } from '@/services/documents';

import type { TripFormValues } from './tripFormModel';

export interface PendingTicket {
  document: PickedDocument;
  detection: TicketDetection;
}

export interface PendingImport {
  /** Texte collé, gardé pour rouvrir la fenêtre telle quelle. */
  text: string;
  /** Ce que le texte a donné, avec les retouches (adresse, référence). */
  booking: BookingDraft;
  /** Prix tel que tapé ou trouvé (« 1012,50 »), dans `booking.currency` ou la devise du voyage. */
  amountText: string;
  tickets: PendingTicket[];
}

export function bookingCurrency(pending: PendingImport, tripCurrency: CurrencyCode): CurrencyCode {
  return pending.booking.currency ?? tripCurrency;
}

function amountOf(pending: PendingImport, tripCurrency: CurrencyCode): number | null {
  const amount = parseAmountInput(pending.amountText, bookingCurrency(pending, tripCurrency));
  return amount && amount > 0 ? amount : null;
}

/** Quelque chose à enregistrer ? (sinon le bouton « Utiliser » reste grisé) */
export function hasImportContent(pending: PendingImport, tripCurrency: CurrencyCode): boolean {
  const { booking } = pending;
  return (
    pending.tickets.length > 0 ||
    Boolean(booking.startDate || booking.address.trim() || booking.reference.trim()) ||
    amountOf(pending, tripCurrency) !== null
  );
}

export function eventTitle(booking: Pick<BookingDraft, 'kind' | 'provider'>): string {
  const kind = t(`trip.import.kind.${booking.kind}`);
  return booking.provider ? t('trip.import.eventTitle', { kind, provider: booking.provider }) : kind;
}

function ticketDay(detection: TicketDetection): ISODate | null {
  return detection.day ?? (detection.startsAt ? detection.startsAt.slice(0, 10) : null);
}

/** Pastilles du résumé : « Logement · Airbnb », « 12–19 mars 2027 », « 1 012,50 € », « 2 billet(s) ». */
export function importSummary(pending: PendingImport, tripCurrency: CurrencyCode): string[] {
  const { booking } = pending;
  const parts: string[] = [];
  // Le titre vient toujours en premier (même si seule une référence a été trouvée).
  if (booking.startDate || booking.address.trim() || booking.reference.trim() || !pending.tickets.length) {
    parts.push(eventTitle(booking));
  }
  if (booking.startDate) parts.push(formatDateRange(booking.startDate, booking.endDate ?? booking.startDate));
  const amount = amountOf(pending, tripCurrency);
  if (amount !== null) parts.push(formatMoney(amount, bookingCurrency(pending, tripCurrency)));
  const count = pending.tickets.length;
  if (count) parts.push(count === 1 ? t('trip.import.ticketsOne') : t('trip.import.ticketsMany', { n: count }));
  return parts;
}

/**
 * Ce que l'import remplit dans le formulaire : destination (si une ville connue est citée, avec
 * son fuseau et sa devise), nom (s'il est vide) et dates (celles du mail, sinon celles des billets).
 */
export function formPatchFrom(pending: PendingImport, values: TripFormValues): Partial<TripFormValues> {
  const patch: Partial<TripFormValues> = {};
  const city = destinationIn(pending.booking.address, pending.text, DESTINATIONS);
  if (city && !values.destination.trim()) {
    const { timezone, currency } = destinationDefaults(city, DESTINATION_COUNTRIES);
    patch.destination = city.name;
    if (timezone) patch.timezone = timezone;
    if (currency) patch.baseCurrency = currency;
  }
  if (city && !values.name.trim()) patch.name = city.name;

  let start = pending.booking.startDate;
  let end = pending.booking.endDate;
  if (!start) {
    const days = pending.tickets.map((ticket) => ticketDay(ticket.detection)).filter((day): day is ISODate => !!day).sort();
    start = days[0] ?? null;
    end = days.length > 1 ? days[days.length - 1] : null;
  }
  if (start) {
    patch.startDate = start;
    patch.endDate = end && end >= start ? end : start;
  }
  return patch;
}

export function ticketInput({ document, detection }: PendingTicket): ImportTicketInput {
  return {
    type: detection.type,
    title: detection.title.trim() || t(`tickets.types.${detection.type}`),
    file: document.file,
    fileKind: document.fileKind,
    fileName: document.fileName,
    barcode: detection.barcode,
    startsAt: detection.startsAt,
    day: detection.day,
    time: detection.time,
    location: detection.location,
    reference: detection.reference,
    seat: detection.seat,
    passengerName: detection.passengerName,
  };
}

/** Trajet avec deux dates : un aller et un retour (un logement, lui, couvre tout le séjour). */
function isRoundTrip(booking: BookingDraft): boolean {
  return booking.kind !== 'lodging' && booking.kind !== 'other' && Boolean(booking.endDate && booking.endDate !== booking.startDate);
}

/** Ce qu'on demande au service d'enregistrer une fois le voyage créé. */
export function toImportInput(pending: PendingImport, tripCurrency: CurrencyCode): BookingImportInput {
  const { booking } = pending;
  const title = eventTitle(booking);
  const amount = amountOf(pending, tripCurrency);
  return {
    event: booking.startDate
      ? {
          kind: booking.kind,
          title,
          startDate: booking.startDate,
          endDate: booking.endDate,
          startTime: booking.startTime,
          endTime: booking.endTime,
          address: booking.address.trim(),
          reference: booking.reference.trim(),
          ...(isRoundTrip(booking)
            ? { title: t('trip.import.outbound', { title }), returnTitle: t('trip.import.return', { title }) }
            : {}),
        }
      : null,
    expense:
      amount !== null
        ? { title, amountMinor: amount, currency: bookingCurrency(pending, tripCurrency), date: booking.startDate ?? todayISO() }
        : null,
    tickets: pending.tickets.map(ticketInput),
  };
}

/** Prix trouvé, écrit comme on le taperait (« 1012,50 »). */
export function amountTextOf(booking: BookingDraft): string {
  if (booking.amountMinor === null || !booking.currency) return '';
  return formatMoney(booking.amountMinor, booking.currency, { compact: true })
    .replace(/[^\d,.-]/g, '')
    .replace(/\./g, '');
}
