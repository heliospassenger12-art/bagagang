import { eventsLeavingWith, eventsOfTicket, livesByItself, missingLinks, ticketsOfEvent } from './ticketLinks';
import { makeEvent } from './testing';
import type { PlanEvent, Ticket } from './types';

const AT = '2026-12-30T10:00:00.000Z';
const LATER = '2026-12-30T11:00:00.000Z';

const train = (id: string, startsAt: string, more: Partial<PlanEvent> = {}): PlanEvent =>
  makeEvent({ id, type: 'train', title: 'Train', startsAt, endsAt: null, startTimezone: 'Europe/Paris', ownerId: 'me', createdAt: AT, ...more });
const night = (id: string, more: Partial<PlanEvent> = {}): PlanEvent =>
  makeEvent({ id, type: 'lodging', title: 'Hôtel', startsAt: '2027-01-22T15:00:00.000Z', endsAt: '2027-01-25T10:00:00.000Z', startTimezone: 'Europe/Paris', ownerId: 'me', createdAt: AT, ...more });

const ticket = (id: string, more: Partial<Ticket> = {}): Ticket => ({
  id,
  createdAt: AT,
  updatedAt: AT,
  tripId: 'trip-1',
  type: 'train',
  title: 'Billet',
  file: null,
  fileKind: null,
  fileName: '',
  barcode: null,
  startsAt: null,
  timezone: null,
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

const OUT = '2027-01-22T07:20:00.000Z';
const BACK = '2027-01-25T16:46:00.000Z';

describe('les liens dans les deux sens', () => {
  it('une étape ouvre d’abord le billet qu’elle cite, puis ceux des autres voyageurs', () => {
    const event = train('aller', OUT, { ticketId: 'b' });
    const tickets = [ticket('a', { planEventId: 'aller' }), ticket('b', { planEventId: 'aller' }), ticket('c')];
    expect(ticketsOfEvent(event, tickets).map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('un billet aller-retour connaît ses deux étapes, dans l’ordre', () => {
    const events = [train('retour', BACK, { ticketId: 'a' }), train('aller', OUT, { ticketId: 'a' }), train('autre', OUT)];
    expect(eventsOfTicket(ticket('a', { planEventId: 'aller' }), events).map(({ id }) => id)).toEqual(['aller', 'retour']);
  });

  it('un logement et une excursion existent sans leur billet, pas un train', () => {
    expect(livesByItself(night('n'))).toBe(true);
    expect(livesByItself(makeEvent({ type: 'activity', notes: '[Excursion · Safari]' }))).toBe(true);
    expect(livesByItself(train('t', OUT))).toBe(false);
  });

  it('supprimer un billet emmène l’aller et le retour, jamais un logement ni le train d’un autre voyageur', () => {
    const round = [train('aller', OUT, { ticketId: 'a' }), train('retour', BACK, { ticketId: 'a' })];
    const mine = ticket('a', { planEventId: 'aller' });
    expect(eventsLeavingWith(mine, round, [mine]).map(({ id }) => id)).toEqual(['aller', 'retour']);
    // Le billet d'un second voyageur tient encore l'aller.
    expect(eventsLeavingWith(mine, round, [mine, ticket('b', { planEventId: 'aller' })]).map(({ id }) => id)).toEqual(['retour']);
    expect(eventsLeavingWith(ticket('h', { type: 'hotel', planEventId: 'n' }), [night('n', { ticketId: 'h' })], [])).toEqual([]);
    expect(eventsLeavingWith(ticket('a', { planEventId: 'aller' }), [train('aller', OUT, { ticketId: 'a', ownerId: 'lea' })], [])).toEqual([]);
  });
});

describe('réservations importées avant d’être reliées', () => {
  it('un PDF aller-retour : le billet va à l’aller, les deux étapes l’ouvrent', () => {
    const events = [train('retour', BACK, { reference: 'QX 7R2M' }), train('aller', OUT, { reference: 'qx7r2m' })];
    expect(missingLinks(events, [ticket('a', { reference: 'QX7R2M', createdAt: LATER })], 'me')).toEqual({
      tickets: [{ ticketId: 'a', eventId: 'aller' }],
      events: [
        { eventId: 'aller', ticketId: 'a' },
        { eventId: 'retour', ticketId: 'a' },
      ],
    });
  });

  it('un document par trajet : chacun le sien', () => {
    const events = [train('aller', OUT), train('retour', BACK)];
    const tickets = [ticket('r', { startsAt: BACK, timezone: 'Europe/Paris' }), ticket('a', { startsAt: OUT, timezone: 'Europe/Paris' })];
    const found = missingLinks(events, tickets, 'me');
    expect(found.tickets).toEqual([
      { ticketId: 'r', eventId: 'retour' },
      { ticketId: 'a', eventId: 'aller' },
    ]);
    expect(found.events).toEqual([
      { eventId: 'retour', ticketId: 'r' },
      { eventId: 'aller', ticketId: 'a' },
    ]);
  });

  it('un logement importé et sa confirmation deviennent une seule fiche', () => {
    expect(missingLinks([night('n')], [ticket('h', { type: 'hotel' })], 'me')).toEqual({
      tickets: [{ ticketId: 'h', eventId: 'n' }],
      events: [{ eventId: 'n', ticketId: 'h' }],
    });
  });

  it('dans le doute, rien : autre personne, autre sorte, autre référence, autre moment, autre jour, autre voyage, déjà relié', () => {
    const none = { tickets: [], events: [] };
    const event = train('aller', OUT, { reference: 'AAA111' });
    expect(missingLinks([event], [ticket('a', { ownerId: 'lea', reference: 'AAA111' })], 'me')).toEqual(none);
    expect(missingLinks([{ ...event, ownerId: 'lea' }], [ticket('a', { reference: 'AAA111' })], 'me')).toEqual(none);
    expect(missingLinks([event], [ticket('a', { type: 'bus', reference: 'AAA111' })], 'me')).toEqual(none);
    expect(missingLinks([event], [ticket('a', { reference: 'BBB222' })], 'me')).toEqual(none);
    expect(missingLinks([event], [ticket('a', { createdAt: LATER })], 'me')).toEqual(none);
    expect(missingLinks([event], [ticket('a', { startsAt: BACK, timezone: 'Europe/Paris' })], 'me')).toEqual(none);
    expect(missingLinks([event], [ticket('a', { tripId: 'trip-2', reference: 'AAA111' })], 'me')).toEqual(none);
    expect(missingLinks([{ ...event, ticketId: 'x' }], [ticket('a', { reference: 'AAA111' })], 'me')).toEqual(none);
    expect(missingLinks([event, train('b', BACK, { ticketId: 'a' })], [ticket('a', { reference: 'AAA111' })], 'me')).toEqual(none);
  });

  it('une fois reliés, il n’y a plus rien à faire', () => {
    const event = train('aller', OUT, { reference: 'AAA111', ticketId: 'a' });
    expect(missingLinks([event], [ticket('a', { reference: 'AAA111', planEventId: 'aller' })], 'me')).toEqual({ tickets: [], events: [] });
  });
});
