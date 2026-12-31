import { saysClosed } from './closedPlaces';
import { placesFromOverpass, type PlaceKind } from './places';
import { decodeCatalogPlace } from './tripCatalog';

const NOW = Date.parse('2026-12-31T12:00:00Z');
const named = (name: string, kind: PlaceKind = 'restaurant') => saysClosed(name, '', kind, NOW);
const open = (hours: string, kind: PlaceKind = 'museum') => saysClosed('Le Bellevue', hours, kind, NOW);

describe('le nom dit que c’est fermé', () => {
  it('entre parenthèses, avant ou après un tiret, ou rien d’autre', () => {
    for (const name of [
      'Mékong Saveurs (closed)', 'Zoo des 3 Vallées (Fermé définitivement)', 'La Halte Nautique (fermé)', 'Lempert (dauerhaft geschlossen)', 'Bar Bianco (Chiuso)', 'El Zaguán (cerrado)',
      'Trigais (FECHADO)', '[Permanently Closed] Pizza Cucinova', 'Norfa XL (Uždaryta, Closed)', 'Museu do Automóvel [closed]', 'Мир (закрыто)', 'こだま温泉（閉鎖）', '便利店（已停业）', '미월드(폐업)',
      "Roy's - CLOSED", 'geschlossen: Bäckerei Baumann', 'L’Orée du Bois - définitivement fermé', 'Vale Inn - now closed', 'Closed', 'Geschlossen', 'Fermeture temporaire', 'Domolosi Kastélyszálló - Zárva!',
      'Austin Lodge Golf Club (closed 2014)', 'Wylye Stores (closed April 2025)', 'Bowling (fermé depuis 2019)', 'Modellbundesbahn (wegen Umbauarbeiten bis 2029 geschlossen)',
    ]) expect([name, named(name)]).toEqual([name, true]);
  });

  it('un mot qui ressemble, un doute, un vrai nom : le lieu reste', () => {
    for (const name of [
      'La Ferme', 'Le Relais (ferme)', 'Ferme-Auberge du Lac', 'Le Clos', 'La Chiusa', 'La Cerrada', 'Cerrado', 'Chiusi', 'Delícias do Cerrado', 'Coliseo Cerrado', 'Never Closed', 'Closed Escape Game',
      '7-Eleven (Closed?)', 'Piste (closed in winter)', 'Boutique (fermée le lundi)', 'Restaurant (réouverture après travaux)', 'Obras', 'Musée (rénovation)', 'Bistrot (fermé jusqu’en 2027)',
      'Gare (ancienne)', 'Pub (closed 2027)', 'Bar (fermé 2020-2022)', '', 'Café Umbau',
    ]) expect([name, named(name)]).toEqual([name, false]);
  });

  it('une vieille date, sur ce que l’on voit du dehors, raconte son histoire', () => {
    expect(named('Mine d’or (closed 1962)', 'monument')).toBe(false);
    expect(named('Mine d’or (closed 1962)', 'museum')).toBe(true);
    expect(named('Tunnel aqueduc (fermée)', 'monument')).toBe(true);
  });
});

describe('les horaires disent que c’est fermé', () => {
  it('aucun jour ouvert, avec ou sans raison', () => {
    for (const hours of [
      'closed', 'off', 'Closed', '24/7 closed', 'Mo-Su off', 'Mo-Su,PH off', 'Mo-Su closed; PH closed', 'off; PH off', 'off "En travaux"', 'closed "temporarily closed"', 'closed || "Renovation"',
      '24/7 off "Krankheitsbedingt bis auf Weiteres geschlossen"', 'closed "Fermé jusqu\'à nouvel ordre"', '"temporarily closed"', '"dauerhaft geschlossen"', 'Chiuso temporaneamente', '閉店',
      'closed "closed until 2029"', 'closed "geschlossen seit 2021"', '"fermé pour travaux',
      // Des mois de travaux : bien plus long qu'une saison.
      'Mo-Su 09:00-18:00; 2025 Sep 01-2027 Oct 01 off', '2024 Oct 01-2027 Sep 01 off',
    ]) expect([hours, open(hours)]).toEqual([hours, true]);
  });

  it('au moindre doute, le lieu reste, et ses horaires se lisent tels quels', () => {
    for (const hours of [
      '', '24/7', 'Mo off', 'Tu-Su 10:00-18:00; Mo off', 'Mo-Sa 09:00-18:00; off', 'PH off', 'Nov-Mar off', 'closed "sur rendez-vous"', 'off "nur nach Vereinbarung"', 'closed "closed for the season"', '"fermé le lundi"',
      'closed "Part of the Coronation Street set"', '"closed ?"', 'off "propriété privée"', 'closed "Closed until 2027"', '"2026 wegen Renovierung geschlossen"', '"closed due to covid"', '"Restaurant geschlossen, Hotel geöffnet"',
      '"closed for renovations, reopens May 9, 2027"', '"Vente directe à la ferme"', 'We-Su 12:00-20:00; 2026 Dec 27-2027 Jan 20 off',
      // L'hiver d'une piscine de plein air ; des travaux qui finissent bientôt, ou pas encore commencés.
      '2026 Sep 14-2027 May 12 off', 'Mo-Su 09:00-18:00; 2025 Jan 01-2027 Jan 15 off', '2027 Sep 01-2030 Jan 01 off',
    ]) expect([hours, open(hours)]).toEqual([hours, false]);
  });

  it('un monument, une église, une plage se voient même fermés', () => {
    expect(open('closed', 'monument')).toBe(false);
    expect(open('off', 'church')).toBe(false);
    expect(open('off', 'beach')).toBe(false);
    expect(open('off', 'zoo')).toBe(true);
  });
});

describe('un lieu fermé n’arrive jamais à l’écran', () => {
  it('ni par OpenStreetMap, même quand le commentaire dépasse ce que l’on garde', () => {
    const node = (id: number, tags: Record<string, string>) => ({ type: 'node', id, lat: 45.75, lon: 4.85 + id / 1000, tags: { tourism: 'museum', ...tags } });
    const found = placesFromOverpass({
      elements: [
        node(1, { name: 'Musée ouvert', opening_hours: 'Tu-Su 10:00-18:00' }),
        node(2, { name: 'Musée fermé', opening_hours: 'closed "closed for renovation"' }),
        node(3, { name: 'Petit musée (fermé définitivement)' }),
        node(4, { name: 'Musée long', opening_hours: `closed "${'closed until further notice due to renovation works, '.repeat(4)}"` }),
      ],
    });
    expect(found.map((place) => place.name)).toEqual(['Musée ouvert']);
  });

  it('ni par les fichiers du site, ni par une liste déjà gardée sur le téléphone', () => {
    expect(decodeCatalogPlace(['n1', 'Le Bellevue', 'restaurant', 45, 4, '', 'Mo-Su 12:00-14:00'])?.name).toBe('Le Bellevue');
    expect(decodeCatalogPlace(['n1', 'Le Bellevue', 'restaurant', 45, 4, '', 'closed'])).toBeNull();
    expect(decodeCatalogPlace(['n1', 'Le Bellevue (fermé)', 'restaurant', 45, 4])).toBeNull();
  });
});
