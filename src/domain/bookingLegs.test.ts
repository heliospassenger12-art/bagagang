/** Gares et heures d'un billet : ce qui est écrit est lu, ce qui ne l'est pas reste vide. */
import { outAndBack, readLegs, shortPlace } from './bookingLegs';

const TODAY = '2026-12-30';
const read = (text: string) => readLegs(text.split('\n').map((line) => line.trim()).filter(Boolean), TODAY);

describe('gares et heures d’un billet', () => {
  it('e-billet de train : « 08:20 PARIS EST », sous « Aller » et « Retour »', () => {
    expect(
      read(`Votre e-billet
Référence dossier : QXKTRP
Voyageur : Personne ESSAI, 34 ans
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
Prix total : 164,00 €`),
    ).toEqual([
      { date: '2027-01-22', departure: '08:20', from: 'Paris Est', to: 'Strasbourg', arrival: '10:06', arrivalDays: 0 },
      { date: '2027-01-25', departure: '17:46', from: 'Strasbourg', to: 'Paris Est', arrival: '19:34', arrivalDays: 0 },
    ]);
  });

  it('billet d’avion : « Départ 11:35 Paris Orly (ORY) Terminal 1 »', () => {
    expect(
      read(`Vol aller
TP 439 – vendredi 14 mai 2027
Départ 11:35 Paris Orly (ORY) Terminal 1
Arrivée 13:10 Lisbonne (LIS) Terminal 1
Vol retour
TP 440 – dimanche 23 mai 2027
Départ 18:05 Lisbonne (LIS) Terminal 1
Arrivée 21:35 Paris Orly (ORY) Terminal 1`),
    ).toEqual([
      { date: '2027-05-14', departure: '11:35', from: 'Paris Orly (ORY) Terminal 1', to: 'Lisbonne (LIS) Terminal 1', arrival: '13:10', arrivalDays: 0 },
      { date: '2027-05-23', departure: '18:05', from: 'Lisbonne (LIS) Terminal 1', to: 'Paris Orly (ORY) Terminal 1', arrival: '21:35', arrivalDays: 0 },
    ]);
  });

  it('gares avant l’heure, sur la ligne de la date', () => {
    expect(
      read('Départ Paris Gare de Lyon — 12 mars 2027 à 08:14\nArrivée Marseille Saint-Charles — 12 mars 2027 à 11:32\nVoiture 7, place 42 2de classe'),
    ).toEqual([{ date: '2027-03-12', departure: '08:14', from: 'Paris Gare de Lyon', to: 'Marseille Saint-Charles', arrival: '11:32', arrivalDays: 0 }]);
  });

  it('« Paris → Marseille », puis le jour et l’heure du départ ; l’arrivée n’est pas inventée', () => {
    expect(
      read('Aller : Paris Gare de Lyon → Marseille Saint-Charles\nLe samedi 12/06/2027 à 07h52\nRetour : Marseille → Paris\nLe mardi 15/06/2027 à 18h04'),
    ).toEqual([
      { date: '2027-06-12', departure: '07:52', from: 'Paris Gare de Lyon', to: 'Marseille Saint-Charles', arrival: null, arrivalDays: 0 },
      { date: '2027-06-15', departure: '18:04', from: 'Marseille', to: 'Paris', arrival: null, arrivalDays: 0 },
    ]);
  });

  it('« Paris Est → Strasbourg », puis « 08:20 – 10:06 »', () => {
    expect(read('ven. 22 janv. 2027\nParis Est → Strasbourg\n08:20 – 10:06')).toEqual([
      { date: '2027-01-22', departure: '08:20', from: 'Paris Est', to: 'Strasbourg', arrival: '10:06', arrivalDays: 0 },
    ]);
  });

  it('écran de téléphone : l’heure et la gare chacune sur sa ligne, dans les deux ordres', () => {
    const expected = [{ date: '2027-01-22', departure: '08:20', from: 'Paris Est', to: 'Strasbourg', arrival: '10:06', arrivalDays: 0 }];
    expect(read('Vendredi 22 janvier 2027\n08:20\nParis Est\n10:06\nStrasbourg\nTGV INOUI 2407')).toEqual(expected);
    expect(read('Vendredi 22 janvier 2027\nParis Est\n08:20\nStrasbourg\n10:06\nVoiture 12')).toEqual(expected);
    expect(read('Vendredi 22 janvier 2027\n08h20\n10h06\nParis Est\nStrasbourg\nVoiture 12')).toEqual(expected);
  });

  it('ordre pas clair (un nom de personne juste avant) : rien, plutôt qu’une gare fausse', () => {
    expect(read('Vendredi 22 janvier 2027\nPersonne Essai\n08:20\nParis Est\n10:06\nStrasbourg')).toEqual([]);
  });

  it('« Départ » et « Arrivée » seuls sur leur ligne', () => {
    expect(read('Vol du 14 mai 2027\nDépart\nParis Orly\n11:35\nArrivée\nLisbonne\n13:10')).toEqual([
      { date: '2027-05-14', departure: '11:35', from: 'Paris Orly', to: 'Lisbonne', arrival: '13:10', arrivalDays: 0 },
    ]);
  });

  it('« Paris → Lyon », puis « Départ » et « Arrivée » avec leur heure seule : les gares de la route', () => {
    expect(read('Samedi 6 mars 2027\nParis Gare de Lyon → Lyon Part Dieu\nDépart 08:20\nArrivée 10:24')).toEqual([
      { date: '2027-03-06', departure: '08:20', from: 'Paris Gare de Lyon', to: 'Lyon Part Dieu', arrival: '10:24', arrivalDays: 0 },
    ]);
  });

  it('correspondance : la première gare et la dernière', () => {
    expect(read('Mardi 2 mars 2027\n07:10 LILLE FLANDRES\n08:12 PARIS NORD\n09:28 PARIS GARE DE LYON\n11:26 LYON PART DIEU')).toEqual([
      { date: '2027-03-02', departure: '07:10', from: 'Lille Flandres', to: 'Lyon Part Dieu', arrival: '11:26', arrivalDays: 0 },
    ]);
  });

  it('vol de nuit : arrivé le lendemain, ce n’est pas un retour', () => {
    const [leg, ...others] = read('Départ : 12 mars 2027 à 22:40\nArrivée : 13 mars 2027 à 06:10');
    expect(others).toEqual([]);
    expect(leg).toMatchObject({ date: '2027-03-12', departure: '22:40', arrival: '06:10', arrivalDays: 1, from: '', to: '' });
    expect(read('Vendredi 12 mars 2027\n22:40 PARIS\nSamedi 13 mars 2027\n06:10 NICE')).toMatchObject([{ departure: '22:40', from: 'Paris', to: 'Nice', arrival: '06:10', arrivalDays: 1 }]);
  });

  it('aller et retour le même jour : deux trajets', () => {
    const legs = read('Samedi 6 mars 2027\nAller\n08:20 PARIS EST\n10:06 STRASBOURG\nRetour\n18:46 STRASBOURG\n20:34 PARIS EST');
    expect(legs).toHaveLength(2);
    expect(outAndBack(legs)).toMatchObject({ out: { departure: '08:20' }, back: { date: '2027-03-06', departure: '18:46', to: 'Paris Est' } });
  });

  it('jour écrit sous les gares : pris s’il est seul, sinon rien (on ne mélange pas les jours)', () => {
    expect(read('08:20 PARIS EST\n10:06 STRASBOURG\nVendredi 22 janvier 2027')).toMatchObject([{ date: '2027-01-22', departure: '08:20' }]);
    expect(read('08:20 PARIS EST\n10:06 STRASBOURG\nVendredi 22 janvier 2027\n17:46 STRASBOURG\n19:34 PARIS EST\nLundi 25 janvier 2027')).toEqual([]);
  });

  it('embarquement, durée, fermeture des portes : ce ne sont pas des gares', () => {
    expect(
      read('Vendredi 14 mai 2027\nEmbarquement 10:55\nDépart 11:35 Paris Orly\nDurée 2h35\nFermeture des portes 11:15\nArrivée 13:10 Lisbonne'),
    ).toEqual([{ date: '2027-05-14', departure: '11:35', from: 'Paris Orly', to: 'Lisbonne', arrival: '13:10', arrivalDays: 0 }]);
  });

  it('une phrase ou une date d’achat ne donne rien', () => {
    expect(read('Émis le 3 février 2027 à 09:12 Paris\nPrésentez-vous au quai 2 minutes avant')).toEqual([]);
    expect(read('Location de voiture\nPrise en charge : 12 mars 2027 10:00\nRestitution : 15 mars 2027 10:00')).toEqual([]);
  });

  it('nom court pour un titre', () => {
    expect(shortPlace('Paris Orly (ORY) Terminal 1')).toBe('Paris Orly');
    expect(shortPlace('Lyon Part Dieu')).toBe('Lyon Part Dieu');
    expect(shortPlace('Londres Heathrow T5')).toBe('Londres Heathrow');
  });
});
