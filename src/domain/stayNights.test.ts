import { firstGap, nightsLeft } from './stayNights';
import { makeEvent } from './testing';

const trip = { startDate: '2027-05-14', endDate: '2027-05-19', oneWay: false };
const stay = (from: string, to: string | null) => makeEvent({ type: 'lodging', startsAt: `${from}T13:00:00.000Z`, endsAt: to ? `${to}T09:00:00.000Z` : null, endTimezone: 'Europe/Paris' });

describe('nuits sans toit', () => {
  it('aucun logement : toutes les nuits ; un séjour entier : aucune', () => {
    expect(nightsLeft(trip, [])).toEqual(['2027-05-14', '2027-05-15', '2027-05-16', '2027-05-17', '2027-05-18']);
    expect(nightsLeft(trip, [stay('2027-05-14', '2027-05-19')])).toEqual([]);
  });

  it('une partie réservée : il reste les autres, même au milieu', () => {
    const left = nightsLeft(trip, [stay('2027-05-14', '2027-05-15'), stay('2027-05-17', '2027-05-18')]);
    expect(left).toEqual(['2027-05-15', '2027-05-16', '2027-05-18']);
    expect(firstGap(left)).toEqual({ from: '2027-05-15', to: '2027-05-17' });
    expect(firstGap([])).toBeNull();
  });

  it('une nuit dans le train ou l’avion compte ; un trajet de jour, un logement sans départ ou une activité, non', () => {
    const night = makeEvent({ type: 'train', startsAt: '2027-05-14T19:00:00.000Z', endsAt: '2027-05-15T06:00:00.000Z' });
    const day = makeEvent({ type: 'train', startsAt: '2027-05-15T07:00:00.000Z', endsAt: '2027-05-15T11:00:00.000Z' });
    const party = makeEvent({ type: 'activity', startsAt: '2027-05-15T20:00:00.000Z', endsAt: '2027-05-16T02:00:00.000Z' });
    expect(nightsLeft(trip, [night, day, party, stay('2027-05-16', null)])).toEqual(['2027-05-15', '2027-05-16', '2027-05-17', '2027-05-18']);
  });

  it('les jours sont ceux du lieu : une arrivée après minuit à Tokyo est le lendemain', () => {
    // 14 mai 17 h UTC = 15 mai 2 h à Tokyo.
    const tokyo = makeEvent({ type: 'lodging', startsAt: '2027-05-14T17:00:00.000Z', startTimezone: 'Asia/Tokyo', endsAt: '2027-05-19T01:00:00.000Z' });
    expect(nightsLeft(trip, [tokyo])).toEqual(['2027-05-14']);
  });

  it('voyage d’un jour ou aller simple : rien ne manque', () => {
    expect(nightsLeft({ ...trip, endDate: trip.startDate }, [])).toEqual([]);
    expect(nightsLeft({ ...trip, oneWay: true }, [])).toEqual([]);
  });
});
