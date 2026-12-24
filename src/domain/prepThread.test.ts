import { firstPrepMemory, PREP_STEPS, prepCounts, prepMissing, prepMoment, prepProgress, type PrepCounts, type PrepInput } from './prepThread';
import type { Checklist, ChecklistItem, PlanEvent, Ticket, Trip, TripInterests } from './types';

const ME = 'essai-camille';
const LEA = 'essai-lea';
const share = { ownerId: ME, visibility: 'private', sharedWith: [], tripId: 'essai-voyage' } as const;
const trip = { id: 'essai-voyage', name: 'Essai Lisbonne', memberIds: [ME], createdBy: ME } as unknown as Trip;
const event = (patch: Partial<PlanEvent>) => ({ ...share, id: 'essai-etape', type: 'activity', title: 'Essai visite', location: '', endsAt: null, reference: '', ticketId: null, ...patch }) as PlanEvent;
const ticket = (patch: Partial<Ticket> = {}) => ({ ...share, id: 'essai-billet', type: 'train', title: 'Essai billet', planEventId: null, ...patch }) as Ticket;
const list = (patch: Partial<Checklist> = {}) => ({ ...share, id: 'essai-liste', title: 'Essai valise', kind: 'packing', ...patch }) as Checklist;
const tastes = (patch: Partial<TripInterests> = {}) => ({ ...share, themes: [], wishes: [], ...patch }) as TripInterests;
const input = (patch: Partial<PrepInput> = {}): PrepInput => ({ trip, userId: ME, interests: [], events: [], tickets: [], checklists: [], checklistItems: [], ...patch });
const line = (done: boolean, checklistId = 'essai-liste') => ({ checklistId, tripId: 'essai-voyage', label: 'Essai', done }) as ChecklistItem;
/** Hébergement complet : un lieu, un point, un dernier jour. */
const stay = (patch: Partial<PlanEvent> = {}) =>
  event({ id: 'essai-toit', type: 'lodging', title: 'Essai chez Léa', location: '5 rue de l’Essai', latitude: 48.58, longitude: 7.75, endsAt: '2027-05-16T09:00:00.000Z', ...patch });
const look = (patch: Partial<PrepInput>) => prepProgress(prepCounts(input(patch)), [], prepMissing(input(patch))).states;
const NONE: PrepCounts = { gang: 1, bags: 0, tickets: 0, lodging: 0, wishes: 0, program: 0 };
const ALL: PrepCounts = { gang: 2, bags: 1, tickets: 1, lodging: 1, wishes: 1, program: 1 };

it('six étapes, dans l’ordre du propriétaire', () => {
  expect(PREP_STEPS).toEqual(['gang', 'bags', 'tickets', 'lodging', 'wishes', 'program']);
});

