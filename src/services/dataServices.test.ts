/**
 * Tests des services d'écriture : on vérifie surtout que les règles
 * privé / partagé sont appliquées à CHAQUE écriture, pour chaque participant.
 */
import { catalogPlace } from '@/data/catalog';
import { db } from '@/data/db';
import { session } from '@/data/session';
import { syncState } from '@/data/syncState';
import { computeBalances, simplifyDebts } from '@/domain/balances';
import { splitEqually } from '@/domain/splits';
import { makeTrip } from '@/domain/testing';
import type { ID, User } from '@/domain/types';

import * as albums from './albums';
import * as chat from './chat';
import { sendAttachmentToChat, sendPlaceToChat } from './chatShare';
import * as checklists from './checklists';
import { ServiceError } from './errors';
import * as expenses from './expenses';
import { deleteFile } from './files';
import { syncScheduledReminders } from './notifications';
import * as planning from './planning';
import { setPlanEventAttendance } from './planningGroups';
import { collectRemindersFor, setReminderDetails } from './reminderSync';
import * as tickets from './tickets';
import * as trips from './trips';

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
const GROUP = { visibility: 'group' as const, sharedWith: [] };
const PRIVATE = { visibility: 'private' as const, sharedWith: [] };

function user(id: ID, isSimulated: boolean): User {
  return { id, createdAt: 'x', updatedAt: 'x', name: id, color: '#000000', isSimulated };
}

async function expectError(promise: Promise<unknown>, code: ServiceError['code']) {
  await expect(promise).rejects.toMatchObject({ name: 'ServiceError', code });
}

beforeEach(() => {
  jest.clearAllMocks();
  chat.cancelSimulatedReplies();
  chat.setChatTransport(null);
  db.reset();
  session.reset();
  syncState.reset();
  session.set({ deviceUserId: 'me', currentUserId: 'me', onboardingDone: true, simulateReplies: false });
  db.insert('users', user('me', false));
  db.insert('users', user('lea', true));
  db.insert('users', user('malik', true));
  db.insert('users', user('intrus', false));
  db.insert('trips', makeTrip({ id: TRIP, memberIds: ['me', 'lea', 'malik'] }));
});

describe('listes', () => {
  const input = { tripId: TRIP, title: 'Ma valise', kind: 'packing' as const, templateKey: 'packing-beach' };

  it('crée une liste PRIVÉE par défaut, pré-remplie depuis le modèle', async () => {
    const list = await checklists.createChecklist(input, 'me');
    expect(list).toMatchObject({ ownerId: 'me', visibility: 'private', sharedWith: [], templateKey: 'packing-beach' });
    const items = db.list('checklistItems', (item) => item.checklistId === list.id);
    expect(items.length).toBeGreaterThan(20);
    expect(items.every((item) => !item.done && item.addedBy === 'me')).toBe(true);
  });

  it('valise sur mesure : quantités selon la durée, saison et activités ; jamais pour une to-do', async () => {
    const packing = { days: 3, nights: 2, people: 2, seasons: ['winter' as const], activities: ['nightlife' as const] };
    const list = await checklists.createChecklist({ ...input, packing }, 'me');
    const items = db.list('checklistItems', (item) => item.checklistId === list.id);
    expect(items.find((item) => item.label === 'T-shirts')?.quantity).toBe(3);
    expect(items.some((item) => item.label === 'Bonnet, gants et écharpe')).toBe(true);
    expect(items.some((item) => item.label === 'Bouchons d’oreilles')).toBe(true);
    const todo = await checklists.createChecklist(
      { ...input, kind: 'todo', templateKey: 'todo-departure', packing },
      'me',
    );
    expect(db.list('checklistItems', (item) => item.checklistId === todo.id).some((item) => item.label.startsWith('Bonnet'))).toBe(false);
  });

  it('refuse une personne extérieure au voyage et un titre vide', async () => {
    await expectError(checklists.createChecklist(input, 'intrus'), 'forbidden');
    await expectError(checklists.createChecklist({ ...input, title: '   ' }, 'me'), 'invalid');
  });

  it('une liste privée est intouchable par les autres ; partagée, chacun peut cocher', async () => {
    const list = await checklists.createChecklist(input, 'me');
    const [first] = db.list('checklistItems', (item) => item.checklistId === list.id);
    await expectError(checklists.toggleChecklistItem(first.id, 'lea'), 'forbidden');
    await expectError(checklists.addChecklistItem(list.id, { label: 'Livre', category: 'misc' }, 'lea'), 'forbidden');

    await checklists.setChecklistShare(list.id, GROUP, 'me');
    const checked = await checklists.toggleChecklistItem(first.id, 'lea');
    expect(checked).toMatchObject({ done: true, doneBy: 'lea' });
    expect(checked.doneAt).not.toBeNull();
    const added = await checklists.addChecklistItem(list.id, { label: ' Livre ', category: 'misc', quantity: 2.4 }, 'malik');
    expect(added).toMatchObject({ label: 'Livre', addedBy: 'malik', quantity: 2 });

    const unchecked = await checklists.toggleChecklistItem(first.id, 'malik');
    expect(unchecked).toMatchObject({ done: false, doneBy: null, doneAt: null });
  });

  it('seul le propriétaire renomme, supprime ou change le partage, même sur une liste partagée', async () => {
    const list = await checklists.createChecklist({ ...input, share: GROUP }, 'me');
    await expectError(checklists.renameChecklist(list.id, 'Piratée', 'lea'), 'forbidden');
    await expectError(checklists.setChecklistShare(list.id, PRIVATE, 'lea'), 'forbidden');
    await expectError(checklists.deleteChecklist(list.id, 'lea'), 'forbidden');
    await expectError(checklists.deleteDoneItems(list.id, 'lea'), 'forbidden');
    expect((await checklists.renameChecklist(list.id, 'Valise commune', 'me')).title).toBe('Valise commune');
  });

  it('repasser en privé retire immédiatement l’accès aux autres', async () => {
    const list = await checklists.createChecklist({ ...input, share: GROUP }, 'me');
    const [first] = db.list('checklistItems', (item) => item.checklistId === list.id);
    await checklists.toggleChecklistItem(first.id, 'lea');
    await checklists.setChecklistShare(list.id, PRIVATE, 'me');
    await expectError(checklists.toggleChecklistItem(first.id, 'lea'), 'forbidden');
  });

  it('partage à certains participants seulement', async () => {
    const list = await checklists.createChecklist(input, 'me');
    const shared = await checklists.setChecklistShare(list.id, { visibility: 'custom', sharedWith: ['lea', 'intrus', 'me'] }, 'me');
    expect(shared).toMatchObject({ visibility: 'custom', sharedWith: ['lea'] });
    const [first] = db.list('checklistItems', (item) => item.checklistId === list.id);
    await expect(checklists.toggleChecklistItem(first.id, 'lea')).resolves.toMatchObject({ done: true });
    await expectError(checklists.toggleChecklistItem(first.id, 'malik'), 'forbidden');
    // Partager « à certains » sans personne de valide = rester privé.
    const none = await checklists.setChecklistShare(list.id, { visibility: 'custom', sharedWith: ['intrus'] }, 'me');
    expect(none.visibility).toBe('private');
  });

  it('décoche tout, supprime les lignes faites, supprime la liste et ses lignes', async () => {
    const list = await checklists.createChecklist(input, 'me');
    const items = db.list('checklistItems', (item) => item.checklistId === list.id);
    await checklists.toggleChecklistItem(items[0].id, 'me');
    await checklists.toggleChecklistItem(items[1].id, 'me');
    expect(await checklists.deleteDoneItems(list.id, 'me')).toBe(2);
    await checklists.toggleChecklistItem(items[2].id, 'me');
    expect(await checklists.uncheckAllItems(list.id, 'me')).toBe(1);
    await checklists.deleteChecklist(list.id, 'me');
    expect(db.get('checklists', list.id)).toBeUndefined();
    expect(db.list('checklistItems', (item) => item.checklistId === list.id)).toHaveLength(0);
  });

  it('copie une liste partagée : la copie est à moi, privée et décochée', async () => {
    const list = await checklists.createChecklist({ ...input, share: GROUP }, 'me');
    const [first] = db.list('checklistItems', (item) => item.checklistId === list.id);
    await checklists.toggleChecklistItem(first.id, 'me');
    const copy = await checklists.duplicateChecklist(list.id, 'Valise de Léa', 'lea');
    expect(copy).toMatchObject({ ownerId: 'lea', visibility: 'private' });
    const copied = db.list('checklistItems', (item) => item.checklistId === copy.id);
    expect(copied).toHaveLength(db.list('checklistItems', (item) => item.checklistId === list.id).length);
    expect(copied.every((item) => !item.done && item.addedBy === 'lea')).toBe(true);
    // On ne peut pas copier une liste qu'on ne voit pas.
    const secret = await checklists.createChecklist(input, 'me');
    await expectError(checklists.duplicateChecklist(secret.id, 'Vol', 'lea'), 'forbidden');
  });
});

