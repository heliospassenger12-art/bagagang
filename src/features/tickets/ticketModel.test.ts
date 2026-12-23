import type { Ticket } from '@/domain/types';

import {
  barcodeFormatLabel,
  detectFromImage,
  detectFromPass,
  detectFromPdf,
  fileKindOf,
  isQrFormat,
  scopeAfterImport,
  sortTickets,
  titleFromFileName,
  TICKET_TYPES,
  typesOf,
} from './ticketModel';

function ticket(patch: Partial<Ticket>): Ticket {
  return {
    id: 'k1',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    tripId: 't1',
    type: 'train',
    title: 'Billet',
    file: null,
    fileKind: null,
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
    ownerId: 'u1',
    visibility: 'private',
    sharedWith: [],
    ...patch,
  };
}

// Exemple officiel de la norme IATA (carte d'embarquement, jour 226 = 14 août).
const BCBP = 'M1DESMARAIS/LUC       EABC123 YULFRAAC 0834 226F001A0025 100';

describe('formats de code-barres', () => {
  it('ne redessine que les QR codes', () => {
    expect(isQrFormat('qr')).toBe(true);
    expect(isQrFormat('QRCode')).toBe(true);
    expect(isQrFormat('aztec')).toBe(false);
    expect(isQrFormat('pdf417')).toBe(false);
  });

  it('nomme les formats', () => {
    expect(barcodeFormatLabel('qr')).toBe('QR');
    expect(barcodeFormatLabel('aztec')).toBe('Aztec');
    expect(barcodeFormatLabel('pdf417')).toBe('PDF417');
  });
});

describe('tri des billets', () => {
  it('place les billets datés d’abord, puis les plus récents sans date', () => {
    const list = [
      ticket({ id: 'undated-old', createdAt: '2026-12-01T10:00:00.000Z' }),
      ticket({ id: 'late', startsAt: '2027-01-10T10:00:00.000Z' }),
      ticket({ id: 'undated-new', createdAt: '2026-12-05T10:00:00.000Z' }),
      ticket({ id: 'early', startsAt: '2027-01-08T10:00:00.000Z' }),
    ];
    expect(sortTickets(list).map((item) => item.id)).toEqual(['early', 'late', 'undated-new', 'undated-old']);
  });
});

