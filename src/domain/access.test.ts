import { accessibleFirst, accessNote, accessOf, canPropose, decodeAccess, encodeAccess, type Access } from './access';

describe('ce qui est écrit d’un lieu', () => {
  it('OpenStreetMap : oui, en partie, non ; le reste, on ne sait pas', () => {
    expect(accessOf({ wheelchair: 'yes' })).toEqual({ wheelchair: 'yes' });
    expect(accessOf({ wheelchair: 'designated', 'toilets:wheelchair': 'yes' })).toEqual({ wheelchair: 'yes', adaptedToilets: true });
    expect(accessOf({ wheelchair: 'limited', 'toilets:wheelchair': 'no' })).toEqual({ wheelchair: 'limited' });
    expect(accessOf({ wheelchair: 'no' })).toEqual({ wheelchair: 'no' });
    for (const wheelchair of ['bad', '', undefined]) expect(accessOf({ wheelchair })).toEqual({});
    expect(accessNote({})).toBe('unknown');
  });

  it('une lettre dans les listes prêtes, sans gêner les autres', () => {
    for (const wheelchair of ['yes', 'limited', 'no', undefined] as (Access | undefined)[]) {
      for (const adaptedToilets of [true, undefined]) {
        const said = { ...(wheelchair ? { wheelchair } : {}), ...(adaptedToilets ? { adaptedToilets } : {}) };
        expect(decodeAccess(`cnw${encodeAccess(said)}`)).toEqual(said);
      }
    }
    // Table à langer, chiens (oui, non, en laisse), bouchon, winstub : rien à voir avec l'accès.
    expect(decodeAccess('cynlbw')).toEqual({});
  });
});

describe('dans quel ordre', () => {
  it('accessibles, puis ce qu’on ne sait pas, puis ce qui dit non ; l’ordre ne bouge pas à l’intérieur', () => {
    const list = [{ n: 1 }, { n: 2, wheelchair: 'no' as const }, { n: 3, wheelchair: 'yes' as const }, { n: 4, wheelchair: 'limited' as const }, { n: 5, wheelchair: 'yes' as const }];
    expect(accessibleFirst(list, (one) => one).map(({ n }) => n)).toEqual([3, 5, 1, 4, 2]);
  });

  it('on ne propose pas ce qui se dit inaccessible ; on propose ce qu’on ne sait pas', () => {
    expect([canPropose({}), canPropose({ wheelchair: 'limited' }), canPropose({ wheelchair: 'no' })]).toEqual([true, true, false]);
  });
});
