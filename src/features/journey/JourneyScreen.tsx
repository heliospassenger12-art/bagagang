import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import type { Journey } from '@/domain/journey';
import type { ID } from '@/domain/types';
import { sunAt } from '@/earth/sun';
import { useNow, useWatching } from '@/features/live/useLiveTransit';
import { goBackOr } from '@/features/planning/planDisplay';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { Button, InfoButton, Screen, ScreenHeader, SectionHeader, Sheet, Text, useBackCloses, useTheme } from '@/ui';

import { exampleOf, type Example } from './example';
import { filmOf } from './film';
import { MyRideActions } from './MyRideActions';
import { MyRides } from './MyRides';
import { readPreview } from './previewStore';
import { RideStage } from './RideStage';
import { SkyScene } from './SkyScene';
import { sameStage, stageRides, type StageRide } from './stageRide';
import { useJourneys, useSkies, type Journeys } from './useJourneys';

/**
 * « Qui est en route ? » : les trajets que chacun a choisi de montrer, en 3D. `?ride=` ouvre l'un d'eux (son message du
 * chat), `?preview=1` montre le mien avant que le gang le voie.
 */
export function JourneyScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <Rides key={ctx.me.id} ctx={ctx} />;
}

function Rides({ ctx }: { ctx: TripContext }) {
  const { preview } = useLocalSearchParams<{ preview?: string }>();
  const [mine] = useState(() => (preview === '1' ? readPreview() : null));
  const [example, setExample] = useState<Example | null>(null);
  const live = useJourneys(ctx);
  useBackCloses(!!example, () => setExample(null));
  if (mine) return <PreviewRide ctx={ctx} journey={mine} />;
  if (example) return <ExampleRides example={example} onBack={() => setExample(null)} />;
  if (live.rides.length === 0) return <NobodyYet ctx={ctx} now={live.now} onExample={() => setExample(exampleOf(Date.now(), ctx.members.map(({ name }) => name)))} />;
  return <LiveRides ctx={ctx} live={live} />;
}

const leave = (tripId: ID) => goBackOr(`/trip/${tripId}`);

/** Le gang, à l'heure qu'il est. */
function LiveRides({ ctx, live: { rides, now } }: { ctx: TripContext; live: Journeys }) {
  const { tripId, me, usersById } = ctx;
  const { ride } = useLocalSearchParams<{ ride?: string }>();
  const { watching } = useWatching();
  const [open, setOpen] = useState(false);
  const [next, setNext] = useState<(() => void) | null>(null);
  // Toutes les trente secondes l'heure avance, mais les trajets restent les mêmes : la carte n'a rien à refaire.
  const fresh = useMemo(() => stageRides(rides, usersById, me), [rides, usersById, me]);
  const [kept, setKept] = useState(fresh);
  const same = sameStage(kept, fresh);
  if (!same) setKept(fresh);
  const shown = same ? kept : fresh;
  const skies = useSkies(shown, now, watching);
  return (
    <RideStage
      kind="live"
      rides={shown}
      skies={skies}
      realNow={now}
      opens={ride ?? null}
      filmFor={(one) => (one ? filmOf(one.journey) : [])}
      onBack={() => leave(tripId)}
      onMine={() => setOpen(true)}
      actionsFor={(one) => (one.mine ? <MyRideActions mine={one.mine} tripId={tripId} meId={me.id} now={now} /> : null)}>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        onClosed={() => {
          next?.();
          setNext(null);
        }}
        title={t('journey.mine.title')}
        scroll
        testID="journey-mine-sheet">
        <MyRides
          ctx={ctx}
          now={now}
          onLeave={(go) => {
            setNext(() => go);
            setOpen(false);
          }}
        />
      </Sheet>
    </RideStage>
  );
}

/** Cinq amis inventés, cinq véhicules : pour voir ce que cela donne. Rien n'est gardé ni envoyé. */
function ExampleRides({ example, onBack }: { example: Example; onBack: () => void }) {
  const now = useNow(60_000, false);
  const rides = useMemo(
    () => example.rides.map(({ id, name, color, journey }): StageRide => ({ id, journey, names: name, people: [{ id, name, color }], color, mine: null, messageIds: [] })),
    [example],
  );
  const skies = useMemo(() => new Map(example.rides.map(({ id, skies: list }) => [id, list])), [example]);
  const filmFor = (ride: StageRide | null) => example.rides.find(({ id }) => id === ride?.id)?.film ?? [example.together];
  return <RideStage kind="example" rides={rides} skies={skies} realNow={now} opens={rides[0]?.id ?? null} filmFor={filmFor} onBack={onBack} />;
}

/** Mon trajet tel que le gang le verra, joué en accéléré avant de le montrer. */
function PreviewRide({ ctx: { tripId, me }, journey }: { ctx: TripContext; journey: Journey }) {
  const { watching } = useWatching();
  const now = useNow(60_000, watching);
  const rides = useMemo((): StageRide[] => {
    const { id, name, color } = me;
    return [{ id: 'preview', journey, names: t('journey.you'), people: [{ id, name, color }], color, mine: null, messageIds: [] }];
  }, [me, journey]);
  const skies = useSkies(rides, now, watching);
  return <RideStage kind="preview" rides={rides} skies={skies} realNow={now} opens={null} filmFor={() => filmOf(journey)} onBack={() => leave(tripId)} />;
}

const HERO = 230;

/** Personne ne montre de trajet : ce que fait cet écran, un exemple, et mes billets. La carte 3D n'est pas chargée. */
function NobodyYet({ ctx, now, onExample }: { ctx: TripContext; now: number; onExample: () => void }) {
  const { tripId } = ctx;
  const { radius, spacing } = useTheme();
  // Le ciel de l'exemple, à l'heure qu'il est : l'avion vole de nuit si l'on regarde la nuit.
  const sun = sunAt(6.13, 49.61, now).height;
  const lines = [t('journey.infoChoice'), t('journey.infoPlace'), t('journey.infoShown'), t('journey.infoEnd')];
  return (
    <Screen
      scroll
      header={<ScreenHeader look="route" sticker="paperPlane" title={t('journey.title')} back={() => leave(tripId)} right={<InfoButton title={t('journey.infoTitle')} lines={lines} testID="journey-info" />} />}
      testID="journey-empty">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl }}>
        <View style={[styles.hero, { borderRadius: radius.xl }]}>
          <SkyScene vehicle="plane" sun={sun} height={HERO} />
        </View>
        <View style={{ gap: spacing.sm }}>
          <Text variant="title2" align="center" accessibilityRole="header">
            {t('journey.none.title')}
          </Text>
          <Text variant="body" tone="secondary" align="center">
            {t('journey.none.text')}
          </Text>
        </View>
        <Button title={t('journey.example.action')} icon="play" variant="accent" size="lg" fullWidth haptic="light" onPress={onExample} testID="journey-example" />
        <View>
          <SectionHeader title={t('journey.mine.title')} />
          <MyRides ctx={ctx} now={now} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ hero: { overflow: 'hidden' } });