describe('prepCounts : ce qui compte pour chaque étape', () => {
  it('voyage neuf, seul : rien n’est fait', () => {
    expect(prepCounts(input())).toEqual(NONE);
    expect(prepProgress(NONE, []).settled).toBe(0);
  });

  it('gang : le nombre dit dans « Qui vient ? » suffit, sans inviter personne', () => {
    expect(prepCounts(input({ people: 4 })).gang).toBe(4);
    expect(look({ people: 2 }).gang).toBe('done');
    expect(prepCounts(input({ people: 1, trip: { ...trip, memberIds: [ME, LEA] } })).gang).toBe(2);
  });

  it('gang : deux participants, ou une personne prévue', () => {
    expect(prepProgress(prepCounts(input({ trip: { ...trip, memberIds: [ME, LEA] } })), []).states.gang).toBe('done');
    const planned = { ...trip, plannedGuests: [{ id: 'essai-1', name: 'Essai Zoé' }] };
    expect(prepProgress(prepCounts(input({ trip: planned })), []).states.gang).toBe('done');
  });

  it('envies : les miennes seulement ; ni des thèmes seuls, ni un « pourquoi pas », ni un budget', () => {
    const wish = { placeId: 'essai-tour' } as unknown as TripInterests['wishes'][number];
    expect(prepCounts(input({ interests: [tastes({ wishes: [wish] })] })).wishes).toBe(1);
    expect(prepCounts(input({ interests: [tastes({ themes: ['food'] as never })] })).wishes).toBe(0);
    expect(prepCounts(input({ interests: [tastes({ maybes: [wish], budget: { minMinor: null, maxMinor: 5000 } })] })).wishes).toBe(0);
    expect(prepCounts(input({ interests: [tastes({ ownerId: LEA, visibility: 'group', wishes: [wish] })] })).wishes).toBe(0);
  });

  it('un billet et son événement comptent une fois, dans Billets et pas dans Programme', () => {
    const counts = prepCounts(input({ tickets: [ticket()], events: [event({ type: 'flight', ticketId: 'essai-billet' })] }));
    expect(counts).toMatchObject({ tickets: 1, program: 0 });
  });

  it('billets : du transport ; un trajet sans billet ni numéro ne fait que commencer l’étape', () => {
    expect(look({ tickets: [ticket()] }).tickets).toBe('done');
    expect(look({ events: [event({ type: 'train', reference: 'ESSAI12' })] })).toMatchObject({ tickets: 'done', program: 'todo' });
    expect(look({ events: [event({ type: 'flight', title: 'Essai vol' })] })).toMatchObject({ tickets: 'started', program: 'todo' });
    expect(prepMissing(input({ events: [event({ type: 'flight', title: 'Essai vol' })] })).tickets?.title).toBe('Essai vol');
  });

  it('un concert n’est pas un billet de transport : son événement compte au Programme', () => {
    const rows = { tickets: [ticket({ type: 'concert' })], events: [event({ ticketId: 'essai-billet' })] };
    expect(look(rows)).toMatchObject({ tickets: 'todo', program: 'done' });
  });

  it('logement : complet avec un lieu ET un dernier jour (sans point sur la carte) ; sinon commencé, et on sait ce qu’il manque', () => {
    expect(prepCounts(input({ events: [stay()] }))).toEqual({ ...NONE, lodging: 1 });
    // Le point sur la carte n'est plus demandé (24/12) : une adresse écrite suffit.
    expect(look({ events: [stay({ latitude: null, longitude: null })] }).lodging).toBe('done');
    const noPlace = { events: [stay({ location: ' ' })] };
    expect(look(noPlace).lodging).toBe('started');
    expect(prepMissing(input(noPlace)).lodging).toEqual({ eventId: 'essai-toit', parts: ['place'] });
    expect(prepMissing(input({ events: [stay({ location: ' ', latitude: null, longitude: null, endsAt: null })] })).lodging?.parts).toEqual(['place', 'end']);
    // Un bon d'hôtel seul ne dit pas où c'est.
    expect(look({ tickets: [ticket({ type: 'hotel' })] })).toMatchObject({ lodging: 'started', tickets: 'todo' });
    // On me renvoie vers MON hébergement, pas vers celui d'un autre.
    const duo = { trip: { ...trip, memberIds: [ME, LEA] }, events: [stay({ id: 'essai-lea', ownerId: LEA, visibility: 'group', location: '' }), stay({ location: '', latitude: null, longitude: null })] };
    expect(prepMissing(input(duo)).lodging?.eventId).toBe('essai-toit');
  });

  it('valises : commencée dès que la liste existe, faite quand tout est coché', () => {
    expect(look({ checklists: [list({ kind: 'todo' })] }).bags).toBe('todo');
    expect(look({ checklists: [list()] }).bags).toBe('started');
    const half = { checklists: [list()], checklistItems: [line(true), line(false), line(false, 'essai-autre-liste')] };
    expect(look(half).bags).toBe('started');
    expect(prepMissing(input(half)).bags).toEqual({ left: 1 });
    expect(look({ checklists: [list()], checklistItems: [line(true), line(true)] }).bags).toBe('done');
  });

  it('valises : un seul vêtement non coché, quelle que soit sa quantité, et ce n’est pas fait', () => {
    const baby = list({ id: 'essai-bebe', title: 'Essai bébé' });
    const counted = (done: boolean) => ({ ...line(done, 'essai-bebe'), quantity: 8 });
    // La valise d'adulte est finie, celle des bébés non.
    const rows = { checklists: [list(), baby], checklistItems: [line(true), counted(true), counted(false)] };
    expect(look(rows).bags).toBe('started');
    expect(look({ ...rows, checklistItems: [line(true), counted(true), counted(true)] }).bags).toBe('done');
  });

  it('valises : la liste partagée d’un autre ne bloque pas la mienne', () => {
    const rows = { trip: { ...trip, memberIds: [ME, LEA] }, checklists: [list(), list({ id: 'essai-lea', ownerId: LEA, visibility: 'group' })], checklistItems: [line(true), line(false, 'essai-lea')] };
    expect(look(rows).bags).toBe('done');
  });

  it('envies : les thèmes commencent l’étape, une envie la finit', () => {
    expect(look({ interests: [tastes({ themes: ['food'] as never })] }).wishes).toBe('started');
    expect(look({ interests: [tastes({ themes: ['food'] as never, wishes: [{ placeId: 'essai-tour' }] as never })] }).wishes).toBe('done');
  });

  it('jamais d’indice sur ce qu’un autre garde privé, ni sur un autre voyage', () => {
    const duo = { ...trip, memberIds: [ME, LEA] };
    const rows = { events: [event({ ownerId: LEA })], tickets: [ticket({ ownerId: LEA })], checklists: [list({ ownerId: LEA }), list({ tripId: 'essai-autre' })] };
    expect(prepCounts(input({ trip: duo, ...rows }))).toMatchObject({ program: 0, tickets: 0, bags: 0 });
  });
});

