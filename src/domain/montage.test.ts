import {
  MAX_MONTAGE_MEDIA,
  PHOTO_SLIDE_MS,
  TITLE_CARD_MS,
  VIDEO_FALLBACK_MS,
  addMediaIds,
  buildSlides,
  cleanMediaIds,
  clockDuration,
  consentAuthorIds,
  consentKey,
  countKinds,
  defaultIntro,
  estimateDurationMs,
  exportableMontageMedia,
  finishedMontagesFor,
  fitFrame,
  formatRatio,
  guideSteps,
  initialMontageSelection,
  isMontageFormat,
  montageCandidates,
  moveMediaId,
  photosAlbumName,
  sameMediaOrder,
  shortDestination,
  slideFit,
  statusAfterSelectionChange,
  titleCardText,
  toggleMediaId,
  visibleMontageMedia,
  visibleMontages,
} from './montage';
import { makeAlbum, makeTrip } from './testing';
import type { ID, MediaItem, Montage } from './types';

const AT = '2027-05-12T10:00:00.000Z';
const trip = makeTrip({ id: 'trip-1', memberIds: ['me', 'lea', 'malik'] });

function media(id: ID, albumId: ID, authorId: ID, overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    albumId,
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 1600,
    height: 1200,
    durationMs: null,
    sizeBytes: null,
    authorId,
    takenAt: AT,
    favoriteBy: [],
    ...overrides,
  };
}

function montage(overrides: Partial<Montage> = {}): Montage {
  return {
    id: 'montage-1',
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    title: 'Souvenirs de Rome',
    mediaIds: [],
    format: '9:16',
    intro: 'Rome · mai 2027',
    status: 'draft',
    exportedAt: null,
    resultFile: null,
    resultThumbnailFile: null,
    resultDurationMs: null,
    ownerId: 'me',
    visibility: 'private',
    sharedWith: [],
    ...overrides,
  };
}

// Trois albums : le mien (privé), celui du groupe (créé par Léa), celui de Léa (privé).
const mine = makeAlbum({ id: 'a-mine', ownerId: 'me', visibility: 'private', createdAt: '2027-05-01T08:00:00.000Z' });
const group = makeAlbum({ id: 'a-group', ownerId: 'lea', visibility: 'group', createdAt: '2027-05-01T09:00:00.000Z' });
const leaPrivate = makeAlbum({ id: 'a-lea', ownerId: 'lea', visibility: 'private', createdAt: '2027-05-01T10:00:00.000Z' });
const albums = [mine, group, leaPrivate];
const rows = [
  media('m1', 'a-mine', 'me'),
  media('m2', 'a-group', 'lea'),
  media('m3', 'a-group', 'me', { kind: 'video', durationMs: 8000 }),
  media('m4', 'a-lea', 'lea'),
];

describe('formats', () => {
  it('donne la proportion largeur / hauteur de chaque format', () => {
    expect(formatRatio('9:16')).toBeCloseTo(0.5625);
    expect(formatRatio('1:1')).toBe(1);
    expect(formatRatio('16:9')).toBeCloseTo(1.7778, 3);
  });

  it('reconnaît un format valide', () => {
    expect(isMontageFormat('1:1')).toBe(true);
    expect(isMontageFormat('4:5')).toBe(false);
    expect(isMontageFormat(null)).toBe(false);
  });

  it('fait tenir le cadre dans la place disponible sans le déformer', () => {
    expect(fitFrame('9:16', { width: 390, height: 600 })).toEqual({ width: 337, height: 600 });
    expect(fitFrame('16:9', { width: 390, height: 600 })).toEqual({ width: 390, height: 219 });
    expect(fitFrame('1:1', { width: 390, height: 300 })).toEqual({ width: 300, height: 300 });
    expect(fitFrame('1:1', { width: -5, height: 300 })).toEqual({ width: 0, height: 0 });
  });
});

