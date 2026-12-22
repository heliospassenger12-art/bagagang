import { readableOsmHours, type HoursWords } from './osmHours';

const WORDS: HoursWords = {
  days: { Mo: 'lun', Tu: 'mar', We: 'mer', Th: 'jeu', Fr: 'ven', Sa: 'sam', Su: 'dim' },
  months: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  everyDay: 'tous les jours',
  holidays: 'jours fériés',
  schoolHolidays: 'vacances scolaires',
  closed: 'fermé',
  always: '24 h/24',
  sunrise: 'lever du soleil',
  sunset: 'coucher du soleil',
};

describe('horaires d’OpenStreetMap rendus lisibles', () => {
  it('traduit les jours, les plages et « off »', () => {
    expect(readableOsmHours('Mo-Sa 08:30-19:30; Su off', WORDS)).toBe('lun–sam 08:30–19:30 · dim fermé');
    expect(readableOsmHours('Mo-Fr 09:00-12:30,14:00-19:00; Sa 09:00-12:30; PH off', WORDS)).toBe(
      'lun–ven 09:00–12:30, 14:00–19:00 · sam 09:00–12:30 · jours fériés fermé',
    );
    expect(readableOsmHours('Tu,Th 10:00-18:00', WORDS)).toBe('mar, jeu 10:00–18:00');
  });

  it('connaît « tous les jours », « 24/7 », les mois et le soleil', () => {
    expect(readableOsmHours('24/7', WORDS)).toBe('24 h/24');
    expect(readableOsmHours('Mo-Su 07:00-21:00', WORDS)).toBe('tous les jours 07:00–21:00');
    expect(readableOsmHours('Apr-Oct: Mo-Su 09:00-18:00; Nov-Mar: closed', WORDS)).toBe('avr.-oct.: tous les jours 09:00–18:00 · nov.-mars: fermé');
    expect(readableOsmHours('sunrise-sunset', WORDS)).toBe('lever du soleil-coucher du soleil');
    expect(readableOsmHours('SH off', WORDS)).toBe('vacances scolaires fermé');
  });

  it('laisse tel quel ce qu’il ne reconnaît pas, et ne plante jamais', () => {
    expect(readableOsmHours('"sur rendez-vous"', WORDS)).toBe('"sur rendez-vous"');
    expect(readableOsmHours('  Mo   09:00-12:00 ', WORDS)).toBe('lun 09:00–12:00');
    expect(readableOsmHours('', WORDS)).toBe('');
    expect(readableOsmHours(null, WORDS)).toBe('');
    // Un mot qui contient une abréviation n'est pas touché.
    expect(readableOsmHours('Samedi matin', WORDS)).toBe('Samedi matin');
  });
});
