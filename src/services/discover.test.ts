/**
 * « Découvrir » : chacun n'écrit que SES goûts, privés par défaut ; seul leur propriétaire les
 * partage ; ajouter un lieu au programme crée un événement privé avec son point GPS ; la recherche
 * OpenStreetMap tolère l'absence de réseau et garde ses résultats sur le téléphone.
 */
import { db } from '@/data/db';
import { session } from '@/data/session';
import { catalogPlace } from '@/data/catalog';
import { groupBudget } from '@/domain/budget';
import { groupAgreement, interestsOf } from '@/domain/interests';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import * as discover from './discover';
import { cachedOsmPlaces, clearOsmCache, searchOsmPlaces, type Fetcher } from './discoverOsm';
import { ServiceError } from './errors';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./files', () => ({ deleteFile: jest.fn(async () => undefined) }));
jest.mock('./notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TRIP = 'trip-1';
const COLISEE = catalogPlace('rome-colosseum')!;

function user(id: ID): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated: false };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

beforeEach(() => {
  db.reset();
  clearOsmCache();
  for (const id of ['me', 'lea', 'malik', 'stranger']) db.insert('users', user(id));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
  session.set({ currentUserId: 'me', deviceUserId: 'me' });
});

const rows = () => db.list('tripInterests');

