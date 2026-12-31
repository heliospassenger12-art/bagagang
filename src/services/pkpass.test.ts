import JSZip from 'jszip';

import { parsePassJson, passToTicketDraft, readPkpass } from './pkpass';

// Le module natif de fichiers est remplacé : `bytes()` renvoie l'archive préparée par le test.
const mockArchive: { bytes: Uint8Array | null } = { bytes: null };

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    async bytes(): Promise<Uint8Array> {
      if (!mockArchive.bytes) throw new Error('fichier absent');
      return mockArchive.bytes;
    }
  },
}));

// `import()` n'existe pas dans les tests.
jest.mock('./zip', () => ({ loadZip: async () => jest.requireActual('jszip') }));

jest.mock('@/services/files', () => ({
  uriFor: (relativePath: string | null | undefined) => (relativePath ? `file:///app/escale/${relativePath}` : null),
}));

// --- Échantillons réalistes --------------------------------------------------

/** Carte d'embarquement « à l'ancienne » (exemple d'Apple) : un seul `barcode`, PDF417. */
const appleBoardingPass = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.com.apple.devpubs.example',
  serialNumber: 'gT6zrHkaW',
  teamIdentifier: 'A93A5CM278',
  relevantDate: '2012-07-22T14:25-08:00',
  locations: [{ longitude: -122.3748889, latitude: 37.6189722 }],
  barcode: {
    message: 'SFOJFK JOHN APPLESEED LH451 2012-07-22T14:25-08:00',
    format: 'PKBarcodeFormatPDF417',
    messageEncoding: 'iso-8859-1',
  },
  organizationName: 'Skyport Airways',
  description: 'Skyport Boarding Pass',
  logoText: 'Skyport Airways',
  foregroundColor: 'rgb(22, 55, 110)',
  backgroundColor: 'rgb(50, 91, 185)',
  boardingPass: {
    transitType: 'PKTransitTypeAir',
    headerFields: [{ label: 'GATE', key: 'gate', value: '23', changeMessage: 'Gate changed to %@.' }],
    primaryFields: [
      { key: 'depart', label: 'SAN FRANCISCO', value: 'SFO' },
      { key: 'arrive', label: 'NEW YORK', value: 'JFK' },
    ],
    secondaryFields: [{ key: 'passenger', label: 'PASSENGER', value: 'John Appleseed' }],
    auxiliaryFields: [
      { label: 'DEPART', key: 'boardingTime', value: '2:25 PM', changeMessage: 'Boarding time changed to %@.' },
      { label: 'FLIGHT', key: 'flightNewName', value: '815', changeMessage: 'Flight number changed to %@' },
      { label: 'DESIG.', key: 'class', value: 'Coach' },
      { label: 'DATE', key: 'date', value: '7/22' },
    ],
    backFields: [
      { key: 'passport', label: 'PASSPORT', value: 'Canadian/Canadien' },
      { key: 'residence', label: 'RESIDENCE', value: '999 Infinite Loop, Apartment 42, Cupertino CA' },
    ],
  },
};

