import { router, useLocalSearchParams } from 'expo-router';

import { cityNetworkById, cityNetworkOf, isLive } from '@/data/transport/planNetworks';

import { LiveScreen } from './LiveScreen';
import { NoLiveScreen } from './NoLiveScreen';
import { PlanScreen } from './PlanScreen';

/** « /live/bordeaux », « /live/lyon » : une ville sans voyage (depuis le globe, ou par un lien). */
export function NetworkLiveScreen() {
  const { network: asked } = useLocalSearchParams<{ network?: string }>();
  const name = typeof asked === 'string' ? asked : '';
  const network = cityNetworkById(name) ?? cityNetworkOf(name);
  if (!network) return <NoLiveScreen onPick={(id) => router.replace(`/live/${id}`)} />;
  return isLive(network) ? <LiveScreen key={network.id} network={network} /> : <PlanScreen key={network.id} network={network} />;
}
