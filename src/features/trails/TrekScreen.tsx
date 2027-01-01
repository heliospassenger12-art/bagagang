import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { toISODate } from '@/domain/dates';
import { advisedDays, alongStage, HIGH, isRest, planStages, sleepsAt, trekDays, usualSleep, type Sleeping, type Stage, type TrekDetail } from '@/domain/trails';
import type { EarthLine, EarthPin } from '@/earth/protocol';
import { t, tn } from '@/i18n';
import { useTrek } from '@/services/trails';
import { BrandTitle, Button, DateField, elevation, IconButton, roundColor, SectionHeader, SegmentedControl, Text, useTheme } from '@/ui';

import { isFar, kmPlain, kmText, metersText, plain, searchOf, slopeColor, timeText, TRAIL_LOOK, zoneName, type TrailParams } from './trailLook';
import { TrailMap } from './TrailMap';
import { TrailFacts, TrailLinks, TrailPhoto, TrailSights } from './TrailParts';
import { TrailProfile } from './TrailProfile';
import { TrailShell } from './TrailShell';
import { useTrailTrip } from './useTrailTrip';

const LINE = slopeColor(2);
/** Six mois de marche : d'abord deux semaines. */
const FIRST_STAGES = 14;

/** Une grande traversée : ses chiffres, sa carte, et « Préparer cette traversée ». */
export function TrekScreen() {
  const { id = '' } = useLocalSearchParams<TrailParams>();
  const page = useTrek(id);
  const trek = page.data?.trek;
  return (
    <TrailShell kind="trek" title={trek?.name ?? t('trails.kinds.trek')} subtitle={trek ? (trek.loop ? t(trek.back ? 'trails.outAndBack' : 'trails.tour', { from: trek.from }) : t('trails.from', { from: trek.from, to: trek.to })) : undefined} page={page} countries={trek?.countries} testID="trek-screen">
      {page.data ? <Content key={id} detail={page.data} /> : null}
    </TrailShell>
  );
}

