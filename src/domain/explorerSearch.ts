/**
 * La recherche d'Explorer comprend les mots des gens : « végétarien », « fondue », « pharmacie », « quand il pleut »… Logique PURE ; les
 * synonymes sont écrits ici, à la main, et rien ne part sur Internet.
 *
 * Chaque mot tapé doit trouver sa réponse dans le lieu : son nom, son genre, sa famille, ou une IDÉE de la liste ci-dessous, qui ne
 * regarde que ce que la donnée écrit (genre, goûts, cuisine, régime…). On ne prétend jamais plus : une phrase dit d'où vient la réponse
 * (`note`), un mot sans réponse est dit (`ignored`), et ce que BagaGang n'a pas se cherche dans l'appli de cartes (`outside`).
 */
import { matchesCompanion } from './companions';
import type { Cuisine, Diet } from './foodTags';
import { EATING_KINDS, isDailyKind, isShopKind, MEAL_KINDS, normalizeSearch, SNOW_KINDS, THRILL_KINDS, type Place, type PlaceKind, type PreciseKind, type RankedPlace } from './places';
import { INDOOR_KINDS } from './programDraft';
import type { InterestTheme } from './types';

/** Un lieu convient s'il remplit UNE de ces lignes. */
interface Rule {
  kinds?: readonly PlaceKind[];
  tops?: readonly PreciseKind[];
  themes?: readonly InterestTheme[];
  cuisines?: readonly Cuisine[];
  diets?: readonly Diet[];
  also?: (place: Place) => boolean;
}

/** La phrase qui accompagne la réponse (`discover.search.notes`). */
export type SearchNote = 'diet' | 'allergy' | 'indoor' | 'access' | 'baby' | 'child' | 'pet' | 'price' | 'hours';

interface Idea extends Rule {
  /** Ce que les gens tapent, séparé par des virgules. Accents, pluriels et petits mots (« à l’ », « de ») sont retirés tout seuls. */
  words: string;
  /** « Dans le même esprit » : montré à part quand il y a peu de vraies réponses. */
  near?: Rule;
  note?: SearchNote;
  /** Le mot dit plus que le genre (« cathédrale » parmi les églises) : un lieu qui le porte dans son nom passe devant. */
  precise?: true;
  /** Une idée large (« quand il pleut ») : un genre après l'autre, sinon six églises ouvrent la liste. */
  wide?: true;
  /** Un moment (« ce soir ») : seul, il veut dire ceci ; avec un autre mot, il ne trie rien et `note` renvoie aux horaires. */
  when?: Rule;
  /** BagaGang n'a pas cette liste, sauf au pied d'une station de ski (`tops`) : dit seulement si l'on n'a rien trouvé. */
  outside?: true;
  /** Une urgence : les numéros sont dans l'app. */
  emergency?: true;
  /** Ce qui a une date se trouve sous « En ce moment ». */
  dated?: true;
}

const isLocal = (place: Place) => MEAL_KINDS.includes(place.kind) && place.themes.includes('localFood');
const LOCAL: Rule = { also: isLocal };
const ASIAN: Rule = { cuisines: ['asian', 'japanese', 'chinese', 'thai', 'vietnamese', 'korean'] };
/** Ce qui se fait : ni un repas, ni une course. */
const OUTINGS: Rule = { also: ({ kind }) => !EATING_KINDS.includes(kind) && !isDailyKind(kind) && !isShopKind(kind) };
const BARS: Rule = { kinds: ['bar'] };
const CAFES: Rule = { kinds: ['cafe'] };
/** Une sortie où l'on est en général à l'abri (d'après le genre : jamais dit d'un lieu précis). */
const isSheltered = ({ kind }: Place) => kind === 'museum' || kind === 'church' || (INDOOR_KINDS.includes(kind) && kind !== 'gym' && !isShopKind(kind));

