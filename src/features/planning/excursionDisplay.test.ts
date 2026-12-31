import { makeEvent, makeTrip } from '@/domain/testing';

import { coversTrip, isHomeStay, planEventWhen, stepWhen } from './excursionDisplay';

const trip = makeTrip({ startDate: '2027-05-10', endDate: '2027-05-19', timezone: 'Europe/Lisbon' });
const home = makeEvent({
  type: 'lodging',
  title: 'Chez moi, chez des proches',
  startsAt: '2027-05-10T14:00:00.000Z',
  startTimezone: 'Europe/Lisbon',
  endsAt: '2027-05-19T10:00:00.000Z',
  endTimezone: 'Europe/Lisbon',
  reminders: [],
  ticketId: null,
});

describe('chez soi ou chez des proches : jamais d’heure d’arrivée', () => {
  it('dit « Tout le séjour » quand on y dort du premier au dernier jour', () => {
    expect(isHomeStay(home)).toBe(true);
    expect(coversTrip(home, trip)).toBe(true);
    expect(planEventWhen(home, '15:00 → 11:00', trip)).toBe('Tout le séjour');
  });

  it('dit les jours, sans heure, quand on n’y dort qu’une partie du voyage', () => {
    const partial = { ...home, endsAt: '2027-05-14T10:00:00.000Z' };
    expect(coversTrip(partial, trip)).toBe(false);
    expect(planEventWhen(partial, '15:00 → 11:00', trip)).toBe('lun. 10 mai → ven. 14 mai');
  });

  it('sans retour prévu, un logement du premier jour vaut pour tout le séjour', () => {
    expect(coversTrip({ ...home, endsAt: null }, { ...trip, oneWay: true })).toBe(true);
  });

  it('garde l’heure d’une location, et « Heure à préciser » quand elle n’est pas connue', () => {
    const rental = { ...home, reminders: [{ id: 'r', offsetMinutes: 120, label: 'Check-in' }] };
    expect(planEventWhen(rental, '15:00 → 11:00', trip)).toBe('15:00 → 11:00');
    const visit = makeEvent({ type: 'activity', startsAt: '2027-05-11T23:00:00.000Z', startTimezone: 'Europe/Lisbon', endsAt: null, reminders: [] });
    expect(planEventWhen(visit, '00:00', trip)).toBe('Heure à préciser');
  });
});

describe('une étape envoyée dans la discussion dit quand elle a lieu', () => {
  const dinner = makeEvent({ type: 'activity', startsAt: '2027-05-15T19:00:00.000Z', startTimezone: 'Europe/Lisbon', reminders: [] });

  it('son jour et son heure, à l’heure du lieu', () => {
    expect(stepWhen(dinner, 'Europe/Lisbon', trip)).toBe('sam. 15 mai · 20:00');
    expect(stepWhen(dinner, 'Europe/Paris', trip)).toBe('sam. 15 mai · 20:00 · Lisbonne (UTC+1)');
    expect(stepWhen(dinner, 'Europe/London', trip)).toBe('sam. 15 mai · 20:00');
  });

  it('« Heure à préciser » quand on ne sait que le jour, jamais « 00:00 »', () => {
    expect(stepWhen({ ...dinner, startsAt: '2027-05-14T23:00:00.000Z' }, 'Europe/Lisbon', trip)).toBe('sam. 15 mai · Heure à préciser');
  });

  it('chez soi : ses jours, sans heure', () => {
    expect(stepWhen(home, 'Europe/Lisbon', trip)).toBe('Tout le séjour');
  });
});
