/**
 * Espace « Souvenirs » : ce que les autres fonctionnalités peuvent utiliser.
 *
 *   import { memoriesPath } from '@/features/memories';
 *
 *   router.push(memoriesPath());                       // tous les voyages
 *   router.push(memoriesPath({ tripId, filter: 'videos' }));
 */
export { memoriesPath, type MemoriesPathOptions } from './memoriesPaths';
