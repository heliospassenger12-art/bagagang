import type { Journey } from './journey';
import { journeyIn, myJourney, ridesForToday, ridesOf, sharedJourneys } from './onTheWay';
import type { ChatMessage, JourneyAttachment } from './types';

const AJACCIO = { name: 'Ajaccio', latitude: 41.92, longitude: 8.8, timezone: 'Europe/Paris' };
const PARIS = { name: 'Paris', latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' };
const LUXEMBOURG = { name: 'Luxembourg', latitude: 49.62, longitude: 6.2, timezone: 'Europe/Luxembourg' };
const at = (time: string) => Date.parse(`2026-12-26T${time}:00.000Z`);

const flight: Journey = { vehicle: 'plane', from: AJACCIO, to: LUXEMBOURG, departsAt: '2026-12-26T13:00:00.000Z', arrivesAt: '2026-12-26T15:00:00.000Z', number: 'AF7690' };
const train: Journey = { vehicle: 'train', from: PARIS, to: LUXEMBOURG, departsAt: '2026-12-26T14:30:00.000Z', arrivesAt: '2026-12-26T16:40:00.000Z' };
const nextWeek: Journey = { ...train, departsAt: '2027-01-02T14:30:00.000Z', arrivesAt: '2027-01-02T16:40:00.000Z' };

const message = (id: string, senderId: string, journey: Journey, more: Partial<ChatMessage> = {}, refId = `event-${id}`): ChatMessage => ({
  id,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  tripId: 'trip',
  senderId,
  kind: 'attachment',
  text: '✈️',
  mediaFile: null,
  mediaThumbnailFile: null,
  mediaWidth: null,
  mediaHeight: null,
  durationMs: null,
  replyToId: null,
  reactions: {},
  readBy: [],
  status: 'sent',
  attachment: { type: 'journey', refId, journey } satisfies JourneyAttachment,
  ...more,
});

const viewer = { trip: { id: 'trip', memberIds: ['me', 'lea', 'tom'] }, me: 'me', now: at('14:00') };
const ids = (messages: ChatMessage[], more = {}) => sharedJourneys(messages, { ...viewer, ...more }).map(({ id }) => id);

describe('qui voit quoi', () => {
  it('les trajets montrés dans CE voyage, en route d’abord', () => {
    expect(ids([message('c', 'tom', nextWeek), message('b', 'tom', train), message('a', 'lea', flight)])).toEqual(['a', 'b', 'c']);
    expect(ids([message('a', 'lea', flight, { tripId: 'autre' })])).toEqual([]);
  });

  it('rien d’une personne partie du voyage ou que j’ai bloquée', () => {
    expect(ids([message('a', 'partie', flight)])).toEqual([]);
    expect(ids([message('a', 'lea', flight)], { blocked: ['lea'] })).toEqual([]);
  });

  it('le mien avant même qu’il soit parti ; celui d’un autre seulement une fois envoyé', () => {
    expect(ids([message('a', 'me', flight, { status: 'pending' })])).toEqual(['a']);
    expect(ids([message('a', 'lea', flight, { status: 'pending' })])).toEqual([]);
  });

  it('plus rien trois heures après l’arrivée', () => {
    expect(ids([message('a', 'lea', flight)], { now: at('17:59') })).toEqual(['a']);
    expect(ids([message('a', 'lea', flight)], { now: at('18:01') })).toEqual([]);
  });

  it('un seul trajet par personne et par billet : le dernier écrit', () => {
    const old = message('a', 'lea', flight, {}, 'billet');
    const fresh = message('b', 'lea', { ...flight, number: 'AF1' }, { updatedAt: '2026-12-21T10:00:00.000Z' }, 'billet');
    expect(ids([old, fresh])).toEqual(['b']);
    expect(ids([fresh, old])).toEqual(['b']);
    // Le même identifiant chez quelqu'un d'autre ne remplace rien.
    expect(ids([old, message('c', 'tom', train, { updatedAt: '2026-12-22T10:00:00.000Z' }, 'billet')])).toEqual(['a', 'c']);
  });
});

describe('quelqu’un qui en montre des centaines', () => {
  const many = (who: string, count: number) => Array.from({ length: count }, (_, i) => message(`${who}-${i}`, who, i % 2 ? train : flight));

  it('ne remplit pas la carte des autres, et ne cache personne', () => {
    const shown = sharedJourneys([...many('tom', 500), message('a', 'lea', nextWeek)], viewer);
    expect(shown.filter(({ userId }) => userId === 'tom')).toHaveLength(12);
    expect(shown.map(({ id }) => id)).toContain('a');
  });

  it('un grand groupe : les soixante premiers dans le temps', () => {
    const memberIds = Array.from({ length: 30 }, (_, i) => `p${i}`);
    expect(sharedJourneys(memberIds.flatMap((who) => many(who, 5)), { ...viewer, trip: { id: 'trip', memberIds } })).toHaveLength(60);
  });
});

describe('mon trajet d’un billet', () => {
  it('se retrouve par l’événement comme par le billet, et seulement le mien', () => {
    const messages = [message('a', 'me', flight, {}, 'event-1'), message('b', 'lea', train, {}, 'ticket-1')];
    expect(myJourney(messages, 'me', ['event-1', null])?.id).toBe('a');
    expect(myJourney(messages, 'me', ['ticket-1', undefined])).toBeNull();
    expect(myJourney(messages, 'me', [null, undefined])).toBeNull();
  });

  it('un autre message n’en porte pas', () => {
    expect(journeyIn({ kind: 'text', attachment: null })).toBeNull();
    expect(journeyIn({ kind: 'attachment', attachment: { type: 'album', refId: 'x' } })).toBeNull();
    expect(journeyIn(undefined)).toBeNull();
  });
});

describe('les véhicules', () => {
  it('deux personnes du même vol sont dans le même avion, à la place dite en dernier', () => {
    const late = { ...flight, delay: { departure: 0, arrival: 30, at: '2026-12-26T13:30:00.000Z', done: 0.25 } };
    const rides = ridesOf(sharedJourneys([message('a', 'lea', flight), message('b', 'tom', late), message('c', 'me', train)], viewer), viewer.now);
    expect(rides.map(({ people }) => people.map(({ userId }) => userId))).toEqual([['lea', 'tom'], ['me']]);
    expect(rides[0].lead.id).toBe('b');
  });

  it('une nouvelle datée du futur ne parle pas à la place des autres', () => {
    const forged = { ...flight, delay: { departure: 2880, arrival: 2880, at: '9999-01-01T00:00:00.000Z', done: 0 }, arrivedAt: '9999-01-01T00:00:00.000Z' };
    const said = { ...flight, delay: { departure: 0, arrival: 30, at: '2026-12-26T13:30:00.000Z', done: 0.25 } };
    const lead = (now: number) => ridesOf(sharedJourneys([message('a', 'lea', said), message('b', 'tom', forged)], { ...viewer, now }), now)[0].lead.id;
    expect(lead(viewer.now)).toBe('a');
  });

  it('page du voyage : pas ceux de la semaine prochaine, et les autres avant moi', () => {
    const rides = ridesOf(sharedJourneys([message('moi', 'me', flight), message('b', 'tom', { ...flight, number: 'LG1', from: PARIS }), message('c', 'lea', nextWeek)], viewer), viewer.now);
    expect(ridesForToday(rides, 'me').map(({ lead }) => lead.id)).toEqual(['b', 'moi']);
  });
});
