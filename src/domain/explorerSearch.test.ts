/** La recherche d'Explorer : les mots des gens, sans jamais prétendre ce que la donnée ne dit pas. */
import { searchPlacesHere } from './explorerSearch';
import { FAMILIES, inFamily } from './families';
import type { Place, PlaceKind, RankedPlace } from './places';

const place = (name: string, kind: PlaceKind, extra: Partial<Place> = {}): Place => ({
  id: `osm:node/${name}`, city: null, name, kind, themes: [], durationMin: null, price: null, priceNote: '', hours: '', description: '', address: '',
  escaleStars: null, bookingAdvised: false, source: 'osm', latitude: 45.9, longitude: 6.12, ...extra,
});
const ranked = (places: Place[]): RankedPlace[] => places.map((one) => ({ place: one, score: 0, distanceMeters: 0, likedBy: [], wishedBy: [], mustBy: [], maybeBy: [], matchedThemes: [] }));
const LABELS: Partial<Record<PlaceKind, string>> = { bakery: 'Boulangerie', artsCentre: 'Centre culturel', themePark: 'Parc d’attractions', park: 'Parc', museum: 'Musée', restaurant: 'Restaurant', church: 'Église', pool: 'Piscine' };
const FAMILY: Record<string, string> = { eat: 'Bien manger', see: 'À voir' };
const words = (one: Place) => [LABELS[one.kind] ?? '', ...FAMILIES.filter((key) => inFamily(key, one)).map((key) => FAMILY[key] ?? '')].join(' ');

const TOWN = ranked([
  place('La Boulangerie', 'artsCentre'),
  place('Chez Lulu', 'restaurant', { cuisines: ['french'], diets: ['vegetarian'] }),
  place('La Piste Verte', 'restaurant', { cuisines: ['fondue'] }),
  place('Le Fréti', 'restaurant', { themes: ['localFood'] }),
  place('Aux Mille Fondues', 'restaurant'),
  place('Punch', 'cafe', { diets: ['vegetarian', 'vegan', 'glutenFree'] }),
  place('Le Fournil', 'bakery'),
  place('Boulangerie Rouge', 'bakery'),
  place('Pharmacie du Lac', 'pharmacy'),
  place('Monoprix', 'supermarket', { brand: 'Monoprix' }),
  place('Lac d’Annecy', 'viewpoint', { topKind: 'lake' }),
  place('Lac du Bourget', 'viewpoint', { topKind: 'lake' }),
  place('Château d’Annecy', 'monument', { topKind: 'castle' }),
  place('Palais de l’Isle', 'monument', { topKind: 'castle' }),
  place('Musée du film d’animation', 'museum', { themes: ['museums', 'art'] }),
  place('Cathédrale Saint-Pierre', 'church'),
  place('Église Saint-Maurice', 'church'),
  place('Pathé', 'cinema'),
  place('Basic-Fit', 'gym'),
  place('Jardins de l’Europe', 'park', { themes: ['nature'] }),
  place('Piste de luge du Semnoz', 'sledRun'),
  place('Raquettes du Semnoz', 'snowshoe'),
  place('Piscine Jean Régis', 'pool'),
  place('Aquaparc', 'waterPark'),
  place('Finnegans', 'bar'),
  place('The Social Club', 'bar'),
  place('Au Fidèle Berger', 'cafe', { cuisines: ['tea'] }),
  place('Bowling d’Annecy', 'bowling'),
  place('Walibi', 'themePark'),
]);
const ask = (text: string, list = TOWN) => searchPlacesHere(list, text, words, 'Annecy');
const names = (list: readonly RankedPlace[]) => list.map((entry) => entry.place.name);
const found = (text: string) => names(ask(text).found);

