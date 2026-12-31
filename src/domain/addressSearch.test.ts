import { askedAddress, bestAddress, knowsAddressesOf, mapAddress, namesTown } from './addressSearch';

/** Une réponse du service, réduite à ce que l'app en lit (relevée le 31/12/2026). */
const street = (name: string, postcode: string, city: string, number = '', type = number ? 'housenumber' : 'street') => ({
  geometry: { coordinates: [4.8, 45.7] },
  properties: { _type: 'address', type, label: `${number ? `${number} ` : ''}${name} ${postcode} ${city}`, name: `${number ? `${number} ` : ''}${name}`, ...(type === 'locality' ? {} : { street: name }), postcode, city },
});
const poi = (toponym: string, postcode: string[], city: string[]) => ({
  geometry: { coordinates: [6.1, 45.9] },
  properties: { _type: 'poi', toponym, name: [toponym], postcode, city },
});
const answer = (...features: unknown[]) => ({ type: 'FeatureCollection', features });

describe('ce qui part au service d’adresses', () => {
  it('l’adresse, telle qu’elle est écrite', () => {
    expect(askedAddress('10 rue de la République, 69001 Lyon')).toEqual({ text: '10 rue de la République, 69001 Lyon', index: 'address' });
    expect(askedAddress('7, r. des Frères 67000 Strasbourg')?.text).toBe('7, r. des Frères 67000 Strasbourg');
    expect(askedAddress('24 quai Eustache Chappuis\n74000 Annecy')?.text).toBe('24 quai Eustache Chappuis, 74000 Annecy');
    expect(askedAddress('Hôtel du Nord, 24 place de la Libération, Annecy')?.text).toBe('24 place de la Libération, Annecy');
  });

  it.each([
    '24 quai Eustache Chappuis, code 4512B, 3e étage, Annecy',
    '24 quai Eustache Chappuis code 4512B, Annecy',
    'Appartement 3, 24 quai Eustache Chappuis, Annecy',
    '24 quai Eustache Chappuis appt 12, Annecy',
    '3ème étage gauche 24 quai Eustache Chappuis, Annecy',
    'Chez Malik, 24 quai Eustache Chappuis, Annecy',
    '24 quai Eustache Chappuis, interphone Durand, Annecy',
    '24 quai Eustache Chappuis, 06 12 34 56 78, Annecy',
    '24 quai Eustache Chappuis bât B, digicode : 12A34, Annecy',
    '24 quai Eustache Chappuis, clés chez la voisine, Annecy',
    '24 quai Eustache Chappuis, leo@exemple.fr, Annecy',
    '24 quai Eustache Chappuis, 4512B, Annecy',
    '24 quai Eustache Chappuis étage 3 porte gauche, Annecy',
    '24 quai Eustache Chappuis 1er droite, Annecy',
    '24 quai Eustache Chappuis 06-12-34-56-78, Annecy',
    '24 quai Eustache Chappuis 06/12/34/56/78, Annecy',
    '24 quai Eustache Chappuis 0033612345678, Annecy',
    '24 quai Eustache Chappuis +33 (0)6 12 34 56 78, Annecy',
    'Chez Malik Benali 24 quai Eustache Chappuis, Annecy',
    '24 quai Eustache Chappuis chez Malik Benali, Annecy',
    '24 quai Eustache Chappuis, Annecy, Malik',
    'Mme Durand, 24 quai Eustache Chappuis, Annecy',
  ])('jamais le code, l’étage, un téléphone ni un nom : « %s »', (written) => {
    expect(askedAddress(written, 'Annecy')?.text).toBe('24 quai Eustache Chappuis, Annecy');
  });

  it('un nom écrit après la ville ne part pas ; une autre ville que celle du voyage, si', () => {
    expect(askedAddress('12 rue des Lilas, 74000 Annecy, Mme Durand', 'Lyon')?.text).toBe('12 rue des Lilas, 74000 Annecy');
    expect(askedAddress('12 rue des Lilas 74000 Annecy, Malik', 'Lyon')?.text).toBe('12 rue des Lilas 74000 Annecy');
    expect(askedAddress('Chez Malik rue des Lilas 12, Annecy', 'Annecy')?.text).toBe('rue des Lilas 12, Annecy');
    expect(askedAddress('12 rue des Lilas, Doussard', 'Annecy')?.text).toBe('12 rue des Lilas, Doussard');
    expect(askedAddress('12 rue des Lilas, 74210, Doussard', 'Annecy')?.text).toBe('12 rue des Lilas, 74210, Doussard');
  });

  it('« Hôtel », « Châtel » : pas le mot « tél »', () => {
    expect(askedAddress('Hôtel du Nord, Annecy')?.text).toBe('Hôtel du Nord, Annecy');
    expect(askedAddress('45 route de Vonnes 74390 Châtel tél 06 12 34 56 78', 'Morzine')?.text).toBe('45 route de Vonnes 74390 Châtel');
    expect(askedAddress('12 rue des Lilas clé sous le pot, Annecy')?.text).toBe('12 rue des Lilas, Annecy');
    expect(mapAddress('Hôtel Terminus, Route de la Gare, 74390 Châtel')).toBe('Hôtel Terminus, Route de la Gare, 74390 Châtel');
  });

  it('« Chez » dans un vrai nom de rue ou d’hôtel reste', () => {
    expect(askedAddress('12 route de Chez Dufour, 74500 Publier')?.text).toBe('12 route de Chez Dufour, 74500 Publier');
    expect(askedAddress('Lieu-dit Chez Gaillard, 16200 Jarnac')?.text).toBe('Lieu-dit Chez Gaillard, 16200 Jarnac');
    expect(askedAddress('Hôtel Chez Swann, Paris')?.text).toBe('Hôtel Chez Swann, Paris');
  });

  it('cinq chiffres seuls ne passent pas pour un second code postal', () => {
    expect(askedAddress('24 quai Eustache Chappuis, 74000 Annecy, 12345')?.text).toBe('24 quai Eustache Chappuis, 74000 Annecy');
    expect(askedAddress('24 quai Eustache Chappuis, 12345, 74000 Annecy')?.text).toBe('24 quai Eustache Chappuis, 74000 Annecy');
    expect(askedAddress('24 quai Eustache Chappuis, 74000')?.text).toBe('24 quai Eustache Chappuis, 74000');
  });

  it('un vrai nom de rue garde ses mots', () => {
    expect(askedAddress('12 rue de la Porte Neuve, Colmar')?.text).toBe('12 rue de la Porte Neuve, Colmar');
    expect(askedAddress("5 rue du Bât d'Argent, Lyon")?.text).toBe("5 rue du Bât d'Argent, Lyon");
    expect(askedAddress('8 place des Terreaux, Lyon')?.text).toBe('8 place des Terreaux, Lyon');
  });

  it('une gare, un camping : un lieu qui a un nom', () => {
    expect(askedAddress("Gare d'Annecy")).toEqual({ text: "Gare d'Annecy", index: 'poi' });
    expect(askedAddress('Camping La Ravoire, Doussard')).toEqual({ text: 'Camping La Ravoire, Doussard', index: 'poi' });
    expect(askedAddress('Center Parcs Les Trois Forêts, 57790 Hattigny')?.index).toBe('poi');
  });

  it('rien, quand ce n’est pas une adresse', () => {
    for (const written of ['', '  ', 'Chez Malik', 'Appart de Léo', 'Chez mes parents, Annecy', 'Annecy', 'à voir', 'https://maps.app/x']) expect(askedAddress(written, 'Annecy')).toBeNull();
  });

  it('un texte démesuré est coupé', () => {
    expect(askedAddress(`12 rue ${'x'.repeat(5000)}`)?.text.length).toBeLessThanOrEqual(200);
  });
});