describe('goûts et envies', () => {
  it('naissent privés, une ligne par personne', async () => {
    await discover.toggleMyTheme(TRIP, 'museums', 'lea');
    await discover.toggleMyTheme(TRIP, 'monuments', 'lea');
    const row = interestsOf(rows(), TRIP, 'lea')!;
    expect(row).toMatchObject({ ownerId: 'lea', visibility: 'private', themes: ['monuments', 'museums'] });
    await discover.toggleMyTheme(TRIP, 'museums', 'lea');
    expect(rows()).toHaveLength(1);
    expect(interestsOf(rows(), TRIP, 'lea')!.themes).toEqual(['monuments']);
  });

  it('refuse un non-participant', async () => {
    await expectError(discover.setMyThemes(TRIP, ['art'], 'stranger'), 'forbidden');
    await expectError(discover.addWish(TRIP, COLISEE, 'stranger'), 'forbidden');
  });

  it('ajoute une envie une seule fois, refuse un point invalide, la retire', async () => {
    await discover.addWish(TRIP, COLISEE, 'lea');
    await discover.addWish(TRIP, COLISEE, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes.map((wish) => wish.placeId)).toEqual(['rome-colosseum']);
    await expectError(discover.addWish(TRIP, { ...COLISEE, id: 'x', latitude: 120 }, 'lea'), 'invalid');
    await discover.removeWish(TRIP, 'rome-colosseum', 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes).toEqual([]);
  });

  it('une envie garde le genre de son lieu, pour ouvrir sa fiche chez les autres', async () => {
    await discover.addWish(TRIP, COLISEE, 'lea');
    await discover.setWishMust(TRIP, 'rome-colosseum', true, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes).toMatchObject([{ kind: 'monument', must: true }]);
    await discover.setWishMust(TRIP, 'rome-colosseum', false, 'lea');
    await discover.addMaybe(TRIP, COLISEE, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')).toMatchObject({ wishes: [], maybes: [{ kind: 'monument' }] });
  });

  it('« Moi aussi » sur le lieu d’un autre : copié dans MA liste, la sienne ne bouge pas', async () => {
    const lea = await discover.addWish(TRIP, COLISEE, 'lea', { must: true });
    await discover.setInterestsShare(lea.id, { visibility: 'group', sharedWith: [] }, 'lea');
    const before = interestsOf(rows(), TRIP, 'lea');
    const { wish } = groupAgreement(rows(), db.get('trips', TRIP)!, 'me').wishes[0];
    await discover.addWish(TRIP, { ...wish, id: wish.placeId }, 'me');
    expect(interestsOf(rows(), TRIP, 'lea')).toEqual(before);
    const mine = interestsOf(rows(), TRIP, 'me')!;
    expect(mine).toMatchObject({ visibility: 'private', wishes: [{ placeId: 'rome-colosseum', name: 'Colisée', kind: 'monument' }] });
    // Son « incontournable » reste le sien.
    expect(mine.wishes[0]).not.toHaveProperty('must');
  });

  it('incontournable : un par jour de voyage, pas plus ; change de niveau sans doublon', async () => {
    const trip = db.get('trips', TRIP)!;
    db.update('trips', TRIP, { endDate: trip.startDate }); // voyage d'un jour : un seul incontournable
    await discover.addWish(TRIP, COLISEE, 'lea', { must: true });
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes).toMatchObject([{ placeId: 'rome-colosseum', must: true }]);
    const other = { ...COLISEE, id: 'autre-lieu', name: 'Autre lieu' };
    await expectError(discover.addWish(TRIP, other, 'lea', { must: true }), 'invalid');
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes).toHaveLength(1);
    // Le même lieu peut redevenir une envie simple, ce qui libère l'incontournable.
    await discover.addWish(TRIP, COLISEE, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes[0]).not.toHaveProperty('must');
    await discover.addWish(TRIP, other, 'lea', { must: true });
    expect(interestsOf(rows(), TRIP, 'lea')!.wishes.filter((wish) => wish.must).map((wish) => wish.placeId)).toEqual(['autre-lieu']);
  });

  it('« pourquoi pas » : ce n’est pas une envie, et ça ne compte que si quelqu’un d’autre le veut', async () => {
    await discover.addWish(TRIP, COLISEE, 'lea');
    await discover.addMaybe(TRIP, COLISEE, 'lea');
    await discover.addMaybe(TRIP, COLISEE, 'lea');
    const lea = interestsOf(rows(), TRIP, 'lea')!;
    expect(lea.wishes).toEqual([]);
    expect(lea.maybes!.map((item) => item.placeId)).toEqual(['rome-colosseum']);
    await discover.setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, 'lea');
    const trip = db.get('trips', TRIP)!;
    expect(groupAgreement(rows(), trip, 'me').wishes).toEqual([]);

    await discover.addWish(TRIP, COLISEE, 'malik', { must: true });
    await discover.setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, 'malik');
    expect(groupAgreement(rows(), trip, 'me').wishes).toMatchObject([{ userIds: ['malik'], mustIds: ['malik'], maybeIds: ['lea'] }]);

    // Aimer ensuite le lieu le sort des « pourquoi pas ».
    await discover.addWish(TRIP, COLISEE, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.maybes).toEqual([]);
    await expectError(discover.addMaybe(TRIP, COLISEE, 'stranger'), 'forbidden');
  });

  it('seul le propriétaire partage ses goûts ; l’accord ne compte que le partagé', async () => {
    const row = await discover.setMyThemes(TRIP, ['localFood'], 'malik');
    await discover.setMyThemes(TRIP, ['monuments'], 'lea');
    const trip = db.get('trips', TRIP)!;
    expect(groupAgreement(rows(), trip, 'me').contributors).toEqual([]);

    await expectError(discover.setInterestsShare(row.id, { visibility: 'group', sharedWith: [] }, 'lea'), 'forbidden');
    await discover.setInterestsShare(row.id, { visibility: 'group', sharedWith: [] }, 'malik');
    expect(groupAgreement(rows(), trip, 'me').contributors).toEqual(['malik']);

    // « À certains » sans personne valable redevient privé (même règle que partout).
    await discover.setMyInterestsShare(TRIP, { visibility: 'custom', sharedWith: ['stranger'] }, 'lea');
    expect(interestsOf(rows(), TRIP, 'lea')!.visibility).toBe('private');
  });

  it('seed de démonstration : Léa et Malik partagés, Chloé privée', () => {
    discover.seedDemoInterests(TRIP, { lea: 'lea', malik: 'malik', chloe: 'me' });
    const trip = db.get('trips', TRIP)!;
    const agreement = groupAgreement(rows(), trip, 'lea');
    expect(agreement.contributors).toEqual(['lea', 'malik']);
    expect(agreement.wishes.map((vote) => vote.wish.placeId)).toContain('rome-colosseum');
    // Recharger la démo n'ajoute pas de doublon.
    discover.seedDemoInterests(TRIP, { lea: 'lea', malik: 'malik', chloe: 'me' });
    expect(rows()).toHaveLength(3);
  });
});

