import { DESTINATIONS } from '@/data/destinations';

import { destinationIn, isEmptyBooking, parseBooking } from './bookingImport';

const TODAY = '2027-01-10';

describe('parseBooking', () => {
  it('lit un mail Airbnb (dates, heures, total, adresse, code)', () => {
    const mail = `Votre réservation est confirmée !
Réservé le 3 janvier 2027
Arrivée
ven. 12 mars 2027
15:00
Départ
ven. 19 mars 2027
11:00
Adresse
Rua da Rosa 45, 1200-385 Lisboa, Portugal
Code de confirmation
HMABC12345
120,00 € x 7 nuits   840,00 €
Frais de ménage   45,00 €
Total (EUR)   1 012,50 €
Airbnb, Inc.`;
    const draft = parseBooking(mail, TODAY);
    expect(draft).toMatchObject({
      kind: 'lodging',
      provider: 'Airbnb',
      startDate: '2027-03-12',
      endDate: '2027-03-19',
      startTime: '15:00',
      endTime: '11:00',
      amountMinor: 101250,
      currency: 'EUR',
      address: 'Rua da Rosa 45, 1200-385 Lisboa, Portugal',
      reference: 'HMABC12345',
    });
  });

  it('lit un mail en anglais (Booking.com, dates sur une ligne, prix avant le nombre)', () => {
    const mail = `Booking.com – Your booking is confirmed
Check-in: Friday, June 4, 2027 (from 2:00 PM)
Check-out: Monday, June 7, 2027 (until 10 AM)
Address: 12 Rue de la Paix, 75002 Paris
Booking number: 4021.567.890
Total price € 1,234.50`;
    const draft = parseBooking(mail, TODAY);
    expect(draft.kind).toBe('lodging');
    expect(draft.provider).toBe('Booking.com');
    expect(draft.startDate).toBe('2027-06-04');
    expect(draft.endDate).toBe('2027-06-07');
    expect(draft.startTime).toBe('14:00');
    expect(draft.amountMinor).toBe(123450);
    expect(draft.address).toBe('12 Rue de la Paix, 75002 Paris');
  });

  it('comprend « du 12 au 19 mars » sans année (la prochaine fois que ce jour arrive)', () => {
    const draft = parseBooking('Séjour du 12 au 19 mars\nPrix : 600 €', '2027-04-01');
    expect(draft.startDate).toBe('2028-03-12');
    expect(draft.endDate).toBe('2028-03-19');
    expect(draft.amountMinor).toBe(60000);
  });

  it('lit des dates en chiffres et un vol', () => {
    const draft = parseBooking('Vol AF1234 Paris - Rome\nDépart le 02/05/2027 à 07h45\nRetour le 09/05/2027\nTotal payé : 189,90 EUR\nRéférence : X7KD2L', TODAY);
    expect(draft.kind).toBe('flight');
    expect(draft.startDate).toBe('2027-05-02');
    expect(draft.endDate).toBe('2027-05-09');
    expect(draft.startTime).toBe('07:45');
    expect(draft.amountMinor).toBe(18990);
    expect(draft.reference).toBe('X7KD2L');
  });

  it("n'invente rien : un texte sans réservation reste vide", () => {
    const draft = parseBooking('Salut, on se voit bientôt !', TODAY);
    expect(isEmptyBooking(draft)).toBe(true);
    expect(draft.address).toBe('');
    expect(draft.currency).toBeNull();
    expect(isEmptyBooking(parseBooking('   ', TODAY))).toBe(true);
  });

  it('ignore la date de réservation et le prix par nuit', () => {
    const draft = parseBooking(
      'Date de réservation : 20/12/2026\nArrivée : 01/02/2027\nDépart : 05/02/2027\n95 € par nuit\nMontant total : 380 €',
      TODAY,
    );
    expect(draft.startDate).toBe('2027-02-01');
    expect(draft.endDate).toBe('2027-02-05');
    expect(draft.amountMinor).toBe(38000);
  });

  it('écarte une date trop lointaine (ce n’est plus le même séjour)', () => {
    const draft = parseBooking('Arrivée le 12 mars 2027\nNewsletter du 30 novembre 2027', TODAY);
    expect(draft.startDate).toBe('2027-03-12');
    expect(draft.endDate).toBeNull();
  });
});

describe('parseBooking : autres formats réels', () => {
  it('Booking.com en français (libellés longs, référence avec des points)', () => {
    const draft = parseBooking(
      `Booking.com
Votre réservation à l'Hôtel du Port est confirmée.
Votre adresse e-mail : camille@example.com
Arrivée jeu. 11 mars 2027 (à partir de 15:00)
Départ dim. 14 mars 2027 (jusqu'à 11:00)
Adresse de l'établissement : 3 Quai du Port, 13002 Marseille, France
Numéro de confirmation : 4123.456.789
Prix  € 342,60`,
      TODAY,
    );
    expect(draft).toMatchObject({
      provider: 'Booking.com',
      startDate: '2027-03-11',
      endDate: '2027-03-14',
      startTime: '15:00',
      endTime: '11:00',
      amountMinor: 34260,
      address: '3 Quai du Port, 13002 Marseille, France',
      reference: '4123.456.789',
    });
  });

  it('Airbnb en anglais (date sans année, heure AM/PM)', () => {
    const draft = parseBooking(
      'Check-in\nFri, Mar 12\n3:00 PM\nCheckout\nMon, Mar 15\n11:00 AM\nAddress\nCarrer de Mallorca 245, 08008 Barcelona\nConfirmation code\nHM4X9Q2ZKD\nTotal (EUR) €612.40',
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'lodging',
      startDate: '2027-03-12',
      endDate: '2027-03-15',
      startTime: '15:00',
      endTime: '11:00',
      amountMinor: 61240,
      address: 'Carrer de Mallorca 245, 08008 Barcelona',
      reference: 'HM4X9Q2ZKD',
    });
  });

  it('train aller-retour : heures écrites sur la ligne de la date', () => {
    const draft = parseBooking(
      'SNCF Connect\nAller : Paris Gare de Lyon → Marseille Saint-Charles\nLe samedi 12/06/2027 à 07h52\nRetour : Marseille → Paris\nLe mardi 15/06/2027 à 18h04\nRéférence de dossier : QZXKPL\nMontant total payé : 156,00 €',
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'train',
      provider: 'SNCF',
      startDate: '2027-06-12',
      endDate: '2027-06-15',
      startTime: '07:52',
      endTime: '18:04',
      amountMinor: 15600,
      reference: 'QZXKPL',
    });
  });

  it('hôtel en anglais (« Hotel address: », « Arrival date: »)', () => {
    const draft = parseBooking(
      'Arrival date: 20 April 2027\nDeparture date: 23 April 2027\nHotel address: 25 Via del Corso, 00186 Roma\nReservation number: 88213\nTotal amount: EUR 480.00',
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'lodging',
      startDate: '2027-04-20',
      endDate: '2027-04-23',
      address: '25 Via del Corso, 00186 Roma',
      reference: '88213',
      amountMinor: 48000,
    });
  });
});

describe('destinationIn', () => {
  it("trouve la ville dans l'adresse, puis dans le texte", () => {
    expect(destinationIn('Rua da Rosa 45, 1200-385 Lisboa, Portugal', '', DESTINATIONS)?.name).toBe('Lisbonne');
    expect(destinationIn('', 'Votre séjour à Rome commence bientôt', DESTINATIONS)?.name).toBe('Rome');
    expect(destinationIn('', 'rien ici', DESTINATIONS)).toBeNull();
  });
});
