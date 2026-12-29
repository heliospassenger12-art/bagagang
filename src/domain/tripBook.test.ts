import { imagePdf } from './pdfWriter';
import { qrDrawing } from './qrDrawing';
import { makeAlbum, makeEvent, makeTrip } from './testing';
import { BOOK_MAX_PHOTOS, BOOK_PAGE, bookAlbums, bookFileName, bookSelection, buildTripBook, placePhotos, splitPages, type BookLabels, type BookPage } from './tripBook';
import { tripBookHtml } from './tripBookHtml';
import type { MediaItem } from './types';

const AT = '2027-05-01T10:00:00.000Z';
const trip = makeTrip();
const photo = (id: string, overrides: Partial<MediaItem> = {}): MediaItem => ({
  id, createdAt: AT, updatedAt: AT, tripId: 'trip-1', albumId: 'groupe', kind: 'photo', file: `media/${id}.jpg`, thumbnailFile: null,
  width: 1600, height: 1200, durationMs: null, sizeBytes: null, authorId: 'me', takenAt: '2027-05-13T10:00:00.000Z', favoriteBy: [], ...overrides,
});
const group = makeAlbum({ id: 'groupe', ownerId: 'lea', visibility: 'group' });
const mine = makeAlbum({ id: 'a-moi', ownerId: 'me', visibility: 'private' });
const secret = makeAlbum({ id: 'a-lea', ownerId: 'lea', visibility: 'private' });
const albums = [group, mine, secret];
const all = new Set(albums.map((album) => album.id));
const labels: BookLabels = { gang: 'Le gang', day: (n) => `Jour ${n}`, others: 'Et aussi', days: (n) => `${n} jours`, photos: (n) => `${n} photos`, end: 'Fin', brand: 'BagaGang', own: 'Le vôtre' };
const words = (pages: BookPage[]) => pages.flatMap((page) => page.elements).flatMap((element) => (element.kind === 'text' ? [element.text] : []));
const book = (photos: MediaItem[], overrides: Partial<Parameters<typeof buildTripBook>[0]> = {}) =>
  buildTripBook({ trip, viewerId: 'me', names: ['Moi', 'Léa'], events: [], photos, site: 'https://exemple.test/app', labels, ...overrides });

describe('ce qui entre dans le livre', () => {
  const media = [photo('p1'), photo('p2', { albumId: 'a-moi' }), photo('p3', { albumId: 'a-lea', authorId: 'lea' }), photo('p4', { authorId: 'lea' }), photo('film', { kind: 'video' })];

  it('ne propose jamais l’album privé d’un autre, et ne coche pas d’office le mien', () => {
    expect(bookAlbums({ trip, viewerId: 'me', albums, media }).map(({ album, photos, preselected }) => [album.id, photos, preselected])).toEqual([
      ['groupe', 2, true],
      ['a-moi', 1, false],
    ]);
    expect(bookAlbums({ trip: { ...trip, memberIds: ['me'] }, viewerId: 'me', albums: [mine], media })[0]?.preselected).toBe(true);
  });

  it('demande l’accord pour la photo d’un autre, et n’en montre jamais une privée', () => {
    const before = bookSelection({ trip, viewerId: 'me', albums, media, albumIds: all, agreed: new Set() });
    expect(before.photos.map((item) => item.id)).toEqual(['p1', 'p2']);
    expect(before.others).toEqual([{ authorId: 'lea', photos: 1 }]);
    const after = bookSelection({ trip, viewerId: 'me', albums, media, albumIds: all, agreed: new Set(['lea']) });
    expect(after.photos.map((item) => item.id)).toEqual(['p1', 'p2', 'p4']);
  });

  it('s’arrête à la limite en gardant les favoris', () => {
    const many = Array.from({ length: 150 }, (_, i) => photo(`n${String(i).padStart(3, '0')}`, { favoriteBy: i === 149 ? ['me'] : [] }));
    const { photos, left } = bookSelection({ trip, viewerId: 'me', albums, media: many, albumIds: all, agreed: new Set() });
    expect(photos).toHaveLength(BOOK_MAX_PHOTOS);
    expect(left).toBe(50);
    expect(photos.at(-1)?.id).toBe('n149');
  });
});