const IDEAS: readonly Idea[] = [
  // --- Régimes : seulement les étiquettes d'OpenStreetMap ---------------------
  { words: 'végétarien, végétarienne, végé, veggie, sans viande', diets: ['vegetarian'], note: 'diet' },
  { words: 'végan, végane, vegan, végétalien, végétalienne', diets: ['vegan'], note: 'diet' },
  { words: 'sans gluten, gluten, cœliaque', diets: ['glutenFree'], note: 'diet' },
  { words: 'sans lactose, lactose', diets: ['lactoseFree'], note: 'diet' },
  { words: 'halal', diets: ['halal'], note: 'diet' },
  { words: 'casher, kasher, cacher, kosher', diets: ['kosher'], note: 'diet' },
  { words: 'allergie, allergique, intolérant, intolérante, intolérance', diets: ['glutenFree', 'lactoseFree'], note: 'allergy' },

  // --- Cuisines ------------------------------------------------------------------
  { words: 'fondue, raclette, tartiflette, fromage, reblochon, croziflette', cuisines: ['fondue'], tops: ['cheese'], near: { cuisines: ['savoyard'], also: isLocal } },
  { words: 'savoyard, savoyarde', cuisines: ['savoyard', 'fondue'], near: LOCAL },
  { words: 'choucroute, tarte flambée, flammekueche, flamm, winstub, alsacien, alsacienne, baeckeoffe', cuisines: ['alsatian'], near: LOCAL },
  { words: 'typique, régional, régionale, terroir, spécialité, traditionnel, traditionnelle, plat du coin, cuisine du coin, cuisine locale', also: isLocal },
  { words: 'bouchon, lyonnais, lyonnaise', cuisines: [], near: LOCAL },
  { words: 'pizza, pizzeria', kinds: ['pizzeria'], cuisines: ['pizza'] },
  { words: 'italien, italienne, pâtes, pasta, lasagne, risotto', cuisines: ['italian'], near: { kinds: ['pizzeria'], cuisines: ['pizza'] } },
  { words: 'burger, hamburger', cuisines: ['burger'] },
  { words: 'kebab, döner', cuisines: ['kebab'], near: { cuisines: ['turkish', 'lebanese'] } },
  { words: 'turc, turque', cuisines: ['turkish', 'kebab'] },
  { words: 'crêpe, crêperie, galette', cuisines: ['crepe'] },
  { words: 'sandwich, panini, bagel, snack, sur le pouce, fast food, à emporter, street food, manger vite', kinds: ['streetFood'], cuisines: ['sandwich'] },
  { words: 'sushi, japonais, japonaise, ramen, maki, udon, izakaya', cuisines: ['japanese'], near: ASIAN },
  { words: 'chinois, chinoise, dim sum', cuisines: ['chinese'], near: ASIAN },
  { words: 'indien, indienne, curry, naan, pakistanais, pakistanaise', cuisines: ['indian'] },
  { words: 'thaï, thaïlandais, thaïlandaise, pad thaï', cuisines: ['thai'], near: ASIAN },
  { words: 'vietnamien, vietnamienne, pho, bo bun, nem, banh mi', cuisines: ['vietnamese'], near: ASIAN },
  { words: 'coréen, coréenne, bibimbap', cuisines: ['korean'], near: ASIAN },
  { words: 'asiatique, nouille, wok', ...ASIAN },
  { words: 'libanais, libanaise, oriental, orientale, falafel, mezze, houmous', cuisines: ['lebanese'], near: { cuisines: ['maghreb', 'turkish'] } },
  { words: 'couscous, tajine, marocain, marocaine, algérien, algérienne, tunisien, tunisienne', cuisines: ['maghreb'], near: { cuisines: ['lebanese'] } },
  { words: 'mexicain, mexicaine, burrito, fajitas', cuisines: ['mexican'], near: { cuisines: ['tacos'] } },
  { words: 'tacos', cuisines: ['tacos', 'mexican'] },
  { words: 'grec, grecque, gyros', cuisines: ['greek'] },
  { words: 'tapas, espagnol, espagnole, paella', cuisines: ['spanish'] },
  { words: 'poisson, fruits de mer, huîtres, moules', cuisines: ['fish'] },
  { words: 'viande, grillade, steak, entrecôte, barbecue, bbq', cuisines: ['grill'] },
  { words: 'poulet, rôtisserie', cuisines: ['chicken'] },
  { words: 'brunch, petit déjeuner, petit déj, breakfast', cuisines: ['brunch'], near: CAFES },
  { words: 'thé, salon de thé, goûter', cuisines: ['tea'], near: { ...CAFES, cuisines: ['sweet'] } },
  { words: 'café, coffee shop, cappuccino, expresso', ...CAFES },
  { words: 'gâteau, pâtisserie, dessert, gaufre, donut, cookie, chocolat', cuisines: ['sweet'], near: { cuisines: ['tea', 'crepe', 'iceCream'] } },
  { words: 'glace, glacier, sorbet, gelato, bar à glaces', kinds: ['gelateria'], cuisines: ['iceCream'], tops: ['glacier'] },
  { words: 'bubble tea', cuisines: ['bubbleTea'] },
  { words: 'frites, friterie', cuisines: ['fries'], near: { cuisines: ['burger'] } },
  { words: 'salade, poke, poke bowl, bar à salades, healthy', cuisines: ['salad'] },
  { words: 'africain, africaine, sénégalais, sénégalaise, éthiopien, éthiopienne', cuisines: ['african'] },
  { words: 'créole, antillais, antillaise, réunionnais, réunionnaise', cuisines: ['creole'] },
  { words: 'portugais, portugaise', cuisines: ['portuguese'] },
  { words: 'français, française', cuisines: ['french', 'brasserie'], near: LOCAL },
  { words: 'américain, américaine', cuisines: ['american', 'burger'] },
  { words: 'allemand, allemande', cuisines: ['german'], near: { cuisines: ['alsatian'] } },
  { words: 'brasserie, bistrot, bistro', cuisines: ['brasserie'] },
  { words: 'restaurant, resto, restau, manger, déjeuner, dîner, repas', kinds: MEAL_KINDS },
  { words: 'bar, bière, pub, pinte, cocktail, apéro, apéritif, boire, verre', ...BARS },
  { words: 'bar à vin, wine bar', also: (place) => place.kind === 'bar' && / (vin|vins|vino|wine|cave)\b/.test(` ${normalizeSearch(place.name)}`), near: BARS },
  { words: 'vin, vignoble, vigneron, cave, dégustation, œnologie', kinds: ['winery'], near: BARS },
  { words: 'boîte, boîte de nuit, discothèque, night club, danser', tops: ['nightclub'], outside: true, near: BARS },

  // --- Voir, comprendre ------------------------------------------------------------
  { words: 'marché de noël, noël', dated: true, near: { kinds: ['market'] } },
  { words: 'marché, halles, marché couvert', kinds: ['market'], tops: ['market'] },
  { words: 'festival, carnaval, fête, feu d’artifice, événement', dated: true },
  { words: 'match, foot, football, rugby', dated: true },
  { words: 'concert, musique, salle de concert', dated: true, near: { kinds: ['opera', 'theatre', 'artsCentre'] } },
  { words: 'spectacle, humoriste', kinds: ['theatre', 'opera'], dated: true },
  { words: 'théâtre', kinds: ['theatre'], tops: ['theatre'], precise: true, near: { kinds: ['opera', 'artsCentre'] } },
  { words: 'opéra, ballet, danse', kinds: ['opera'], near: { kinds: ['theatre'] } },
  { words: 'cinéma, ciné, film', kinds: ['cinema'] },
  { words: 'musée, expo, exposition, galerie', kinds: ['museum'], tops: ['museum'], precise: true },
  { words: 'art, peinture, sculpture, street art, fresque', themes: ['art'], tops: ['art'] },
  { words: 'monument, visite, visiter, patrimoine', kinds: ['monument', 'museum', 'church'], tops: ['castle', 'ruins', 'unesco', 'sacred', 'tower', 'bridge'] },
  { words: 'église', kinds: ['church'], tops: ['sacred'] },
  { words: 'cathédrale, basilique, chapelle, abbaye, monastère', kinds: ['church'], tops: ['sacred'], precise: true },
  { words: 'château, palais, fort, forteresse, citadelle', tops: ['castle'], precise: true, near: { kinds: ['monument'] } },
  { words: 'ruine, romain, romaine, antique, site archéologique', tops: ['ruins'], near: { themes: ['history'] } },
  { words: 'histoire, historique, moyen âge, médiéval, médiévale', themes: ['history'] },
  { words: 'vieille ville, centre historique, quartier, ruelle', kinds: ['neighborhood'], tops: ['village', 'street', 'square'], near: { themes: ['history'] } },
  { words: 'insolite, original, bizarre, secret, atypique', also: (place) => place.odd !== undefined, wide: true },
  { words: 'unesco, patrimoine mondial', tops: ['unesco'], near: { kinds: ['monument'] } },
  { words: 'bibliothèque, médiathèque, lire', kinds: ['library'], tops: ['library'] },
  { words: 'centre culturel', kinds: ['artsCentre'] },
  { words: 'visite guidée, guide', kinds: ['guide'], near: { kinds: ['travelAgency'] } },
  { words: 'excursion, safari, agence', kinds: ['travelAgency'], near: { kinds: ['guide', 'experience'] } },

  // --- Dehors ------------------------------------------------------------------------
  { words: 'nature, forêt, plein air, dehors, campagne', themes: ['nature'] },
  { words: 'parc, jardin, pique nique, botanique', kinds: ['park'], tops: ['garden', 'nationalpark'], precise: true },
  { words: 'lac', kinds: ['lake'], tops: ['lake'], near: { kinds: ['swimming', 'beach'] } },
  { words: 'plage, baignade, se baigner, nager', kinds: ['beach', 'swimming'], tops: ['beach'], near: { kinds: ['pool'] } },
  { words: 'piscine', kinds: ['pool'], precise: true, near: { kinds: ['waterPark', 'spa', 'swimming'] } },
  { words: 'cascade', tops: ['waterfall'] },
  { words: 'grotte, gouffre', tops: ['cave'] },
  { words: 'montagne, sommet, alpage', tops: ['mountain', 'glacier'], near: { kinds: ['viewpoint'], tops: ['refuge'] } },
  { words: 'randonnée, rando, balade, promenade, marcher, sentier, trek', tops: ['hike'], near: { themes: ['nature'] } },
  { words: 'point de vue, vue, panorama, belvédère, coucher de soleil', kinds: ['viewpoint'], near: { tops: ['mountain', 'tower'] } },
  { words: 'bateau, croisière, kayak, canoë, paddle, voile, plongée, surf, pédalo, wakeboard, sport nautique', kinds: ['waterSport'], near: { kinds: ['harbor'] } },
  { words: 'zoo, animaux, animal, parc animalier', kinds: ['zoo', 'aquarium'] },
  { words: 'aquarium', kinds: ['aquarium'] },
  { words: 'cheval, chevaux, poney, équitation', kinds: ['horseRiding'] },

  // --- Neige ------------------------------------------------------------------------
  { words: 'luge', kinds: ['sledRun'], tops: ['sledcoaster', 'bobsleigh'], near: { kinds: ['snowPark', 'snowshoe', 'nordicSki', 'sleighRide'] } },
  { words: 'raquettes', kinds: ['snowshoe'], near: { kinds: ['nordicSki', 'skiTour', 'sledRun'] } },
  { words: 'ski, skier, snowboard, piste de ski', kinds: ['nordicSki', 'skiTour', 'skiSchool', 'snowPark', 'skiShop'], tops: ['ski'] },
  { words: 'location de ski, louer des skis', kinds: ['skiShop'], near: { tops: ['sportshop'] } },
  { words: 'magasin de sport, équipement, gants, masque de ski', kinds: ['skiShop'], tops: ['sportshop'] },
  { words: 'forfait, forfait de ski, caisse, billetterie', tops: ['passes'] },
  { words: 'motoneige, scooter des neiges', tops: ['snowmobile'] },
  { words: 'patinoire, patin, patiner, patinage, patin à glace', kinds: ['iceRink', 'iceSkating'] },
  { words: 'traîneau, chien de traîneau, husky', kinds: ['sleighRide'], tops: ['dogsled'], near: { kinds: ['nordicSki', 'snowshoe'] } },
  { words: 'neige, sport d’hiver', kinds: [...SNOW_KINDS, 'snowPark'], tops: ['ski'] },

  // --- S'amuser ----------------------------------------------------------------------
  { words: 'activité, sortie, loisir', ...OUTINGS, wide: true },
  { words: 'jouer, jeu, jeux, s’amuser', themes: ['games'], kinds: ['themePark', 'indoorPlay'] },
  { words: 'bowling', kinds: ['bowling'], near: { kinds: ['arcade', 'miniGolf'] } },
  { words: 'escape game, escape room', kinds: ['escapeGame'], near: { kinds: ['arcade', 'bowling'] } },
  { words: 'arcade, jeu vidéo, laser game', kinds: ['arcade'], near: { kinds: ['bowling', 'escapeGame'] } },
  { words: 'mini golf', kinds: ['miniGolf'] },
  { words: 'trampoline, jeux d’intérieur', kinds: ['indoorPlay'] },
  { words: 'aire de jeux, toboggan, balançoire', kinds: ['playground'], near: { kinds: ['indoorPlay'] } },
  { words: 'parc d’attractions, attraction, manège, montagnes russes, grand huit', kinds: ['themePark'], tops: ['park', 'coaster'], near: { kinds: ['waterPark', 'adventurePark'] } },
  { words: 'parc aquatique, toboggan aquatique', kinds: ['waterPark'], near: { kinds: ['pool'] } },
  { words: 'accrobranche, parc aventure', kinds: ['adventurePark'], near: { kinds: ['zipLine', 'climbing'] } },
  { words: 'tyrolienne', kinds: ['zipLine'], near: { kinds: ['adventurePark'] } },
  { words: 'parapente, deltaplane', kinds: ['paragliding'] },
  { words: 'parachute, chute libre', kinds: ['skydiving'] },
  { words: 'élastique, saut à l’élastique', kinds: ['bungee'] },
  { words: 'escalade, grimper', kinds: ['climbing'], near: { kinds: ['viaFerrata', 'adventurePark'] } },
  { words: 'karting, kart', kinds: ['karting'] },
  { words: 'sensations, sensations fortes, adrénaline', kinds: THRILL_KINDS },
  { words: 'refuge, chalet d’altitude', tops: ['refuge'] },
  { words: 'tennis, padel, squash, badminton', tops: ['racket'] },
  { words: 'casino', tops: ['casino'] },
  { words: 'sport', themes: ['sport', 'fitness'] },
  { words: 'salle de sport, musculation, fitness', kinds: ['gym'] },

  // --- Se détendre, acheter ------------------------------------------------------------
  { words: 'spa, massage, hammam, sauna, jacuzzi, thermes, bien être, détente, se détendre', kinds: ['spa'], tops: ['spa', 'hotspring'], near: { kinds: ['pool'] } },
  { words: 'shopping, boutique, magasin, souvenir, cadeau', kinds: ['shopping', 'themedShop', 'market', 'farmShop'], tops: ['gifts', 'clothes', 'toys', 'jewelry', 'sweets', 'sportshop'] },
  { words: 'boucherie, boucher, charcuterie', tops: ['butcher', 'deli'] },
  { words: 'fromagerie, fromager', tops: ['cheese'], near: { kinds: ['farmShop'], tops: ['deli'] } },
  { words: 'librairie, livre, journal, presse', tops: ['books', 'press'] },
  { words: 'office de tourisme', tops: ['touristoffice'] },
  { words: 'consigne, casier, bagages', tops: ['lockers'] },
  { words: 'producteur, ferme, produit local, produits locaux', kinds: ['farmShop', 'market'], tops: ['cheese', 'deli', 'butcher'] },
  { words: 'pharmacie, médicament', kinds: ['pharmacy'], tops: ['pharmacy'] },
  { words: 'boulangerie, boulanger, pain, croissant, baguette, viennoiserie', kinds: ['bakery'], tops: ['bakery'] },
  { words: 'supermarché, hypermarché, supérette, épicerie, courses, faire les courses', kinds: ['supermarket', 'grocery'], tops: ['supermarket', 'grocery'] },
  { words: 'vétérinaire, véto', kinds: ['vet'], tops: ['veterinary'] },
  { words: 'animalerie, croquettes', kinds: ['petShop'] },
  { words: 'toilettes, toilettes adaptées, toilettes handicapées, toilettes PMR, WC', kinds: ['adaptedToilets'] },
  { words: 'matériel médical, location de fauteuil roulant, louer un fauteuil roulant, réparer un fauteuil roulant, béquilles, déambulateur, orthopédie', kinds: ['medicalShop'] },

  // --- Avec qui, quel temps, quel prix ----------------------------------------------------
  { words: 'fauteuil, fauteuil roulant, pmr, handicap, handicapé, mobilité réduite, accessible, accès handicapé, sans marche, rampe', also: (place) => matchesCompanion(place, 'access'), note: 'access', wide: true },
  { words: 'enfant, famille, en famille', also: (place) => matchesCompanion(place, 'child'), note: 'child', wide: true },
  { words: 'bébé, poussette, table à langer', also: (place) => place.changingTable === true || matchesCompanion(place, 'baby'), note: 'baby', wide: true },
  { words: 'chien, animal de compagnie', also: (place) => matchesCompanion(place, 'pet'), note: 'pet', wide: true },
  { words: 'pluie, pleut, pleuvoir, abri, couvert, couverte, intérieur, mauvais temps, au chaud', also: isSheltered, note: 'indoor', wide: true },
  { words: 'gratuit, gratuite, gratuitement', also: (place) => place.price === 0, near: { kinds: ['park', 'viewpoint', 'market', 'beach'] }, note: 'price', wide: true },
  { words: 'pas cher, petit prix, petit budget, bon marché', also: (place) => place.price !== null && place.price <= 1, note: 'price', wide: true },
  { words: 'soir, ce soir, soirée, nuit, tard, vie nocturne, faire la fête', when: { kinds: ['bar', 'cinema', 'theatre', 'opera', 'bowling', 'escapeGame', 'arcade'] }, note: 'hours', wide: true },
  {
    words: 'ouvert, ouverte, maintenant, aujourd’hui, demain, midi, matin, lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche, week end, férié',
    when: OUTINGS,
    note: 'hours',
    wide: true,
  },

  // --- Ce que BagaGang n'a pas ---------------------------------------------------------------
  { words: 'médecin, docteur, généraliste, sos médecin', tops: ['doctor'], outside: true, emergency: true },
  { words: 'hôpital, urgence, clinique, samu, pompier, police, gendarmerie, commissariat', tops: ['hospital'], outside: true, emergency: true },
  { words: 'opticien, lunettes', tops: ['optician'], outside: true },
  { words: 'dentiste, kiné', outside: true },
  { words: 'distributeur, banque, retrait, liquide', tops: ['bank'], outside: true },
  { words: 'parking, se garer, stationnement', outside: true },
  { words: 'essence, station service, borne de recharge', outside: true },
  { words: 'laverie, pressing', tops: ['laundry'], outside: true },
  { words: 'toilettes, wc', outside: true },
  { words: 'poste, timbre', tops: ['postoffice'], outside: true },
  { words: 'vélo, vtt, trottinette, location de vélo', tops: ['bikeshop', 'bikepark'], outside: true },
  { words: 'coiffeur, coiffeuse, barbier', tops: ['hairdresser'], outside: true },
  { words: 'tabac, cigarette', tops: ['tobacco'], outside: true },
  { words: 'hôtel, logement, dormir, auberge, camping, gîte, chambre d’hôtes', outside: true },
  { words: 'gare, taxi, location de voiture, louer une voiture', outside: true },
];