describe('dépenses', () => {
  const dinner = {
    title: 'Restaurant',
    amountMinor: 9000,
    currency: 'EUR',
    paidBy: 'me',
    splitMode: 'equal' as const,
    shares: splitEqually(9000, ['me', 'lea', 'malik']),
    category: 'food' as const,
    date: '2027-05-12',
  };

  it('crée une dépense commune, partagée au groupe d’office', async () => {
    const expense = await expenses.createExpense(TRIP, dinner, 'me');
    expect(expense).toMatchObject({ visibility: 'group', ownerId: 'me', rateToBase: 1, kind: 'expense' });
    expect(computeBalances(db.list('expenses'), ['me', 'lea', 'malik'], 'EUR')).toEqual({ me: 6000, lea: -3000, malik: -3000 });
  });

  it('le départ de son auteur ne change pas l’auteur d’une dépense commune (comme la base)', async () => {
    const expense = await expenses.createExpense(TRIP, { ...dinner, shares: splitEqually(9000, ['me', 'lea']) }, 'malik');
    await trips.removeMember(TRIP, 'malik', 'me');
    expect(db.get('expenses', expense.id)).toMatchObject({ ownerId: 'malik', visibility: 'group' });
    // Elle reste modifiable par le groupe.
    await expect(expenses.updateExpense(expense.id, { ...dinner, title: 'Dîner', shares: splitEqually(9000, ['me', 'lea']) }, 'lea')).resolves.toMatchObject({ title: 'Dîner' });
  });

  it('refuse les saisies incohérentes', async () => {
    await expectError(expenses.createExpense(TRIP, { ...dinner, amountMinor: 0 }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, { ...dinner, title: ' ' }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, { ...dinner, date: '12/05/2027' }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, { ...dinner, shares: splitEqually(8000, ['me', 'lea']) }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, { ...dinner, paidBy: 'intrus' }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, { ...dinner, shares: splitEqually(9000, ['me', 'intrus']) }, 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, dinner, 'intrus'), 'forbidden');
    expect(db.list('expenses')).toHaveLength(0);
  });

  it('une dépense perso est privée, payée par moi pour moi, et hors des comptes', async () => {
    const souvenir = await expenses.createExpense(TRIP, { ...dinner, title: 'Souvenir', paidBy: 'lea', isPrivate: true }, 'me');
    expect(souvenir).toMatchObject({ visibility: 'private', ownerId: 'me', paidBy: 'me' });
    expect(souvenir.shares).toEqual([{ userId: 'me', amountMinor: 9000, weight: 1 }]);
    expect(computeBalances(db.list('expenses'), ['me', 'lea', 'malik'], 'EUR')).toEqual({ me: 0, lea: 0, malik: 0 });
    await expectError(expenses.updateExpense(souvenir.id, { ...dinner, isPrivate: true }, 'lea'), 'forbidden');
    await expectError(expenses.deleteExpense(souvenir.id, 'lea'), 'forbidden');
  });

  it('tout participant corrige une dépense commune, mais seul son auteur la rend perso', async () => {
    const expense = await expenses.createExpense(TRIP, dinner, 'me');
    const fixed = await expenses.updateExpense(
      expense.id,
      { ...dinner, amountMinor: 9300, shares: splitEqually(9300, ['me', 'lea', 'malik']) },
      'lea',
    );
    expect(fixed).toMatchObject({ amountMinor: 9300, ownerId: 'me', visibility: 'group' });
    await expectError(expenses.updateExpense(expense.id, { ...dinner, isPrivate: true }, 'lea'), 'forbidden');
    const mine = await expenses.updateExpense(expense.id, { ...dinner, isPrivate: true }, 'me');
    expect(mine).toMatchObject({ visibility: 'private', paidBy: 'me' });
    await expenses.updateExpense(expense.id, dinner, 'me');
    await expenses.deleteExpense(expense.id, 'malik');
    expect(db.list('expenses')).toHaveLength(0);
  });

  it('propose un taux pour une devise étrangère et garde 1 pour la devise du voyage', async () => {
    const usd = await expenses.createExpense(TRIP, { ...dinner, currency: 'USD' }, 'me');
    expect(usd.rateToBase).toBeCloseTo(0.92, 5);
    const custom = await expenses.createExpense(TRIP, { ...dinner, currency: 'USD', rateToBase: 0.9 }, 'me');
    expect(custom.rateToBase).toBe(0.9);
    const eur = await expenses.createExpense(TRIP, { ...dinner, rateToBase: 5 }, 'me');
    expect(eur.rateToBase).toBe(1);
    await expectError(expenses.createExpense(TRIP, { ...dinner, currency: 'USD', rateToBase: 0 }, 'me'), 'invalid');
  });

  it('enregistre les remboursements proposés et remet tout le monde à zéro', async () => {
    await expenses.createExpense(TRIP, dinner, 'me');
    const members = ['me', 'lea', 'malik'];
    for (const transfer of simplifyDebts(computeBalances(db.list('expenses'), members, 'EUR'))) {
      const settlement = await expenses.recordSettlement(TRIP, transfer, 'lea', '2027-05-16');
      expect(settlement).toMatchObject({ kind: 'settlement', visibility: 'group', ownerId: 'lea' });
    }
    expect(computeBalances(db.list('expenses'), members, 'EUR')).toEqual({ me: 0, lea: 0, malik: 0 });
    await expectError(expenses.recordSettlement(TRIP, { from: 'lea', to: 'lea', amountMinor: 100 }, 'me'), 'invalid');
    await expectError(expenses.recordSettlement(TRIP, { from: 'lea', to: 'intrus', amountMinor: 100 }, 'me'), 'invalid');
    const [settlement] = db.list('expenses', (expense) => expense.kind === 'settlement');
    await expectError(expenses.updateExpense(settlement.id, dinner, 'me'), 'invalid');
  });

  it('remboursement partiel : ce qui reste dû est recalculé', async () => {
    await expenses.createExpense(TRIP, dinner, 'me');
    await expenses.recordSettlement(TRIP, { from: 'lea', to: 'me', amountMinor: 1000 }, 'lea');
    const balances = () => computeBalances(db.list('expenses'), ['me', 'lea', 'malik'], 'EUR');
    expect(balances()).toEqual({ me: 5000, lea: -2000, malik: -3000 });
    await expenses.recordSettlement(TRIP, { from: 'lea', to: 'me', amountMinor: 2000 }, 'me');
    expect(balances().lea).toBe(0);
  });

  it('une modification dit par qui et quand ; enregistrer sans rien changer ne dit rien', async () => {
    const expense = await expenses.createExpense(TRIP, dinner, 'me');
    expect(expense).not.toHaveProperty('editedBy');
    const same = await expenses.updateExpense(expense.id, dinner, 'lea');
    expect(same).toEqual(expense);

    const before = Date.now();
    const changed = await expenses.updateExpense(expense.id, { ...dinner, title: 'Pizzeria' }, 'lea');
    expect(changed).toMatchObject({ title: 'Pizzeria', ownerId: 'me', editedBy: 'lea' });
    expect(Date.parse(changed.editedAt ?? '')).toBeGreaterThanOrEqual(before);
  });

  it('partager une dépense perso n’est pas une modification : les autres la découvrent', async () => {
    const mine = await expenses.createExpense(TRIP, { ...dinner, isPrivate: true }, 'me');
    expect(await expenses.updateExpense(mine.id, dinner, 'me')).not.toHaveProperty('editedBy');
  });
});

