import { SOCIAL_FORMATS, getSocialFormat } from '@/domain/social';

import {
  MAX_PHOTO_EDGE,
  assetKind,
  errorMessage,
  extensionFromMime,
  extensionFromName,
  fitWithinLongEdge,
  isDisposableTempUri,
  mimeFromExtension,
  normalizeDurationMs,
  normalizeExtension,
  parseExifDate,
  planPhotoImport,
  planShareCrop,
  resolveExtension,
  resolveMimeType,
  shareFileName,
  sharingOptionsFor,
  thumbnailTimeSeconds,
} from './mediaHelpers';

describe('fitWithinLongEdge (réduction à 2048 px)', () => {
  it('réduit une photo paysage de 12 Mpx à 2048 × 1536', () => {
    expect(fitWithinLongEdge(4032, 3024)).toEqual({ width: 2048, height: 1536, resized: true });
  });

  it('réduit une photo portrait en gardant les proportions', () => {
    expect(fitWithinLongEdge(3024, 4032)).toEqual({ width: 1536, height: 2048, resized: true });
  });

  it('réduit une photo de 48 Mpx', () => {
    expect(fitWithinLongEdge(8064, 6048)).toEqual({ width: 2048, height: 1536, resized: true });
  });

  it('ne touche pas une photo déjà assez petite, ni une photo pile à la limite', () => {
    expect(fitWithinLongEdge(1600, 1200)).toEqual({ width: 1600, height: 1200, resized: false });
    expect(fitWithinLongEdge(2048, 1365)).toEqual({ width: 2048, height: 1365, resized: false });
  });

  it('n’agrandit jamais', () => {
    expect(fitWithinLongEdge(320, 240, 2048)).toEqual({ width: 320, height: 240, resized: false });
  });

  it('garde au moins 1 px sur un panorama très allongé', () => {
    const fitted = fitWithinLongEdge(20000, 3, 2048);
    expect(fitted).toEqual({ width: 2048, height: 1, resized: true });
  });

  it('accepte une autre limite', () => {
    expect(fitWithinLongEdge(1920, 1080, 640)).toEqual({ width: 640, height: 360, resized: true });
  });

  it('renvoie une taille inconnue telle quelle, sans division par zéro', () => {
    expect(fitWithinLongEdge(0, 0)).toEqual({ width: 0, height: 0, resized: false });
    expect(fitWithinLongEdge(Number.NaN, 300)).toEqual({ width: 0, height: 300, resized: false });
    expect(fitWithinLongEdge(4000, 3000, 0)).toEqual({ width: 4000, height: 3000, resized: false });
  });

  it('utilise 2048 px par défaut', () => {
    expect(MAX_PHOTO_EDGE).toBe(2048);
  });
});

