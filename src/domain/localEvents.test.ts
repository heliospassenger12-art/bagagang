import {
  eventsRequest,
  eventsSearchQuery,
  matchingWish,
  officialEventUrl,
  sanitizeEvents,
  toFixedEvent,
  type LocalEvent,
} from './localEvents';
import { slotOf } from './places';
import { draftProgram, type DraftWish } from './programDraft';

const TZ = 'Europe/Rome';
const DAYS = ['2027-05-10', '2027-05-11', '2027-05-12'];

function wish(key: string, extra: Partial<DraftWish> = {}): DraftWish {
  return { key, title: key.replace(/^idea:/, ''), votes: 1, outdoor: null, durationMin: 120, point: null, ...extra };
}

function event(extra: Partial<LocalEvent> = {}): LocalEvent {
  return {
    id: 'e1',
    title: 'Coldplay – Music of the Spheres',
    day: DAYS[1],
    time: '20:00',
    startsAt: null,
    venue: 'Stadio Olimpico',
    point: { latitude: 41.93, longitude: 12.45 },
    url: 'https://www.ticketmaster.it/event/123',
    category: 'music',
    ...extra,
  };
}

function hhmm(iso: string): string {
  const { day, minutes } = slotOf(iso, TZ);
  return `${day} ${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

describe('événements locaux : ce qui part', () => {
  it('seulement un point arrondi (≈ 1 km) et les dates', () => {
    expect(eventsRequest('t1', { latitude: 41.902782, longitude: 12.496366 }, DAYS)).toEqual({
      tripId: 't1',
      latitude: 41.9,
      longitude: 12.5,
      startDate: '2027-05-10',
      endDate: '2027-05-12',
    });
    expect(eventsRequest('t1', null, DAYS)).toBeNull();
    expect(eventsRequest('t1', { latitude: 41.9, longitude: 12.5 }, [])).toBeNull();
  });

  it('recherche web neutre : la ville et le mois', () => {
    expect(eventsSearchQuery(' Rome, Italie ', 'mai 2027')).toBe('événements concerts expositions Rome, Italie mai 2027');
  });
});

describe('événements locaux : rien d’inventé', () => {
  it('lien officiel obligatoire, toujours en https', () => {
    expect(officialEventUrl('http://www.ticketmaster.com/event/0E0050681F51BA4C')).toBe('https://www.ticketmaster.com/event/0E0050681F51BA4C');
    expect(officialEventUrl('https://www.ticketmaster.co.uk/x')).toBe('https://www.ticketmaster.co.uk/x');
    expect(officialEventUrl('https://www.livenation.fr/x')).toBe('https://www.livenation.fr/x');
    expect(officialEventUrl('https://ticketmaster.evil.com/x')).toBeNull();
    expect(officialEventUrl('https://evil.com/?ticketmaster.com')).toBeNull();
    expect(officialEventUrl('javascript:alert(1)')).toBeNull();
    expect(officialEventUrl('https://user:pw@www.ticketmaster.fr/x')).toBeNull();
    expect(officialEventUrl(42)).toBeNull();
    // Domaines qui ressemblent sans être officiels.
    expect(officialEventUrl('https://ticketmaster.xyz/x')).toBeNull();
    expect(officialEventUrl('https://www.ticketmaster.com.ru/x')).toBeNull();
    expect(officialEventUrl('https://livenation.top/x')).toBeNull();
  });

  it('l’heure exacte de la source prime sur le fuseau du voyage (concert à New York, voyage réglé sur Paris)', () => {
    const [kept] = sanitizeEvents(
      { events: [{ id: 'ny', title: 'Jazz', day: '2027-05-11', time: '20:00', startsAt: '2027-05-12T00:00:00Z', url: 'https://www.ticketmaster.com/e', category: 'music' }] },
      DAYS,
    );
    expect(kept.startsAt).toBe('2027-05-12T00:00:00.000Z');
    expect(toFixedEvent(kept, 'Europe/Paris', null)?.startsAt).toBe('2027-05-12T00:00:00.000Z');
    // Sans heure annoncée, l'instant est ignoré : rien n'est placé.
    const [noTime] = sanitizeEvents(
      { events: [{ id: 'x', title: 'Jazz', day: '2027-05-11', time: null, startsAt: '2027-05-12T00:00:00Z', url: 'https://www.ticketmaster.com/e', category: 'music' }] },
      DAYS,
    );
    expect(noTime.startsAt).toBeNull();
    expect(toFixedEvent(noTime, 'Europe/Paris', null)).toBeNull();
  });

  it('quelques événements par jour, pour couvrir tout le séjour', () => {
    const many = Array.from({ length: 80 }, (_, index) => ({
      id: `a${index}`,
      title: `Concert ${index}`,
      day: index < 70 ? DAYS[0] : DAYS[2],
      time: '20:00',
      url: 'https://www.ticketmaster.it/e',
      category: 'music',
    }));
    const kept = sanitizeEvents({ events: many }, DAYS);
    expect(kept.filter((item) => item.day === DAYS[0])).toHaveLength(20);
    expect(kept.filter((item) => item.day === DAYS[2])).toHaveLength(10);
  });

  it('garde les événements complets du séjour, sans doublon, triés', () => {
    const data = {
      events: [
        { id: 'b', title: 'Opéra  Tosca', day: DAYS[2], time: '19:30', venue: 'Teatro', latitude: '41.9', longitude: '12.49', url: 'https://www.ticketmaster.it/b', category: 'arts' },
        { id: 'a', title: 'Roma – Lazio', day: DAYS[0], time: '18:00', venue: 'Olimpico', url: 'https://www.ticketmaster.it/a', category: 'sports' },
        { id: 'a2', title: 'Roma - Lazio', day: DAYS[0], time: '18:00', url: 'https://www.ticketmaster.it/a2', category: 'sports' },
        { id: 'c', title: 'Hors séjour', day: '2027-06-01', time: '20:00', url: 'https://www.ticketmaster.it/c' },
        { id: 'd', title: 'Sans lien', day: DAYS[1], time: '20:00', url: 'https://ailleurs.com/d' },
        { id: 'e', title: 'Heure bizarre', day: DAYS[1], time: '25:99', url: 'https://www.ticketmaster.it/e', category: 'inconnue' },
        { title: 'Sans id', day: DAYS[1], url: 'https://www.ticketmaster.it/f' },
        'pas un objet',
      ],
    };
    const result = sanitizeEvents(data, DAYS);
    expect(result.map((item) => [item.id, item.title, item.time, item.category])).toEqual([
      ['a', 'Roma – Lazio', '18:00', 'sports'],
      ['e', 'Heure bizarre', null, 'other'],
      ['b', 'Opéra Tosca', '19:30', 'arts'],
    ]);
    expect(result[2].point).toEqual({ latitude: 41.9, longitude: 12.49 });
    expect(result[0].point).toBeNull();
    expect(sanitizeEvents(null, DAYS)).toEqual([]);
    expect(sanitizeEvents({ events: 'non' }, DAYS)).toEqual([]);
  });
});

describe('événements locaux : envies et programme', () => {
  it('relie un événement à l’envie qu’il réalise (famille ou nom), jamais une envie à table', () => {
    const wishes = [wish('idea:Fruits de mer', { meal: true }), wish('idea:Concert'), wish('idea:Match de foot')];
    expect(matchingWish(event(), wishes)?.key).toBe('idea:Concert');
    expect(matchingWish(event({ category: 'sports', title: 'AS Roma – Lazio' }), wishes)?.key).toBe('idea:Match de foot');
    expect(matchingWish(event({ category: 'other', title: 'Coldplay' }), [wish('idea:Voir Coldplay')])?.key).toBe('idea:Voir Coldplay');
    expect(matchingWish(event({ category: 'other', title: 'Salon du vin' }), wishes)).toBeNull();
  });

  it('sans heure annoncée, pas de créneau deviné', () => {
    expect(toFixedEvent(event({ time: null }), TZ, null)).toBeNull();
    const fixed = toFixedEvent(event(), TZ, 'idea:Concert');
    expect(fixed && [hhmm(fixed.startsAt), hhmm(fixed.endsAt), fixed.key, fixed.wishKey]).toEqual([
      '2027-05-11 20:00',
      '2027-05-11 22:30',
      'event:e1',
      'idea:Concert',
    ]);
  });

  it('un événement choisi passe à son heure, remplace son envie et libère le reste de la soirée', () => {
    const fixed = toFixedEvent(event(), TZ, 'idea:Concert');
    const draft = draftProgram({
      days: DAYS,
      timezone: TZ,
      events: [],
      weather: [],
      wishes: [wish('idea:Concert'), wish('idea:Musée')],
      fixed: fixed ? [fixed] : [],
    });
    const slots = draft.days.flatMap((day) => day.slots);
    const eventSlots = slots.filter((slot) => slot.kind === 'event');
    expect(eventSlots.map((slot) => hhmm(slot.startsAt))).toEqual(['2027-05-11 20:00']);
    // L'envie « Concert » n'est pas placée une seconde fois.
    expect(slots.some((slot) => slot.kind === 'wish' && slot.wish.key === 'idea:Concert')).toBe(false);
    // Le dîner de ce soir-là (19 h 30 – 21 h) laisse la place au concert.
    expect(slots.some((slot) => slot.kind === 'meal' && slot.day === DAYS[1] && slot.meal === 'dinner')).toBe(false);
    expect(draft.clashes).toEqual([]);
  });

  it('sur un événement déjà prévu, ou hors des jours organisés : rendu dans « Déjà pris »', () => {
    const fixed = toFixedEvent(event(), TZ, 'idea:Concert');
    const late = toFixedEvent(event({ id: 'e2', day: '2027-05-20' }), TZ, null);
    const draft = draftProgram({
      days: DAYS,
      timezone: TZ,
      events: [{ id: 'x', type: 'activity', startsAt: '2027-05-11T18:30:00.000Z', endsAt: '2027-05-11T19:30:00.000Z' }],
      weather: [],
      wishes: [wish('idea:Concert')],
      fixed: [fixed, late].filter((item) => item !== null),
    });
    expect(draft.clashes.map((item) => item.key)).toEqual(['event:e1', 'event:e2']);
    // L'envie n'étant pas réalisée, elle reste à placer normalement.
    expect(draft.days.flatMap((day) => day.slots).some((slot) => slot.kind === 'wish' && slot.wish.key === 'idea:Concert')).toBe(true);
  });
});