describe('les pages', () => {
  it('range les photos par jour, dans le fuseau du voyage', () => {
    // 22 h 30 en temps universel = déjà le lendemain à Rome.
    const said = words(book([photo('a', { takenAt: '2027-05-12T22:30:00.000Z' }), photo('b', { takenAt: '2027-06-02T10:00:00.000Z' })]));
    expect(said).toContain('Jour 2');
    expect(said).not.toContain('Jour 1');
    expect(said).toContain('Et aussi');
  });

  it('n’écrit que les étapes vues par tout le groupe, sans adresse ni référence', () => {
    const day = { startsAt: '2027-05-13T08:00:00.000Z', startTimezone: 'Europe/Rome' };
    const events = [
      makeEvent({ ...day, id: 'e1', type: 'activity', title: 'Colisée', visibility: 'group', location: 'Piazza del Colosseo', reference: 'XYZ', notes: 'secret' }),
      makeEvent({ ...day, id: 'e2', type: 'activity', title: 'Surprise pour Léa', visibility: 'private' }),
      makeEvent({ ...day, id: 'e3', type: 'activity', title: 'Demande en mariage', visibility: 'custom', sharedWith: ['malik'] }),
      makeEvent({ ...day, id: 'e4', type: 'lodging', title: 'Hôtel Roma', visibility: 'group' }),
    ];
    const html = tripBookHtml(book([photo('a')], { events }), { of: () => null, font: null });
    expect(html).toContain('Colisée');
    for (const hidden of ['Surprise', 'mariage', 'Hôtel', 'Piazza', 'XYZ', 'secret']) expect(html).not.toContain(hidden);
  });

  it('n’annonce ni retour ni durée pour un aller simple', () => {
    const said = words(book([photo('a')], { trip: { ...trip, oneWay: true } })).join(' ');
    expect(said).toContain('Dès le');
    expect(said).not.toMatch(/\d+ jours/);
    expect(said).not.toContain('15 mai');
  });

  it('met au dos un code vers l’accueil du site, jamais vers le voyage', () => {
    const codes = (pages: BookPage[]) => pages.flatMap((page) => page.elements).flatMap((element) => (element.kind === 'code' ? [element.path] : []));
    expect(codes(book([photo('a')]))).toEqual([qrDrawing('https://exemple.test/app').path]);
    const without = book([photo('a')], { site: null });
    expect(codes(without)).toEqual([]);
    expect(words(without)).not.toContain('Le vôtre');
  });

  it('ne fait pas de livre sans photo, ni de page « gang » en solo', () => {
    expect(book([])).toEqual([]);
    expect(words(book([photo('a')], { names: ['Moi'] }))).not.toContain('Le gang');
  });

  it('garde chaque photo dans la page, sans chevauchement', () => {
    const sizes = [[1600, 1200], [1200, 1600], [4000, 800], [900, 2000]] as const;
    for (let n = 1; n <= 4; n += 1) {
      const area = { x: 40, y: 190, w: 515, h: 612 };
      const boxes = placePhotos(sizes.slice(0, n).map(([width, height]) => ({ width, height })), area);
      expect(boxes).toHaveLength(n);
      boxes.forEach((box, i) => {
        expect(box.x).toBeGreaterThanOrEqual(area.x - 0.01);
        expect(box.x + box.w).toBeLessThanOrEqual(area.x + area.w + 0.01);
        expect(box.y + box.h).toBeLessThanOrEqual(area.y + area.h + 0.01);
        expect(boxes.slice(i + 1).every((o) => o.x >= box.x + box.w || o.y >= box.y + box.h)).toBe(true);
      });
    }
    expect(splitPages([1, 2, 3, 4, 5]).map((page) => page.length)).toEqual([3, 2]);
  });

  it('protège les textes dans la page HTML', () => {
    const html = tripBookHtml(book([photo('a')], { trip: { ...trip, name: '<script>x</script>' } }), { of: () => null, font: null });
    expect(html).not.toContain('<script>');
  });

  it('donne un nom de fichier propre', () => {
    expect(bookFileName('Rome / été', 'Livre')).toBe('Rome été - Livre.pdf');
  });
});

describe('le PDF', () => {
  it('a une table des adresses exacte', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const file = Buffer.concat(imagePdf([{ jpeg, width: 10, height: 20 }, { jpeg, width: 10, height: 20 }], BOOK_PAGE, 'Été')).toString('latin1');
    expect(file.startsWith('%PDF-1.4')).toBe(true);
    const start = Number(/startxref\n(\d+)/.exec(file)![1]);
    expect(file.slice(start, start + 4)).toBe('xref');
    const rows = file.slice(start).match(/^\d{10} 00000 n /gm)!;
    expect(rows).toHaveLength(9);
    rows.forEach((row, index) => expect(file.slice(Number(row.slice(0, 10))).startsWith(`${index + 1} 0 obj`)).toBe(true));
  });
});
