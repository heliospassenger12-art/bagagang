import type { SeasonalEvent, SeasonalWindow } from '@/domain/seasonalEvents';
import { occurrenceIn } from '@/domain/seasonalEvents';

import { LIVE_SEARCHES, liveSearchQuery, seasonalSearchQuery, seasonalWhen, stayMonthLabel } from './seasonalDisplay';

function when(window: SeasonalWindow, year = 2027): string {
  const event: Pick<SeasonalEvent, 'window'> = { window };
  const occurrence = occurrenceIn(event, year);
  if (!occurrence) throw new Error('règle illisible');
  return seasonalWhen(event, occurrence);
}

describe('période d’un rendez-vous éphémère', () => {
  it('écrit les jours quand la règle les donne', () => {
    expect(when({ type: 'dates', from: '03-15', until: '03-19' })).toBe('15–19 mars 2027');
    expect(when({ type: 'dates', from: '07-02', until: '07-02' })).toBe('2 juil. 2027');
    expect(when({ type: 'dates', from: '12-31', until: '01-01' })).toBe('31 déc. 2027 – 1er janv. 2028');
    expect(when({ type: 'easter', from: -7, until: 0 })).toBe('21–28 mars 2027');
    expect(when({ type: 'nth', month: 8, nth: -1, weekday: 1, from: -1, until: 0 })).toBe('29–30 août 2027');
  });

  it('n’invente aucun jour pour une période habituelle', () => {
    expect(when({ type: 'usual', from: { month: 9, part: 'mid' }, until: { month: 10, part: 'early' } })).toBe('D’habitude : mi-septembre – début octobre');
    expect(when({ type: 'usual', from: { month: 8 }, until: { month: 8 } })).toBe('D’habitude : août');
    expect(when({ type: 'usual', from: { month: 8, part: 'late' }, until: { month: 8, part: 'late' } })).toBe('D’habitude : fin août');
    expect(when({ type: 'usual', from: { month: 6 }, until: { month: 8 } })).toBe('D’habitude : juin – août');
  });

  it('prépare une recherche neutre : nom, ville (une seule fois) et année', () => {
    const occurrence = { start: '2027-03-15', end: '2027-03-19', exact: true };
    expect(seasonalSearchQuery({ name: 'Fallas' }, 'Valence', occurrence)).toBe('Fallas Valence 2027 dates');
    expect(seasonalSearchQuery({ name: 'Carnaval de Venise' }, 'Venise', occurrence)).toBe('Carnaval de Venise 2027 dates');
  });

  it('« sur le moment » : sujet, lieu et mois du séjour, rien d’autre', () => {
    expect(stayMonthLabel('2027-03-14')).toBe('mars 2027');
    expect(liveSearchQuery('popup', ' Lyon ', '2027-03-14')).toBe('boutique éphémère pop-up store Lyon mars 2027');
    expect(liveSearchQuery('matches', 'Madrid', '2027-10-02')).toBe('match compétition sportive billets Madrid octobre 2027');
    expect(liveSearchQuery('concerts', 'Lyon', '2027-03-14')).toBe('concert billets Lyon mars 2027');
    expect(liveSearchQuery('races', 'Berlin', '2027-09-25')).toBe('course à pied inscription Berlin septembre 2027');
    expect(LIVE_SEARCHES).toEqual(['popup', 'matches', 'concerts', 'races']);
  });
});
