import { askedStart, firstFreeSlot, meanwhile, onSite, shownSpan, stillAhead, TRAVEL_DAY_MINUTES, type SlotEvent } from './freeSlot';
import { slotInstant } from './places';
import type { PlanEvent } from './types';

const trip = { startDate: '2027-01-08', endDate: '2027-01-11', timezone: 'Europe/Rome' };

function at(day: string, hour: number, minute = 0): string {
  return slotInstant(day, hour * 60 + minute, trip.timezone);
}

function ev(id: string, type: PlanEvent['type'], startsAt: string, endsAt: string | null): Pick<PlanEvent, 'id' | 'type' | 'startsAt' | 'endsAt'> {
  return { id, type, startsAt, endsAt };
}

describe('créneau proposé par défaut', () => {
  it('sans rien au programme : 9 h le premier jour', () => {
    expect(firstFreeSlot({ trip, events: [] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('jamais pendant le vol d’arrivée : une heure après l’atterrissage, arrondi à la demi-heure', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 7, 10), at('2027-01-08', 9, 15));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-08', minutes: 10 * 60 + 30 });
  });

  it('pas avant l’arrivée même si la matinée est libre (vol l’après-midi)', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 14), at('2027-01-08', 16));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-08', minutes: 17 * 60 });
  });

  it('arrivée tard le soir : le lendemain matin', () => {
    const flight = ev('vol', 'flight', at('2027-01-08', 19), at('2027-01-08', 21, 30));
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-09', minutes: 9 * 60 });
  });

  it('dit ce que je fais déjà à cette heure-là : un train sans heure d’arrivée compte, l’hôtel et une heure inconnue, non', () => {
    const lunch = ev('repas', 'activity', at('2027-01-08', 12), at('2027-01-08', 13, 30));
    const during = (...events: SlotEvent[]) => meanwhile(lunch, events).map(({ id }) => id);
    expect(during(ev('train', 'train', at('2027-01-08', 10), null), ev('hotel', 'lodging', at('2027-01-08', 9), at('2027-01-11', 11)))).toEqual(['train']);
    // Pile à la suite : rien ne se chevauche.
    expect(during(ev('avant', 'activity', at('2027-01-08', 11), at('2027-01-08', 12)), ev('apres', 'activity', at('2027-01-08', 13, 30), null))).toEqual([]);
    expect(during({ ...ev('visite', 'activity', at('2027-01-08', 0), null), startTimezone: trip.timezone, reminders: [] })).toEqual([]);
    // Ni elle-même, ni quand c'est un hôtel qu'on ajoute.
    expect(during(lunch)).toEqual([]);
    expect(meanwhile(ev('hotel', 'lodging', at('2027-01-08', 9), at('2027-01-11', 11)), [lunch])).toEqual([]);
  });

  it('évite les autres activités, mais pas l’hôtel', () => {
    const hotel = ev('hotel', 'lodging', at('2027-01-08', 15), at('2027-01-11', 11));
    const visit = ev('visite', 'activity', at('2027-01-08', 9), at('2027-01-08', 11));
    expect(firstFreeSlot({ trip, events: [hotel, visit], durationMin: 90 })).toEqual({ day: '2027-01-08', minutes: 11 * 60 });
  });

  it('jour imposé : le premier créneau libre de ce jour-là', () => {
    const visit = ev('visite', 'activity', at('2027-01-10', 9), null);
    expect(firstFreeSlot({ trip, events: [visit], day: '2027-01-10' })).toEqual({ day: '2027-01-10', minutes: 10 * 60 });
  });

  it('le vol retour ne repousse pas le début du séjour', () => {
    const back = ev('retour', 'flight', at('2027-01-11', 9), at('2027-01-11', 11));
    expect(firstFreeSlot({ trip, events: [back] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('road trip : seulement les jours où l’on est sur place, l’après-midi du jour où l’on arrive', () => {
    const days = [{ day: '2027-01-10', from: TRAVEL_DAY_MINUTES }, { day: '2027-01-11' }];
    expect(firstFreeSlot({ trip, events: [], days })).toEqual({ day: '2027-01-10', minutes: 14 * 60 });
    const evening = ev('visite', 'activity', at('2027-01-10', 13), at('2027-01-10', 21, 30));
    expect(firstFreeSlot({ trip, events: [evening], days })).toEqual({ day: '2027-01-11', minutes: 9 * 60 });
    // Un jour demandé reste le jour demandé ; sans jour connu, tous se valent.
    expect(firstFreeSlot({ trip, events: [], days, day: '2027-01-09' })).toEqual({ day: '2027-01-09', minutes: 9 * 60 });
    expect(firstFreeSlot({ trip, events: [], days: [] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('voyage sans jour : rien', () => {
    expect(firstFreeSlot({ trip: { ...trip, endDate: '2027-01-01' }, events: [] })).toBeNull();
  });
});

describe('un transport dont on ne sait pas tout', () => {
  const PARIS = { latitude: 48.84, longitude: 2.37 };
  const LYON = { endLatitude: 45.76, endLongitude: 4.86 };
  const minutes = (event: SlotEvent) => {
    const span = shownSpan(event);
    return span && (span.end - span.start) / 60_000;
  };

  it('sans heure d’arrivée : le temps habituel entre les deux villes, sinon trois heures', () => {
    const train = ev('tgv', 'train', at('2027-01-08', 9), null);
    expect(minutes(train)).toBe(180);
    const known = minutes({ ...train, ...PARIS, ...LYON });
    expect(known).toBeGreaterThan(90);
    expect(known).toBeLessThan(180);
    expect(firstFreeSlot({ trip, events: [train] })).toEqual({ day: '2027-01-08', minutes: 13 * 60 });
  });

  it('dont on ne connaît que le jour : rien ce jour-là', () => {
    const flight: SlotEvent = { ...ev('vol', 'flight', at('2027-01-08', 0), null), startTimezone: trip.timezone, reminders: [] };
    expect(firstFreeSlot({ trip, events: [flight] })).toEqual({ day: '2027-01-09', minutes: 9 * 60 });
  });

  it('une voiture louée plusieurs jours ne prend pas les journées', () => {
    const rental = ev('location', 'car', at('2027-01-08', 9), at('2027-01-11', 18));
    expect(shownSpan(rental)).toBeNull();
    expect(firstFreeSlot({ trip, events: [rental] })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
    expect(firstFreeSlot({ trip, events: [ev('route', 'car', at('2027-01-08', 9), at('2027-01-08', 12))] })).toEqual({ day: '2027-01-08', minutes: 13 * 60 });
  });
});

describe('quand on est sur place', () => {
  const hours = (events: SlotEvent[], on = trip, begun = false) => {
    const { from, until } = onSite(on, events, begun);
    return [from, until].map((time) => time && new Date(time).toISOString());
  };

  it('une heure après l’arrivée, jusqu’à deux heures avant le départ', () => {
    const there = ev('aller', 'train', at('2027-01-08', 18), at('2027-01-08', 20, 35));
    const back = ev('retour', 'train', at('2027-01-11', 17), at('2027-01-11', 19));
    expect(hours([there, back])).toEqual([at('2027-01-08', 21, 35), at('2027-01-11', 15)]);
    expect(hours([there, back], trip, true)).toEqual([null, at('2027-01-11', 15)]);
    expect(hours([])).toEqual([null, null]);
  });

  it('une seule journée : le premier transport amène, le dernier ramène', () => {
    const day = { ...trip, endDate: trip.startDate };
    const there = ev('aller', 'train', at('2027-01-08', 8), at('2027-01-08', 9, 30));
    const back = ev('retour', 'train', at('2027-01-08', 19), at('2027-01-08', 20, 30));
    expect(hours([there, back], day)).toEqual([at('2027-01-08', 10, 30), at('2027-01-08', 17)]);
    expect(hours([there], day)).toEqual([at('2027-01-08', 10, 30), null]);
    expect(firstFreeSlot({ trip: day, events: [there, back] })).toEqual({ day: '2027-01-08', minutes: 10 * 60 + 30 });
  });
});

describe('une heure qui convient au lieu', () => {
  const lunch = [{ from: 12 * 60 + 30, to: 13 * 60 + 30 }, { from: 19 * 60 + 30, to: 20 * 60 + 30 }];

  it('le déjeuner ; déjà pris, le dîner du même jour', () => {
    const startsOn = () => lunch;
    // Le jour où l'on arrive, sans billet : pas avant 14 h, donc le dîner.
    expect(firstFreeSlot({ trip, events: [], startsOn })).toEqual({ day: '2027-01-08', minutes: 19 * 60 + 30 });
    expect(firstFreeSlot({ trip, events: [], startsOn, day: '2027-01-09' })).toEqual({ day: '2027-01-09', minutes: 12 * 60 + 30 });
    const table = ev('table', 'activity', at('2027-01-09', 12), at('2027-01-09', 15));
    expect(firstFreeSlot({ trip, events: [table], startsOn, day: '2027-01-09' })).toEqual({ day: '2027-01-09', minutes: 19 * 60 + 30 });
  });

  it('fermé ce jour-là : le jour d’après', () => {
    const startsOn = (day: string) => (day === '2027-01-08' || day === '2027-01-09' ? [] : [{ from: 600, to: 960 }]);
    expect(firstFreeSlot({ trip, events: [], startsOn })).toEqual({ day: '2027-01-10', minutes: 10 * 60 });
  });

  it('tout est pris : la première heure possible, l’écran dira ce qui tombe en même temps', () => {
    const all = ['2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11'].map((day) => ev(day, 'activity', at(day, 8), at(day, 19)));
    expect(firstFreeSlot({ trip, events: all, startsOn: () => [{ from: 600, to: 960 }] })).toEqual({ day: '2027-01-08', minutes: 14 * 60 });
  });
});

describe('pendant le voyage : ni jour ni heure déjà passés', () => {
  const now = Date.parse(at('2027-01-09', 15, 10));

  it('aujourd’hui, après l’heure qu’il est ; sinon demain', () => {
    expect(firstFreeSlot({ trip, events: [], now })).toEqual({ day: '2027-01-09', minutes: 15 * 60 + 30 });
    expect(firstFreeSlot({ trip, events: [], now, startsOn: () => [{ from: 600, to: 840 }] })).toEqual({ day: '2027-01-10', minutes: 10 * 60 });
  });

  it('ce soir, tout est fermé et c’est le dernier jour : la prochaine demi-heure', () => {
    const late = Date.parse(at('2027-01-11', 22, 40));
    expect(firstFreeSlot({ trip, events: [], now: late })).toEqual({ day: '2027-01-11', minutes: 23 * 60 });
  });

  it('un jour passé demandé reste ce jour ; un voyage fini se complète à tête reposée', () => {
    expect(firstFreeSlot({ trip, events: [], now, day: '2027-01-08' })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
    expect(firstFreeSlot({ trip, events: [], now: Date.parse(at('2027-02-01', 12)) })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });

  it('avant le départ, rien ne change', () => {
    expect(firstFreeSlot({ trip, events: [], now: Date.parse(at('2026-12-30', 12)) })).toEqual({ day: '2027-01-08', minutes: 9 * 60 });
  });
});

describe('ce qu’on peut encore choisir', () => {
  const days = ['2027-01-08', '2027-01-09', '2027-01-10'];
  const hours = [10 * 60, 15 * 60, 22 * 60];
  const on = (day: string, hour: number, minute = 0) => stillAhead(days, hours, Date.parse(at(day, hour, minute)), trip.timezone);

  it('avant le voyage : tout ; pendant : ni jour ni heure déjà passés', () => {
    expect(on('2027-01-02', 12).days).toEqual(days);
    const saturday = on('2027-01-09', 11, 40);
    expect(saturday.days).toEqual(['2027-01-09', '2027-01-10']);
    expect(saturday.slotsOn('2027-01-09')).toEqual([15 * 60, 22 * 60]);
    expect(saturday.slotsOn('2027-01-10')).toEqual(hours);
  });

  it('tard le soir, aujourd’hui n’est plus proposé ; voyage fini, tout se choisit encore', () => {
    expect(on('2027-01-09', 22, 30).days).toEqual(['2027-01-10']);
    expect(on('2027-01-10', 23).days).toEqual(days);
    expect(on('2027-02-01', 9).slotsOn('2027-01-08')).toEqual(hours);
  });

  it('la case touchée donne l’heure la plus proche où l’on y va', () => {
    const table = [{ from: 750, to: 810 }, { from: 1170, to: 1230 }];
    expect(askedStart(570, table)).toBe(750);
    expect(askedStart(1260, table)).toBe(1230);
    expect(askedStart(780, table)).toBe(780);
    // Horaires bancals (16:45) : toujours une demi-heure ronde. Fermé : l'heure demandée reste.
    expect(askedStart(1260, [{ from: 600, to: 1005 }])).toBe(990);
    expect(askedStart(570, [])).toBe(570);
  });
});
