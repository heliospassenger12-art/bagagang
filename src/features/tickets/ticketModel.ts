/**
 * Billets : petites fonctions PURES utilisées par les écrans (tri, lecture de
 * ce qu'un code-barres, le texte d'un PDF ou un nom de fichier nous apprend).
 * Testées dans ticketModel.test.ts.
 */
import { parseBooking, ticketTypeOfBooking, type BookingDate } from '@/domain/bookingImport';
import type { PdfTextFailure } from '@/domain/pdfText';
import { bcbpDate, guessTicketType, OUTING_TICKET_TYPES, parseBCBP, suggestTicketTitle, TRANSPORT_TICKET_TYPES } from '@/domain/tickets';
import { toISODate } from '@/domain/dates';
import type { ISODate, ISODateTime, Ticket, TicketBarcode, TicketFileKind, TicketType } from '@/domain/types';

/** Ordre des types dans le formulaire. */
export const TICKET_TYPES: readonly TicketType[] = [...TRANSPORT_TICKET_TYPES, ...OUTING_TICKET_TYPES];

/** Ce qu'on ajoute : un transport (« Billets et papiers ») ou une sortie (« Programme », `?for=program`). */
export type TicketScope = 'transport' | 'program';

export function typesOf(scope: TicketScope): readonly TicketType[] {
  return scope === 'transport' ? TRANSPORT_TICKET_TYPES : OUTING_TICKET_TYPES;
}

/** Le document dit lui-même ce qu'il est : un concert importé depuis « Billets » part au Programme, et l'inverse. */
export function scopeAfterImport(asked: TicketScope, type: TicketType): TicketScope {
  if (type === 'other') return asked;
  return TRANSPORT_TICKET_TYPES.includes(type) ? 'transport' : 'program';
}

/** Seuls les QR codes sont redessinés en grand par l'app. */
export function isQrFormat(format: string): boolean {
  return /^qr/.test(format.trim().toLowerCase());
}

/** Nom lisible d'un format de code-barres : `qr` → « QR », `pdf417` → « PDF417 », `aztec` → « Aztec ». */
export function barcodeFormatLabel(format: string): string {
  const cleaned = format.trim().toLowerCase();
  if (isQrFormat(cleaned)) return 'QR';
  if (cleaned === 'aztec') return 'Aztec';
  if (cleaned === 'datamatrix') return 'Data Matrix';
  return cleaned.toUpperCase() || '?';
}

/**
 * Billets datés d'abord, du plus proche au plus lointain, puis les billets
 * sans date (les plus récemment ajoutés en premier).
 */
export function sortTickets(tickets: readonly Ticket[]): Ticket[] {
  return [...tickets].sort((a, b) => {
    if (a.startsAt && b.startsAt) return Date.parse(a.startsAt) - Date.parse(b.startsAt) || (a.id < b.id ? -1 : 1);
    if (a.startsAt) return -1;
    if (b.startsAt) return 1;
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });
}

/** D'où viennent les informations pré-remplies (sert à choisir le message affiché). */
export type DetectionSource =
  | 'boardingPass'
  | 'barcode'
  | 'noBarcode'
  | 'pkpass'
  | 'pkpassUnreadable'
  /** PDF dont le texte a été lu et a donné quelque chose. */
  | 'pdfText'
  /** Capture ou photo dont le texte a été lu et a donné quelque chose. */
  | 'photoText'
  /** PDF lu, mais rien de reconnu dans son texte. */
  | 'pdf'
  /** PDF sans texte (une image, un scan). */
  | 'pdfScan'
  /** PDF protégé par un mot de passe. */
  | 'pdfLocked'
  | 'manual';

/** Ce que l'import a permis de pré-remplir. Tout reste modifiable dans le formulaire. */
export interface TicketDetection {
  source: DetectionSource;
  type: TicketType;
  /** `true` si le type vient du nom du fichier (on le dit à l'utilisateur). */
  typeGuessed: boolean;
  title: string;
  /** Jour seul (carte d'embarquement : le code-barres ne contient pas l'heure). */
  day: ISODate | null;
  /** Heure écrite dans le document (« 08:14 », à l'heure du lieu), avec `day`. */
  time: string | null;
  /** Plusieurs dates lues, sans savoir laquelle est la bonne : on demande. */
  dateChoices?: BookingDate[];
  /** Instant complet (carte Wallet). */
  startsAt: ISODateTime | null;
  location: string;
  reference: string;
  seat: string;
  passengerName: string;
  barcode: TicketBarcode | null;
  /** Vol et trajet d'une carte d'embarquement, pour le résumé (« AC834 », « YUL → FRA »). */
  flight: string;
  route: string;
}

const EMPTY: TicketDetection = {
  source: 'manual',
  type: 'other',
  typeGuessed: false,
  title: '',
  day: null,
  time: null,
  startsAt: null,
  location: '',
  reference: '',
  seat: '',
  passengerName: '',
  barcode: null,
  flight: '',
  route: '',
};

export function emptyDetection(): TicketDetection {
  return { ...EMPTY };
}