// ---------------------------------------------------------------------------
// Lire ce qui est tapé
// ---------------------------------------------------------------------------

const ARTICLES = new Set('a au aux c d de des du en et j l la le les m n ou qu s se t un une'.split(' '));
/** « chiens » cherche aussi « chien ». */
const singular = (word: string) => (word.length > 3 ? word.replace(/[sx]$/, '') : word);
const fold = (text: string) => normalizeSearch(text.replace(/œ/gi, 'oe'));
/** Les mots qui comptent ; « la » ou « ou » seuls restent, sinon on ne chercherait rien. */
function tokensOf(text: string): string[] {
  const all = fold(text).split(' ').filter(Boolean);
  const useful = all.filter((word) => !ARTICLES.has(word));
  return (useful.length > 0 ? useful : all).map(singular);
}
/** Mots de liaison, laissés de côté s'il en reste d'autres : ils ne disent rien du lieu. */
const SOFT = new Set(
  tokensOf(
    'ai aller alentour autour avec beau belle besoin bien bon bonne ce cet cette cherche chercher chez chose coin côté dans elle endroit envie est faire fait grand grande ici idée il je joli jolie lieu ma meilleur meilleure mes moi mon nos notre nous on par petit petite peut peux plus pour près proche proximité quand que quel quelle quelque qui quoi si sur sympa tout toute tous trouve trouver très vers veux voir voudrais y',
  ),
);

