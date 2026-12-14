import type { TravelMode } from '@/domain/itinerary';
import { t } from '@/i18n';
import { SegmentedControl, type SegmentedOption } from '@/ui';

export interface TravelModeControlProps {
  value: TravelMode;
  onChange: (mode: TravelMode) => void;
  testID?: string;
}

/** Choix « À pied / En voiture / Transports » des liens vers Plans et Google Maps. */
export function TravelModeControl({ value, onChange, testID }: TravelModeControlProps) {
  const options: SegmentedOption<TravelMode>[] = [
    { value: 'walking', label: t('itinerary.links.walking'), icon: 'walk-outline' },
    { value: 'driving', label: t('itinerary.links.driving'), icon: 'car-outline' },
    { value: 'transit', label: t('itinerary.links.transit'), icon: 'bus-outline' },
  ];
  return (
    <SegmentedControl
      options={options}
      value={value}
      onChange={onChange}
      accessibilityLabel={t('itinerary.links.modeLabel')}
      testID={testID}
    />
  );
}
