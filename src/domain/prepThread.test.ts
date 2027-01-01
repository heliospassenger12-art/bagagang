import { firstPrepMemory, PREP_STEPS, prepCounts, prepMissing, prepMoment, prepProgress, prepShown, type PrepCounts, type PrepInput } from './prepThread';
import type { Checklist, ChecklistItem, PlanEvent, Ticket, Trip, TripInterests } from './types';

const ME = 'essai-camille';
const LEA = 'essai-lea';
const share = { ownerId: ME, visibility: 'private', sharedWith: [], tripId: 'essai-voyage' } as const;
const trip = { id: 'essai-voyage', name: 'Essai Lisbonne', memberIds: [ME], createdBy: ME, startDate: '2027-05-14', endDate: '2027-05-16' } as unknown as Trip;
const event = (patch: Partial<PlanEvent>) =>
  ({ ...share, id: 'essai-etape', type: 'activity', title: 'Essai visite', location: '', startsAt: '2027-05-14T13:00:00.000Z', startTimezone: 'Europe/Lisbon', endsAt: null, reference: '', ticketId: null, ...patch }) as PlanEvent;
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
  expect(PREP_STEPS).toEqual(['gang', 'tickets', 'lodging', 'wishes', 'program', 'bags']);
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

  it('billets : en voiture, l’étape est faite sans billet', () => {
    expect(look({ byCar: true }).tickets).toBe('done');
    expect(prepCounts(input({ byCar: true }))).toEqual({ ...NONE, tickets: 1, byCar: true });
    // Une voiture au programme (louée sur place, peut-être) ne dit pas comment on y va.
    expect(look({ events: [event({ type: 'car', title: 'Essai route' })] }).tickets).toBe('todo');
    // Un vrai billet l'emporte.
    expect(prepCounts(input({ byCar: true, tickets: [ticket(), ticket({ id: 'essai-retour' })] }))).toEqual({ ...NONE, tickets: 2 });
  });

  it('un concert n’est pas un billet de transport : son événement compte au Programme', () => {
    const rows = { tickets: [ticket({ type: 'concert' })], events: [event({ ticketId: 'essai-billet' })] };
    expect(look(rows)).toMatchObject({ tickets: 'todo', program: 'done' });
  });

  it('logement : complet avec un dernier jour, adresse ou non ; un bon de réservation suffit aussi', () => {
    expect(prepCounts(input({ events: [stay()] }))).toEqual({ ...NONE, lodging: 1 });
    expect(look({ events: [stay({ location: ' ', latitude: null, longitude: null })] }).lodging).toBe('done');
    const noEnd = { events: [stay({ endsAt: null })] };
    expect(look(noEnd).lodging).toBe('started');
    expect(prepMissing(input(noEnd)).lodging).toEqual({ eventId: 'essai-toit' });
    expect(look({ tickets: [ticket({ type: 'hotel' })] })).toMatchObject({ lodging: 'done', tickets: 'todo' });
    // On me renvoie vers MON hébergement, pas vers celui d'un autre.
    const duo = { trip: { ...trip, memberIds: [ME, LEA] }, events: [stay({ id: 'essai-lea', ownerId: LEA, visibility: 'group', endsAt: null }), stay({ endsAt: null })] };
    expect(prepMissing(input(duo)).lodging).toEqual({ eventId: 'essai-toit' });
  });

  it('logement : une partie des nuits ne fait que commencer l’étape, et le fil dit lesquelles manquent', () => {
    const long = { ...trip, endDate: '2027-05-23' };
    expect(look({ trip: long, events: [stay()] }).lodging).toBe('started');
    expect(prepMissing(input({ trip: long, events: [stay()] })).lodging).toEqual({ from: '2027-05-16', nights: 7 });
    const rest = stay({ id: 'essai-suite', startsAt: '2027-05-16T13:00:00.000Z', endsAt: '2027-05-23T09:00:00.000Z' });
    expect(prepCounts(input({ trip: long, events: [stay(), rest] })).lodging).toBe(2);
    // Le toit partagé par une autre personne du gang compte ; celui qu'elle garde pour elle, non.
    const gang = { ...long, memberIds: [ME, LEA] };
    expect(look({ trip: gang, events: [stay(), { ...rest, ownerId: LEA, visibility: 'group' }] }).lodging).toBe('done');
    expect(look({ trip: gang, events: [stay(), { ...rest, ownerId: LEA }] }).lodging).toBe('started');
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
  it('une étape commencée reste à finir ; les valises viennent en dernier', () => {
    const missing = { bags: { left: 3 }, lodging: { eventId: 'essai-toit' } };
    expect(prepProgress({ ...NONE, gang: 2, tickets: 1 }, [], missing)).toMatchObject({ settled: 2, current: 'lodging', states: { bags: 'started', lodging: 'started' } });
    expect(prepProgress({ ...ALL, bags: 0 }, [], missing).current).toBe('bags');
    expect(prepProgress(NONE, ['lodging'], missing).states.lodging).toBe('skipped');
  });

  it('« Pas besoin » passe à la suivante et compte dans « sur 6 »', () => {
    expect(prepProgress(NONE, ['gang'])).toMatchObject({ current: 'tickets', settled: 1, done: [], skipped: ['gang'] });
  });

  it('faite l’emporte sur passée ; tout réglé : plus d’étape en cours', () => {
    const progress = prepProgress({ ...ALL, gang: 1 }, ['gang', 'bags']);
    expect(progress).toMatchObject({ current: null, settled: 6, skipped: ['gang'] });
    expect(progress.states.bags).toBe('done');
  });
});

describe('prepMoment : une seule fête, à la fin', () => {
  it('voyage existant : rien n’est fêté à la première ouverture, même complet', () => {
    for (const counts of [ALL, { ...ALL, bags: 0 }, NONE]) {
      const progress = prepProgress(counts, []);
      expect(prepMoment(progress, firstPrepMemory(progress))).toBeNull();
    }
  });

  it('une étape finie n’interrompt rien', () => {
    const memory = firstPrepMemory(prepProgress(NONE, []));
    expect(prepMoment(prepProgress({ ...NONE, wishes: 3 }, []), memory)).toBeNull();
    expect(prepMoment(prepProgress({ ...ALL, bags: 0 }, []), memory)).toBeNull();
  });

  it('les six étapes faites : tous les autocollants, une seule fois', () => {
    const memory = firstPrepMemory(prepProgress(NONE, []));
    const progress = prepProgress(ALL, []);
    expect(prepMoment(progress, memory)).toEqual({ fresh: progress.done, ready: true });
    expect(prepMoment(progress, { ...memory, readySeen: true })).toBeNull();
  });

  it('fin atteinte par « Pas besoin » : la fête vient aussi, avec les étapes faites', () => {
    const progress = prepProgress({ ...ALL, bags: 0 }, ['bags']);
    const memory = { skipped: ['bags' as const], celebrated: [], readySeen: false };
    expect(prepMoment(progress, memory)).toEqual({ fresh: progress.done, ready: true });
    expect(progress.done).not.toContain('bags');
  });
});

it('le fil reste tant qu’il manque une étape, même si le voyage a commencé ; jamais une fois rentré', () => {
  const left = prepProgress({ ...ALL, bags: 0 }, []);
  const settled = prepProgress(ALL, []);
  expect([prepShown('upcoming', left), prepShown('upcoming', settled)]).toEqual([true, true]);
  expect([prepShown('ongoing', left), prepShown('ongoing', settled)]).toEqual([true, false]);
  expect([prepShown('past', left), prepShown('past', settled)]).toEqual([false, false]);
});
