import { DESTINATIONS } from '@/data/destinations';

import { arrivalCityIn, destinationIn, isEmptyBooking, parseBooking, stationCity } from './bookingImport';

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

describe('parseBooking : trajets (on part avant d’arriver)', () => {
  it('billet de train : « Départ » donne le début, « Arrivée » la fin, et une place n’est pas une adresse', () => {
    const draft = parseBooking(
      'Billet électronique — SNCF\nRéférence QX7R2M\nDépart Paris Gare de Lyon — 12 mars 2027 à 08:14\nArrivée Marseille Saint-Charles — 12 mars 2027 à 11:32\nVoiture 7, place 42 2de classe\nPrix total 79,00 €\nÉmis le 3 février 2027',
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'train',
      startDate: '2027-03-12',
      endDate: '2027-03-12',
      startTime: '08:14',
      endTime: '11:32',
      amountMinor: 7900,
      reference: 'QX7R2M',
      address: '',
    });
  });

  it('aller-retour : le second départ, un autre jour, est le retour', () => {
    const draft = parseBooking(
      'Votre voyage en train\nAller\nDépart : 12 mars 2027 à 08:14\nArrivée : 12 mars 2027 à 11:32\nRetour\nDépart : 19 mars 2027 à 17:02\nArrivée : 19 mars 2027 à 20:21',
      TODAY,
    );
    expect(draft).toMatchObject({ startDate: '2027-03-12', startTime: '08:14', endDate: '2027-03-19', endTime: '17:02' });
  });

  it('arrivée le lendemain (vol de nuit) : ce n’est pas un retour', () => {
    const draft = parseBooking('Vol AF066 Paris – Los Angeles\nDépart : 12 mars 2027 à 22:40\nArrivée : 13 mars 2027 à 06:10', TODAY);
    expect(draft).toMatchObject({ kind: 'flight', startDate: '2027-03-12', startTime: '22:40', endDate: null, endTime: null });
  });

  it('correspondance : on garde la dernière arrivée du jour', () => {
    const draft = parseBooking(
      'Trajet en bus\nDépart 3 mai 2027 08:00\nArrivée 3 mai 2027 09:30\nDépart 3 mai 2027 10:15\nArrivée 3 mai 2027 12:00',
      TODAY,
    );
    expect(draft).toMatchObject({ startDate: '2027-05-03', startTime: '08:00', endDate: '2027-05-03', endTime: '12:00' });
  });

  it('sorte inconnue : l’ordre des libellés dit si c’est un trajet ou un séjour', () => {
    const trip = parseBooking('Départ : 12 mars 2027 à 8h\nArrivée : 12 mars 2027 à 11h', TODAY);
    expect(trip).toMatchObject({ kind: 'other', startTime: '08:00', endDate: '2027-03-12', endTime: '11:00' });
    const stay = parseBooking('Arrivée : 12 mars 2027 à 15h\nDépart : 14 mars 2027 à 11h', TODAY);
    expect(stay).toMatchObject({ kind: 'other', startDate: '2027-03-12', startTime: '15:00', endDate: '2027-03-14', endTime: '11:00' });
  });

  it('un logement garde son sens : arrivée puis départ', () => {
    const draft = parseBooking('Votre hôtel\nDépart avant 11h le 14 mars 2027\nArrivée le 12 mars 2027 à partir de 15h', TODAY);
    expect(draft).toMatchObject({ kind: 'lodging', startDate: '2027-03-12', startTime: '15:00', endDate: '2027-03-14' });
  });
});

