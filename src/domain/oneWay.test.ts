/** Aller simple : seul le départ est connu (demande du propriétaire, 27/12). */
import { countdownLabel, tripStatus } from './dates';
import { tripCost } from './expenseStats';
import { shareLengths } from './livePosition';
import { formatTripDates, oneWaySpanEnd, OPEN_END, rollingTrip } from './oneWay';
import { prepCounts, prepMissing } from './prepThread';
import { checkedSecret } from './sealedShape';
import { fromRemoteRow, toRemoteRow } from './sync';
import { makeEvent, makeTrip } from './testing';

const trip = makeTrip({ destination: 'Lisbonne', startDate: '2027-05-03', endDate: '2027-05-09', oneWay: true });

describe('aller simple', () => {
  it('ne montre ni date de fin ni durée', () => {
    expect(formatTripDates(trip)).toBe('Dès le 3 mai 2027');
    expect(formatTripDates({ ...trip, oneWay: false })).not.toContain('Dès');
    expect(countdownLabel(trip, '2027-05-05')).toBe('En cours · jour 3');
    expect(tripCost([], trip, 'EUR').tripDays).toBe(0);
  });

  it('dure tant qu’il n’est pas ancien, avec toujours une semaine à organiser', () => {
    expect(tripStatus(trip, '2027-05-20')).toBe('ongoing');
    expect(tripStatus(trip, '2027-06-03')).toBe('past');
    expect(rollingTrip(trip, '2027-04-01').endDate).toBe('2027-05-09');
    expect(rollingTrip(trip, '2027-05-20').endDate).toBe('2027-05-26');
    expect(rollingTrip(trip, '2028-01-01').endDate).toBe('2027-06-02');
    const back = { ...trip, oneWay: false };
    expect(rollingTrip(back, '2027-05-20')).toBe(back);
  });

  it('road trip : couvre toutes les nuits prévues', () => {
    expect(oneWaySpanEnd('2027-05-03', 'Lisbonne')).toBe('2027-05-09');
    expect(oneWaySpanEnd('2027-05-03', 'Lisbonne (6 nuits) → Porto (5 nuits)')).toBe('2027-05-14');
  });

  it('traverse la base sans nouvelle colonne, puis redevient un aller-retour', () => {
    const raw = toRemoteRow('trips', trip);
    expect(raw.end_date).toBe(OPEN_END);
    expect(raw).not.toHaveProperty('one_way');
    expect(checkedSecret('trips', raw, {})).toMatchObject({ start_date: '2027-05-03', end_date: OPEN_END });
    expect(fromRemoteRow('trips', raw)).toMatchObject({ oneWay: true, startDate: '2027-05-03', endDate: '2027-05-09' });
    const back = toRemoteRow('trips', { ...trip, oneWay: false, endDate: '2027-05-07' });
    expect(fromRemoteRow('trips', back)).toMatchObject({ oneWay: false, endDate: '2027-05-07' });
  });

  it('logement sans dernier jour : l’étape est faite ; un seul billet suffit', () => {
    const stay = makeEvent({ type: 'lodging', endsAt: null, tripId: trip.id, ownerId: trip.createdBy });
    const input = { trip, userId: trip.createdBy, interests: [], events: [stay], tickets: [], checklists: [], checklistItems: [] };
    expect(prepCounts(input).lodging).toBe(1);
    expect(prepMissing(input).lodging).toBeUndefined();
    expect(prepMissing({ ...input, trip: { ...trip, oneWay: false } }).lodging).toBeDefined();
  });

  it('position : « Tout le voyage » n’a pas de fin claire, il n’est pas proposé', () => {
    const now = Date.parse('2027-05-04T10:00:00Z');
    expect(shareLengths(now, trip, 'Europe/Lisbon')).toEqual(['hour', 'day']);
  });
});