describe('prepProgress', () => {
  it('une étape commencée reste à finir ; une valise commencée laisse passer les autres', () => {
    const missing = { bags: { left: 3 }, lodging: { eventId: 'essai-toit', parts: ['point' as const] } };
    expect(prepProgress({ ...NONE, gang: 2, tickets: 1 }, [], missing)).toMatchObject({ settled: 2, current: 'lodging', states: { bags: 'started', lodging: 'started' } });
    expect(prepProgress({ ...ALL, bags: 0 }, [], missing).current).toBe('bags');
    expect(prepProgress(NONE, ['lodging'], missing).states.lodging).toBe('skipped');
  });

  it('« Pas besoin » passe à la suivante et compte dans « sur 6 »', () => {
    expect(prepProgress(NONE, ['gang'])).toMatchObject({ current: 'bags', settled: 1, done: [], skipped: ['gang'] });
  });

  it('faite l’emporte sur passée ; tout réglé : plus d’étape en cours', () => {
    const progress = prepProgress({ ...ALL, gang: 1 }, ['gang', 'bags']);
    expect(progress).toMatchObject({ current: null, settled: 6, skipped: ['gang'] });
    expect(progress.states.bags).toBe('done');
  });
});

describe('prepMoment : une seule fois par étape', () => {
  it('voyage existant : rien n’est fêté à la première ouverture, même complet', () => {
    for (const counts of [ALL, { ...ALL, bags: 0 }, NONE]) {
      const progress = prepProgress(counts, []);
      expect(prepMoment(progress, firstPrepMemory(progress))).toBeNull();
    }
  });

  it('étape finie : fêtée une fois, puis plus jamais, même défaite et refaite', () => {
    const memory = firstPrepMemory(prepProgress(NONE, []));
    const progress = prepProgress({ ...NONE, wishes: 3 }, []);
    expect(prepMoment(progress, memory)).toEqual({ fresh: ['wishes'], ready: false });
    expect(prepMoment(progress, { ...memory, celebrated: ['wishes'] })).toBeNull();
  });

  it('étape seulement commencée : pas d’autocollant ; déjà fêtée puis redevenue « commencée » : ni alarme, ni nouvelle fête', () => {
    const missing = { lodging: { eventId: 'essai-toit', parts: ['point' as const] } };
    const memory = firstPrepMemory(prepProgress(NONE, []));
    expect(prepMoment(prepProgress(NONE, [], missing), memory)).toBeNull();
    const before = { ...memory, celebrated: ['lodging' as const] };
    expect(prepMoment(prepProgress(NONE, [], missing), before)).toBeNull();
    expect(prepMoment(prepProgress({ ...NONE, lodging: 1 }, []), before)).toBeNull();
  });

  it('fin atteinte par « Pas besoin » : le moment final vient sans nouvel autocollant', () => {
    const progress = prepProgress({ ...ALL, bags: 0 }, ['bags']);
    const memory = { skipped: ['bags' as const], celebrated: [...progress.done], readySeen: false };
    expect(prepMoment(progress, memory)).toEqual({ fresh: [], ready: true });
    expect(prepMoment(progress, { ...memory, readySeen: true })).toBeNull();
  });
});