describe('budget du séjour', () => {
  it('chacun règle SON budget, privé par défaut ; il ne compte pour le groupe qu’une fois partagé', async () => {
    await discover.setMyBudget(TRIP, { minMinor: 30000, maxMinor: 60000 }, 'lea');
    const lea = interestsOf(rows(), TRIP, 'lea')!;
    expect(lea).toMatchObject({ ownerId: 'lea', visibility: 'private', budget: { minMinor: 30000, maxMinor: 60000 } });
    const trip = db.get('trips', TRIP)!;
    expect(groupBudget(rows(), trip, 'me').contributors).toEqual([]);
    await discover.setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, 'lea');
    expect(groupBudget(rows(), trip, 'me').commonMaxMinor).toBe(60000);
  });

  it('refuse un minimum au-dessus du maximum, un non-participant ; deux bornes vides effacent', async () => {
    await expectError(discover.setMyBudget(TRIP, { minMinor: 90000, maxMinor: 10000 }, 'me'), 'invalid');
    await expectError(discover.setMyBudget(TRIP, { minMinor: null, maxMinor: 10000 }, 'stranger'), 'forbidden');
    await discover.setMyBudget(TRIP, { minMinor: null, maxMinor: 10000 }, 'me');
    await discover.setMyBudget(TRIP, { minMinor: null, maxMinor: null }, 'me');
    expect(interestsOf(rows(), TRIP, 'me')!.budget).toBeNull();
  });
});

describe('envies écrites en vrac', () => {
  it('chacun ajoute dans SA liste privée ; doublons ignorés ; un non-participant est refusé', async () => {
    expect(await discover.addIdeas(TRIP, 'Kayak\nmusée du Vatican\nkayak !', 'lea')).toBe(2);
    expect(await discover.addIdeas(TRIP, 'Kayak', 'lea')).toBe(0);
    const row = interestsOf(rows(), TRIP, 'lea')!;
    expect(row.visibility).toBe('private');
    expect(row.ideas?.map((idea) => [idea.title, idea.outdoor])).toEqual([
      ['Kayak', true],
      ['Musée du Vatican', false],
    ]);
    await expectError(discover.addIdeas(TRIP, 'Plage', 'stranger'), 'forbidden');
    await expectError(discover.addIdeas(TRIP, '  \n ', 'lea'), 'invalid');
  });

  it('« Moi aussi » copie l’envie dans sa propre liste : deux voix dans l’accord du groupe une fois partagées', async () => {
    await discover.addIdeas(TRIP, 'Kayak', 'lea');
    await discover.setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, 'lea');
    const kayak = interestsOf(rows(), TRIP, 'lea')!.ideas![0];
    await discover.joinIdea(TRIP, kayak, 'malik');
    await discover.joinIdea(TRIP, kayak, 'malik');
    expect(interestsOf(rows(), TRIP, 'malik')!.ideas).toHaveLength(1);
    // Malik garde sa liste privée : elle ne compte pas encore.
    const trip = db.get('trips', TRIP)!;
    expect(groupAgreement(rows(), trip, 'me').ideas.map((vote) => vote.userIds)).toEqual([['lea']]);
    await discover.setMyInterestsShare(TRIP, { visibility: 'group', sharedWith: [] }, 'malik');
    expect(groupAgreement(rows(), trip, 'me').ideas.map((vote) => vote.userIds)).toEqual([['lea', 'malik']]);
  });

  it('retirer ou corriger « dehors » ne touche que sa propre liste', async () => {
    await discover.addIdeas(TRIP, 'Pique-nique', 'lea');
    await discover.joinIdea(TRIP, { title: 'Pique-nique', outdoor: true }, 'malik');
    await discover.setIdeaOutdoor(TRIP, 'pique nique', false, 'lea');
    await discover.removeIdea(TRIP, 'pique nique', 'malik');
    expect(interestsOf(rows(), TRIP, 'lea')!.ideas?.[0].outdoor).toBe(false);
    expect(interestsOf(rows(), TRIP, 'malik')!.ideas).toEqual([]);
    await expectError(discover.setIdeaOutdoor(TRIP, 'inconnue', true, 'lea'), 'not-found');
  });

  it('au plus 40 envies par personne', async () => {
    const many = Array.from({ length: 40 }, (_, index) => `Envie ${index}`).join('\n');
    expect(await discover.addIdeas(TRIP, many, 'lea')).toBe(40);
    await expectError(discover.addIdeas(TRIP, 'Une de trop', 'lea'), 'invalid');
  });
});