describe('la recherche d’Explorer', () => {
  it('« végétarien » : ce qu’OpenStreetMap écrit, avec sa phrase ; « vegan » n’est pas tout ce qui est végétarien', () => {
    expect(ask('végétarien')).toMatchObject({ note: 'diet', ignored: '' });
    expect(found('végétarienne')).toEqual(['Chez Lulu', 'Punch']);
    expect(found('vegan')).toEqual(['Punch']);
    expect(found('restaurant végétarien')).toEqual(['Chez Lulu']);
    expect(ask('allergie').note).toBe('allergy');
  });

  it('« boulangerie » : des boulangeries, et le centre culturel « La Boulangerie » en dernier', () => {
    expect(found('boulangerie')).toEqual(['Le Fournil', 'Boulangerie Rouge', 'La Boulangerie']);
    // Son nom en entier : c'est lui.
    expect(found('La Boulangerie')[0]).toBe('La Boulangerie');
    expect(found('pain')).toEqual(['Le Fournil', 'Boulangerie Rouge']);
  });

  it('« fauteuil » : ce qui se dit accessible, avec sa phrase ; « toilettes » et « louer un fauteuil roulant » : les adresses utiles', () => {
    const list = ranked([
      place('Chez Ada', 'restaurant', { wheelchair: 'yes' }), place('La Cave', 'restaurant', { wheelchair: 'no' }), place('Le Quai', 'restaurant'),
      place('WC du port', 'adaptedToilets', { wheelchair: 'yes' }), place('Santé Plus', 'medicalShop'),
    ]);
    const wheelchair = ask('fauteuil roulant', list);
    expect(wheelchair.note).toBe('access');
    expect(names(wheelchair.found)).toContain('Chez Ada');
    expect(names(wheelchair.found)).not.toContain('La Cave');
    expect(names(wheelchair.found)).not.toContain('Le Quai');
    expect(names(ask('toilettes adaptées', list).found)).toEqual(['WC du port']);
    expect(names(ask('louer un fauteuil roulant', list).found)).toEqual(['Santé Plus']);
  });

  it('« fondue », « raclette » : l’étiquette ou le nom, puis « dans le même esprit » la cuisine du coin', () => {
    const fondue = ask('fondue');
    expect(names(fondue.found)).toEqual(['La Piste Verte', 'Aux Mille Fondues']);
    expect(names(fondue.near)).toEqual(['Le Fréti']);
    expect(found('raclette')).toEqual(['La Piste Verte']);
    expect(names(ask('luge').near)).toEqual(['Raquettes du Semnoz']);
    expect(found('luge')).toEqual(['Piste de luge du Semnoz']);
  });

  it('les commerces utiles, par leur métier ou leur enseigne', () => {
    expect(found('pharmacie')).toEqual(['Pharmacie du Lac']);
    expect(found('supermarché')).toEqual(['Monoprix']);
    expect(found('faire les courses')).toEqual(['Monoprix']);
    expect(found('monop')).toEqual(['Monoprix']);
  });

  it('« quand il pleut », « avec les enfants » : d’après le genre, et l’écran le dit', () => {
    const rain = ask('quand il pleut');
    expect(rain.note).toBe('indoor');
    // Un genre après l'autre : la deuxième église passe après le cinéma et le bowling.
    expect(names(rain.found)).toEqual(['La Boulangerie', 'Musée du film d’animation', 'Cathédrale Saint-Pierre', 'Pathé', 'Bowling d’Annecy', 'Église Saint-Maurice']);
    expect(found('à l’abri de la pluie')).toEqual(names(rain.found));
    expect(ask('avec les enfants').note).toBe('child');
    expect(found('pluie avec des enfants')).toEqual(['Bowling d’Annecy']);
  });

  it('piscine, thé, bar : le bon genre, et le mot anglais « the » n’est pas du thé', () => {
    expect(found('piscine')).toEqual(['Piscine Jean Régis']);
    // Un mot connu s'arrête là : « spa » n'est pas le début de « Space Bloc ».
    expect(names(ask('spa', ranked([place('Space Bloc', 'climbing'), place('Les Bains', 'spa')])).found)).toEqual(['Les Bains']);
    // Un genre n'est pas un nom : l'ordre du gang est gardé, « Patinoire » (à 20 km) ne passe pas devant.
    expect(names(ask('patinoire', ranked([place('Jean Régis', 'iceRink'), place('Patinoire', 'iceRink')])).found)).toEqual(['Jean Régis', 'Patinoire']);
    expect(names(ask('piscine').near)).toEqual(['Aquaparc']);
    expect(found('salon de thé')).toEqual(['Au Fidèle Berger']);
    expect(found('thé')).toEqual(['Au Fidèle Berger', 'The Social Club']);
    expect(found('bière')).toEqual(['Finnegans', 'The Social Club']);
  });

  it('un nom tapé passe devant, sans accent, avec ou sans la ville', () => {
    expect(found('lac d’annecy')[0]).toBe('Lac d’Annecy');
    expect(found('lac')).toEqual(['Lac d’Annecy', 'Lac du Bourget', 'Pharmacie du Lac']);
    expect(found('chateau annecy')[0]).toBe('Château d’Annecy');
    expect(found('cathédrale')).toEqual(['Cathédrale Saint-Pierre', 'Église Saint-Maurice']);
    expect(found('saint')).toEqual(['Cathédrale Saint-Pierre', 'Église Saint-Maurice']);
    expect(found('fondue annecy')).toEqual(found('fondue'));
    for (const near of ['pharmacie près de moi', 'pharmacie à proximité', 'pharmacie à côté', 'pharmacie aux alentours']) expect(ask(near)).toEqual(ask('pharmacie'));
    expect(found('atea')).toEqual([]);
    expect(found('  ')).toEqual([]);
    expect(found('a')).toEqual([]);
  });

  it('un mot pas encore fini d’être écrit trouve déjà', () => {
    expect(found('végét')).toEqual(['Chez Lulu', 'Punch']);
    expect(found('pharm')).toEqual(['Pharmacie du Lac']);
    expect(found('parc d’attr')).toEqual(['Walibi']);
  });

  it('un mot sans réponse n’est jamais ignoré en silence', () => {
    const terrace = ask('restaurant avec terrasse');
    expect(terrace.ignored).toBe('terrasse');
    expect(names(terrace.found)).toContain('Le Fréti');
    expect(ask('pizza').found).toEqual([]);
    // « Ouvert dimanche » : l'app ne le sait pas, elle renvoie aux horaires de chaque fiche.
    expect(ask('boulangerie ouverte dimanche')).toMatchObject({ note: 'hours', ignored: '' });
    expect(ask('tout à fait inconnu').found).toEqual([]);
  });

  it('« que faire ce soir ? » : le moment est la question ; avec un autre mot, il ne trie rien', () => {
    expect(ask('Que faire ce soir ?').note).toBe('hours');
    expect(found('Que faire ce soir ?')).toEqual(['Pathé', 'Finnegans', 'Bowling d’Annecy', 'The Social Club']);
    expect(found('restaurant ce soir')).toEqual(found('restaurant'));
    expect(found('demain')).not.toContain('Le Fréti');
  });

  it('ce que BagaGang n’a pas : dit, sans rien inventer', () => {
    expect(ask('médecin')).toMatchObject({ found: [], outside: true, emergency: true });
    expect(ask('distributeur')).toMatchObject({ outside: true, emergency: false });
    expect(ask('pharmacie').outside).toBe(false);
    // Un mot de passage dans un nom n'est pas une réponse ; un nom qui commence par lui, ou tapé en entier, si.
    const list = ranked([place('Grande pharmacie de l’Hôtel de Ville', 'pharmacy'), place('Auberge du Lac', 'restaurant')]);
    expect(ask('hôtel pas cher', list)).toMatchObject({ found: [], ignored: '', outside: true });
    expect(names(ask('hôtel de ville', list).found)).toEqual(['Grande pharmacie de l’Hôtel de Ville']);
    expect(names(ask('auberge', list).found)).toEqual(['Auberge du Lac']);
    expect(ask('marché de Noël')).toMatchObject({ dated: true });
    expect(ask('marché').dated).toBe(false);
  });

  it('cherche dans la description seulement quand rien d’autre ne répond', () => {
    const list = ranked([place('Chez Mamie', 'restaurant', { description: 'Un chalet connu pour ses diots au vin blanc.' }), place('Diots & Co', 'restaurant')]);
    expect(names(searchPlacesHere(list, 'diots', words).found)).toEqual(['Diots & Co']);
    expect(names(searchPlacesHere(list, 'chalet', words).found)).toEqual(['Chez Mamie']);
  });
});
