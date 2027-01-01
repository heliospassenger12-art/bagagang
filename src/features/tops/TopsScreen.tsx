import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
import { pairs } from '@/domain/pairs';
import { trailsPath } from '@/features/trails/trailLook';
import { thumbUrl } from '@/domain/placePhotos';
import {
  EUROPE_SCOPE,
  isTopKind,
  topDestination,
  topOf,
  widenScope,
  type TopKind,
  type TopPlace,
  type TopScope,
} from '@/domain/tops';
import { t, tn } from '@/i18n';
import {
  BrandTitle,
  Button,
  EmptyState,
  FramedTile,
  homeColors,
  InfoButton,
  pageColors,
  roundColor,
  Screen,
  ScreenHeader,
  SectionHeader,
  useTheme,
} from '@/ui';

import { CardPicture, PICTURE, tiltOf } from './TopKindTile';
import { WILD_KINDS } from './topKinds';
import { countryName, placeWhere, scopeName } from './topNames';
import { TopPlaceSheet } from './TopPlaceSheet';
import { TopScopeSheet } from './TopScopeSheet';
import { useTopPlaces } from './useTopPlaces';

/** L'endroit choisi suit d'une catégorie à l'autre, tant que l'app reste ouverte. */
let lastScope: TopScope = EUROPE_SCOPE;

/** « Les tops » ouverts depuis la page d'un pays. */
function countryScope(code: string | undefined): TopScope | null {
  const known = code ? TOP_ATLAS.countries[code] : undefined;
  return code && known ? { continent: known[1], country: code, region: null } : null;
}

function infoOf(kind: TopKind): string[] {
  const chosen = kind === 'beach' || kind === 'hike';
  return [
    t('tops.info'),
    ...(kind === 'beach' ? [t('tops.infoOthers')] : []),
    ...(chosen ? [t('tops.infoEurope')] : []),
    ...(kind === 'hike' ? [t('tops.infoSites')] : []),
    ...(kind === 'spatown' ? [t('tops.infoSpaTown')] : []),
    ...(kind === 'village' ? [t('tops.infoVillage')] : []),
    warningOf(kind),
    t('tops.infoAdvice'),
    t('tops.infoPhotos'),
  ];
}

export function warningOf(kind: TopKind): string {
  if (kind === 'beach') return t('tops.infoMissing');
  if (kind === 'hike') return t('tops.infoHike');
  return t(WILD_KINDS.has(kind) ? 'tops.infoWild' : 'tops.infoVisit');
}