describe('dépenses avec un ami sans l’app', () => {
  const paulId = async () => (await trips.setPlannedGuests(TRIP, ['Paul', 'Nina'], 'me')).plannedGuests?.[0]?.id as ID;
  const members = ['me', 'lea', 'malik'];
  const withPaul = (paul: ID, paidBy: ID) => ({
    title: 'Dîner',
    amountMinor: 8000,
    currency: 'EUR',
    paidBy,
    splitMode: 'equal' as const,
    shares: splitEqually(8000, [...members, paul]),
    category: 'food' as const,
    date: '2027-05-12',
  });

  it('il peut avoir payé et avoir une part ; son prénom est gardé avec la dépense', async () => {
    const paul = await paulId();
    const expense = await expenses.createExpense(TRIP, withPaul(paul, paul), 'lea');
    expect(expense).toMatchObject({ paidBy: paul, ownerId: 'lea', guests: [{ id: paul, name: 'Paul' }] });
    expect(computeBalances(db.list('expenses'), members, 'EUR')).toEqual({ me: -2000, lea: -2000, malik: -2000, [paul]: 6000 });
    // Une dépense sans lui n'écrit rien de plus.
    const plain = await expenses.createExpense(TRIP, { ...withPaul(paul, 'me'), shares: splitEqually(8000, members) }, 'me');
    expect(plain).not.toHaveProperty('guests');
  });

  it('on peut noter qu’il a remboursé, ou qu’on l’a remboursé', async () => {
    const paul = await paulId();
    await expenses.createExpense(TRIP, withPaul(paul, 'me'), 'me');
    const settlement = await expenses.recordSettlement(TRIP, { from: paul, to: 'me', amountMinor: 500 }, 'me');
    expect(settlement).toMatchObject({ kind: 'settlement', paidBy: paul, ownerId: 'me', guests: [{ id: paul, name: 'Paul' }] });
  });

  it('une personne inconnue du voyage est toujours refusée', async () => {
    const paul = await paulId();
    await expectError(expenses.createExpense(TRIP, withPaul(paul, 'intrus'), 'me'), 'invalid');
    await expectError(expenses.createExpense(TRIP, withPaul('inconnu', 'me'), 'me'), 'invalid');
  });

  it('voyage en ligne en clair : la base le refuserait, l’app ne l’accepte donc pas', async () => {
    const paul = await paulId();
    syncState.set({ onlineTripIds: [TRIP] });
    expect(expenses.canCountGuests(TRIP)).toBe(false);
    await expectError(expenses.createExpense(TRIP, withPaul(paul, 'me'), 'me'), 'invalid');
    syncState.set({ sealedTripIds: [TRIP] });
    expect(expenses.canCountGuests(TRIP)).toBe(true);
    await expect(expenses.createExpense(TRIP, withPaul(paul, 'me'), 'me')).resolves.toMatchObject({ paidBy: 'me' });
  });

  it('cité dans les comptes, il ne quitte pas la liste des personnes prévues', async () => {
    const paul = await paulId();
    await expenses.createExpense(TRIP, withPaul(paul, 'me'), 'me');
    await expectError(trips.setPlannedGuests(TRIP, ['Nina'], 'me'), 'invalid');
    expect((await trips.setPlannedGuests(TRIP, ['Paul'], 'me')).plannedGuests).toEqual([{ id: paul, name: 'Paul' }]);
  });

  it('il a rejoint le voyage : ce qu’il a payé, ses parts et ses remboursements passent à son compte', async () => {
    const paul = await paulId();
    await expenses.createExpense(TRIP, withPaul(paul, paul), 'me');
    await expenses.recordSettlement(TRIP, { from: 'lea', to: paul, amountMinor: 700 }, 'lea');
    await expenses.createExpense(TRIP, { ...withPaul(paul, 'me'), title: 'Perso', isPrivate: true }, 'me');
    const before = computeBalances(db.list('expenses'), members, 'EUR');
    await expectError(Promise.resolve().then(() => expenses.giveGuestExpenses(TRIP, paul, 'intrus', 'me')), 'invalid');

    db.update('trips', TRIP, { memberIds: [...members, 'intrus'] });
    expect(expenses.giveGuestExpenses(TRIP, paul, 'intrus', 'me')).toBe(2);
    const after = computeBalances(db.list('expenses'), [...members, 'intrus'], 'EUR');
    expect(after).toEqual({ me: before.me, lea: before.lea, malik: before.malik, intrus: before[paul] });
    // Sa place parmi les personnes prévues est rendue, et rien n'est marqué « modifié ».
    expect(db.get('trips', TRIP)?.plannedGuests?.map((guest) => guest.name)).toEqual(['Nina']);
    expect(db.list('expenses').every((row) => row.editedBy === undefined)).toBe(true);
    // Le refaire ne change plus rien.
    expect(expenses.giveGuestExpenses(TRIP, paul, 'intrus', 'me')).toBe(0);
  });
});