describe('textes par défaut', () => {
  it('garde le nom court du lieu', () => {
    expect(shortDestination('Rome, Italie')).toBe('Rome');
    expect(shortDestination('  New   York ')).toBe('New York');
    expect(shortDestination('Lisbonne (3 nuits) → Evora (2 nuits) → Sagres (Faro) → Lagos, Portugal')).toBe('Lisbonne → Lagos');
  });

  it('propose « lieu · mois année » pour le carton de titre', () => {
    expect(defaultIntro({ destination: 'Rome, Italie', name: 'Week-end', startDate: '2027-05-12' })).toBe('Rome · mai 2027');
    expect(defaultIntro({ destination: '', name: 'Week-end ski', startDate: '2028-02-01' })).toBe('Week-end ski · février 2028');
    expect(defaultIntro({ destination: 'Lyon', name: 'x', startDate: 'pas-une-date' })).toBe('Lyon');
  });

  it('affiche le texte saisi sur le carton, sinon le titre', () => {
    expect(titleCardText({ title: 'Souvenirs de Rome', intro: '  Rome 2027 ' })).toBe('Rome 2027');
    expect(titleCardText({ title: 'Souvenirs de Rome', intro: '   ' })).toBe('Souvenirs de Rome');
  });

  it('nomme l’album Photos « BagaGang – titre » sans caractère gênant', () => {
    expect(photosAlbumName('Souvenirs de Rome')).toBe('BagaGang – Souvenirs de Rome');
    expect(photosAlbumName('  Jour 1 / plage\nsoir ')).toBe('BagaGang – Jour 1 plage soir');
    expect(photosAlbumName('   ')).toBe('BagaGang – Montage');
    expect(photosAlbumName('x'.repeat(200)).length).toBe(80);
  });
});

