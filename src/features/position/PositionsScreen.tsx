import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import type { GeoPoint } from '@/domain/itinerary';
import { mainDestination } from '@/domain/roadTrip';
import type { ID } from '@/domain/types';
import type { EarthCircle, EarthPadding, EarthPin } from '@/earth/protocol';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { EUROPE, frameOfPoints } from '@/features/earth/frames';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { MapButtons } from '@/features/earth/MapButtons';
import { useNow } from '@/features/live/useLiveTransit';
import { goBackOr } from '@/features/planning/planDisplay';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { useMyPosition } from '@/services/livePositions';
import { Button, elevation, IconButton, InfoButton, initialsOf, Text, useBackCloses, useSafeInsets, useTheme } from '@/ui';

import { examplePeople } from './example';
import { PeopleCard } from './PeopleCard';
import { ageText, seenByText, type MapPerson } from './positionDisplay';
import { SeenByLine } from './SeenByLine';
import { ShareSheet } from './ShareSheet';
import { MAP_MS, usePositions } from './usePositions';

const ME = 'moi';
const CLOSE_UP = 16;
/** Une précision moins bonne se voit : un rond à la place d'un point trop sûr de lui. */
const ROUGH_METERS = 60;
const MOST_SCALE = 1.3;

/** « Où est le gang ? » : ceux qui me montrent leur position, et le partage de la mienne. `?share=1` ouvre le partage. */
export function PositionsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <Positions key={ctx.me.id} ctx={ctx} />;
}

function Positions({ ctx }: { ctx: TripContext }) {
  const { share } = useLocalSearchParams<{ share?: string }>();
  const { trip, tripId, me, members, usersById } = ctx;
  const positions = usePositions(ctx, MAP_MS);
  const { seen, mine, now, failing, offline } = positions;
  const [sheet, setSheet] = useState(share === '1');
  const [example, setExample] = useState<MapPerson[] | null>(null);
  const myFix = useMyPosition((state) => state.mine);

  const people = useMemo(
    () => seen.flatMap(({ userId, fix, at }): MapPerson[] => (usersById[userId] ? [{ id: userId, name: usersById[userId].name, color: usersById[userId].color, avatar: usersById[userId].avatar, fix, at }] : [])),
    [seen, usersById],
  );
  const own: MapPerson | null = mine.length > 0 && myFix ? { id: ME, name: t('position.you'), color: me.color, avatar: me.avatar, fix: myFix, at: myFix.at } : null;
  const back = () => goBackOr(`/trip/${tripId}`);
  useBackCloses(!!example, () => setExample(null));

  if (example) return <ExampleStage people={example} destination={trip.destination} onBack={() => setExample(null)} />;
  const caption = offline
    ? t('position.caption.offline')
    : people.length > 0
      ? tn('position.caption.seen', people.length)
      : t(mine.length > 0 ? 'position.caption.mine' : 'position.caption.nobody');
  const seenBy = seenByText(positions, members.filter(({ id }) => id !== me.id));
  return (
    <Stage
      people={people}
      own={own}
      now={now}
      destination={trip.destination}
      title={t('position.title')}
      caption={caption}
      onBack={back}
      action={<Button title={t(mine.length > 0 ? 'position.share.ongoing' : 'position.share.short')} accessibilityLabel={t(mine.length > 0 ? 'position.share.active' : 'position.share.action')} icon="location" size="sm" variant={mine.length > 0 ? 'accent' : 'tonal'} onPress={() => setSheet(true)} testID="position-share" />}
      seenBy={seenBy ? <SeenByLine {...seenBy} /> : null}
      empty={
        <EmptyCard failing={failing || offline} sharing={mine.length > 0} seenBy={seenBy ? <SeenByLine {...seenBy} /> : null} onShare={() => setSheet(true)} onExample={() => setExample(examplePeople(trip.destination, members.map(({ name }) => name), Date.now()))} />
      }>
      <ShareSheet ctx={ctx} positions={positions} visible={sheet} onClose={() => setSheet(false)} />
    </Stage>
  );
}

function ExampleStage({ people, destination, onBack }: { people: MapPerson[]; destination: string; onBack: () => void }) {
  const now = useNow(30_000, true);
  return <Stage people={people} own={null} now={now} destination={destination} title={t('position.example.badge')} caption={t('position.caption.example')} onBack={onBack} backLabel={t('position.example.back')} invented />;
}

function EmptyCard({ failing, sharing, seenBy, onShare, onExample }: { failing: boolean; sharing: boolean; seenBy: React.ReactNode; onShare: () => void; onExample: () => void }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const lines = [t('position.infoChoice'), t('position.infoOpen'), t('position.infoSecret'), t('position.infoEnd')];
  return (
    <View style={[elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, gap: spacing.md }]} testID="position-empty">
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={styles.flex}>
          <Text variant="headline" accessibilityRole="header">
            {t('position.empty.title')}
          </Text>
          <Text variant="subhead" tone="secondary">
            {t(failing ? 'position.failing' : 'position.empty.text')}
          </Text>
        </View>
        <InfoButton title={t('position.infoTitle')} lines={lines} testID="position-info" />
      </View>
      {seenBy}
      {sharing ? null : <Button title={t('position.share.action')} icon="location" variant="accent" size="lg" fullWidth onPress={onShare} testID="position-start" />}
      <Button title={t('position.example.action')} icon="eye-outline" variant="ghost" fullWidth onPress={onExample} testID="position-example" />
    </View>
  );
}

