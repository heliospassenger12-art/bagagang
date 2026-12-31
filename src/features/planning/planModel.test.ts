import type { PlanEvent } from '@/domain/types';

import {
  buildTimeline,
  dateTimeWithZone,
  dayWithTime,
  eventTimeRange,
  formerTime,
  isTransport,
  moveLine,
  NEW_STEP_TYPE,
  PLAN_TYPES,
  reminderLine,
  removeReminder,
  routeLabel,
  timelineRows,
  timeWithZone,
  upsertReminder,
  zoneSuffix,
} from './planModel';

const PARIS = 'Europe/Paris';
const ROME = 'Europe/Rome';
const LISBON = 'Europe/Lisbon';
const NEW_YORK = 'America/New_York';

function event(patch: Partial<PlanEvent>): PlanEvent {
  return {
    id: 'e1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    tripId: 't1',
    type: 'train',
    title: 'Train',
    startsAt: '2027-01-08T08:30:00.000Z',
    startTimezone: PARIS,
    endsAt: null,
    endTimezone: null,
    location: '',
    endLocation: '',
    reference: '',
    notes: '',
    ticketId: null,
    reminders: [],
    ownerId: 'u1',
    visibility: 'private',
    sharedWith: [],
    ...patch,
  };
}

describe('horaires avec fuseau', () => {
  it('n’ajoute rien quand le lieu est dans le fuseau du téléphone', () => {
    expect(zoneSuffix('2027-01-08T08:30:00.000Z', PARIS, PARIS)).toBe('');
    expect(timeWithZone('2027-01-08T08:30:00.000Z', PARIS, PARIS)).toBe('09:30');
  });

  it('précise le lieu et le décalage quand le fuseau diffère', () => {
    expect(timeWithZone('2027-07-01T06:30:00.000Z', PARIS, NEW_YORK)).toBe('08:30 · Paris (UTC+2)');
    expect(dateTimeWithZone('2027-01-08T14:00:00.000Z', LISBON, PARIS)).toBe('ven. 8 janv. · 14:00 · Lisbonne (UTC+0)');
  });

  it('n’ajoute rien quand il est la même heure là-bas', () => {
    expect(dateTimeWithZone('2027-01-08T14:00:00.000Z', ROME, PARIS)).toBe('ven. 8 janv. · 15:00');
    expect(zoneSuffix('2027-01-08T14:00:00.000Z', 'Africa/Algiers', PARIS)).toBe('');
    expect(zoneSuffix('2027-07-08T14:00:00.000Z', 'Africa/Algiers', PARIS)).not.toBe('');
  });

  it('affiche début et fin à l’heure de chaque lieu', () => {
    const flight = event({
      startsAt: '2027-01-08T06:10:00.000Z',
      startTimezone: PARIS,
      endsAt: '2027-01-08T08:15:00.000Z',
      endTimezone: ROME,
    });
    expect(eventTimeRange(flight, PARIS)).toBe('07:10 → 09:15');
    expect(eventTimeRange(flight, NEW_YORK)).toBe('07:10 · Paris (UTC+1) → 09:15 · Rome (UTC+1)');
  });

  it('écrit le jour de fin quand il diffère, et le fuseau une seule fois s’il est commun', () => {
    const lodging = event({
      startsAt: '2027-01-08T14:00:00.000Z',
      startTimezone: ROME,
      endsAt: '2027-01-10T10:00:00.000Z',
      endTimezone: ROME,
    });
    expect(eventTimeRange(lodging, ROME)).toBe('15:00 → dim. 10 janv. · 11:00');
    expect(eventTimeRange(lodging, PARIS)).toBe('15:00 → dim. 10 janv. · 11:00');
    expect(eventTimeRange(lodging, LISBON)).toBe('15:00 → dim. 10 janv. · 11:00 · Rome (UTC+1)');
    expect(eventTimeRange(event({}), PARIS)).toBe('09:30');
  });

  it('n’écrit jamais « 00:00 » pour une réservation dont on ne sait que le jour', () => {
    const train = event({ startsAt: '2027-01-07T23:00:00.000Z' });
    expect(eventTimeRange(train, PARIS)).toBe('Heure à préciser');
    expect(eventTimeRange({ ...train, reminders: [{ id: 'r', offsetMinutes: 60, label: '' }] }, PARIS)).toBe('00:00');
    expect(dayWithTime(train.startsAt, PARIS, PARIS)).toBe('ven. 8 janv.');
    expect(dayWithTime('2027-01-08T08:30:00.000Z', PARIS, PARIS)).toBe('ven. 8 janv. · 09:30');
    // Appartement importé : arrivée à 16 h, jour de départ seul ; puis l'inverse.
    const flat = event({ type: 'lodging', startsAt: '2027-01-08T15:00:00.000Z', endsAt: '2027-01-10T23:00:00.000Z' });
    expect(eventTimeRange(flat, PARIS)).toBe('16:00 → lun. 11 janv.');
    const early = event({ type: 'lodging', startsAt: '2027-01-07T23:00:00.000Z', endsAt: '2027-01-11T10:00:00.000Z' });
    expect(eventTimeRange(early, PARIS)).toBe('Jusqu’au lun. 11 janv. · 11:00');
  });

  it('le logement commencé un autre jour dit jusqu’à quand il dure', () => {
    const flat = event({ type: 'lodging', startsAt: '2027-01-08T15:00:00.000Z', endsAt: '2027-01-11T10:00:00.000Z' });
    expect(eventTimeRange(flat, PARIS, '2027-01-08')).toBe('16:00 → lun. 11 janv. · 11:00');
    expect(eventTimeRange(flat, PARIS, '2027-01-09')).toBe('Jusqu’au lun. 11 janv. · 11:00');
    expect(eventTimeRange(flat, PARIS, '2027-01-11')).toBe('Jusqu’à 11:00');
    expect(eventTimeRange({ ...flat, endsAt: '2027-01-10T23:00:00.000Z' }, PARIS, '2027-01-11')).toBe('Dernier jour');
  });
});