/** Toutes les façons de dire une idée, prêtes à être comparées. */
const PHRASES: readonly { phrase: string; idea: Idea }[] = IDEAS.flatMap((idea) => idea.words.split(',').map((words) => ({ phrase: tokensOf(words).join(' '), idea })));
const IDEAS_OF = new Map<string, Idea[]>();
for (const { phrase, idea } of PHRASES) IDEAS_OF.set(phrase, [...(IDEAS_OF.get(phrase) ?? []), idea]);
const LONGEST = Math.max(...PHRASES.map(({ phrase }) => phrase.split(' ').length));

/** Un mot tapé (ou plusieurs qui vont ensemble) et les idées qu'il désigne ; `partial` : le mot n'est pas fini d'être écrit. */
interface Group {
  tokens: string[];
  ideas: readonly Idea[];
  partial: boolean;
}

function groupsOf(tokens: readonly string[]): Group[] {
  const groups: Group[] = [];
  let at = 0;
  const take = (length: number, ideas: readonly Idea[], partial = false) => {
    groups.push({ tokens: tokens.slice(at, at + length), ideas, partial });
    at += length;
  };
  /** Ce qui reste est le début d'une façon de dire (« parc d'attr… »). */
  const started = (length: number) => {
    const rest = tokens.slice(at).join(' ');
    if (tokens.length - at !== length || rest.length < 3) return [];
    return [...new Set(PHRASES.filter(({ phrase }) => phrase.startsWith(rest)).map(({ idea }) => idea))];
  };
  while (at < tokens.length) {
    const left = tokens.length - at;
    const known = Array.from({ length: Math.min(LONGEST, left) }, (_, index) => Math.min(LONGEST, left) - index).find((length) => IDEAS_OF.has(tokens.slice(at, at + length).join(' '))) ?? 0;
    const begun = left > 1 && known < 2 ? started(left) : [];
    if (begun.length > 0) take(left, begun, true);
    else if (known > 0) take(known, IDEAS_OF.get(tokens.slice(at, at + known).join(' ')) ?? []);
    else {
      const ideas = started(1);
      take(1, ideas, ideas.length > 0);
    }
  }
  return groups;
}

