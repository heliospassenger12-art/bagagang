/** Import de plusieurs documents : une réservation par document, réunies, puis le voyage rempli tout seul. */
import { detectFromImage, detectFromPdf, emptyDetection, type TicketDetection } from '@/features/tickets/ticketModel';

import {
  addItem,
  asStay,
  destinationOf,
  formPatchFrom,
  itemFromDocument,
  itemFromText,
  needsHelp,
  needsWholeBooking,
  sortItems,
  stayOf,
  staysToKeep,
  toImportInputs,
  tripDays,
  type PendingItem,
} from './importBookingModel';
import type { TripFormValues } from './tripFormModel';

const TODAY = '2027-01-10';
const EMPTY_FORM = { name: '', destination: '', startDate: null, endDate: null } as unknown as TripFormValues;

const HOTEL = `airbnb
Votre réservation est confirmée
Arrivée Départ
sam. 12 juin 2027 sam. 19 juin 2027
15:00 11:00
Adresse
Carrer de Mallorca 214, 08008 Barcelona,
Espagne
Code de confirmation
HMZX48KQ2P
Total (EUR) 842,50 €`;
const FLIGHT = `Vueling
Vol VY8015 - Paris Orly > Barcelone
Départ
12 juin 2027 07:20
Retour
19 juin 2027 21:35
Code de réservation : KM4T8Z
Montant payé : 236,80 €`;
const MUSEUM = `Billet d'entrée
Sagrada Familia
Visite guidée
Lundi 14 juin 2027 à 10:30
2 adultes - 52,00 €
Référence : TK-88213`;
const train = (from: string, to: string, day: string, time: string) =>
  `SNCF\n${from} > ${to}\nDépart\n${day} à ${time}\nRéférence : QX7RTL\nPrix total 59,00 €`;

let count = 0;
function doc(text: string, detection?: TicketDetection): PendingItem {
  count += 1;
  const fileName = `doc${count}.pdf`;
  return itemFromDocument(
    `i${count}`,
    {
      document: { file: `tickets/${count}.pdf`, fileKind: 'pdf', fileName, sizeBytes: 1 },
      detection: detection ?? detectFromPdf(fileName, { text, failure: null }, TODAY),
    },
    text,
    TODAY,
  );
}
const all = (...items: PendingItem[]) => sortItems(items.reduce<PendingItem[]>(addItem, []));

