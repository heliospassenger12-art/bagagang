/**
 * Carnet de voyage (PDF) : un vrai document à garder dans Fichiers, à envoyer ou à imprimer.
 * Il reprend le voyage tel que le voit UNE personne : page de titre, programme jour par jour
 * (heures, lieux, points GPS, références), billets, listes, comptes et contacts des voyageurs.
 *
 * Deux parties dans ce fichier :
 * 1. `buildTripBookletHtml` : une fonction PURE (aucun accès au téléphone ni à la base) qui écrit la
 *    page HTML. Elle refait elle-même le tri privé / partagé et échappe tous les textes saisis.
 * 2. `shareTripBooklet` / `printTripBooklet` : transforment cette page en PDF avec `expo-print`,
 *    puis ouvrent la feuille de partage ou la fenêtre d'impression. Dans un navigateur, le carnet
 *    s'ouvre dans un nouvel onglet, d'où on l'imprime ou l'enregistre en PDF.
 *
 * Confidentialité : le carnet ne contient que ce que l'identité affichée a le droit de voir.
 * Deux versions : « mon carnet » (avec mes éléments privés, marqués « Privé ») et « carnet du
 * groupe » (uniquement ce qui est partagé avec tout le groupe), à préférer avant de l'envoyer.
 * Les textes viennent de l'écran (`labels`), qui les lit dans le dictionnaire.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { Platform } from 'react-native';

import { db, nowIso } from '@/data/db';
import { computeBalances, expenseToBase, simplifyDebts, summarize, type Transfer } from '@/domain/balances';
import {
  deviceTimeZone,
  formatDateRange,
  formatDateTime,
  formatDayLong,
  formatDayShort,
  formatTime,
  timeZoneLabel,
  tripDurationDays,
  zonedDayOf,
} from '@/domain/dates';
import { atMidnight, endTimeKnown, startTimeKnown } from '@/domain/eventTime';
import { accountGuests } from '@/domain/expensePeople';
import { formatTripDates } from '@/domain/oneWay';
import { buildItinerary, formatCoordinates, isTransport, type ItineraryDay, type ItineraryStep } from '@/domain/itinerary';
import { formatMoney } from '@/domain/money';
import { selectVisibleTripData, type TripRows, type VisibleTripData } from '@/domain/offline';
import { isTripMember } from '@/domain/permissions';
import { formatPhone, isStoredPhone } from '@/domain/phone';
import type {
  Checklist,
  ChecklistItem,
  ChecklistKind,
  Expense,
  ID,
  ISODateTime,
  PlanEventType,
  Shareable,
  Ticket,
  TicketType,
  TimeZone,
  Trip,
  User,
} from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';
import { shareFile } from './share';
import { routeLabel } from '@/domain/roadTrip';

// ---------------------------------------------------------------------------
// 1. La page HTML (fonction pure)
// ---------------------------------------------------------------------------

/**
 * - `mine`  : tout ce que la personne voit, y compris ses éléments privés (marqués « Privé ») ;
 * - `group` : seulement ce qui est partagé avec TOUT le groupe (à choisir avant d'envoyer le carnet).
 */
export type BookletScope = 'mine' | 'group';

/** Textes du carnet. `{nom}` est remplacé par la valeur correspondante. */
export interface BookletLabels {
  appName: string;
  documentTitle: string;
  /** « Généré le {date} » */
  generatedOn: string;
  /** « {count} jour » / « {count} jours » */
  durationDays: { one: string; other: string };
  participants: string;
  /** « Carnet de {name} : … » */
  scopeMine: string;
  scopeGroup: string;
  privateTag: string;
  customTag: string;
  program: {
    title: string;
    empty: string;
    /** « Jour {number} » */
    dayNumber: string;
    before: string;
    after: string;
    freeDay: string;
    /** « Arrivée {time} » */
    arrival: string;
    /** « Jusqu’à {time} » */
    until: string;
    /** « heure de {place} » */
    localTime: string;
    gps: string;
    reference: string;
  };
  planTypes: Record<PlanEventType, string>;
  tickets: {
    title: string;
    empty: string;
    note: string;
    date: string;
    place: string;
    reference: string;
    seat: string;
    passenger: string;
    notes: string;
  };
  ticketTypes: Record<TicketType, string>;
  lists: {
    title: string;
    empty: string;
    emptyList: string;
    /** « {done}/{total} » */
    progress: string;
    done: string;
    todo: string;
  };
  listKinds: Record<ChecklistKind, string>;
  accounts: {
    title: string;
    empty: string;
    groupExpenses: string;
    date: string;
    label: string;
    paidBy: string;
    amount: string;
    total: string;
    perPerson: string;
    person: string;
    paid: string;
    share: string;
    balance: string;
    toSettle: string;
    settled: string;
    /** « {from} doit {amount} à {to} » */
    owes: string;
    settlements: string;
    /** « {from} a remboursé {amount} à {to} » */
    settlementLine: string;
    personal: string;
    personalTotal: string;
    unknownUser: string;
  };
  contacts: { title: string; note: string };
  footer: string;
}

