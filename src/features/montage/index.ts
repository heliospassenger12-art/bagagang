/**
 * Éléments des montages réutilisables par les autres fonctionnalités (espace « Souvenirs »…) :
 *
 *   import { MontageMemoryCard, useFinishedMontages, montagePath } from '@/features/montage';
 *
 *   const finished = useFinishedMontages(me.id);   // montages terminés visibles par cette personne
 *   finished.map(({ montage, trip }) => <MontageMemoryCard key={montage.id} montage={montage} trip={trip} />)
 */
export { MontageCard, type MontageCardProps } from './MontageCard';
export { MontageMemoryCard, type MontageMemoryCardProps } from './MontageMemoryCard';
export { MontageStatusChip, type MontageStatusChipProps } from './MontageStatusChip';
export { MontageThumbnail, type MontageThumbnailProps } from './MontageThumbnail';
export { editMontagePath, montagePath, montagePreviewPath, montagesPath, newMontagePath } from './montagePaths';
export { useFinishedMontages, type FinishedMontage } from './useFinishedMontages';
