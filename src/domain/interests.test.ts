import { groupAgreement, normalizeThemes, profilesForViewer, wishCountOf } from './interests';
import { makeTrip } from './testing';
import type { ID, InterestTheme, TripInterests, Visibility } from './types';

const trip = makeTrip({ memberIds: ['me', 'lea', 'malik', 'chloe'] });
const AT = '2027-05-01T10:00:00.000Z';

function row(ownerId: ID, themes: InterestTheme[], visibility: Visibility = 'group', extra: Partial<TripInterests> = {}): TripInterests {
  return {
    id: `interests-${ownerId}`,
    createdAt: AT,
    updatedAt: AT,
    tripId: trip.id,
    ownerId,
    visibility,
    sharedWith: [],
    themes,
    wishes: [],
    ...extra,
  };
}

const colisee = { placeId: 'rome-colosseum', name: 'Colisée', latitude: 41.8902, longitude: 12.4922, addedAt: AT };

describe('normalizeThemes', () => {
  it('garde les thèmes connus, sans doublon, dans l’ordre d’affichage', () => {
    expect(normalizeThemes(['localFood', 'monuments', 'localFood', 'inconnu', 3])).toEqual(['monuments', 'localFood']);
  });
});

describe('profilesForViewer', () => {
  const rows = [
    row('me', ['art'], 'private'),
    row('lea', ['monuments'], 'group'),
    row('chloe', ['shopping'], 'private'),
    row('malik', ['localFood'], 'custom', { sharedWith: ['lea'] }),
  ];

  it('lit ses propres goûts même privés, et ceux que les autres ont partagés avec soi', () => {
    expect(profilesForViewer(rows, trip, 'me').map((p) => p.userId)).toEqual(['me', 'lea']);
    expect(profilesForViewer(rows, trip, 'lea').map((p) => p.userId)).toEqual(['lea', 'malik']);
  });

  it('ne lit jamais la ligne privée d’un autre', () => {
    expect(profilesForViewer(rows, trip, 'malik').some((p) => p.userId === 'chloe')).toBe(false);
  });

  it('ignore une personne qui ne participe plus au voyage', () => {
    const left = makeTrip({ memberIds: ['me', 'malik'] });
    expect(profilesForViewer(rows, left, 'me').map((p) => p.userId)).toEqual(['me']);
  });
});

it('le cœur compte ce que montre la liste : lieux, idées écrites et « pourquoi pas »', () => {
  const idea = { key: 'kayak', title: 'Kayak', outdoor: true, addedAt: AT };
  expect(wishCountOf(undefined)).toBe(0);
  expect(wishCountOf(row('me', [], 'private', { wishes: [colisee], ideas: [idea], maybes: [{ ...colisee, placeId: 'rome-pantheon' }] }))).toBe(3);
});

it('ce que j’ai refusé ne se pose que sur MON profil, jamais sur celui des autres', () => {
  const rows = [row('me', ['art'], 'private'), row('lea', ['art'])];
  expect(profilesForViewer(rows, trip, 'me', ['rome-colosseum']).map((profile) => profile.passed)).toEqual([['rome-colosseum'], undefined]);
  expect(profilesForViewer(rows, trip, 'me').every((profile) => profile.passed === undefined)).toBe(true);
});

describe('groupAgreement', () => {

  it('les envies écrites comptent par clé : même envie écrite deux fois = deux voix ; une ligne privée ne compte pas', () => {
    const kayak = (title: string) => ({ key: 'kayak', title, outdoor: true, addedAt: AT });
    const rows = [
      row('lea', [], 'group', { ideas: [kayak('Kayak')] }),
      row('malik', [], 'group', { ideas: [kayak('kayak !'), { key: 'concert', title: 'Concert', outdoor: false, addedAt: AT }] }),
      row('chloe', [], 'private', { ideas: [kayak('Kayak')] }),
    ];
    const agreement = groupAgreement(rows, trip, 'me');
    expect(agreement.ideas.map((vote) => [vote.idea.key, vote.userIds])).toEqual([
      ['kayak', ['lea', 'malik']],
      ['concert', ['malik']],
    ]);
    expect(agreement.contributors).toEqual(['lea', 'malik']);
  });
  it('ne compte que ce qui est partagé (même sa propre ligne privée n’y figure pas)', () => {
    const rows = [
      row('me', ['monuments'], 'private'),
      row('lea', ['monuments', 'museums'], 'group', { wishes: [colisee] }),
      row('malik', ['localFood', 'monuments'], 'group', { wishes: [colisee] }),
      row('chloe', ['monuments'], 'private'),
    ];
    const agreement = groupAgreement(rows, trip, 'me');
    expect(agreement.contributors).toEqual(['lea', 'malik']);
    expect(agreement.themes[0]).toEqual({ theme: 'monuments', userIds: ['lea', 'malik'] });
    expect(agreement.commonThemes).toEqual(['monuments']);
    expect(agreement.wishes).toEqual([{ wish: colisee, userIds: ['lea', 'malik'], mustIds: [], maybeIds: [] }]);
  });

  it('un partage « à certains » ne compte que pour les personnes concernées', () => {
    const rows = [row('lea', ['art'], 'custom', { sharedWith: ['malik'] })];
    expect(groupAgreement(rows, trip, 'malik').contributors).toEqual(['lea']);
    expect(groupAgreement(rows, trip, 'chloe').contributors).toEqual([]);
  });

  it('pas de thème « commun » avec un seul contributeur', () => {
    expect(groupAgreement([row('lea', ['art'])], trip, 'me').commonThemes).toEqual([]);
  });

  it('dit combien de personnes ont donné des thèmes : à 2 sur 4, ce n’est pas « tout le monde »', () => {
    const agreement = groupAgreement([row('me', ['art', 'monuments']), row('lea', ['art']), row('malik', [], 'group', { wishes: [colisee] }), row('chloe', ['art'], 'private')], trip, 'me');
    expect(agreement.commonThemes).toEqual(['art']);
    expect(agreement.contributors).toEqual(['me', 'lea', 'malik']);
    expect(agreement.tasters).toBe(2);
  });
});