/** Carte d'embarquement récente : liste `barcodes` (Aztec d'abord), dates typées, libellés à traduire. */
const airlineBoardingPass = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.fr.exemple.embarquement',
  serialNumber: 'AE274-20270512-23A',
  teamIdentifier: 'ABCDE12345',
  organizationName: 'Air Exemple',
  description: 'Carte d’embarquement Paris – Tokyo',
  logoText: 'AIR EXEMPLE',
  relevantDate: '2027-05-12T10:15+02:00',
  barcodes: [
    {
      format: 'PKBarcodeFormatAztec',
      message: 'M1DUPONT/CLAIRE       EX7K9QP CDGHNDAE 0274 132Y023A0042 100',
      messageEncoding: 'iso-8859-1',
      altText: 'X7K9QP',
    },
    {
      format: 'PKBarcodeFormatPDF417',
      message: 'M1DUPONT/CLAIRE       EX7K9QP CDGHNDAE 0274 132Y023A0042 100',
      messageEncoding: 'iso-8859-1',
    },
  ],
  barcode: {
    format: 'PKBarcodeFormatPDF417',
    message: 'M1DUPONT/CLAIRE       EX7K9QP CDGHNDAE 0274 132Y023A0042 100',
    messageEncoding: 'iso-8859-1',
  },
  boardingPass: {
    transitType: 'PKTransitTypeAir',
    headerFields: [
      { key: 'flight', label: 'FLIGHT_LABEL', value: 'AE 274' },
      {
        key: 'date',
        label: 'DATE_LABEL',
        value: '2027-05-12T10:15+02:00',
        dateStyle: 'PKDateStyleShort',
        timeStyle: 'PKDateStyleNone',
      },
    ],
    primaryFields: [
      { key: 'origin', label: 'PARIS CDG', value: 'CDG' },
      { key: 'destination', label: 'TOKYO HANEDA', value: 'HND' },
    ],
    secondaryFields: [
      { key: 'passengerName', label: 'PASSENGER_LABEL', value: 'DUPONT / CLAIRE' },
      {
        key: 'boarding',
        label: 'BOARDING_LABEL',
        value: '2027-05-12T09:30+02:00',
        dateStyle: 'PKDateStyleNone',
        timeStyle: 'PKDateStyleShort',
      },
    ],
    auxiliaryFields: [
      { key: 'terminal', label: 'TERMINAL_LABEL', value: '2E' },
      { key: 'gate', label: 'GATE_LABEL', value: 'K41' },
      { key: 'seat', label: 'SEAT_LABEL', value: '23A' },
      { key: 'zone', label: 'ZONE_LABEL', value: 3 },
    ],
    backFields: [
      { key: 'pnr', label: 'BOOKING_LABEL', value: 'X7K9QP' },
      {
        key: 'terms',
        label: 'CONDITIONS',
        value: 'Présentez-vous à la porte au plus tard 20 minutes avant le départ.\nBagage cabine : 12 kg maximum.',
      },
      { key: 'empty', label: 'VIDE', value: '' },
    ],
  },
};

const airlineStrings = {
  FLIGHT_LABEL: 'Vol',
  DATE_LABEL: 'Date',
  PASSENGER_LABEL: 'Passager',
  BOARDING_LABEL: 'Embarquement',
  TERMINAL_LABEL: 'Terminal',
  GATE_LABEL: 'Porte',
  SEAT_LABEL: 'Siège',
  ZONE_LABEL: 'Zone',
  BOOKING_LABEL: 'Réservation',
};

/** Billet de train : code Code128, date dans `relevantDates`, voiture + place. */
const trainPass = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.fr.exemple.train',
  organizationName: 'Rail Exemple',
  description: 'Billet de train',
  relevantDates: [{ startDate: '2027-06-01T08:14+02:00', endDate: '2027-06-01T10:12+02:00' }],
  barcodes: [{ format: 'PKBarcodeFormatCode128', message: '9876543210123', messageEncoding: 'iso-8859-1' }],
  boardingPass: {
    transitType: 'PKTransitTypeTrain',
    headerFields: [{ key: 'train', label: 'TRAIN', value: 'TGV 6607' }],
    primaryFields: [
      { key: 'depart', label: '08:14', value: 'PARIS GARE DE LYON' },
      { key: 'arrivee', label: '10:12', value: 'LYON PART-DIEU' },
    ],
    secondaryFields: [
      { key: 'voyageur', label: 'VOYAGEUR', value: 'Claire DUPONT' },
      { key: 'classe', label: 'CLASSE', value: '2' },
    ],
    auxiliaryFields: [
      { key: 'voiture', label: 'VOITURE', value: '12' },
      { key: 'place', label: 'PLACE', value: '045' },
      { key: 'dossier', label: 'DOSSIER', value: 'QTZPLM' },
    ],
  },
};

/** Billet d'événement « à l'ancienne » (exemple d'Apple). */
const appleEventTicket = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.com.apple.devpubs.example',
  serialNumber: 'nmyuxofgna',
  teamIdentifier: 'A93A5CM278',
  relevantDate: '2011-12-08T13:00-08:00',
  locations: [{ longitude: -122.3748889, latitude: 37.6189722 }],
  barcode: { message: '123456789', format: 'PKBarcodeFormatPDF417', messageEncoding: 'iso-8859-1' },
  organizationName: 'Apple Inc.',
  description: 'Apple Event Ticket',
  foregroundColor: 'rgb(255, 255, 255)',
  backgroundColor: 'rgb(60, 65, 76)',
  eventTicket: {
    primaryFields: [{ key: 'event', label: 'EVENT', value: 'The Beat Goes On' }],
    secondaryFields: [{ key: 'loc', label: 'LOCATION', value: 'Moscone West' }],
  },
};