interface StageProps {
  people: readonly MapPerson[];
  own: MapPerson | null;
  now: number;
  destination: string;
  title: string;
  caption: string;
  onBack: () => void;
  backLabel?: string;
  action?: React.ReactNode;
  /** Qui voit où je suis. */
  seenBy?: React.ReactNode;
  empty?: React.ReactNode;
  invented?: boolean;
  children?: React.ReactNode;
}

/** La Terre en 3D, chacun à sa dernière position, et la liste en bas. */
function Stage({ people, own, now, destination, title, caption, onBack, backLabel, action, seenBy, empty, invented = false, children }: StageProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const insets = useSafeInsets();
  const map = useRef<EarthMapHandle>(null);
  const [topHeight, setTopHeight] = useState(insets.top + 64);
  const [cardHeight, setCardHeight] = useState(220);
  const [selected, setSelected] = useState<ID | null>(null);

  const everyone = useMemo(() => (own ? [...people, own] : people), [people, own]);
  const pins = useMemo<EarthPin[]>(
    () =>
      everyone.map(({ id, name, color, fix, at }) => ({
        id, lon: fix.longitude, lat: fix.latitude, color, text: initialsOf(name), label: id === ME ? name : `${name} · ${ageText(at, now)}`, weight: id === ME ? 0 : 1, range: 'always',
      })),
    [everyone, now],
  );
  const circles = useMemo<EarthCircle[]>(
    () =>
      everyone.flatMap(({ color, fix }) =>
        fix.accuracy !== null && fix.accuracy > ROUGH_METERS ? [{ lon: fix.longitude, lat: fix.latitude, radiusKm: fix.accuracy / 1000, color }] : [],
      ),
    [everyone],
  );
  // On recadre quand quelqu'un arrive ou part, pas à chaque pas de chacun.
  const who = everyone.map(({ id }) => id).sort().join();
  const frameNow = (): ReturnType<typeof frameOfPoints> => frameOfPoints(everyone.map(({ fix }): GeoPoint => fix), { maxZoom: CLOSE_UP });
  const [framed, setFramed] = useState(() => ({ who, frame: frameNow() }));
  if (framed.who !== who) setFramed({ who, frame: frameNow() });
  const [initial] = useState(() => {
    const point = knownStopPoint(mainDestination(destination));
    return point ? { lon: point.longitude, lat: point.latitude, zoom: 11 } : EUROPE;
  });
  const padding = useMemo<EarthPadding>(() => ({ top: topHeight, right: 0, bottom: cardHeight + spacing.md + insets.bottom, left: 0 }), [topHeight, cardHeight, spacing.md, insets.bottom]);

  const pick = (id: ID) => {
    const person = everyone.find((one) => one.id === id);
    if (!person) return;
    haptics.selection();
    setSelected(id);
    map.current?.fly({ lon: person.fix.longitude, lat: person.fix.latitude, zoom: CLOSE_UP }, { ms: 900 });
  };
  const showAll = () => {
    setSelected(null);
    const frame = frameNow();
    if (frame) map.current?.fit(frame, 900);
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} testID="position-stage">
      <View style={StyleSheet.absoluteFill}>
        <MapBoundary fallback={null} onError={() => {}}>
          <EarthMap
            key={framed.who ? 'gang' : 'vide'}
            ref={map}
            initial={initial}
            frame={framed.frame}
            poster="plain"
            padding={padding}
            pins={pins}
            circles={circles}
            selectedId={selected}
            clusterRadius={0}
            lean={false}
            decor={false}
            onPin={pick}
            fallback={null}
            style={styles.fill}
            testID="position-map"
          />
        </MapBoundary>
      </View>
      {everyone.length > 0 ? (
        <View style={[styles.floating, { right: spacing.md, top: topHeight + spacing.xs }]} pointerEvents="box-none">
          <MapButtons buttons={[{ icon: 'people-outline', label: t('position.all'), onPress: showAll, testID: 'position-all' }]} />
        </View>
      ) : null}
      <View style={[styles.floating, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]} onLayout={(event) => setCardHeight(Math.round(event.nativeEvent.layout.height))} pointerEvents="box-none">
        {people.length > 0 ? <PeopleCard people={people} mine={own?.fix ?? null} now={now} selectedId={selected} onPick={pick} invented={invented} header={seenBy} /> : empty}
      </View>
      <View
        style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingBottom: spacing.xs, paddingHorizontal: spacing.lg, gap: spacing.sm }]}
        onLayout={(event) => setTopHeight(Math.round(event.nativeEvent.layout.height))}
        pointerEvents="box-none">
        <IconButton
          icon={invented ? 'close' : 'chevron-back'}
          size="lg"
          onPress={onBack}
          accessibilityLabel={backLabel ?? t('common.back')}
          style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
          testID="position-back"
        />
        <View style={[styles.pill, elevation(theme, 'md'), { gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.xl, paddingLeft: spacing.lg, paddingRight: spacing.sm }]}>
          <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${caption}`}>
            <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE}>
              {title}
            </Text>
            <Text variant="caption" weight="medium" tone="secondary" numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE}>
              {caption}
            </Text>
          </View>
          {action}
        </View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  floating: { position: 'absolute' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  pill: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
});
