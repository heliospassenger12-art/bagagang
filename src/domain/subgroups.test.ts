import { GROUP, PRIVATE } from './permissions';
import {
  attendanceFields,
  attendanceOf,
  attendeesOf,
  canSeeSubgroup,
  concurrentIds,
  filterProgram,
  hiddenAttendees,
  isAttending,
  isBackgroundEvent,
  matchingSubgroup,
  namesOthers,
  newStepFor,
  nextSubgroupColor,
  parallelBlocks,
  PROGRAM_ALL,
  PROGRAM_MINE,
  sameProgram,
  sameSubgroupName,
  visibleSubgroups,
  widenShareFor,
} from './subgroups';
import { makeEvent, makeTrip } from './testing';
import type { PlanEvent, Subgroup } from './types';

const trip = makeTrip({ memberIds: ['me', 'lea', 'malik', 'chloe'] });

function group(id: string, memberIds: string[], overrides: Partial<Subgroup> = {}): Subgroup {
  return { id, createdAt: 'x', updatedAt: 'x', tripId: trip.id, name: id, memberIds, color: 'coral', createdBy: 'me', ...overrides };
}

const boys = group('boys', ['malik', 'me']);
const girls = group('girls', ['lea', 'chloe']);
const groups = [boys, girls];

function event(overrides: Partial<PlanEvent>): PlanEvent {
  return makeEvent({ type: 'activity', endsAt: '2027-05-13T13:00:00.000Z', ...overrides });
}

describe('visibilité des sous-groupes', () => {
  it('seuls le créateur et les membres le voient', () => {
    const surprise = group('surprise', ['malik', 'chloe'], { createdBy: 'me' });
    expect(canSeeSubgroup(surprise, 'me')).toBe(true);
    expect(canSeeSubgroup(surprise, 'malik')).toBe(true);
    expect(canSeeSubgroup(surprise, 'lea')).toBe(false);
    expect(visibleSubgroups([surprise, girls], 'lea').map((g) => g.id)).toEqual(['girls']);
  });

  it('sous-groupe invisible : la copie des membres dit qui y va, sans le sous-groupe', () => {
    const fields = attendanceFields({ mode: 'subgroup', subgroupId: 'boys', memberIds: ['malik', 'me'] });
    const escape = event({ visibility: 'group', ...fields });
    expect(attendeesOf(escape, trip, [])).toEqual(['malik', 'me']);
    expect(matchingSubgroup(escape, trip, [])).toBeNull();
    // Sous-groupe effacé côté serveur (`on delete set null`) : la copie reste.
    expect(attendanceOf({ attendeeMode: 'subgroup', attendeeSubgroupId: null, attendeeIds: ['lea'] })).toEqual({
      mode: 'people',
      userIds: ['lea'],
    });
  });
});