describe('ce que l’on croit de sa réponse', () => {
  it('le numéro, dans la bonne ville', () => {
    const found = bestAddress(answer(street('Rue de la République', '69001', 'Lyon', '10')), '10 rue de la République, Lyon');
    expect(found).toEqual({ point: { latitude: 45.7, longitude: 4.8 }, label: '10 Rue de la République 69001 Lyon', exact: true });
  });

  it('seulement la rue : on le sait', () => {
    expect(bestAddress(answer(street('Quai Eustache Chappuis', '74000', 'Annecy')), '24 quai Eustache Chappuis, Annecy')).toMatchObject({ exact: false });
    expect(bestAddress(answer(street('Place de la Libération (Annecy)', '74000', 'Annecy', '', 'locality')), '24 place de la Libération, 74000 Annecy')).toMatchObject({ exact: false });
  });

  it('jamais une ville que la personne n’a pas écrite', () => {
    expect(bestAddress(answer(street('Rue de la République', '31300', 'Toulouse', '10'), street('Rue de la Republique', '95100', 'Argenteuil', '10')), '10 rue de la République')).toBeNull();
  });

  it('jamais une rue qui n’a rien à voir', () => {
    expect(bestAddress(answer(street('Allée des Mélèzes', '74450', 'Le Grand-Bornand'), street('Route des Cotes', '74450', 'Le Grand-Bornand')), 'Résidence Les Cimes, 74450 Le Grand-Bornand')).toBeNull();
    expect(bestAddress(answer(street('Chemin Chez Blot', '74600', 'Annecy')), '3 chemin Malik, Annecy')).toBeNull();
  });

  it('ni la ville entière', () => {
    expect(bestAddress(answer(street('Annecy', '74000', 'Annecy', '', 'municipality')), 'rue X, Annecy')).toBeNull();
  });

  it('accepte une faute, un titre oublié, « St » et le code postal seul', () => {
    expect(bestAddress(answer(street('Rue Garibaldi', '69003', 'Lyon')), 'rue garibaldy 12 lyon')).not.toBeNull();
    expect(bestAddress(answer(street('Rue du General Frebault', '97110', 'Pointe-à-Pitre', '10')), '10 rue Frébault, 97110 Pointe-à-Pitre')).toMatchObject({ exact: true });
    expect(bestAddress(answer(street('Avenue du Général Charles de Gaulle', '97300', 'Cayenne', '5')), '5 avenue du Général de Gaulle, 97300 Cayenne')).toMatchObject({ exact: true });
    expect(bestAddress(answer(street('Route de La Clusaz', '74450', 'Saint-Jean-de-Sixt')), 'route de la Clusaz, St Jean de Sixt')).not.toBeNull();
    expect(bestAddress(answer(street('Route de La Clusaz', '74450', 'Saint-Jean-de-Sixt')), 'Chalet Edelweiss route de la Clusaz 74450')).not.toBeNull();
  });

  it('préfère le nom exact au nom voisin', () => {
    const found = bestAddress(answer(street('Rue des Frères Eberts', '67100', 'Strasbourg', '7'), street('Rue des Frères', '67000', 'Strasbourg', '7')), '7 rue des Frères Strasbourg');
    expect(found?.label).toBe('7 Rue des Frères 67000 Strasbourg');
  });

  it('un lieu : son nom et sa ville', () => {
    const stations = answer(poi('Gare de Strasbourg-Neudorf', ['67000'], ['Strasbourg']), poi('Gare de Strasbourg-Cronenbourg', ['67000'], ['Strasbourg']), poi('Gare de Strasbourg', ['67000'], ['Strasbourg']));
    expect(bestAddress(stations, 'Gare de Strasbourg')).toMatchObject({ label: 'Gare de Strasbourg, Strasbourg', exact: true });
    expect(bestAddress(answer(poi('la Ravoire', ['74210'], ['Doussard'])), 'Camping La Ravoire, Doussard')).toMatchObject({ exact: true });
    expect(bestAddress(answer(poi('Domaine des Trois Forêts', ['57790'], ['Hattigny'])), 'Center Parcs Les Trois Forêts, 57790 Hattigny')).not.toBeNull();
    expect(bestAddress(answer(poi('Musée des Confluences', ['69002'], ['Lyon 2e Arrondissement', 'Lyon'])), 'Musée des Confluences, Lyon')?.label).toBe('Musée des Confluences, Lyon');
    expect(bestAddress(answer(poi("Parking d'Albigny", ['74000'], ['Annecy'])), "Plage d'Albigny, Annecy")).toBeNull();
    expect(bestAddress(answer(poi('Roc des Arces', ['74450'], ['Le Grand-Bornand'])), 'Résidence Les Cimes, 74450 Le Grand-Bornand')).toBeNull();
  });

  it('une réponse tordue ne casse rien', () => {
    const bad = [null, undefined, 3, 'x', [], {}, { features: 4 }, { features: [null, 3, {}, { properties: null }, { geometry: { coordinates: ['a', 2] }, properties: { label: 'x' } }] }];
    for (const value of bad) expect(bestAddress(value, '10 rue X, Lyon')).toBeNull();
    const far = { geometry: { coordinates: [4.8, 945.7] }, properties: { _type: 'address', type: 'street', label: 'Rue X 69001 Lyon', street: 'Rue X', city: 'Lyon' } };
    expect(bestAddress(answer(far), 'rue X, Lyon')).toBeNull();
  });
});

