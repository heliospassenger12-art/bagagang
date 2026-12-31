/**
 * L'adresse d'un lieu telle qu'on l'écrit dans sa langue : « 28 rue de la Thumenau, Strasbourg », et non « Rue de la Thumenau 28 ».
 * OpenStreetMap donne la rue et le numéro à part. Une rue française ou anglaise porte son numéro devant ; une autre (« Hauptstraße 5 »,
 * « Via Roma 12 ») le garde derrière. Rien n'est ajouté. Logique PURE.
 */
const FRENCH = /^(rue|avenue|boulevard|place|quai|chemin|route|allée|allées|impasse|cours|square|passage|montée|ruelle|esplanade|promenade|faubourg|sentier|voie|villa|cité|clos|cour|pont|rond-point|parvis|mail|venelle|traverse|côte|levée|petite rue|grande rue|grand rue|grand'\s?rue|pl|av|bd|rampe|digue|galerie|résidence|zone|parc|port)(?=[\s-]|$)/i;
const ENGLISH = /\s(street|road|avenue|lane|drive|way|boulevard|square|court|terrace|parade|highway)$/i;
/** « 12 », « 12 bis », « 12B », « 12-14 », « 12;14 ». */
const NUMBER = /^(.+?)\s+(\d{1,4}\s?(?:bis|ter|quater|[A-Za-z])?(?:\s?[-–/;,]\s?\d{1,4}\s?[A-Za-z]?)*)$/;

export function tidyAddress(address: string): string {
  const [street, ...rest] = address.split(', ');
  const found = NUMBER.exec(street.trim());
  if (!found) return address;
  const [, name, number] = found;
  if (FRENCH.test(name)) return [`${number} ${name[0].toLowerCase()}${name.slice(1)}`, ...rest].join(', ');
  return ENGLISH.test(name) ? [`${number} ${name}`, ...rest].join(', ') : address;
}
