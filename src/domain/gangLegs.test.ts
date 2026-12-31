import { myTime, othersLegs, type MyTimeInput } from './gangLegs';
import type { Journey } from './journey';
import { sharedJourneys } from './onTheWay';
import { makeEvent, makeMessage, makeTrip } from './testing';
import type { ChatMessage, JourneyAttachment, PlanEvent, Ticket } from './types';

const trip = makeTrip({ startDate: '2027-01-15', endDate: '2027-01-17', timezone: 'Europe/Paris', memberIds: ['me', 'lea', 'tom'] });
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const NOW = Date.parse('2027-01-02T12:00:00.000Z');

const PARIS = { name: 'Paris', latitude: 48.84, longitude: 2.37, timezone: 'Europe/Paris' };
const LYON = { name: 'Lyon', latitude: 45.76, longitude: 4.86, timezone: 'Europe/Paris' };
const journey: Journey = { vehicle: 'train', from: PARIS, to: LYON, departsAt: '2027-01-15T17:00:00.000Z', arrivesAt: '2027-01-15T19:35:00.000Z' };
const told = (id: string, senderId: string, refId: string, change: Partial<Journey> = {}): ChatMessage =>
  makeMessage({ id, tripId: trip.id, senderId, kind: 'attachment', attachment: { type: 'journey', refId, journey: { ...journey, ...change } } satisfies JourneyAttachment });

const train = (id: string, more: Partial<PlanEvent> = {}): PlanEvent =>
  makeEvent({ id, tripId: trip.id, type: 'train', title: 'Paris → Lyon', startsAt: '2027-01-15T14:00:00.000Z', endsAt: '2027-01-15T16:00:00.000Z', ownerId: 'me', ...more });

const ticket = (id: string, more: Partial<Ticket> = {}): Ticket => ({
  id, createdAt: 'x', updatedAt: 'x', tripId: trip.id, type: 'train', title: 'TGV', file: null, fileKind: null, fileName: '', barcode: null,
  startsAt: '2027-01-15T14:00:00.000Z', timezone: 'Europe/Paris', location: '', reference: '', seat: '', passengerName: '', notes: '', planEventId: null,
  ownerId: 'me', visibility: 'private', sharedWith: [], ...more,
});

const mine = (input: Partial<MyTimeInput>) => myTime({ events: [], tickets: [], messages: [], trip, me: 'me', subgroups: [], ...input });
const times = (list: { id: string; startsAt: string; endsAt: string | null }[]) => list.map(({ id, startsAt, endsAt }) => [id, startsAt.slice(11, 16), endsAt?.slice(11, 16) ?? null]);

describe('ce qui prend MON temps', () => {
  it('là où je vais, mon billet pas encore au programme, et mon trajet dit sans billet', () => {
    const visit = makeEvent({ id: 'visite', tripId: trip.id, type: 'activity', startsAt: '2027-01-16T09:00:00.000Z', endsAt: null });
    expect(times(mine({ events: [visit], tickets: [ticket('billet')], messages: [told('dit', 'me', 'own:1')] }))).toEqual([
      ['visite', '09:00', null],
      ['billet', '14:00', null],
      ['dit', '17:00', '19:35'],
    ]);
  });

  it('les heures dites au gang passent avant celles du programme ; une arrivée estimée ne se montre pas', () => {
    expect(times(mine({ events: [train('tgv')], messages: [told('dit', 'me', 'tgv')] }))).toEqual([['tgv', '17:00', '19:35']]);
    expect(times(mine({ events: [train('tgv')], messages: [told('dit', 'me', 'tgv', { estimated: true })] }))).toEqual([['tgv', '17:00', null]]);
  });

  it('un train déjà pris compte encore : il dit quand on est arrivé', () => {
    const past = { startsAt: '2020-01-15T14:00:00.000Z', endsAt: '2020-01-15T16:00:00.000Z' };
    expect(times(mine({ events: [train('tgv', past)] }))).toEqual([['tgv', '14:00', '16:00']]);
  });

  it('jamais le train d’un autre, ni une sortie où je ne vais pas', () => {
    const others = { ownerId: 'lea', ...GROUP, attendeeMode: 'people' as const, attendeeIds: ['lea'] };
    expect(mine({ events: [train('tgv', others), makeEvent({ id: 'visite', tripId: trip.id, type: 'activity', ...others })], messages: [told('dit', 'lea', 'own:1')] })).toEqual([]);
  });

  it('chacun garde son nom, et dit où le retrouver quand il n’est pas au programme', () => {
    const list = mine({ events: [train('tgv')], tickets: [ticket('billet', { title: 'Retour' })], messages: [told('dit', 'me', 'own:1')] });
    expect(list.map(({ id, title, page }) => [id, title.replace(/^\P{L}+/u, ''), page])).toEqual([
      ['tgv', 'Paris → Lyon', undefined],
      ['billet', 'Retour', 'ticket'],
      ['dit', 'Paris → Lyon', 'journey'],
    ]);
  });
});

describe('les trajets des autres', () => {
  const legs = (events: PlanEvent[], messages: ChatMessage[] = []) =>
    othersLegs(events, sharedJourneys(messages, { trip, me: 'me', now: NOW }), { trip, me: 'me', subgroups: [] }).map(({ who, id, startsAt, endsAt }) => [who, id, startsAt.slice(11, 16), endsAt?.slice(11, 16) ?? null]);

  it('un trajet dit au gang, sans étape au programme', () => {
    expect(legs([], [told('dit', 'lea', 'own:1'), told('moi', 'me', 'own:1')])).toEqual([['lea', 'dit', '17:00', '19:35']]);
  });

  it('une étape partagée, une fois par personne qui la prend ; corrigée par ce que chacun a dit', () => {
    const shared = train('tgv', { ownerId: 'lea', ...GROUP, attendeeMode: 'people', attendeeIds: ['lea', 'tom'] });
    expect(legs([shared])).toEqual([['lea', 'tgv', '14:00', '16:00'], ['tom', 'tgv', '14:00', '16:00']]);
    expect(legs([shared], [told('dit', 'tom', 'tgv')])).toEqual([['lea', 'tgv', '14:00', '16:00'], ['tom', 'tgv', '17:00', '19:35']]);
  });

  it('rien d’une étape que je ne vois pas', () => {
    expect(legs([train('tgv', { ownerId: 'lea' })])).toEqual([]);
  });
});