describe('albums et médias', () => {
  const photo = (file: string) => ({
    kind: 'photo' as const,
    file,
    thumbnailFile: null,
    width: 4000,
    height: 3000,
    durationMs: null,
    sizeBytes: 1000,
    takenAt: '2027-05-12T10:00:00.000Z',
  });

  it('crée un album PRIVÉ par défaut : les autres ne peuvent rien y ajouter', async () => {
    const album = await albums.createAlbum({ tripId: TRIP, name: 'Mes photos' }, 'me');
    expect(album).toMatchObject({ visibility: 'private', ownerId: 'me', coverKey: 'city' });
    await expectError(albums.addMediaToAlbum(album.id, [photo('media/a.jpg')], 'lea'), 'forbidden');
    await expectError(albums.createAlbum({ tripId: TRIP, name: 'X' }, 'intrus'), 'forbidden');
  });

  it('dans un album partagé chacun ajoute ses médias, signés de son nom', async () => {
    const album = await albums.createAlbum({ tripId: TRIP, name: 'Rome', share: GROUP }, 'me');
    const [mine] = await albums.addMediaToAlbum(album.id, [photo('media/a.jpg')], 'me');
    const [hers] = await albums.addMediaToAlbum(album.id, [photo('media/b.jpg')], 'lea');
    expect([mine.authorId, hers.authorId]).toEqual(['me', 'lea']);
    // Malik ne peut pas retirer la photo de Léa ; Léa oui ; moi aussi (c'est mon album).
    await expectError(albums.deleteMedia([hers.id], 'malik'), 'forbidden');
    await albums.deleteMedia([hers.id], 'me');
    expect(db.get('media', hers.id)).toBeUndefined();
    expect(deleteFile).toHaveBeenCalledWith('media/b.jpg');
    // Seul le propriétaire renomme, supprime ou change le partage de l'album.
    await expectError(albums.updateAlbum(album.id, { name: 'Piraté' }, 'lea'), 'forbidden');
    await expectError(albums.setAlbumShare(album.id, PRIVATE, 'lea'), 'forbidden');
    await expectError(albums.deleteAlbum(album.id, 'lea'), 'forbidden');
  });

  it('seul l’auteur déplace son média', async () => {
    const shared = await albums.createAlbum({ tripId: TRIP, name: 'Rome', share: GROUP }, 'me');
    const myPrivate = await albums.createAlbum({ tripId: TRIP, name: 'Perso' }, 'me');
    const [hers] = await albums.addMediaToAlbum(shared.id, [photo('media/lea.jpg')], 'lea');
    // Même propriétaire de l'album, je ne peux pas « escamoter » la photo de Léa dans mon album privé.
    await expectError(albums.moveMedia([hers.id], myPrivate.id, 'me'), 'needs-author');
    const leaPrivate = await albums.createAlbum({ tripId: TRIP, name: 'Léa perso' }, 'lea');
    const [moved] = await albums.moveMedia([hers.id], leaPrivate.id, 'lea');
    expect(moved.albumId).toBe(leaPrivate.id);
    // Léa ne peut pas déplacer vers un album qu'elle ne voit pas.
    await expectError(albums.moveMedia([hers.id], myPrivate.id, 'lea'), 'forbidden');
  });

  it('copier le média d’un autre ne peut jamais élargir son public', async () => {
    const duo = await albums.createAlbum(
      { tripId: TRIP, name: 'Léa et moi', share: { visibility: 'custom', sharedWith: ['lea'] } },
      'me',
    );
    const everyone = await albums.createAlbum({ tripId: TRIP, name: 'Tout le monde', share: GROUP }, 'me');
    const myPrivate = await albums.createAlbum({ tripId: TRIP, name: 'Perso' }, 'me');
    const [hers] = await albums.addMediaToAlbum(duo.id, [photo('media/lea.jpg')], 'lea');

    // Moi → album du groupe : Malik verrait la photo de Léa. Refusé.
    await expectError(albums.copyMedia([hers.id], everyone.id, 'me'), 'needs-author');
    expect(db.list('media', (media) => media.albumId === everyone.id)).toHaveLength(0);
    // Moi → mon album privé : je la voyais déjà. Accepté, Léa reste l'auteur.
    const [copy] = await albums.copyMedia([hers.id], myPrivate.id, 'me');
    expect(copy).toMatchObject({ albumId: myPrivate.id, authorId: 'lea', file: 'media/lea.jpg' });
    expect(copy.id).not.toBe(hers.id);
    // Léa décide elle-même de la montrer à tous. Accepté.
    await expect(albums.copyMedia([hers.id], everyone.id, 'lea')).resolves.toHaveLength(1);
    // Malik ne voit pas l'album d'origine : il ne peut rien en copier.
    await expectError(albums.copyMedia([hers.id], everyone.id, 'malik'), 'forbidden');
  });

  it('copier puis partager l’album ne contourne pas la règle : l’auteur décide', async () => {
    const duo = await albums.createAlbum(
      { tripId: TRIP, name: 'Léa et moi', share: { visibility: 'custom', sharedWith: ['lea'] } },
      'me',
    );
    const myPrivate = await albums.createAlbum({ tripId: TRIP, name: 'Perso' }, 'me');
    const [hers] = await albums.addMediaToAlbum(duo.id, [photo('media/lea.jpg')], 'lea');
    const [copy] = await albums.copyMedia([hers.id], myPrivate.id, 'me');
    // Mon album privé contient maintenant une photo de Léa : je ne peux plus l'ouvrir à d'autres.
    await expectError(albums.setAlbumShare(myPrivate.id, GROUP, 'me'), 'needs-author');
    await expectError(
      albums.setAlbumShare(myPrivate.id, { visibility: 'custom', sharedWith: ['malik'] }, 'me'),
      'needs-author',
    );
    expect(db.get('albums', myPrivate.id)).toMatchObject({ visibility: 'private' });
    // Même chose pour l'album à deux : l'élargir au groupe montrerait la photo de Léa à Malik.
    await expectError(albums.setAlbumShare(duo.id, GROUP, 'me'), 'needs-author');
    // Rendre l'album à l'auteure elle-même n'élargit rien : accepté.
    await expect(
      albums.setAlbumShare(myPrivate.id, { visibility: 'custom', sharedWith: ['lea'] }, 'me'),
    ).resolves.toMatchObject({ visibility: 'custom', sharedWith: ['lea'] });
    // Sans la photo de Léa, je partage comme je veux.
    await albums.deleteMedia([copy.id], 'me');
    await expect(albums.setAlbumShare(myPrivate.id, GROUP, 'me')).resolves.toMatchObject({ visibility: 'group' });
  });

  it('personne ne perd l’accès à ses propres photos quand le partage d’un album se réduit', async () => {
    const shared = await albums.createAlbum({ tripId: TRIP, name: 'Tous ensemble', share: GROUP }, 'me');
    const [hers] = await albums.addMediaToAlbum(shared.id, [photo('media/lea.jpg')], 'lea');
    // Passer en privé cacherait à Léa sa propre photo, sans retour possible : refusé.
    await expectError(albums.setAlbumShare(shared.id, PRIVATE, 'me'), 'invalid');
    await expectError(albums.setAlbumShare(shared.id, { visibility: 'custom', sharedWith: ['malik'] }, 'me'), 'invalid');
    expect(db.get('albums', shared.id)).toMatchObject({ visibility: 'group' });
    // Réduire en gardant l'auteure reste permis (Malik et Chloé n'ont rien dans l'album)…
    await expect(
      albums.setAlbumShare(shared.id, { visibility: 'custom', sharedWith: ['lea'] }, 'me'),
    ).resolves.toMatchObject({ visibility: 'custom' });
    // …mais revenir au groupe montrerait de nouveau sa photo à d'autres : c'est à elle de le décider.
    await expectError(albums.setAlbumShare(shared.id, GROUP, 'me'), 'needs-author');
    // Une fois sa photo retirée, tout redevient possible.
    await albums.deleteMedia([hers.id], 'me');
    await expect(albums.setAlbumShare(shared.id, PRIVATE, 'me')).resolves.toMatchObject({ visibility: 'private' });
    await expect(albums.setAlbumShare(shared.id, GROUP, 'me')).resolves.toMatchObject({ visibility: 'group' });
  });

  it('« groupe » est toujours plus large que « certaines personnes », même si ce sont les mêmes aujourd’hui', async () => {
    // Tous les participants actuels, nommés un par un : un futur participant n'y serait pas.
    const named = await albums.createAlbum(
      { tripId: TRIP, name: 'Nommés', share: { visibility: 'custom', sharedWith: ['lea', 'malik'] } },
      'me',
    );
    const everyone = await albums.createAlbum({ tripId: TRIP, name: 'Groupe', share: GROUP }, 'me');
    const [hers] = await albums.addMediaToAlbum(named.id, [photo('media/lea.jpg')], 'lea');
    await expectError(albums.setAlbumShare(named.id, GROUP, 'me'), 'needs-author');
    await expectError(albums.copyMedia([hers.id], everyone.id, 'me'), 'needs-author');
    // L'auteure, elle, peut la copier dans l'album du groupe.
    await expect(albums.copyMedia([hers.id], everyone.id, 'lea')).resolves.toHaveLength(1);
  });

  it('ne supprime le fichier que lorsque la dernière copie disparaît', async () => {
    const first = await albums.createAlbum({ tripId: TRIP, name: 'A' }, 'me');
    const second = await albums.createAlbum({ tripId: TRIP, name: 'B' }, 'me');
    const [original] = await albums.addMediaToAlbum(first.id, [photo('media/a.jpg')], 'me');
    const [copy] = await albums.copyMedia([original.id], second.id, 'me');
    await albums.deleteMedia([original.id], 'me');
    expect(deleteFile).not.toHaveBeenCalled();
    await albums.deleteMedia([copy.id], 'me');
    expect(deleteFile).toHaveBeenCalledWith('media/a.jpg');
  });

  it('gère la couverture, les favoris et la suppression de l’album', async () => {
    const album = await albums.createAlbum({ tripId: TRIP, name: 'Rome', share: GROUP }, 'me');
    const other = await albums.createAlbum({ tripId: TRIP, name: 'Autre' }, 'me');
    const [a, b] = await albums.addMediaToAlbum(album.id, [photo('media/a.jpg'), photo('media/b.jpg')], 'me');
    await albums.updateAlbum(album.id, { coverMediaId: a.id, description: '  Trois jours  ' }, 'me');
    expect(db.get('albums', album.id)).toMatchObject({ coverMediaId: a.id, description: 'Trois jours' });
    await expectError(albums.updateAlbum(other.id, { coverMediaId: a.id }, 'me'), 'invalid');
    await albums.deleteMedia([a.id], 'me');
    expect(db.get('albums', album.id)?.coverMediaId).toBeNull();

    expect((await albums.toggleFavorite(b.id, 'lea')).favoriteBy).toEqual(['lea']);
    expect((await albums.toggleFavorite(b.id, 'me')).favoriteBy).toEqual(['lea', 'me']);
    expect((await albums.toggleFavorite(b.id, 'lea')).favoriteBy).toEqual(['me']);
    await expectError(albums.toggleFavorite(b.id, 'intrus'), 'forbidden');

    await albums.deleteAlbum(album.id, 'me');
    expect(db.list('media', (media) => media.albumId === album.id)).toHaveLength(0);
    expect(deleteFile).toHaveBeenCalledWith('media/b.jpg');
  });
});

