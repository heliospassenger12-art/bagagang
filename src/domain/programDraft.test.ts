import {
  draftDays, collectDraftWishes, draftProgram, isEveningWish, momentStartMinutes, type DraftInput, type DraftWish, type GangLeg } from './programDraft';
import type { SlotEvent } from './freeSlot';
import { slotOf } from './places';
import type { DayWeather } from './weather';

const TZ = 'Europe/Rome';
const DAYS = ['2027-05-10', '2027-05-11', '2027-05-12'];

function wish(key: string, extra: Partial<DraftWish> = {}): DraftWish {
  return { key, title: key, votes: 1, outdoor: null, durationMin: 120, point: null, ...extra };
}

function weather(day: string, kind: DayWeather['kind'], rainChance: number): DayWeather {
  return { day, source: 'forecast', kind, code: 0, tMax: 20, tMin: 10, rainChance, rainMm: null };
}

/** « jour hh:mm » à l'heure du voyage. */
function at(iso: string): string {
  const { day, minutes } = slotOf(iso, TZ);
  return `${day} ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function placed(draft: ReturnType<typeof draftProgram>) {
  return draft.days.flatMap((day) =>
    day.slots.flatMap((slot) => (slot.kind === 'wish' ? [{ key: slot.wish.key, start: at(slot.startsAt), reason: slot.reason }] : [])),
  );
}

describe('brouillon de programme', () => {
  it('dehors le jour de beau temps, à l’abri le jour de pluie', () => {
    const draft = draftProgram({
      days: DAYS,
      timezone: TZ,
      events: [],
      weather: [weather(DAYS[0], 'rain', 90), weather(DAYS[1], 'sun', 0), weather(DAYS[2], 'rain', 80)],
      wishes: [wish('Kayak', { outdoor: true }), wish('Musée', { outdoor: false })],
    });
    expect(placed(draft)).toEqual([
      { key: 'Musée', start: '2027-05-10 09:30', reason: 'shelter' },
      { key: 'Kayak', start: '2027-05-11 09:30', reason: 'niceWeather' },
    ]);
  });

  it('les plus demandées d’abord ; repas réservés sans restaurant inventé', () => {
    const draft = draftProgram({
      days: [DAYS[0]],
      timezone: TZ,
      events: [],
      weather: [],
      wishes: [wish('B'), wish('A', { votes: 3 }), wish('C'), wish('D')],
    });
    // Une journée : matin (3 h) → 1 envie de 2 h ; après-midi (4 h 30) → 2, avec 30 min de trajet ; la 4e attend.
    expect(placed(draft).map((item) => [item.key, item.start])).toEqual([
      ['A', '2027-05-10 09:30'],
      ['B', '2027-05-10 14:00'],
      ['C', '2027-05-10 16:30'],
    ]);
    expect(draft.leftOver.map((item) => item.key)).toEqual(['D']);
    const meals = draft.days[0].slots.filter((slot) => slot.kind === 'meal').map((slot) => [slot.kind === 'meal' ? slot.meal : '', at(slot.startsAt)]);
    expect(meals).toEqual([
      ['lunch', '2027-05-10 12:30'],
      ['dinner', '2027-05-10 19:30'],
    ]);
  });

  it('regroupe les lieux proches le même jour', () => {
    const near = { latitude: 41.8902, longitude: 12.4922 };
    const nearToo = { latitude: 41.8925, longitude: 12.4853 };
    const far = { latitude: 41.9029, longitude: 12.4534 };
    const draft = draftProgram({
      days: DAYS.slice(0, 2),
      timezone: TZ,
      events: [],
      weather: [],
      wishes: [wish('Colisée', { votes: 3, point: near }), wish('Vatican', { votes: 2, point: far }), wish('Forum', { point: nearToo })],
    });
    const dayOf = (key: string) => placed(draft).find((item) => item.key === key)?.start.slice(0, 10);
    expect(dayOf('Forum')).toBe(dayOf('Colisée'));
    expect(dayOf('Vatican')).not.toBe(dayOf('Colisée'));
    expect(placed(draft).find((item) => item.key === 'Forum')?.reason).toBe('nearby');
  });

  it('pas trois visites un jour et rien le lendemain : la plus éloignée se décale', () => {
    const near = { latitude: 41.89, longitude: 12.49 };
    const wishes = [wish('A', { point: near }), wish('B', { point: near }), wish('C', { point: { latitude: 41.9, longitude: 12.49 } })];
    const draft = draftProgram({ days: DAYS.slice(0, 2), timezone: TZ, events: [], weather: [], wishes });
    expect(draft.days.map((day) => day.slots.flatMap((slot) => (slot.kind === 'wish' ? [slot.wish.key] : [])))).toEqual([['A', 'B'], ['C']]);
    // Dehors, on ne la décale pas vers la pluie.
    const rainy = draftProgram({
      days: DAYS.slice(0, 2),
      timezone: TZ,
      events: [],
      weather: [weather(DAYS[0], 'sun', 0), weather(DAYS[1], 'rain', 90)],
      wishes: wishes.map((item) => ({ ...item, outdoor: true })),
    });
    expect(rainy.days[1].slots.filter((slot) => slot.kind === 'wish')).toEqual([]);
  });

  it('respecte le programme existant, l’arrivée et le départ', () => {
    const draft = draftProgram({
      days: DAYS,
      timezone: TZ,
      events: [
        // Arrivée le premier jour à 15 h (+1 h de battement) ; visite déjà prévue le 2e matin ; départ le 3e à 13 h.
        { id: 'v1', type: 'flight', startsAt: '2027-05-10T11:00:00.000Z', endsAt: '2027-05-10T13:00:00.000Z' },
        { id: 'e1', type: 'activity', startsAt: '2027-05-11T07:00:00.000Z', endsAt: '2027-05-11T10:00:00.000Z' },
        { id: 'v2', type: 'flight', startsAt: '2027-05-12T11:00:00.000Z', endsAt: '2027-05-12T13:00:00.000Z' },
      ],
      weather: [],
      wishes: [wish('A', { votes: 4 }), wish('B', { votes: 3 }), wish('C', { votes: 2 }), wish('D')],
    });
    const starts = placed(draft).map((item) => item.start).sort();
    // Rien avant 16 h le 1er jour, rien sur la visite (9 h–12 h) le 2e ; le 3e, il faut finir à 11 h
    // (départ 13 h - 2 h) : 9 h 30 + 2 h ne tient pas.
    expect(starts).toEqual(['2027-05-10 16:00', '2027-05-11 14:00', '2027-05-11 16:30']);
    expect(draft.leftOver.map((item) => item.key)).toEqual(['D']);
  });

  it('concerts et bars le soir', () => {
    expect(isEveningWish('Voir un concert')).toBe(true);
    expect(isEveningWish('Bar à cocktails')).toBe(true);
    expect(isEveningWish('Barbecue')).toBe(false);
    const draft = draftProgram({ days: [DAYS[0]], timezone: TZ, events: [], weather: [], wishes: [wish('Concert de jazz')] });
    expect(placed(draft)[0].start).toBe('2027-05-10 21:00');
  });

  it('une envie « à table » remplit un repas (le dîner d’abord), sans prendre la place d’une visite', () => {
    const draft = draftProgram({
      days: DAYS.slice(0, 2),
      timezone: TZ,
      events: [],
      weather: [],
      wishes: [wish('Fruits de mer', { meal: true, votes: 2 }), wish('Pizza', { meal: true }), wish('Visite')],
    });
    expect(placed(draft).map((item) => item.key)).toEqual(['Visite']);
    const tables = draft.days.flatMap((day) =>
      day.slots.flatMap((slot) => (slot.kind === 'meal' && slot.wish ? [[slot.wish.key, slot.meal, at(slot.startsAt)]] : [])),
    );
    // Un repas « choisi » par jour au plus, avant d'en mettre deux le même jour.
    expect(tables).toEqual([
      ['Fruits de mer', 'dinner', '2027-05-10 19:30'],
      ['Pizza', 'dinner', '2027-05-11 19:30'],
    ]);
    expect(draft.days[0].slots.find((slot) => slot.kind === 'meal' && slot.meal === 'lunch')).toMatchObject({ wish: null });
  });

  it('plus d’envies « à table » que de repas : les autres attendent', () => {
    const draft = draftProgram({
      days: [DAYS[0]],
      timezone: TZ,
      events: [],
      weather: [],
      wishes: [wish('A', { meal: true }), wish('B', { meal: true }), wish('C', { meal: true })],
    });
    expect(draft.leftOver.map((item) => item.key)).toEqual(['C']);
  });

  it('un restaurant du catalogue ou « Manger une pizza » sont des envies à table', () => {
    const wishes = collectDraftWishes(
      [{ userId: 'me', themes: [], wishes: [{ placeId: 'r1', name: 'Roscioli', latitude: 41.89, longitude: 12.47, addedAt: '2027-01-01T00:00:00.000Z' }], ideas: [{ key: 'manger une pizza', title: 'Manger une pizza', outdoor: null, addedAt: '2027-01-01T00:00:00.000Z' }], shared: false }],
      [],
      () => ({ durationMin: 90, themes: ['localFood'], kind: 'restaurant' }),
    );
    expect(wishes.map((item) => item.meal)).toEqual([true, true]);
  });

  it('sans jour de voyage, toutes les envies restent à placer', () => {
    expect(draftProgram({ days: [], timezone: TZ, events: [], weather: [], wishes: [wish('A')] }).leftOver).toHaveLength(1);
  });
});

describe('envies à placer', () => {
  const AT = '2027-01-01T00:00:00.000Z';
  const colisee = { placeId: 'rome-colosseum', name: 'Colisée', latitude: 41.89, longitude: 12.49, addedAt: AT };
  const kayak = { key: 'kayak', title: 'Kayak', outdoor: true, addedAt: AT };

  it('une voix par personne ; durée et « dehors » tirés du catalogue ; déjà au programme = pas reproposé', () => {
    const wishes = collectDraftWishes(
      [
        { userId: 'me', themes: [], wishes: [colisee], ideas: [kayak, { key: 'concert', title: 'Concert', outdoor: false, addedAt: AT }], shared: false },
        { userId: 'lea', themes: [], wishes: [colisee], ideas: [kayak], shared: true },
      ],
      ['concert'],
      (id) => (id === 'rome-colosseum' ? { durationMin: 150, themes: ['monuments', 'history'] } : null),
    );
    expect(wishes).toEqual([
      { key: 'place:rome-colosseum', title: 'Colisée', votes: 2, musts: 0, maybes: 0, outdoor: null, durationMin: 150, point: { latitude: 41.89, longitude: 12.49 }, meal: false },
      { key: 'idea:kayak', title: 'Kayak', votes: 2, musts: 0, maybes: 0, outdoor: true, durationMin: null, point: null, meal: false },
    ]);
  });
});

describe('parcs de loisirs', () => {
  const AT = '2027-01-01T00:00:00.000Z';
  const place = (placeId: string) => ({ placeId, name: placeId, latitude: 48.87, longitude: 2.78, addedAt: AT });

  it('un parc d’attractions ou un zoo se passe dehors, un aquarium à l’abri', () => {
    const wishes = collectDraftWishes(
      [{ userId: 'me', themes: [], wishes: [place('parc'), place('zoo'), place('aquarium')], shared: false }],
      [],
      (id) => ({ durationMin: null, themes: ['funParks', 'family'], kind: id === 'parc' ? 'themePark' : id }),
    );
    expect(wishes.map((item) => item.outdoor)).toEqual([true, true, false]);
  });
});

describe('jours à organiser', () => {
  it('tout le voyage avant le départ, à partir de demain pendant, rien après', () => {
    expect(draftDays('2027-05-10', '2027-05-12', '2027-04-01')).toEqual(['2027-05-10', '2027-05-11', '2027-05-12']);
    expect(draftDays('2027-05-10', '2027-05-12', '2027-05-10')).toEqual(['2027-05-11', '2027-05-12']);
    expect(draftDays('2027-05-10', '2027-05-12', '2027-05-12')).toEqual([]);
  });
});

describe('arrivée et départ le même jour', () => {
  const tz = 'Europe/Paris';
  const wishes: DraftWish[] = [{ key: 'idea:musee', title: 'Musée', votes: 1, outdoor: false, durationMin: 90, point: null }];
  it('voyage d’un jour : aller à 7 h, retour à 20 h, la journée reste organisable', () => {
    const draft = draftProgram({
      days: ['2027-05-10'],
      timezone: tz,
      events: [
        { id: 'v1', type: 'flight', startsAt: '2027-05-10T05:00:00.000Z', endsAt: '2027-05-10T07:00:00.000Z' },
        { id: 'v2', type: 'flight', startsAt: '2027-05-10T18:00:00.000Z', endsAt: '2027-05-10T20:00:00.000Z' },
      ],
      weather: [],
      wishes,
      tripStart: '2027-05-10',
    });
    expect(draft.days[0].slots.length).toBeGreaterThan(0);
  });
  it('dernier jour pendant le voyage : le vol retour borne la fin, pas le début', () => {
    const draft = draftProgram({
      days: ['2027-05-17'],
      timezone: tz,
      events: [{ id: 'v2', type: 'flight', startsAt: '2027-05-17T18:00:00.000Z', endsAt: '2027-05-17T20:00:00.000Z' }],
      weather: [],
      wishes,
      tripStart: '2027-05-14',
    });
    const slots = draft.days[0].slots;
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => Date.parse(slot.endsAt) <= Date.parse('2027-05-17T16:00:00.000Z'))).toBe(true);
  });
});

describe('incontournables et « pourquoi pas »', () => {
  const colisee = { placeId: 'c', name: 'Colisée', latitude: 41.89, longitude: 12.49, addedAt: '2026-01-01T00:00:00.000Z' };
  const forum = { ...colisee, placeId: 'f', name: 'Forum' };
  const profile = (userId: string, wishes: (typeof colisee & { must?: boolean })[], maybes: (typeof colisee)[] = []) => ({ userId, themes: [], wishes, maybes, shared: true });

  it('un « pourquoi pas » seul ne crée pas d’envie ; il s’ajoute à une envie voulue par un autre', () => {
    expect(collectDraftWishes([profile('lea', [], [colisee])], [], () => null)).toEqual([]);
    const wishes = collectDraftWishes([profile('lea', [], [colisee]), profile('malik', [{ ...colisee, must: true }])], [], () => null);
    expect(wishes).toMatchObject([{ key: 'place:c', votes: 1, musts: 1, maybes: 1 }]);
  });

  it('un incontournable passe avant une envie plus demandée', () => {
    const wishes = collectDraftWishes(
      [profile('lea', [forum, { ...colisee, must: true }]), profile('malik', [forum]), profile('me', [forum])],
      [],
      () => null,
    );
    const draft = draftProgram({ days: [DAYS[0]], timezone: TZ, events: [], weather: [], wishes });
    const placed = draft.days[0].slots.filter((slot) => slot.kind === 'wish').map((slot) => (slot.kind === 'wish' ? slot.wish.title : ''));
    expect(placed[0]).toBe('Colisée');
  });
});

describe('cases vides de la proposition de séjour', () => {
  const base = { timezone: 'Europe/Paris', events: [], weather: [] };

  it('sans aucune envie : chaque journée propose matin, après-midi et soirée libres, et les deux repas', () => {
    const draft = draftProgram({ ...base, days: ['2027-06-10', '2027-06-11'], wishes: [] });
    for (const day of draft.days) {
      expect(day.free.map((free) => free.moment)).toEqual(['morning', 'afternoon', 'evening']);
      expect(day.slots.map((slot) => slot.kind)).toEqual(['meal', 'meal']);
    }
  });

  it('un moment occupé par une envie n’est plus proposé', () => {
    const wish = { key: 'louvre', title: 'Le Louvre', voters: 2 } as unknown as Parameters<typeof draftProgram>[0]['wishes'][number];
    const draft = draftProgram({ ...base, days: ['2027-06-10'], wishes: [wish] });
    const placed = draft.days[0].slots.find((slot) => slot.kind === 'wish');
    expect(placed).toBeDefined();
    expect(draft.days[0].free).toHaveLength(2);
    for (const free of draft.days[0].free) {
      expect(placed && placed.startsAt < free.endsAt && free.startsAt < placed.endsAt).toBe(false);
    }
  });

  it('une case où quelque chose est déjà au programme n’est jamais « libre », même s’il y reste une heure', () => {
    // Essai : un lieu ajouté le matin de 9 h 30 à 10 h 30 (il reste deux heures avant midi et demi).
    const event = { id: 'essai-1', type: 'activity' as const, startsAt: '2027-06-10T07:30:00.000Z', endsAt: '2027-06-10T08:30:00.000Z' };
    const draft = draftProgram({ ...base, events: [event], days: ['2027-06-10', '2027-06-11'], wishes: [] });
    expect(draft.days[0].free.map((free) => free.moment)).toEqual(['afternoon', 'evening']);
    expect(draft.days[0].planned).toEqual([{ id: 'essai-1', startsAt: event.startsAt, endsAt: event.endsAt }]);
    // Le lendemain n'est pas touché.
    expect(draft.days[1].free.map((free) => free.moment)).toEqual(['morning', 'afternoon', 'evening']);
    expect(draft.days[1].planned).toEqual([]);
  });

  it('un hébergement (fond) ne remplit aucune case ; un vol est montré à ses vraies heures', () => {
    const stay = { id: 'essai-nuit', type: 'lodging' as const, startsAt: '2027-06-10T13:00:00.000Z', endsAt: '2027-06-12T09:00:00.000Z' };
    const flight = { id: 'essai-vol', type: 'flight' as const, startsAt: '2027-06-11T19:00:00.000Z', endsAt: '2027-06-11T20:00:00.000Z' };
    const draft = draftProgram({ ...base, events: [stay, flight], days: ['2027-06-10', '2027-06-11'], wishes: [], tripStart: '2027-06-09' });
    expect(draft.days[0].planned).toEqual([]);
    expect(draft.days[0].free.map((free) => free.moment)).toEqual(['morning', 'afternoon', 'evening']);
    expect(draft.days[1].planned).toEqual([{ id: 'essai-vol', startsAt: flight.startsAt, endsAt: flight.endsAt }]);
    expect(draft.days[1].free.map((free) => free.moment)).not.toContain('evening');
  });

  it('début d’un moment : 9 h 30, 14 h, 21 h', () => {
    expect((['morning', 'lunch', 'afternoon', 'dinner', 'evening'] as const).map(momentStartMinutes)).toEqual([570, 750, 840, 1170, 1260]);
  });
});

describe('le jour où l’on voyage', () => {
  const tz = 'Europe/Paris';
  const weekend = ['2027-01-15', '2027-01-16', '2027-01-17'];
  /** Heure de Paris en janvier : UTC + 1. */
  const time = (day: number, hour: number, minute = 0) => new Date(Date.UTC(2027, 0, day, hour - 1, minute)).toISOString();
  const train = (id: string, day: number, from: [number, number?], to: [number, number?] | null): SlotEvent => ({ id, type: 'train', startsAt: time(day, ...from), endsAt: to && time(day, ...to) });
  const by = (who: string, leg: SlotEvent): GangLeg => ({ ...leg, who });
  const draftOf = (more: Partial<DraftInput>) =>
    draftProgram({ days: weekend, timezone: tz, events: [], weather: [], wishes: [wish('A', { votes: 4 }), wish('B', { votes: 3 }), wish('C', { votes: 2 }), wish('D')], ...more });
  const visits = (draft: ReturnType<typeof draftProgram>, index: number) => draft.days[index].slots.flatMap((slot) => (slot.kind === 'wish' ? [slot.startsAt] : []));
  const meals = (draft: ReturnType<typeof draftProgram>, index: number) => draft.days[index].slots.flatMap((slot) => (slot.kind === 'meal' ? [slot.meal] : []));
  const free = (draft: ReturnType<typeof draftProgram>, index: number) => draft.days[index].free.map(({ moment }) => moment);

  it('train qui arrive à 20 h 35 : ni visite, ni dîner, ni case vide avant', () => {
    const draft = draftOf({ events: [train('aller', 15, [18], [20, 35])] });
    expect(visits(draft, 0)).toEqual([]);
    expect(meals(draft, 0)).toEqual([]);
    // Le soir, il reste deux heures après l'arrivée : la case se propose, sans rien imposer.
    expect(free(draft, 0)).toEqual(['evening']);
    expect(visits(draft, 1).length).toBeGreaterThan(0);
  });

  it('à quatre, les visites attendent que plus de la moitié soit là ; mes cases vides, non', () => {
    const others = [by('lea', train('lea', 15, [18], [20, 35])), by('tom', train('tom', 15, [18], [20, 35]))];
    const draft = draftOf({ events: [train('aller', 15, [11], [13])], others, people: 4 });
    expect(visits(draft, 0)).toEqual([]);
    expect(free(draft, 0)).toEqual(['afternoon', 'evening']);
    expect(meals(draft, 0)).toEqual(['dinner']);
    // Un seul en retard : les trois autres commencent sans attendre.
    expect(visits(draftOf({ events: [train('aller', 15, [11], [13])], others: others.slice(0, 1), people: 4 }), 0)[0]).toBe(time(15, 14));
    // À deux, on s'attend.
    expect(visits(draftOf({ others: others.slice(0, 1), people: 2 }), 0)).toEqual([]);
  });

  it('le train d’un autre ne s’affiche pas dans ma journée', () => {
    const draft = draftOf({ others: [by('lea', train('lea', 15, [18], [20, 35]))], people: 2 });
    expect(draft.days.flatMap((day) => day.planned)).toEqual([]);
  });

  it('la moitié repart à midi : plus de visite l’après-midi', () => {
    const others = [by('lea', train('lea', 17, [12], [14])), by('tom', train('tom', 17, [12], [14]))];
    const draft = draftOf({ others, people: 4, wishes: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((key) => wish(key)) });
    for (const start of visits(draft, 2)) expect(Date.parse(start)).toBeLessThanOrEqual(Date.parse(time(17, 8)));
    expect(free(draft, 2)).toContain('afternoon');
  });

  it('sans aucun billet : visites à partir de 14 h le premier jour, ni dîner ni soirée le dernier', () => {
    const draft = draftOf({ travelDays: { first: true, last: true }, wishes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((key) => wish(key)) });
    expect(visits(draft, 0)[0]).toBe(time(15, 14));
    expect(free(draft, 0)).toContain('morning');
    expect(meals(draft, 2)).toEqual(['lunch']);
    expect(free(draft, 2)).not.toContain('evening');
    // Un aller simple n'a pas de dernier jour ; en pleine route, plus de premier jour non plus.
    expect(meals(draftOf({ travelDays: { first: true, last: false } }), 2)).toEqual(['lunch', 'dinner']);
    expect(visits(draftOf({ travelDays: { first: true, last: true }, tripStart: '2027-01-14' }), 0)[0]).toBe(time(15, 9, 30));
  });

  it('le billet passe avant ces habitudes', () => {
    const early = draftOf({ events: [train('aller', 15, [6], [8])], travelDays: { first: true, last: true } });
    expect(visits(early, 0)[0]).toBe(time(15, 9, 30));
    const late = draftOf({ events: [train('retour', 17, [23], [23, 50])], travelDays: { first: true, last: true } });
    expect(meals(late, 2)).toEqual(['lunch', 'dinner']);
  });

  it('une arrivée écrite nulle part ne se montre pas ; un vol dont on ne sait que le jour non plus', () => {
    const flight: SlotEvent = { id: 'vol', type: 'flight', startsAt: time(16, 0), endsAt: null, startTimezone: tz, reminders: [] };
    const draft = draftOf({ events: [train('aller', 15, [9], null), flight] });
    expect(draft.days[0].planned).toMatchObject([{ id: 'aller', startsAt: time(15, 9), open: true }]);
    expect(draft.days[1].planned).toMatchObject([{ id: 'vol', untimed: true }]);
    expect(draft.days[1].slots).toEqual([]);
  });
});