describe('« Qui y va ? »', () => {
  it('ancien événement (sans réglage) : tous ceux qui le voient', () => {
    expect(attendeesOf(event({ visibility: 'group' }), trip, groups).sort()).toEqual(['chloe', 'lea', 'malik', 'me']);
    expect(attendeesOf(event({ visibility: 'private' }), trip, groups)).toEqual(['me']);
    expect(attendanceOf(event({}))).toBeNull();
  });

  it('tout le groupe, un sous-groupe, des personnes', () => {
    const shared = { visibility: 'group' as const };
    expect(attendeesOf(event({ ...shared, ...attendanceFields({ mode: 'all' }) }), trip, groups)).toHaveLength(4);
    expect(attendeesOf(event({ ...shared, ...attendanceFields({ mode: 'subgroup', subgroupId: 'girls' }) }), trip, groups)).toEqual([
      'lea',
      'chloe',
    ]);
    expect(attendeesOf(event({ ...shared, ...attendanceFields({ mode: 'people', userIds: ['lea', 'lea'] }) }), trip, groups)).toEqual([
      'lea',
    ]);
  });

  it('un sous-groupe disparu ou une liste vide reviennent à l’auteur', () => {
    const shared = { visibility: 'group' as const };
    expect(attendeesOf(event({ ...shared, attendeeMode: 'subgroup', attendeeSubgroupId: 'zut' }), trip, groups)).toEqual(['me']);
    expect(attendeesOf(event({ ...shared, attendeeMode: 'people', attendeeIds: [] }), trip, groups)).toEqual(['me']);
  });

  it('une personne retirée du voyage ne va plus nulle part', () => {
    const smaller = makeTrip({ memberIds: ['me', 'lea', 'chloe'] });
    const escape = event({ visibility: 'group', ...attendanceFields({ mode: 'subgroup', subgroupId: 'boys' }) });
    expect(attendeesOf(escape, smaller, groups)).toEqual(['me']);
  });

  it('confidentialité : un événement privé reste privé, même avec des participants inscrits', () => {
    const secret = event({ visibility: 'private', ...attendanceFields({ mode: 'people', userIds: ['me', 'lea'] }) });
    expect(attendeesOf(secret, trip, groups)).toEqual(['me']);
    expect(isAttending(secret, 'lea', trip, groups)).toBe(false);
    expect(hiddenAttendees({ mode: 'people', userIds: ['me', 'lea'] }, secret, trip, groups)).toEqual(['lea']);
  });

  it('élargit le partage juste ce qu’il faut', () => {
    const priv = { visibility: 'private' as const, sharedWith: [] };
    expect(widenShareFor(priv, 'me', { mode: 'people', userIds: ['me', 'lea'] }, trip, groups)).toEqual({
      visibility: 'custom',
      sharedWith: ['lea'],
    });
    expect(widenShareFor({ visibility: 'custom', sharedWith: ['chloe'] }, 'me', { mode: 'subgroup', subgroupId: 'boys' }, trip, groups)).toEqual({
      visibility: 'custom',
      sharedWith: ['chloe', 'malik'],
    });
    expect(widenShareFor(priv, 'me', { mode: 'all' }, trip, groups)).toEqual({ visibility: 'group', sharedWith: [] });
    // Déjà suffisant : rien ne change.
    expect(widenShareFor({ visibility: 'group', sharedWith: [] }, 'me', { mode: 'all' }, trip, groups)).toEqual({
      visibility: 'group',
      sharedWith: [],
    });
  });
});

describe('programmes', () => {
  const common = event({ id: 'common', visibility: 'group' });
  const escape = event({ id: 'escape', visibility: 'group', ...attendanceFields({ mode: 'subgroup', subgroupId: 'boys' }) });
  const market = event({ id: 'market', visibility: 'group', ownerId: 'lea', ...attendanceFields({ mode: 'subgroup', subgroupId: 'girls' }) });
  const all = [common, escape, market];
  const ids = (list: PlanEvent[]) => list.map((item) => item.id);

  it('Mon programme, Tout le groupe, un sous-groupe', () => {
    expect(ids(filterProgram(all, PROGRAM_ALL, 'me', trip, groups))).toEqual(['common', 'escape', 'market']);
    expect(ids(filterProgram(all, PROGRAM_MINE, 'me', trip, groups))).toEqual(['common', 'escape']);
    expect(ids(filterProgram(all, PROGRAM_MINE, 'lea', trip, groups))).toEqual(['common', 'market']);
    expect(ids(filterProgram(all, { kind: 'subgroup', subgroupId: 'girls' }, 'me', trip, groups))).toEqual(['common', 'market']);
    // Sous-groupe supprimé entre-temps : on montre tout.
    expect(ids(filterProgram(all, { kind: 'subgroup', subgroupId: 'zut' }, 'me', trip, groups))).toHaveLength(3);
  });

  it('compare deux filtres', () => {
    expect(sameProgram(PROGRAM_ALL, { kind: 'all' })).toBe(true);
    expect(sameProgram({ kind: 'subgroup', subgroupId: 'a' }, { kind: 'subgroup', subgroupId: 'b' })).toBe(false);
  });

  it('retrouve le sous-groupe qui correspond aux participants', () => {
    expect(matchingSubgroup(escape, trip, groups)?.id).toBe('boys');
    const people = event({ visibility: 'group', ...attendanceFields({ mode: 'people', userIds: ['chloe', 'lea'] }) });
    expect(matchingSubgroup(people, trip, groups)?.id).toBe('girls');
    expect(matchingSubgroup(common, trip, groups)).toBeNull();
  });
});

