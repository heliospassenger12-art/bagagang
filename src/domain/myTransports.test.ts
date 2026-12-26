import type { Journey } from './journey';
import { myTransports, sourceOfEvent, sourceOfTicket, type MyTransportsInput } from './myTransports';
import { makeEvent, makeMessage, makeTrip } from './testing';
import type { JourneyAttachment, PlanEvent, Subgroup, Ticket } from './types';

const HOUR = 3_600_000;
const NOW = Date.parse('2027-05-12T12:00:00.000Z');
const iso = (hours: number) => new Date(NOW + hours * HOUR).toISOString();

const trip = makeTrip();
const GROUP = { visibility: 'group' as const, sharedWith: [] };

const event = (id: string, more: Partial<PlanEvent> = {}): PlanEvent => makeEvent({ id, type: 'flight', title: `Vol ${id}`, startsAt: iso(5), endsAt: iso(7), ownerId: 'me', ...more });

const ticket = (id: string, more: Partial<Ticket> = {}): Ticket => ({
  id,
  createdAt: 'x',
  updatedAt: 'x',
  tripId: trip.id,
  type: 'train',
  title: `Train ${id}`,
  file: null,
  fileKind: null,
  fileName: '',
  barcode: null,
  startsAt: iso(3),
  timezone: 'Europe/Paris',
  location: '',
  reference: '',
  seat: '',
  passengerName: '',
  notes: '',
  planEventId: null,
  ownerId: 'me',
  visibility: 'private',
  sharedWith: [],
  ...more,
});

const journey: Journey = {
  vehicle: 'car',
  from: { name: 'Metz', latitude: 49.12, longitude: 6.18, timezone: 'Europe/Paris' },
  to: { name: 'Luxembourg', latitude: 49.61, longitude: 6.13, timezone: 'Europe/Luxembourg' },
  departsAt: iso(4),
  arrivesAt: iso(5),
};
const shown = (id: string, refId: string, senderId = 'me', change: Partial<Journey> = {}) =>
  makeMessage({ id, senderId, kind: 'attachment', attachment: { type: 'journey', refId, journey: { ...journey, ...change } } satisfies JourneyAttachment });

const find = (input: Partial<MyTransportsInput>) => myTransports({ events: [], tickets: [], messages: [], trip, me: 'me', subgroups: [], now: NOW, ...input });
const ids = (input: Partial<MyTransportsInput>) => find(input).map(({ id }) => id);

describe('ce que JE peux montrer', () => {
  it('un transport où je vais, jamais celui d’un autre que je ne vois pas', () => {
    expect(ids({ events: [event('a')] })).toEqual(['a']);
    expect(ids({ events: [event('a', { ownerId: 'lea', ...GROUP })] })).toEqual(['a']);
    expect(ids({ events: [event('a', { ownerId: 'lea' })] })).toEqual([]);
  });

  it('pas le vol de Léa, même partagé, si je n’y suis pas', () => {
    expect(ids({ events: [event('a', { ownerId: 'lea', ...GROUP, attendeeMode: 'people', attendeeIds: ['lea'] })] })).toEqual([]);
    const pair: Subgroup = { id: 'duo', createdAt: 'x', updatedAt: 'x', tripId: trip.id, name: 'Duo', memberIds: ['me', 'lea'], color: 'coral', createdBy: 'me' };
    expect(ids({ events: [event('a', { ownerId: 'lea', ...GROUP, attendeeMode: 'subgroup', attendeeSubgroupId: 'duo', attendeeIds: ['me', 'lea'] })], subgroups: [pair] })).toEqual(['a']);
  });

  it('un billet à moi, jamais celui d’un autre, même partagé avec le groupe', () => {
    expect(ids({ tickets: [ticket('a'), ticket('b', { ownerId: 'lea', ...GROUP })] })).toEqual(['a']);
  });

  it('rien d’un autre voyage, ni un musée, ni un billet sans date', () => {
    expect(ids({ events: [event('a', { tripId: 'autre' }), event('b', { type: 'activity' })] })).toEqual([]);
    expect(ids({ tickets: [ticket('a', { tripId: 'autre' }), ticket('b', { type: 'concert' }), ticket('c', { startsAt: null })] })).toEqual([]);
  });

  it('un billet et son événement ne font qu’un', () => {
    const [one, ...others] = find({ events: [event('vol', { ticketId: 'billet' })], tickets: [ticket('billet', { type: 'flight', planEventId: 'vol' })] });
    expect(others).toEqual([]);
    expect(one).toMatchObject({ id: 'vol', eventId: 'vol', ticketId: 'billet' });
  });
});

describe('quand', () => {
  it('jusqu’à trois heures après l’arrivée ; sans heure d’arrivée, le temps du plus long des vols', () => {
    expect(ids({ events: [event('a', { startsAt: iso(-5), endsAt: iso(-2.9) }), event('b', { startsAt: iso(-5), endsAt: iso(-3.1) })] })).toEqual(['a']);
    expect(ids({ tickets: [ticket('a', { startsAt: iso(-19) }), ticket('b', { startsAt: iso(-21) })] })).toEqual(['a']);
  });

  it('du plus proche au plus lointain, trajets sans billet compris', () => {
    expect(ids({ events: [event('vol')], tickets: [ticket('train')], messages: [shown('voiture', '')] })).toEqual(['train', 'voiture', 'vol']);
  });
});

describe('ce que je montre déjà', () => {
  it('se retrouve par le billet comme par l’événement', () => {
    expect(find({ events: [event('vol', { ticketId: 'billet' })], messages: [shown('m', 'billet')] })[0].shown?.id).toBe('m');
    expect(find({ tickets: [ticket('billet')], messages: [shown('m', 'billet')] })[0].shown?.id).toBe('m');
  });

  it('le trajet d’un autre n’est jamais le mien', () => {
    expect(find({ events: [event('vol')], messages: [shown('m', 'vol', 'lea'), shown('n', '', 'lea')] })).toMatchObject([{ id: 'vol', shown: null }]);
  });

  it('un trajet en voiture, sans billet', () => {
    expect(find({ messages: [shown('m', '')] })).toMatchObject([{ id: 'm', eventId: null, ticketId: null, source: null, shown: { id: 'm' } }]);
  });
});

describe('ce que l’on lit', () => {
  const barcode = { format: 'aztec', value: 'M1…' } as Ticket['barcode'];

  it('le code-barres de MON billet seulement', () => {
    expect(sourceOfEvent(event('a'), ticket('b', { barcode }), 'me').barcode).toBe('M1…');
    expect(sourceOfEvent(event('a'), ticket('b', { barcode, ownerId: 'lea' }), 'me').barcode).toBeNull();
    expect(sourceOfEvent(event('a'), null, 'me').barcode).toBeNull();
  });

  it('un billet daté devient un transport, à l’heure écrite dessus', () => {
    expect(sourceOfTicket(ticket('a', { type: 'bus', timezone: null }), trip)).toMatchObject({ type: 'bus', startTimezone: 'Europe/Rome' });
    expect(sourceOfTicket(ticket('a', { startsAt: null }), trip)).toBeNull();
    expect(sourceOfTicket(ticket('a', { type: 'concert' }), trip)).toBeNull();
  });
});