/** Une catégorie : un endroit, et la liste numérotée des lieux les plus connus, avec leur photo. */
export function TopsScreen() {
  const params = useLocalSearchParams<{ kind?: string; country?: string }>();
  const kind = isTopKind(params.kind) ? params.kind : 'beach';
  const { colors, spacing } = useTheme();
  const { places, failed, retry } = useTopPlaces(kind);
  const [wanted, setWanted] = useState<TopScope>(() => countryScope(params.country) ?? lastScope);
  const [choosing, setChoosing] = useState(false);
  const [opened, setOpened] = useState<TopPlace | null>(null);
  const [showing, setShowing] = useState(false);
  const wantsTrip = useRef<TopPlace | null>(null);

  // Ce pays ou cette région peut n'avoir aucun lieu de ce genre : on remonte.
  const scope = useMemo(() => (places ? widenScope(places, wanted) : wanted), [places, wanted]);
  const list = useMemo(() => (places ? topOf(places, scope) : []), [places, scope]);
  // Sans vrai article, rien ne permet de classer : ces lieux n'ont pas de numéro.
  const rankedCount = list.filter((place) => place.fame > 0).length;
  const placeLabel = scopeName(scope);
  const hero = rankedCount > 0 && list[0]?.photo ? list[0] : null;
  const offset = hero ? 1 : 0;

  const open = (place: TopPlace) => {
    setOpened(place);
    setShowing(true);
  };

  // Deux par ligne ; « Aussi à découvrir » recommence une ligne.
  const ranked = list.slice(offset, rankedCount);
  const others = list.slice(Math.max(offset, rankedCount));
  const lines: Line[] = [
    ...pairs(ranked).map((places, index): Line => ({ places, from: offset + index * 2 })),
    ...pairs(others).map((places, index): Line => ({ places, from: rankedCount + index * 2, title: index === 0 && rankedCount > 0 })),
  ];

  const tile = (place: TopPlace | undefined, index: number) => {
    if (!place) return <View style={styles.flex} />;
    const rank = index + 1;
    const numbered = rank <= rankedCount;
    return (
      <PlaceTile
        place={place}
        kind={kind}
        index={index}
        rank={numbered ? rank : null}
        subtitle={placeWhere(place, scope)}
        placeLabel={placeLabel}
        onOpen={open}
        testID={numbered ? `top-${rank}` : `top-other-${rank - rankedCount}`}
      />
    );
  };

  const renderLine = ({ item: { places: [left, right], from, title } }: { item: Line }) => (
    <View style={{ paddingBottom: spacing.md }}>
      {title ? <SectionHeader title={t('tops.others')} /> : null}
      <View style={[styles.line, { gap: spacing.md }]}>
        {tile(left, from)}
        {tile(right, from + 1)}
      </View>
    </View>
  );

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          look="tops"
          sticker="sunsetIsle"
          title={t(`tops.kinds.${kind}`)}
          subtitle={places ? `${placeLabel} · ${tn('tops.count', list.length)}` : undefined}
          back
          right={<InfoButton title={t(`tops.kinds.${kind}`)} lines={infoOf(kind)} testID="tops-info" />}
        />
      }
      testID="tops-screen">
      {!places ? (
        failed ? (
          <EmptyState sticker="beacon" title={t('tops.offline')} actionLabel={t('tops.retry')} onAction={retry} testID="tops-offline" />
        ) : (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('tops.loading')} />
        )
      ) : (
        <FlatList
          // Un autre endroit : la liste repart du haut.
          key={placeLabel}
          data={lines}
          keyExtractor={(line) => line.places[0].id}
          renderItem={renderLine}
          initialNumToRender={6}
          windowSize={7}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
          ListHeaderComponent={
            <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
              <Button
                title={placeLabel}
                icon="location-outline"
                variant="secondary"
                onPress={() => setChoosing(true)}
                accessibilityLabel={t('tops.whereA11y', { place: placeLabel })}
                testID="tops-where"
              />
              {kind === 'hike' || kind === 'ski' ? (
                <Button title={t(kind === 'hike' ? 'trails.fromTops' : 'trails.fromTopsSki')} icon="map-outline" variant="secondary" onPress={() => router.push(trailsPath())} testID="tops-trails" />
              ) : null}
              {hero ? <PlaceTile big place={hero} kind={kind} index={0} rank={1} subtitle={placeWhere(hero, scope)} placeLabel={placeLabel} onOpen={open} testID="top-1" /> : null}
            </View>
          }
        />
      )}
      <TopScopeSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        places={places ?? []}
        scope={scope}
        onChange={(next) => {
          lastScope = next;
          setWanted(next);
        }}
      />
      <TopPlaceSheet
        place={opened}
        warning={warningOf(kind)}
        visible={showing}
        onClose={() => setShowing(false)}
        // Le nouveau voyage s'ouvre une fois la feuille vraiment fermée : sinon elle resterait par-dessus sur iPhone.
        onClosed={() => {
          const place = wantsTrip.current;
          wantsTrip.current = null;
          const country = place?.areas[0]?.country;
          if (place && country) router.push(`/trip/new?destination=${encodeURIComponent(`${topDestination(place)}, ${countryName(country)}`)}`);
        }}
        onCreateTrip={(place) => {
          wantsTrip.current = place;
          setShowing(false);
        }}
      />
    </Screen>
  );
}

/** Une ligne de deux tuiles ; `from` : place de la première dans la liste entière. */
interface Line {
  places: [TopPlace, TopPlace?];
  from: number;
  title?: boolean;
}

interface PlaceTileProps {
  place: TopPlace;
  kind: TopKind;
  index: number;
  /** `null` : sans article, donc sans numéro. */
  rank: number | null;
  subtitle: string;
  placeLabel: string;
  onOpen: (place: TopPlace) => void;
  /** Le numéro 1 : toute la largeur. */
  big?: boolean;
  testID: string;
}

/** Un lieu : sa photo en carte postale sur une couleur, son nom et son numéro. */
function PlaceTile({ place, kind, index, rank, subtitle, placeLabel, onOpen, big = false, testID }: PlaceTileProps) {
  const { photo } = place;
  return (
    <FramedTile
      label={place.name}
      hint={subtitle || undefined}
      colors={roundColor(index)}
      previewHeight={big ? 196 : PICTURE}
      lines={2}
      onPress={() => onOpen(place)}
      accessibilityLabel={rank === null ? undefined : t('tops.rowA11y', { rank, name: place.name, place: subtitle || placeLabel })}
      full={big}
      testID={testID}>
      <CardPicture uri={photo ? (big ? photo.url : thumbUrl(photo, 500)) : undefined} kind={kind} tilt={big ? 0 : tiltOf(index)}>
        {rank === null ? null : <Rank rank={rank} />}
      </CardPicture>
    </FramedTile>
  );
}

/** Le numéro, en pastille ; les trois premiers en jaune. */
function Rank({ rank }: { rank: number }) {
  const { fill, ink } = rank <= 3 ? homeColors.example : pageColors.tops;
  return (
    <View style={[styles.rank, { backgroundColor: fill }]}>
      <BrandTitle size={15} color={ink} numberOfLines={1}>
        {String(rank)}
      </BrandTitle>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row' },
  rank: { position: 'absolute', left: -4, top: -4, minWidth: 32, height: 32, borderRadius: 16, paddingHorizontal: 6, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
