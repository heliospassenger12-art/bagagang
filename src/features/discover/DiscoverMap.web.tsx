import type { DiscoverMapProps } from './discoverMapTypes';
import { DiscoverSchema } from './DiscoverSchema';

/** Jumeau « navigateur » de `DiscoverMap.tsx` : `react-native-maps` n'y est jamais chargé. */
export function DiscoverMap(props: DiscoverMapProps) {
  return <DiscoverSchema {...props} />;
}
