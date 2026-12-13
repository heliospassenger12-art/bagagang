import {
  COMMON_TIMEZONES,
  addDays,
  countdownLabel,
  daysUntil,
  diffDays,
  formatDateRange,
  formatDateTime,
  formatDayLong,
  formatDayShort,
  formatRelativeDay,
  formatTime,
  groupByDay,
  isValidISODate,
  isValidTimeZone,
  parseISODate,
  pickerDateToUtc,
  pickerDateToUtcKeeping,
  timeZoneLabel,
  toISODate,
  todayISO,
  tripDurationDays,
  tripStatus,
  tzOffsetMinutes,
  utcToPickerDate,
  utcToZonedParts,
  zonedDayOf,
  zonedWallTimeToUtc,
} from './dates';

const trip = { startDate: '2027-05-12', endDate: '2027-05-15' };

describe('jours de calendrier', () => {
  it('valide les jours', () => {
    expect(isValidISODate('2027-05-12')).toBe(true);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('2027-02-29')).toBe(false);
    expect(isValidISODate('2027-13-01')).toBe(false);
    expect(isValidISODate('12/05/2027')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  it('convertit une date JS en jour et inversement', () => {
    expect(toISODate(new Date(2027, 4, 12, 23, 59))).toBe('2027-05-12');
    const parsed = parseISODate('2027-05-12');
    expect([parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), parsed.getHours()]).toEqual([2027, 4, 12, 0]);
    expect(Number.isNaN(parseISODate('n’importe quoi').getTime())).toBe(true);
  });

  it('ajoute et retire des jours, y compris en changeant de mois ou d’année', () => {
    expect(addDays('2027-05-12', 1)).toBe('2027-05-13');
    expect(addDays('2027-05-31', 1)).toBe('2027-06-01');
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2027-05-12', 0)).toBe('2027-05-12');
  });

  it('ne se décale pas les jours de changement d’heure', () => {
    // Passage à l'heure d'été le 28 mars 2027 : la journée ne dure que 23 h.
    expect(addDays('2027-03-27', 1)).toBe('2027-03-28');
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(diffDays('2027-03-27', '2027-03-29')).toBe(2);
    expect(diffDays('2027-10-30', '2027-11-01')).toBe(2);
  });

  it('compte les jours entre deux dates', () => {
    expect(diffDays('2027-05-12', '2027-05-15')).toBe(3);
    expect(diffDays('2027-05-15', '2027-05-12')).toBe(-3);
    expect(diffDays('2027-01-01', '2028-01-01')).toBe(365);
    expect(tripDurationDays('2027-05-12', '2027-05-15')).toBe(4);
    expect(tripDurationDays('2027-05-12', '2027-05-12')).toBe(1);
    expect(daysUntil('2027-05-12', '2027-04-30')).toBe(12);
  });

  it('écrit une période de la façon la plus courte', () => {
    expect(formatDateRange('2027-05-12', '2027-05-15')).toBe('12–15 mai 2027');
    expect(formatDateRange('2027-04-28', '2027-05-03')).toBe('28 avr. – 3 mai 2027');
    expect(formatDateRange('2027-12-30', '2028-01-02')).toBe('30 déc. 2027 – 2 janv. 2028');
    expect(formatDateRange('2027-05-12', '2027-05-12')).toBe('12 mai 2027');
  });

  it('écrit un jour en français', () => {
    expect(formatDayLong('2027-05-12')).toBe('mercredi 12 mai');
    expect(formatDayLong('2027-05-01')).toBe('samedi 1er mai');
    expect(formatDayShort('2027-05-12')).toBe('mer. 12 mai');
    expect(formatDayLong('pas une date')).toBe('');
  });

  it('écrit un jour relatif', () => {
    expect(formatRelativeDay('2027-05-12', '2027-05-12')).toBe('Aujourd’hui');
    expect(formatRelativeDay('2027-05-11', '2027-05-12')).toBe('Hier');
    expect(formatRelativeDay('2027-05-13', '2027-05-12')).toBe('Demain');
    expect(formatRelativeDay('2027-05-20', '2027-05-12')).toBe('jeudi 20 mai');
    expect(formatRelativeDay('2028-05-20', '2027-05-12')).toBe('samedi 20 mai 2028');
  });

  it('connaît « aujourd’hui à destination »', () => {
    const lateEveningUtc = new Date('2027-05-12T22:30:00.000Z');
    expect(todayISO(lateEveningUtc, 'Europe/Paris')).toBe('2027-05-13');
    expect(todayISO(lateEveningUtc, 'America/New_York')).toBe('2027-05-12');
  });
});

describe('état du voyage', () => {
  it('distingue à venir, en cours et terminé (premier et dernier jour compris)', () => {
    expect(tripStatus(trip, '2027-05-11')).toBe('upcoming');
    expect(tripStatus(trip, '2027-05-12')).toBe('ongoing');
    expect(tripStatus(trip, '2027-05-15')).toBe('ongoing');
    expect(tripStatus(trip, '2027-05-16')).toBe('past');
  });

  it('écrit le compte à rebours', () => {
    expect(countdownLabel(trip, '2027-04-30')).toBe('Dans 12 jours');
    expect(countdownLabel(trip, '2027-05-11')).toBe('Demain');
    expect(countdownLabel(trip, '2027-05-12')).toBe('Aujourd’hui');
    expect(countdownLabel(trip, '2027-05-13')).toBe('En cours · jour 2/4');
    expect(countdownLabel(trip, '2027-05-16')).toBe('Terminé');
  });

  it('supporte une date de fin avant le début (saisie incohérente)', () => {
    const odd = { startDate: '2027-05-12', endDate: '2027-05-10' };
    expect(tripStatus(odd, '2027-05-12')).toBe('ongoing');
    expect(tripStatus(odd, '2027-05-13')).toBe('past');
  });
});

describe('fuseaux horaires', () => {
  it('reconnaît les fuseaux valides', () => {
    expect(isValidTimeZone('Europe/Paris')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    for (const zone of COMMON_TIMEZONES) {
      expect([zone.id, isValidTimeZone(zone.id)]).toEqual([zone.id, true]);
    }
  });

  it('convertit un instant UTC en heure locale', () => {
    expect(utcToZonedParts('2027-05-12T06:30:00.000Z', 'Europe/Paris')).toMatchObject({
      year: 2027,
      month: 5,
      day: 12,
      hour: 8,
      minute: 30,
      weekday: 3,
    });
    expect(formatTime('2027-05-12T06:30:00.000Z', 'Europe/Paris')).toBe('08:30');
    expect(formatTime('2027-01-12T06:30:00.000Z', 'Europe/Paris')).toBe('07:30');
    expect(formatTime('2027-05-12T06:30:00.000Z', 'Asia/Tokyo')).toBe('15:30');
    expect(formatTime('pas une date', 'Europe/Paris')).toBe('');
    expect(formatDateTime('2027-05-12T06:30:00.000Z', 'Europe/Paris')).toBe('mer. 12 mai · 08:30');
  });

  it('convertit une heure locale en instant UTC (été et hiver)', () => {
    expect(zonedWallTimeToUtc({ year: 2027, month: 5, day: 12, hour: 8, minute: 30 }, 'Europe/Paris')).toBe(
      '2027-05-12T06:30:00.000Z',
    );
    expect(zonedWallTimeToUtc({ year: 2027, month: 1, day: 12, hour: 8, minute: 30 }, 'Europe/Paris')).toBe(
      '2027-01-12T07:30:00.000Z',
    );
    expect(zonedWallTimeToUtc({ year: 2027, month: 5, day: 12, hour: 23, minute: 30 }, 'America/New_York')).toBe(
      '2027-05-13T03:30:00.000Z',
    );
    expect(zonedWallTimeToUtc({ year: 2027, month: 5, day: 12, hour: 9, minute: 0 }, 'Asia/Kolkata')).toBe(
      '2027-05-12T03:30:00.000Z',
    );
  });

  it('fait l’aller-retour sans perte sur toute une année', () => {
    for (const tz of ['Europe/Paris', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney', 'Asia/Kolkata']) {
      for (let day = 0; day < 365; day += 9) {
        const iso = new Date(Date.UTC(2027, 0, 1, 11, 15) + day * 86_400_000).toISOString();
        const parts = utcToZonedParts(iso, tz);
        expect([tz, zonedWallTimeToUtc(parts, tz)]).toEqual([tz, iso]);
      }
    }
  });

  it('gère l’heure qui n’existe pas (passage à l’heure d’été)', () => {
    // Le 28 mars 2027 à Paris, on passe de 02:00 à 03:00 : 02:30 n'existe pas.
    expect(zonedWallTimeToUtc({ year: 2027, month: 3, day: 28, hour: 2, minute: 30 }, 'Europe/Paris')).toBe(
      '2027-03-28T01:00:00.000Z',
    );
  });

  it('gère l’heure qui existe deux fois (retour à l’heure d’hiver)', () => {
    // Le 31 octobre 2027 à Paris, 02:30 existe deux fois : on garde la première.
    expect(zonedWallTimeToUtc({ year: 2027, month: 10, day: 31, hour: 2, minute: 30 }, 'Europe/Paris')).toBe(
      '2027-10-31T00:30:00.000Z',
    );
  });

  it('donne le décalage du fuseau', () => {
    expect(tzOffsetMinutes('2027-05-12T06:30:00.000Z', 'Europe/Paris')).toBe(120);
    expect(tzOffsetMinutes('2027-01-12T06:30:00.000Z', 'Europe/Paris')).toBe(60);
    expect(tzOffsetMinutes('2027-05-12T06:30:00.000Z', 'America/New_York')).toBe(-240);
    expect(tzOffsetMinutes('2027-05-12T06:30:00.000Z', 'Asia/Kolkata')).toBe(330);
  });

  it('classe un instant au bon jour selon le fuseau', () => {
    expect(zonedDayOf('2027-05-12T22:30:00.000Z', 'Europe/Paris')).toBe('2027-05-13');
    expect(zonedDayOf('2027-05-12T22:30:00.000Z', 'America/New_York')).toBe('2027-05-12');
    expect(zonedDayOf('pas une date', 'Europe/Paris')).toBe('');
  });

  it('traduit le sélecteur de date : ce qui est affiché est l’heure du fuseau de l’événement', () => {
    // L'utilisateur choisit « 12 mai, 08:30 » pour un vol au départ de Tokyo.
    const picked = new Date(2027, 4, 12, 8, 30);
    const utc = pickerDateToUtc(picked, 'Asia/Tokyo');
    expect(utc).toBe('2027-05-11T23:30:00.000Z');
    const back = utcToPickerDate(utc, 'Asia/Tokyo');
    expect([back.getFullYear(), back.getMonth(), back.getDate(), back.getHours(), back.getMinutes()]).toEqual([
      2027, 4, 12, 8, 30,
    ]);
  });

  it('garde l’instant enregistré tant que le sélecteur n’a pas été touché', () => {
    // Un instant avec des secondes : la conversion aller-retour les perdrait.
    const stored = '2027-05-11T23:30:42.000Z';
    const shown = utcToPickerDate(stored, 'Asia/Tokyo');
    expect(pickerDateToUtcKeeping(shown, 'Asia/Tokyo', { iso: stored, tz: 'Asia/Tokyo' })).toBe(stored);
    // Heure modifiée : on convertit normalement.
    const moved = new Date(shown.getTime() + 60 * 60 * 1000);
    expect(pickerDateToUtcKeeping(moved, 'Asia/Tokyo', { iso: stored, tz: 'Asia/Tokyo' })).toBe(
      pickerDateToUtc(moved, 'Asia/Tokyo'),
    );
    // Fuseau modifié : la même heure affichée désigne un autre instant.
    expect(pickerDateToUtcKeeping(shown, 'Europe/Paris', { iso: stored, tz: 'Asia/Tokyo' })).toBe(
      pickerDateToUtc(shown, 'Europe/Paris'),
    );
    // Création (rien d'enregistré) : conversion normale.
    expect(pickerDateToUtcKeeping(shown, 'Asia/Tokyo', { iso: null, tz: null })).toBe(pickerDateToUtc(shown, 'Asia/Tokyo'));
  });

  it('donne un nom lisible aux fuseaux', () => {
    expect(timeZoneLabel('America/Costa_Rica')).toBe('Costa Rica');
    expect(timeZoneLabel(COMMON_TIMEZONES[0].id)).toBe(COMMON_TIMEZONES[0].label);
  });
});

describe('groupByDay', () => {
  it('range chaque élément au jour qu’il fait dans son propre fuseau', () => {
    const items = [
      { id: 'vol-ny', at: '2027-05-13T03:30:00.000Z', tz: 'America/New_York' }, // 23:30 le 12 à New York
      { id: 'musee', at: '2027-05-13T08:00:00.000Z', tz: 'Europe/Rome' },
      { id: 'train', at: '2027-05-12T06:00:00.000Z', tz: 'Europe/Paris' },
      { id: 'casse', at: 'pas une date', tz: 'Europe/Paris' },
    ];
    const groups = groupByDay(
      items,
      (item) => item.at,
      (item) => item.tz,
    );
    expect(groups.map((group) => [group.day, group.items.map((item) => item.id)])).toEqual([
      ['2027-05-12', ['train', 'vol-ny']],
      ['2027-05-13', ['musee']],
    ]);
  });
});
