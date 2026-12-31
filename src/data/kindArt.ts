/**
 * FICHIER GÉNÉRÉ par `docs/activites/installer.py` depuis `docs/activites/scenes.json` : ne pas l'éditer à la main.
 * Dessins BagaGang (faits par IA) des genres d'activité, pour les lieux sans photo. Toujours marqués « Illustration ».
 */
import type { ImageSourcePropType } from 'react-native';

export interface KindDrawing {
  full: ImageSourcePropType;
  mini: ImageSourcePropType;
}

/** Genre de lieu (`PlaceKind`, ou `iceFishing`) → un ou plusieurs dessins. */
export const KIND_ART: Readonly<Partial<Record<string, readonly KindDrawing[]>>> = {
  escapeGame: [
    { full: require('@/assets/images/activites/escapeGame.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/escapeGame-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/escapeGame-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/escapeGame-2-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/escapeGame-3.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/escapeGame-3-mini.webp') as ImageSourcePropType },
  ],
  pizzeria: [
    { full: require('@/assets/images/activites/pizzeria.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/pizzeria-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/pizzeria-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/pizzeria-2-mini.webp') as ImageSourcePropType },
  ],
  climbing: [
    { full: require('@/assets/images/activites/climbing.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/climbing-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/climbing-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/climbing-2-mini.webp') as ImageSourcePropType },
  ],
  restaurant: [
    { full: require('@/assets/images/activites/restaurant.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-2-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-3.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-3-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-4.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-4-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-5.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-5-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-6.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-6-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-7.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-7-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-8.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-8-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-9.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-9-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/restaurant-10.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/restaurant-10-mini.webp') as ImageSourcePropType },
  ],
  monument: [
    { full: require('@/assets/images/activites/monument.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/monument-mini.webp') as ImageSourcePropType },
  ],
  museum: [
    { full: require('@/assets/images/activites/museum.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/museum-mini.webp') as ImageSourcePropType },
  ],
  church: [
    { full: require('@/assets/images/activites/church.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/church-mini.webp') as ImageSourcePropType },
  ],
  park: [
    { full: require('@/assets/images/activites/park.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/park-mini.webp') as ImageSourcePropType },
  ],
  viewpoint: [
    { full: require('@/assets/images/activites/viewpoint.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/viewpoint-mini.webp') as ImageSourcePropType },
  ],
  market: [
    { full: require('@/assets/images/activites/market.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/market-mini.webp') as ImageSourcePropType },
  ],
  streetFood: [
    { full: require('@/assets/images/activites/streetFood.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/streetFood-mini.webp') as ImageSourcePropType },
  ],
  gelateria: [
    { full: require('@/assets/images/activites/gelateria.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/gelateria-mini.webp') as ImageSourcePropType },
  ],
  cafe: [
    { full: require('@/assets/images/activites/cafe.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/cafe-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/cafe-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/cafe-2-mini.webp') as ImageSourcePropType },
  ],
  bar: [
    { full: require('@/assets/images/activites/bar.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/bar-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/bar-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/bar-2-mini.webp') as ImageSourcePropType },
  ],
  neighborhood: [
    { full: require('@/assets/images/activites/neighborhood.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/neighborhood-mini.webp') as ImageSourcePropType },
  ],
  experience: [
    { full: require('@/assets/images/activites/experience.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/experience-mini.webp') as ImageSourcePropType },
  ],
  shopping: [
    { full: require('@/assets/images/activites/shopping.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/shopping-mini.webp') as ImageSourcePropType },
  ],
  beach: [
    { full: require('@/assets/images/activites/beach.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/beach-mini.webp') as ImageSourcePropType },
  ],
  waterSport: [
    { full: require('@/assets/images/activites/waterSport.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/waterSport-mini.webp') as ImageSourcePropType },
  ],
  swimming: [
    { full: require('@/assets/images/activites/swimming.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/swimming-mini.webp') as ImageSourcePropType },
  ],
  harbor: [
    { full: require('@/assets/images/activites/harbor.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/harbor-mini.webp') as ImageSourcePropType },
  ],
  themePark: [
    { full: require('@/assets/images/activites/themePark.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/themePark-mini.webp') as ImageSourcePropType },
  ],
  waterPark: [
    { full: require('@/assets/images/activites/waterPark.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/waterPark-mini.webp') as ImageSourcePropType },
  ],
  zoo: [
    { full: require('@/assets/images/activites/zoo.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/zoo-mini.webp') as ImageSourcePropType },
  ],
  aquarium: [
    { full: require('@/assets/images/activites/aquarium.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/aquarium-mini.webp') as ImageSourcePropType },
  ],
  bowling: [
    { full: require('@/assets/images/activites/bowling.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/bowling-mini.webp') as ImageSourcePropType },
  ],
  miniGolf: [
    { full: require('@/assets/images/activites/miniGolf.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/miniGolf-mini.webp') as ImageSourcePropType },
  ],
  arcade: [
    { full: require('@/assets/images/activites/arcade.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/arcade-mini.webp') as ImageSourcePropType },
  ],
  cinema: [
    { full: require('@/assets/images/activites/cinema.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/cinema-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/cinema-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/cinema-2-mini.webp') as ImageSourcePropType },
  ],
  theatre: [
    { full: require('@/assets/images/activites/theatre.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/theatre-mini.webp') as ImageSourcePropType },
  ],
  opera: [
    { full: require('@/assets/images/activites/opera.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/opera-mini.webp') as ImageSourcePropType },
  ],
  golf: [
    { full: require('@/assets/images/activites/golf.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/golf-mini.webp') as ImageSourcePropType },
  ],
  spa: [
    { full: require('@/assets/images/activites/spa.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/spa-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/spa-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/spa-2-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/spa-3.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/spa-3-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/spa-4.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/spa-4-mini.webp') as ImageSourcePropType },
  ],
  themedShop: [
    { full: require('@/assets/images/activites/themedShop.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/themedShop-mini.webp') as ImageSourcePropType },
  ],
  gym: [
    { full: require('@/assets/images/activites/gym.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/gym-mini.webp') as ImageSourcePropType },
    { full: require('@/assets/images/activites/gym-2.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/gym-2-mini.webp') as ImageSourcePropType },
  ],
  iceRink: [
    { full: require('@/assets/images/activites/iceRink.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/iceRink-mini.webp') as ImageSourcePropType },
  ],
  skiShop: [
    { full: require('@/assets/images/activites/skiShop.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/skiShop-mini.webp') as ImageSourcePropType },
  ],
  skiSchool: [
    { full: require('@/assets/images/activites/skiSchool.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/skiSchool-mini.webp') as ImageSourcePropType },
  ],
  sledRun: [
    { full: require('@/assets/images/activites/sledRun.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sledRun-mini.webp') as ImageSourcePropType },
  ],
  sleighRide: [
    { full: require('@/assets/images/activites/sleighRide.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sleighRide-mini.webp') as ImageSourcePropType },
  ],
  nordicSki: [
    { full: require('@/assets/images/activites/nordicSki.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/nordicSki-mini.webp') as ImageSourcePropType },
  ],
  snowshoe: [
    { full: require('@/assets/images/activites/snowshoe.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/snowshoe-mini.webp') as ImageSourcePropType },
  ],
  skiTour: [
    { full: require('@/assets/images/activites/skiTour.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/skiTour-mini.webp') as ImageSourcePropType },
  ],
  iceSkating: [
    { full: require('@/assets/images/activites/iceSkating.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/iceSkating-mini.webp') as ImageSourcePropType },
  ],
  snowPark: [
    { full: require('@/assets/images/activites/snowPark.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/snowPark-mini.webp') as ImageSourcePropType },
  ],
  zipLine: [
    { full: require('@/assets/images/activites/zipLine.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/zipLine-mini.webp') as ImageSourcePropType },
  ],
  paragliding: [
    { full: require('@/assets/images/activites/paragliding.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/paragliding-mini.webp') as ImageSourcePropType },
  ],
  skydiving: [
    { full: require('@/assets/images/activites/skydiving.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/skydiving-mini.webp') as ImageSourcePropType },
  ],
  bungee: [
    { full: require('@/assets/images/activites/bungee.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/bungee-mini.webp') as ImageSourcePropType },
  ],
  viaFerrata: [
    { full: require('@/assets/images/activites/viaFerrata.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/viaFerrata-mini.webp') as ImageSourcePropType },
  ],
  adventurePark: [
    { full: require('@/assets/images/activites/adventurePark.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/adventurePark-mini.webp') as ImageSourcePropType },
  ],
  karting: [
    { full: require('@/assets/images/activites/karting.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/karting-mini.webp') as ImageSourcePropType },
  ],
  playground: [
    { full: require('@/assets/images/activites/playground.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/playground-mini.webp') as ImageSourcePropType },
  ],
  indoorPlay: [
    { full: require('@/assets/images/activites/indoorPlay.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/indoorPlay-mini.webp') as ImageSourcePropType },
  ],
  dogPark: [
    { full: require('@/assets/images/activites/dogPark.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/dogPark-mini.webp') as ImageSourcePropType },
  ],
  stadium: [
    { full: require('@/assets/images/activites/stadium.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/stadium-mini.webp') as ImageSourcePropType },
  ],
  guide: [
    { full: require('@/assets/images/activites/guide.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/guide-mini.webp') as ImageSourcePropType },
  ],
  travelAgency: [
    { full: require('@/assets/images/activites/travelAgency.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/travelAgency-mini.webp') as ImageSourcePropType },
  ],
  iceFishing: [
    { full: require('@/assets/images/activites/iceFishing.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/iceFishing-mini.webp') as ImageSourcePropType },
  ],
  pool: [
    { full: require('@/assets/images/activites/pool.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/pool-mini.webp') as ImageSourcePropType },
  ],
  library: [
    { full: require('@/assets/images/activites/library.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/library-mini.webp') as ImageSourcePropType },
  ],
  artsCentre: [
    { full: require('@/assets/images/activites/artsCentre.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/artsCentre-mini.webp') as ImageSourcePropType },
  ],
  horseRiding: [
    { full: require('@/assets/images/activites/horseRiding.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/horseRiding-mini.webp') as ImageSourcePropType },
  ],
  winery: [
    { full: require('@/assets/images/activites/winery.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/winery-mini.webp') as ImageSourcePropType },
  ],
  farmShop: [
    { full: require('@/assets/images/activites/farmShop.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/farmShop-mini.webp') as ImageSourcePropType },
  ],
  boatTrip: [
    { full: require('@/assets/images/activites/boatTrip.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/boatTrip-mini.webp') as ImageSourcePropType },
  ],
  safari: [
    { full: require('@/assets/images/activites/safari.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/safari-mini.webp') as ImageSourcePropType },
  ],
  guidedHike: [
    { full: require('@/assets/images/activites/guidedHike.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/guidedHike-mini.webp') as ImageSourcePropType },
  ],
  snowmobile: [
    { full: require('@/assets/images/activites/snowmobile.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/snowmobile-mini.webp') as ImageSourcePropType },
  ],
  sledDogs: [
    { full: require('@/assets/images/activites/sledDogs.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sledDogs-mini.webp') as ImageSourcePropType },
  ],
  dayTrip: [
    { full: require('@/assets/images/activites/dayTrip.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/dayTrip-mini.webp') as ImageSourcePropType },
  ],
  balloon: [
    { full: require('@/assets/images/activites/balloon.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/balloon-mini.webp') as ImageSourcePropType },
  ],
  concert: [
    { full: require('@/assets/images/activites/concert.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/concert-mini.webp') as ImageSourcePropType },
  ],
  popupShop: [
    { full: require('@/assets/images/activites/popupShop.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/popupShop-mini.webp') as ImageSourcePropType },
  ],
  cityRun: [
    { full: require('@/assets/images/activites/cityRun.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/cityRun-mini.webp') as ImageSourcePropType },
  ],
  sportRugby: [
    { full: require('@/assets/images/activites/sportRugby.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportRugby-mini.webp') as ImageSourcePropType },
  ],
  sportBasketball: [
    { full: require('@/assets/images/activites/sportBasketball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportBasketball-mini.webp') as ImageSourcePropType },
  ],
  sportHandball: [
    { full: require('@/assets/images/activites/sportHandball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportHandball-mini.webp') as ImageSourcePropType },
  ],
  sportVolleyball: [
    { full: require('@/assets/images/activites/sportVolleyball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportVolleyball-mini.webp') as ImageSourcePropType },
  ],
  sportIceHockey: [
    { full: require('@/assets/images/activites/sportIceHockey.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportIceHockey-mini.webp') as ImageSourcePropType },
  ],
  sportTennis: [
    { full: require('@/assets/images/activites/sportTennis.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportTennis-mini.webp') as ImageSourcePropType },
  ],
  sportCycling: [
    { full: require('@/assets/images/activites/sportCycling.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportCycling-mini.webp') as ImageSourcePropType },
  ],
  sportMotorsport: [
    { full: require('@/assets/images/activites/sportMotorsport.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportMotorsport-mini.webp') as ImageSourcePropType },
  ],
  sportAthletics: [
    { full: require('@/assets/images/activites/sportAthletics.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportAthletics-mini.webp') as ImageSourcePropType },
  ],
  sportCombat: [
    { full: require('@/assets/images/activites/sportCombat.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportCombat-mini.webp') as ImageSourcePropType },
  ],
  sportHorseRacing: [
    { full: require('@/assets/images/activites/sportHorseRacing.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportHorseRacing-mini.webp') as ImageSourcePropType },
  ],
  sportFieldHockey: [
    { full: require('@/assets/images/activites/sportFieldHockey.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportFieldHockey-mini.webp') as ImageSourcePropType },
  ],
  sportWaterPolo: [
    { full: require('@/assets/images/activites/sportWaterPolo.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportWaterPolo-mini.webp') as ImageSourcePropType },
  ],
  sportSwimming: [
    { full: require('@/assets/images/activites/sportSwimming.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportSwimming-mini.webp') as ImageSourcePropType },
  ],
  sportWinterSports: [
    { full: require('@/assets/images/activites/sportWinterSports.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportWinterSports-mini.webp') as ImageSourcePropType },
  ],
  sportTableTennis: [
    { full: require('@/assets/images/activites/sportTableTennis.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportTableTennis-mini.webp') as ImageSourcePropType },
  ],
  sportBadminton: [
    { full: require('@/assets/images/activites/sportBadminton.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportBadminton-mini.webp') as ImageSourcePropType },
  ],
  sportGolf: [
    { full: require('@/assets/images/activites/sportGolf.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportGolf-mini.webp') as ImageSourcePropType },
  ],
  sportAmericanFootball: [
    { full: require('@/assets/images/activites/sportAmericanFootball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportAmericanFootball-mini.webp') as ImageSourcePropType },
  ],
  sportBaseball: [
    { full: require('@/assets/images/activites/sportBaseball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportBaseball-mini.webp') as ImageSourcePropType },
  ],
  sportCricket: [
    { full: require('@/assets/images/activites/sportCricket.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportCricket-mini.webp') as ImageSourcePropType },
  ],
  sportFloorball: [
    { full: require('@/assets/images/activites/sportFloorball.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportFloorball-mini.webp') as ImageSourcePropType },
  ],
  sportGymnastics: [
    { full: require('@/assets/images/activites/sportGymnastics.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportGymnastics-mini.webp') as ImageSourcePropType },
  ],
  sportDarts: [
    { full: require('@/assets/images/activites/sportDarts.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/sportDarts-mini.webp') as ImageSourcePropType },
  ],
  accessibleTrip: [
    { full: require('@/assets/images/activites/accessibleTrip.webp') as ImageSourcePropType, mini: require('@/assets/images/activites/accessibleTrip-mini.webp') as ImageSourcePropType },
  ],
};
