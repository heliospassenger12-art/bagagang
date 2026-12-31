import { RADIUS_CHOICES_KM } from '@/domain/places';
import { t } from '@/i18n';
import { SegmentedControl } from '@/ui';

export interface RadiusPickerProps {
  value: number;
  onChange: (km: number) => void;
  /** Rayons proposés, du plus petit au plus grand ; par défaut 1, 3, 5 ou 10 km. */
  choices?: readonly number[];
  /** Le rayon qui prend toute une région ou tout un pays : « Tout », pas « 249 km ». */
  wholeKm?: number;
  testID?: string;
}

/** Choix du rayon. */
export function RadiusPicker({ value, onChange, choices = RADIUS_CHOICES_KM, wholeKm, testID }: RadiusPickerProps) {
  // Un rayon hors liste (ancienne valeur) s'affiche sur le choix le plus proche.
  const closest = choices.reduce((best, km) => (Math.abs(km - value) < Math.abs(best - value) ? km : best));
  return (
    <SegmentedControl
      options={choices.map((km) => ({ value: String(km), label: km === wholeKm ? t('discover.screen.radiusWhole') : t('discover.screen.radiusValue', { km }) }))}
      value={String(closest)}
      onChange={(next) => onChange(Number(next))}
      accessibilityLabel={t('discover.screen.radius')}
      testID={testID}
    />
  );
}
