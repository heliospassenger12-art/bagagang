import { layoutAgenda } from './dayAgenda';
import {
  excursionKindsFor,
  excursionDeparture,
  excursionSearchQuery,
  addressRouteUrls,
  isExcursion,
  meetingTimeKnown,
  readExcursion,
  splitBring,
  writeExcursionNotes,
  type ExcursionDetails,
} from './excursion';
import { firstFreeSlot } from './freeSlot';
import { draftProgram } from './programDraft';
import { concurrentIds, isBackgroundEvent } from './subgroups';
import { makeEvent } from './testing';
import type { PlanEvent } from './types';

const full: ExcursionDetails = {
  kind: 'safari',
  provider: 'Essai Savane',
  startTime: '09:00',
  bring: ['eau', 'casquette'],
  notes: 'Essai de note\n\nDépart : pas une heure',
};
const noted = (details: Partial<ExcursionDetails>) => ({ type: 'activity' as const, notes: writeExcursionNotes({ ...full, ...details }) });

describe('rangement dans les notes', () => {
  it('écrit un texte lisible et le relit à l’identique', () => {
    const notes = writeExcursionNotes(full);
    expect(notes).toBe('[Excursion · Safari]\nPrestataire : Essai Savane\nDépart : 09:00\nÀ emporter : eau ; casquette\n\nEssai de note\n\nDépart : pas une heure');
    expect(readExcursion({ type: 'activity', notes })).toEqual(full);
  });

  it('n’écrit que ce qui est rempli', () => {
    const empty: ExcursionDetails = { kind: 'other', provider: '', startTime: null, bring: [], notes: '' };
    expect(writeExcursionNotes(empty)).toBe('[Excursion]');
    expect(readExcursion({ type: 'activity', notes: '[Excursion]' })).toEqual(empty);
  });

  it('garde chaque sorte', () => {
    for (const kind of ['boat', 'safari', 'hike', 'snowmobile', 'sledDogs', 'sleigh', 'dayTrip', 'other'] as const) {
      expect(readExcursion(noted({ kind }))?.kind).toBe(kind);
    }
  });

  it('un prestataire sur deux lignes ou une note libre ne cassent pas le bloc', () => {
    expect(readExcursion(noted({ provider: 'Essai\nDépart : 03:00' }))).toMatchObject({ provider: 'Essai Départ : 03:00', startTime: '09:00' });
    expect(readExcursion(noted({ provider: '', startTime: null, bring: [], notes: 'Départ : 10:00' }))).toMatchObject({ startTime: null, notes: 'Départ : 10:00' });
  });

  it('tolère des notes retouchées dans une ancienne version', () => {
    const notes = '[Excursion · Inconnue]\r\nDépart : bientôt\r\nune ligne ajoutée\r\nPrestataire : trop tard';
    expect(readExcursion({ type: 'activity', notes })).toEqual({ kind: 'other', provider: '', startTime: null, bring: [], notes: 'une ligne ajoutée\nPrestataire : trop tard' });
  });

  it('une activité, un transport ou une note ordinaire n’est pas une excursion', () => {
    expect(isExcursion({ type: 'activity', notes: 'Excursion' })).toBe(false);
    expect(isExcursion({ type: 'boat', notes: '[Excursion]' })).toBe(false);
    expect(isExcursion({ type: 'activity' })).toBe(false);
    expect(readExcursion({ type: 'activity', notes: '' })).toBeNull();
  });

  it('découpe la liste à emporter sans vide ni doublon', () => {
    expect(splitBring('eau, Casquette ;; casquette\n- jumelles.')).toEqual(['eau', 'Casquette', 'jumelles']);
  });
});

describe('heure de départ de la sortie', () => {
  const event = makeEvent({ startsAt: '2027-05-13T06:30:00.000Z', startTimezone: 'Europe/Rome', endsAt: '2027-05-13T15:00:00.000Z' });
  it('est lue le jour du rendez-vous, à l’heure du lieu', () => {
    expect(excursionDeparture(event, '09:00')).toBe('2027-05-13T07:00:00.000Z');
  });
  it('est refusée avant le rendez-vous ou après le retour', () => {
    expect(excursionDeparture(event, '08:00')).toBeNull();
    expect(excursionDeparture(event, '18:00')).toBeNull();
    expect(excursionDeparture({ ...event, endsAt: null }, '08:00')).toBeNull();
    expect(excursionDeparture(event, null)).toBeNull();
  });
  it('passe minuit pour un rendez-vous tard le soir', () => {
    const night = { ...event, startsAt: '2027-05-13T21:30:00.000Z', endsAt: null };
    expect(excursionDeparture(night, '00:15')).toBe('2027-05-13T22:15:00.000Z');
  });
});