describe('nouvelle étape', () => {
  it('propose une activité, jamais un trajet que personne n’a choisi', () => {
    expect(PLAN_TYPES[0]).toBe(NEW_STEP_TYPE);
    expect(isTransport(NEW_STEP_TYPE)).toBe(false);
    expect(new Set(PLAN_TYPES).size).toBe(8);
  });
});

describe('étape déplacée', () => {
  // Samedi 9 janvier, 21 h à Paris.
  const moved = event({ type: 'activity', startsAt: '2027-01-09T20:00:00.000Z' });

  it('même jour : les deux heures ; un autre jour : les deux jours, et les heures si elles changent', () => {
    expect(moveLine(moved, '2027-01-09T19:00:00.000Z')).toBe('sam. 9 janv., 20:00 → 21:00');
    expect(moveLine(moved, '2027-01-08T20:00:00.000Z')).toBe('ven. 8 janv. → sam. 9 janv.');
    expect(moveLine(moved, '2027-01-08T18:30:00.000Z')).toBe('ven. 8 janv., 19:30 → sam. 9 janv., 21:00');
  });

  it('une heure qu’on ne connaissait pas n’est jamais écrite « 00:00 »', () => {
    const midnight = '2027-01-08T23:00:00.000Z';
    expect(moveLine(moved, midnight)).toBe('sam. 9 janv., 21:00');
    expect(moveLine(event({ startsAt: midnight }), '2027-01-09T19:00:00.000Z')).toBe('sam. 9 janv., heure à préciser');
    expect(formerTime(moved, midnight)).toBe('heure à préciser');
  });

  it('sur la fiche, le jour d’avant n’est dit que s’il était un autre', () => {
    expect(formerTime(moved, '2027-01-09T19:00:00.000Z')).toBe('20:00');
    expect(formerTime(moved, '2027-01-08T19:00:00.000Z')).toBe('ven. 8 janv., 20:00');
  });
});

