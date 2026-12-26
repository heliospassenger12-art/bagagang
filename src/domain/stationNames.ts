/**
 * Les gares telles qu'on les dit et qu'on les cherche. Le fichier des rails garde les noms de la SNCF, faits pour ses
 * panneaux : « Paris Gare de Lyon Hall 1 - 2 », « MILANO PORTA GARIBALDI ».
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import type { KnownPlace } from './journeyPlan';
import type { Rails, RailStation } from './rails';

/** Les gares de l'étranger et de Paris que l'on dit autrement. */
const SPOKEN: Readonly<Record<string, string>> = {
  "Paris Bercy Bourg. Pays d'Auv.": 'Paris Bercy',
  'MILANO PORTA GARIBALDI': 'Milan Porta Garibaldi',
  'TORINO LINGOTTO': 'Turin Lingotto',
  'OULX CESANA CLAVIERE SESTRIERE': 'Oulx',
  VENTIMIGLIA: 'Vintimille',
  GIRONA: 'Gérone',
  'Basel SBB': 'Bâle SBB',
  'Freiburg (Breisgau) Hbf': 'Fribourg-en-Brisgau',
  'Frankfurt (Main) Sued': 'Francfort Sud',
  'Moûtiers-Salins-Brides-les-B.': 'Moûtiers',
  'La Bastide-St-Laurent-les-B.': 'La Bastide',
  'Fontpédrouse St-Thomas les B.': 'Fontpédrouse',
};

/** D'autres façons de les écrire, vues sur les billets. */
const OTHER_NAMES: Readonly<Record<string, readonly string[]>> = {
  'Paris Gare du Nord': ['Paris Nord', 'Gare du Nord'],
  'Paris Est': ["Paris Gare de l'Est", "Gare de l'Est"],
  'Paris Gare de Lyon': ['Paris Lyon', 'Gare de Lyon'],
  'Paris Montparnasse': ['Gare Montparnasse', 'Montparnasse'],
  'Paris Austerlitz': ["Gare d'Austerlitz"],
  'Paris Bercy': ['Gare de Bercy'],
  'Aéroport Charles de Gaulle 2 TGV': ['Aéroport CDG 2 TGV', 'Roissy TGV', 'Paris CDG TGV'],
  'Bruxelles Midi': ['Brussels Midi', 'Brussel Zuid'],
  'Barcelone-Sants': ['Barcelona Sants'],
  'Turin Porta Susa': ['Torino Porta Susa'],
  'Milan Porta Garibaldi': ['Milano Porta Garibaldi'],
  'Genève Cornavin': ['Genève'],
};

/** Petits mots qui restent en minuscules : « Solre-sur-Sambre ». */
const SMALL = new Set(['sur', 'sous', 'de', 'du', 'des', 'la', 'le', 'les', 'en', 'et', 'aux']);

const capital = (word: string, index: number) => (index > 0 && SMALL.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1));

/** « Paris Gare de Lyon Hall 1 - 2 » → « Paris Gare de Lyon » ; « SOLRE-SUR-SAMBRE » → « Solre-sur-Sambre ». */
export function stationName(raw: string): string {
  if (SPOKEN[raw]) return SPOKEN[raw];
  const name = raw.replace(/\s+Hall\s+\d.*$/i, '').trim();
  if (name !== name.toUpperCase() || name === name.toLowerCase()) return name;
  return name
    .toLowerCase()
    .split(/([\s-]+)/)
    .map((part, i) => (i % 2 ? part : capital(part, i)))
    .join('');
}

/** « Bordeaux Saint-Jean » s'écrit aussi « Bordeaux St-Jean » ; « Muellheim », « Müllheim ». */
function spellings(raw: string, name: string): string[] {
  const list = [name, ...(OTHER_NAMES[name] ?? []), ...(raw === name ? [] : [raw])];
  return [...new Set([...list, ...list.map((one) => one.replace(/\bSaint(e?)\b/g, 'St$1'))])].slice(1);
}

/** Toutes les gares de la carte des rails roulent à l'heure de Paris. */
const ZONE = 'Europe/Paris';

export function stationPlace({ name: raw, lat, lon }: RailStation): KnownPlace {
  const name = stationName(raw);
  return { name, latitude: lat, longitude: lon, timezone: ZONE, aliases: spellings(raw, name) };
}

export function stationPlaces(rails: Rails): KnownPlace[] {
  return [...rails.stations.values()].map(stationPlace);
}

/**
 * Les grandes gares d'une ville, celles des grandes lignes : elles passent devant quand la personne ne dit que la ville.
 * « Lyon Part Dieu » avant « Lyon Gorge de Loup ».
 */
const MAIN =
  /\b(?:gare de lyon|gare du nord|montparnasse|austerlitz|saint-lazare|bercy|part dieu|perrache|saint-charles|saint-jean|matabiau|flandres|europe|saint-roch|midi|cornavin|sants|porta susa|sbb|hbf|centre|ville|tgv)$|^paris est$/i;

/** 0 : la gare porte le nom de la ville ; 1 : une grande gare ; 2 : une autre. */
export function stationRank(name: string, town: string): number {
  if (name.toLowerCase() === town.toLowerCase()) return 0;
  return MAIN.test(name) ? 1 : 2;
}