/** Billet de concert français : QR code, bloc / rang / place, prix avec devise. */
const concertTicket = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.fr.exemple.billetterie',
  organizationName: 'Billetterie Exemple',
  description: 'Billet de concert',
  relevantDate: '2027-07-03T20:00+02:00',
  barcodes: [{ format: 'PKBarcodeFormatQR', message: 'https://billets.exemple.fr/t/8F3K2', messageEncoding: 'utf-8' }],
  eventTicket: {
    headerFields: [
      {
        key: 'date',
        label: 'DATE',
        value: '2027-07-03T20:00+02:00',
        dateStyle: 'PKDateStyleMedium',
        timeStyle: 'PKDateStyleShort',
      },
    ],
    primaryFields: [{ key: 'artiste', label: 'CONCERT', value: 'Les Ogres de Barback' }],
    secondaryFields: [
      { key: 'salle', label: 'LIEU', value: 'Zénith de Paris' },
      { key: 'holder', label: 'TITULAIRE', value: 'Claire Dupont' },
    ],
    auxiliaryFields: [
      { key: 'bloc', label: 'BLOC', value: 'B' },
      { key: 'rang', label: 'RANG', value: '12' },
      { key: 'siege', label: 'PLACE', value: '34' },
      { key: 'prix', label: 'PRIX', value: 45.5, currencyCode: 'EUR' },
    ],
    backFields: [{ key: 'commande', label: 'N° DE COMMANDE', value: 'CMD-2027-000123' }],
  },
};

const hotelPass = {
  formatVersion: 1,
  passTypeIdentifier: 'pass.fr.exemple.hotel',
  organizationName: 'Hôtel du Port',
  description: 'Réservation Hôtel du Port',
  generic: {
    primaryFields: [{ key: 'guest', label: 'CLIENT', value: 'Claire Dupont' }],
    secondaryFields: [{ key: 'confirmation', label: 'CONFIRMATION', value: 'HP-88231' }],
    auxiliaryFields: [{ key: 'address', label: 'ADRESSE', value: '3 quai du Port, Marseille' }],
  },
};

// --- parsePassJson -----------------------------------------------------------

