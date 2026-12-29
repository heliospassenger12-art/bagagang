/**
 * Tests du socle de l'app : utilisateurs, voyages, voyage de démonstration.
 * (Placés ici plutôt que dans src/services pour rester dans les dossiers de
 * l'équipe « shell » ; ils testent bien les services.)
 */
import { db } from '@/data/db';
import { session, useSessionStore } from '@/data/session';
import { syncState } from '@/data/syncState';
import { readAvatar } from '@/domain/avatar';
import { canView } from '@/domain/permissions';
import { createBlankDesign } from '@/domain/postcards';
import type { ID, Montage, Postcard, TableName, Visibility } from '@/domain/types';
import { isUnnamed } from '@/domain/users';
import { createDemoTrip, DEMO_TRIP_NAME } from '@/services/demo';
import { useOsmCache } from '@/services/discoverOsm';
import { deleteAllFiles, deleteFile } from '@/services/files';
import { cancelAllReminders, syncScheduledReminders } from '@/services/notifications';
import { addMember, createTrip, deleteTrip, removeMember, updateTrip, type TripInput } from '@/services/trips';
import {
  completeOnboarding,
  createDeviceUser,
  createSimulatedUser,
  ensureSimulatedTravelers,
  renameUser,
  resetApp,
} from '@/services/users';

import { tripDeleteMessage } from './tripDeleteMessage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/services/files', () => ({
  deleteFile: jest.fn(async () => undefined),
  deleteAllFiles: jest.fn(async () => undefined),
}));
jest.mock('@/services/notifications', () => ({
  syncScheduledReminders: jest.fn(async () => ({ permission: 'granted', scheduled: 0, cancelled: 0, skipped: 0 })),
  cancelAllReminders: jest.fn(async () => undefined),
}));

const TABLES_WITH_TRIP: TableName[] = [
  'checklists',
  'checklistItems',
  'expenses',
  'albums',
  'media',
  'messages',
  'planEvents',
  'tickets',
  'subgroups',
];

function tripInput(memberIds: string[], overrides: Partial<TripInput> = {}): TripInput {
  return {
    name: '  Été à Lisbonne ',
    destination: 'Lisbonne, Portugal',
    startDate: '2027-07-10',
    endDate: '2027-07-17',
    type: 'beach',
    coverKey: 'beach',
    baseCurrency: 'eur',
    timezone: 'Europe/Lisbon',
    memberIds,
    ...overrides,
  };
}

