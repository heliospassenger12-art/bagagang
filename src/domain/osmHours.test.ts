import { closedOn, closedWeekdays, readableOsmHours, type HoursWords } from './osmHours';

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

describe('fermé toute la journée, chaque semaine : seulement si c’est écrit sans ambiguïté', () => {
  it('les jours « off » et ceux qui ne sont pas cités', () => {
    expect(closedWeekdays('Mo-Sa 08:30-19:30; Su off')).toEqual(['Su']);
    expect(closedWeekdays('Tu-Sa 11:45-13:30,18:00-21:30 ;Su 11:45-13:30')).toEqual(['Mo']);
    expect(closedWeekdays('Mo-Tu off; We-Th,Su 10:00-22:30; Fr-Sa 10:00-23:30')).toEqual(['Mo', 'Tu']);
    expect(closedWeekdays('Mo-Su 10:00-22:00; We off')).toEqual(['We']);
    expect(closedWeekdays('Tu-Sa 12:00-14:00, Su 12:00-15:00')).toEqual(['Mo']);
    expect(closedWeekdays('We-Mo 12:00-14:00')).toEqual(['Tu']);
    expect(closedWeekdays('Fr-Sa 18:00-02:00')).toEqual(['Mo', 'Tu', 'We', 'Th', 'Su']);
    expect(closedWeekdays('Tu-Su 19:00+')).toEqual(['Mo']);
  });

  it('les jours fériés n’ouvrent rien quand ils sont fermés', () => {
    expect(closedWeekdays('Mo-Sa 10:00-19:00; Su,PH off')).toEqual(['Su']);
    expect(closedWeekdays('Tu-Su 10:00-18:00; PH off')).toEqual(['Mo']);
    expect(closedWeekdays('Tu-Su 10:00-18:00; PH,SH closed')).toEqual(['Mo']);
  });

  it('au moindre doute, rien', () => {
    for (const hours of [
      '', null, undefined, '24/7', '10:00-22:00', 'Mo-Su 10:00-22:00', 'off', 'Mo-Su off',
      // La seconde règle, sans jour, vaut pour toute la semaine.
      'Tu-Sa 08:30-14:30; 17:00-21:30',
      'Tu-Su,PH 10:00-18:00', 'Tu-Su 10:00-18:00; PH 10:00-14:00', 'Tu-Su 10:00-18:00; SH Mo 10:00-14:00',
      'Apr-Oct: Tu-Su 09:00-18:00', 'Jul 14 off; Tu-Su 09:00-18:00', 'week 1-20 Tu-Su 10:00-18:00', 'Mo[1] off; Tu-Su 10:00-18:00',
      'Tu-Su 10:00-18:00 "sur rendez-vous"', 'Tu-Su sunrise-sunset', 'Tu-Su 10:00-18:00 || Mo 10:00-12:00', 'Tu-Su 10:00-18:00 open "x"', 'tu-su 10:00-18:00', 'Fermé le mardi',
    ]) expect([hours, closedWeekdays(hours)]).toEqual([hours, []]);
    // Coupé en route : la suite parlait peut-être du lundi.
    expect(closedWeekdays(`Tu-Su ${Array.from({ length: 12 }, () => '10:00-11:00').join(',')}`.slice(0, 120))).toEqual([]);
    // Un jour rouvert par une règle qui suit n'est pas dit fermé.
    expect(closedWeekdays('We off; Mo-Su 10:00-22:00')).toEqual([]);
  });

  it('un jour précis', () => {
    expect(closedOn('Tu-Su 12:00-14:00', '2027-01-04')).toBe(true); // un lundi
    expect(closedOn('Tu-Su 12:00-14:00', '2027-01-05')).toBe(false);
    expect(closedOn('Mo-Sa 12:00-14:00', '2027-01-03')).toBe(true); // un dimanche
    expect(closedOn('Tu-Su 12:00-14:00', '')).toBe(false);
  });
});
