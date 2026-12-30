import { endTimeKnown, eventEnd, startTimeKnown, type EventSpan } from './eventTime';

const PARIS = 'Europe/Paris';
const step = (type: EventSpan['type'], start: string, end: string | null = null, patch: Partial<EventSpan> = {}): EventSpan => ({
  type,
  startsAt: new Date(start).toISOString(),
  startTimezone: PARIS,
  endsAt: end ? new Date(end).toISOString() : null,
  endTimezone: end ? PARIS : null,
  reminders: [],
  ...patch,
});
const ends = (event: EventSpan) => new Date(eventEnd(event)).toISOString();
const paris = (value: string) => new Date(`${value}+01:00`).toISOString();

describe('heure d’une étape', () => {
  it('reconnaît une étape dont on ne sait que le jour', () => {
    expect(startTimeKnown(step('train', '2027-01-22T00:00+01:00'))).toBe(false);
    expect(startTimeKnown(step('train', '2027-01-22T08:20+01:00'))).toBe(true);
    // Le réveillon : minuit avec un rappel, c'est une vraie heure.
    expect(startTimeKnown(step('activity', '2027-01-01T00:00+01:00', null, { reminders: [{ id: 'r', offsetMinutes: 60, label: '' }] }))).toBe(true);
    // Minuit à Lisbonne, pas à Paris.
    expect(startTimeKnown(step('flight', '2027-01-22T00:00Z', null, { startTimezone: 'Europe/Lisbon' }))).toBe(false);
  });

  it('ne prend pas « minuit » pour l’heure où l’on quitte un logement', () => {
    expect(endTimeKnown(step('lodging', '2027-01-22T16:00+01:00', '2027-01-25T00:00+01:00'))).toBe(false);
    expect(endTimeKnown(step('lodging', '2027-01-22T16:00+01:00', '2027-01-25T10:00+01:00'))).toBe(true);
    // Un concert qui finit à minuit, si.
    expect(endTimeKnown(step('activity', '2027-01-22T20:00+01:00', '2027-01-23T00:00+01:00'))).toBe(true);
    expect(endTimeKnown(step('activity', '2027-01-22T20:00+01:00'))).toBe(false);
  });

  it('fait durer la journée une étape sans heure', () => {
    expect(ends(step('train', '2027-01-22T00:00+01:00'))).toBe(paris('2027-01-23T00:00'));
    expect(ends(step('lodging', '2027-01-22T00:00+01:00', '2027-01-25T00:00+01:00'))).toBe(paris('2027-01-26T00:00'));
    expect(ends(step('lodging', '2027-01-22T00:00+01:00', '2027-01-25T10:00+01:00'))).toBe(paris('2027-01-25T10:00'));
  });

  it('compte une heure sans fin connue, trois pour un trajet', () => {
    expect(ends(step('activity', '2027-01-22T10:00+01:00'))).toBe(paris('2027-01-22T11:00'));
    expect(ends(step('train', '2027-01-22T08:20+01:00'))).toBe(paris('2027-01-22T11:20'));
    expect(ends(step('train', '2027-01-22T08:20+01:00', '2027-01-22T10:06+01:00'))).toBe(paris('2027-01-22T10:06'));
  });

  it('ne devine rien d’une date illisible', () => {
    expect(eventEnd(step('train', '2027-01-22T08:20+01:00', null, { startsAt: '?' }))).toBeNaN();
  });
});