export interface BookletInput {
  trip: Trip;
  /** Participants du voyage (nom et numéro), dans l'ordre d'affichage. */
  members: readonly Pick<User, 'id' | 'name' | 'phone'>[];
  /** Lignes du voyage telles qu'en base, privées et partagées mélangées : le tri est fait ici. */
  rows: TripRows;
  /** Personne pour qui le carnet est écrit. */
  viewerId: ID;
  scope: BookletScope;
  generatedAt: ISODateTime;
  /** Fuseau dans lequel écrire la date de création (celui du téléphone). */
  timezone: TimeZone;
  labels: BookletLabels;
}

/** Rend un texte saisi inoffensif dans une page HTML (aucune balise ne peut s'y glisser). */
export function escapeHtml(value: unknown): string {
  const text = typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Texte sur plusieurs lignes (notes) : échappé, puis les retours à la ligne deviennent des `<br>`. */
function multiline(value: string): string {
  return escapeHtml(value.trim()).replace(/\r?\n/g, '<br>');
}

/** Remplace `{nom}` par sa valeur (déjà échappée par l'appelant si elle vient d'une saisie). */
function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

const e = escapeHtml;

/** Feuille de style du carnet : sobre, lisible une fois imprimée, sans image ni police à charger. */
const BOOKLET_CSS = `
@page { size: A4; margin: 15mm 13mm; }
@media screen and (min-width: 700px) { body { max-width: 820px; margin: 0 auto !important; padding: 28px 32px; } }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; font-family: -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif; font-size: 10.5pt; line-height: 1.42; color: #12222b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
h1, h2, h3, p { margin: 0; }
.cover { min-height: 235mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; break-after: page; }
.brand { font-size: 10pt; letter-spacing: 2.5pt; text-transform: uppercase; color: #0a7e8c; font-weight: 700; }
.cover h1 { font-size: 32pt; line-height: 1.1; margin-top: 10pt; letter-spacing: -0.4pt; }
.cover .where { font-size: 15pt; margin-top: 12pt; color: #0a7e8c; font-weight: 600; }
.cover .when { font-size: 12.5pt; margin-top: 4pt; color: #5b6972; }
.rule { width: 46pt; height: 3pt; background: #f2603f; border-radius: 2pt; margin: 20pt 0; }
.cover .label { font-size: 8.5pt; text-transform: uppercase; letter-spacing: 1.2pt; color: #5b6972; font-weight: 700; }
.cover .people { font-size: 12.5pt; margin-top: 3pt; }
.notice { margin-top: 26pt; padding: 9pt 11pt; border-left: 3pt solid #0a7e8c; background: #eef6f7; font-size: 9.5pt; color: #33444d; border-radius: 0 4pt 4pt 0; }
.generated { margin-top: 12pt; font-size: 9pt; color: #8a969d; }
section { margin-top: 20pt; }
section:first-of-type { margin-top: 0; }
h2 { font-size: 16pt; padding-bottom: 5pt; border-bottom: 1.5pt solid #0a7e8c; margin-bottom: 9pt; page-break-after: avoid; break-after: avoid; }
h3 { font-size: 11.5pt; margin: 12pt 0 5pt; page-break-after: avoid; break-after: avoid; }
h3 .sub { font-weight: 400; color: #5b6972; }
.muted { color: #5b6972; }
.small { font-size: 9pt; }
.empty { color: #8a969d; font-style: italic; }
.tag { display: inline-block; font-size: 7.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5pt; padding: 1pt 5pt; border-radius: 8pt; vertical-align: 1pt; margin-left: 4pt; white-space: nowrap; }
.tag.private { background: #ece8f7; color: #5b3fb0; }
.tag.custom { background: #fbefd2; color: #8a5a00; }
.tag.kind { background: #e9eef0; color: #33444d; margin-left: 0; margin-right: 5pt; }
.day { margin-top: 12pt; }
.day-title { display: flex; align-items: baseline; gap: 7pt; padding: 4pt 8pt; background: #eef6f7; border-radius: 4pt; page-break-after: avoid; break-after: avoid; }
.day-title .n { font-weight: 700; color: #0a7e8c; white-space: nowrap; }
.day-title .d { font-weight: 600; }
.day.off .day-title { background: #f4f1ec; }
.step { display: flex; gap: 9pt; padding: 6pt 8pt 6pt 8pt; border-bottom: 0.5pt solid #e4ddd2; page-break-inside: avoid; break-inside: avoid; }
.step:last-child { border-bottom: 0; }
.step .time { width: 36pt; flex: none; font-weight: 700; font-variant-numeric: tabular-nums; }
.step .body { flex: 1; min-width: 0; }
.step .title { font-weight: 600; }
.step .line { font-size: 9.5pt; color: #33444d; margin-top: 1.5pt; }
.step .line.gps { color: #5b6972; font-variant-numeric: tabular-nums; }
.k { color: #8a969d; }
.card { border: 0.75pt solid #e4ddd2; border-radius: 5pt; padding: 7pt 9pt; margin-top: 6pt; page-break-inside: avoid; break-inside: avoid; }
.card .title { font-weight: 600; font-size: 11pt; }
.facts { display: flex; flex-wrap: wrap; gap: 2pt 16pt; margin-top: 3pt; font-size: 9.5pt; }
.facts .v { font-weight: 600; }
.list { margin-top: 10pt; }
.items { columns: 2; column-gap: 18pt; margin-top: 2pt; }
.item { display: flex; align-items: flex-start; gap: 6pt; padding: 2pt 0; page-break-inside: avoid; break-inside: avoid; }
.box { flex: none; width: 9.5pt; height: 9.5pt; border: 1pt solid #5b6972; border-radius: 2pt; margin-top: 2pt; font-size: 8pt; line-height: 8pt; text-align: center; font-weight: 700; }
.box.done { background: #0a7e8c; border-color: #0a7e8c; color: #ffffff; }
.item.done .txt { color: #8a969d; text-decoration: line-through; }
table { width: 100%; border-collapse: collapse; margin-top: 3pt; font-size: 9.5pt; }
th { text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.6pt; color: #5b6972; padding: 3pt 6pt 3pt 0; border-bottom: 0.75pt solid #12222b; }
td { padding: 3.5pt 6pt 3.5pt 0; border-bottom: 0.5pt solid #e4ddd2; vertical-align: top; }
tr { page-break-inside: avoid; break-inside: avoid; }
th.num, td.num { text-align: right; padding-right: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
td.nowrap { white-space: nowrap; }
tr.total td { font-weight: 700; border-bottom: 0; border-top: 0.75pt solid #12222b; }
.pos { color: #18794f; }
.neg { color: #b3261e; }
ul.plain { margin: 3pt 0 0; padding: 0; list-style: none; }
ul.plain li { padding: 2.5pt 0; }
.contact { display: flex; justify-content: space-between; gap: 12pt; padding: 4pt 0; border-bottom: 0.5pt solid #e4ddd2; }
.contact .num { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
footer { margin-top: 22pt; padding-top: 6pt; border-top: 0.5pt solid #e4ddd2; font-size: 8.5pt; color: #8a969d; text-align: center; }
`;

/** Pastille « Privé » / « Partagé avec certains » : rien pour un élément partagé avec tout le groupe. */
function shareTag(item: Pick<Shareable, 'visibility'>, labels: BookletLabels): string {
  if (item.visibility === 'private') return `<span class="tag private">${e(labels.privateTag)}</span>`;
  if (item.visibility === 'custom') return `<span class="tag custom">${e(labels.customTag)}</span>`;
  return '';
}

/** « 14 déc. 2026 à 15:02 », dans le fuseau donné. */
function formatStamp(iso: ISODateTime, tz: TimeZone): string {
  const day = zonedDayOf(iso, tz);
  const time = formatTime(iso, tz);
  if (!day) return '';
  return time ? `${formatDateRange(day, day)} à ${time}` : formatDateRange(day, day);
}

function coverHtml(input: BookletInput, viewerName: string): string {
  const { trip, labels, members } = input;
  const days = tripDurationDays(trip.startDate, trip.endDate);
  const duration = fill(days < 2 ? labels.durationDays.one : labels.durationDays.other, { count: days });
  const dates = formatTripDates(trip);
  const notice =
    input.scope === 'mine' ? fill(e(labels.scopeMine), { name: e(viewerName) }) : e(labels.scopeGroup);
  return `<div class="cover">
<p class="brand">${e(labels.appName)} · ${e(labels.documentTitle)}</p>
<h1>${e(trip.name)}</h1>
${trip.destination.trim() ? `<p class="where">${e(routeLabel(trip.destination))}</p>` : ''}
<p class="when">${e([dates, trip.oneWay ? '' : duration].filter(Boolean).join(' · '))}</p>
<div class="rule"></div>
<p class="label">${e(labels.participants)}</p>
<p class="people">${members.map((member) => e(member.name)).join(' · ')}</p>
<p class="notice">${notice}</p>
<p class="generated">${fill(e(labels.generatedOn), { date: e(formatStamp(input.generatedAt, input.timezone)) })}</p>
</div>`;
}

/** Une étape du programme : heure, titre, lieux, arrivée, points GPS, référence, notes. */
function stepHtml(step: ItineraryStep, trip: Trip, labels: BookletLabels): string {
  const { event } = step;
  const lines: string[] = [];
  const transport = isTransport(event.type);
  const place = [event.location.trim(), transport ? event.endLocation.trim() : ''].filter(Boolean).join(' → ');
  if (place) lines.push(`<p class="line">${e(place)}</p>`);

  if (event.endsAt) {
    const endZone = event.endTimezone ?? event.startTimezone;
    const endDay = zonedDayOf(event.endsAt, endZone);
    const timed = endTimeKnown(event);
    // Si la fin tombe un autre jour (vol de nuit, hôtel), on écrit le jour avec l'heure ; sans heure connue, le jour seul.
    const shown = endDay !== step.day ? (timed ? formatDateTime(event.endsAt, endZone) : formatDayShort(endDay)) : timed ? formatTime(event.endsAt, endZone) : '';
    if (shown) {
      const zoneNote = timed && endZone !== trip.timezone ? ` (${fill(e(labels.program.localTime), { place: e(timeZoneLabel(endZone)) })})` : '';
      lines.push(
        `<p class="line">${fill(e(transport ? labels.program.arrival : labels.program.until), { time: e(shown) })}${zoneNote}</p>`,
      );
    }
  }

  const points = [step.start, step.end].filter((point): point is NonNullable<typeof point> => point !== null);
  if (points.length > 0) {
    lines.push(
      `<p class="line gps"><span class="k">${e(labels.program.gps)}</span> ${points.map((point) => e(formatCoordinates(point))).join(' → ')}</p>`,
    );
  }
  if (event.reference.trim()) {
    lines.push(`<p class="line"><span class="k">${e(labels.program.reference)}</span> ${e(event.reference.trim())}</p>`);
  }
  if (event.notes.trim()) lines.push(`<p class="line muted">${multiline(event.notes)}</p>`);

  // Réservation dont on ne sait que le jour : rien dans la colonne des heures, jamais « 00:00 ».
  const time = startTimeKnown(event) ? formatTime(event.startsAt, event.startTimezone) : '';
  const zone =
    time && event.startTimezone !== trip.timezone
      ? `<p class="line small muted">${fill(e(labels.program.localTime), { place: e(timeZoneLabel(event.startTimezone)) })}</p>`
      : '';
  return `<div class="step">
<div class="time">${e(time)}</div>
<div class="body">
<p class="title"><span class="tag kind">${e(labels.planTypes[event.type] ?? '')}</span>${e(event.title)}${shareTag(event, labels)}</p>
${zone}${lines.join('\n')}
</div>
</div>`;
}

function dayHtml(day: ItineraryDay, trip: Trip, labels: BookletLabels): string {
  const number =
    day.dayNumber !== null
      ? fill(e(labels.program.dayNumber), { number: day.dayNumber })
      : e(day.kind === 'before' ? labels.program.before : day.kind === 'after' ? labels.program.after : '');
  const steps =
    day.steps.length > 0
      ? day.steps.map((step) => stepHtml(step, trip, labels)).join('\n')
      : `<div class="step"><div class="time"></div><div class="body empty">${e(labels.program.freeDay)}</div></div>`;
  return `<div class="day${day.kind === 'trip' ? '' : ' off'}">
<div class="day-title">${number ? `<span class="n">${number}</span>` : ''}<span class="d">${e(formatDayLong(day.day))}</span></div>
${steps}
</div>`;
}

function programHtml(data: VisibleTripData, input: BookletInput): string {
  const { trip, labels, viewerId } = input;
  // `buildItinerary` refait le tri privé / partagé : une étape qui ne devrait pas être là n'y entre pas.
  const itinerary = buildItinerary(data.planEvents, trip, viewerId);
  const hasSteps = itinerary.all.steps.length > 0;
  const body = hasSteps
    ? itinerary.days.map((day) => dayHtml(day, trip, labels)).join('\n')
    : `<p class="empty">${e(labels.program.empty)}</p>`;
  return `<section><h2>${e(labels.program.title)}</h2>${body}</section>`;
}

/** Billets du plus tôt au plus tard ; ceux sans date à la fin, par titre. */
function sortTickets(tickets: readonly Ticket[]): Ticket[] {
  const ms = (ticket: Ticket) => {
    const value = ticket.startsAt ? Date.parse(ticket.startsAt) : Number.NaN;
    return Number.isNaN(value) ? Number.POSITIVE_INFINITY : value;
  };
  return [...tickets].sort((a, b) => ms(a) - ms(b) || a.title.localeCompare(b.title, 'fr'));
}

function fact(label: string, value: string): string {
  const text = value.trim();
  return text ? `<span><span class="k">${e(label)}</span> <span class="v">${e(text)}</span></span>` : '';
}

function ticketsHtml(data: VisibleTripData, input: BookletInput): string {
  const { labels, trip } = input;
  const l = labels.tickets;
  if (data.tickets.length === 0) return `<section><h2>${e(l.title)}</h2><p class="empty">${e(l.empty)}</p></section>`;
  const cards = sortTickets(data.tickets).map((ticket) => {
    const zone = ticket.timezone ?? trip.timezone;
    const when = !ticket.startsAt ? '' : atMidnight(ticket.startsAt, zone) ? formatDayShort(zonedDayOf(ticket.startsAt, zone)) : formatDateTime(ticket.startsAt, zone);
    const facts = [
      fact(l.date, when),
      fact(l.place, ticket.location),
      fact(l.reference, ticket.reference),
      fact(l.seat, ticket.seat),
      fact(l.passenger, ticket.passengerName),
    ].filter(Boolean);
    return `<div class="card">
<p class="title"><span class="tag kind">${e(labels.ticketTypes[ticket.type] ?? '')}</span>${e(ticket.title)}${shareTag(ticket, labels)}</p>
${facts.length > 0 ? `<div class="facts">${facts.join('')}</div>` : ''}
${ticket.notes.trim() ? `<p class="small muted" style="margin-top:3pt"><span class="k">${e(l.notes)}</span> ${multiline(ticket.notes)}</p>` : ''}
</div>`;
  });
  return `<section><h2>${e(l.title)}</h2><p class="small muted">${e(l.note)}</p>${cards.join('\n')}</section>`;
}

function listHtml(list: Checklist, items: readonly ChecklistItem[], labels: BookletLabels): string {
  const l = labels.lists;
  const sorted = [...items].sort((a, b) => a.sortIndex - b.sortIndex || a.createdAt.localeCompare(b.createdAt));
  const done = sorted.filter((item) => item.done).length;
  const progress = sorted.length > 0 ? fill(e(l.progress), { done, total: sorted.length }) : '';
  const rows =
    sorted.length > 0
      ? `<div class="items">${sorted
          .map((item) => {
            const quantity = item.quantity > 1 ? ` ×${item.quantity}` : '';
            // La case porte aussi un texte caché à l'œil nu : « fait » / « à faire », pour qui écoute le document.
            return `<div class="item${item.done ? ' done' : ''}"><span class="box${item.done ? ' done' : ''}" title="${e(item.done ? l.done : l.todo)}">${item.done ? '✓' : ''}</span><span class="txt">${e(item.label)}${e(quantity)}</span></div>`;
          })
          .join('')}</div>`
      : `<p class="empty small">${e(l.emptyList)}</p>`;
  return `<div class="list">
<h3>${e(list.title)}${shareTag(list, labels)} <span class="sub small">· ${e(labels.listKinds[list.kind] ?? '')}${progress ? ` · ${progress}` : ''}</span></h3>
${rows}
</div>`;
}

function listsHtml(data: VisibleTripData, input: BookletInput): string {
  const { labels } = input;
  if (data.checklists.length === 0) {
    return `<section><h2>${e(labels.lists.title)}</h2><p class="empty">${e(labels.lists.empty)}</p></section>`;
  }
  const lists = [...data.checklists].sort((a, b) => a.kind.localeCompare(b.kind) || a.createdAt.localeCompare(b.createdAt));
  const body = lists
    .map((list) =>
      listHtml(
        list,
        data.checklistItems.filter((item) => item.checklistId === list.id),
        labels,
      ),
    )
    .join('\n');
  return `<section><h2>${e(labels.lists.title)}</h2>${body}</section>`;
}

function signedClass(minor: number): string {
  return minor > 0 ? 'pos' : minor < 0 ? 'neg' : '';
}

function accountsHtml(data: VisibleTripData, input: BookletInput): string {
  const { labels, trip, members, viewerId } = input;
  const l = labels.accounts;
  // Un ami sans l'app peut avoir payé et avoir une part : son prénom aussi est écrit.
  const guests = accountGuests(trip, data.expenses, []).known;
  const names = new Map([...guests, ...members].map((person) => [person.id, person.name]));
  const nameOf = (id: ID) => names.get(id) ?? l.unknownUser;
  const byDate = (a: Expense, b: Expense) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
  const base = trip.baseCurrency;

  // Les comptes du groupe ne portent que sur les dépenses partagées avec TOUT le groupe.
  const group = data.expenses.filter((expense) => expense.visibility === 'group');
  const groupExpenses = group.filter((expense) => expense.kind === 'expense').sort(byDate);
  const settlements = group.filter((expense) => expense.kind === 'settlement').sort(byDate);
  // Dépenses perso : seulement dans « mon carnet », et seulement les miennes.
  const personal =
    input.scope === 'mine'
      ? data.expenses
          .filter((expense) => expense.visibility !== 'group' && expense.ownerId === viewerId && expense.kind === 'expense')
          .sort(byDate)
      : [];

  if (groupExpenses.length === 0 && settlements.length === 0 && personal.length === 0) {
    return `<section><h2>${e(l.title)}</h2><p class="empty">${e(l.empty)}</p></section>`;
  }

  const amountCell = (expense: Expense): string => {
    const original = formatMoney(expense.amountMinor, expense.currency);
    if (expense.currency === base) return e(original);
    const converted = formatMoney(expenseToBase(expense, base).totalBaseMinor, base);
    return `${e(original)}<br><span class="muted small">${e(converted)}</span>`;
  };
  const expenseRow = (expense: Expense, withPayer: boolean): string =>
    `<tr><td class="nowrap">${e(formatDateRange(expense.date, expense.date))}</td><td>${e(expense.title)}${
      expense.note.trim() ? `<br><span class="muted small">${multiline(expense.note)}</span>` : ''
    }</td>${withPayer ? `<td>${e(nameOf(expense.paidBy))}</td>` : ''}<td class="num">${amountCell(expense)}</td></tr>`;

  const parts: string[] = [];

  if (groupExpenses.length > 0 || settlements.length > 0) {
    const memberIds = trip.memberIds;
    const { totalGroupMinor, perUser } = summarize(group, memberIds, base);
    if (groupExpenses.length > 0) {
      parts.push(`<h3>${e(l.groupExpenses)}</h3>
<table><thead><tr><th>${e(l.date)}</th><th>${e(l.label)}</th><th>${e(l.paidBy)}</th><th class="num">${e(l.amount)}</th></tr></thead>
<tbody>${groupExpenses.map((expense) => expenseRow(expense, true)).join('')}
<tr class="total"><td colspan="3">${e(l.total)}</td><td class="num">${e(formatMoney(totalGroupMinor, base))}</td></tr></tbody></table>`);
    }

    // Une ligne par participant, plus les anciens participants encore cités dans une dépense.
    const ids = [...memberIds, ...Object.keys(perUser).filter((id) => !memberIds.includes(id))];
    parts.push(`<h3>${e(l.perPerson)}</h3>
<table><thead><tr><th>${e(l.person)}</th><th class="num">${e(l.paid)}</th><th class="num">${e(l.share)}</th><th class="num">${e(l.balance)}</th></tr></thead>
<tbody>${ids
      .map((id) => {
        const row = perUser[id] ?? { paidMinor: 0, shareMinor: 0, netMinor: 0 };
        return `<tr><td>${e(nameOf(id))}</td><td class="num">${e(formatMoney(row.paidMinor, base))}</td><td class="num">${e(formatMoney(row.shareMinor, base))}</td><td class="num ${signedClass(row.netMinor)}">${e(formatMoney(row.netMinor, base, { signed: true }))}</td></tr>`;
      })
      .join('')}</tbody></table>`);

    let transfers: Transfer[] = [];
    try {
      transfers = simplifyDebts(computeBalances(group, memberIds, base));
    } catch {
      // Soldes incohérents (données abîmées) : on n'invente pas de virements.
      transfers = [];
    }
    parts.push(`<h3>${e(l.toSettle)}</h3>
${
  transfers.length === 0
    ? `<p class="muted">${e(l.settled)}</p>`
    : `<ul class="plain">${transfers
        .map(
          (transfer) =>
            `<li>${fill(e(l.owes), { from: `<b>${e(nameOf(transfer.from))}</b>`, to: `<b>${e(nameOf(transfer.to))}</b>`, amount: `<b>${e(formatMoney(transfer.amountMinor, base))}</b>` })}</li>`,
        )
        .join('')}</ul>`
}`);

    if (settlements.length > 0) {
      parts.push(`<h3>${e(l.settlements)}</h3>
<ul class="plain">${settlements
        .map((settlement) => {
          const to = settlement.shares[0]?.userId ?? '';
          return `<li class="small">${e(formatDateRange(settlement.date, settlement.date))} — ${fill(e(l.settlementLine), { from: e(nameOf(settlement.paidBy)), to: e(nameOf(to)), amount: e(formatMoney(settlement.amountMinor, settlement.currency)) })}</li>`;
        })
        .join('')}</ul>`);
    }
  }

  if (personal.length > 0) {
    const total = personal.reduce((sum, expense) => sum + expenseToBase(expense, base).totalBaseMinor, 0);
    parts.push(`<h3>${e(l.personal)}<span class="tag private">${e(labels.privateTag)}</span></h3>
<table><thead><tr><th>${e(l.date)}</th><th>${e(l.label)}</th><th class="num">${e(l.amount)}</th></tr></thead>
<tbody>${personal.map((expense) => expenseRow(expense, false)).join('')}
<tr class="total"><td colspan="2">${e(l.personalTotal)}</td><td class="num">${e(formatMoney(total, base))}</td></tr></tbody></table>`);
  }

  return `<section><h2>${e(l.title)}</h2>${parts.join('\n')}</section>`;
}

/** Contacts : seulement les voyageurs qui ont un numéro. Rien si personne n'en a. */
function contactsHtml(input: BookletInput): string {
  const { labels, members } = input;
  const withPhone = members.filter((member) => isStoredPhone(member.phone));
  if (withPhone.length === 0) return '';
  return `<section><h2>${e(labels.contacts.title)}</h2>
<p class="small muted">${e(labels.contacts.note)}</p>
${withPhone
  .map(
    (member) =>
      `<div class="contact"><span>${e(member.name)}</span><span class="num">${e(formatPhone(member.phone))}</span></div>`,
  )
  .join('\n')}
</section>`;
}

/** Version « groupe » : on ne garde que ce qui est partagé avec TOUT le groupe. */
function groupOnly(data: VisibleTripData): VisibleTripData {
  const shared = <T extends Pick<Shareable, 'visibility'>>(list: readonly T[]): T[] =>
    list.filter((row) => row.visibility === 'group');
  const checklists = shared(data.checklists);
  const listIds = new Set(checklists.map((list) => list.id));
  return {
    ...data,
    checklists,
    checklistItems: data.checklistItems.filter((item) => listIds.has(item.checklistId)),
    expenses: shared(data.expenses),
    planEvents: shared(data.planEvents),
    tickets: shared(data.tickets),
  };
}

/**
 * Écrit la page HTML du carnet. Fonction pure : mêmes données, même page.
 * - le tri privé / partagé est refait ici (`selectVisibleTripData`), puis réduit au groupe si demandé ;
 * - tous les textes saisis (titres, notes, noms…) sont échappés ;
 * - une personne qui ne participe pas au voyage n'obtient rien (chaîne vide).
 */
export function buildTripBookletHtml(input: BookletInput): string {
  const { trip, viewerId, labels } = input;
  if (!isTripMember(trip, viewerId)) return '';
  const visible = selectVisibleTripData(input.rows, trip, viewerId);
  const data = input.scope === 'group' ? groupOnly(visible) : visible;
  const viewerName = input.members.find((member) => member.id === viewerId)?.name ?? '';
  const title = `${labels.documentTitle} – ${trip.name}`;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<style>${BOOKLET_CSS}</style>
</head>
<body>
${coverHtml(input, viewerName)}
${programHtml(data, input)}
${ticketsHtml(data, input)}
${listsHtml(data, input)}
${accountsHtml(data, input)}
${contactsHtml(input)}
<footer>${e(labels.footer)} · ${e(trip.name)}</footer>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// 2. PDF, partage et impression
// ---------------------------------------------------------------------------

/** Page A4 en points (72 par pouce), comme attendu par `expo-print`. */
const A4 = { width: 595, height: 842 };
/** Marges du PDF sur iPhone (en points). Sur Android, ce sont celles de la feuille de style (`@page`). */
const MARGINS = { top: 44, bottom: 44, left: 38, right: 38 };
const CACHE_FOLDER = 'escale-carnets';

export type BookletOutcome =
  /** La feuille de partage s'est ouverte puis refermée (iOS ne dit pas si le fichier a été envoyé). */
  | { status: 'shared' }
  /** L'impression a été lancée. */
  | { status: 'printed' }
  /** La fenêtre d'impression a été refermée sans imprimer. */
  | { status: 'cancelled' }
  /** Navigateur : le carnet s'est ouvert dans un nouvel onglet (à imprimer ou enregistrer en PDF de là). */
  | { status: 'opened' }
  /** Impossible sur cet appareil (partage indisponible, fenêtre bloquée par le navigateur). */
  | { status: 'unavailable' }
  /** La création du PDF a échoué. */
  | { status: 'error' };

export interface BookletOptions {
  scope: BookletScope;
  labels: BookletLabels;
}

/** Nom de fichier lisible et accepté partout : « Carnet de voyage - Week-end à Rome.pdf ». */
export function bookletFileName(documentTitle: string, tripName: string): string {
  const cleaned = `${documentTitle} - ${tripName}`
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .trim();
  return `${cleaned === '' || cleaned === '-' ? 'Carnet' : cleaned}.pdf`;
}

/**
 * Page HTML du carnet d'un voyage, pour `viewerId`. Refuse (`forbidden`) une personne qui ne
 * participe pas au voyage et signale (`not-found`) un voyage supprimé.
 */
export function tripBookletHtml(tripId: ID, viewerId: ID, options: BookletOptions): string {
  const trip = requireTripMember(tripId, viewerId);
  const inTrip = (row: { tripId: ID }) => row.tripId === tripId;
  const members = trip.memberIds
    .map((id) => db.get('users', id))
    .filter((user): user is User => !!user)
    .map((user) => ({ id: user.id, name: user.name, phone: user.phone }));
  const html = buildTripBookletHtml({
    trip,
    members,
    rows: {
      checklists: db.list('checklists', inTrip),
      checklistItems: db.list('checklistItems', inTrip),
      expenses: db.list('expenses', inTrip),
      planEvents: db.list('planEvents', inTrip),
      tickets: db.list('tickets', inTrip),
      // Albums, chat, cartes postales et montages ne figurent pas dans le carnet.
      albums: [],
      media: [],
      messages: [],
      postcards: [],
      montages: [],
    },
    viewerId,
    scope: options.scope,
    generatedAt: nowIso(),
    timezone: deviceTimeZone(),
    labels: options.labels,
  });
  if (html === '') throw new ServiceError('forbidden', 'not a trip member');
  return html;
}

/** Navigateur : ouvre le carnet dans un nouvel onglet. `false` si la fenêtre est bloquée. */
function openInBrowserTab(html: string): boolean {
  try {
    if (typeof window === 'undefined' || typeof Blob === 'undefined') return false;
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const opened = window.open(url, '_blank');
    // L'adresse temporaire est libérée plus tard : l'onglet a largement le temps de la lire.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return !!opened;
  } catch {
    return false;
  }
}

/** Donne au PDF un nom lisible (le fichier créé par le téléphone porte un identifiant). */
export async function renamePdf(uri: string, fileName: string): Promise<string> {
  try {
    const directory = new Directory(Paths.cache, CACHE_FOLDER);
    if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
    const destination = new File(directory, fileName);
    if (destination.exists) destination.delete();
    await new File(uri).move(destination);
    return destination.uri;
  } catch {
    // Tant pis pour le nom : le PDF d'origine reste partageable.
    return uri;
  }
}

/**
 * Crée le PDF du carnet et ouvre la feuille de partage (Enregistrer dans Fichiers, Messages, Mail,
 * AirDrop…). Lève une `ServiceError` si la personne ne participe pas au voyage ; pour le reste,
 * répond par un `BookletOutcome` sans jamais lever d'erreur.
 */
export async function shareTripBooklet(tripId: ID, viewerId: ID, options: BookletOptions): Promise<BookletOutcome> {
  const html = tripBookletHtml(tripId, viewerId, options);
  if (Platform.OS === 'web') return openInBrowserTab(html) ? { status: 'opened' } : { status: 'unavailable' };
  try {
    const tripName = db.get('trips', tripId)?.name ?? '';
    const fileName = bookletFileName(options.labels.documentTitle, tripName);
    const printed = await Print.printToFileAsync({ html, ...A4, margins: MARGINS });
    const uri = await renamePdf(printed.uri, fileName);
    const outcome = await shareFile({ uri, mimeType: 'application/pdf', fileName }, { dialogTitle: fileName });
    if (outcome.status === 'shared') return { status: 'shared' };
    return outcome.status === 'unavailable' ? { status: 'unavailable' } : { status: 'error' };
  } catch {
    return { status: 'error' };
  }
}

/**
 * Ouvre la fenêtre d'impression du téléphone avec le carnet (AirPrint sur iPhone).
 * Sur iPhone, refermer la fenêtre sans imprimer n'est pas une erreur : on répond `cancelled`.
 */
export async function printTripBooklet(tripId: ID, viewerId: ID, options: BookletOptions): Promise<BookletOutcome> {
  const html = tripBookletHtml(tripId, viewerId, options);
  if (Platform.OS === 'web') return openInBrowserTab(html) ? { status: 'opened' } : { status: 'unavailable' };
  try {
    await Print.printAsync({ html, ...A4, margins: MARGINS });
    return { status: 'printed' };
  } catch (error) {
    // iOS rejette la promesse quand la fenêtre est refermée sans lancer d'impression.
    const message = error instanceof Error ? error.message : String(error);
    return /did not complete|cancel|dismiss|interrupted/i.test(message) ? { status: 'cancelled' } : { status: 'error' };
  }
}
