/**
 * Boutiques, services et activités d'une station de ski que les autres genres de l'app ne disent pas : magasin de sport, fromagerie,
 * laverie, luge sur rails, chiens de traîneau… Le MÉTIER vient des étiquettes d'OpenStreetMap, jamais du nom. Logique PURE.
 *
 * Deux genres de lieux seulement (`localShop`, `resortFun`) ; le métier, plus précis, est porté par `Place.topKind`.
 */
import type { InterestTheme } from './types';

export const SHOP_TRADES = [
  'sportshop', 'bikeshop', 'supermarket', 'grocery', 'bakery', 'butcher', 'cheese', 'deli', 'greengrocer', 'winestore', 'sweets',
  'gifts', 'toys', 'clothes', 'jewelry', 'beauty', 'hairdresser', 'optician', 'drugstore', 'pharmacy', 'press', 'tobacco', 'books',
  'florist', 'homeshop', 'hardware', 'electronics', 'photo', 'gallery', 'laundry', 'passes', 'touristoffice', 'postoffice', 'bank',
  'doctor', 'hospital', 'veterinary', 'lockers',
] as const;
export type ShopTrade = (typeof SHOP_TRADES)[number];

export const FUN_TRADES = [
  'sledcoaster', 'dogsled', 'snowmobile', 'bobsleigh', 'curling', 'ride', 'sportscentre', 'racket', 'archery', 'skatepark', 'bikepark',
  'fishing', 'nightclub', 'casino', 'refuge',
] as const;
export type FunTrade = (typeof FUN_TRADES)[number];

export type Trade = ShopTrade | FunTrade;
const SHOPS: ReadonlySet<unknown> = new Set(SHOP_TRADES);
const FUN: ReadonlySet<unknown> = new Set(FUN_TRADES);
export const isShopTrade = (value: unknown): value is ShopTrade => SHOPS.has(value);
export const isFunTrade = (value: unknown): value is FunTrade => FUN.has(value);
export const isTrade = (value: unknown): value is Trade => isShopTrade(value) || isFunTrade(value);

/** Goûts d'une activité ; une boutique n'en a aucun : elle ne se glisse jamais parmi les idées. */
export const FUN_TRADE_THEMES: Readonly<Record<FunTrade, readonly InterestTheme[]>> = {
  sledcoaster: ['thrills', 'family'],
  dogsled: ['snow', 'nature'],
  snowmobile: ['snow', 'thrills'],
  bobsleigh: ['snow', 'thrills'],
  curling: ['snow', 'games'],
  ride: ['family', 'games'],
  sportscentre: ['sport', 'family'],
  racket: ['sport'],
  archery: ['sport', 'games'],
  skatepark: ['sport'],
  bikepark: ['sport', 'nature', 'thrills'],
  fishing: ['nature'],
  nightclub: ['nightlife'],
  casino: ['nightlife', 'games'],
  refuge: ['nature', 'viewpoints'],
};

