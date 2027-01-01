import type { Stage, TrekStop } from '@/domain/trails';
import type { Trip } from '@/domain/types';

const mockLists: Record<string, unknown>[] = [];
const mockEvents: { tripId: string; input: Record<string, unknown>; actor: string }[] = [];
jest.mock('./checklists', () => ({ createChecklist: jest.fn(async (input: Record<string, unknown>) => void mockLists.push(input)) }));
jest.mock('./planning', () => ({ createPlanEvent: jest.fn(async (tripId: string, input: Record<string, unknown>, actor: string) => void mockEvents.push({ tripId, input, actor })) }));

import { prepareTrailTrip, setTrailDraft, trailDraftFor, trailTemplates, tripTypeOf, type TrailDraft } from './trailTrip';

import { getTemplate } from '@/domain/checklistTemplates';
import { makeTrip } from '@/domain/testing';

const stop = (name: string, latitude: number): TrekStop => ({ name, point: { latitude, longitude: 9 } }) as TrekStop;
const stages: Stage[] = ['B', 'C', 'D'].map((to, index) => ({ from: stop('ABC'[index]!, 42 + index), to: stop(to, 43 + index), km: 12, up: 900, down: 400, minutes: 330 }));
const plan: TrailDraft = { kind: 'trek', name: 'GR® 20', destination: 'Calenzana, France', startDate: '2027-06-10', stages, sleeping: 'inside' };
const trip = (days: number): Trip => makeTrip({ startDate: '2027-06-10', endDate: `2027-06-${9 + days}`, timezone: 'Europe/Paris' });

beforeEach(() => {
  mockLists.length = 0;
  mockEvents.length = 0;
  setTrailDraft(null);
});

test('le brouillon ne sert qu’au voyage de sa destination', () => {
  setTrailDraft(plan);
  expect(trailDraftFor('Calenzana, France')).toBe(plan);
  expect(trailDraftFor('Paris, France')).toBeNull();
});

test('chaque genre a sa valise et sa liste, et elles existent', () => {
  expect(tripTypeOf('trek')).toBe('trek');
  expect(tripTypeOf('nordic')).toBe('ski');
  expect(trailTemplates('trek', 'tent').packing).not.toBe(trailTemplates('trek', 'inside').packing);
  for (const kind of ['walk', 'trek', 'skitour', 'nordic'] as const)
    for (const sleeping of ['tent', 'inside'] as const) {
      for (const far of [false, true]) {
        const { packing, todo } = trailTemplates(kind, sleeping, far);
        expect(getTemplate(packing)?.kind).toBe('packing');
        if (todo) expect(getTemplate(todo)?.kind).toBe('todo');
      }
    }
  const labels = (far: boolean) => getTemplate(trailTemplates('trek', 'inside', far).packing)!.items.map(({ label }) => label).join(' ');
  expect(labels(true)).toContain('Passeport');
  expect(labels(true)).not.toMatch(/Vitale|européenne/);
});

test('une traversée : valise à soi, liste du groupe, une étape par jour à 8 h sur place', async () => {
  const { left } = await prepareTrailTrip(trip(3), plan, (stage) => `${stage.km} km`, 'me');
  expect(left).toBe(0);
  expect(mockLists.map((one) => one.kind)).toEqual(['packing', 'todo']);
  expect(mockLists[0]!.share).toBeUndefined();
  expect(mockLists[1]!.share).toEqual({ visibility: 'group', sharedWith: [] });
  expect(mockEvents.map((one) => one.input.title)).toEqual(['A → B', 'B → C', 'C → D']);
  expect(mockEvents.map((one) => one.input.startsAt)).toEqual(['2027-06-10T06:00:00.000Z', '2027-06-11T06:00:00.000Z', '2027-06-12T06:00:00.000Z']);
  expect(mockEvents[0]!.input.endsAt).toBe('2027-06-10T11:30:00.000Z');
  expect(mockEvents[0]!.actor).toBe('me');
});

test('un jour de repos : au programme, sans heure de fin', async () => {
  const camp = stop('Namche', 27);
  await prepareTrailTrip(trip(1), { ...plan, stages: [{ from: camp, to: camp, km: 0, up: 0, down: 0, minutes: 0 }] }, () => 'repos', 'me');
  expect(mockEvents[0]!.input).toMatchObject({ title: 'Repos à Namche', endsAt: undefined, notes: 'repos' });
});

test('des dates trop courtes : ce qui dépasse est compté, jamais posé après le retour', async () => {
  expect((await prepareTrailTrip(trip(2), plan, () => '', 'me')).left).toBe(1);
  expect(mockEvents).toHaveLength(2);
});