describe('parsePassJson', () => {
  it('lit la carte d’embarquement d’exemple d’Apple (ancien champ `barcode`)', () => {
    const pass = parsePassJson(appleBoardingPass);
    expect(pass).not.toBeNull();
    expect(pass).toMatchObject({
      organizationName: 'Skyport Airways',
      description: 'Skyport Boarding Pass',
      logoText: 'Skyport Airways',
      passType: 'boardingPass',
      transitType: 'air',
      relevantDate: '2012-07-22T22:25:00.000Z',
      barcode: { format: 'pdf417', value: 'SFOJFK JOHN APPLESEED LH451 2012-07-22T14:25-08:00' },
    });
    expect(pass?.fields.map((field) => field.key)).toEqual([
      'gate',
      'depart',
      'arrive',
      'passenger',
      'boardingTime',
      'flightNewName',
      'class',
      'date',
      'passport',
      'residence',
    ]);
    expect(pass?.fields[0]).toEqual({ key: 'gate', label: 'GATE', value: '23', section: 'header' });
    expect(pass?.fields[1]).toEqual({ key: 'depart', label: 'SAN FRANCISCO', value: 'SFO', section: 'primary' });
  });

  it('préfère la liste `barcodes` à l’ancien `barcode` et traduit les libellés', () => {
    const pass = parsePassJson(airlineBoardingPass, airlineStrings);
    expect(pass?.barcode).toEqual({
      format: 'aztec',
      value: 'M1DUPONT/CLAIRE       EX7K9QP CDGHNDAE 0274 132Y023A0042 100',
    });
    expect(pass?.relevantDate).toBe('2027-05-12T08:15:00.000Z');
    const byKey = Object.fromEntries((pass?.fields ?? []).map((field) => [field.key, field]));
    expect(byKey.flight).toEqual({ key: 'flight', label: 'Vol', value: 'AE 274', section: 'header' });
    // dates typées : affichées à l'heure écrite dans le pass
    expect(byKey.date?.value).toBe('12/05/2027');
    expect(byKey.boarding).toEqual({ key: 'boarding', label: 'Embarquement', value: '09:30', section: 'secondary' });
    // nombre → texte
    expect(byKey.zone?.value).toBe('3');
    // verso : valeurs courtes gardées, conditions générales et champs vides écartés
    expect(byKey.pnr).toEqual({ key: 'pnr', label: 'Réservation', value: 'X7K9QP', section: 'back' });
    expect(byKey.terms).toBeUndefined();
    expect(byKey.empty).toBeUndefined();
  });

  it('sans traductions, garde les libellés bruts', () => {
    const pass = parsePassJson(airlineBoardingPass);
    expect(pass?.fields.find((field) => field.key === 'gate')?.label).toBe('GATE_LABEL');
  });

  it('lit un billet de train (Code128, date dans `relevantDates`)', () => {
    const pass = parsePassJson(trainPass);
    expect(pass).toMatchObject({
      passType: 'boardingPass',
      transitType: 'train',
      relevantDate: '2027-06-01T06:14:00.000Z',
      barcode: { format: 'code128', value: '9876543210123' },
    });
  });

  it('lit les billets d’événement (PDF417 ancien format, QR récent)', () => {
    expect(parsePassJson(appleEventTicket)).toMatchObject({
      passType: 'eventTicket',
      transitType: null,
      relevantDate: '2011-12-08T21:00:00.000Z',
      barcode: { format: 'pdf417', value: '123456789' },
      logoText: '',
    });
    const concert = parsePassJson(concertTicket);
    expect(concert?.barcode).toEqual({ format: 'qr', value: 'https://billets.exemple.fr/t/8F3K2' });
    expect(concert?.fields.find((field) => field.key === 'date')?.value).toBe('03/07/2027 20:00');
    expect(concert?.fields.find((field) => field.key === 'prix')?.value).toBe('45.5 EUR');
  });

  it('utilise la première date typée des champs quand le pass n’a pas de date utile', () => {
    const { relevantDate: _ignored, ...withoutDate } = airlineBoardingPass;
    expect(parsePassJson(withoutDate)?.relevantDate).toBe('2027-05-12T08:15:00.000Z');
  });

  it('accepte un pass sans code-barres ni champs', () => {
    const pass = parsePassJson({ formatVersion: 1, passTypeIdentifier: 'pass.x', description: 'Carte', storeCard: {} });
    expect(pass).toEqual({
      organizationName: '',
      description: 'Carte',
      logoText: '',
      passType: 'storeCard',
      transitType: null,
      relevantDate: null,
      barcode: null,
      fields: [],
    });
  });

  it('ignore un code-barres vide ou mal formé', () => {
    const pass = parsePassJson({
      ...appleEventTicket,
      barcodes: [{ format: 'PKBarcodeFormatQR', message: '' }, 'n’importe quoi', { format: 'PKBarcodeFormatQR', message: 'OK' }],
    });
    expect(pass?.barcode).toEqual({ format: 'qr', value: 'OK' });
  });

  it('renvoie null pour ce qui n’est pas un pass', () => {
    expect(parsePassJson(null)).toBeNull();
    expect(parsePassJson('texte')).toBeNull();
    expect(parsePassJson([appleBoardingPass])).toBeNull();
    expect(parsePassJson({})).toBeNull();
    expect(parsePassJson({ name: 'package', version: '1.0.0' })).toBeNull();
  });
});

// --- passToTicketDraft -------------------------------------------------------

