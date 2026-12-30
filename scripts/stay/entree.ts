/** Ce que `preparer.mjs` et `lignes.mjs` prennent dans l'app : les mêmes demandes, la même lecture, les mêmes centres. */
export { DESTINATIONS } from '@/data/destinations';
export { INSPIRATION } from '@/data/inspirationThemes';
export { knownStopPoint } from '@/features/roadtrip/routePoints';
export { haversineMeters } from '@/domain/itinerary';
export { FRANCE_CELL, WORLD_CELL, tileBox, siteCell, siteEnough, sitePlaces, siteRounds, siteTiles, inSiteCatalog, layerOf, readSiteIndex, readSiteTile } from '@/domain/siteCatalog';
export { CATALOG_FILTERS, DAILY_FILTERS, DAILY_GROUPS, GUIDE_FILTERS, mergePlaces, VENUE_FILTERS, overpassBlocksQuery, placesFromOverpass, dailyGroupOf } from '@/domain/places';
export { CATALOG_PARTS, catalogBlocks, catalogKey, catalogPoint, encodeCatalogPlace, JOB_MODE } from '@/domain/tripCatalog';
export { encodeFood, foodOf } from '@/domain/foodTags';
export { PACK_DAILY_KM } from '@/domain/stayPack';
export { genericTransportCity, TRANSPORT_CITIES } from '@/data/transport';
export { tripTransportCities } from '@/domain/transport';
export { BUS_MODES, BUS_RADIUS_KM, RAIL_MODES, sanitizeTransitLines, TRANSIT_RADIUS_KM, transitKey, transitLinesFromOverpass, transitLinesQuery } from '@/domain/transitLines';
export { cityRidesQuery, packRides, rideFinder, ridesFromOverpass, trimRides } from '@/domain/rides';
