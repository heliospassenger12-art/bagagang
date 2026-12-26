import { router, useLocalSearchParams } from 'expo-router';

import { liveNetworkById, liveNetworkOfCity } from '@/data/transport/liveNetworks';

import { LiveScreen } from './LiveScreen';
import { NoLiveScreen } from './NoLiveScreen';

/** « /live/bordeaux » : une ville en direct, sans voyage (depuis le globe, ou par un lien). */
export function NetworkLiveScreen() {
  const { network: asked } = useLocalSearchParams<{ network?: string }>();
  const name = typeof asked === 'string' ? asked : '';
  const network = liveNetworkById(name) ?? liveNetworkOfCity(name);
  if (!network) return <NoLiveScreen onPick={(id) => router.replace(`/live/${id}`)} />;
  return <LiveScreen key={network.id} network={network} />;
}
