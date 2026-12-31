import { albumSending, MOST_SHARED_PHOTOS, photosOverLimit, sendPlanOf, siteFilesOf, typeOfBytes, type Viewpoint } from './sharedFiles';
import { makeAlbum, makeMessage, makeTrip } from './testing';
import type { Album, MediaItem, Ticket } from './types';

const ALICE = 'alice';
const BOB = 'bob';
const trip = makeTrip({ id: 'voyage', memberIds: [ALICE, BOB] });

function view(albums: Album[], memberIds = trip.memberIds): Viewpoint {
  return { me: ALICE, trip: { memberIds }, albumOf: (id) => albums.find((album) => album.id === id) };
}
const shared = makeAlbum({ id: 'partage', ownerId: ALICE, visibility: 'group' });
const secret = makeAlbum({ id: 'prive', ownerId: ALICE, visibility: 'private' });

function photo(id: string, over: Partial<MediaItem> = {}): MediaItem {
  return {
    id, createdAt: '2027-05-01T10:00:00.000Z', updatedAt: '2027-05-01T10:00:00.000Z', tripId: 'voyage', albumId: 'partage', kind: 'photo',
    file: `media/${id}.jpg`, thumbnailFile: null, width: 2048, height: 1536, durationMs: null, sizeBytes: 900_000, authorId: ALICE,
    takenAt: '2027-05-01T10:00:00.000Z', favoriteBy: [], ...over,
  };
}
const ticket = (over: Partial<Ticket>) => ({ id: 'billet', ownerId: ALICE, sharedWith: [], file: 'tickets/billet.pdf', ...over }) as unknown as Ticket;

describe('ce qui part du site', () => {
  it('la photo d’un album partagé, jamais celle d’un album privé', () => {
    const at = view([shared, secret]);
    expect(siteFilesOf('media', photo('a'), at)).toEqual(['media/a.jpg']);
    expect(siteFilesOf('media', photo('a', { albumId: 'prive' }), at)).toEqual([]);
    // Album inconnu ici : dans le doute, rien ne part.
    expect(siteFilesOf('media', photo('a', { albumId: 'ailleurs' }), at)).toEqual([]);
  });

  it('rien tant que personne d’autre ne le voit : seul dans le voyage, ou personne choisie partie', () => {
    expect(siteFilesOf('media', photo('a'), view([shared], [ALICE]))).toEqual([]);
    const chosen = makeAlbum({ id: 'partage', ownerId: ALICE, visibility: 'custom', sharedWith: ['carla'] });
    expect(siteFilesOf('media', photo('a'), view([chosen]))).toEqual([]);
    expect(siteFilesOf('media', photo('a'), view([chosen], [ALICE, BOB, 'carla']))).toEqual(['media/a.jpg']);
  });

  it('ma photo dans l’album de quelqu’un d’autre part aussi', () => {
    const his = makeAlbum({ id: 'partage', ownerId: BOB, visibility: 'custom', sharedWith: [ALICE] });
    expect(siteFilesOf('media', photo('a'), view([his]))).toEqual(['media/a.jpg']);
  });

  it('jamais une vidéo ni un son, où qu’ils soient', () => {
    expect(siteFilesOf('media', photo('a', { kind: 'video', file: 'media/a.mp4', thumbnailFile: 'thumbnails/a.jpg' }), view([shared]))).toEqual([]);
    expect(siteFilesOf('messages', makeMessage({ senderId: ALICE, mediaFile: 'chat/a.mov' }), view([]))).toEqual([]);
    expect(['media/a.mp4', 'media/a.webm', 'chat/a.m4a', 'montages/film.jpg', 'papers/passeport.jpg', 'exports/a.jpg'].map(sendPlanOf)).toEqual(Array(6).fill(null));
  });

  it('le fichier d’un billet partagé (PDF, image, carte Wallet), jamais celui d’un billet privé', () => {
    expect(siteFilesOf('tickets', ticket({ visibility: 'group' }), view([]))).toEqual(['tickets/billet.pdf']);
    expect(siteFilesOf('tickets', ticket({ visibility: 'group', file: 'tickets/b.pkpass' }), view([]))).toEqual(['tickets/b.pkpass']);
    expect(siteFilesOf('tickets', ticket({ visibility: 'private' }), view([]))).toEqual([]);
  });

  it('la photo d’un message, qui est à tout le voyage', () => {
    expect(siteFilesOf('messages', makeMessage({ senderId: ALICE, mediaFile: 'chat/a.jpg' }), view([]))).toEqual(['chat/a.jpg']);
    expect(siteFilesOf('messages', makeMessage({ senderId: ALICE, mediaFile: 'chat/a.jpg' }), view([], [ALICE]))).toEqual([]);
  });

  it('un fichier que le navigateur n’a pas pu garder (blob:) ne part pas', () => {
    expect(siteFilesOf('media', photo('a', { file: 'blob:https://bagagang/1' }), view([shared]))).toEqual([]);
  });
});

