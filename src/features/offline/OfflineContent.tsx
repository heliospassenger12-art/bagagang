import { View } from 'react-native';

import { type TripContext } from '@/data/hooks';
import { useIsTripOnline } from '@/data/syncState';
import { goBackOr } from '@/features/planning/planDisplay';
import { CurrentUserChip } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Card, Divider, MoreOptions, Screen, ScreenHeader, SectionHeader, useTheme, useToast } from '@/ui';

import { BookletCard } from './BookletCard';
import { MissingFilesCard } from './MissingFilesCard';
import { NeedsNetworkCard } from './NeedsNetworkCard';
import { NetworkStatusRow } from './NetworkStatusRow';
import { OfflineCategoryRow } from './OfflineCategoryRow';
import { OfflineHeroCard } from './OfflineHeroCard';
import { OnlineCopyCard } from './OnlineCopyCard';
import { useOfflineCheck } from './useOfflineCheck';

export interface OfflineContentProps {
  ctx: TripContext;
}

/** Durée minimale d'un contrôle demandé à la main : laisse voir l'animation. */
const MIN_CHECK_MS = 700;

/**
 * Contenu de l'écran « Hors ligne » pour une identité donnée (l'écran le recrée quand on change
 * d'identité : le rapport d'une personne ne doit jamais rester affiché pour une autre).
 */
export function OfflineContent({ ctx }: OfflineContentProps) {
  const { tripId, trip, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const here = !useIsTripOnline(tripId);
  const { check, busy, failed, run } = useOfflineCheck(tripId, me.id);

  const checkNow = async () => {
    if (busy) return;
    haptics.light();
    const report = await run(MIN_CHECK_MS);
    if (!report) return;
    if (report.complete) {
      haptics.success();
      toast.show(t('offline.check.done'), { tone: 'success', icon: 'cloud-done-outline' });
    } else {
      haptics.warning();
      toast.show(tn('offline.check.doneMissing', report.missing.length), { icon: 'alert-circle-outline' });
    }
  };

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="offline"
          title={t('offline.title')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={<CurrentUserChip />}
        />
      }
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      testID="offline-screen">
      <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
        <NetworkStatusRow />
        <OfflineHeroCard
          check={check}
          busy={busy}
          failed={failed}
          viewerNote={t('offline.hero.viewerMe')}
          onCheck={() => void checkNow()}
        />
        {check ? <MissingFilesCard files={check.missing} /> : null}
        {/* Une seule copie, sur cet appareil : cela se dit ici, pas dans un volet. */}
        {here ? <OnlineCopyCard tripId={tripId} /> : null}
      </View>

      {check ? (
        <>
          <SectionHeader title={t('offline.categories.title')} />
          <Card padding="none" testID="offline-categories">
            {check.categories.map((category, index) => (
              <View key={category.id}>
                {index > 0 ? <Divider inset={spacing.lg + 36 + spacing.md} /> : null}
                <OfflineCategoryRow category={category} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <View style={{ marginTop: spacing.xl }}>
        <BookletCard tripId={tripId} viewerId={me.id} />
      </View>

      {/* Ce qui demande du réseau : rangé, ouvert seulement si on veut en savoir plus. */}
      <View style={{ marginTop: spacing.xl }}>
        <MoreOptions title={t('offline.needsNetwork.more')} summary={t('offline.needsNetwork.title')} testID="offline-more-info">
          <View style={{ gap: spacing.md }}>
            <NeedsNetworkCard />
            {here ? null : <OnlineCopyCard tripId={tripId} />}
          </View>
        </MoreOptions>
      </View>
    </Screen>
  );
}
