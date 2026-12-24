/**
 * Éléments du voyage réutilisables par les autres fonctionnalités :
 *
 *   import { CurrentUserChip, IdentitySwitcher, SimulationBanner } from '@/features/trip';
 */
export { CurrentUserChip, type CurrentUserChipProps } from './CurrentUserChip';
export { IdentitySwitcher, type IdentitySwitcherProps } from './IdentitySwitcher';
export { SimulationBanner, type SimulationBannerProps } from './SimulationBanner';
export { TripUnavailable, type TripUnavailableProps } from './TripUnavailable';
export { ImportBookingCard, type ImportBookingCardProps } from './ImportBookingCard';
export { ImportBookingSheet, type ImportBookingSheetProps } from './ImportBookingSheet';
export { saveImport } from './saveImport';
export { MemoriesSwitch, type MemoriesView } from './MemoriesSwitch';
export { ProgramSwitch, type ProgramView } from './ProgramSwitch';
export { PrepReturnFab, useNextPrepStep } from './PrepReturnFab';
export { usePrepReturn } from './prepReturn';
export { PrepNextButton } from './PrepNextButton';
