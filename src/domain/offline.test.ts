import { buildItinerary } from './itinerary';
import {
  buildOfflineInventory,
  buildOfflineReport,
  emptyTripData,
  formatBytes,
  inventoryFilePaths,
  OFFLINE_CATEGORIES,
  selectVisibleTripData,
  utf8Length,
  type OfflineCategoryId,
  type OfflineFileState,
  type TripRows,
} from './offline';
import { createBlankDesign } from './postcards';
import { makeAlbum, makeEvent, makeExpense, makeItem, makeMessage, makeTrip } from './testing';
import type { Checklist, ID, MediaItem, Montage, Postcard, Shareable, Ticket } from './types';

const AT = '2027-05-01T10:00:00.000Z';
const trip = makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'malik'] });

const PRIVATE: Pick<Shareable, 'visibility' | 'sharedWith'> = { visibility: 'private', sharedWith: [] };
const GROUP: Pick<Shareable, 'visibility' | 'sharedWith'> = { visibility: 'group', sharedWith: [] };

function makeList(id: ID, ownerId: ID, share = PRIVATE): Checklist {
  return { id, createdAt: AT, updatedAt: AT, tripId: 'trip-1', title: `Liste ${id}`, kind: 'packing', templateKey: null, ownerId, ...share };
}

function makeTicket(id: ID, ownerId: ID, file: string | null, share = PRIVATE): Ticket {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    type: 'train',
    title: `Billet ${id}`,
    file,
    fileKind: file ? 'pdf' : null,
    fileName: '',
    barcode: null,
    startsAt: null,
    timezone: null,
    location: '',
    reference: '',
    seat: '',
    passengerName: '',
    notes: '',
    planEventId: null,
    ownerId,
    ...share,
  };
}

function makeMedia(id: ID, albumId: ID, kind: MediaItem['kind'] = 'photo'): MediaItem {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    albumId,
    kind,
    file: `media/${id}.${kind === 'video' ? 'mp4' : 'jpg'}`,
    thumbnailFile: kind === 'video' ? `thumbnails/${id}.jpg` : null,
    width: 100,
    height: 100,
    durationMs: null,
    sizeBytes: null,
    authorId: 'me',
    takenAt: AT,
    favoriteBy: [],
  };
}

function makeCard(id: ID, ownerId: ID, photoFile: string | null, share = PRIVATE): Postcard {
  const design = createBlankDesign();
  if (photoFile) design.front.photos[0] = { ...design.front.photos[0], photo: { file: photoFile, width: 10, height: 10 } };
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: `Carte ${id}`,
    design,
    frontFile: `postcards/${id}-recto.jpg`,
    backFile: `postcards/${id}-verso.jpg`,
    sends: [],
    ownerId,
    ...share,
  };
}

function makeMontage(id: ID, ownerId: ID, resultFile: string | null, share = PRIVATE): Montage {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: `Montage ${id}`,
    mediaIds: [],
    format: '9:16',
    intro: '',
    status: resultFile ? 'done' : 'draft',
    exportedAt: null,
    resultFile,
    resultThumbnailFile: resultFile ? `thumbnails/${id}.jpg` : null,
    resultDurationMs: null,
    ownerId,
    ...share,
  };
}