const isWhen = (group: Group) => group.ideas.length > 0 && group.ideas.every((idea) => idea.when);

// ---------------------------------------------------------------------------
// Répondre
// ---------------------------------------------------------------------------

export interface SearchAnswer {
  /** Les lieux qui répondent, les meilleurs d'abord. */
  found: RankedPlace[];
  /** « Dans le même esprit », quand il y a peu de vraies réponses. */
  near: RankedPlace[];
  note: SearchNote | null;
  /** Mots laissés de côté pour trouver quelque chose : on le dit. */
  ignored: string;
  /** BagaGang n'a pas cette liste (médecin, distributeur…). */
  outside: boolean;
  emergency: boolean;
  /** Ce qui a une date (marché de Noël, concert). */
  dated: boolean;
}

const EMPTY: SearchAnswer = { found: [], near: [], note: null, ignored: '', outside: false, emergency: false, dated: false };
/** En dessous, on ajoute « Dans le même esprit ». */
const FEW = 4;

function follows(rule: Rule, place: Place): boolean {
  return (
    (rule.kinds?.includes(place.kind) ?? false) ||
    (place.topKind !== undefined && (rule.tops?.includes(place.topKind) ?? false)) ||
    (rule.themes?.some((theme) => place.themes.includes(theme)) ?? false) ||
    (rule.cuisines?.some((cuisine) => place.cuisines?.includes(cuisine)) ?? false) ||
    (rule.diets?.some((diet) => place.diets?.includes(diet)) ?? false) ||
    (rule.also?.(place) ?? false)
  );
}