describe('parseBooking : gares et heures d’un aller-retour', () => {
  it('e-billet de train : l’heure de chaque départ, les gares, le dossier', () => {
    const draft = parseBooking(
      `Votre e-billet
Référence dossier : QXKTRP
Voyageur : Personne ESSAI, 34 ans – Autre ESSAI, 36 ans
Aller – vendredi 22 janvier 2027
TGV INOUI n° 2407
08:20 PARIS EST
10:06 STRASBOURG
Voiture 12 – Places 61 et 62 – 2e classe
Retour – lundi 25 janvier 2027
TGV INOUI n° 2446
17:46 STRASBOURG
19:34 PARIS EST
Voiture 7 – Places 21 et 22 – 2e classe
Prix total : 164,00 €
Animal domestique : 1 petit chien, 10,00 €`,
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'train',
      startDate: '2027-01-22',
      startTime: '08:20',
      endDate: '2027-01-25',
      endTime: '17:46',
      amountMinor: 16400,
      reference: 'QXKTRP',
      outbound: { from: 'Paris Est', to: 'Strasbourg', arrival: '10:06', arrivalDays: 0 },
      inbound: { from: 'Strasbourg', to: 'Paris Est', arrival: '19:34', arrivalDays: 0 },
    });
  });

  it('billet d’avion : départs et arrivées de l’aller et du retour', () => {
    const draft = parseBooking(
      `Confirmation de réservation – Billet électronique
Référence de réservation : ZK7L2M
Vol aller
TP 439 – vendredi 14 mai 2027
Départ 11:35 Paris Orly (ORY) Terminal 1
Arrivée 13:10 Lisbonne (LIS) Terminal 1
Vol retour
TP 440 – dimanche 23 mai 2027
Départ 18:05 Lisbonne (LIS) Terminal 1
Arrivée 21:35 Paris Orly (ORY) Terminal 1
Montant total payé : 312,48 EUR`,
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'flight',
      startDate: '2027-05-14',
      startTime: '11:35',
      endDate: '2027-05-23',
      endTime: '18:05',
      outbound: { from: 'Paris Orly (ORY) Terminal 1', to: 'Lisbonne (LIS) Terminal 1', arrival: '13:10' },
      inbound: { to: 'Paris Orly (ORY) Terminal 1', arrival: '21:35' },
    });
  });

  it('aller et retour le même jour', () => {
    const draft = parseBooking('SNCF\nSamedi 6 mars 2027\nAller\n08:20 PARIS EST\n10:06 STRASBOURG\nRetour\n18:46 STRASBOURG\n20:34 PARIS EST', TODAY);
    expect(draft).toMatchObject({ startDate: '2027-03-06', startTime: '08:20', endDate: '2027-03-06', endTime: '18:46', inbound: { from: 'Strasbourg', arrival: '20:34' } });
  });

  it('aller simple : l’arrivée du jour même, et pas de retour', () => {
    const draft = parseBooking('SNCF\nVendredi 5 mars 2027\n08:20 PARIS EST\n10:06 STRASBOURG', TODAY);
    expect(draft).toMatchObject({ startTime: '08:20', endDate: '2027-03-05', endTime: '10:06', outbound: { to: 'Strasbourg' } });
    expect(draft.inbound).toBeUndefined();
  });

  it('un logement ou un spectacle n’a pas de gares', () => {
    const stay = parseBooking('Réservation confirmée\nAppartement\nAdresse : 14 rue des Essais, 67000 Strasbourg, France\nArrivée : ven. 22 janv. 2027 à partir de 16:00\nDépart : lun. 25 janv. 2027 avant 11:00', TODAY);
    expect(stay).toMatchObject({ kind: 'lodging', startTime: '16:00', endTime: '11:00' });
    expect(stay.outbound).toBeUndefined();
  });
});

describe('stationCity', () => {
  const city = (place: string) => stationCity(place, DESTINATIONS)?.name ?? null;

  it('la ville écrite dans une gare ou un aéroport', () => {
    expect(city('Paris Orly (ORY) Terminal 1')).toBe('Paris');
    expect(city('Lyon Part Dieu')).toBe('Lyon');
    expect(city('Strasbourg')).toBe('Strasbourg');
    expect(city('Lisbonne (LIS) Terminal 1')).toBe('Lisbonne');
  });

  it('« Paris Gare de Lyon » est à Paris ; un nom inconnu ne donne rien', () => {
    expect(city('Paris Gare de Lyon')).toBe('Paris');
    expect(city('Gare Essai')).toBeNull();
    expect(city('')).toBeNull();
  });
});