async function expectError(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

beforeEach(() => {
  jest.clearAllMocks();
  db.reset();
  session.reset();
});

describe('utilisateurs', () => {
  it('crée le propriétaire du téléphone et l’enregistre dans la session', async () => {
    const me = await createDeviceUser('  Camille  ');
    expect(me).toMatchObject({ name: 'Camille', isSimulated: false });
    expect(session.get()).toMatchObject({ deviceUserId: me.id, currentUserId: me.id, onboardingDone: false });
  });

  it('refuse un prénom vide', async () => {
    await expectError(createDeviceUser('   '), 'invalid');
    await expectError(createSimulatedUser(''), 'invalid');
  });

  it('ne crée pas de doublon si l’accueil est rejoué : le propriétaire est renommé', async () => {
    const first = await createDeviceUser('Camille');
    const second = await createDeviceUser('Cam');
    expect(second.id).toBe(first.id);
    expect(db.list('users')).toHaveLength(1);
    expect(db.get('users', first.id)?.name).toBe('Cam');
  });

  it('termine l’accueil : propriétaire, trois voyageurs simulés, accueil marqué comme fait', async () => {
    const me = await completeOnboarding('Camille');
    expect(session.get().onboardingDone).toBe(true);
    const others = db.list('users', (user) => user.id !== me.id);
    expect(others.map((user) => user.name).sort()).toEqual(['Chloé', 'Léa', 'Malik']);
    expect(others.every((user) => user.isSimulated)).toBe(true);
  });

  it('prénom passé : l’accueil est fait quand même, et l’app sait qu’il manque', async () => {
    const me = await completeOnboarding(null);
    expect(session.get().onboardingDone).toBe(true);
    expect(isUnnamed(me)).toBe(true);
    // Donné plus tard, au moment d'inviter.
    expect(isUnnamed(await renameUser(me.id, 'Camille', me.id))).toBe(false);
    expect(isUnnamed(await completeOnboarding('   '))).toBe(true);
  });

  it('réutilise Léa, Malik et Chloé au lieu de les recréer', async () => {
    const first = await ensureSimulatedTravelers();
    const second = await ensureSimulatedTravelers();
    expect(first.map((user) => user.name)).toEqual(['Léa', 'Malik', 'Chloé']);
    expect(second.map((user) => user.id)).toEqual(first.map((user) => user.id));
    expect(db.list('users')).toHaveLength(3);
  });

  it('les voyageurs de l’exemple ont un avatar ; retiré à la main, il ne revient pas', async () => {
    const [lea, malik] = await ensureSimulatedTravelers();
    expect(readAvatar(lea.avatar)).not.toBeNull();
    expect(malik.avatar).not.toBe(lea.avatar);
    // Créé par une version plus ancienne : il reçoit le sien.
    db.update('users', lea.id, { avatar: undefined });
    db.update('users', malik.id, { avatar: null });
    const [again, bare] = await ensureSimulatedTravelers();
    expect(again).toMatchObject({ id: lea.id, avatar: lea.avatar });
    expect(bare.avatar).toBeNull();
  });

  it('donne une couleur différente à chaque nouveau voyageur simulé', async () => {
    const me = await createDeviceUser('Camille');
    const travelers = await ensureSimulatedTravelers();
    const ines = await createSimulatedUser('Inès');
    const colors = [me, ...travelers, ines].map((user) => user.color.toLowerCase());
    expect(new Set(colors).size).toBe(colors.length);
    expect(ines.isSimulated).toBe(true);
  });

  it('renomme un utilisateur', async () => {
    const ines = await createSimulatedUser('Ines');
    expect((await renameUser(ines.id, 'Inès', ines.id))?.name).toBe('Inès');
    expect(await renameUser('inconnu', 'X', ines.id)).toBeUndefined();
  });

  it('un appareil resté sur l’identité d’un autre redevient le sien à l’ouverture', async () => {
    const me = await createDeviceUser('Camille');
    const [lea] = await ensureSimulatedTravelers();
    const { merge } = useSessionStore.persist.getOptions();
    expect(merge?.({ deviceUserId: me.id, currentUserId: lea.id }, session.get())).toMatchObject({ currentUserId: me.id });
  });

  it('réinitialise toute l’app', async () => {
    const me = await completeOnboarding('Camille');
    await createDemoTrip(me.id);
    session.set({ themePreference: 'dark' });
    // Un compte était relié, avec un voyage en ligne et un changement en attente.
    syncState.set({
      accountUserId: me.id,
      accountEmail: 'camille@example.com',
      linkedUserId: me.id,
      onlineTripIds: ['trip-en-ligne'],
      outbox: [{ table: 'trips', id: 'trip-en-ligne', op: 'upsert' }],
      cursors: { trips: '2026-12-01T00:00:00.000Z' },
    });
    useOsmCache.setState({ entries: { ici: { fetchedAt: '2026-12-01T00:00:00.000Z', places: [] } } });
    await resetApp();
    // Le téléphone ne connaît plus le compte : rien ne sera retéléchargé ni envoyé ensuite.
    expect(syncState.get()).toMatchObject({
      accountUserId: null,
      accountEmail: null,
      linkedUserId: null,
      onlineTripIds: [],
      outbox: [],
      cursors: {},
    });
    expect(useOsmCache.getState().entries).toEqual({});
    expect(db.list('users')).toHaveLength(0);
    expect(db.list('trips')).toHaveLength(0);
    expect(session.get()).toMatchObject({ deviceUserId: null, onboardingDone: false, themePreference: 'system' });
    expect(deleteAllFiles).toHaveBeenCalledTimes(1);
    expect(cancelAllReminders).toHaveBeenCalled();
  });
});

describe('voyages', () => {
  it('crée un voyage nettoyé, avec le créateur en premier participant', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id, lea.id, 'inconnu']), me.id);
    expect(trip).toMatchObject({
      name: 'Été à Lisbonne',
      baseCurrency: 'EUR',
      timezone: 'Europe/Lisbon',
      createdBy: me.id,
      memberIds: [me.id, lea.id, malik.id],
    });
    expect(db.get('trips', trip.id)).toEqual(trip);
  });

  it('refuse un nom vide, des dates incohérentes ou un créateur inconnu', async () => {
    const me = await createDeviceUser('Camille');
    await expectError(createTrip(tripInput([], { name: '  ' }), me.id), 'invalid');
    await expectError(createTrip(tripInput([], { endDate: '2027-07-01' }), me.id), 'invalid');
    await expectError(createTrip(tripInput([], { startDate: '2027-02-30' }), me.id), 'invalid');
    await expectError(createTrip(tripInput([], { baseCurrency: 'euro' }), me.id), 'invalid');
    await expectError(createTrip(tripInput([]), 'inconnu'), 'not-found');
  });

  it('remplace un fuseau inconnu par celui du téléphone', async () => {
    const me = await createDeviceUser('Camille');
    const trip = await createTrip(tripInput([], { timezone: 'Mars/Olympus' }), me.id);
    expect(trip.timezone).not.toBe('Mars/Olympus');
    expect(trip.timezone.length).toBeGreaterThan(0);
  });

  it('modifie un voyage ; seul un participant peut le faire', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id]), me.id);
    const updated = await updateTrip(trip.id, { name: 'Lisbonne 2027', endDate: '2027-07-20' }, lea.id);
    expect(updated).toMatchObject({ name: 'Lisbonne 2027', startDate: '2027-07-10', endDate: '2027-07-20' });
    await expectError(updateTrip(trip.id, { name: 'Pirate' }, malik.id), 'forbidden');
    await expectError(updateTrip(trip.id, { endDate: '2027-01-01' }, me.id), 'invalid');
    expect(await updateTrip('inconnu', { name: 'X' }, me.id)).toBeUndefined();
  });

  it('ajoute et retire des participants ; le créateur ne peut pas être retiré', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id]), me.id);
    expect((await addMember(trip.id, malik.id, me.id))?.memberIds).toEqual([me.id, lea.id, malik.id]);
    expect((await addMember(trip.id, malik.id, me.id))?.memberIds).toEqual([me.id, lea.id, malik.id]);
    expect((await removeMember(trip.id, lea.id, me.id))?.memberIds).toEqual([me.id, malik.id]);
    await expectError(removeMember(trip.id, me.id, malik.id), 'forbidden');
    await expectError(addMember(trip.id, lea.id, lea.id), 'forbidden');
    await expectError(addMember(trip.id, 'inconnu', me.id), 'not-found');
    // Via updateTrip, le créateur reste toujours dans le voyage.
    expect((await updateTrip(trip.id, { memberIds: [malik.id] }, me.id))?.memberIds).toEqual([me.id, malik.id]);
  });

  it('protège les comptes : devise figée et participants conservés dès qu’une dépense existe', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id]), me.id);
    // Sans dépense, tout reste modifiable.
    expect((await updateTrip(trip.id, { baseCurrency: 'USD' }, me.id))?.baseCurrency).toBe('USD');
    db.insert('expenses', {
      id: 'e1',
      createdAt: 'x',
      updatedAt: 'x',
      tripId: trip.id,
      kind: 'expense',
      title: 'Taxi',
      amountMinor: 3000,
      currency: 'USD',
      rateToBase: 1,
      paidBy: lea.id,
      splitMode: 'equal',
      shares: [
        { userId: me.id, amountMinor: 1500, weight: 1 },
        { userId: lea.id, amountMinor: 1500, weight: 1 },
      ],
      category: 'transport',
      date: '2027-07-10',
      note: '',
      ownerId: me.id,
      visibility: 'group',
      sharedWith: [],
    });
    await expectError(updateTrip(trip.id, { baseCurrency: 'EUR' }, me.id), 'invalid');
    // Renvoyer la même devise (cas du formulaire) ne pose pas de problème.
    expect((await updateTrip(trip.id, { baseCurrency: 'USD', name: 'Lisbonne' }, me.id))?.name).toBe('Lisbonne');
    // Léa a payé : on ne peut pas la retirer. Malik n'apparaît dans aucune dépense : il peut partir.
    await expectError(removeMember(trip.id, lea.id, me.id), 'invalid');
    await expectError(updateTrip(trip.id, { memberIds: [me.id, malik.id] }, me.id), 'invalid');
    expect((await removeMember(trip.id, malik.id, me.id))?.memberIds).toEqual([me.id, lea.id]);
  });

  it('une dépense perso (privée) ne bloque pas le retrait de son auteur', async () => {
    const me = await createDeviceUser('Camille');
    const [lea] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id]), me.id);
    db.insert('expenses', {
      id: 'perso',
      createdAt: 'x',
      updatedAt: 'x',
      tripId: trip.id,
      kind: 'expense',
      title: 'Souvenir',
      amountMinor: 1200,
      currency: 'EUR',
      rateToBase: 1,
      paidBy: lea.id,
      splitMode: 'equal',
      shares: [{ userId: lea.id, amountMinor: 1200, weight: 1 }],
      category: 'other',
      date: '2027-07-10',
      note: '',
      ownerId: lea.id,
      visibility: 'private',
      sharedWith: [],
    });
    // Elle n'entre pas dans les comptes du groupe : Léa peut partir, et rien ne révèle sa dépense.
    expect((await removeMember(trip.id, lea.id, me.id))?.memberIds).toEqual([me.id]);
  });

  it('confie les éléments partagés d’un participant retiré à quelqu’un qui les voyait déjà', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id]), me.id);
    const base = { createdAt: 'x', updatedAt: 'x', tripId: trip.id, kind: 'todo' as const, templateKey: null, ownerId: lea.id };
    db.insert('checklists', { ...base, id: 'groupe', title: 'Courses', visibility: 'group', sharedWith: [] });
    db.insert('checklists', { ...base, id: 'duo', title: 'Pour Malik', visibility: 'custom', sharedWith: [malik.id] });
    db.insert('checklists', { ...base, id: 'secret', title: 'Perso', visibility: 'private', sharedWith: [] });
    await removeMember(trip.id, lea.id, me.id);
    // Partagé au groupe : le créateur du voyage en devient responsable (sinon plus personne ne pourrait le supprimer).
    expect(db.get('checklists', 'groupe')).toMatchObject({ ownerId: me.id, visibility: 'group' });
    // Partagé avec Malik seulement : il passe à Malik, sans être montré à quelqu'un de nouveau.
    expect(db.get('checklists', 'duo')).toMatchObject({ ownerId: malik.id, visibility: 'private', sharedWith: [] });
    expect(canView(db.get('checklists', 'duo')!, me.id, db.get('trips', trip.id)!)).toBe(false);
    // Privé : reste à Léa, invisible des autres.
    expect(db.get('checklists', 'secret')).toMatchObject({ ownerId: lea.id, visibility: 'private' });
  });

  it('prend un prénom de rechange quand le propriétaire porte celui d’un voyageur simulé', async () => {
    await createDeviceUser('Léa');
    const travelers = await ensureSimulatedTravelers();
    expect(travelers.map((user) => user.name)).toEqual(['Nora', 'Malik', 'Chloé']);
    // Réutilisés tels quels la fois suivante.
    expect((await ensureSimulatedTravelers()).map((user) => user.id)).toEqual(travelers.map((user) => user.id));
  });

  it('retire un participant parti des partages « à certains »', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id]), me.id);
    const base = { createdAt: 'x', updatedAt: 'x', tripId: trip.id, kind: 'todo' as const, templateKey: null, ownerId: me.id };
    db.insert('checklists', { ...base, id: 'l1', title: 'Pour Léa', visibility: 'custom', sharedWith: [lea.id] });
    db.insert('checklists', { ...base, id: 'l2', title: 'Pour les deux', visibility: 'custom', sharedWith: [lea.id, malik.id] });
    await removeMember(trip.id, lea.id, me.id);
    expect(db.get('checklists', 'l1')).toMatchObject({ visibility: 'private', sharedWith: [] });
    expect(db.get('checklists', 'l2')).toMatchObject({ visibility: 'custom', sharedWith: [malik.id] });
  });

  it('supprime un voyage en cascade, fichiers compris, sans toucher aux autres voyages', async () => {
    const me = await completeOnboarding('Camille');
    const demo = await createDemoTrip(me.id);
    const other = await createTrip(tripInput([]), me.id);
    const album = db.list('albums', (row) => row.tripId === demo.id)[0];
    const media = {
      createdAt: 'x',
      updatedAt: 'x',
      kind: 'photo' as const,
      width: 10,
      height: 10,
      durationMs: null,
      sizeBytes: null,
      authorId: me.id,
      takenAt: 'x',
      favoriteBy: [],
    };
    db.insert('media', { ...media, id: 'm1', tripId: demo.id, albumId: album.id, file: 'media/a.jpg', thumbnailFile: 'thumbnails/a.jpg' });
    // Même fichier utilisé par un média d'un AUTRE voyage : il ne doit pas être effacé.
    db.insert('media', { ...media, id: 'm2', tripId: demo.id, albumId: album.id, file: 'media/partage.jpg', thumbnailFile: null });
    db.insert('media', { ...media, id: 'm3', tripId: other.id, albumId: 'ailleurs', file: 'media/partage.jpg', thumbnailFile: null });
    const ticket = db.list('tickets', (row) => row.tripId === demo.id)[0];
    db.update('tickets', ticket.id, { file: 'tickets/billet.pdf', fileKind: 'pdf' });
    const message = db.list('messages', (row) => row.tripId === demo.id)[0];
    db.update('messages', message.id, { mediaFile: 'chat/photo.jpg', mediaThumbnailFile: 'chat/photo-mini.jpg' });

    await expectError(deleteTrip(demo.id, db.list('users', (user) => user.isSimulated)[0].id), 'forbidden');
    await deleteTrip(demo.id, me.id);

    expect(db.get('trips', demo.id)).toBeUndefined();
    for (const table of TABLES_WITH_TRIP) {
      expect(db.list(table, (row) => 'tripId' in row && row.tripId === demo.id)).toHaveLength(0);
    }
    expect(db.get('trips', other.id)).toBeDefined();
    expect(db.get('media', 'm3')).toBeDefined();
    const deleted = (deleteFile as jest.Mock).mock.calls.map((call) => call[0]).sort();
    expect(deleted).toEqual(['chat/photo-mini.jpg', 'chat/photo.jpg', 'media/a.jpg', 'thumbnails/a.jpg', 'tickets/billet.pdf']);
    // Les utilisateurs restent : ils peuvent participer à d'autres voyages.
    expect(db.list('users')).toHaveLength(4);
  });

  /** Carte postale ou montage minimal, rangé directement dans la base. */
  function keepsakes(tripId: ID) {
    const shared = (ownerId: ID, visibility: Visibility, sharedWith: ID[]) => ({ ownerId, visibility, sharedWith });
    const postcard = (id: ID, ownerId: ID, visibility: Visibility = 'private', sharedWith: ID[] = []): Postcard => ({
      id,
      createdAt: 'x',
      updatedAt: 'x',
      tripId,
      title: id,
      design: createBlankDesign(),
      frontFile: `postcards/${id}-recto.jpg`,
      backFile: `postcards/${id}-verso.jpg`,
      sends: [],
      ...shared(ownerId, visibility, sharedWith),
    });
    const montage = (id: ID, ownerId: ID, visibility: Visibility = 'private', sharedWith: ID[] = []): Montage => ({
      id,
      createdAt: 'x',
      updatedAt: 'x',
      tripId,
      title: id,
      mediaIds: [],
      format: '9:16',
      intro: '',
      status: 'done',
      exportedAt: null,
      exportAlbumName: null,
      resultFile: `montages/${id}.mp4`,
      resultThumbnailFile: `montages/${id}.jpg`,
      resultDurationMs: 1000,
      ...shared(ownerId, visibility, sharedWith),
    });
    return { postcard, montage };
  }

  it('la confirmation de suppression cite cartes postales et montages, comptés pour la seule identité affichée', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id]), me.id);
    const other = await createTrip(tripInput([lea.id]), me.id);
    const { postcard, montage } = keepsakes(trip.id);

    // Rien à compter : le texte cite quand même les cartes et les montages, et conseille Photos.
    const plain = tripDeleteMessage(trip, me.id, { postcards: [], montages: [] });
    expect(plain).toContain('cartes postales et montages vidéo');
    expect(plain).toContain('Enregistrez d’abord dans Photos ce que vous voulez garder.');
    expect(plain).not.toContain('notamment');

    const postcards = [
      postcard('mienne', me.id),
      postcard('lea-groupe', lea.id, 'group'),
      postcard('lea-moi', lea.id, 'custom', [me.id]),
      // Privées ou partagées à d'autres : jamais comptées, même pas devinables.
      postcard('lea-secret', lea.id),
      postcard('lea-malik', lea.id, 'custom', [malik.id]),
      { ...postcard('ailleurs', me.id), tripId: other.id },
    ];
    const montages = [montage('mon-film', me.id), montage('film-lea', lea.id), montage('film-malik', malik.id, 'custom', [lea.id])];
    expect(tripDeleteMessage(trip, me.id, { postcards, montages })).toBe(
      'Êtes-vous sûr ? Les listes, dépenses, albums, billets, événements, messages, cartes postales et montages vidéo de ce voyage seront ' +
        'supprimés, avec leurs photos et leurs vidéos. Vous perdrez notamment 3 cartes postales et 1 montage vidéo. ' +
        'Enregistrez d’abord dans Photos ce que vous voulez garder. Cette action est définitive.',
    );
    expect(plain).not.toContain('autres participants');
    expect(tripDeleteMessage(trip, me.id, { postcards: [], montages: [], shared: true })).toContain('disparaîtra aussi chez les autres participants');
    // Seulement des montages visibles : pas de « 0 carte postale ».
    expect(tripDeleteMessage(trip, me.id, { postcards: [postcards[3]], montages })).toContain(
      'Vous perdrez notamment 1 montage vidéo.',
    );
  });

  it('supprimer le voyage efface aussi les cartes et montages d’un participant retiré, fichiers compris', async () => {
    const me = await createDeviceUser('Camille');
    const [lea, malik] = await ensureSimulatedTravelers();
    const trip = await createTrip(tripInput([lea.id, malik.id]), me.id);
    const { postcard, montage } = keepsakes(trip.id);
    db.insert('postcards', postcard('carte-lea', lea.id, 'group'));
    db.insert('montages', montage('film-lea', lea.id, 'group'));
    await removeMember(trip.id, lea.id, me.id);
    // Ils restent à Léa (personne n'en hérite)…
    expect(db.get('postcards', 'carte-lea')).toMatchObject({ ownerId: lea.id, visibility: 'group' });
    expect(db.get('montages', 'film-lea')).toMatchObject({ ownerId: lea.id, visibility: 'group' });
    // … mais la suppression du voyage les efface quand même, avec leurs fichiers.
    await deleteTrip(trip.id, me.id);
    expect(db.list('postcards')).toHaveLength(0);
    expect(db.list('montages')).toHaveLength(0);
    const deleted = (deleteFile as jest.Mock).mock.calls.map((call) => call[0]).sort();
    expect(deleted).toEqual([
      'montages/film-lea.jpg',
      'montages/film-lea.mp4',
      'postcards/carte-lea-recto.jpg',
      'postcards/carte-lea-verso.jpg',
    ]);
  });
});

