/**
 * Ce qu'OpenStreetMap écrit d'un endroit où l'on mange : sa cuisine (`cuisine`) et les régimes qu'il sert (`diet:*`). Logique PURE.
 * Rien n'est jamais deviné d'après le nom ; « limited », « no » et l'absence d'étiquette ne disent rien, on ne dit donc rien.
 */

/** Régimes que l'on peut demander. L'étiquette doit dire « yes » ou « only ». */
export const DIETS = ['vegetarian', 'vegan', 'glutenFree', 'lactoseFree', 'halal', 'kosher'] as const;
export type Diet = (typeof DIETS)[number];

const DIET_TAGS: Readonly<Record<string, Diet>> = {
  'diet:vegetarian': 'vegetarian',
  'diet:vegan': 'vegan',
  'diet:gluten_free': 'glutenFree',
  'diet:lactose_free': 'lactoseFree',
  'diet:dairy_free': 'lactoseFree',
  'diet:halal': 'halal',
  'diet:kosher': 'kosher',
};

export const CUISINES = [
  'pizza', 'italian', 'burger', 'kebab', 'turkish', 'crepe', 'sandwich', 'japanese', 'chinese', 'indian', 'thai', 'vietnamese', 'korean',
  'asian', 'lebanese', 'maghreb', 'tacos', 'mexican', 'greek', 'spanish', 'fish', 'grill', 'chicken', 'fondue', 'savoyard', 'alsatian',
  'brunch', 'tea', 'sweet', 'iceCream', 'bubbleTea', 'fries', 'salad', 'african', 'creole', 'portuguese', 'french', 'american', 'german', 'brasserie',
] as const;
export type Cuisine = (typeof CUISINES)[number];

/** Valeurs de l'étiquette `cuisine` rangées sous chaque cuisine (relevé de la France, 1 400 écritures différentes). */
const CUISINE_VALUES: Readonly<Record<Cuisine, string>> = {
  pizza: 'pizza italian_pizza pizzeria pinsa panuozzo',
  italian: 'italian italian_pizza pasta pâtes pates lasagne ravioli sicilian neapolitan sardinian roman tuscan focaccia piadina',
  burger: 'burger burgers hamburger smash_burger',
  kebab: 'kebab doner döner shawarma',
  turkish: 'turkish turque turc pide',
  crepe: 'crepe crepes crêpe crêpes crèpes creperie galette galettes savory_pancakes',
  sandwich: 'sandwich sandwiches panini pannini bagel hot_dog hotdog wrap croque-monsieur',
  japanese: 'japanese japonais japan sushi ramen udon maki onigiri bento izakaya',
  chinese: 'chinese cantonese sichuan yunnan dim_sum',
  indian: 'indian pakistani pakistanaise pakistanese naan tandoori',
  thai: 'thai',
  vietnamese: 'vietnamese vietnam pho',
  korean: 'korean corean',
  asian: 'asian noodle noodles wok cambodian cambodgien lao indonesian malaysian filipino taiwanese tibetan nepalese nepali mongolian sri_lankan bao dumplings',
  lebanese: 'lebanese libanaise syrian palestinian arab oriental middle_eastern falafel mezze',
  maghreb: 'moroccan couscous tajine tagine tunisian tunisienne algerian algérienne maghrebi north_african berber',
  tacos: 'tacos taco french_tacos',
  mexican: 'mexican tex-mex burrito',
  greek: 'greek grec gyros souvlaki',
  spanish: 'spanish tapas paella catalan',
  fish: 'seafood fish fish_and_chips oyster huîtres poisson mussels moules moules-frites',
  grill: 'steak_house steak grill grillade grillades barbecue bar_and_grill meat beef rotisserie',
  chicken: 'chicken fried_chicken wings',
  fondue: 'fondue raclette tartiflette cheese fromage malakoff',
  savoyard: 'savoyard savoyarde savoie',
  alsatian: 'alsatian alsacien alsacienne winstub choucroute tarte_flambee flammkuchen flammekueche',
  brunch: 'brunch breakfast petit_déjeuner eggs_benedict',
  tea: 'tea teahouse tea_house tea_room salon_de_thé',
  sweet: 'cake pastry patisserie patisseries dessert desserts waffle waffles gaufre gaufres donut chocolate chocolatier cookie cookies churro churros pancake pancakes pie tiramisu',
  iceCream: 'ice_cream gelato glaces frozen_yogurt',
  bubbleTea: 'bubble_tea',
  fries: 'friture fries french_fries frites friterie chips fish_and_chips',
  salad: 'salad salads poke poke_bowl pokebowl bowl bowls healthy health_food hawaiian açaí',
  african: 'african west_african senegalese ivorian cameroonian congolese malian ethiopian eritrean malagasy',
  creole: 'creole créole caribbean antillaise reunionese mauritian haitian jamaican bokit agoulou',
  portuguese: 'portuguese',
  french: 'french française',
  american: 'american diner',
  german: 'german bavarian schnitzel currywurst',
  brasserie: 'brasserie bistro bistronomique bistronomie',
};

