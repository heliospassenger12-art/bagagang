import { firstPrepMemory, PREP_STEPS, prepCounts, prepMoment, prepProgress, type PrepCounts, type PrepInput } from './prepThread';
import type { Checklist, PlanEvent, Ticket, Trip, TripInterests } from './types';

const ME = 'essai-camille';
const LEA = 'essai-lea';
const share = { ownerId: ME, visibility: 'private', sharedWith: [], tripId: 'essai-voyage' } as const;
const trip = { id: 'essai-voyage', name: 'Essai Lisbonne', memberIds: [ME], createdBy: ME } as unknown as Trip;
const event = (patch: Partial<PlanEvent>) => ({ ...share, type: 'activity', title: 'Essai visite', reference: '', ticketId: null, ...patch }) as PlanEvent;
const ticket = (patch: Partial<Ticket> = {}) => ({ ...share, type: 'train', title: 'Essai billet', planEventId: null, ...patch }) as Ticket;
const list = (patch: Partial<Checklist> = {}) => ({ ...share, title: 'Essai valise', kind: 'packing', ...patch }) as Checklist;
const tastes = (patch: Partial<TripInterests> = {}) => ({ ...share, themes: [], wishes: [], ...patch }) as TripInterests;
const input = (patch: Partial<PrepInput> = {}): PrepInput => ({ trip, userId: ME, interests: [], events: [], tickets: [], checklists: [], ...patch });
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

  it('trajet importé sans fichier : Billets ; activité ou trajet sans numéro : Programme', () => {
    expect(prepCounts(input({ events: [event({ type: 'train', reference: 'ESSAI12' })] }))).toMatchObject({ tickets: 1, program: 0 });
    expect(prepCounts(input({ events: [event({}), event({ type: 'train' })] }))).toMatchObject({ tickets: 0, program: 2 });
  });

  it('logement : chez des proches, réservé ou en billet ; jamais compté deux fois ni dans une autre étape', () => {
    const only = { ...NONE, lodging: 1 };
    expect(prepCounts(input({ events: [event({ type: 'lodging', title: 'Essai chez Léa' })] }))).toEqual(only);
    expect(prepCounts(input({ events: [event({ type: 'lodging', reference: 'ESSAI34' })] }))).toEqual(only);
    expect(prepCounts(input({ tickets: [ticket({ type: 'hotel' })] }))).toEqual(only);
    const linked = { events: [event({ id: 'essai-hotel', type: 'lodging', ticketId: 'essai-bon' })], tickets: [ticket({ id: 'essai-bon', type: 'hotel', planEventId: 'essai-hotel' })] };
    expect(prepCounts(input(linked))).toEqual(only);
  });

  it('valises : une liste « à faire » ne compte pas', () => {
    expect(prepCounts(input({ checklists: [list({ kind: 'todo' })] })).bags).toBe(0);
    expect(prepCounts(input({ checklists: [list()] })).bags).toBe(1);
  });

  it('jamais d’indice sur ce qu’un autre garde privé, ni sur un autre voyage', () => {
    const duo = { ...trip, memberIds: [ME, LEA] };
    const rows = { events: [event({ ownerId: LEA })], tickets: [ticket({ ownerId: LEA })], checklists: [list({ ownerId: LEA }), list({ tripId: 'essai-autre' })] };
    expect(prepCounts(input({ trip: duo, ...rows }))).toMatchObject({ program: 0, tickets: 0, bags: 0 });
  });
});

describe('prepProgress', () => {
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

  it('fin atteinte par « Pas besoin » : le moment final vient sans nouvel autocollant', () => {
    const progress = prepProgress({ ...ALL, bags: 0 }, ['bags']);
    const memory = { skipped: ['bags' as const], celebrated: [...progress.done], readySeen: false };
    expect(prepMoment(progress, memory)).toEqual({ fresh: [], ready: true });
    expect(prepMoment(progress, { ...memory, readySeen: true })).toBeNull();
  });
});