describe('parseBooking : texte lu dans un PDF (tableaux)', () => {
  it('libellé et valeur sur une ligne, sans deux-points', () => {
    const draft = parseBooking(
      'Votre réservation est confirmée\nBooking.com\nArrivée\nsamedi 10 juillet 2027\nà partir de 15:00\nDépart\nlundi 12 juillet 2027\njusqu’à 11:00\nÉtablissement Hôtel des Trois Fontaines\nAdresse 12 rue de l’Exemple, 75011 Paris, France\nNuméro de confirmation 4127.889.305\nPrix total 286,40 €\nTaxe de séjour 8,00 € (non incluse)',
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'lodging',
      provider: 'Booking.com',
      startDate: '2027-07-10',
      endDate: '2027-07-12',
      startTime: '15:00',
      endTime: '11:00',
      amountMinor: 28640,
      address: '12 rue de l’Exemple, 75011 Paris, France',
      reference: '4127.889.305',
    });
  });

  it('cases étroites : libellé et adresse coupés sur plusieurs lignes', () => {
    const draft = parseBooking(
      'Adresse\n12 rue de l’Exemple, 75011 Paris,\nFrance\nNuméro de\nconfirmation\n4127.889.305\nArrivée Départ\n10 juillet 2027 12 juillet 2027',
      TODAY,
    );
    expect(draft.address).toBe('12 rue de l’Exemple, 75011 Paris, France');
    expect(draft.reference).toBe('4127.889.305');
    expect(draft).toMatchObject({ startDate: '2027-07-10', endDate: '2027-07-12', startTime: null, endTime: null });
  });

  it('« Adresse » suivie d’une phrase n’est pas une adresse', () => {
    expect(parseBooking('Adresse communiquée après le paiement', TODAY).address).toBe('');
    expect(parseBooking('Adresse e-mail camille@example.org 12345', TODAY).address).toBe('');
  });
});

describe('destinationIn', () => {
  it("trouve la ville dans l'adresse, puis dans le texte", () => {
    expect(destinationIn('Rua da Rosa 45, 1200-385 Lisboa, Portugal', '', DESTINATIONS)?.name).toBe('Lisbonne');
    expect(destinationIn('', 'Votre séjour à Rome commence bientôt', DESTINATIONS)?.name).toBe('Rome');
    expect(destinationIn('', 'rien ici', DESTINATIONS)).toBeNull();
  });

  it('ne confond pas la rue et la ville', () => {
    expect(destinationIn('Carrer de Mallorca 214, 08008 Barcelona, Espagne', '', DESTINATIONS)?.name).toBe('Barcelone');
    expect(destinationIn('12 rue de Rome, 75008 Paris', '', DESTINATIONS)?.name).toBe('Paris');
  });

  it('arrivée d’un billet : jamais la ville de départ', () => {
    expect(arrivalCityIn('Paris Orly > Barcelone', DESTINATIONS)?.name).toBe('Barcelone');
    expect(arrivalCityIn('Départ\nParis Gare de Lyon\nArrivée\n20h02\nNice Ville', DESTINATIONS)?.name).toBe('Nice');
    expect(arrivalCityIn('Départ de Paris à 7 h', DESTINATIONS)).toBeNull();
  });
});

describe('texte démesuré', () => {
  it('ne fige pas la lecture', () => {
    const started = Date.now();
    parseBooking('1'.repeat(800_000), '2026-12-22');
    parseBooking('12 rue '.repeat(200_000), '2026-12-22');
    expect(Date.now() - started).toBeLessThan(3000);
  });
});