/** Un mot de cuisine écrit dans le nom d'un resto vaut l'étiquette (« Aux Mille Fondues ») ; « the » est aussi un mot anglais. */
const saysIt = (idea: Idea, place: Place, named: boolean, tokens: readonly string[]) =>
  named && (idea.cuisines !== undefined || idea.diets !== undefined) && EATING_KINDS.includes(place.kind) && tokens.join(' ') !== 'the';

/** Chaque genre à son tour ; à l'intérieur d'un genre, l'ordre ne change pas. */
function byTurns<T extends { entry: RankedPlace; rank: number }>(list: readonly T[]): T[] {
  const seen = new Map<string, number>();
  return list
    .map((one) => {
      const key = `${one.rank} ${one.entry.place.kind}`;
      const turn = seen.get(key) ?? 0;
      seen.set(key, turn + 1);
      return { one, turn };
    })
    .sort((a, b) => a.one.rank - b.one.rank || a.turn - b.turn)
    .map(({ one }) => one);
}

/** Une réponse : par l'idée (0), par le genre ou la famille (1), par le nom seulement (2), ou aucune. */
type Fit = 0 | 1 | 2 | null;

/**
 * Cherche dans les lieux déjà rangés pour le gang (leur ordre est gardé). `wordsOf` : les mots du genre et des familles à l'écran.
 * `city` : son nom ne trie rien (« fondue Annecy »).
 */