describe('importer plusieurs documents', () => {
  it('remplit destination et dates, et range chaque réservation', () => {
    const items = all(doc(MUSEUM), doc(FLIGHT), doc(HOTEL));
    expect(items.map((item) => item.booking.kind)).toEqual(['flight', 'lodging', 'activity']);
    expect(formPatchFrom({ items }, EMPTY_FORM)).toMatchObject({ destination: 'Barcelone', startDate: '2027-06-12', endDate: '2027-06-19' });
    const inputs = toImportInputs({ items }, 'EUR');
    expect(inputs.map((input) => input.expense?.amountMinor)).toEqual([23680, 84250, 5200]);
    expect(inputs[0].event).toMatchObject({ startTime: '07:20', endDate: '2027-06-19', endTime: '21:35', reference: 'KM4T8Z' });
    expect(inputs[0].event?.returnTitle).toContain('retour');
    expect(inputs[1].event).toMatchObject({ startTime: '15:00', endTime: '11:00', reference: 'HMZX48KQ2P' });
    expect(inputs[2].event).toMatchObject({ kind: 'activity', startDate: '2027-06-14', startTime: '10:30' });
    expect(inputs.every((input) => input.tickets.length === 1 && input.tickets[0].planned)).toBe(true);
  });

  it('ne remplace pas une destination déjà écrite', () => {
    expect(formPatchFrom({ items: [doc(HOTEL)] }, { ...EMPTY_FORM, destination: 'Gérone' }).destination).toBeUndefined();
  });

  it('réunit la confirmation et la carte d’embarquement, dans les deux ordres', () => {
    // Vol du 12 juin = 163e jour de l'année.
    const code = 'M1MARTIN/CAMILLE      EKM4T8Z ORYBCNVY 8015 163Y012A0045 100';
    const pass = detectFromImage({ format: 'qr', value: code }, 'IMG_1.PNG', new Date(2027, 0, 10));
    expect(pass.source).toBe('boardingPass');
    for (const items of [all(doc(FLIGHT), doc('', pass)), all(doc('', pass), doc(FLIGHT))]) {
      expect(items).toHaveLength(1);
      expect(items[0].tickets).toHaveLength(2);
      expect(items[0].booking).toMatchObject({ startDate: '2027-06-12', endDate: '2027-06-19', startTime: '07:20' });
    }
  });

  it('garde un aller et un retour donnés en deux documents, sans compter deux fois le total', () => {
    const items = all(doc(train('Paris', 'Lyon', '11 juin 2027', '18h04')), doc(train('Lyon', 'Paris', '13 juin 2027', '17h00')));
    expect(items).toHaveLength(2);
    expect(toImportInputs({ items }, 'EUR').map((input) => input.expense?.amountMinor ?? null)).toEqual([5900, null]);
    expect(destinationOf(items)?.name).toBe('Lyon');
  });

  it('deux billets pour le même départ : une seule ligne au programme, deux billets', () => {
    const other = train('Paris', 'Lyon', '11 juin 2027', '18h04').replace('QX7RTL', 'PP4M2A');
    const inputs = toImportInputs({ items: all(doc(train('Paris', 'Lyon', '11 juin 2027', '18h04')), doc(other)) }, 'EUR');
    expect(inputs.filter((input) => input.event)).toHaveLength(1);
    expect(inputs.flatMap((input) => input.tickets)).toHaveLength(2);
    expect(inputs.every((input) => input.tickets[0].planned)).toBe(true);
  });

  it('plusieurs villes où l’on dort : un road trip avec les nuits', () => {
    const lisbon = 'Hôtel\nArrivée : 12/06/2027\nDépart : 15/06/2027\nAdresse : Rua da Rosa 45, 1200-385 Lisboa';
    const porto = 'Hôtel\nArrivée : 15/06/2027\nDépart : 17/06/2027\nAdresse : Rua das Flores 12, 4050-262 Porto';
    expect(destinationOf(all(doc(porto), doc(lisbon)))?.name).toBe('Lisbonne (3 nuits) → Porto (2 nuits)');
  });

  it('prend la ville du pays où va le billet, écrite pour qu’on la retrouve', () => {
    const to = (from: string, city: string) => destinationOf(all(doc(train(from, city, '11 juin 2027', '18h04'))));
    expect(to('Lyon', 'Valence')).toMatchObject({ name: 'Valence (Drôme)', main: { country: 'FR' } });
    expect(to('Madrid', 'Valence')).toMatchObject({ name: 'Valence, Espagne', main: { country: 'ES' } });
    expect(to('Lyon', 'Vienne')).toMatchObject({ name: 'Vienne (Isère)', main: { country: 'FR' } });
    expect(to('Paris', 'Strasbourg')).toMatchObject({ name: 'Strasbourg', main: { country: 'FR' } });
    const naples = 'Hôtel\nArrivée : 12/06/2027\nDépart : 15/06/2027\nAdresse : 200 5th Avenue, Naples, FL 34102, USA';
    expect(formPatchFrom({ items: all(doc(naples)) }, EMPTY_FORM)).toMatchObject({ destination: 'Naples, États-Unis', baseCurrency: 'USD' });
  });

  it('ne prend jamais la ville de départ pour la destination', () => {
    expect(destinationOf([doc('Train\nDépart : 11/06/2027 à 18h04\nParis Gare de Lyon\nArrivée\nBrive')])).toBeNull();
    expect(destinationOf([itemFromText('m', 'Vol\nDépart de Paris le 11/06/2027', TODAY)])).toBeNull();
  });

  it('gares écrites : l’aller et le retour portent leur route, leurs heures et leurs arrivées', () => {
    const items = all(
      doc(`Votre e-billet
Référence dossier : QXKTRP
Aller – vendredi 22 janvier 2027
TGV INOUI n° 2407
08:20 PARIS EST
10:06 STRASBOURG
Retour – lundi 25 janvier 2027
TGV INOUI n° 2446
17:46 STRASBOURG
19:34 PARIS EST
Prix total : 164,00 €`),
    );
    expect(formPatchFrom({ items }, EMPTY_FORM)).toMatchObject({ destination: 'Strasbourg', startDate: '2027-01-22', endDate: '2027-01-25' });
    const [input] = toImportInputs({ items }, 'EUR');
    expect(input.event).toMatchObject({
      title: 'Train Paris Est → Strasbourg',
      returnTitle: 'Train Strasbourg → Paris Est',
      startTime: '08:20',
      endTime: '17:46',
      outbound: { arrival: '10:06' },
      inbound: { arrival: '19:34' },
    });
    expect(input.tickets[0]).toMatchObject({ day: '2027-01-22', time: '08:20', location: 'Paris Est' });
  });

  it('aller simple avec son heure d’arrivée : jamais un retour inventé', () => {
    const items = all(doc('SNCF\nVendredi 5 mars 2027\n08:20 PARIS EST\n10:06 STRASBOURG'));
    const patch = formPatchFrom({ items }, EMPTY_FORM);
    expect(patch).toMatchObject({ destination: 'Strasbourg', startDate: '2027-03-05' });
    expect(patch.endDate ?? null).toBeNull();
    const [input] = toImportInputs({ items }, 'EUR');
    expect(input.event?.returnTitle).toBeUndefined();
    expect(input.event?.title).toBe('Train Paris Est → Strasbourg');
  });

  it('aller et retour le même jour : deux trajets', () => {
    const items = all(doc('SNCF\nSamedi 6 mars 2027\nAller\n08:20 PARIS EST\n10:06 STRASBOURG\nRetour\n18:46 STRASBOURG\n20:34 PARIS EST'));
    expect(toImportInputs({ items }, 'EUR')[0].event).toMatchObject({ endDate: '2027-03-06', endTime: '18:46', returnTitle: 'Train Strasbourg → Paris Est' });
  });

  it('un vieux billet choisi par erreur ne change pas les dates du voyage', () => {
    const old = doc(MUSEUM.replace('14 juin 2027', '3 octobre 2026'));
    expect(tripDays(all(old, doc(HOTEL)))).toEqual({ start: '2027-06-12', end: '2027-06-19' });
  });

  it('document illisible : gardé, signalé, rien d’inventé', () => {
    const item = doc('', emptyDetection());
    expect(needsHelp(item)).toBe(true);
    const [input] = toImportInputs({ items: [item] }, 'EUR');
    expect(input).toMatchObject({ event: null, expense: null });
    expect(input.tickets).toHaveLength(1);
  });

  it('une date corrigée à l’écran vaut aussi pour le billet', () => {
    const item = doc(MUSEUM);
    const fixed = { ...item, booking: { ...item.booking, startDate: '2027-06-15' } };
    expect(toImportInputs({ items: [fixed] }, 'EUR')[0].tickets[0].day).toBe('2027-06-15');
  });

  it('excursion : rendez-vous, retour et détails écrits ; une autre adresse va dans les notes', () => {
    const mail = `Safari\nPrestataire : Essai Savane\nDate : 14 juin 2027\nHeure de rendez-vous : 08:30\nLieu de rendez-vous : Parking Essai\nRetour : 17:00\nÀ emporter : eau, jumelles\nAdresse : 5 rue Exemple, 75001 Paris\nRéférence : ESSAI-77`;
    const [input] = toImportInputs({ items: [doc(mail)] }, 'EUR');
    expect(input.event).toMatchObject({
      kind: 'excursion',
      title: 'Safari · Essai Savane',
      startTime: '08:30',
      endDate: '2027-06-14',
      endTime: '17:00',
      address: 'Parking Essai',
      outing: { kind: 'safari', bring: ['eau', 'jumelles'] },
      notes: 'Adresse écrite : 5 rue Exemple, 75001 Paris',
    });
    expect(input.event).not.toHaveProperty('returnTitle');
    expect(input.tickets[0]).toMatchObject({ type: 'other', planned: true, time: '08:30' });

    // Un second document de la même réservation comble les trous sans rien effacer.
    const [merged] = all(doc('Safari\nDate : 14 juin 2027\nRéférence : ESSAI-77\nPrestataire : Essai Savane'), doc(mail));
    expect(merged.booking).toMatchObject({ kind: 'excursion', outing: { provider: 'Essai Savane', bring: ['eau', 'jumelles'] } });
  });
});