/** Un voyage où chacun a des éléments privés et partagés, plus un autre voyage qui ne doit jamais apparaître. */
function sampleRows(): TripRows {
  return {
    checklists: [
      makeList('list-me', 'me'),
      makeList('list-lea', 'lea'),
      makeList('list-group', 'lea', GROUP),
      makeList('list-custom', 'lea', { visibility: 'custom', sharedWith: ['malik'] }),
      { ...makeList('list-other-trip', 'me', GROUP), tripId: 'trip-2' },
    ],
    checklistItems: [
      makeItem({ id: 'i1', checklistId: 'list-me' }),
      makeItem({ id: 'i2', checklistId: 'list-lea' }),
      makeItem({ id: 'i3', checklistId: 'list-lea' }),
      makeItem({ id: 'i4', checklistId: 'list-group' }),
      makeItem({ id: 'i5', checklistId: 'list-custom' }),
      makeItem({ id: 'i6', checklistId: 'list-other-trip', tripId: 'trip-2' }),
    ],
    expenses: [
      makeExpense('me', 3000, { me: 1000, lea: 1000, malik: 1000 }, { id: 'exp-group' }),
      makeExpense('lea', 9900, { lea: 9900 }, { id: 'exp-lea-private', title: 'Cadeau surprise', ...PRIVATE }),
      makeExpense('me', 500, { me: 500 }, { id: 'exp-me-private', ...PRIVATE }),
    ],
    planEvents: [
      makeEvent({ id: 'ev-me', ownerId: 'me', latitude: 41.9, longitude: 12.5 }),
      makeEvent({ id: 'ev-lea', ownerId: 'lea', title: 'Dîner surprise' }),
      makeEvent({ id: 'ev-group', ownerId: 'lea', ...GROUP }),
    ],
    tickets: [
      makeTicket('t-me', 'me', 'tickets/me.pdf'),
      makeTicket('t-lea', 'lea', 'tickets/lea.pdf'),
      makeTicket('t-group', 'lea', 'tickets/group.pdf', GROUP),
      makeTicket('t-nofile', 'me', null),
    ],
    albums: [
      makeAlbum({ id: 'album-me', ownerId: 'me', name: 'Mes photos' }),
      makeAlbum({ id: 'album-lea', ownerId: 'lea', name: 'Secret de Léa' }),
      makeAlbum({ id: 'album-group', ownerId: 'lea', name: 'Rome ensemble', ...GROUP }),
    ],
    media: [
      makeMedia('m1', 'album-me'),
      makeMedia('m2', 'album-lea'),
      makeMedia('m3', 'album-lea', 'video'),
      makeMedia('m4', 'album-group', 'video'),
    ],
    messages: [
      makeMessage({ id: 'msg-1', senderId: 'lea' }),
      makeMessage({ id: 'msg-2', senderId: 'me', kind: 'photo', mediaFile: 'chat/p.jpg' }),
      makeMessage({ id: 'msg-3', senderId: 'lea', status: 'pending', kind: 'video', mediaFile: 'chat/v.mp4', mediaThumbnailFile: 'chat/v.jpg' }),
      makeMessage({ id: 'msg-4', senderId: 'me', tripId: 'trip-2' }),
    ],
    postcards: [
      makeCard('card-me', 'me', 'postcards/photo-me.jpg'),
      makeCard('card-lea', 'lea', 'postcards/photo-lea.jpg'),
      makeCard('card-group', 'lea', null, GROUP),
    ],
    montages: [makeMontage('mont-me', 'me', 'montages/me.mp4'), makeMontage('mont-lea', 'lea', 'montages/lea.mp4')],
  };
}

function ids(rows: readonly { id: ID }[]): ID[] {
  return rows.map((row) => row.id).sort();
}

function category(inventory: ReturnType<typeof buildOfflineInventory>, id: OfflineCategoryId) {
  const found = inventory.find((entry) => entry.id === id);
  if (!found) throw new Error(`catégorie ${id} absente`);
  return found;
}

describe('selectVisibleTripData', () => {
  it('garde mes éléments privés et ce qui est partagé avec moi', () => {
    const mine = selectVisibleTripData(sampleRows(), trip, 'me');
    expect(ids(mine.checklists)).toEqual(['list-group', 'list-me']);
    expect(ids(mine.checklistItems)).toEqual(['i1', 'i4']);
    expect(ids(mine.expenses)).toEqual(['exp-group', 'exp-me-private']);
    expect(ids(mine.planEvents)).toEqual(['ev-group', 'ev-me']);
    expect(ids(mine.tickets)).toEqual(['t-group', 't-me', 't-nofile']);
    expect(ids(mine.albums)).toEqual(['album-group', 'album-me']);
    expect(ids(mine.media)).toEqual(['m1', 'm4']);
    expect(ids(mine.postcards)).toEqual(['card-group', 'card-me']);
    expect(ids(mine.montages)).toEqual(['mont-me']);
  });

  it('respecte le partage « à certains »', () => {
    expect(ids(selectVisibleTripData(sampleRows(), trip, 'malik').checklists)).toEqual(['list-custom', 'list-group']);
    expect(ids(selectVisibleTripData(sampleRows(), trip, 'me').checklists)).not.toContain('list-custom');
  });

  it('chat : un message pas encore parti n’est vu que de son auteur', () => {
    expect(ids(selectVisibleTripData(sampleRows(), trip, 'me').messages)).toEqual(['msg-1', 'msg-2']);
    expect(ids(selectVisibleTripData(sampleRows(), trip, 'lea').messages)).toEqual(['msg-1', 'msg-2', 'msg-3']);
  });

  it('ne mélange jamais deux voyages', () => {
    const mine = selectVisibleTripData(sampleRows(), trip, 'me');
    expect(ids(mine.checklists)).not.toContain('list-other-trip');
    expect(ids(mine.checklistItems)).not.toContain('i6');
    expect(ids(mine.messages)).not.toContain('msg-4');
  });

  it('une personne extérieure au voyage ne voit rien, même ce qu’elle aurait créé', () => {
    const rows = sampleRows();
    const outsider = selectVisibleTripData(
      { ...rows, checklists: [...rows.checklists, makeList('list-intrus', 'intrus', GROUP)] },
      trip,
      'intrus',
    );
    expect(outsider).toEqual(emptyTripData());
  });
});