describe('extensions et types MIME', () => {
  it('nettoie une extension', () => {
    expect(normalizeExtension('.JPG')).toBe('jpg');
    expect(normalizeExtension('mp4')).toBe('mp4');
    expect(normalizeExtension('')).toBeNull();
    expect(normalizeExtension('pas une extension')).toBeNull();
    expect(normalizeExtension(null)).toBeNull();
  });

  it('lit l’extension d’une URI ou d’un nom de fichier', () => {
    expect(extensionFromName('file:///var/cache/ImagePicker/ABC-123.HEIC')).toBe('heic');
    expect(extensionFromName('IMG_0042.jpeg')).toBe('jpeg');
    expect(extensionFromName('media/3f2a.mp4')).toBe('mp4');
    expect(extensionFromName('https://exemple.fr/photo.png?taille=2#haut')).toBe('png');
    expect(extensionFromName('archive.tar.gz')).toBe('gz');
  });

  it('renvoie null quand il n’y a pas d’extension', () => {
    expect(extensionFromName('blob:http://localhost:8081/1b2c-3d4e')).toBeNull();
    expect(extensionFromName('file:///dossier.v2/fichier')).toBeNull();
    expect(extensionFromName('.cache')).toBeNull();
    expect(extensionFromName('')).toBeNull();
    expect(extensionFromName(undefined)).toBeNull();
  });

  it('déduit l’extension d’une URI data:', () => {
    expect(extensionFromName('data:image/png;base64,iVBORw0KGgo=')).toBe('png');
    expect(extensionFromName('data:application/pdf;base64,AAAA')).toBeNull();
  });

  it('associe extensions et types MIME dans les deux sens', () => {
    expect(mimeFromExtension('jpg')).toBe('image/jpeg');
    expect(mimeFromExtension('.JPEG')).toBe('image/jpeg');
    expect(mimeFromExtension('png')).toBe('image/png');
    expect(mimeFromExtension('heic')).toBe('image/heic');
    expect(mimeFromExtension('mov')).toBe('video/quicktime');
    expect(mimeFromExtension('mp4')).toBe('video/mp4');
    expect(mimeFromExtension('xyz')).toBeNull();
    expect(mimeFromExtension(null)).toBeNull();

    expect(extensionFromMime('image/jpeg')).toBe('jpg');
    expect(extensionFromMime('IMAGE/HEIC')).toBe('heic');
    expect(extensionFromMime('video/quicktime')).toBe('mov');
    expect(extensionFromMime('video/mp4; codecs="avc1"')).toBe('mp4');
    expect(extensionFromMime('application/pdf')).toBeNull();
    expect(extensionFromMime(undefined)).toBeNull();
  });

  it('choisit l’extension du fichier réel avant le type MIME et le nom d’origine', () => {
    expect(
      resolveExtension(
        { uri: 'file:///cache/ImagePicker/a.mp4', mimeType: 'video/quicktime', fileName: 'IMG_1.MOV' },
        'video',
      ),
    ).toBe('mp4');
    expect(
      resolveExtension({ uri: 'blob:http://localhost/1', mimeType: 'image/png', fileName: 'a.jpg' }, 'photo'),
    ).toBe('png');
    expect(resolveExtension({ uri: 'blob:http://localhost/1', fileName: 'Plage.WEBP' }, 'photo')).toBe('webp');
  });

  it('se rabat sur jpg ou mp4 quand rien n’est connu', () => {
    expect(resolveExtension({ uri: 'blob:http://localhost/1' }, 'photo')).toBe('jpg');
    expect(resolveExtension({ uri: 'content://media/42' }, 'video')).toBe('mp4');
    expect(resolveExtension({ uri: 'file:///x/fichier.bin' }, 'photo')).toBe('jpg');
  });

  it('donne le type MIME d’un fichier', () => {
    expect(resolveMimeType({ uri: 'media/a.png' }, 'photo')).toBe('image/png');
    expect(resolveMimeType({ uri: 'media/a.mov' }, 'video')).toBe('video/quicktime');
    expect(resolveMimeType({ uri: 'blob:http://localhost/1' }, 'photo')).toBe('image/jpeg');
    expect(resolveMimeType({ uri: 'blob:http://localhost/1' }, 'video')).toBe('video/mp4');
  });
});

describe('assetKind', () => {
  it('fait confiance au type annoncé par le sélecteur', () => {
    expect(assetKind({ type: 'image', uri: 'file:///a.heic' })).toBe('photo');
    expect(assetKind({ type: 'livePhoto', uri: 'file:///a.heic' })).toBe('photo');
    expect(assetKind({ type: 'video', uri: 'file:///a.mov' })).toBe('video');
    expect(assetKind({ type: 'pairedVideo', uri: 'file:///a.mov' })).toBe('video');
  });

  it('se rabat sur le type MIME puis sur l’extension', () => {
    expect(assetKind({ type: null, mimeType: 'video/mp4', uri: 'content://media/1' })).toBe('video');
    expect(assetKind({ mimeType: '', uri: 'file:///a.JPG' })).toBe('photo');
    expect(assetKind({ uri: 'blob:http://localhost/1', fileName: 'clip.mov' })).toBe('video');
  });

  it('renvoie null pour autre chose', () => {
    expect(assetKind({ uri: 'file:///a.pdf', mimeType: 'application/pdf' })).toBeNull();
    expect(assetKind({ uri: 'blob:http://localhost/1' })).toBeNull();
  });
});