export function searchPlacesHere(ranked: readonly RankedPlace[], text: string, wordsOf: (place: Place) => string, city = ''): SearchAnswer {
  const tokens = tokensOf(text);
  if (tokens.join('').length < 2) return EMPTY;
  const cityWords = new Set(tokensOf(city));
  const all = groupsOf(tokens);
  const useful = all.filter((group) => group.ideas.length > 0 || !(SOFT.has(group.tokens[0]!) || cityWords.has(group.tokens[0]!)));
  const groups = useful.length > 0 ? useful : all;
  // « Que faire ce soir ? » : le moment est la question. « Un restaurant ce soir » : il ne trie rien.
  const onlyWhen = groups.every(isWhen);
  const answers = (idea: Idea, place: Place) => (idea.when ? !onlyWhen || follows(idea.when, place) : follows(idea, place));
  const raw = fold(text);
  // « patinoire » est un genre, pas un nom : une patinoire nommée « Patinoire », à 20 km, ne passe pas devant celle d'à côté.
  const typedWords = tokens.join(' ');
  const category = IDEAS_OF.has(typedWords);

  const places = ranked.map((entry) => {
    const name = ` ${fold(entry.place.name)} ${fold(entry.place.brand ?? '')}`;
    return { entry, name, words: `${name} ${fold(wordsOf(entry.place))}`, about: '' };
  });
  type Known = (typeof places)[number];
  const has = (within: string, words: readonly string[]) => words.every((word) => within.includes(` ${word}`));
  /** Un mot connu s'arrête là : « spa » n'est pas « Space Bloc ». */
  const hasWhole = (within: string, words: readonly string[]) => words.every((word) => ['', 's', 'x'].some((end) => `${within} `.includes(` ${word}${end} `)));

  const fitOf = ({ entry: { place }, name, words, about }: Known, { tokens: typed, ideas, partial }: Group): Fit => {
    const says = ideas.length > 0 && !partial ? hasWhole : has;
    const named = says(name, typed);
    if (ideas.some((idea) => answers(idea, place) || saysIt(idea, place, named, typed))) return 0;
    if (!named && (says(words, typed) || (about !== '' && says(about, typed)))) return 1;
    // « Hôtel » : « Pharmacie de l'Hôtel de Ville » n'aide personne ; « Auberge du Lac » ou « hôtel de ville » en entier, si.
    if (named && !partial && ideas.length > 0 && ideas.every((idea) => idea.outside) && !name.startsWith(` ${typed.join(' ')}`) && !(tokens.length > 1 && has(name, tokens))) return null;
    return named ? 2 : null;
  };

  const rankOf = (known: Known, fits: readonly Fit[], used: readonly Group[]): number => {
    const { name } = known;
    // Son nom en entier : c'est lui qu'on cherche (« château d'Annecy »).
    if (category ? raw !== typedWords && name.trim() === raw : name.trim() === raw || (tokens.length > 1 && has(name, tokens))) return 0;
    if (used.some((group) => group.ideas.length === 0 || group.partial)) return name.startsWith(` ${tokens.join(' ')}`) ? 1 : fits.includes(2) ? 2 : 3;
    if (fits.every((fit) => fit === 0)) return used.some((group) => group.ideas.some((idea) => idea.precise) && !has(name, group.tokens)) ? 2 : 1;
    // Le mot n'est que dans le nom : un centre culturel « La Boulangerie » passe après les boulangeries.
    return fits.includes(2) ? 5 : 4;
  };

  const attempt = (used: readonly Group[]) => {
    const look = () =>
      places
        .flatMap((known) => {
          const fits = used.map((group) => fitOf(known, group));
          return fits.includes(null) ? [] : [{ entry: known.entry, rank: rankOf(known, fits, used), real: fits.every((fit) => fit === 0) }];
        })
        .sort((a, b) => a.rank - b.rank);
    let found = look();
    // Rien dans les noms ni les genres : les descriptions, en dernier.
    if (found.length === 0) {
      for (const known of places) known.about = ` ${fold(known.entry.place.description)}`;
      found = look();
      for (const known of places) known.about = '';
    }
    if (used.every((group) => group.ideas.some((idea) => idea.wide))) found = byTurns(found);
    const real = found.filter((one) => one.real).length;
    const shown = new Set(found.map((one) => one.entry));
    const near = real >= FEW ? [] : ranked.filter((entry) => !shown.has(entry) && used.every((group) => group.ideas.some((idea) => answers(idea, entry.place) || (idea.near !== undefined && follows(idea.near, entry.place)))));
    return { found: found.map((one) => one.entry), near };
  };

  let used = groups;
  let answer = attempt(used);
  // Un mot de trop vide la liste : on le retire, et on le dit. D'abord un mot que rien ne connaît, sinon le dernier.
  while (answer.found.length + answer.near.length === 0 && used.length > 1 && used.some((group) => group.ideas.length > 0)) {
    const extra = used.find((group) => group.ideas.length === 0) ?? used[used.length - 1];
    used = used.filter((group) => group !== extra);
    answer = attempt(used);
  }
  if (answer.found.length + answer.near.length === 0) used = groups;

  const ideas = (list: readonly Group[]) => list.filter((group) => !group.partial || group.tokens.join('').length > 3).flatMap((group) => group.ideas);
  const dropped = groups.filter((group) => !used.includes(group)).flatMap((group) => group.tokens);
  // Tels qu'ils ont été tapés, accents compris.
  const typed = text.split(/[\s,;.!?'’]+/).filter((word) => dropped.some((one) => tokensOf(word).includes(one)));
  return {
    ...answer,
    note: ideas(used).find((idea) => idea.note)?.note ?? null,
    ignored: typed.join(' '),
    outside: ideas(groups).some((idea) => idea.outside && !answer.found.some(({ place }) => follows(idea, place))),
    emergency: ideas(groups).some((idea) => idea.emergency),
    dated: ideas(groups).some((idea) => idea.dated),
  };
}