describe('buildOfflineInventory', () => {
  it('compte par catégorie ce que JE vois, dans l’ordre d’affichage', () => {
    const inventory = buildOfflineInventory(selectVisibleTripData(sampleRows(), trip, 'me'));
    expect(inventory.map((entry) => entry.id)).toEqual([...OFFLINE_CATEGORIES]);
    expect(category(inventory, 'checklists')).toMatchObject({ count: 2, innerCount: 2, files: [] });
    expect(category(inventory, 'expenses')).toMatchObject({ count: 2, innerCount: null });
    // Deux étapes visibles, dont une placée sur la carte.
    expect(category(inventory, 'planning')).toMatchObject({ count: 2, innerCount: 1 });
    expect(category(inventory, 'tickets').count).toBe(3);
    expect(category(inventory, 'albums')).toMatchObject({ count: 2, innerCount: 2 });
    expect(category(inventory, 'chat').count).toBe(2);
    expect(category(inventory, 'postcards').count).toBe(2);
    expect(category(inventory, 'montages').count).toBe(1);
  });

  it('liste les fichiers de chaque catégorie, sans doublon ni fichier vide', () => {
    const inventory = buildOfflineInventory(selectVisibleTripData(sampleRows(), trip, 'me'));
    expect(category(inventory, 'tickets').files).toEqual([
      { path: 'tickets/me.pdf', category: 'tickets', kind: 'ticket-file', itemTitle: 'Billet t-me' },
      { path: 'tickets/group.pdf', category: 'tickets', kind: 'ticket-file', itemTitle: 'Billet t-group' },
    ]);
    expect(category(inventory, 'albums').files).toEqual([
      { path: 'media/m1.jpg', category: 'albums', kind: 'photo', itemTitle: 'Mes photos' },
      { path: 'media/m4.mp4', category: 'albums', kind: 'video', itemTitle: 'Rome ensemble' },
      { path: 'thumbnails/m4.jpg', category: 'albums', kind: 'thumbnail', itemTitle: 'Rome ensemble' },
    ]);
    expect(category(inventory, 'chat').files).toEqual([
      { path: 'chat/p.jpg', category: 'chat', kind: 'chat-photo', itemTitle: '' },
    ]);
    // Carte postale : images finales (recto, verso) + photos du dessin.
    expect(category(inventory, 'postcards').files.map((file) => `${file.kind}:${file.path}`)).toEqual([
      'postcard-image:postcards/card-me-recto.jpg',
      'postcard-image:postcards/card-me-verso.jpg',
      'postcard-photo:postcards/photo-me.jpg',
      'postcard-image:postcards/card-group-recto.jpg',
      'postcard-image:postcards/card-group-verso.jpg',
    ]);
    expect(category(inventory, 'montages').files.map((file) => file.path)).toEqual(['montages/me.mp4', 'thumbnails/mont-me.jpg']);
  });

  it('ne laisse AUCUNE trace des éléments privés d’un autre participant', () => {
    const mine = buildOfflineInventory(selectVisibleTripData(sampleRows(), trip, 'me'));
    const text = JSON.stringify(mine);
    for (const secret of ['tickets/lea.pdf', 'media/m2.jpg', 'media/m3.mp4', 'thumbnails/m3.jpg', 'chat/v.mp4', 'photo-lea', 'montages/lea.mp4', 'Secret de Léa']) {
      expect(text).not.toContain(secret);
    }
    // Ni le nombre ni le poids ne bougent quand Léa ajoute ou retire des éléments privés.
    const rows = sampleRows();
    const withoutLeaSecrets: TripRows = {
      ...rows,
      checklists: rows.checklists.filter((list) => list.id !== 'list-lea'),
      checklistItems: rows.checklistItems.filter((item) => item.checklistId !== 'list-lea'),
      expenses: rows.expenses.filter((expense) => expense.id !== 'exp-lea-private'),
      planEvents: rows.planEvents.filter((event) => event.id !== 'ev-lea'),
      tickets: rows.tickets.filter((ticket) => ticket.id !== 't-lea'),
      albums: rows.albums.filter((album) => album.id !== 'album-lea'),
      media: rows.media.filter((media) => media.albumId !== 'album-lea'),
      messages: rows.messages.filter((message) => message.id !== 'msg-3'),
      postcards: rows.postcards.filter((card) => card.id !== 'card-lea'),
      montages: rows.montages.filter((montage) => montage.id !== 'mont-lea'),
    };
    expect(buildOfflineInventory(selectVisibleTripData(withoutLeaSecrets, trip, 'me'))).toEqual(mine);
  });

  it('chaque participant a son propre inventaire', () => {
    const lea = buildOfflineInventory(selectVisibleTripData(sampleRows(), trip, 'lea'));
    expect(category(lea, 'checklists').count).toBe(3);
    expect(category(lea, 'albums')).toMatchObject({ count: 2, innerCount: 3 });
    expect(category(lea, 'chat').files.map((file) => file.path)).toEqual(['chat/p.jpg', 'chat/v.mp4', 'chat/v.jpg']);
    expect(category(lea, 'montages').files.map((file) => file.path)).toContain('montages/lea.mp4');
  });

  it('rend des catégories vides pour un voyage vide', () => {
    const inventory = buildOfflineInventory(emptyTripData());
    expect(inventory).toHaveLength(OFFLINE_CATEGORIES.length);
    expect(inventory.every((entry) => entry.count === 0 && entry.files.length === 0 && entry.dataBytes === 0)).toBe(true);
    expect(inventoryFilePaths(inventory)).toEqual([]);
  });

  it('« sur la carte » : même compte que l’itinéraire, arrivée seule comprise', () => {
    const data = emptyTripData();
    data.planEvents = [
      // Vol dont seule l'arrivée est placée (Fiumicino) : il est sur la carte.
      makeEvent({ id: 'ev-arrival-only', type: 'flight', endLatitude: 41.8, endLongitude: 12.25 }),
      // Activité avec une vieille arrivée restée en base : une activité n'a pas d'arrivée, elle ne compte pas.
      makeEvent({ id: 'ev-activity', type: 'activity', endLatitude: 41.9, endLongitude: 12.5, startsAt: '2027-05-12T09:00:00.000Z' }),
      makeEvent({ id: 'ev-start', type: 'activity', latitude: 41.89, longitude: 12.49, startsAt: '2027-05-12T12:00:00.000Z' }),
    ];
    const planning = category(buildOfflineInventory(data), 'planning');
    expect(planning).toMatchObject({ count: 3, innerCount: 2 });
    expect(planning.innerCount).toBe(buildItinerary(data.planEvents, trip, 'me').all.placedCount);
  });

  it('tolère une carte postale au dessin abîmé', () => {
    const data = emptyTripData();
    const broken = { ...makeCard('card-x', 'me', null), design: null, frontFile: null, backFile: null } as unknown as Postcard;
    data.postcards = [broken];
    expect(category(buildOfflineInventory(data), 'postcards')).toMatchObject({ count: 1, files: [] });
  });
});

