import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { appleMapsDirectionsUrl, googleMapsDirectionsUrl } from '@/domain/itinerary';
import type { Place } from '@/domain/places';
import { gpxOf, type Trail } from '@/domain/trails';
import type { EarthLine, EarthPin } from '@/earth/protocol';
import { AddToProgramSheet } from '@/features/discover/AddToProgramSheet';
import { t } from '@/i18n';
import { handTrace, NO_REMINDERS_HERE } from '@/services/calendar';
import { openMapLink } from '@/services/places';
import { useTrail } from '@/services/trails';
import { Button, Text, useToast } from '@/ui';

import { effortLabel, kmText, metersText, searchOf, slopeColor, timeText, TRAIL_LOOK, trailMinutes, zoneName, type TrailParams } from './trailLook';
import { TrailMap } from './TrailMap';
import { TrailFacts, TrailLinks, TrailPhoto, TrailSights, type TrailLink } from './TrailParts';
import { TrailProfile } from './TrailProfile';
import { TrailShell } from './TrailShell';
import { useTrailTrip } from './useTrailTrip';

/** Le tracé se voit sur toutes les cartes : corail, avec son bord blanc. */
const LINE = slopeColor(2);

/** Le sentier comme une activité du programme : il part du départ. */
function asPlace(trail: Trail): Place {
  return {
    id: `trail:${trail.id}`, city: null, name: trail.name, kind: 'park', themes: ['nature'], latitude: trail.start.latitude, longitude: trail.start.longitude,
    durationMin: Math.min(720, trailMinutes(trail)), price: null, priceNote: '', hours: '', address: trail.town, escaleStars: null, bookingAdvised: false, source: 'osm',
    description: `${kmText(trail.km)} · ${t('trails.up', { value: trail.up })} · ${t('trails.calculated')}`,
  };
}

