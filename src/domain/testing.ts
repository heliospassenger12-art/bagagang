/** Petites fabriques d'objets pour les tests (jamais importées par l'app). */
import type { Album, ChatMessage, ChecklistItem, Expense, ExpenseShare, ID, PlanEvent, Trip } from './types';

const AT = '2027-05-01T10:00:00.000Z';

let counter = 0;
export function nextId(prefix = 'id'): ID {
  counter += 1;
  return `${prefix}-${counter}`;
}

export function makeTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 'trip-1',
    createdAt: AT,
    updatedAt: AT,
    name: 'Week-end à Rome',
    destination: 'Rome',
    startDate: '2027-05-12',
    endDate: '2027-05-15',
    type: 'city',
    coverKey: 'city',
    baseCurrency: 'EUR',
    timezone: 'Europe/Rome',
    memberIds: ['me', 'lea', 'malik'],
    createdBy: 'me',
    ...overrides,
  };
}

/** Dépense commune par défaut : payée par `paidBy`, parts données sous forme `{ userId: centimes }`. */
export function makeExpense(
  paidBy: ID,
  amountMinor: number,
  shares: Record<ID, number>,
  overrides: Partial<Expense> = {},
): Expense {
  const list: ExpenseShare[] = Object.keys(shares).map((userId) => ({
    userId,
    amountMinor: shares[userId],
    weight: 1,
  }));
  return {
    id: nextId('expense'),
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    kind: 'expense',
    title: 'Dépense',
    amountMinor,
    currency: 'EUR',
    rateToBase: 1,
    paidBy,
    splitMode: 'amounts',
    shares: list,
    category: 'other',
    date: '2027-05-12',
    note: '',
    ownerId: paidBy,
    visibility: 'group',
    sharedWith: [],
    ...overrides,
  };
}

export function makeAlbum(overrides: Partial<Album> = {}): Album {
  return {
    id: 'album-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    name: 'Rome',
    description: '',
    coverMediaId: null,
    coverKey: 'city',
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...overrides,
  };
}

export function makeItem(overrides: Partial<ChecklistItem> = {}): ChecklistItem {
  return {
    id: nextId('item'),
    createdAt: AT,
    updatedAt: AT,
    checklistId: 'list-1',
    tripId: 'trip-1',
    label: 'Passeport',
    category: 'documents',
    quantity: 1,
    done: false,
    doneBy: null,
    doneAt: null,
    addedBy: 'me',
    sortIndex: 0,
    ...overrides,
  };
}

export function makeMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: nextId('message'),
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    senderId: 'lea',
    kind: 'text',
    text: 'Salut !',
    mediaFile: null,
    mediaThumbnailFile: null,
    mediaWidth: null,
    mediaHeight: null,
    durationMs: null,
    replyToId: null,
    reactions: {},
    readBy: [],
    status: 'sent',
    attachment: null,
    ...overrides,
  };
}

export function makeEvent(overrides: Partial<PlanEvent> = {}): PlanEvent {
  return {
    id: 'event-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    type: 'flight',
    title: 'Vol Paris → Rome',
    startsAt: '2027-05-12T06:30:00.000Z',
    startTimezone: 'Europe/Paris',
    endsAt: null,
    endTimezone: null,
    location: 'Paris CDG',
    endLocation: 'Rome FCO',
    reference: 'AF1204',
    notes: '',
    ticketId: null,
    reminders: [],
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...overrides,
  };
}
