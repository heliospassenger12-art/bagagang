/**
 * Espace « Souvenirs » : ce que les autres fonctionnalités peuvent utiliser.
 *
 *   import { memoriesPath, TripMemoriesLink } from '@/features/memories';
 *
 *   router.push(memoriesPath());                       // tous les voyages
 *   router.push(memoriesPath({ tripId, filter: 'videos' }));
 *   <TripMemoriesLink tripId={tripId} viewerId={me.id} />   // rappel sur l'écran d'un voyage
 */
export { memoriesPath, type MemoriesPathOptions } from './memoriesPaths';
export { TripMemoriesLink, type TripMemoriesLinkProps } from './TripMemoriesLink';