function Content({ detail }: { detail: TrekDetail }) {
  const { trek, stops } = detail;
  const { colors, radius, spacing } = useTheme();
  const [sleeping, setSleeping] = useState<Sleeping>(() => usualSleep(stops));
  const range = useMemo(() => trekDays(stops, sleeping), [stops, sleeping]);
  const advised = useMemo(() => advisedDays(stops, sleeping), [stops, sleeping]);
  const [wanted, setWanted] = useState<number | null>(null);
  const [whole, setWhole] = useState(false);
  const [leaving, setLeaving] = useState<Date | null>(null);
  const days = Math.min(range.most, Math.max(range.least, wanted ?? advised));
  const stages = useMemo(() => planStages(stops, days, sleeping), [stops, days, sleeping]);
  const rests = stages?.filter(isRest).length ?? 0;
  const highest = Math.max(stops[0]!.altitude, ...(stages ?? []).slice(0, -1).map(({ to }) => to.altitude));
  const { ctx, busy, create, add } = useTrailTrip();

  const france = trek.countries.every((code) => code === 'FR');
  // Haltes reliées en pointillé pour un GR® (son tracé exact est protégé) ; sinon le vrai chemin.
  const lines = useMemo<EarthLine[]>(() => {
    const points = detail.line ?? stops.map(({ point }) => [point.longitude, point.latitude] as const);
    if (!detail.line) return [{ id: 'trek', points, color: LINE, width: 4, dashed: true }];
    return [
      { id: 'edge', points, color: '#FFFFFF', width: 7 },
      { id: 'trek', points, color: LINE, width: 4 },
    ];
  }, [detail.line, stops]);
  const pins = useMemo<EarthPin[]>(() => {
    const first = stops[0]!;
    const nights = stages?.slice(0, -1).map(({ to }, index): EarthPin => ({ id: `night-${index}`, lon: to.point.longitude, lat: to.point.latitude, color: TRAIL_LOOK.trek.colors.fill, text: `${index + 1}`, label: to.name, weight: 6, range: 'always' })) ?? [];
    const last = stops[stops.length - 1]!;
    return [
      { id: 'start', lon: first.point.longitude, lat: first.point.latitude, color: TRAIL_LOOK.walk.colors.fill, icon: 'flag', label: first.name, weight: 9, range: 'always' },
      ...(trek.loop ? [] : [{ id: 'end', lon: last.point.longitude, lat: last.point.latitude, color: LINE, icon: 'flag', label: last.name, weight: 8, range: 'always' } satisfies EarthPin]),
      ...nights,
    ];
  }, [stages, stops, trek.loop]);

  const plan = stages && { kind: 'trek' as const, name: trek.name, stages, sleeping, far: trek.countries.some(isFar) };
  return (
    <>
      {trek.photo ? <TrailPhoto photo={trek.photo} name={trek.photoOf} /> : null}
      <TrailFacts
        facts={[
          { icon: 'footsteps', value: kmText(trek.km), label: t('trails.factKm') },
          { icon: 'trending-up', value: metersText(trek.up), label: t('trails.factUp') },
          { icon: 'flag', value: metersText(trek.top), label: t('trails.factTop') },
        ]}
      />
      <TrailMap name={trek.name} lines={lines} pins={pins} france={france} />

      <View style={{ gap: spacing.md }} testID="trek-plan">
        <SectionHeader title={t('trails.prepare')} />
        <SegmentedControl
          options={[
            { value: 'inside', label: t('trails.inside') },
            { value: 'tent', label: t('trails.tent') },
          ]}
          value={sleeping}
          onChange={setSleeping}
          accessibilityLabel={t('trails.sleep')}
          testID="trek-sleep"
        />
        <View style={[styles.days, { gap: spacing.md }]}>
          <IconButton icon="remove" onPress={() => setWanted(days - 1)} disabled={days <= range.least} accessibilityLabel={t('trails.daysLess')} testID="trek-less" />
          <View style={styles.center} accessibilityLiveRegion="polite">
            <BrandTitle size={26} color={colors.text}>{tn(rests ? 'trails.walkDays' : 'trails.days', days)}</BrandTitle>
            <Text variant="caption" tone="secondary" align="center">
              {rests ? tn('trails.restDays', rests) : t('trails.advised', { days: tn('trails.days', advised) })}
            </Text>
          </View>
          <IconButton icon="add" onPress={() => setWanted(days + 1)} disabled={days >= range.most} accessibilityLabel={t('trails.daysMore')} testID="trek-more" />
        </View>
        {highest > HIGH ? (
          <View style={[styles.stage, { backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.xs }]} testID="trek-high">
            <Text weight="bold">{t('trails.highTitle', { height: metersText(highest) })}</Text>
            <Text>{[stops[0]!.altitude > HIGH ? t('trails.highStart', { height: metersText(stops[0]!.altitude) }) : '', t('trails.highBody')].filter(Boolean).join(' ')}</Text>
          </View>
        ) : null}
        {stages ? (
          stages.slice(0, whole || stages.length <= FIRST_STAGES + 4 ? undefined : FIRST_STAGES).map((stage, index) => <StageCard key={`${stage.from.name}-${index}`} stage={stage} number={index + 1} last={index === stages.length - 1} detail={detail} sleeping={sleeping} />)
        ) : (
          <Text tone="secondary" testID="trek-no-plan">
            {t('trails.noPlan')}
          </Text>
        )}
        {stages && !whole && stages.length > FIRST_STAGES + 4 ? <Button title={tn('trails.allStages', stages.length)} variant="secondary" onPress={() => setWhole(true)} fullWidth testID="trek-all-stages" /> : null}
        {ctx || !plan ? null : <DateField label={t('trails.leave')} helper={t('trails.leaveHint')} value={leaving} onChange={setLeaving} minimumDate={new Date()} testID="trek-leave" />}
        {plan ? (
          <View style={{ gap: spacing.xs }}>
            <Button title={t(ctx ? 'trails.addTrek' : 'trails.createTrek')} icon={ctx ? 'calendar-outline' : 'airplane-outline'} loading={busy} onPress={() => (ctx ? add(plan) : create(trek.base, trek.countries[0] ?? 'FR', { ...plan, startDate: leaving && toISODate(leaving) }))} fullWidth testID="trek-create" />
            <Text variant="caption" tone="secondary" align="center">
              {t('trails.createTrekHint')}
            </Text>
          </View>
        ) : null}
      </View>

      <TrailProfile profile={detail.profile} km={trek.km} color={TRAIL_LOOK.trek.colors.fill} />
      {detail.passes.length ? (
        <View style={{ gap: spacing.xs }}>
          <SectionHeader title={t('trails.passes')} />
          {detail.passes.slice(0, 6).map(({ name, altitude }) => (
            <View key={name} style={styles.pass}>
              <Text style={styles.flex}>{name}</Text>
              <Text weight="semibold">{metersText(altitude)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <TrailSights sights={detail.sights.slice(0, 14)} />
      <TrailLinks
        links={[
          ...(trek.rights === 1 ? [{ title: t('trails.topoguide'), icon: 'book-outline', url: searchOf('topoguide FFRandonnée', trek.name.replace(/®/g, '')), testID: 'trek-topoguide' } as const] : []),
          france
            ? { title: t('trails.visorando'), icon: 'search-outline', url: searchOf('Visorando', trek.name.replace(/®/g, ''), trek.subtitle), testID: 'trek-visorando' }
            : { title: t('trails.search2'), icon: 'search-outline', url: searchOf(trek.name, 'étapes refuges', zoneName(trek.countries[0] ?? '')), testID: 'trek-web' },
        ]}
      />
      <Text variant="caption" tone="secondary">
        {[trek.rights ? t(`trails.rights.r${trek.rights}`) : '', t('trails.calculated'), t(france ? 'trails.sourceTrek' : 'trails.sourceTrekWorld')].filter(Boolean).join(' ')}
      </Text>
    </>
  );
}

/** Une journée : d'où à où, ses chiffres, la nuit, l'eau et les vivres. */
function StageCard({ stage, number, last, detail, sleeping }: { stage: Stage; number: number; last: boolean; detail: TrekDetail; sleeping: Sleeping }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const { fill, ink } = roundColor(number - 1);
  const { from, to, km, up, down, minutes } = stage;
  const { food, water } = alongStage(detail.stops, stage);
  const few = (names: string[]) => names.slice(0, 4).join(', ');
  const beds = to.beds.map((bed) => t(`trails.beds.${bed}`)).join(', ');
  return (
    <View style={[styles.stage, elevation(theme, 'sm'), { backgroundColor: colors.surface, borderRadius: radius.xl }]} testID={`stage-day-${number}`}>
      <View style={{ backgroundColor: fill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }}>
        <Text variant="caption" weight="bold" style={{ color: ink }}>
          {t('trails.stage', { number })}
        </Text>
        <BrandTitle size={18} color={ink}>
          {isRest(stage) ? t('trails.rest', { name: to.name }) : t('trails.stageRoute', { from: from.name, to: to.name })}
        </BrandTitle>
      </View>
      <View style={{ padding: spacing.lg, gap: spacing.xs }}>
        <Text weight="semibold">{isRest(stage) ? t('trails.restBody', { height: metersText(to.altitude) }) : t('trails.stageFacts', { km: kmPlain(km), up: plain(up), down: plain(down), time: timeText(minutes) })}</Text>
        {last ? null : <Text>{sleepsAt(to, sleeping) ? t('trails.night', { place: beds }) : t('trails.nightNone')}</Text>}
        {food.length ? <Text tone="secondary">{t('trails.food', { places: few(food) })}</Text> : null}
        {water.length ? <Text tone="secondary">{t('trails.water', { places: few(water) })}</Text> : null}
        {to.site && !last ? <TrailLinks links={[{ title: t('trails.hutSite', { name: to.name }), icon: 'bed-outline', url: to.site, testID: `stage-site-${number}` }]} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', alignItems: 'center' },
  center: { flex: 1, alignItems: 'center' },
  stage: { overflow: 'hidden' },
  pass: { flexDirection: 'row', gap: 12, paddingVertical: 4 },
  flex: { flex: 1 },
});