describe('trajet', () => {
  it('assemble départ et arrivée', () => {
    expect(routeLabel({ title: 'Vol AF1204', location: 'Paris CDG', endLocation: 'Rome FCO' })).toBe('Paris CDG → Rome FCO');
    expect(routeLabel({ title: 'Hôtel', location: 'Via della Scala 31', endLocation: '' })).toBe('Via della Scala 31');
    expect(routeLabel({ title: 'Vol', location: ' ', endLocation: 'Rome' })).toBe('→ Rome');
    expect(routeLabel({ title: '', location: '', endLocation: '' })).toBe('');
  });

  it('ne répète pas ce que le titre dit déjà', () => {
    expect(routeLabel({ title: 'Train Paris Est → Strasbourg', location: 'Paris Est', endLocation: 'Strasbourg' })).toBe('');
    expect(routeLabel({ title: 'Brasserie Le Stern', location: 'Brasserie Le Stern', endLocation: '' })).toBe('');
    expect(routeLabel({ title: 'Le Stern', location: 'Le Stern, 1 rue du Dôme', endLocation: '' })).toBe('1 rue du Dôme');
    // Un bout de mot n'est pas le lieu.
    expect(routeLabel({ title: 'Niceville en fête', location: 'Nice', endLocation: '' })).toBe('Nice');
    expect(routeLabel({ title: 'Train Paris → Lyon', location: 'Paris Gare de Lyon', endLocation: 'Lyon Part-Dieu' })).toBe('Paris Gare de Lyon → Lyon Part-Dieu');
  });

  it('reconnaît les types avec départ et arrivée', () => {
    expect(isTransport('boat')).toBe(true);
    expect(isTransport('lodging')).toBe(false);
  });
});