describe('passToTicketDraft', () => {
  const draftOf = (json: unknown, strings?: Record<string, string>) => {
    const pass = parsePassJson(json, strings);
    if (!pass) throw new Error('pass illisible');
    return passToTicketDraft(pass);
  };

  it('pré-remplit un vol depuis l’exemple d’Apple', () => {
    expect(draftOf(appleBoardingPass)).toEqual({
      type: 'flight',
      title: 'SFO → JFK',
      startsAt: '2012-07-22T22:25:00.000Z',
      location: 'SAN FRANCISCO (SFO) · GATE 23',
      reference: '815',
      seat: '',
      passengerName: 'John Appleseed',
    });
  });

  it('pré-remplit un vol récent avec terminal, porte, siège et dossier', () => {
    expect(draftOf(airlineBoardingPass, airlineStrings)).toEqual({
      type: 'flight',
      title: 'CDG → HND',
      startsAt: '2027-05-12T08:15:00.000Z',
      location: 'PARIS CDG (CDG) · Terminal 2E · Porte K41',
      reference: 'AE 274 · X7K9QP',
      seat: '23A',
      passengerName: 'DUPONT / CLAIRE',
    });
  });

  it('pré-remplit un train avec voiture et place', () => {
    expect(draftOf(trainPass)).toEqual({
      type: 'train',
      title: 'PARIS GARE DE LYON → LYON PART-DIEU',
      startsAt: '2027-06-01T06:14:00.000Z',
      location: 'PARIS GARE DE LYON',
      reference: 'TGV 6607 · QTZPLM',
      seat: 'VOITURE 12 · PLACE 045',
      passengerName: 'Claire DUPONT',
    });
  });

  it('pré-remplit un événement depuis l’exemple d’Apple', () => {
    expect(draftOf(appleEventTicket)).toEqual({
      type: 'concert',
      title: 'The Beat Goes On',
      startsAt: '2011-12-08T21:00:00.000Z',
      location: 'Moscone West',
      reference: '',
      seat: '',
      passengerName: '',
    });
  });

  it('pré-remplit un concert avec bloc, rang, place et n° de commande', () => {
    expect(draftOf(concertTicket)).toEqual({
      type: 'concert',
      title: 'Les Ogres de Barback',
      startsAt: '2027-07-03T18:00:00.000Z',
      location: 'Zénith de Paris',
      reference: 'CMD-2027-000123',
      seat: 'BLOC B · RANG 12 · PLACE 34',
      passengerName: 'Claire Dupont',
    });
  });

  it('reconnaît un hébergement dans un pass générique', () => {
    expect(draftOf(hotelPass)).toEqual({
      type: 'hotel',
      title: 'Réservation Hôtel du Port',
      startsAt: null,
      location: '3 quai du Port, Marseille',
      reference: 'HP-88231',
      seat: '',
      passengerName: 'Claire Dupont',
    });
  });

  it('devine le transport quand le type est générique ou absent', () => {
    const generic = {
      ...appleBoardingPass,
      boardingPass: { ...appleBoardingPass.boardingPass, transitType: 'PKTransitTypeGeneric' },
    };
    expect(draftOf(generic).type).toBe('flight');
    const bus = {
      formatVersion: 1,
      description: 'Billet de car',
      boardingPass: { transitType: 'PKTransitTypeBus', primaryFields: [{ key: 'from', label: 'DE', value: 'Nice' }] },
    };
    expect(draftOf(bus)).toMatchObject({ type: 'bus', title: 'Billet de car', location: 'Nice' });
    expect(draftOf({ formatVersion: 1, boardingPass: { transitType: 'PKTransitTypeBoat' } }).type).toBe('boat');
    expect(draftOf({ formatVersion: 1, boardingPass: {} }).type).toBe('other');
  });

  it('ne prend pas le nom de l’événement pour le nom du voyageur', () => {
    const draft = draftOf({
      formatVersion: 1,
      description: 'Festival',
      eventTicket: { primaryFields: [{ key: 'name', label: 'ÉVÉNEMENT', value: 'Nuits du Sud' }] },
    });
    expect(draft.title).toBe('Nuits du Sud');
    expect(draft.passengerName).toBe('');
  });

  it('se rabat sur la description, puis le logo, puis l’organisation pour le titre', () => {
    expect(draftOf({ formatVersion: 1, description: 'Carte de fidélité', coupon: {} })).toMatchObject({
      type: 'other',
      title: 'Carte de fidélité',
    });
    expect(draftOf({ formatVersion: 1, logoText: 'LOGO', organizationName: 'Org', generic: {} }).title).toBe('LOGO');
    expect(draftOf({ formatVersion: 1, organizationName: 'Org', generic: {} }).title).toBe('Org');
  });
});