describe('détection à l’import', () => {
  const now = new Date(2027, 5, 1);

  it('lit une carte d’embarquement dans le code-barres d’une image', () => {
    const detected = detectFromImage({ format: 'pdf417', value: BCBP }, 'IMG_0042.jpg', now);
    expect(detected).toMatchObject({
      source: 'boardingPass',
      type: 'flight',
      title: 'Vol AC834 YUL → FRA',
      day: '2027-08-14',
      startsAt: null,
      reference: 'ABC123',
      seat: '1A',
      passengerName: 'Luc Desmarais',
      flight: 'AC834',
      route: 'YUL → FRA',
    });
    expect(detected.barcode).toEqual({ format: 'pdf417', value: BCBP });
  });

  it('garde un code-barres quelconque sans inventer d’informations', () => {
    const detected = detectFromImage({ format: 'qr', value: 'ABC-123' }, 'IMG_0042.jpg', now);
    expect(detected).toMatchObject({ source: 'barcode', type: 'other', typeGuessed: false, title: '', day: null });
    expect(detected.barcode?.value).toBe('ABC-123');
  });

  it('s’en sort sans code-barres et devine le type d’après le nom', () => {
    expect(detectFromImage(null, 'city.jpg', now)).toMatchObject({ source: 'noBarcode', type: 'other', title: '', barcode: null });
    expect(detectFromImage(null, 'billet-tgv.png', now)).toMatchObject({ source: 'noBarcode', type: 'train', typeGuessed: true, title: 'Train' });
  });

  it('propose le nom d’un PDF comme titre', () => {
    expect(detectFromPdf('billet_train-paris.lyon.pdf')).toMatchObject({
      source: 'pdf',
      type: 'train',
      typeGuessed: true,
      title: 'Billet train paris lyon',
    });
    expect(titleFromFileName('.pdf')).toBe('');
  });

  it('reprend ce qui est écrit dans le texte d’un PDF (sorte, jour, heure, référence)', () => {
    const text = 'Billet électronique — SNCF\nRéférence QX7R2M\nDépart Paris Gare de Lyon — 12 mars 2027 à 08:14\nArrivée Marseille Saint-Charles — 12 mars 2027 à 11:32\nVoiture 7, place 42';
    expect(detectFromPdf('document.pdf', { text, failure: null }, '2026-12-22')).toMatchObject({
      source: 'pdfText',
      type: 'train',
      typeGuessed: false,
      title: 'Document',
      day: '2027-03-12',
      time: '08:14',
      reference: 'QX7R2M',
      location: '',
      startsAt: null,
    });
    const hotel = 'Booking.com\nArrivée : 10 juillet 2027\nDépart : 12 juillet 2027\nAdresse : 12 rue de l’Exemple, 75011 Paris';
    expect(detectFromPdf('confirmation.pdf', { text: hotel, failure: null }, '2026-12-22')).toMatchObject({
      source: 'pdfText',
      type: 'hotel',
      day: '2027-07-10',
      time: null,
      location: '12 rue de l’Exemple, 75011 Paris',
    });
  });

  it('dit pourquoi un PDF n’a rien donné, et garde alors le nom du fichier', () => {
    const scan = detectFromPdf('billet-tgv.pdf', { text: '', failure: 'no-text' }, '2026-12-22');
    expect(scan).toMatchObject({ source: 'pdfScan', type: 'train', typeGuessed: true, title: 'Billet tgv', day: null, reference: '' });
    expect(detectFromPdf('x.pdf', { text: '', failure: 'protected' }, '2026-12-22').source).toBe('pdfLocked');
    // Du texte, mais rien d'une réservation : rien n'est inventé.
    expect(detectFromPdf('notes.pdf', { text: 'Liste de courses : pain, lait, œufs.', failure: null }, '2026-12-22')).toMatchObject({
      source: 'pdf',
      type: 'other',
      day: null,
      time: null,
      reference: '',
    });
  });

  it('reprend une carte Wallet lue, ou se rabat sur le nom du fichier', () => {
    const draft = {
      type: 'concert' as const,
      title: 'Colisée',
      startsAt: '2027-01-09T09:00:00.000Z',
      location: 'Rome',
      reference: 'R-1',
      seat: '',
      passengerName: 'Camille',
    };
    expect(detectFromPass(draft, { format: 'qr', value: 'X' }, 'pass.pkpass')).toMatchObject({
      source: 'pkpass',
      type: 'concert',
      title: 'Colisée',
      startsAt: '2027-01-09T09:00:00.000Z',
      barcode: { format: 'qr', value: 'X' },
    });
    expect(detectFromPass(null, null, 'eurostar.pkpass')).toMatchObject({
      source: 'pkpassUnreadable',
      type: 'train',
      title: 'Eurostar',
    });
  });
});

describe('fichier joint', () => {
  it('ignore le type quand il n’y a pas de fichier', () => {
    expect(fileKindOf({ file: null, fileKind: 'pdf' })).toBeNull();
    expect(fileKindOf({ file: 'tickets/a.pdf', fileKind: 'pdf' })).toBe('pdf');
  });
});

describe('billets de transport et autres billets', () => {
  it('chaque type est dans une famille et une seule', () => {
    expect([...typesOf('transport'), ...typesOf('program')]).toEqual([...TICKET_TYPES]);
    expect(typesOf('transport')).not.toContain('concert');
  });

  it('le document décide : un concert importé depuis « Billets » part au Programme, un train l’inverse', () => {
    expect(scopeAfterImport('transport', 'concert')).toBe('program');
    expect(scopeAfterImport('program', 'train')).toBe('transport');
    // Rien de reconnu : on garde ce que la personne était en train de faire.
    expect(scopeAfterImport('transport', 'other')).toBe('transport');
  });
});