const CUISINES_OF_VALUE = new Map<string, Cuisine[]>();
for (const cuisine of CUISINES) for (const value of CUISINE_VALUES[cuisine].split(' ')) CUISINES_OF_VALUE.set(value, [...(CUISINES_OF_VALUE.get(value) ?? []), cuisine]);

/** Au-delà de quatre, la carte liste tout ce qu'elle sert : on garde les premières. */
const MOST = 4;

export interface Food {
  cuisines?: Cuisine[];
  diets?: Diet[];
}

/** Cuisine et régimes écrits dans les étiquettes ; vide si elles n'en disent rien. */
export function foodOf(tags: Readonly<Record<string, string>>): Food {
  const values = (tags.cuisine ?? '').toLowerCase().split(/[;,]/).map((one) => one.trim().replace(/ /g, '_')).filter(Boolean);
  const cuisines = [...new Set(values.flatMap((value) => CUISINES_OF_VALUE.get(value) ?? []))].slice(0, MOST);
  const served = new Set<Diet>();
  for (const [tag, diet] of Object.entries(DIET_TAGS)) if (tags[tag] === 'yes' || tags[tag] === 'only') served.add(diet);
  if (values.includes('vegetarian') || values.includes('végétarien')) served.add('vegetarian');
  if (values.includes('vegan')) served.add('vegan');
  // Un plat végan est végétarien : c'est la définition, pas une supposition.
  if (served.has('vegan')) served.add('vegetarian');
  const diets = DIETS.filter((diet) => served.has(diet));
  return { ...(cuisines.length > 0 ? { cuisines } : null), ...(diets.length > 0 ? { diets } : null) };
}

/**
 * Un signe par cuisine et par régime, ajouté après les lettres des goûts dans une ligne du catalogue (`encodeCatalogPlace`) : jamais une
 * minuscule, ce sont les goûts. Le code ne change JAMAIS : des téléphones et les fichiers du site gardent ces signes.
 */
const CODES: Readonly<Record<Cuisine | Diet, string>> = {
  pizza: 'P', italian: 'I', burger: 'B', kebab: 'K', turkish: 'T', crepe: 'C', sandwich: 'S', japanese: 'J', chinese: 'H', indian: 'N', thai: 'D',
  vietnamese: 'V', korean: 'Q', asian: 'A', lebanese: 'L', maghreb: 'M', tacos: 'O', mexican: 'X', greek: 'G', spanish: 'E', fish: 'F', grill: 'R',
  chicken: 'W', fondue: 'Z', savoyard: 'Y', alsatian: 'U', brunch: '1', tea: '2', sweet: '3', iceCream: '4', bubbleTea: '5', fries: '6', salad: '7',
  african: '8', creole: '9', portuguese: '0', french: '.', american: '$', german: '^', brasserie: '_',
  vegetarian: '+', vegan: '*', glutenFree: '=', lactoseFree: '~', halal: '!', kosher: '#',
};
const CUISINE_OF_CODE = new Map(CUISINES.map((one) => [CODES[one], one]));
const DIET_OF_CODE = new Map(DIETS.map((one) => [CODES[one], one]));

export function encodeFood({ cuisines = [], diets = [] }: Food): string {
  return [...cuisines, ...diets].map((one) => CODES[one]).join('');
}

/** Relit les signes d'une ligne ; les lettres des goûts et les signes inconnus sont laissés. */
export function decodeFood(codes: string): Food {
  const cuisines = [...codes].flatMap((code) => CUISINE_OF_CODE.get(code) ?? []);
  const diets = [...codes].flatMap((code) => DIET_OF_CODE.get(code) ?? []);
  return { ...(cuisines.length > 0 ? { cuisines } : null), ...(diets.length > 0 ? { diets } : null) };
}

/** Régimes écrits pour au moins un de ces lieux, et pour combien. */
export function dietsIn(places: readonly Food[]): { diet: Diet; count: number }[] {
  return DIETS.map((diet) => ({ diet, count: places.filter((place) => place.diets?.includes(diet)).length })).filter(({ count }) => count > 0);
}

/** Tous les régimes demandés sont écrits pour ce lieu. */
export function servesAll(place: Food, wanted: readonly Diet[]): boolean {
  return wanted.every((diet) => place.diets?.includes(diet) ?? false);
}