/** « billet_train-paris.lyon.pdf » → « Billet train paris lyon ». */
export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[a-z0-9]{2,6}$/i, '');
  const spaced = withoutExtension.replace(/[_.-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return spaced ? spaced[0].toUpperCase() + spaced.slice(1) : '';
}

function guessFromName(fileName: string): Pick<TicketDetection, 'type' | 'typeGuessed'> {
  const type = guessTicketType(fileName);
  return { type, typeGuessed: type !== 'other' };
}

/**
 * Image importée : `barcode` est ce que le lecteur a trouvé dedans (ou `null`).
 * Une carte d'embarquement (norme BCBP) donne le vol, le passager, le siège,
 * la référence et le JOUR du vol ; l'heure n'y figure pas. `text` : ce qui a été lu sur l'image
 * (vide si cet appareil ne sait pas le faire). Le code-barres passe avant le texte, plus fragile.
 */
export function detectFromImage(barcode: TicketBarcode | null, fileName: string, now: Date, text = ''): TicketDetection {
  const read = text.trim() ? parseBooking(text, toISODate(now)) : null;
  const pass = barcode ? parseBCBP(barcode.value) : null;
  if (barcode && pass) {
    return {
      ...EMPTY,
      source: 'boardingPass',
      type: 'flight',
      title: suggestTicketTitle('flight', { from: pass.from, to: pass.to, reference: pass.flightNumber }),
      day: bcbpDate(pass.dayOfYear, now),
      // L'heure ne vaut que si l'image montre bien ce jour-là.
      time: read?.startDate === bcbpDate(pass.dayOfYear, now) ? read.startTime : null,
      location: pass.from,
      reference: pass.pnr,
      seat: pass.seat,
      passengerName: pass.passengerName,
      barcode,
      flight: pass.flightNumber,
      route: `${pass.from} → ${pass.to}`,
    };
  }
  const guess = guessFromName(fileName);
  const type = read ? ticketTypeOfBooking(read.kind) : null;
  if (read && (type || read.startDate || read.address || read.reference)) {
    return {
      ...EMPTY,
      source: 'photoText',
      type: type ?? guess.type,
      typeGuessed: type ? false : guess.typeGuessed,
      title: suggestTicketTitle(type ?? guess.type),
      day: read.startDate,
      time: read.startDate ? read.startTime : null,
      ...(read.dateChoices ? { dateChoices: read.dateChoices } : {}),
      location: read.address,
      reference: read.reference,
      barcode,
    };
  }
  return {
    ...EMPTY,
    ...guess,
    source: barcode ? 'barcode' : 'noBarcode',
    // Un nom d'image (« IMG_0042 ») ne fait pas un titre : on ne propose que le type reconnu.
    title: guess.typeGuessed ? suggestTicketTitle(guess.type) : '',
    barcode,
  };
}

/** Ce que la lecture du texte d'un PDF a donné (`readPdfText`, sur le téléphone). */
export interface PdfRead {
  text: string;
  failure: PdfTextFailure | null;
}

/**
 * PDF importé. Avec son texte (`read`), on reprend ce qui y est ÉCRIT : sorte de billet, jour,
 * heure, adresse, référence (même lecture que « Importer une réservation »). Sans texte (scan,
 * mot de passe), seul le nom du fichier nous renseigne. `today` complète une date écrite sans année.
 */
export function detectFromPdf(fileName: string, read: PdfRead | null = null, today: ISODate | null = null): TicketDetection {
  const base: TicketDetection = { ...EMPTY, ...guessFromName(fileName), source: 'pdf', title: titleFromFileName(fileName) };
  if (!read || !today) return base;
  if (read.failure === 'protected') return { ...base, source: 'pdfLocked' };
  if (read.failure || !read.text.trim()) return { ...base, source: 'pdfScan' };
  const booking = parseBooking(read.text, today);
  const type = ticketTypeOfBooking(booking.kind);
  if (!type && !booking.startDate && !booking.address && !booking.reference) return base;
  return {
    ...base,
    source: 'pdfText',
    type: type ?? base.type,
    typeGuessed: type ? false : base.typeGuessed,
    day: booking.startDate,
    time: booking.startDate ? booking.startTime : null,
    ...(booking.dateChoices ? { dateChoices: booking.dateChoices } : {}),
    location: booking.address,
    reference: booking.reference,
  };
}

/** Champs utiles d'une carte Wallet déjà lue (voir `passToTicketDraft` dans services/pkpass). */
export interface PassDraftLike {
  type: TicketType;
  title: string;
  startsAt: ISODateTime | null;
  location: string;
  reference: string;
  seat: string;
  passengerName: string;
}

/** Carte Wallet (.pkpass). `draft` est `null` quand l'archive n'a pas pu être lue. */
export function detectFromPass(
  draft: PassDraftLike | null,
  barcode: TicketBarcode | null,
  fileName: string,
): TicketDetection {
  if (!draft) {
    return { ...EMPTY, ...guessFromName(fileName), source: 'pkpassUnreadable', title: titleFromFileName(fileName) };
  }
  return {
    ...EMPTY,
    source: 'pkpass',
    type: draft.type,
    title: draft.title || titleFromFileName(fileName),
    startsAt: draft.startsAt,
    location: draft.location,
    reference: draft.reference,
    seat: draft.seat,
    passengerName: draft.passengerName,
    barcode,
  };
}

/** Libellé court du fichier joint, pour les pastilles des cartes. */
export function fileKindOf(ticket: Pick<Ticket, 'file' | 'fileKind'>): TicketFileKind | null {
  return ticket.file ? ticket.fileKind : null;
}