describe('planPhotoImport (compression intelligente)', () => {
  it('réduit une grande photo JPEG', () => {
    expect(planPhotoImport({ uri: 'file:///a.jpg', width: 4032, height: 3024 })).toEqual({
      action: 'reencode',
      reason: 'too-large',
      maxEdge: 2048,
      expected: { width: 2048, height: 1536 },
    });
  });

  it('réduit ET convertit une grande photo HEIC', () => {
    const plan = planPhotoImport({ uri: 'file:///a.HEIC', width: 3024, height: 4032, mimeType: 'image/heic' });
    expect(plan).toEqual({
      action: 'reencode',
      reason: 'too-large',
      maxEdge: 2048,
      expected: { width: 1536, height: 2048 },
    });
  });

  it('garde telle quelle une petite photo JPEG, PNG ou GIF', () => {
    expect(planPhotoImport({ uri: 'file:///a.jpeg', width: 1600, height: 1200 })).toEqual({
      action: 'keep',
      extension: 'jpeg',
    });
    expect(planPhotoImport({ uri: 'file:///capture.png', width: 1170, height: 2048 })).toEqual({
      action: 'keep',
      extension: 'png',
    });
    expect(planPhotoImport({ uri: 'file:///anim.gif', width: 480, height: 270 })).toEqual({
      action: 'keep',
      extension: 'gif',
    });
  });

  it('convertit une petite photo HEIC sans changer sa taille', () => {
    expect(planPhotoImport({ uri: 'file:///a.heic', width: 1440, height: 1080 })).toEqual({
      action: 'reencode',
      reason: 'format',
      maxEdge: 2048,
      expected: { width: 1440, height: 1080 },
    });
  });

  it('convertit aussi les autres formats peu répandus (HEIF, AVIF, WebP, RAW)', () => {
    for (const extension of ['heif', 'avif', 'webp', 'dng', 'tiff']) {
      const plan = planPhotoImport({ uri: `file:///a.${extension}`, width: 800, height: 600 });
      expect(plan.action).toBe('reencode');
    }
  });

  it('reconnaît le HEIC par son type MIME quand l’URI n’a pas d’extension', () => {
    const plan = planPhotoImport({ uri: 'content://media/42', mimeType: 'image/heic', width: 800, height: 600 });
    expect(plan).toMatchObject({ action: 'reencode', reason: 'format' });
  });

  it('ré-enregistre par sécurité une photo de taille inconnue', () => {
    expect(planPhotoImport({ uri: 'file:///a.jpg', width: 0, height: 0 })).toEqual({
      action: 'reencode',
      reason: 'unknown-size',
      maxEdge: 2048,
      expected: null,
    });
  });
});

describe('parseExifDate', () => {
  it('lit la date de prise de vue avec son décalage horaire', () => {
    expect(
      parseExifDate({ DateTimeOriginal: '2027:05:12 18:03:22', OffsetTimeOriginal: '+02:00' }),
    ).toBe('2027-05-12T16:03:22.000Z');
    expect(
      parseExifDate({ DateTimeOriginal: '2027:01:01 00:30:00', OffsetTimeOriginal: '-0500' }),
    ).toBe('2027-01-01T05:30:00.000Z');
  });

  it('sans décalage, interprète l’heure dans le fuseau du téléphone', () => {
    const expected = new Date(2027, 4, 12, 18, 3, 22).toISOString();
    expect(parseExifDate({ DateTimeOriginal: '2027:05:12 18:03:22' })).toBe(expected);
  });

  it('préfère DateTimeOriginal, puis DateTimeDigitized, puis DateTime', () => {
    expect(
      parseExifDate({
        DateTime: '2027:06:01 10:00:00',
        OffsetTime: '+00:00',
        DateTimeDigitized: '2027:05:20 10:00:00',
        OffsetTimeDigitized: '+00:00',
      }),
    ).toBe('2027-05-20T10:00:00.000Z');
    expect(parseExifDate({ DateTime: '2027:06:01 10:00:00', OffsetTime: '+00:00' })).toBe(
      '2027-06-01T10:00:00.000Z',
    );
  });

  it('ignore une date invalide et passe à la suivante', () => {
    expect(
      parseExifDate({
        DateTimeOriginal: '0000:00:00 00:00:00',
        DateTime: '2027:06:01 10:00:00',
        OffsetTime: '+00:00',
      }),
    ).toBe('2027-06-01T10:00:00.000Z');
  });

  it('renvoie null sans donnée exploitable', () => {
    expect(parseExifDate(null)).toBeNull();
    expect(parseExifDate(undefined)).toBeNull();
    expect(parseExifDate({})).toBeNull();
    expect(parseExifDate({ DateTimeOriginal: 'hier soir' })).toBeNull();
    expect(parseExifDate({ DateTimeOriginal: 1715537002 })).toBeNull();
    expect(parseExifDate({ DateTimeOriginal: '2027:13:40 25:61:61' })).toBeNull();
  });
});

