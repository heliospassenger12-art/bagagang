import { normalizeShare, type ShareSettings } from '@/domain/permissions';

import { resolveShareDraft, sameShare } from './shareDraft';

const OWNER = 'owner';
const MEMBERS = [OWNER, 'ana', 'ben', 'cleo'];
const trip = { memberIds: MEMBERS };

describe('resolveShareDraft', () => {
  it('vide la liste de personnes pour « privé » et « groupe »', () => {
    expect(resolveShareDraft({ visibility: 'private', sharedWith: ['ana'] }, MEMBERS, OWNER)).toEqual({
      visibility: 'private',
      sharedWith: [],
    });
    expect(resolveShareDraft({ visibility: 'group', sharedWith: ['ana', 'ben'] }, MEMBERS, OWNER)).toEqual({
      visibility: 'group',
      sharedWith: [],
    });
  });

  it('repasse en privé un partage « à certains » sans personne', () => {
    expect(resolveShareDraft({ visibility: 'custom', sharedWith: [] }, MEMBERS, OWNER)).toEqual({
      visibility: 'private',
      sharedWith: [],
    });
  });

  it('retire le propriétaire, les inconnus et les doublons', () => {
    const draft: ShareSettings = { visibility: 'custom', sharedWith: ['ben', OWNER, 'inconnu', 'ben', 'ana'] };
    expect(resolveShareDraft(draft, MEMBERS, OWNER)).toEqual({ visibility: 'custom', sharedWith: ['ana', 'ben'] });
  });

  it('repasse en privé si seules des personnes invalides sont choisies', () => {
    expect(resolveShareDraft({ visibility: 'custom', sharedWith: [OWNER, 'inconnu'] }, MEMBERS, OWNER)).toEqual({
      visibility: 'private',
      sharedWith: [],
    });
  });

  it('produit toujours un réglage que normalizeShare laisse inchangé', () => {
    const drafts: ShareSettings[] = [
      { visibility: 'private', sharedWith: [] },
      { visibility: 'private', sharedWith: ['ana'] },
      { visibility: 'group', sharedWith: ['cleo'] },
      { visibility: 'custom', sharedWith: [] },
      { visibility: 'custom', sharedWith: ['cleo', 'ana'] },
      { visibility: 'custom', sharedWith: [OWNER, 'zoe', 'ben', 'ben'] },
    ];
    for (const draft of drafts) {
      const resolved = resolveShareDraft(draft, MEMBERS, OWNER);
      expect(normalizeShare(resolved, OWNER, trip)).toEqual(resolved);
    }
  });
});

describe('sameShare', () => {
  it('ignore l’ordre des personnes', () => {
    expect(
      sameShare({ visibility: 'custom', sharedWith: ['ana', 'ben'] }, { visibility: 'custom', sharedWith: ['ben', 'ana'] }),
    ).toBe(true);
  });

  it('détecte un changement de niveau ou de personnes', () => {
    expect(sameShare({ visibility: 'private', sharedWith: [] }, { visibility: 'group', sharedWith: [] })).toBe(false);
    expect(
      sameShare({ visibility: 'custom', sharedWith: ['ana'] }, { visibility: 'custom', sharedWith: ['ben'] }),
    ).toBe(false);
    expect(
      sameShare({ visibility: 'custom', sharedWith: ['ana'] }, { visibility: 'custom', sharedWith: ['ana', 'ben'] }),
    ).toBe(false);
  });
});
