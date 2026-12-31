import { assistanceFor } from './assistance';

const NOW = new Date('2027-01-10T08:00:00Z');

describe('l’assistance à demander avant un départ', () => {
  it('donne le dernier moment, selon le transport', () => {
    expect(assistanceFor({ type: 'flight', startsAt: '2027-01-20T10:00:00.000Z' }, NOW)).toEqual({ transport: 'flight', hours: 48, before: '2027-01-18T10:00:00.000Z', late: false });
    expect(assistanceFor({ type: 'train', startsAt: '2027-01-20T10:00:00.000Z' }, NOW)?.before).toBe('2027-01-19T10:00:00.000Z');
    expect(assistanceFor({ type: 'bus', startsAt: '2027-01-20T10:00:00.000Z' }, NOW)?.before).toBe('2027-01-18T22:00:00.000Z');
  });

  it('délai dépassé : il reste à appeler ; départ passé : plus rien', () => {
    expect(assistanceFor({ type: 'boat', startsAt: '2027-01-11T10:00:00.000Z' }, NOW)?.late).toBe(true);
    expect(assistanceFor({ type: 'boat', startsAt: '2027-01-10T07:00:00.000Z' }, NOW)).toBeNull();
  });

  it('billet sans date : le délai, sans jour inventé ; concert ou hôtel : rien', () => {
    expect(assistanceFor({ type: 'train', startsAt: null }, NOW)).toEqual({ transport: 'train', hours: 24, before: null, late: false });
    expect(assistanceFor({ type: 'concert', startsAt: '2027-01-20T10:00:00.000Z' }, NOW)).toBeNull();
  });
});