describe('excursion guidée', () => {
  it('lit rendez-vous, départ, retour, prestataire et ce qu’il faut apporter', () => {
    const draft = parseBooking(
      `Votre safari est confirmé
Prestataire : Essai Savane
Date : 14 juin 2027
Point de rendez-vous : Parking Essai, 1 rue Exemple
Heure de rendez-vous : 08h30
Départ : 09:00
Retour : 17h
À apporter : eau, casquette ; jumelles
Adresse : 5 avenue Exemple, 75001 Paris
Référence : ESSAI-123
Total : 120,00 €`,
      TODAY,
    );
    expect(draft).toMatchObject({
      kind: 'excursion',
      startDate: '2027-06-14',
      startTime: '08:30',
      endDate: '2027-06-14',
      endTime: '17:00',
      address: 'Parking Essai, 1 rue Exemple',
      reference: 'ESSAI-123',
      amountMinor: 12000,
      outing: {
        kind: 'safari',
        provider: 'Essai Savane',
        startTime: '09:00',
        bring: ['eau', 'casquette', 'jumelles'],
        otherAddress: '5 avenue Exemple, 75001 Paris',
      },
    });
  });

  it('lit un mail anglais, avec une prise en charge à l’hôtel et une liste à puces', () => {
    const draft = parseBooking(
      `Snowmobile tour – booking confirmed
Operated by Essai Arctic
Date: 3 February 2027
Pick-up point
Hotel Essai lobby
Pick-up time: 8:15 AM
Return time: 1 PM
What to bring:
- warm gloves
- driving licence
Please arrive 10 minutes before`,
      TODAY,
    );
    expect(draft).toMatchObject({ kind: 'excursion', startTime: '08:15', endTime: '13:00', address: 'Hotel Essai lobby' });
    expect(draft.outing).toMatchObject({ kind: 'snowmobile', provider: 'Essai Arctic', bring: ['warm gloves', 'driving licence'] });
  });

  it('laisse vide ce qui n’est pas écrit', () => {
    const draft = parseBooking('Sortie en bateau\nLe 12 juin 2027\nMerci de vous présenter 15 min avant le départ', TODAY);
    expect(draft).toMatchObject({ kind: 'excursion', startDate: '2027-06-12', startTime: null, endDate: null, endTime: null, address: '' });
    expect(draft.outing).toEqual({ kind: 'boat', provider: '', startTime: null, bring: [], otherAddress: '' });
  });

  it('sépare l’heure et le lieu d’une ligne « Rendez-vous : … »', () => {
    const draft = parseBooking('Randonnée guidée\nRendez-vous : samedi 12 juin 2027 à 8h30, refuge Essai\nRetour vers 16h30', TODAY);
    expect(draft).toMatchObject({ startDate: '2027-06-12', startTime: '08:30', address: 'refuge Essai', endTime: '16:30' });
  });

  it('un retour après minuit est le lendemain, une date éloignée n’est pas un retour', () => {
    const night = parseBooking('Excursion aurores\nRendez-vous : 20:00\nDate : 3 février 2027\nRetour : 01:00\nOffre valable jusqu’au 28 février 2027', TODAY);
    expect(night).toMatchObject({ startDate: '2027-02-03', endDate: '2027-02-04', endTime: '01:00' });
    const days = parseBooking('Safari\nDu 12 au 14 juin 2027\nRendez-vous : 07:00', TODAY);
    expect(days).toMatchObject({ startDate: '2027-06-12', endDate: '2027-06-14', startTime: '07:00' });
  });

  it('ne prend pas un logement, un vol ou un concert pour une excursion', () => {
    expect(parseBooking('Airbnb\nSafari Lodge\nArrivée : 12 juin 2027\nPoint de rendez-vous : la loge', TODAY).kind).toBe('lodging');
    expect(parseBooking('Hôtel Essai\nArrivée 12 juin 2027\nNous proposons des excursions', TODAY).kind).toBe('lodging');
    expect(parseBooking('Concert Safari Essai\nLe 12 juin 2027 à 20h', TODAY).kind).toBe('activity');
    expect(parseBooking('Vol Paris → Nairobi\nDépart 12 juin 2027\nPensez aux safaris', TODAY).kind).toBe('flight');
  });
});

describe('billet de spectacle : la date de l’événement, pas celle de l’achat', () => {
  it('la date d’achat écrite comme telle est ignorée', () => {
    const draft = parseBooking('Fnac Spectacles\nConcert Essai\nZénith, Strasbourg\nVendredi 14 mai 2027 à 20h00\nAcheté le 02/01/2027\nTotal payé : 59,00 €', TODAY);
    expect(draft).toMatchObject({ kind: 'activity', startDate: '2027-05-14', startTime: '20:00', endDate: null });
    expect(draft.dateChoices).toBeUndefined();
  });

  it('deux dates sans explication : la future avec une heure d’abord, et on demande', () => {
    const draft = parseBooking('Concert Essai\n02/01/2027\nPlacement libre\n14/05/2027 20:00\nN° 000123', TODAY);
    expect(draft).toMatchObject({ kind: 'activity', startDate: '2027-05-14', startTime: '20:00', endDate: null });
    expect(draft.dateChoices).toEqual([{ date: '2027-01-02', time: null }, { date: '2027-05-14', time: '20:00' }]);
  });

  it('un festival de trois jours reste sur trois jours', () => {
    const draft = parseBooking('Festival Essai\nDu 11 au 13 juin 2027\nPass 3 jours', TODAY);
    expect(draft).toMatchObject({ kind: 'activity', startDate: '2027-06-11', endDate: '2027-06-13' });
    expect(draft.dateChoices).toBeUndefined();
  });
});