// --- readPkpass (archive ZIP réelle, module de fichiers simulé) ---------------

describe('readPkpass', () => {
  const utf16le = (text: string) =>
    new Uint8Array(Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]));

  const stringsFile = (strings: Record<string, string>) =>
    Object.entries(strings)
      .map(([key, value]) => `"${key}" = "${value}";`)
      .join('\n');

  async function archive(files: Record<string, string | Uint8Array>): Promise<Uint8Array> {
    const zip = new JSZip();
    for (const [path, content] of Object.entries(files)) zip.file(path, content);
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }

  beforeEach(() => {
    mockArchive.bytes = null;
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lit pass.json et les traductions françaises (UTF-16) d’une archive .pkpass', async () => {
    mockArchive.bytes = await archive({
      'pass.json': JSON.stringify(airlineBoardingPass),
      'manifest.json': '{}',
      'icon.png': new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      'en.lproj/pass.strings': stringsFile({ ...airlineStrings, GATE_LABEL: 'Gate', SEAT_LABEL: 'Seat' }),
      'fr.lproj/pass.strings': utf16le(stringsFile(airlineStrings)),
    });
    const pass = await readPkpass('tickets/abc.pkpass');
    expect(pass?.passType).toBe('boardingPass');
    expect(pass?.barcode?.format).toBe('aztec');
    expect(pass?.fields.find((field) => field.key === 'gate')).toEqual({
      key: 'gate',
      label: 'Porte',
      value: 'K41',
      section: 'auxiliary',
    });
    expect(pass?.fields.find((field) => field.key === 'seat')?.label).toBe('Siège');
  });

  it('lit un pass sans traductions, avec BOM et virgule finale dans pass.json', async () => {
    const json = `${String.fromCharCode(0xfeff)}${JSON.stringify(appleEventTicket).replace(/\}$/, ',}')}`;
    mockArchive.bytes = await archive({ 'pass.json': json });
    const pass = await readPkpass('tickets/event.pkpass');
    expect(pass?.passType).toBe('eventTicket');
    expect(pass?.fields).toHaveLength(2);
  });

  it('tolère une archive dont le contenu est dans un dossier englobant', async () => {
    mockArchive.bytes = await archive({
      '__MACOSX/Billet.pass/pass.json': 'déchet',
      'Billet.pass/pass.json': JSON.stringify(trainPass),
      'Billet.pass/fr.lproj/pass.strings': '"TRAIN" = "Train n°";',
    });
    const pass = await readPkpass('tickets/dossier.pkpass');
    expect(pass?.transitType).toBe('train');
    expect(pass?.fields[0]).toEqual({ key: 'train', label: 'Train n°', value: 'TGV 6607', section: 'header' });
  });

  it('renvoie null sans chemin, sans fichier, pour une archive invalide ou sans pass.json', async () => {
    expect(await readPkpass('')).toBeNull();
    expect(await readPkpass('tickets/absent.pkpass')).toBeNull();

    mockArchive.bytes = new Uint8Array(Buffer.from('%PDF-1.7 ceci n’est pas une archive'));
    expect(await readPkpass('tickets/faux.pkpass')).toBeNull();

    mockArchive.bytes = await archive({ 'autre.json': '{}' });
    expect(await readPkpass('tickets/vide.pkpass')).toBeNull();

    mockArchive.bytes = await archive({ 'pass.json': 'pas du json' });
    expect(await readPkpass('tickets/casse.pkpass')).toBeNull();

    mockArchive.bytes = new Uint8Array([]);
    expect(await readPkpass('tickets/zero.pkpass')).toBeNull();
  });
});

describe('carte Wallet piégée', () => {
  it('refuse une archive minuscule qui gonfle à la décompression', async () => {
    const zip = new JSZip();
    zip.file('pass.json', ' '.repeat(40 * 1024 * 1024));
    mockArchive.bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    expect(mockArchive.bytes.length).toBeLessThan(200_000);
    expect(await readPkpass('tickets/bombe.pkpass')).toBeNull();
  });
});