describe('un seul document choisi dans « Billets » ou « Programme »', () => {
  it('ce que le formulaire d’un billet perdrait passe par la réservation entière', () => {
    // Le départ et l'arrivée d'un aller simple, l'aller et le retour, les deux dates d'un logement.
    expect(needsWholeBooking(doc('SNCF\nVendredi 5 mars 2027\n08:20 PARIS EST\n10:06 STRASBOURG'))).toBe(true);
    expect(needsWholeBooking(doc(FLIGHT))).toBe(true);
    expect(needsWholeBooking(doc(HOTEL))).toBe(true);
  });

  it('une sortie, un document illisible ou un logement sans départ : le formulaire suffit', () => {
    expect(needsWholeBooking(doc(MUSEUM))).toBe(false);
    expect(needsWholeBooking(doc('', emptyDetection()))).toBe(false);
    expect(needsWholeBooking(doc('Hotel Miradouro\nArrivée : 12 juin 2027'))).toBe(false);
  });
});

describe('« Enregistrer ce logement »', () => {
  it('la réservation lue : une location, son adresse, rien d’autre ; un vol n’est pas un logement', () => {
    expect(Object.keys(stayOf(doc(HOTEL))!).sort()).toEqual(['address', 'kind', 'name', 'who']);
    expect(stayOf(doc(HOTEL))).toMatchObject({ who: 'rental', kind: 'flat', address: expect.stringContaining('Mallorca') });
    expect(stayOf(doc(FLIGHT))).toBeNull();
  });

  it('un second document de la même réservation ne fait pas oublier la demande', () => {
    const [merged, ...rest] = addItem([{ ...doc(HOTEL), keepStay: true }], doc(HOTEL));
    expect(rest).toHaveLength(0);
    expect(staysToKeep([merged!])).toHaveLength(1);
  });
});

describe('logement ajouté depuis « On dort où ? »', () => {
  const stay = { start: '2028-05-03', end: '2028-05-06' };

  it('document illisible : un logement quand même, aux dates du voyage', () => {
    expect(asStay(doc('photo floue'), stay).booking).toMatchObject({ kind: 'lodging', startDate: '2028-05-03', endDate: '2028-05-06' });
  });

  it('les dates lues passent avant celles du voyage ; un billet de train reste un billet de train', () => {
    expect(asStay(doc(HOTEL), stay).booking).toMatchObject({ startDate: '2027-06-12', endDate: '2027-06-19' });
    const ticket = doc(train('Paris', 'Lyon', '12 juin 2027', '07:20'));
    expect(asStay(ticket, stay)).toBe(ticket);
  });
});