describe('limite par voyage', () => {
  const at = view([shared, secret]);
  const many = Array.from({ length: MOST_SHARED_PHOTOS + 2 }, (_, index) =>
    photo(`p${index}`, { createdAt: new Date(Date.UTC(2027, 4, 1, 0, 0, index)).toISOString(), authorId: index % 2 ? BOB : ALICE }),
  );

  it('les premières ajoutées partent, les suivantes restent, quel que soit l’ordre de lecture', () => {
    const over = ['media/p300.jpg', 'media/p301.jpg'];
    expect([...photosOverLimit(many, at)]).toEqual(over);
    expect([...photosOverLimit([...many].reverse(), at)]).toEqual(over);
    expect(photosOverLimit(many.slice(0, MOST_SHARED_PHOTOS), at).size).toBe(0);
  });

  it('ne compte ni les photos privées, ni les vidéos, ni deux fois la même photo', () => {
    const others = [photo('x', { albumId: 'prive' }), photo('y', { kind: 'video' }), photo('copie', { file: 'media/p0.jpg' })];
    expect(photosOverLimit([...others, ...many.slice(0, MOST_SHARED_PHOTOS)], at).size).toBe(0);
  });
});

it('dit où en sont mes photos d’un album', () => {
  const items = ['parti', 'attend', 'trop', 'lourde', 'ailleurs'].map((id) => photo(id));
  const film = (id: string) => photo(id, { kind: 'video', file: `media/${id}.mp4` });
  // Un film ajouté ici, un autre envoyé par mon téléphone (reçu ici depuis), un dernier jamais regardé ici.
  const sending = albumSending([...items, film('film'), film('venu'), film('loin')], {
    sent: (file) => ['media/parti.jpg', 'media/lourde.jpg', 'media/venu.mp4'].includes(file),
    refused: (file) => file === 'media/lourde.jpg',
    over: new Set(['media/trop.jpg', 'media/parti.jpg']),
    here: (file) => file !== 'media/ailleurs.jpg' && file !== 'media/loin.mp4',
  });
  expect(sending).toEqual({ waiting: 1, over: 1, refused: 1, videos: 1 });
});

it('reconnaît un fichier à ses premiers octets, sans jamais croire une page web', () => {
  const bytes = (text: string) => Uint8Array.from([...text].map((char) => char.charCodeAt(0)));
  expect(typeOfBytes(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  expect(typeOfBytes(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe('image/png');
  expect(typeOfBytes(bytes('RIFF1234WEBPVP8 '))).toBe('image/webp');
  expect(typeOfBytes(bytes('%PDF-1.7'))).toBe('application/pdf');
  expect(typeOfBytes(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
  expect(typeOfBytes(bytes('<!doctype html>'))).toBeNull();
  expect(typeOfBytes(new Uint8Array())).toBeNull();
});
