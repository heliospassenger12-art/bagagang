import {
  MAX_SCHEDULED_REMINDERS,
  REMINDER_KEY_FIELD,
  REMINDER_SIGNATURE_FIELD,
  decodePassText,
  detectFileKind,
  displayFileName,
  existingReminderFrom,
  extensionFromName,
  mapNotificationPermission,
  mimeTypeForTicketFile,
  normalizeBarcodeFormat,
  parseLooseJson,
  parsePassDate,
  parsePassStrings,
  pickPassStringsPath,
  planReminderSync,
  reminderIdentifier,
  reminderNotificationData,
  reminderSignature,
  shareFileName,
  ticketFileExtension,
  type ExistingReminder,
  type ReminderToSchedule,
} from './serviceHelpers';

const NOW = new Date('2027-05-10T08:00:00.000Z');

function reminder(key: string, minutesFromNow: number, patch: Partial<ReminderToSchedule> = {}): ReminderToSchedule {
  return {
    key,
    fireAt: new Date(NOW.getTime() + minutesFromNow * 60_000),
    title: `Titre ${key}`,
    body: `Texte ${key}`,
    ...patch,
  };
}

/** Ce que le téléphone renverrait après avoir programmé ce rappel. */
function scheduled(item: ReminderToSchedule): ExistingReminder {
  return { identifier: reminderIdentifier(item.key), key: item.key, signature: reminderSignature(item) };
}

describe('mapNotificationPermission', () => {
  it('traduit les états du système', () => {
    expect(mapNotificationPermission({ granted: true, status: 'granted' })).toBe('granted');
    expect(mapNotificationPermission({ granted: false, status: 'denied' })).toBe('denied');
    expect(mapNotificationPermission({ granted: false, status: 'undetermined' })).toBe('undetermined');
  });

  it('considère une autorisation iOS provisoire ou éphémère comme accordée', () => {
    expect(mapNotificationPermission({ granted: false, status: 'undetermined', iosStatus: 3 })).toBe('granted');
    expect(mapNotificationPermission({ granted: false, status: 'undetermined', iosStatus: 4 })).toBe('granted');
    expect(mapNotificationPermission({ granted: false, status: 'undetermined', iosStatus: 1 })).toBe('denied');
    expect(mapNotificationPermission({ granted: false, status: 'undetermined', iosStatus: 0 })).toBe('undetermined');
  });
});

describe('reminderSignature', () => {
  it('change avec la date, le texte ou les données, pas avec l’ordre des données', () => {
    const base = reminder('a', 60, { data: { eventId: 'e1', tripId: 't1' } });
    expect(reminderSignature(base)).toBe(reminderSignature({ ...base, data: { tripId: 't1', eventId: 'e1' } }));
    expect(reminderSignature(base)).not.toBe(reminderSignature({ ...base, title: 'Autre' }));
    expect(reminderSignature(base)).not.toBe(reminderSignature({ ...base, body: 'Autre' }));
    expect(reminderSignature(base)).not.toBe(reminderSignature({ ...base, data: { eventId: 'e2', tripId: 't1' } }));
    expect(reminderSignature(base)).not.toBe(
      reminderSignature({ ...base, fireAt: new Date(base.fireAt.getTime() + 60_000) }),
    );
  });

  it('range la clé et l’empreinte dans les données de la notification', () => {
    const item = reminder('evt:1', 30, { data: { eventId: 'e1' } });
    const data = reminderNotificationData(item);
    expect(data).toEqual({
      eventId: 'e1',
      [REMINDER_KEY_FIELD]: 'evt:1',
      [REMINDER_SIGNATURE_FIELD]: reminderSignature(item),
    });
    expect(existingReminderFrom(reminderIdentifier('evt:1'), data)).toEqual(scheduled(item));
  });
});

describe('existingReminderFrom', () => {
  it('ignore les notifications qui ne sont pas des rappels d’Escale', () => {
    expect(existingReminderFrom('abc', { escaleTest: '1' })).toBeNull();
    expect(existingReminderFrom('abc', null)).toBeNull();
    expect(existingReminderFrom('abc', undefined)).toBeNull();
  });

  it('retrouve la clé depuis l’identifiant si les données ont disparu', () => {
    expect(existingReminderFrom('escale-reminder:evt:1', {})).toEqual({
      identifier: 'escale-reminder:evt:1',
      key: 'evt:1',
      signature: '',
    });
  });
});

