import { shareDone, type Journey } from '@/domain/journey';

import { rideTimes, VEHICLE_ICONS } from './journeyDisplay';
import { TripLine, type TripLineProps } from './TripLine';

export interface RideLineProps extends Pick<TripLineProps, 'color' | 'onMedia' | 'compact'> {
  journey: Journey;
  now: number;
}

/** Le trajet montré au gang : les deux villes, leurs heures, et le véhicule là où il en est. */
export function RideLine({ journey, now, ...look }: RideLineProps) {
  const { departure, arrival, late } = rideTimes(journey);
  return (
    <TripLine
      from={{ name: journey.from.name, time: departure }}
      to={{ name: journey.to.name, time: arrival }}
      share={shareDone(journey, now)}
      icon={VEHICLE_ICONS[journey.vehicle]}
      late={late}
      {...look}
    />
  );
}
