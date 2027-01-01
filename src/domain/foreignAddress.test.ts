/** Une location hors de France : ce qui part chez OpenStreetMap, ce qui n'y part jamais, et les réponses que l'on refuse. */
import { bestForeign, foreignQuestions } from './foreignAddress';

const sent = (text: string, town: string, countries: string[] = []) => foreignQuestions(text, town, countries)?.asked.map((one) => one.text) ?? null;

it.each([
  ['Rua Augusta 100, 1100-053 Lisboa, Portugal', 'Lisbonne', ['Portugal'], ['Rua Augusta 100, 1100-053 Lisboa']],
  ['Calle Mayor, 12, Madrid', 'Madrid', [], ['Calle Mayor 12, Madrid']],
  ['221B Baker Street', 'Londres', [], ['221B Baker Street, Londres']],
  ['Kärntner Straße 10, 1010 Wien, Österreich', 'Vienne', [], ['Kärntner Straße 10, 1010 Wien']],
  ['Hotel Mundial', 'Lisbonne', [], ['Hotel Mundial, Lisbonne']],
  ['Hotel Mundial, Praça Martim Moniz 2, Lisbonne', 'Lisbonne', [], ['Praça Martim Moniz 2, Lisbonne', 'Hotel Mundial, Lisbonne']],
  ['Via Roma 5, 56100 Pisa, Italie', 'Florence', ['Italie', 'Italy'], ['Via Roma 5, 56100 Pisa']],
  ['渋谷区道玄坂2-1', 'Tokyo', [], ['渋谷区道玄坂2-1, Tokyo']],
])('%s', (text, town, countries, expected) => {
  expect(sent(text, town, countries)).toEqual(expected);
});

it('ni nom, ni téléphone, ni code, ni étage, ni numéro de réservation', () => {
  for (const text of [
    'Rua Augusta 100, João Silva, +351 912 345 678, Lisbonne',
    'Rua Augusta 100, 3rd floor, door code 4512, Lisbonne',
    'Booking 4512 889, Rua Augusta 100 room 12, Lisbonne',
    'HX42QP, Rua Augusta 100, Lisbonne',
    'Mme Silva, Rua Augusta 100, Lisbonne',
    'Host João Silva, Rua Augusta 100, Lisbonne',
  ])
    expect(sent(text, 'Lisbonne')).toEqual(['Rua Augusta 100, Lisbonne']);
});

it('rien ne part quand ce n’est pas une adresse', () => {
  for (const text of ['Chez Malik', 'Appart de Léo', 'João Silva', '4512', 'Lisbonne', '']) expect(sent(text, 'Lisbonne')).toBeNull();
  expect(sent('Rua Augusta 100', '')).toBeNull();
});

const row = (more: object = {}, address: object = {}) => ({
  lat: '43.77', lon: '11.25', place_rank: 30, category: 'place', name: '', display_name: '5, Via Roma, Firenze, Toscana, Italia',
  address: { house_number: '5', road: 'Via Roma', city: 'Firenze', ...address }, ...more,
});
const street = { text: 'Via Roma 5, Florence', index: 'address' as const };

it('le numéro trouvé ; la rue seule se dit', () => {
  expect(bestForeign([row()], street)).toEqual({ point: { latitude: 43.77, longitude: 11.25 }, label: 'Via Roma 5, Firenze', exact: true });
  expect(bestForeign([row({ place_rank: 26, name: 'Via Roma' }, { house_number: undefined })], street)).toMatchObject({ label: 'Via Roma, Firenze', exact: false });
  // Le bar du rez-de-chaussée n'est pas l'adresse.
  expect(bestForeign([row({ category: 'amenity', name: 'Loosbar' })], street)?.label).toBe('Via Roma 5, Firenze');
});

it('une ville, une autre rue ou une réponse abîmée : introuvable', () => {
  expect(bestForeign([row({ place_rank: 16 })], street)).toBeNull();
  expect(bestForeign([row({}, { road: 'Viale dei Colli' })], street)).toBeNull();
  for (const bad of [null, {}, [], [null], [row({ lat: 'x' })], [row({ lat: 12 })], [row({ place_rank: '30' })]]) expect(bestForeign(bad, street)).toBeNull();
});

it('« Via Roma 5, Scandicci » dans un voyage à Florence : pas celle de Florence', () => {
  const questions = foreignQuestions('Via Roma 5, Scandicci', 'Florence')!;
  expect(questions).toEqual({ asked: [street], doubt: 'Scandicci' });
  expect(bestForeign([row()], street, questions.doubt)).toBeNull();
  expect(bestForeign([row()], street, 'Firenze')).not.toBeNull();
});

it('un autre alphabet : on montre ce qui était écrit', () => {
  const asked = { text: 'Kabukicho 2-14-5, Tokyo', index: 'address' as const };
  expect(bestForeign([row({}, { road: '区役所通り', city: '新宿区' })], asked)?.label).toBe(asked.text);
  const riad = { text: 'Riad Yasmine, Marrakech', index: 'poi' as const };
  expect(bestForeign([row({ name: 'Riad Yasmine' }, { city: 'Marrakech ⵎⵕⵕⴰⴽⵯⵛ مراكش' })], riad)?.label).toBe('Riad Yasmine, Marrakech');
});