describe('ajout au programme', () => {
  it('crée une activité PRIVÉE avec le point GPS, dans le fuseau du voyage', async () => {
    const event = await discover.addPlaceToProgram(
      TRIP,
      COLISEE,
      { startsAt: '2027-05-13T08:00:00.000Z', durationMin: 120 },
      'me',
    );
    expect(event).toMatchObject({
      type: 'activity',
      title: 'Colisée',
      ownerId: 'me',
      visibility: 'private',
      latitude: 41.8902,
      longitude: 12.4922,
      startTimezone: 'Europe/Rome',
      endsAt: '2027-05-13T10:00:00.000Z',
    });
  });

  it('peut être partagé au groupe dès l’ajout', async () => {
    const event = await discover.addPlaceToProgram(
      TRIP,
      COLISEE,
      { startsAt: '2027-05-13T08:00:00.000Z', durationMin: 60, share: { visibility: 'group', sharedWith: [] } },
      'lea',
    );
    expect(event.visibility).toBe('group');
  });

  it('refuse un non-participant, une durée absurde ou une date illisible', async () => {
    const input = { startsAt: '2027-05-13T08:00:00.000Z', durationMin: 60 };
    await expectError(discover.addPlaceToProgram(TRIP, COLISEE, input, 'stranger'), 'forbidden');
    await expectError(discover.addPlaceToProgram(TRIP, COLISEE, { ...input, durationMin: 0 }, 'me'), 'invalid');
    await expectError(discover.addPlaceToProgram(TRIP, COLISEE, { ...input, startsAt: 'demain' }, 'me'), 'invalid');
    expect(db.list('planEvents')).toHaveLength(0);
  });
});

describe('rayon', () => {
  it('garde une valeur raisonnable', async () => {
    expect(await discover.setDiscoverRadius(5)).toBe(5);
    expect(session.get().discoverRadiusKm).toBe(5);
    expect(await discover.setDiscoverRadius(-2)).toBe(3);
  });
});

describe('« Ça vous tente ? » : lieux passés', () => {
  const skippedOf = (userId: ID) => session.get().skippedPlacesByKey[`${TRIP}:${userId}`] ?? [];

  it('garde les lieux passés par personne, sur le téléphone seulement', async () => {
    await discover.skipPlace(TRIP, 'rome-a', 'me');
    await discover.skipPlace(TRIP, 'rome-b', 'me');
    await discover.skipPlace(TRIP, 'rome-a', 'me');
    expect(skippedOf('me')).toEqual(['rome-b', 'rome-a']);
    expect(skippedOf('lea')).toEqual([]);
    // Rien n'est écrit dans les goûts (synchronisés) : un refus ne quitte pas le téléphone.
    expect(JSON.stringify(db.list('tripInterests'))).not.toContain('rome-a');
  });

  it('annule un lieu passé, ou tous', async () => {
    await discover.skipPlace(TRIP, 'rome-a', 'me');
    await discover.skipPlace(TRIP, 'rome-b', 'me');
    await discover.unskipPlace(TRIP, 'me', 'rome-a');
    expect(skippedOf('me')).toEqual(['rome-b']);
    await discover.unskipPlace(TRIP, 'me');
    expect(skippedOf('me')).toEqual([]);
  });

  it('refuse un non-participant', async () => {
    await expectError(discover.skipPlace(TRIP, 'rome-a', 'stranger'), 'forbidden');
  });
});

