/** Cuisine et régimes : seulement ce qu'OpenStreetMap écrit, et des signes qui ne changent jamais. */
import { fr } from '@/i18n/fr';

import { CUISINES, decodeFood, DIETS, dietsIn, encodeFood, foodOf, servesAll } from './foodTags';
import { placesFromOverpass, type Place } from './places';
import { decodeCatalogPlace, encodeCatalogPlace } from './tripCatalog';

const node = (id: number, tags: Record<string, string>) => ({ type: 'node', id, lat: 45.9, lon: 6.12, tags });
const read = (tags: Record<string, string>, id = 1): Place => placesFromOverpass({ elements: [node(id, { name: `Essai ${id}`, amenity: 'restaurant', ...tags })] })[0]!;

describe('cuisine et régimes d’un resto', () => {
  it('ne lit que « yes » et « only » : « limited », « no » ou rien ne disent rien', () => {
    expect(foodOf({ 'diet:vegetarian': 'yes', 'diet:gluten_free': 'only' }).diets).toEqual(['vegetarian', 'glutenFree']);
    expect(foodOf({ 'diet:vegetarian': 'limited', 'diet:vegan': 'no', 'diet:halal': 'on_demand' })).toEqual({});
    expect(foodOf({ 'diet:kosher': 'yes', 'diet:dairy_free': 'yes' }).diets).toEqual(['lactoseFree', 'kosher']);
  });

  it('végan compte aussi comme végétarien, jamais l’inverse ; « cuisine=vegan » le dit aussi', () => {
    expect(foodOf({ 'diet:vegan': 'only' }).diets).toEqual(['vegetarian', 'vegan']);
    expect(foodOf({ cuisine: 'vegan' }).diets).toEqual(['vegetarian', 'vegan']);
    expect(foodOf({ cuisine: 'vegetarian;italian' })).toEqual({ cuisines: ['italian'], diets: ['vegetarian'] });
  });

  it('range les écritures de la carte sous quelques cuisines, quatre au plus, sans rien prendre dans le nom', () => {
    expect(foodOf({ cuisine: 'Sushi; ramen;asian' }).cuisines).toEqual(['japanese', 'asian']);
    expect(foodOf({ cuisine: 'ice cream' }).cuisines).toEqual(['iceCream']);
    expect(foodOf({ cuisine: 'pizza;burger;kebab;crepe;thai' }).cuisines).toHaveLength(4);
    expect(foodOf({ cuisine: 'regional', name: 'La Fondue végane' })).toEqual({});
  });

  it('le lieu les porte, et une ligne du catalogue les garde avec ses goûts', () => {
    const place = read({ cuisine: 'savoyard;fondue', 'diet:vegetarian': 'yes' });
    expect(place).toMatchObject({ themes: ['localFood'], cuisines: ['savoyard', 'fondue'], diets: ['vegetarian'] });
    const row = encodeCatalogPlace(place);
    expect(row[5]).toBe('fYZ+');
    expect(decodeCatalogPlace(row)).toMatchObject({ themes: ['localFood'], cuisines: ['savoyard', 'fondue'], diets: ['vegetarian'] });
    // Une ligne d'avant : rien, et surtout pas « ne sert pas de plat végétarien ».
    const before = decodeCatalogPlace(['n2', 'Avant', 'restaurant', 45.9, 6.12, 'f'])!;
    expect('diets' in before || 'cuisines' in before).toBe(false);
  });

  it('seulement là où l’on mange : un hôtel ou un musée n’a pas de cuisine', () => {
    expect(placesFromOverpass({ elements: [node(3, { name: 'Musée', tourism: 'museum', cuisine: 'pizza', 'diet:vegan': 'yes' })] })[0]).not.toHaveProperty('diets');
  });

  it('un signe par mot, tous différents, jamais une minuscule (ce sont les goûts), et un nom à l’écran', () => {
    const codes = [...CUISINES.map((one) => encodeFood({ cuisines: [one] })), ...DIETS.map((one) => encodeFood({ diets: [one] }))];
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every((code) => /^[^a-z@%"\\]$/.test(code))).toBe(true);
    // Des téléphones gardent ces signes : les changer mélangerait les cuisines.
    expect(codes.join('')).toBe('PIBKTCSJHNDVQALMOXGEFRWZYU1234567890.$^_+*=~!#');
    for (const one of CUISINES) expect(decodeFood(encodeFood({ cuisines: [one] }))).toEqual({ cuisines: [one] });
    expect(Object.keys(fr.discover.cuisines).sort()).toEqual([...CUISINES].sort());
    expect(Object.keys(fr.discover.diets.names).sort()).toEqual([...DIETS].sort());
  });

  it('compte les régimes d’une liste et sait lesquels un lieu écrit tous', () => {
    const list = [read({ 'diet:vegan': 'yes' }, 1), read({ 'diet:vegetarian': 'yes', 'diet:halal': 'yes' }, 2), read({}, 3)];
    expect(dietsIn(list)).toEqual([{ diet: 'vegetarian', count: 2 }, { diet: 'vegan', count: 1 }, { diet: 'halal', count: 1 }]);
    expect(list.map((place) => servesAll(place, ['vegetarian', 'halal']))).toEqual([false, true, false]);
    expect(servesAll(list[2]!, [])).toBe(true);
  });
});