/** Une balade ou un itinéraire à ski : la carte d'abord, puis tout ce qu'il faut pour se décider. */
export function TrailScreen() {
  const { cell = '', id = '' } = useLocalSearchParams<TrailParams>();
  const page = useTrail(cell, id);
  const { ctx, create } = useTrailTrip();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const trail = page.data?.trail;
  const detail = page.data?.detail;
  const ski = trail?.kind === 'skitour';
  const france = trail?.country === 'FR';
  const kind = ski ? 'skitour' : 'walk';
  const lines = useMemo<EarthLine[]>(
    () =>
      detail
        ? [
            { id: 'edge', points: detail.line, color: '#FFFFFF', width: 8 },
            { id: 'trail', points: detail.line, color: LINE, width: 4.5 },
          ]
        : [],
    [detail],
  );
  const pins = useMemo<EarthPin[]>(() => {
    if (!detail || !trail) return [];
    const first = detail.line[0]!;
    const last = detail.line[detail.line.length - 1]!;
    return [
      { id: 'start', lon: first[0], lat: first[1], color: TRAIL_LOOK.walk.colors.fill, icon: 'flag', label: t('trails.start'), weight: 9, range: 'always' },
      ...(trail.loop ? [] : [{ id: 'end', lon: last[0], lat: last[1], color: LINE, icon: 'flag', label: t('trails.end'), weight: 8, range: 'always' } satisfies EarthPin]),
      ...detail.sights.map((sight, index): EarthPin => ({ id: `sight-${index}`, lon: sight.point.longitude, lat: sight.point.latitude, color: TRAIL_LOOK.trek.colors.fill, icon: 'camera', label: sight.name, weight: 5 - index * 0.1, range: 'always' })),
    ];
  }, [detail, trail]);

  const links: TrailLink[] = trail && detail
    ? [
        ...(detail.site ? [{ title: t('trails.official'), icon: 'document-text-outline', url: detail.site, testID: 'trail-official' } as const] : []),
        ...(ski
          ? ([
              { title: t('trails.avalanche'), icon: 'warning-outline', url: france ? searchOf('bulletin avalanche Météo-France', trail.town) : searchOf('avalanche bulletin', trail.town, zoneName(trail.country)), testID: 'trail-avalanche' },
              { title: t('trails.whympr'), icon: 'search-outline', url: searchOf('Whympr', trail.name), testID: 'trail-whympr' },
            ] as const)
          : ([
              france
                ? ({ title: t('trails.visorando'), icon: 'search-outline', url: searchOf('Visorando', trail.name, trail.town), testID: 'trail-visorando' } as const)
                : ({ title: t('trails.search2'), icon: 'search-outline', url: searchOf(trail.name, trail.town, zoneName(trail.country)), testID: 'trail-web' } as const),
            ] as const)),
        { title: t('trails.weather'), icon: 'partly-sunny-outline', url: france ? searchOf('météo montagne Météo-France', trail.town) : searchOf('météo montagne', trail.town, zoneName(trail.country)), testID: 'trail-weather' },
      ]
    : [];

  const go = async () => {
    if (!trail) return;
    const url = Platform.OS === 'ios' ? appleMapsDirectionsUrl(trail.start, 'driving') : googleMapsDirectionsUrl(trail.start, 'driving');
    if (!(await openMapLink(url))) toast.show(t('trails.cannotOpen'), { tone: 'danger' });
  };
  const download = async () => {
    if (!trail || !detail) return;
    const outcome = await handTrace(gpxOf(trail.name, detail.line), `${trail.name.replace(/[^\p{L}\d]+/gu, '-').slice(0, 60)}.gpx`);
    if (outcome === 'failed') toast.show(t('trails.gpxFailed'), { tone: 'danger' });
    else if (outcome === 'file') toast.show(t('trails.gpxDone'), { tone: 'success' });
  };
  const plan = { kind, name: trail?.name ?? '', stages: [], sleeping: 'inside' } as const;

  return (
    <TrailShell kind={kind} title={trail?.name ?? t(`trails.kinds.${kind}`)} subtitle={trail ? [trail.town, france ? '' : zoneName(trail.country), trail.loop ? t('trails.loop') : ski ? t('trails.toTop') : t('trails.oneWay')].filter(Boolean).join(' · ') : undefined} page={page} countries={trail ? [trail.country] : undefined} testID="trail-screen">
      {trail && detail ? (
        <>
          {trail.photo ? <TrailPhoto photo={trail.photo} name={trail.photoOf} /> : null}
          <TrailFacts
            facts={[
              { icon: 'footsteps', value: kmText(trail.km), label: t('trails.factKm') },
              { icon: 'trending-up', value: metersText(trail.up), label: t('trails.factUp') },
              { icon: 'time', value: timeText(trailMinutes(trail)), label: t(ski ? 'trails.factTimeSki' : 'trails.factTime') },
              ...(ski ? [] : [{ icon: 'trending-down', value: metersText(trail.down), label: t('trails.factDown') } as const]),
              { icon: 'flag', value: metersText(trail.top), label: t('trails.factTop') },
            ]}
          />
          <Text weight="semibold">
            {[ski ? '' : trail.level && detail.by ? t('trails.levelBy', { level: effortLabel(trail), by: detail.by }) : effortLabel(trail), trail.warning ? t(`trails.warnings.w${trail.warning as 1 | 2 | 3}`) : ''].filter(Boolean).join(' · ')}
          </Text>
          {ctx ? <Button title={t('trails.addDay')} icon="calendar-outline" onPress={() => setAdding(true)} fullWidth testID="trail-add" /> : <Button title={t('trails.create')} icon="airplane-outline" onPress={() => create(trail.base, trail.country, plan)} fullWidth testID="trail-create" />}
          <TrailMap name={trail.name} lines={lines} pins={pins} snow={ski} france={france} />
          {detail.text ? <Text>{detail.text}</Text> : null}
          {detail.parking ? <Text tone="secondary">{t('trails.parking', { text: detail.parking })}</Text> : null}
          <TrailProfile profile={detail.profile} km={trail.km} color={TRAIL_LOOK[kind].colors.fill} />
          <TrailSights sights={detail.sights} />
          <Button title={t('trails.go')} icon="navigate-outline" variant="secondary" onPress={() => void go()} fullWidth testID="trail-go" />
          {NO_REMINDERS_HERE ? <Button title={t('trails.gpx')} icon="download-outline" variant="secondary" onPress={() => void download()} fullWidth testID="trail-gpx" /> : null}
          <TrailLinks links={links} />
          <Text variant="caption" tone="secondary">
            {[t('trails.calculated'), !france ? t('trails.sourceWorld') : ski ? t('trails.sourceSki') : detail.by ? t('trails.sourcePark', { by: detail.by }) : t('trails.sourceWalk')].join(' ')}
          </Text>
          {ctx ? <AddToProgramSheet visible={adding} onClose={() => setAdding(false)} ctx={ctx} place={asPlace(trail)} onAdded={() => toast.show(t('trails.addedDay'), { tone: 'success' })} /> : null}
        </>
      ) : null}
    </TrailShell>
  );
}