describe('voyage de démonstration', () => {
  it('crée un week-end à Rome dans quelques semaines, avec les trois voyageurs simulés', async () => {
    const me = await completeOnboarding('Camille');
    const trip = await createDemoTrip(me.id);
    const [lea, malik, chloe] = await ensureSimulatedTravelers();
    expect(trip).toMatchObject({ name: DEMO_TRIP_NAME, createdBy: me.id, baseCurrency: 'EUR', timezone: 'Europe/Rome' });
    expect(trip.memberIds).toEqual([me.id, lea.id, malik.id, chloe.id]);
    const startsInDays = (new Date(`${trip.startDate}T12:00:00`).getTime() - Date.now()) / 86_400_000;
    expect(startsInDays).toBeGreaterThan(19);
    expect(startsInDays).toBeLessThan(29);
    expect(new Date(`${trip.startDate}T12:00:00`).getDay()).toBe(5);
    expect(syncScheduledReminders).toHaveBeenCalled();
  });

  it('ne crée pas un second voyage de démonstration', async () => {
    const me = await completeOnboarding('Camille');
    const first = await createDemoTrip(me.id);
    const second = await createDemoTrip(me.id);
    expect(second.id).toBe(first.id);
    expect(db.list('trips')).toHaveLength(1);
    await expectError(createDemoTrip('inconnu'), 'not-found');
  });

  it('respecte les invariants des données (parts, auteurs, coches, rappels)', async () => {
    const me = await completeOnboarding('Camille');
    const trip = await createDemoTrip(me.id);
    const members = new Set(trip.memberIds);

    const expenses = db.list('expenses');
    expect(expenses.filter((expense) => expense.kind === 'expense' && expense.visibility === 'group').length).toBeGreaterThanOrEqual(5);
    expect(expenses.filter((expense) => expense.visibility === 'private')).toHaveLength(1);
    expect(expenses.filter((expense) => expense.kind === 'settlement')).toHaveLength(1);
    expect(expenses.some((expense) => expense.currency !== trip.baseCurrency && expense.rateToBase !== 1)).toBe(true);
    expect(new Set(expenses.map((expense) => expense.paidBy)).size).toBe(4);
    for (const expense of expenses) {
      const sum = expense.shares.reduce((total, share) => total + share.amountMinor, 0);
      expect(sum).toBe(expense.amountMinor);
      expect(expense.shares.every((share) => Number.isInteger(share.amountMinor) && members.has(share.userId))).toBe(true);
      expect(members.has(expense.paidBy)).toBe(true);
      expect(expense.tripId).toBe(trip.id);
    }

    const items = db.list('checklistItems');
    expect(new Set(items.filter((item) => item.done).map((item) => item.doneBy)).size).toBeGreaterThanOrEqual(3);
    for (const item of items) {
      expect(item.done).toBe(item.doneBy !== null);
      expect(item.done).toBe(item.doneAt !== null);
      expect(db.get('checklists', item.checklistId)).toBeDefined();
    }

    const events = db.list('planEvents');
    expect(events.map((event) => event.type).sort()).toEqual(['activity', 'activity', 'activity', 'activity', 'activity', 'activity', 'flight', 'lodging']);
    expect(events.map((event) => event.visibility).sort()).toEqual(['group', 'group', 'group', 'group', 'group', 'group', 'private', 'private']);
    for (const event of events) {
      expect(event.reminders.length).toBeGreaterThan(0);
      expect(new Set(event.reminders.map((reminder) => reminder.id)).size).toBe(event.reminders.length);
      expect(Number.isNaN(Date.parse(event.startsAt))).toBe(false);
      expect(event.endsAt && event.endsAt > event.startsAt).toBeTruthy();
    }

    expect(db.list('albums').map((album) => album.visibility).sort()).toEqual(['group', 'private']);
    expect(db.list('media')).toHaveLength(0);
    expect(db.list('tickets')).toMatchObject([{ file: null, fileKind: null, ownerId: me.id }]);

    const messages = db.list('messages');
    expect(messages.length).toBeGreaterThanOrEqual(12);
    expect(messages.filter((message) => Object.keys(message.reactions).length > 0).length).toBeGreaterThanOrEqual(3);
    expect(messages.filter((message) => !message.readBy.includes(me.id))).toHaveLength(2);
    expect(messages.every((message) => members.has(message.senderId) && message.status === 'sent')).toBe(true);
  });

  it('montre des choses différentes selon l’identité (privé / partagé)', async () => {
    const me = await completeOnboarding('Camille');
    const trip = await createDemoTrip(me.id);
    const [lea, malik] = await ensureSimulatedTravelers();
    const titlesFor = (userId: string) =>
      db
        .list('checklists', (list) => canView(list, userId, trip))
        .map((list) => list.title)
        .sort();

    expect(titlesFor(me.id)).toEqual(['Affaires communes', 'Ma valise']);
    expect(titlesFor(lea.id)).toEqual(['Affaires communes', 'Surprise pour l’anniversaire de Malik']);
    expect(titlesFor(malik.id)).toEqual(['Affaires communes']);

    const visibleCount = (table: 'expenses' | 'albums' | 'planEvents' | 'tickets', userId: string) =>
      db.list(table, (row) => canView(row, userId, trip)).length;
    expect(visibleCount('expenses', me.id)).toBe(visibleCount('expenses', lea.id) + 1);
    expect(visibleCount('albums', me.id)).toBe(2);
    expect(visibleCount('albums', lea.id)).toBe(1);
    expect(visibleCount('planEvents', me.id)).toBe(8);
    expect(visibleCount('planEvents', malik.id)).toBe(6);
    expect(visibleCount('tickets', me.id)).toBe(1);
    expect(visibleCount('tickets', lea.id)).toBe(0);
  });
});