describe('durée et miniature des vidéos', () => {
  it('arrondit des millisecondes (iOS, Android)', () => {
    expect(normalizeDurationMs(12345.678)).toBe(12346);
  });

  it('convertit les secondes renvoyées par un navigateur', () => {
    expect(normalizeDurationMs(12.5, true)).toBe(12500);
  });

  it('renvoie null pour une durée absente ou invalide', () => {
    expect(normalizeDurationMs(null)).toBeNull();
    expect(normalizeDurationMs(undefined)).toBeNull();
    expect(normalizeDurationMs(0)).toBeNull();
    expect(normalizeDurationMs(-4)).toBeNull();
    expect(normalizeDurationMs(Number.NaN)).toBeNull();
    expect(normalizeDurationMs(Number.POSITIVE_INFINITY, true)).toBeNull();
  });

  it('prend la miniature à 1 s, ou au milieu d’une vidéo très courte', () => {
    expect(thumbnailTimeSeconds(30_000)).toBe(1);
    expect(thumbnailTimeSeconds(2_000)).toBe(1);
    expect(thumbnailTimeSeconds(800)).toBe(0.4);
    expect(thumbnailTimeSeconds(null)).toBe(0);
    expect(thumbnailTimeSeconds(0)).toBe(0);
  });

  it('reste toujours avant la fin de la vidéo', () => {
    for (const duration of [1, 37, 500, 1999, 2001, 60_000]) {
      expect(thumbnailTimeSeconds(duration) * 1000).toBeLessThan(duration);
    }
  });
});

describe('shareFileName', () => {
  it('numérote à partir de 1', () => {
    expect(shareFileName(0, 'jpg')).toBe('bagagang-1.jpg');
    expect(shareFileName(9, 'mp4')).toBe('bagagang-10.mp4');
  });

  it('nettoie l’extension', () => {
    expect(shareFileName(1, '.JPEG')).toBe('bagagang-2.jpg');
    expect(shareFileName(0, 'MOV')).toBe('bagagang-1.mov');
    expect(shareFileName(0, '')).toBe('bagagang-1.jpg');
  });

  it('tolère un numéro invalide et accepte un autre préfixe', () => {
    expect(shareFileName(-3, 'png')).toBe('bagagang-1.png');
    expect(shareFileName(Number.NaN, 'png')).toBe('bagagang-1.png');
    expect(shareFileName(2.7, 'png')).toBe('bagagang-3.png');
    expect(shareFileName(0, 'jpg', 'rome')).toBe('rome-1.jpg');
  });
});