it('l’adresse pour l’appli de cartes : dans tous les pays, sans le code de la porte', () => {
  expect(mapAddress('12 rue des Lilas, 3e étage, code 4512B, 67000 Strasbourg')).toBe('12 rue des Lilas, 67000 Strasbourg');
  expect(mapAddress('Via Garibaldi 7, 00153 Roma')).toBe('Via Garibaldi 7, 00153 Roma');
  expect(mapAddress('Chez Malik, Rua Augusta 24, Lisboa, tél. 06 12 34 56 78')).toBe('Rua Augusta 24, Lisboa');
  expect(mapAddress('Chez Malik Benali Rua Augusta 24, Lisboa, +351 912 345 678')).toBe('24, Lisboa');
  expect(mapAddress('chez Léa')).toBe('');
  expect(mapAddress(' - ')).toBe('');
});

it('reconnaît la ville écrite dans l’adresse', () => {
  expect(namesTown('12 rue Garibaldi, Lyon 3e', 'Lyon')).toBe(true);
  expect(namesTown('rue des Halles, le mans', 'Le Mans')).toBe(true);
  expect(namesTown('10 rue de la République', 'Lyon')).toBe(false);
});

it('ne connaît que la France', () => {
  expect(['FR', 'RE', 'MQ'].every(knowsAddressesOf)).toBe(true);
  expect(['PT', 'BE', '', null, undefined].some(knowsAddressesOf)).toBe(false);
});