describe('frise du planning', () => {
  const now = new Date('2027-01-09T12:00:00.000Z');
  const past = event({ id: 'past', startsAt: '2027-01-08T06:10:00.000Z' });
  const older = event({ id: 'older', startsAt: '2027-01-05T06:10:00.000Z' });
  // Commencé hier mais pas terminé : rangé aujourd'hui tant que la fin n'est pas passée, jamais sous « Hier ».
  const ongoing = event({ id: 'ongoing', startsAt: '2027-01-08T14:00:00.000Z', endsAt: '2027-01-10T10:00:00.000Z' });
  const later = event({ id: 'later', startsAt: '2027-01-10T18:00:00.000Z' });
  // 23:30 à New York le 9 = déjà le 10 en UTC : classé au jour du LIEU.
  const lateNight = event({ id: 'night', startsAt: '2027-01-10T04:30:00.000Z', startTimezone: NEW_YORK });

  it('sépare les événements passés et range les autres par jour du lieu', () => {
    const timeline = buildTimeline([later, past, ongoing, lateNight, older], now);
    expect(timeline.pastCount).toBe(2);
    expect(timeline.past.map((day) => day.day)).toEqual(['2027-01-08', '2027-01-05']);
    expect(timeline.upcoming.map((day) => [day.day, day.events.map((item) => item.id)])).toEqual([
      ['2027-01-09', ['ongoing', 'night']],
      ['2027-01-10', ['later']],
    ]);
  });

  it('le matin du départ, le train sans heure est encore à venir ; le logement de ce soir ferme la journée', () => {
    const train = event({ id: 'train', startsAt: '2027-01-08T23:00:00.000Z' });
    const early = event({ id: 'early', startsAt: '2027-01-09T07:10:00.000Z' });
    const lunch = event({ id: 'lunch', type: 'activity', startsAt: '2027-01-09T12:30:00.000Z' });
    const flat = event({ id: 'flat', type: 'lodging', startsAt: '2027-01-08T15:00:00.000Z', endsAt: '2027-01-11T10:00:00.000Z' });
    // 09:00 à Paris : ni le train du jour, ni celui de 08:10 (encore à bord) ne sont « passés ».
    const morning = buildTimeline([flat, lunch, early, train], new Date('2027-01-09T08:00:00.000Z'));
    expect(morning.pastCount).toBe(0);
    expect(morning.upcoming.map((day) => [day.day, day.events.map((item) => item.id)])).toEqual([['2027-01-09', ['train', 'early', 'lunch', 'flat']]]);
    // Le jour du départ, le logement est à l'heure où on le quitte.
    const last = event({ id: 'last', type: 'activity', startsAt: '2027-01-11T14:00:00.000Z' });
    const leaving = buildTimeline([last, flat], new Date('2027-01-11T06:00:00.000Z'));
    expect(leaving.upcoming.map((day) => [day.day, day.events.map((item) => item.id)])).toEqual([['2027-01-11', ['flat', 'last']]]);
  });

  it('replie la section « Passés » tant qu’elle n’est pas ouverte', () => {
    const timeline = buildTimeline([later, past], now);
    expect(timelineRows(timeline, false).map((row) => row.kind)).toEqual(['day', 'event', 'pastToggle']);
    expect(timelineRows(timeline, true).map((row) => row.kind)).toEqual(['day', 'event', 'pastToggle', 'day', 'event']);
    expect(timelineRows(buildTimeline([later], now), true).some((row) => row.kind === 'pastToggle')).toBe(false);
  });

  it('pendant le voyage, les raccourcis passent après les journées, avant « Passés »', () => {
    expect(timelineRows(buildTimeline([later, past], now), false, true).map((row) => row.kind)).toEqual(['day', 'event', 'shortcuts', 'pastToggle']);
  });

  it('met côte à côte deux activités à la même heure (deux programmes), pas l’hébergement', () => {
    const hotel = event({ id: 'hotel', type: 'lodging', startsAt: '2027-01-09T09:00:00.000Z', endsAt: '2027-01-11T10:00:00.000Z' });
    const escape = event({ id: 'escape', type: 'activity', startsAt: '2027-01-09T13:00:00.000Z', endsAt: '2027-01-09T14:15:00.000Z' });
    const market = event({ id: 'market', type: 'activity', startsAt: '2027-01-09T13:00:00.000Z', endsAt: '2027-01-09T14:00:00.000Z' });
    const trevi = event({ id: 'trevi', type: 'activity', startsAt: '2027-01-09T16:30:00.000Z', endsAt: '2027-01-09T17:15:00.000Z' });
    const rows = timelineRows(buildTimeline([hotel, escape, market, trevi], now), false);
    expect(rows.map((row) => row.kind)).toEqual(['day', 'event', 'parallel', 'event']);
    const parallel = rows[2];
    expect(parallel.kind === 'parallel' && parallel.events.map((item) => item.id)).toEqual(['escape', 'market']);
  });
});

describe('rappels en cours de saisie', () => {
  const list = [
    { offsetMinutes: 60, label: 'Départ pour la gare' },
    { offsetMinutes: 20, label: 'Accès au quai' },
  ];

  it('ajoute en gardant l’ordre du plus lointain au plus proche', () => {
    expect(upsertReminder(list, { offsetMinutes: 1440, label: ' Valise ' })).toEqual([
      { offsetMinutes: 1440, label: 'Valise' },
      ...list,
    ]);
  });

  it('remplace le texte au lieu de créer un doublon', () => {
    expect(upsertReminder(list, { offsetMinutes: 60, label: 'Taxi' })).toEqual([
      { offsetMinutes: 60, label: 'Taxi' },
      { offsetMinutes: 20, label: 'Accès au quai' },
    ]);
  });

  it('retire et met en forme', () => {
    expect(removeReminder(list, 20)).toEqual([{ offsetMinutes: 60, label: 'Départ pour la gare' }]);
    expect(reminderLine({ offsetMinutes: 180, label: 'Départ pour l’aéroport' })).toBe('3 h avant · Départ pour l’aéroport');
    expect(reminderLine({ offsetMinutes: 0, label: '' })).toBe('À l’heure');
  });
});
