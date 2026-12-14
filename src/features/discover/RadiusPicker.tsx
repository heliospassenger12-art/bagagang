import { RADIUS_CHOICES_KM } from '@/domain/places';
import { t } from '@/i18n';
import { SegmentedControl, type SegmentedOption } from '@/ui';

export interface RadiusPickerProps {
  value: number;
  onChange: (km: number) => void;
  testID?: string;
}

const OPTIONS: SegmentedOption<string>[] = RADIUS_CHOICES_KM.map((km) => ({
  value: String(km),
  label: t('discover.screen.radiusValue', { km }),
}));

/** Choix du rayon : 1, 3, 5 ou 10 km. */
export function RadiusPicker({ value, onChange, testID }: RadiusPickerProps) {
  // Un rayon hors liste (ancienne valeur) s'affiche sur le choix le plus proche.
  const closest = RADIUS_CHOICES_KM.reduce((best, km) => (Math.abs(km - value) < Math.abs(best - value) ? km : best));
  return (
    <SegmentedControl
      options={OPTIONS}
      value={String(closest)}
      onChange={(next) => onChange(Number(next))}
      accessibilityLabel={t('discover.screen.radius')}
      testID={testID}
    />
  );
}