describe('OpenStreetMap (simulé : Overpass n’est pas joignable ici)', () => {
  const CENTER = { latitude: 45.764, longitude: 4.8357 };
  const okFetcher: Fetcher = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      elements: [{ type: 'node', id: 7, lat: 45.76, lon: 4.83, tags: { name: 'Musée des Beaux-Arts', tourism: 'museum' } }],
    }),
  }));
  const offlineFetcher: Fetcher = jest.fn(async () => {
    throw new TypeError('Network request failed');
  });

  it('sans réseau et sans cache : statut « offline », aucune erreur levée', async () => {
    const result = await searchOsmPlaces(CENTER, 3, { fetcher: offlineFetcher });
    expect(result).toEqual({ status: 'offline', places: [], fetchedAt: null });
  });

  it('serveur en panne : statut « error »', async () => {
    const result = await searchOsmPlaces(CENTER, 3, { fetcher: async () => ({ ok: false, status: 504, json: async () => ({}) }) });
    expect(result.status).toBe('error');
  });

  it('cherche aussi les loisirs, dans une seconde demande ; si elle échoue, la première reste entière', async () => {
    const answer = (elements: unknown[]) => ({ ok: true, status: 200, json: async () => ({ elements }) });
    const museum = { type: 'node', id: 7, lat: 45.76, lon: 4.83, tags: { name: 'Musée Exemple', tourism: 'museum' } };
    const gym = { type: 'node', id: 8, lat: 45.76, lon: 4.83, tags: { name: 'Salle Exemple', leisure: 'fitness_centre', brand: 'Basic-Fit' } };
    const bodies: string[] = [];
    const both: Fetcher = async (_url, init) => {
      bodies.push(decodeURIComponent(init.body));
      return answer(init.body.includes('fitness_centre') ? [gym] : [museum]);
    };
    const first = await searchOsmPlaces(CENTER, 3, { fetcher: both });
    expect(first.status).toBe('ok');
    expect(first.places.map((place) => place.kind)).toEqual(['museum', 'gym']);
    expect(first.places[1]).toMatchObject({ brand: 'Basic-Fit', themes: ['fitness'] });
    // Trois demandes distinctes : les visites, les loisirs, puis sensations fortes, aires de jeux et parcs à chiens.
    expect(bodies).toHaveLength(3);
    expect(bodies[2]).toContain('zip_line');
    expect(bodies[2]).toContain('around:25000');
    expect(bodies[0]).not.toContain('fitness_centre');
    expect(bodies[1]).toContain('bowling_alley');

    // Seconde demande en panne : les visites sont rafraîchies, la salle déjà connue est gardée.
    const park = { type: 'node', id: 9, lat: 45.76, lon: 4.83, tags: { name: 'Parc Exemple', leisure: 'park' } };
    const mainOnly: Fetcher = async (_url, init) => {
      if (init.body.includes('fitness_centre')) throw new TypeError('Network request failed');
      return answer([museum, park]);
    };
    const second = await searchOsmPlaces(CENTER, 3, { fetcher: mainOnly, force: true });
    expect(second.status).toBe('ok');
    expect(second.places.map((place) => place.name)).toEqual(['Musée Exemple', 'Parc Exemple', 'Salle Exemple']);
    expect(cachedOsmPlaces(CENTER, 3)?.places).toHaveLength(3);
  });

  it('troisième demande (sensations fortes, aires de jeux) : son échec garde le reste et ce qu’on connaissait déjà', async () => {
    const answer = (elements: unknown[]) => ({ ok: true, status: 200, json: async () => ({ elements }) });
    const museum = { type: 'node', id: 7, lat: 45.76, lon: 4.83, tags: { name: 'Essai Musée', tourism: 'museum' } };
    const gym = { type: 'node', id: 8, lat: 45.76, lon: 4.83, tags: { name: 'Essai Salle', leisure: 'fitness_centre' } };
    const ferrata = { type: 'way', id: 9, center: { lat: 45.9, lon: 4.9 }, tags: { name: 'Essai Via Ferrata', highway: 'via_ferrata' } };
    const all: Fetcher = async (_url, init) => answer(init.body.includes('zip_line') ? [ferrata] : init.body.includes('fitness_centre') ? [gym] : [museum]);
    const first = await searchOsmPlaces(CENTER, 3, { fetcher: all });
    expect(first.places.map((place) => place.kind)).toEqual(['museum', 'gym', 'viaFerrata']);

    const noExtras: Fetcher = async (_url, init) => {
      if (init.body.includes('zip_line')) return { ok: false, status: 429, json: async () => ({}) };
      return answer(init.body.includes('fitness_centre') ? [gym] : [museum]);
    };
    const second = await searchOsmPlaces(CENTER, 3, { fetcher: noExtras, force: true });
    expect(second.status).toBe('ok');
    expect(second.places.map((place) => place.name)).toEqual(['Essai Musée', 'Essai Salle', 'Essai Via Ferrata']);
  });

  it('garde le résultat sur le téléphone et le ressert hors ligne', async () => {
    const first = await searchOsmPlaces(CENTER, 3, { fetcher: okFetcher });
    expect(first.status).toBe('ok');
    expect(first.places[0]).toMatchObject({ name: 'Musée des Beaux-Arts', escaleStars: null });
    expect(cachedOsmPlaces(CENTER, 3)?.places).toHaveLength(1);
    const again = await searchOsmPlaces(CENTER, 3, { fetcher: offlineFetcher, force: true });
    expect(again.status).toBe('cached');
    expect(again.places).toHaveLength(1);
  });
});