describe('planReminderSync', () => {
  it('programme tout quand rien n’existe, du plus proche au plus lointain', () => {
    const plan = planReminderSync([], [reminder('b', 120), reminder('a', 60)], NOW);
    expect(plan.schedule.map((item) => item.key)).toEqual(['a', 'b']);
    expect(plan).toMatchObject({ cancel: [], replaced: [], kept: 0, skipped: 0 });
  });

  it('est idempotent : ne touche pas à ce qui est déjà programmé à l’identique', () => {
    const wanted = [reminder('a', 60), reminder('b', 120)];
    const plan = planReminderSync(wanted.map(scheduled), wanted, NOW);
    expect(plan).toEqual({ cancel: [], schedule: [], replaced: [], kept: 2, skipped: 0 });
  });

  it('annule les rappels qui ne sont plus voulus', () => {
    const a = reminder('a', 60);
    const gone = reminder('gone', 90);
    const plan = planReminderSync([scheduled(a), scheduled(gone)], [a], NOW);
    expect(plan.cancel).toEqual([reminderIdentifier('gone')]);
    expect(plan.schedule).toEqual([]);
    expect(plan.kept).toBe(1);
  });

  it('remplace en place un rappel modifié (même identifiant, pas d’annulation séparée)', () => {
    const before = reminder('a', 60);
    const after = reminder('a', 75);
    const plan = planReminderSync([scheduled(before)], [after], NOW);
    expect(plan.cancel).toEqual([]);
    expect(plan.replaced).toEqual([reminderIdentifier('a')]);
    expect(plan.schedule).toEqual([after]);
    expect(plan.kept).toBe(0);
  });

  it('reprogramme un rappel dont le texte a changé', () => {
    const before = reminder('a', 60);
    const plan = planReminderSync([scheduled(before)], [{ ...before, body: 'Nouveau texte' }], NOW);
    expect(plan.schedule).toHaveLength(1);
    expect(plan.replaced).toEqual([reminderIdentifier('a')]);
  });

  it('ignore les dates passées, trop proches ou invalides et les clés vides', () => {
    const plan = planReminderSync(
      [],
      [
        reminder('past', -5),
        reminder('now', 0),
        { ...reminder('soon', 0), fireAt: new Date(NOW.getTime() + 1500) },
        { ...reminder('invalid', 10), fireAt: new Date(Number.NaN) },
        reminder('', 10),
        reminder('ok', 1),
      ],
      NOW,
    );
    expect(plan.schedule.map((item) => item.key)).toEqual(['ok']);
    expect(plan.skipped).toBe(5);
  });

  it('annule un rappel existant dont la date voulue est maintenant passée', () => {
    const old = reminder('a', 60);
    const plan = planReminderSync([scheduled(old)], [reminder('a', -10)], NOW);
    expect(plan.cancel).toEqual([reminderIdentifier('a')]);
    expect(plan.schedule).toEqual([]);
    expect(plan.skipped).toBe(1);
  });

  it('ne garde qu’un rappel par clé', () => {
    const plan = planReminderSync([], [reminder('a', 60), reminder('a', 90)], NOW);
    expect(plan.schedule).toHaveLength(1);
    expect(plan.schedule[0]?.fireAt.getTime()).toBe(NOW.getTime() + 60 * 60_000);
    expect(plan.skipped).toBe(1);
  });

  it('ne garde que les 60 plus proches et annule ceux qui sortent de la limite', () => {
    const wanted = Array.from({ length: 70 }, (_unused, index) => reminder(`r${index}`, 70 - index));
    const far = wanted[0] as ReminderToSchedule; // le plus lointain (dans 70 min)
    const plan = planReminderSync([scheduled(far)], wanted, NOW);
    expect(plan.schedule).toHaveLength(MAX_SCHEDULED_REMINDERS);
    expect(plan.skipped).toBe(10);
    expect(plan.schedule[0]?.key).toBe('r69');
    expect(plan.schedule.some((item) => item.key === 'r0')).toBe(false);
    expect(plan.cancel).toEqual([reminderIdentifier('r0')]);
  });

  it('laisse entrer un rappel plus proche en poussant le plus lointain dehors', () => {
    const wanted = Array.from({ length: 60 }, (_unused, index) => reminder(`r${index}`, 100 + index));
    const urgent = reminder('urgent', 5);
    const plan = planReminderSync(wanted.map(scheduled), [...wanted, urgent], NOW);
    expect(plan.schedule.map((item) => item.key)).toEqual(['urgent']);
    expect(plan.cancel).toEqual([reminderIdentifier('r59')]);
    expect(plan.kept).toBe(59);
    expect(plan.skipped).toBe(1);
  });

  it('nettoie les doublons et les anciens identifiants sans annuler le rappel gardé', () => {
    const a = reminder('a', 60);
    const legacy: ExistingReminder = { identifier: 'ancien-id', key: 'a', signature: reminderSignature(a) };
    const plan = planReminderSync([scheduled(a), legacy, scheduled(a)], [a], NOW);
    expect(plan.cancel).toEqual(['ancien-id']);
    expect(plan.schedule).toEqual([]);
    expect(plan.kept).toBe(1);
  });

  it('annule tout quand la liste voulue est vide', () => {
    const plan = planReminderSync([scheduled(reminder('a', 60)), scheduled(reminder('b', 90))], [], NOW);
    expect(plan.cancel.sort()).toEqual([reminderIdentifier('a'), reminderIdentifier('b')]);
    expect(plan.schedule).toEqual([]);
  });
});

