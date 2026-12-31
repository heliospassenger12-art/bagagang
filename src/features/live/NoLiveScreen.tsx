import { LIVE_NETWORKS } from '@/data/transport/liveNetworks';
import { PLAN_NETWORKS } from '@/data/transport/planNetworks';
import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

/** Une ville dont l'app ne connaît ni les véhicules ni les lignes : on le dit, sans rien inventer. */
export function NoLiveScreen({ onPick }: { onPick: (networkId: string) => void }) {
  const [first] = LIVE_NETWORKS;
  return (
    <Screen header={<ScreenHeader look="transport" sticker="scooter" title={t('linePlan.title')} back />} testID="live-none">
      <EmptyState
        sticker="scooter"
        title={t('live.notHere')}
        message={t('live.notHereHint', { count: LIVE_NETWORKS.length + PLAN_NETWORKS.length })}
        actionLabel={t('live.seeCity', { city: first.city })}
        onAction={() => onPick(first.id)}
      />
    </Screen>
  );
}