/** Étiquette `shop` → métier. Ce qui ne sert pas en vacances (garage, meubles, pompes funèbres…) n'y est pas. */
const SHOP_TAGS: Readonly<Record<string, ShopTrade>> = {
  sports: 'sportshop', outdoor: 'sportshop', bicycle: 'bikeshop',
  supermarket: 'supermarket', convenience: 'grocery', general: 'grocery', frozen_food: 'grocery',
  bakery: 'bakery', pastry: 'bakery', butcher: 'butcher', seafood: 'deli', cheese: 'cheese', dairy: 'cheese', deli: 'deli', health_food: 'deli', farm: 'deli',
  greengrocer: 'greengrocer', wine: 'winestore', alcohol: 'winestore', beverages: 'winestore',
  confectionery: 'sweets', chocolate: 'sweets', tea: 'sweets', coffee: 'sweets',
  gift: 'gifts', souvenir: 'gifts', craft: 'gifts', pottery: 'gifts', toys: 'toys',
  clothes: 'clothes', shoes: 'clothes', fashion: 'clothes', fashion_accessories: 'clothes', boutique: 'clothes', bag: 'clothes', leather: 'clothes',
  jewelry: 'jewelry', watches: 'jewelry', beauty: 'beauty', cosmetics: 'beauty', perfumery: 'beauty', massage: 'beauty', hairdresser: 'hairdresser',
  optician: 'optician', chemist: 'drugstore', newsagent: 'press', kiosk: 'press', stationery: 'press', tobacco: 'tobacco', books: 'books',
  florist: 'florist', interior_decoration: 'homeshop', houseware: 'homeshop', variety_store: 'homeshop', antiques: 'homeshop',
  hardware: 'hardware', doityourself: 'hardware', electronics: 'electronics', mobile_phone: 'electronics', computer: 'electronics',
  photo: 'photo', camera: 'photo', photography: 'photo', art: 'gallery', laundry: 'laundry', dry_cleaning: 'laundry', ticket: 'passes', ski_pass: 'passes',
};
const AMENITY_TAGS: Readonly<Record<string, Trade>> = {
  pharmacy: 'pharmacy', post_office: 'postoffice', bank: 'bank', doctors: 'doctor', clinic: 'hospital', hospital: 'hospital', veterinary: 'veterinary',
  luggage_locker: 'lockers', nightclub: 'nightclub', casino: 'casino', ski_pass: 'passes',
};
/** Une valeur de l'étiquette `sport`, parmi plusieurs, suffit. */
const SPORT_TAGS: Readonly<Record<string, FunTrade>> = {
  mushing: 'dogsled', dog_sled: 'dogsled', dog_racing: 'dogsled', snowmobile: 'snowmobile', bobsleigh: 'bobsleigh', curling: 'curling', ice_stock: 'curling',
  tennis: 'racket', padel: 'racket', squash: 'racket', badminton: 'racket', archery: 'archery', skateboard: 'skatepark', mtb: 'bikepark', bmx: 'bikepark',
};
const RIDES = ['carousel', 'bumper_car', 'big_wheel', 'kiddie_ride', 'maze', 'swing_carousel', 'train'];
const SLED_COASTERS = ['alpine_coaster', 'summer_toboggan', 'roller_coaster'];
const PRIVATE = ['private', 'no', 'customers', 'members'];

const own = <T>(map: Readonly<Record<string, T>>, key: string | undefined): T | null => (key && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null);

/** Le métier que disent ces étiquettes, ou `null`. Une boutique est une boutique avant tout : « Ski Republic » n'est pas un centre sportif. */
export function tradeOf(tags: Readonly<Record<string, string>>): Trade | null {
  if (tags.shop && tags.shop !== 'no') return own(SHOP_TAGS, tags.shop);
  if (tags.tourism === 'information') return tags.information === 'office' ? 'touristoffice' : null;
  const amenity = own(AMENITY_TAGS, tags.amenity);
  if (amenity) return amenity;
  if (tags.tourism === 'alpine_hut') return 'refuge';
  if (tags.attraction) {
    if (SLED_COASTERS.includes(tags.attraction)) return 'sledcoaster';
    if (RIDES.includes(tags.attraction)) return 'ride';
  }
  if (PRIVATE.includes(tags.access ?? '')) return null;
  for (const sport of (tags.sport ?? '').split(';')) {
    const found = own(SPORT_TAGS, sport.trim());
    if (found) return found;
  }
  if (tags.leisure === 'fishing') return 'fishing';
  return tags.leisure === 'sports_centre' || tags.leisure === 'sports_hall' ? 'sportscentre' : null;
}

/** À l'abri (bon quand il neige) ; le reste est dehors ou l'on ne sait pas. */
export const INDOOR_TRADES: readonly Trade[] = ['nightclub', 'casino', 'curling'];
export const OUTDOOR_TRADES: readonly Trade[] = ['sledcoaster', 'dogsled', 'snowmobile', 'bobsleigh', 'skatepark', 'bikepark', 'fishing', 'refuge', 'archery'];