describe('sous-groupes', () => {
  it('couleur suivante libre', () => {
    expect(nextSubgroupColor([])).toBe('coral');
    expect(nextSubgroupColor([{ color: 'coral' }, { color: 'green' }])).toBe('violet');
  });

  it('noms identiques à la casse et aux accents près', () => {
    expect(sameSubgroupName('Équipe  marché ', 'equipe marche')).toBe(true);
    expect(sameSubgroupName('Les filles', 'Les garçons')).toBe(false);
  });
});

describe('nouvelle étape : « Juste moi » ou « Tout le gang »', () => {
  const lea = { mode: 'people' as const, userIds: ['me', 'lea'] };

  it('la réponse dit à la fois qui la voit et qui y va', () => {
    expect(newStepFor(null, 'me', GROUP)).toEqual({ share: GROUP, attendance: { mode: 'all' } });
    expect(newStepFor(null, 'me', PRIVATE)).toEqual({ share: PRIVATE, attendance: { mode: 'people', userIds: ['me'] } });
    // Sans question (on part seul) : à soi.
    expect(newStepFor(null, 'me')).toEqual({ share: PRIVATE, attendance: { mode: 'people', userIds: ['me'] } });
  });

  it('des personnes nommées : la question ne se pose plus, le partage s’élargit pour elles seules', () => {
    expect(namesOthers(null, 'me')).toBe(false);
    expect(namesOthers({ mode: 'people', userIds: ['me'] }, 'me')).toBe(false);
    expect([namesOthers(lea, 'me'), namesOthers({ mode: 'all' }, 'me'), namesOthers({ mode: 'subgroup', subgroupId: 'boys' }, 'me')]).toEqual([true, true, true]);
    const step = newStepFor(lea, 'me', GROUP);
    expect(step).toEqual({ share: PRIVATE, attendance: lea });
    expect(widenShareFor(step.share, 'me', step.attendance, trip, groups)).toEqual({ visibility: 'custom', sharedWith: ['lea'] });
  });

  it('« Juste moi » coché, puis « Tout le gang » : tout le monde la voit, moi seul y vais', () => {
    expect(newStepFor({ mode: 'people', userIds: ['me'] }, 'me', GROUP)).toEqual({ share: GROUP, attendance: { mode: 'people', userIds: ['me'] } });
  });
});

describe('en même temps', () => {
  const at = (h: number, m = 0) => `2027-05-13T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`;
  const colisee = event({ id: 'colisee', startsAt: at(8), endsAt: at(10) });
  const escape = event({ id: 'escape', startsAt: at(12), endsAt: at(13, 15) });
  const market = event({ id: 'market', startsAt: at(12), endsAt: at(13) });
  const late = event({ id: 'late', startsAt: at(13), endsAt: at(14) });
  const hotel = event({ id: 'hotel', type: 'lodging', startsAt: at(7), endsAt: '2027-05-15T09:00:00.000Z' });

  it('regroupe les activités qui se chevauchent, sans les « fonds » (hôtel)', () => {
    const blocks = parallelBlocks([hotel, colisee, escape, market, late]);
    expect(blocks.map((block) => block.map((item) => item.id))).toEqual([['hotel'], ['colisee'], ['escape', 'market', 'late']]);
    expect(isBackgroundEvent(hotel)).toBe(true);
    expect(isBackgroundEvent(event({ type: 'car', startsAt: at(1), endsAt: '2027-05-14T09:00:00.000Z' }))).toBe(true);
  });

  it('liste ce qui a lieu en même temps que chaque activité', () => {
    const map = concurrentIds([colisee, escape, market, late]);
    expect(map.get('escape')).toEqual(['market', 'late']);
    expect(map.get('market')).toEqual(['escape']);
    expect(map.get('colisee')).toEqual([]);
  });

  it('sans heure de fin : une heure par défaut', () => {
    const a = event({ id: 'a', startsAt: at(9), endsAt: null });
    const b = event({ id: 'b', startsAt: at(9, 30), endsAt: null });
    expect(parallelBlocks([a, b])).toHaveLength(1);
  });
});