describe('chat', () => {
  it('envoie un message texte', async () => {
    const message = await chat.sendTextMessage(TRIP, 'me', '  Salut !  ');
    expect(message).toMatchObject({ text: 'Salut !', status: 'sent', senderId: 'me', readBy: ['me'], kind: 'text' });
    await expectError(chat.sendTextMessage(TRIP, 'me', '   '), 'invalid');
    await expectError(chat.sendTextMessage(TRIP, 'intrus', 'Coucou'), 'forbidden');
  });

  it('garde les messages en attente hors ligne et les envoie au retour du réseau', async () => {
    await chat.setSimulatedOffline(true);
    const first = await chat.sendTextMessage(TRIP, 'me', 'Un');
    const second = await chat.sendTextMessage(TRIP, 'me', 'Deux');
    expect([first.status, second.status]).toEqual(['pending', 'pending']);
    expect(await chat.flushPendingMessages(TRIP)).toBe(0);
    expect(await chat.setSimulatedOffline(false)).toBe(2);
    expect(db.list('messages').every((message) => message.status === 'sent')).toBe(true);
  });

  it('accepte un autre transport (futur backend temps réel)', async () => {
    const send = jest.fn(async () => undefined);
    chat.setChatTransport({ send });
    const message = await chat.sendTextMessage(TRIP, 'me', 'Bonjour');
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ id: message.id, text: 'Bonjour' }));
    expect(message.status).toBe('sent');
    chat.setChatTransport({ send: async () => Promise.reject(new Error('réseau')) });
    expect((await chat.sendTextMessage(TRIP, 'me', 'Raté')).status).toBe('pending');
  });

  it('envoie une photo, avec réponse à un message', async () => {
    const first = await chat.sendTextMessage(TRIP, 'lea', 'Une photo ?');
    const message = await chat.sendMediaMessage(
      TRIP,
      'me',
      { kind: 'photo', file: 'chat/p.jpg', thumbnailFile: null, width: 800, height: 600, durationMs: null },
      { text: 'Voilà', replyToId: first.id },
    );
    expect(message).toMatchObject({ kind: 'photo', mediaFile: 'chat/p.jpg', text: 'Voilà', replyToId: first.id });
    // Une réponse à un message d'un autre voyage est ignorée.
    const stray = await chat.sendTextMessage(TRIP, 'me', 'Hmm', { replyToId: 'inconnu' });
    expect(stray.replyToId).toBeNull();
  });

  it('gère réactions, accusés de lecture et suppression', async () => {
    const message = await chat.sendTextMessage(TRIP, 'lea', 'On mange où ?');
    await chat.toggleMessageReaction(message.id, '👍', 'me');
    await chat.toggleMessageReaction(message.id, '👍', 'malik');
    expect(db.get('messages', message.id)?.reactions).toEqual({ '👍': ['me', 'malik'] });
    await chat.toggleMessageReaction(message.id, '👍', 'me');
    expect(db.get('messages', message.id)?.reactions).toEqual({ '👍': ['malik'] });
    await expectError(chat.toggleMessageReaction(message.id, '👍', 'intrus'), 'forbidden');

    // « Lu » ne vaut que pour ce qui a été vu : l'autre message, plus bas, reste à lire.
    const below = await chat.sendTextMessage(TRIP, 'lea', 'Finalement 20 h');
    expect(await chat.markMessagesRead(TRIP, [message.id, 'inconnu'], 'me')).toBe(1);
    expect(await chat.markMessagesRead(TRIP, [message.id], 'me')).toBe(0);
    expect(db.get('messages', message.id)?.readBy).toEqual(['lea', 'me']);
    expect(db.get('messages', below.id)?.readBy).toEqual(['lea']);
    // Ni les siens, ni ceux d'un autre voyage.
    expect(await chat.markMessagesRead(TRIP, [below.id], 'lea')).toBe(0);
    db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['me', 'lea'] }));
    expect(await chat.markMessagesRead('trip-2', [below.id], 'me')).toBe(0);

    await expectError(chat.deleteMessage(message.id, 'me'), 'forbidden');
    await chat.deleteMessage(message.id, 'lea');
    expect(db.get('messages', message.id)).toBeUndefined();
  });

  it('fait répondre les faux voyageurs quand l’option est activée', async () => {
    jest.useFakeTimers();
    try {
      session.set({ simulateReplies: true });
      const message = await chat.sendTextMessage(TRIP, 'me', 'On part à quelle heure ?');
      expect(db.list('messages')).toHaveLength(1);
      jest.advanceTimersByTime(3000);
      expect(db.get('messages', message.id)?.readBy.sort()).toEqual(['lea', 'malik', 'me']);
      const replies = db.list('messages', (row) => row.id !== message.id);
      expect(replies).toHaveLength(1);
      expect(['lea', 'malik']).toContain(replies[0].senderId);
      expect(replies[0]).toMatchObject({ status: 'sent', kind: 'text' });
      // La réponse d'un faux voyageur ne déclenche pas elle-même de réponse en chaîne.
      jest.advanceTimersByTime(10000);
      expect(db.list('messages')).toHaveLength(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('la personne dont on affiche la vue ne lit ni ne répond « toute seule »', async () => {
    jest.useFakeTimers();
    try {
      // On regarde l'app comme Léa pendant que le message de « me » part (cas de l'envoi différé).
      session.set({ simulateReplies: true, currentUserId: 'lea' });
      const message = await chat.sendTextMessage(TRIP, 'me', 'Vous êtes où ?');
      jest.advanceTimersByTime(10000);
      // Seul Malik (absent) a lu et peut répondre : Léa n'a pas ouvert le chat.
      expect(db.get('messages', message.id)?.readBy.sort()).toEqual(['malik', 'me']);
      const replies = db.list('messages', (row) => row.id !== message.id);
      expect(replies.every((reply) => reply.senderId === 'malik')).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });

  it('app livrée : ni fausse réponse ni fausse coupure, même si le téléphone a gardé les anciens réglages', async () => {
    const build = globalThis as unknown as { __DEV__: boolean };
    jest.useFakeTimers();
    try {
      build.__DEV__ = false;
      session.set({ simulateReplies: true, simulateOffline: true });
      const message = await chat.sendTextMessage(TRIP, 'me', 'Coucou');
      jest.advanceTimersByTime(10000);
      expect(db.list('messages')).toHaveLength(1);
      expect(db.get('messages', message.id)).toMatchObject({ status: 'sent', readBy: ['me'] });
    } finally {
      build.__DEV__ = true;
      jest.useRealTimers();
    }
  });

  it('ne fait répondre personne quand l’option est coupée', async () => {
    jest.useFakeTimers();
    try {
      await chat.sendTextMessage(TRIP, 'me', 'Y a quelqu’un ?');
      jest.advanceTimersByTime(10000);
      expect(db.list('messages')).toHaveLength(1);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('pièces jointes du chat', () => {
  it('n’accepte qu’un participant, pour un élément du voyage partagé avec le groupe', async () => {
    const mine = await checklists.createChecklist({ tripId: TRIP, title: 'Perso', kind: 'todo' }, 'me');
    const shared = await checklists.createChecklist({ tripId: TRIP, title: 'Commune', kind: 'todo', share: GROUP }, 'me');
    const attachment = (refId: ID) => ({ type: 'checklist' as const, refId });
    await expectError(sendAttachmentToChat(TRIP, 'intrus', attachment(shared.id)), 'forbidden');
    await expectError(sendAttachmentToChat(TRIP, 'me', attachment(mine.id)), 'forbidden');
    await expectError(sendAttachmentToChat(TRIP, 'me', attachment('inconnu')), 'not-found');
    db.insert('trips', makeTrip({ id: 'trip-2', memberIds: ['me'] }));
    await expectError(sendAttachmentToChat('trip-2', 'me', attachment(shared.id)), 'invalid');
    const message = await sendAttachmentToChat(TRIP, 'lea', attachment(shared.id), 'Regardez');
    expect(message).toMatchObject({ kind: 'attachment', senderId: 'lea', status: 'sent', text: 'Regardez' });
    await expectError(chat.markMessagesRead(TRIP, [message.id], 'intrus'), 'forbidden');
  });

  it('un lieu d’Explorer part avec sa fiche, sans site ni numéro, et avec un texte pour les anciennes versions', async () => {
    const place = catalogPlace('rome-colosseum')!;
    await expectError(sendPlaceToChat(TRIP, place, 'intrus'), 'forbidden');
    await expectError(sendPlaceToChat(TRIP, { ...place, latitude: 120 }, 'me'), 'invalid');
    expect(db.list('messages')).toEqual([]);
    const message = await sendPlaceToChat(TRIP, { ...place, website: 'https://exemple.fr/', phone: '+33 4 00 00 00 00' }, 'lea');
    expect(message).toMatchObject({ kind: 'attachment', senderId: 'lea', status: 'sent', attachment: { type: 'place', refId: 'rome-colosseum', place: { name: place.name, kind: place.kind } } });
    expect(message.text.startsWith(`📍 ${place.name}`)).toBe(true);
    expect(JSON.stringify(message)).not.toMatch(/exemple\.fr|00 00 00/);
  });
});

describe('planning et rappels', () => {
  const flight = {
    type: 'flight' as const,
    title: 'Vol Paris → Rome',
    startsAt: '2027-05-12T06:30:00.000Z',
    startTimezone: 'Europe/Paris',
    location: 'Paris CDG',
  };
  const before = new Date('2027-05-01T00:00:00.000Z');

  it('crée un événement PRIVÉ avec les rappels conseillés et synchronise les notifications', async () => {
    const event = await planning.createPlanEvent(TRIP, flight, 'me');
    expect(event).toMatchObject({ visibility: 'private', ownerId: 'me', endsAt: null, endTimezone: null });
    expect(event.reminders.map((reminder) => reminder.offsetMinutes)).toEqual([1440, 180, 45]);
    await Promise.resolve();
    expect(syncScheduledReminders).toHaveBeenCalled();
  });

  it('ne programme pour chacun que les rappels des événements qu’il voit', async () => {
    const event = await planning.createPlanEvent(TRIP, flight, 'me');
    expect(collectRemindersFor('me', before)).toHaveLength(3);
    expect(collectRemindersFor('lea', before)).toHaveLength(0);
    await planning.setPlanEventShare(event.id, GROUP, 'me');
    // Sans « Qui y va ? » explicite, tous ceux qui voient l'événement y vont : Léa reçoit les rappels.
    expect(collectRemindersFor('lea', before)).toHaveLength(3);
    // Voir ne suffit pas quand l'auteur a choisi qui y va : seulement ceux qui Y VONT.
    await setPlanEventAttendance(event.id, { mode: 'people', userIds: ['me'] }, 'me');
    expect(collectRemindersFor('lea', before)).toHaveLength(0);
    await setPlanEventAttendance(event.id, { mode: 'all' }, 'me');
    const forLea = collectRemindersFor('lea', before);
    expect(forLea).toHaveLength(3);
    expect(forLea[0]).toMatchObject({ title: 'Enregistrement en ligne', data: { tripId: TRIP, eventId: event.id } });
    // D'office, rien de l'étape ne se lit sur l'écran verrouillé ; le réglage de CE téléphone montre le lieu et l'heure.
    expect(JSON.stringify(forLea.map(({ title, body }) => [title, body]))).not.toMatch(/08:30|Rome|Paris/);
    await setReminderDetails(true);
    expect(collectRemindersFor('lea', before)[0].body).toContain('08:30');
    expect(syncScheduledReminders).toHaveBeenLastCalledWith(collectRemindersFor('me'));
    await setReminderDetails(false);
    expect(collectRemindersFor('intrus', before)).toHaveLength(0);
    await planning.setPlanEventShare(event.id, PRIVATE, 'me');
    expect(collectRemindersFor('lea', before)).toHaveLength(0);
  });

  it('seul le propriétaire modifie ou supprime', async () => {
    const event = await planning.createPlanEvent(TRIP, { ...flight, share: GROUP }, 'me');
    await expectError(planning.updatePlanEvent(event.id, { title: 'Annulé' }, 'lea'), 'forbidden');
    await expectError(planning.setPlanEventShare(event.id, PRIVATE, 'lea'), 'forbidden');
    await expectError(planning.deletePlanEvent(event.id, 'lea'), 'forbidden');
    await expectError(planning.createPlanEvent(TRIP, flight, 'intrus'), 'forbidden');
  });

  it('garde l’identifiant des rappels inchangés et retire les doublons', async () => {
    const event = await planning.createPlanEvent(TRIP, flight, 'me');
    const boarding = event.reminders.find((reminder) => reminder.offsetMinutes === 45);
    const updated = await planning.updatePlanEvent(
      event.id,
      {
        reminders: [
          { offsetMinutes: 45, label: 'Embarquement' },
          { offsetMinutes: 45, label: 'Doublon' },
          { offsetMinutes: 10, label: '' },
        ],
      },
      'me',
    );
    expect(updated.reminders.map((reminder) => [reminder.offsetMinutes, reminder.label])).toEqual([
      [45, 'Embarquement'],
      [10, 'Rappel'],
    ]);
    expect(updated.reminders[0].id).toBe(boarding?.id);
  });

  it('gère l’heure de fin et refuse les dates incohérentes', async () => {
    await expectError(planning.createPlanEvent(TRIP, { ...flight, startsAt: 'demain' }, 'me'), 'invalid');
    await expectError(
      planning.createPlanEvent(TRIP, { ...flight, endsAt: '2027-05-12T05:00:00.000Z' }, 'me'),
      'invalid',
    );
    const event = await planning.createPlanEvent(
      TRIP,
      { ...flight, endsAt: '2027-05-12T08:35:00.000Z', endTimezone: 'Europe/Rome', endLocation: 'Rome FCO' },
      'me',
    );
    expect(event).toMatchObject({ endsAt: '2027-05-12T08:35:00.000Z', endTimezone: 'Europe/Rome' });
    const cleared = await planning.updatePlanEvent(event.id, { endsAt: null }, 'me');
    expect(cleared).toMatchObject({ endsAt: null, endTimezone: null });
  });
});

describe('billets', () => {
  const boardingPass = {
    type: 'flight' as const,
    title: 'Vol AF1204',
    file: 'tickets/af1204.pdf',
    fileKind: 'pdf' as const,
    fileName: 'Carte embarquement.pdf',
    startsAt: '2027-05-12T06:30:00.000Z',
    timezone: 'Europe/Paris',
    location: 'Paris CDG',
    reference: 'AF1204',
  };

  it('crée un billet PRIVÉ ; les autres ne peuvent ni le modifier ni le partager', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me');
    expect(ticket).toMatchObject({ visibility: 'private', ownerId: 'me', planEventId: null, fileKind: 'pdf' });
    await expectError(tickets.updateTicket(ticket.id, { seat: '1A' }, 'lea'), 'forbidden');
    await expectError(tickets.setTicketShare(ticket.id, GROUP, 'lea'), 'forbidden');
    await expectError(tickets.deleteTicket(ticket.id, 'lea'), 'forbidden');
    await expectError(tickets.createTicket(TRIP, boardingPass, 'intrus'), 'forbidden');
  });

  it('alimente le planning : événement lié, même horaire, même partage', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    const event = db.get('planEvents', ticket.planEventId);
    expect(event).toMatchObject({
      type: 'flight',
      title: 'Vol AF1204',
      startsAt: '2027-05-12T06:30:00.000Z',
      startTimezone: 'Europe/Paris',
      ticketId: ticket.id,
      visibility: 'private',
      reference: 'AF1204',
    });
    expect(event?.reminders).toHaveLength(3);
    // Ajouter deux fois ne crée pas de doublon.
    await tickets.addTicketToPlanning(ticket.id, 'me');
    expect(db.list('planEvents')).toHaveLength(1);
  });

  it('le partage et les modifications du billet se répercutent sur l’événement', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    await tickets.setTicketShare(ticket.id, GROUP, 'me');
    expect(db.get('planEvents', ticket.planEventId)?.visibility).toBe('group');
    await tickets.setTicketShare(ticket.id, PRIVATE, 'me');
    expect(db.get('planEvents', ticket.planEventId)?.visibility).toBe('private');

    await tickets.updateTicket(ticket.id, { startsAt: '2027-05-12T09:00:00.000Z', title: 'Vol AF1304' }, 'me');
    expect(db.get('planEvents', ticket.planEventId)).toMatchObject({
      startsAt: '2027-05-12T09:00:00.000Z',
      title: 'Vol AF1304',
    });
    // Sans date, l'événement n'a plus de sens : il est retiré du planning.
    const undated = await tickets.updateTicket(ticket.id, { startsAt: null }, 'me');
    expect(undated).toMatchObject({ startsAt: null, timezone: null, planEventId: null });
    expect(db.list('planEvents')).toHaveLength(0);
  });

  it('billet et événement restent cohérents dans les deux sens', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    const eventId = db.get('tickets', ticket.id)?.planEventId as ID;
    // Dans le planning : le vol est retardé et on ajoute l'heure d'arrivée.
    await planning.updatePlanEvent(
      eventId,
      { title: 'Vol AF1204 (retardé)', startsAt: '2027-05-12T08:10:00.000Z', endsAt: '2027-05-12T10:15:00.000Z' },
      'me',
    );
    expect(db.get('tickets', ticket.id)).toMatchObject({
      title: 'Vol AF1204 (retardé)',
      startsAt: '2027-05-12T08:10:00.000Z',
    });
    // Sur le billet : ajouter le siège ne remet pas l'ancien horaire dans le planning.
    await tickets.updateTicket(ticket.id, { seat: '12A' }, 'me');
    expect(db.get('planEvents', eventId)).toMatchObject({
      title: 'Vol AF1204 (retardé)',
      startsAt: '2027-05-12T08:10:00.000Z',
      endsAt: '2027-05-12T10:15:00.000Z',
    });
    // Sur le billet : le vol passe au lendemain, l'arrivée suit (même durée) au lieu de bloquer l'enregistrement.
    await tickets.updateTicket(ticket.id, { startsAt: '2027-05-13T08:10:00.000Z' }, 'me');
    expect(db.get('planEvents', eventId)).toMatchObject({
      startsAt: '2027-05-13T08:10:00.000Z',
      endsAt: '2027-05-13T10:15:00.000Z',
    });
    expect(db.get('tickets', ticket.id)).toMatchObject({ startsAt: '2027-05-13T08:10:00.000Z', seat: '12A' });
  });

  it('corriger seulement le fuseau du billet ne décale pas l’arrivée saisie dans le planning', async () => {
    // Vol affiché à 10:00, d'abord enregistré par erreur dans le fuseau de New York.
    const ticket = await tickets.createTicket(
      TRIP,
      { type: 'flight', title: 'Vol aller', startsAt: '2027-05-12T14:00:00.000Z', timezone: 'America/New_York' },
      'me',
      { addToPlanning: true },
    );
    const eventId = ticket.planEventId as string;
    // Dans le planning : arrivée à 12:45, heure de New York.
    await planning.updatePlanEvent(eventId, { endsAt: '2027-05-12T16:45:00.000Z', endTimezone: 'America/New_York' }, 'me');
    // Correction du fuseau de départ : toujours 10:00, mais à Paris (08:00 UTC).
    await tickets.updateTicket(ticket.id, { startsAt: '2027-05-12T08:00:00.000Z', timezone: 'Europe/Paris' }, 'me');
    expect(db.get('planEvents', eventId)).toMatchObject({
      startsAt: '2027-05-12T08:00:00.000Z',
      startTimezone: 'Europe/Paris',
      endsAt: '2027-05-12T16:45:00.000Z',
    });
  });

  it('billet dont on ne sait que le jour : aucun rappel à minuit ; l’heure donnée, ils arrivent ; l’heure retirée, ils partent', async () => {
    const dayOnly = { type: 'train' as const, title: 'Train', startsAt: '2027-05-11T22:00:00.000Z', timezone: 'Europe/Paris' };
    const ticket = await tickets.createTicket(TRIP, dayOnly, 'me', { addToPlanning: true });
    const reminders = () => db.get('planEvents', ticket.planEventId)?.reminders ?? [];
    expect(reminders()).toHaveLength(0);
    await tickets.updateTicket(ticket.id, { startsAt: '2027-05-12T06:20:00.000Z' }, 'me');
    expect(db.get('planEvents', ticket.planEventId)?.startsAt).toBe('2027-05-12T06:20:00.000Z');
    expect(reminders().length).toBeGreaterThan(0);
    await tickets.updateTicket(ticket.id, { startsAt: dayOnly.startsAt }, 'me');
    expect(reminders()).toHaveLength(0);
    // Des rappels choisis à la main restent ceux qu'on a choisis.
    await planning.updatePlanEvent(ticket.planEventId as ID, { startsAt: '2027-05-12T06:20:00.000Z', reminders: [{ offsetMinutes: 15, label: '' }] }, 'me');
    expect(reminders().map((reminder) => reminder.offsetMinutes)).toEqual([15]);
  });

  it('un billet sans date ne peut pas aller au planning', async () => {
    const ticket = await tickets.createTicket(TRIP, { type: 'concert', title: 'Concert' }, 'me', { addToPlanning: true });
    expect(ticket.planEventId).toBeNull();
    await expectError(tickets.addTicketToPlanning(ticket.id, 'me'), 'invalid');
  });

  it('supprime le billet, son fichier et l’événement lié (ou le garde si demandé)', async () => {
    const first = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    await tickets.deleteTicket(first.id, 'me');
    expect(deleteFile).toHaveBeenCalledWith('tickets/af1204.pdf');
    expect(db.list('planEvents')).toHaveLength(0);

    const second = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    await tickets.deleteTicket(second.id, 'me', { keepPlanEvent: true });
    expect(db.list('planEvents')).toHaveLength(1);
    expect(db.list('planEvents')[0].ticketId).toBeNull();
  });

  it('supprimer l’événement garde le billet', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me', { addToPlanning: true });
    await planning.deletePlanEvent(ticket.planEventId as ID, 'me');
    expect(db.get('tickets', ticket.id)).toMatchObject({ planEventId: null, title: 'Vol AF1204' });
  });

  it('remplacer le fichier supprime l’ancien', async () => {
    const ticket = await tickets.createTicket(TRIP, boardingPass, 'me');
    const updated = await tickets.updateTicket(ticket.id, { file: 'tickets/nouveau.png', fileKind: 'image' }, 'me');
    expect(updated).toMatchObject({ file: 'tickets/nouveau.png', fileKind: 'image' });
    expect(deleteFile).toHaveBeenCalledWith('tickets/af1204.pdf');
  });
});

describe('personnes prévues', () => {
  it('le créateur seul les donne ; noms nettoyés, sans doublon, identifiants gardés', async () => {
    await expectError(trips.setPlannedGuests(TRIP, ['Zoé'], 'lea'), 'forbidden');
    const first = await trips.setPlannedGuests(TRIP, ['  Zoé ', 'zoé', 'Hugo', ''], 'me');
    expect(first.plannedGuests?.map((guest) => guest.name)).toEqual(['Zoé', 'Hugo']);
    const zoe = first.plannedGuests?.[0]?.id;
    const second = await trips.setPlannedGuests(TRIP, ['Hugo', 'Zoé', 'Inès'], 'me');
    expect(second.plannedGuests?.find((guest) => guest.name === 'Zoé')?.id).toBe(zoe);
    expect(second.plannedGuests).toHaveLength(3);
  });
});