describe('sélection', () => {
  it('nettoie les identifiants (vides, doublons) en gardant l’ordre', () => {
    expect(cleanMediaIds(['b', 'a', '', 'b', 'c'])).toEqual(['b', 'a', 'c']);
  });

  it('compare deux ordres', () => {
    expect(sameMediaOrder(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameMediaOrder(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameMediaOrder(['a'], ['a', 'b'])).toBe(false);
  });

  it('ajoute à la fin, retire si déjà présent', () => {
    expect(toggleMediaId(['a'], 'b')).toEqual({ ids: ['a', 'b'], limitReached: false });
    expect(toggleMediaId(['a', 'b'], 'a')).toEqual({ ids: ['b'], limitReached: false });
  });

  it('refuse d’ajouter au-delà de la limite, mais laisse retirer', () => {
    const full = Array.from({ length: MAX_MONTAGE_MEDIA }, (_, index) => `m${index}`);
    expect(toggleMediaId(full, 'extra')).toEqual({ ids: full, limitReached: true });
    expect(toggleMediaId(full, 'm0').ids).toHaveLength(MAX_MONTAGE_MEDIA - 1);
  });

  it('ajoute tout un album sans dépasser la limite', () => {
    expect(addMediaIds(['a'], ['b', 'a', 'c'], 3)).toEqual({ ids: ['a', 'b', 'c'], skipped: 0 });
    expect(addMediaIds(['a', 'b'], ['c', 'd', 'e'], 3)).toEqual({ ids: ['a', 'b', 'c'], skipped: 2 });
  });

  it('déplace un élément (monter, descendre, glisser)', () => {
    expect(moveMediaId(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveMediaId(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    // Positions hors limites : ramenées aux bords, ou ignorées si le départ n'existe pas.
    expect(moveMediaId(['a', 'b', 'c'], 0, 99)).toEqual(['b', 'c', 'a']);
    expect(moveMediaId(['a', 'b', 'c'], 1, -4)).toEqual(['b', 'a', 'c']);
    expect(moveMediaId(['a', 'b', 'c'], 7, 0)).toEqual(['a', 'b', 'c']);
  });
});

describe('qui voit quoi dans la sélection', () => {
  const mediaIds = ['m1', 'm2', 'm3', 'm4', 'supprime'];

  it('l’auteur voit ses médias et ceux des albums partagés, dans l’ordre du montage', () => {
    const result = visibleMontageMedia({ mediaIds: ['m3', 'm1', 'm2'], media: rows, albums, userId: 'me', trip });
    expect(result.items.map((item) => item.id)).toEqual(['m3', 'm1', 'm2']);
    expect(result.unavailable).toBe(0);
  });

  it('un autre participant ne voit QUE les médias des albums qu’il voit', () => {
    // Malik ne voit ni mon album privé (m1) ni celui de Léa (m4).
    const result = visibleMontageMedia({ mediaIds, media: rows, albums, userId: 'malik', trip });
    expect(result.items.map((item) => item.id)).toEqual(['m2', 'm3']);
    expect(result.unavailable).toBe(3);
  });

  it('Léa voit son album privé mais pas le mien', () => {
    const result = visibleMontageMedia({ mediaIds, media: rows, albums, userId: 'lea', trip });
    expect(result.items.map((item) => item.id)).toEqual(['m2', 'm3', 'm4']);
    expect(result.unavailable).toBe(2);
  });

  it('quelqu’un qui ne participe pas au voyage ne voit rien', () => {
    const result = visibleMontageMedia({ mediaIds, media: rows, albums, userId: 'intrus', trip });
    expect(result.items).toEqual([]);
    expect(result.unavailable).toBe(5);
  });

  it('compte comme indisponible un média supprimé ou d’un autre voyage', () => {
    const foreign = media('ailleurs', 'a-mine', 'me', { tripId: 'trip-2' });
    const result = visibleMontageMedia({
      mediaIds: ['m1', 'ailleurs', 'supprime'],
      media: [...rows, foreign],
      albums,
      userId: 'me',
      trip,
    });
    expect(result.items.map((item) => item.id)).toEqual(['m1']);
    expect(result.unavailable).toBe(2);
  });

  it('pour l’export, ne garde que ce que l’auteur peut diffuser', () => {
    const result = exportableMontageMedia({ mediaIds, media: rows, albums, userId: 'me', trip });
    // m4 est dans l'album privé de Léa : jamais diffusable par moi.
    expect(result.items.map((item) => item.id)).toEqual(['m1', 'm2', 'm3']);
    expect(result.unavailable).toBe(2);
  });

  it('propose les médias de tous les albums visibles, rangés par album', () => {
    const groups = montageCandidates({ media: rows, albums, userId: 'me', trip });
    expect(groups.map((entry) => [entry.album.id, entry.items.map((item) => item.id)])).toEqual([
      ['a-mine', ['m1']],
      ['a-group', ['m2', 'm3']],
    ]);
  });

  it('ne propose jamais l’album privé d’un autre, ni un album vide', () => {
    const empty = makeAlbum({ id: 'a-vide', ownerId: 'malik', visibility: 'group' });
    const groups = montageCandidates({ media: rows, albums: [...albums, empty], userId: 'malik', trip });
    expect(groups.map((entry) => entry.album.id)).toEqual(['a-group']);
  });

  it('range les médias d’un album du plus ancien au plus récent', () => {
    const ordered = [
      media('tard', 'a-mine', 'me', { takenAt: '2027-05-13T10:00:00.000Z' }),
      media('tot', 'a-mine', 'me', { takenAt: '2027-05-12T08:00:00.000Z' }),
    ];
    const groups = montageCandidates({ media: ordered, albums: [mine], userId: 'me', trip });
    expect(groups[0].items.map((item) => item.id)).toEqual(['tot', 'tard']);
  });
});

describe('accord des auteurs', () => {
  it('liste les auteurs des médias qui ne sont pas de moi', () => {
    expect(consentAuthorIds(rows, 'me')).toEqual(['lea']);
    expect(consentAuthorIds(rows, 'lea')).toEqual(['me']);
    expect(consentAuthorIds([rows[0]], 'me')).toEqual([]);
  });

  it('ne redemande pas l’accord pour un média déjà dans le montage', () => {
    expect(consentAuthorIds(rows, 'me', ['m2', 'm4'])).toEqual([]);
    expect(consentAuthorIds(rows, 'me', ['m2'])).toEqual(['lea']);
  });

  it('change d’empreinte quand la liste des médias concernés change', () => {
    const first = consentKey([rows[0], rows[1]], 'me');
    expect(first).toBe('lea:m2');
    expect(consentKey([rows[0], rows[1], rows[3]], 'me')).not.toBe(first);
    // L'ordre ne compte pas : réordonner ne décoche pas la case.
    expect(consentKey([rows[3], rows[1]], 'me')).toBe(consentKey([rows[1], rows[3]], 'me'));
    expect(consentKey([rows[0]], 'me')).toBe('');
  });
});

describe('aperçu animé', () => {
  it('commence par le carton de titre puis suit l’ordre des médias', () => {
    const slides = buildSlides(montage(), [rows[0], rows[2]]);
    expect(slides.map((slide) => [slide.kind, slide.durationMs])).toEqual([
      ['title', TITLE_CARD_MS],
      ['photo', PHOTO_SLIDE_MS],
      ['video', 8000],
    ]);
    expect(slides[0]).toMatchObject({ text: 'Rome · mai 2027' });
  });

  it('donne une durée de secours à une vidéo de durée inconnue', () => {
    const slides = buildSlides(montage(), [media('v', 'a-mine', 'me', { kind: 'video', durationMs: null })]);
    expect(slides[1].durationMs).toBe(VIDEO_FALLBACK_MS);
  });

  it('estime la durée : carton + 3 s par photo + durée des vidéos', () => {
    expect(estimateDurationMs([])).toBe(0);
    expect(estimateDurationMs([rows[0], rows[1], rows[2]])).toBe(TITLE_CARD_MS + 2 * PHOTO_SLIDE_MS + 8000);
    expect(estimateDurationMs([rows[0]], false)).toBe(PHOTO_SLIDE_MS);
  });

  it('écrit une durée en minutes et secondes', () => {
    expect(clockDuration(7000)).toBe('0:07');
    expect(clockDuration(65_400)).toBe('1:05');
    expect(clockDuration(3_723_000)).toBe('1:02:03');
    expect(clockDuration(null)).toBe('');
  });

  it('compte photos et vidéos', () => {
    expect(countKinds(rows)).toEqual({ photos: 3, videos: 1 });
  });

  it('remplit le cadre quand la photo a presque la bonne forme, sinon la montre en entier', () => {
    // Photo 4:3 dans un film 16:9 ou carré : on rogne un peu, elle remplit le cadre.
    expect(slideFit({ width: 1600, height: 1200 }, '16:9')).toBe('cover');
    expect(slideFit({ width: 1600, height: 1200 }, '1:1')).toBe('cover');
    // Portrait 3:4 dans un film vertical : pareil.
    expect(slideFit({ width: 1200, height: 1600 }, '9:16')).toBe('cover');
    // Photo horizontale dans un film vertical : la remplir en couperait plus de la moitié.
    expect(slideFit({ width: 1600, height: 1200 }, '9:16')).toBe('contain');
    expect(slideFit({ width: 1920, height: 1080 }, '1:1')).toBe('contain');
    // Taille inconnue (vidéo importée depuis un navigateur) : rien n'est coupé au hasard.
    expect(slideFit({ width: 0, height: 0 }, '9:16')).toBe('contain');
  });
});

describe('état et étapes', () => {
  it('un montage envoyé redevient brouillon si la sélection change', () => {
    const exported = montage({ status: 'exported', mediaIds: ['m1', 'm2'] });
    expect(statusAfterSelectionChange(exported, ['m1', 'm2'])).toBe('exported');
    expect(statusAfterSelectionChange(exported, ['m2', 'm1'])).toBe('draft');
    expect(statusAfterSelectionChange(montage({ status: 'done', mediaIds: ['m1'] }), [])).toBe('done');
    expect(statusAfterSelectionChange(montage({ status: 'draft', mediaIds: ['m1'] }), ['m2'])).toBe('draft');
  });

  it('indique où en est le guide en trois étapes', () => {
    expect(guideSteps(montage())).toEqual({ send: 'current', capcut: 'todo', result: 'todo' });
    expect(guideSteps(montage({ status: 'exported' }))).toEqual({ send: 'done', capcut: 'current', result: 'current' });
    expect(guideSteps(montage({ status: 'done', resultFile: 'montages/v.mp4' }))).toEqual({
      send: 'done',
      capcut: 'done',
      result: 'done',
    });
  });
});

describe('listes', () => {
  const privateOfMe = montage({ id: 'p', ownerId: 'me', updatedAt: '2027-05-10T10:00:00.000Z' });
  const sharedByLea = montage({
    id: 's',
    ownerId: 'lea',
    visibility: 'group',
    updatedAt: '2027-05-11T10:00:00.000Z',
    status: 'done',
    resultFile: 'montages/s.mp4',
  });
  const privateOfLea = montage({ id: 'l', ownerId: 'lea', status: 'done', resultFile: 'montages/l.mp4' });
  const elsewhere = montage({ id: 'e', ownerId: 'me', tripId: 'trip-2', status: 'done', resultFile: 'montages/e.mp4' });
  const all = [privateOfMe, sharedByLea, privateOfLea, elsewhere];

  it('ne montre que les montages du voyage visibles par la personne, les plus récents d’abord', () => {
    expect(visibleMontages(all, 'me', trip).map((entry) => entry.id)).toEqual(['s', 'p']);
    expect(visibleMontages(all, 'malik', trip).map((entry) => entry.id)).toEqual(['s']);
    expect(visibleMontages(all, 'lea', trip).map((entry) => entry.id)).toEqual(['l', 's']);
    expect(visibleMontages(all, 'intrus', trip)).toEqual([]);
  });

  it('pour les Souvenirs : seulement les montages terminés, visibles, des voyages où l’on participe', () => {
    const trips = [trip, makeTrip({ id: 'trip-2', memberIds: ['lea'] })];
    expect(finishedMontagesFor(all, trips, 'me').map((entry) => entry.id)).toEqual(['s']);
    expect(finishedMontagesFor(all, trips, 'lea').map((entry) => entry.id)).toEqual(['l', 's']);
    expect(finishedMontagesFor(all, trips, 'intrus')).toEqual([]);
  });
});

describe('sélection de départ (montage ouvert depuis un album)', () => {
  const shared = makeAlbum({ id: 'shared', ownerId: 'lea', visibility: 'group', createdAt: '2027-05-10T10:00:00.000Z' });
  const mine = makeAlbum({ id: 'mine', ownerId: 'me', createdAt: '2027-05-11T10:00:00.000Z' });
  const secret = makeAlbum({ id: 'secret', ownerId: 'lea' });
  const rows = [
    media('s-late', 'shared', 'lea', { takenAt: '2027-05-13T10:00:00.000Z' }),
    media('s-early', 'shared', 'me', { takenAt: '2027-05-12T08:00:00.000Z' }),
    media('m-1', 'mine', 'me'),
    media('hidden', 'secret', 'lea'),
  ];
  const groups = montageCandidates({ media: rows, albums: [shared, mine, secret], userId: 'me', trip });

  it('ne choisit rien sans demande', () => {
    expect(initialMontageSelection(groups, null)).toEqual({ ids: [], skipped: 0, refused: 0 });
    expect(initialMontageSelection(groups, {})).toEqual({ ids: [], skipped: 0, refused: 0 });
  });

  it('prend tout un album, du plus ancien au plus récent', () => {
    expect(initialMontageSelection(groups, { albumId: 'shared' })).toEqual({
      ids: ['s-early', 's-late'],
      skipped: 0,
      refused: 0,
    });
  });

  it('prend les médias cochés, dans l’ordre du récit et sans doublon', () => {
    expect(initialMontageSelection(groups, { mediaIds: ['m-1', 's-late', 'm-1'] }).ids).toEqual(['s-late', 'm-1']);
  });

  it('refuse le média privé d’un autre, un média inconnu et un album que l’on ne voit pas', () => {
    expect(initialMontageSelection(groups, { mediaIds: ['hidden', 'inconnu', 'm-1'] })).toEqual({
      ids: ['m-1'],
      skipped: 0,
      refused: 2,
    });
    expect(initialMontageSelection(groups, { albumId: 'secret' }).ids).toEqual([]);
    // Léa, elle, peut partir de son album privé.
    const forLea = montageCandidates({ media: rows, albums: [shared, mine, secret], userId: 'lea', trip });
    expect(initialMontageSelection(forLea, { albumId: 'secret' }).ids).toEqual(['hidden']);
    expect(initialMontageSelection(forLea, { mediaIds: ['m-1'] })).toEqual({ ids: [], skipped: 0, refused: 1 });
  });

  it('s’arrête à la limite du montage et dit combien sont restés de côté', () => {
    const many = Array.from({ length: MAX_MONTAGE_MEDIA + 5 }, (_, index) =>
      media(`p-${String(index).padStart(2, '0')}`, 'mine', 'me', {
        takenAt: `2027-05-12T10:${String(index).padStart(2, '0')}:00.000Z`,
      }),
    );
    const big = montageCandidates({ media: many, albums: [mine], userId: 'me', trip });
    const result = initialMontageSelection(big, { albumId: 'mine' });
    expect(result.ids).toHaveLength(MAX_MONTAGE_MEDIA);
    expect(result.ids[0]).toBe('p-00');
    expect(result.skipped).toBe(5);
    expect(initialMontageSelection(big, { albumId: 'mine' }, 2)).toMatchObject({ ids: ['p-00', 'p-01'], skipped: 33 });
  });
});