describe('buildOfflineReport', () => {
  const inventory = buildOfflineInventory(selectVisibleTripData(sampleRows(), trip, 'me'));
  const paths = inventoryFilePaths(inventory);

  function statesOf(build: (path: string) => OfflineFileState | undefined): Map<string, OfflineFileState> {
    const map = new Map<string, OfflineFileState>();
    for (const path of paths) {
      const state = build(path);
      if (state) map.set(path, state);
    }
    return map;
  }

  it('additionne les tailles quand tout est présent', () => {
    const report = buildOfflineReport(inventory, statesOf(() => ({ status: 'present', bytes: 1000 })));
    expect(report.complete).toBe(true);
    expect(report.sizesKnown).toBe(true);
    expect(report.missing).toEqual([]);
    expect(report.total.fileCount).toBe(paths.length);
    // 2 listes + 2 lignes, 2 dépenses, 2 étapes (le détail « sur la carte » ne s'ajoute pas), 3 billets,
    // 2 albums + 2 médias, 2 messages, 2 cartes, 1 montage.
    expect(report.total.count).toBe(4 + 2 + 2 + 3 + 4 + 2 + 2 + 1);
    expect(report.total.fileBytes).toBe(paths.length * 1000);
    expect(report.total.bytes).toBe(report.total.dataBytes + report.total.fileBytes);
    const tickets = report.categories.find((entry) => entry.id === 'tickets');
    expect(tickets).toMatchObject({ fileCount: 2, fileBytes: 2000, unknownFiles: 0, complete: true });
    expect(tickets?.bytes).toBe((tickets?.dataBytes ?? 0) + 2000);
    // Une catégorie sans fichier a quand même un poids : celui de ses informations écrites.
    expect(report.categories.find((entry) => entry.id === 'checklists')?.bytes).toBeGreaterThan(0);
  });

  it('signale les fichiers manquants avec leur élément', () => {
    const report = buildOfflineReport(
      inventory,
      statesOf((path) => (path === 'tickets/me.pdf' || path === 'media/m4.mp4' ? { status: 'missing' } : { status: 'present', bytes: 10 })),
    );
    expect(report.complete).toBe(false);
    expect(report.missing.map((file) => `${file.category}/${file.itemTitle}/${file.kind}`)).toEqual([
      'tickets/Billet t-me/ticket-file',
      'albums/Rome ensemble/video',
    ]);
    expect(report.categories.find((entry) => entry.id === 'tickets')).toMatchObject({ complete: false, fileBytes: 10 });
    expect(report.categories.find((entry) => entry.id === 'chat')?.complete).toBe(true);
  });

  it('dans un navigateur : tailles inconnues, sans erreur ni faux « manquant »', () => {
    const report = buildOfflineReport(inventory, new Map());
    expect(report.complete).toBe(true);
    expect(report.sizesKnown).toBe(false);
    expect(report.total.unknownFiles).toBe(paths.length);
    expect(report.total.fileBytes).toBe(0);
    expect(report.total.bytes).toBe(report.total.dataBytes);
  });

  it('ne compte qu’une fois un fichier utilisé par deux catégories', () => {
    const data = emptyTripData();
    data.tickets = [makeTicket('t1', 'me', 'shared/file.jpg')];
    data.montages = [makeMontage('mo1', 'me', 'shared/file.jpg')];
    const shared = buildOfflineInventory(data);
    const report = buildOfflineReport(
      shared,
      new Map<string, OfflineFileState>([
        ['shared/file.jpg', { status: 'present', bytes: 500 }],
        ['thumbnails/mo1.jpg', { status: 'missing' }],
      ]),
    );
    expect(report.total.fileCount).toBe(2);
    expect(report.total.fileBytes).toBe(500);
    expect(report.missing).toHaveLength(1);
  });

  it('ignore une taille aberrante', () => {
    const report = buildOfflineReport(inventory, statesOf(() => ({ status: 'present', bytes: Number.NaN })));
    expect(report.total.fileBytes).toBe(0);
    expect(report.complete).toBe(true);
  });
});

