import { router } from 'expo-router';
import { useRef } from 'react';
import { View, type ScrollViewInstance } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { session } from '@/data/session';
import { t } from '@/i18n';
import { useParty } from '@/services/companions';
import { Button, Screen, ScreenHeader, useTheme } from '@/ui';

import { CompanionCounters } from './CompanionCounters';
import { TravelersStage } from './TravelersStage';
import { TripUnavailable } from './TripUnavailable';

/** « Qui vient ? », rouvert depuis le fil (étape Gang) : le même comptage qu'à la création. */
export function WhoScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <WhoContent key={ctx.me.id} ctx={ctx} />;
}

function WhoContent({ ctx }: { ctx: TripContext }) {
  const { trip, tripId, me } = ctx;
  const { spacing } = useTheme();
  const scroller = useRef<ScrollViewInstance>(null);
  const alone = useParty(trip, me.id).total < 2;
  const done = () => {
    // « Je pars en solo » règle l'étape, comme à la création.
    if (alone) session.setPrepSkipped(tripId, me.id, 'gang', true);
    if (router.canGoBack()) router.back();
    else router.replace(`/trip/${tripId}`);
  };
  return (
    <Screen
      scroll
      scrollRef={scroller}
      keyboardAvoiding
      header={
        // La scène ne défile pas : on voit arriver chacun en touchant « + ».
        <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
          <ScreenHeader look="gang" sticker="crew" title={t('trip.start.whoTitle')} back />
          <TravelersStage ctx={ctx} />
        </View>
      }
      footer={<Button title={t(alone ? 'trip.start.solo' : 'common.done')} variant="accent" size="lg" fullWidth onPress={done} testID="who-done" />}
      testID="who-screen">
      <View style={{ paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <CompanionCounters trip={trip} meId={me.id} scroller={scroller} />
      </View>
    </Screen>
  );
}
