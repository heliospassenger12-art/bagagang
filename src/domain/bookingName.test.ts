import { lodgingName } from './bookingName';

const TODAY = '2026-12-31';
const name = (text: string, address: string) => lodgingName(text.split('\n'), address, TODAY);

describe('le nom du logement, juste au-dessus de l’adresse', () => {
  it('un appartement, un hôtel', () => {
    expect(name('Réservation confirmée\nCode de confirmation : HMA4X2QK8B\nAppartement cosy – Petite France\nAdresse : 14 rue des Moulins, 67000 Strasbourg, France', '14 rue des Moulins, 67000 Strasbourg, France')).toBe(
      'Appartement cosy – Petite France',
    );
    expect(name('Numéro de confirmation : 3841.229.507\nHotel Miradouro da Graça\nRua da Senhora do Monte 24, 1170-361 Lisboa, Portugal', 'Rua da Senhora do Monte 24, 1170-361 Lisboa, Portugal')).toBe('Hotel Miradouro da Graça');
  });

  it('« Adresse » seul sur sa ligne, une enseigne sans le mot « hôtel », un libellé', () => {
    expect(name('Les Terrasses du Lac\nAdresse\n3 quai du Lac, 74000 Annecy', '3 quai du Lac, 74000 Annecy')).toBe('Les Terrasses du Lac');
    expect(name('Nom de l’établissement : Auberge des Essais\nArrivée : 3 mai', '')).toBe('Auberge des Essais');
  });

  it('jamais une phrase, une date, une autre rubrique ni la référence', () => {
    const address = '3 quai du Lac, 74000 Annecy';
    for (const line of [
      'Votre hôtel est réservé',
      'Détails de l’hôtel',
      'Arrivée : ven. 22 janv. 2027',
      'Vendredi 22 janvier 2027',
      'Code : HMA4X2QK8B',
      'Hébergement : 3 nuits',
      'Voyageurs : 2',
      'merci pour tout',
      'Hôtel ? Appelez-nous !',
      'Total 387,50 €',
    ]) {
      expect(name(`${line}\n${address}`, address)).toBe('');
    }
    expect(name(address, address)).toBe('');
    expect(name('Appartement cosy', '')).toBe('');
  });
});