describe('toute la durée rendez-vous → retour est réservée', () => {
  const notes = writeExcursionNotes(full);
  const long = makeEvent({ id: 'essai', type: 'activity', notes, startsAt: '2027-05-13T04:00:00.000Z', endsAt: '2027-05-13T18:00:00.000Z', startTimezone: 'Europe/Rome' });
  const plain = { ...long, notes: '' };
  const trip = { startDate: '2027-05-13', endDate: '2027-05-14', timezone: 'Europe/Rome' };

  it('même au-delà de 12 h, contrairement à une activité ordinaire (location…)', () => {
    expect(isBackgroundEvent(long)).toBe(false);
    expect(isBackgroundEvent(plain)).toBe(true);
    expect(firstFreeSlot({ trip, events: [long] })).toEqual({ day: '2027-05-13', minutes: 20 * 60 });
  });

  it('signale ce qui est prévu en même temps', () => {
    const visit = makeEvent({ id: 'visite', type: 'activity', startsAt: '2027-05-13T15:00:00.000Z', endsAt: null });
    expect(concurrentIds([long, visit]).get('visite')).toEqual(['essai']);
  });

  it('la proposition de séjour ne place rien dessus, et la montre chaque jour qu’elle occupe', () => {
    const three = { ...long, endsAt: '2027-05-15T10:00:00.000Z' };
    const wishes = [1, 2, 3, 4].map((n) => ({ key: `idea:${n}`, title: `Essai ${n}`, votes: 1, outdoor: null, durationMin: 60, point: null }));
    const draft = draftProgram({ days: ['2027-05-13', '2027-05-14', '2027-05-15'], timezone: 'Europe/Rome', events: [three], weather: [], wishes });
    expect(draft.days.map((day) => day.planned.map((item) => item.id))).toEqual([['essai'], ['essai'], ['essai']]);
    for (const day of draft.days) {
      for (const slot of day.slots) expect(Date.parse(slot.startsAt)).toBeGreaterThanOrEqual(Date.parse(three.endsAt));
    }
    // L'agenda (6 h – minuit) : le deuxième jour est plein, le dernier va jusqu'au retour (midi).
    const box = (day: string) => layoutAgenda([{ key: 'essai', startsAt: three.startsAt, endsAt: three.endsAt }], day, 'Europe/Rome')[0];
    expect(box('2027-05-14')).toMatchObject({ top: 0, height: 18 * 60 - 2 });
    expect(box('2027-05-15')).toMatchObject({ top: 0, height: 6 * 60 - 2 });
  });

  it('un retour à 2 h du matin n’occupe pas le lendemain', () => {
    const night = { ...long, startsAt: '2027-05-13T18:00:00.000Z', endsAt: '2027-05-14T00:00:00.000Z' };
    const draft = draftProgram({ days: ['2027-05-13', '2027-05-14'], timezone: 'Europe/Rome', events: [night], weather: [], wishes: [] });
    expect(draft.days.map((day) => day.planned.length)).toEqual([1, 0]);
  });
});

it('recherche web : le type, la ville et le mois, rien d’autre', () => {
  expect(excursionSearchQuery('safari', ' Nairobi ', 'mars 2027')).toBe('safari Nairobi mars 2027');
  expect(excursionSearchQuery('sledDogs', 'Tromsø', '')).toBe('chiens de traîneau Tromsø');
});

describe('fiche d’une excursion', () => {
  it('heure du rendez-vous inconnue : minuit sans rappel', () => {
    const at = (startsAt: string, reminders: PlanEvent['reminders'] = []) => makeEvent({ type: 'activity', startsAt, startTimezone: 'Europe/Paris', reminders });
    expect(meetingTimeKnown(at('2027-06-11T22:00:00.000Z'))).toBe(false);
    expect(meetingTimeKnown(at('2027-06-11T22:00:00.000Z', [{ id: 'r', offsetMinutes: 60, label: '' }]))).toBe(true);
    expect(meetingTimeKnown(at('2027-06-12T06:30:00.000Z'))).toBe(true);
  });

  it('itinéraire par l’adresse écrite, et rien sans adresse', () => {
    expect(addressRouteUrls('  ')).toBeNull();
    const urls = addressRouteUrls('Parking Essai & port');
    expect(urls?.google).toContain('Parking%20Essai%20%26%20port');
    expect(urls?.apple).toMatch(/^https:\/\/maps\.apple\.com\//);
  });
});

describe('excursionKindsFor', () => {
  const at = (latitude: number, longitude: number, start: string | null) => excursionKindsFor({ latitude, longitude }, start);
  it('Laponie en hiver : la neige d’abord ; en été : pas de motoneige', () => {
    expect(at(66.5, 25.7, '2027-01-10').slice(0, 3)).toEqual(['sledDogs', 'snowmobile', 'sleigh']);
    expect(at(66.5, 25.7, '2027-07-10')).not.toContain('snowmobile');
  });
  it('Annecy en décembre : bateau d’abord, neige ensuite, safari à la fin', () => {
    expect(at(45.9, 6.13, '2026-12-30')).toEqual(['boat', 'hike', 'dayTrip', 'sledDogs', 'snowmobile', 'sleigh', 'safari', 'other']);
  });
  it('Nairobi : le safari d’abord, jamais la neige', () => {
    expect(at(-1.28, 36.8, '2027-07-10')).toEqual(['safari', 'boat', 'hike', 'dayTrip', 'other']);
  });
  it('lieu inconnu : tout', () => expect(excursionKindsFor(null, null)).toHaveLength(8));
});
