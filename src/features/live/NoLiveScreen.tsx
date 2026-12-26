import { LIVE_NETWORKS } from '@/data/transport/liveNetworks';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

/** Une ville dont le réseau ne donne pas (encore) ses positions : on le dit, sans rien inventer. */
export function NoLiveScreen({ onPick }: { onPick: (networkId: string) => void }) {
  const [first] = LIVE_NETWORKS;
  return (
    <Screen header={<ScreenHeader title={t('live.entryTitle')} back />} testID="live-none">
      <EmptyState
        icon="bus-outline"
        title={t('live.notHere')}
        message={t('live.notHereHint', { cities: LIVE_NETWORKS.map((network) => network.city).join(', ') })}
        actionLabel={t('live.seeCity', { city: first.city })}
        onAction={() => onPick(first.id)}
      />
    </Screen>
  );
}