describe('planShareCrop (recadrage + taille du format)', () => {
  const square = getSocialFormat('1:1');
  const portrait = getSocialFormat('4:5');
  const vertical = getSocialFormat('9:16');

  it('ne prévoit rien pour le format original', () => {
    expect(planShareCrop(2048, 1536, getSocialFormat('original'))).toBeNull();
  });

  it('carré dans une photo paysage : on coupe les côtés puis on réduit à 1080', () => {
    expect(planShareCrop(2048, 1536, square)).toEqual({
      crop: { originX: 256, originY: 0, width: 1536, height: 1536 },
      output: { width: 1080, height: 1080 },
      needsResize: true,
    });
  });

  it('portrait 4:5 dans une photo paysage', () => {
    expect(planShareCrop(2048, 1536, portrait)).toEqual({
      crop: { originX: 409, originY: 0, width: 1229, height: 1536 },
      output: { width: 1080, height: 1350 },
      needsResize: true,
    });
  });

  it('vertical 9:16 dans une photo portrait : on coupe les côtés', () => {
    expect(planShareCrop(1536, 2048, vertical)).toEqual({
      crop: { originX: 192, originY: 0, width: 1152, height: 2048 },
      output: { width: 1080, height: 1920 },
      needsResize: true,
    });
  });

  it('carré dans une photo portrait : on coupe le haut et le bas', () => {
    expect(planShareCrop(1536, 2048, square)).toEqual({
      crop: { originX: 0, originY: 256, width: 1536, height: 1536 },
      output: { width: 1080, height: 1080 },
      needsResize: true,
    });
  });

  it('n’agrandit jamais : une découpe plus petite que le format garde sa taille', () => {
    // 9:16 dans une photo paysage 2048 × 1536 → bande de 864 px de large.
    expect(planShareCrop(2048, 1536, vertical)).toEqual({
      crop: { originX: 592, originY: 0, width: 864, height: 1536 },
      output: { width: 864, height: 1536 },
      needsResize: false,
    });
    expect(planShareCrop(800, 600, square)).toEqual({
      crop: { originX: 100, originY: 0, width: 600, height: 600 },
      output: { width: 600, height: 600 },
      needsResize: false,
    });
  });

  it('une photo déjà au bon format et à la bonne taille n’est pas redimensionnée', () => {
    expect(planShareCrop(1080, 1350, portrait)).toEqual({
      crop: { originX: 0, originY: 0, width: 1080, height: 1350 },
      output: { width: 1080, height: 1350 },
      needsResize: false,
    });
  });

  it('le rectangle reste dans l’image et respecte le format, pour toutes les tailles', () => {
    const sizes: [number, number][] = [
      [4032, 3024],
      [3024, 4032],
      [2048, 1365],
      [1179, 2556],
      [1000, 1000],
      [333, 777],
      [5000, 500],
      [1, 1],
    ];
    for (const format of SOCIAL_FORMATS) {
      for (const [width, height] of sizes) {
        const plan = planShareCrop(width, height, format);
        if (format.ratio === null) {
          expect(plan).toBeNull();
          continue;
        }
        expect(plan).not.toBeNull();
        if (!plan) continue;
        const { crop, output } = plan;
        expect(crop.originX).toBeGreaterThanOrEqual(0);
        expect(crop.originY).toBeGreaterThanOrEqual(0);
        expect(crop.originX + crop.width).toBeLessThanOrEqual(width);
        expect(crop.originY + crop.height).toBeLessThanOrEqual(height);
        // Jamais plus grand que le format, jamais plus grand que la découpe.
        expect(output.width).toBeLessThanOrEqual(format.width ?? Infinity);
        expect(output.width).toBeLessThanOrEqual(crop.width);
        expect(output.height).toBeLessThanOrEqual(crop.height);
        // Le ratio final est celui du format, à 1 px près.
        expect(Math.abs(output.width - output.height * format.ratio)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('renvoie null pour une taille inconnue ou un ratio invalide', () => {
    expect(planShareCrop(0, 0, square)).toBeNull();
    expect(planShareCrop(Number.NaN, 100, square)).toBeNull();
    expect(planShareCrop(100, 100, { ratio: 0, width: 1080, height: 1080 })).toBeNull();
  });

  it('calcule la hauteur si le format ne la donne pas', () => {
    expect(planShareCrop(4000, 3000, { ratio: 2, width: 1000, height: null })).toEqual({
      crop: { originX: 0, originY: 500, width: 4000, height: 2000 },
      output: { width: 1000, height: 500 },
      needsResize: true,
    });
  });
});

describe('sharingOptionsFor', () => {
  it('sur iOS, ne déclare pas le type si l’extension suffit (sinon « .jpg.jpeg »)', () => {
    expect(sharingOptionsFor('ios', 'file:///cache/escale-share/a/bagagang-1.jpg', 'image/jpeg')).toEqual({});
    expect(sharingOptionsFor('ios', 'file:///cache/bagagang-1.mp4', 'video/mp4', 'Partager')).toEqual({
      dialogTitle: 'Partager',
    });
  });

  it('sur iOS, déclare le type quand le fichier n’a pas d’extension connue', () => {
    expect(sharingOptionsFor('ios', 'file:///cache/fichier', 'image/jpeg')).toEqual({
      mimeType: 'image/jpeg',
    });
  });

  it('sur Android, déclare toujours le type', () => {
    expect(sharingOptionsFor('android', 'file:///cache/bagagang-1.jpg', 'image/jpeg', 'Partager')).toEqual({
      mimeType: 'image/jpeg',
      dialogTitle: 'Partager',
    });
  });
});

describe('isDisposableTempUri', () => {
  it('reconnaît les fichiers temporaires du sélecteur et de la retouche', () => {
    expect(
      isDisposableTempUri('file:///var/mobile/Containers/Data/Application/X/Library/Caches/ImagePicker/AB-12.jpg'),
    ).toBe(true);
    expect(
      isDisposableTempUri('file:///data/user/0/host.exp.exponent/cache/ImageManipulator/9f.jpg'),
    ).toBe(true);
  });

  it('refuse tout le reste', () => {
    expect(isDisposableTempUri('file:///var/mobile/Documents/escale/media/9f.jpg')).toBe(false);
    expect(isDisposableTempUri('file:///cache/ImagePicker/')).toBe(false);
    expect(isDisposableTempUri('file:///cache/ImagePicker/sous-dossier/9f.jpg')).toBe(false);
    expect(isDisposableTempUri('blob:http://localhost/ImagePicker/9f.jpg')).toBe(false);
    expect(isDisposableTempUri('ph://ABCD/L0/001')).toBe(false);
    expect(isDisposableTempUri(null)).toBe(false);
    expect(isDisposableTempUri('')).toBe(false);
  });
});

describe('errorMessage', () => {
  it('extrait un message technique', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('refus')).toBe('refus');
    expect(errorMessage(undefined)).toBe('unknown');
    expect(errorMessage({}, 'import-failed')).toBe('import-failed');
  });
});