describe('formatBytes', () => {
  const plain = (text: string) => text.replace(/ /g, ' ');

  it('écrit les tailles à la française', () => {
    expect(plain(formatBytes(0))).toBe('0 octet');
    expect(plain(formatBytes(1))).toBe('1 octet');
    expect(plain(formatBytes(850))).toBe('850 octets');
    expect(plain(formatBytes(1200))).toBe('1,2 Ko');
    expect(plain(formatBytes(340_000))).toBe('340 Ko');
    expect(plain(formatBytes(12_400_000))).toBe('12,4 Mo');
    expect(plain(formatBytes(12_000_000))).toBe('12 Mo');
    expect(plain(formatBytes(1_250_000_000))).toBe('1,25 Go');
  });

  it('change d’unité plutôt que d’afficher « 1000 Ko »', () => {
    expect(plain(formatBytes(999_900))).toBe('1 Mo');
    expect(plain(formatBytes(999_400))).toBe('999 Ko');
  });

  it('ne plante pas sur une valeur aberrante', () => {
    expect(plain(formatBytes(-5))).toBe('0 octet');
    expect(plain(formatBytes(Number.NaN))).toBe('0 octet');
  });
});

describe('utf8Length', () => {
  it('compte les octets, pas les caractères', () => {
    expect(utf8Length('abc')).toBe(3);
    expect(utf8Length('é')).toBe(2);
    expect(utf8Length('€')).toBe(3);
    expect(utf8Length('🏝')).toBe(4);
    expect(utf8Length('')).toBe(0);
  });
});