describe('detectFileKind', () => {
  it('reconnaît les extensions, quelle que soit la casse', () => {
    expect(detectFileKind('Billet SNCF.PDF')).toBe('pdf');
    expect(detectFileKind('boarding.pkpass')).toBe('pkpass');
    expect(detectFileKind('IMG_0042.HEIC')).toBe('image');
    expect(detectFileKind('photo.jpeg')).toBe('image');
    expect(detectFileKind('scan.png')).toBe('image');
  });

  it('lit les chemins relatifs et les URI avec paramètres', () => {
    expect(detectFileKind('tickets/3f2b6c1e.pkpass')).toBe('pkpass');
    expect(detectFileKind('file:///var/mobile/Caches/DocumentPicker/ABC%20DEF.pdf')).toBe('pdf');
    expect(detectFileKind('https://exemple.fr/billet.pdf?token=a.b#page=2')).toBe('pdf');
  });

  it('fait passer l’extension avant un type MIME générique', () => {
    expect(detectFileKind('pass.pkpass', 'application/octet-stream')).toBe('pkpass');
  });

  it('se rabat sur le type MIME quand il n’y a pas d’extension utile', () => {
    expect(detectFileKind('document', 'application/pdf')).toBe('pdf');
    expect(detectFileKind('blob:http://localhost:8081/1b2c', 'image/png')).toBe('image');
    expect(detectFileKind('content://media/external/42', 'application/vnd.apple.pkpass')).toBe('pkpass');
    expect(detectFileKind('data:application/pdf;base64,JVBERi0x')).toBe('pdf');
  });

  it('refuse les types non gérés', () => {
    expect(detectFileKind('notes.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBeNull();
    expect(detectFileKind('passes.pkpasses', 'application/vnd.apple.pkpasses')).toBeNull();
    expect(detectFileKind('logo.svg', 'image/svg+xml')).toBeNull();
    expect(detectFileKind('', null)).toBeNull();
    expect(detectFileKind('sans-extension')).toBeNull();
  });
});

describe('extensions et noms de fichiers', () => {
  it('extrait l’extension', () => {
    expect(extensionFromName('a/b/c.d.PDF')).toBe('pdf');
    expect(extensionFromName('.cache')).toBe('');
    expect(extensionFromName('fin.')).toBe('');
    expect(extensionFromName('Billet v1.2 final')).toBe('');
  });

  it('choisit l’extension du fichier stocké', () => {
    expect(ticketFileExtension('pdf', 'file:///x/y.tmp', 'Billet.PDF')).toBe('pdf');
    expect(ticketFileExtension('pkpass', 'file:///x/y', 'pass')).toBe('pkpass');
    // photo HEIC ré-encodée en JPEG par le sélecteur : c'est le fichier réel qui compte
    expect(ticketFileExtension('image', 'file:///cache/ImagePicker/abc.jpg', 'IMG_0042.HEIC')).toBe('jpg');
    expect(ticketFileExtension('image', 'blob:http://localhost/1', 'scan.png', 'image/png')).toBe('png');
    expect(ticketFileExtension('image', 'blob:http://localhost/1', null, 'image/webp')).toBe('webp');
    expect(ticketFileExtension('image', 'content://media/42', null, null)).toBe('jpg');
  });

  it('donne le type MIME', () => {
    expect(mimeTypeForTicketFile('pdf', 'tickets/a.pdf')).toBe('application/pdf');
    expect(mimeTypeForTicketFile('pkpass', 'tickets/a.pkpass')).toBe('application/vnd.apple.pkpass');
    expect(mimeTypeForTicketFile('image', 'tickets/a.png')).toBe('image/png');
    expect(mimeTypeForTicketFile('image', 'tickets/a')).toBe('image/jpeg');
    expect(mimeTypeForTicketFile(null, 'tickets/a.bin')).toBeNull();
  });

  it('construit le nom affiché', () => {
    expect(displayFileName('Billet Paris-Lyon.pdf', 'pdf')).toBe('Billet Paris-Lyon.pdf');
    expect(displayFileName('IMG_0042.HEIC', 'jpg')).toBe('IMG_0042.jpg');
    expect(displayFileName('photo.jpeg', 'jpg')).toBe('photo.jpeg');
    expect(displayFileName(null, 'jpg', 'image')).toBe('image.jpg');
    expect(displayFileName('  ', 'pdf')).toBe('document.pdf');
    expect(displayFileName('pass', 'pkpass')).toBe('pass.pkpass');
  });

  it('construit un nom de partage sûr avec la vraie extension', () => {
    expect(shareFileName('Billet Paris → Lyon.pdf', 'tickets/uuid.pdf')).toBe('Billet Paris → Lyon.pdf');
    expect(shareFileName('Carte d’embarquement AF006', 'tickets/uuid.pkpass')).toBe(
      'Carte d’embarquement AF006.pkpass',
    );
    expect(shareFileName('IMG_0042.HEIC', 'tickets/uuid.jpg')).toBe('IMG_0042.jpg');
    expect(shareFileName('a/b\\c: "x"?.pdf', 'tickets/uuid.pdf')).toBe('c- -x--.pdf');
    expect(shareFileName('', 'tickets/uuid.pdf')).toBe('document.pdf');
    expect(shareFileName('...', 'tickets/uuid.pdf')).toBe('document.pdf');
    expect(shareFileName('x'.repeat(200), 'tickets/uuid.pdf')).toBe(`${'x'.repeat(80)}.pdf`);
    // web : le « chemin » est une URL blob sans extension, on garde le nom tel quel
    expect(shareFileName('billet.pdf', 'blob:http://localhost/1')).toBe('billet.pdf');
  });
});

describe('normalizeBarcodeFormat', () => {
  it('uniformise les noms de formats de toutes provenances', () => {
    expect(normalizeBarcodeFormat('PKBarcodeFormatQR')).toBe('qr');
    expect(normalizeBarcodeFormat('PKBarcodeFormatAztec')).toBe('aztec');
    expect(normalizeBarcodeFormat('PKBarcodeFormatPDF417')).toBe('pdf417');
    expect(normalizeBarcodeFormat('PKBarcodeFormatCode128')).toBe('code128');
    expect(normalizeBarcodeFormat('org.iso.QRCode')).toBe('qr');
    expect(normalizeBarcodeFormat('org.iso.Aztec')).toBe('aztec');
    expect(normalizeBarcodeFormat('QR_CODE')).toBe('qr');
    expect(normalizeBarcodeFormat('PDF_417')).toBe('pdf417');
    expect(normalizeBarcodeFormat('qr')).toBe('qr');
    expect(normalizeBarcodeFormat('org.gs1.EAN-13')).toBe('ean13');
    expect(normalizeBarcodeFormat('datamatrix')).toBe('datamatrix');
  });
});

describe('décodage du texte des passes', () => {
  const utf8 = (text: string) => new Uint8Array(Buffer.from(text, 'utf8'));
  const utf16le = (text: string, bom = true) =>
    new Uint8Array(Buffer.concat([bom ? Buffer.from([0xff, 0xfe]) : Buffer.alloc(0), Buffer.from(text, 'utf16le')]));
  const utf16be = (text: string) => {
    const swapped = Buffer.from(text, 'utf16le');
    swapped.swap16();
    return new Uint8Array(Buffer.concat([Buffer.from([0xfe, 0xff]), swapped]));
  };
  const sample = '"GATE" = "Porte d’embarquement";\n"sym" = "✈ → 東京 😀";';

  it('décode UTF-8, avec ou sans BOM', () => {
    expect(decodePassText(utf8(sample))).toBe(sample);
    expect(decodePassText(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8(sample)]))).toBe(sample);
  });

  it('décode UTF-16 petit et grand boutiste, avec ou sans BOM', () => {
    expect(decodePassText(utf16le(sample))).toBe(sample);
    expect(decodePassText(utf16be(sample))).toBe(sample);
    expect(decodePassText(utf16le(sample, false))).toBe(sample);
  });

  it('remplace les octets invalides au lieu d’échouer', () => {
    expect(decodePassText(new Uint8Array([0x41, 0xff, 0x42]))).toBe(`A${String.fromCharCode(0xfffd)}B`);
    expect(decodePassText(new Uint8Array([]))).toBe('');
  });

  it('décode un long texte (découpage interne)', () => {
    const long = 'é'.repeat(10_000);
    expect(decodePassText(utf8(long))).toBe(long);
    expect(decodePassText(utf16le(long))).toBe(long);
  });
});

describe('parseLooseJson', () => {
  it('accepte un BOM et des virgules finales', () => {
    expect(parseLooseJson(`${String.fromCharCode(0xfeff)}{"a":1}`)).toEqual({ a: 1 });
    expect(parseLooseJson('{"a":[1,2,],"b":{"c":"x, }",},}')).toEqual({ a: [1, 2], b: { c: 'x, }' } });
  });

  it('renvoie null pour un texte illisible', () => {
    expect(parseLooseJson('pas du json')).toBeNull();
    expect(parseLooseJson('')).toBeNull();
  });
});

describe('pass.strings', () => {
  it('lit les paires clé/valeur avec échappements et commentaires', () => {
    const text = [
      '/* Libellés */',
      '"GATE" = "Porte";',
      '"SEAT"="Siège";',
      '"quote" = "Il a dit \\"bonjour\\"\\nligne 2";',
      '"url" = "https://exemple.fr/a";',
      '"uni" = "caf\\U00e9";',
    ].join('\n');
    expect(parsePassStrings(text)).toEqual({
      GATE: 'Porte',
      SEAT: 'Siège',
      quote: 'Il a dit "bonjour"\nligne 2',
      url: 'https://exemple.fr/a',
      uni: 'café',
    });
  });

  it('choisit le français, sinon l’anglais, sinon le premier fichier', () => {
    const paths = ['pass.json', 'icon.png', 'de.lproj/pass.strings', 'en.lproj/pass.strings', 'fr.lproj/pass.strings'];
    expect(pickPassStringsPath(paths)).toBe('fr.lproj/pass.strings');
    expect(pickPassStringsPath(['de.lproj/pass.strings', 'en-GB.lproj/pass.strings'])).toBe('en-GB.lproj/pass.strings');
    expect(pickPassStringsPath(['fr_CA.lproj/pass.strings', 'en.lproj/pass.strings'])).toBe('fr_CA.lproj/pass.strings');
    expect(pickPassStringsPath(['de.lproj/pass.strings'])).toBe('de.lproj/pass.strings');
    expect(pickPassStringsPath(['pass.json', 'fr.lproj/logo.png'])).toBeNull();
  });
});

describe('parsePassDate', () => {
  it('convertit en instant UTC, secondes facultatives', () => {
    expect(parsePassDate('2027-05-12T08:30+02:00')?.iso).toBe('2027-05-12T06:30:00.000Z');
    expect(parsePassDate('2012-07-22T14:25-08:00')?.iso).toBe('2012-07-22T22:25:00.000Z');
    expect(parsePassDate('2027-05-12T08:30:15Z')?.iso).toBe('2027-05-12T08:30:15.000Z');
    expect(parsePassDate('2027-05-12T08:30:15.123+0530')?.iso).toBe('2027-05-12T03:00:15.000Z');
    expect(parsePassDate('2027-05-12T08:30')?.iso).toBe('2027-05-12T08:30:00.000Z');
  });

  it('accepte une date seule et signale l’absence d’heure', () => {
    const date = parsePassDate('2027-05-12');
    expect(date?.iso).toBe('2027-05-12T00:00:00.000Z');
    expect(date?.hasTime).toBe(false);
  });

  it('refuse ce qui n’est pas une date', () => {
    expect(parsePassDate('7/22')).toBeNull();
    expect(parsePassDate('2027-13-40T08:30Z')).toBeNull();
    expect(parsePassDate('2027-05-12T25:00Z')).toBeNull();
    expect(parsePassDate(1234)).toBeNull();
    expect(parsePassDate(null)).toBeNull();
  });
});
