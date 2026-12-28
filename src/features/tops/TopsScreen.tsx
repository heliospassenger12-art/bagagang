import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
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
import { Button, Divider, EmptyState, Icon, InfoButton, ListRow, PressableScale, RemoteImage, Screen, ScreenHeader, SectionHeader, Text, useTheme } from '@/ui';

import { TOP_ICONS, WILD_KINDS } from './topKinds';
import { countryName, placeWhere, scopeName } from './topNames';
import { TopPlaceSheet } from './TopPlaceSheet';
import { TopScopeSheet } from './TopScopeSheet';
import { useTopPlaces } from './useTopPlaces';

const THUMB = 64;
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
  const { colors, radius, spacing } = useTheme();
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
  const rows = hero ? list.slice(1) : list;
  const offset = hero ? 1 : 0;

  const open = (place: TopPlace) => {
    setOpened(place);
    setShowing(true);
  };

  const renderRow = ({ item, index }: { item: TopPlace; index: number }) => {
    const rank = index + offset + 1;
    const numbered = rank <= rankedCount;
    const firstOther = !numbered && rank === rankedCount + 1;
    const first = index === 0 || firstOther;
    const last = index === rows.length - 1 || rank === rankedCount;
    const corner = { top: first ? radius.lg : 0, bottom: last ? radius.lg : 0 };
    return (
      <View>
        {firstOther && rankedCount > 0 ? <SectionHeader title={t('tops.others')} /> : null}
        <View
          style={[
            styles.row,
            {
              backgroundColor: colors.surface,
              borderTopLeftRadius: corner.top,
              borderTopRightRadius: corner.top,
              borderBottomLeftRadius: corner.bottom,
              borderBottomRightRadius: corner.bottom,
            },
          ]}>
          {first ? null : <Divider inset={spacing.lg + THUMB + spacing.md} />}
          <TopRowItem
            place={item}
            kind={kind}
            rank={numbered ? rank : null}
            subtitle={placeWhere(item, scope)}
            placeLabel={placeLabel}
            onOpen={open}
            testID={numbered ? `top-${rank}` : `top-other-${rank - rankedCount}`}
          />
        </View>
      </View>
    );
  };

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          title={t(`tops.kinds.${kind}`)}
          subtitle={places ? `${placeLabel} · ${tn('tops.count', list.length)}` : undefined}
          back
          right={<InfoButton title={t(`tops.kinds.${kind}`)} lines={infoOf(kind)} testID="tops-info" />}
        />
      }
      testID="tops-screen">
      {!places ? (
        failed ? (
          <EmptyState icon="cloud-offline-outline" title={t('tops.offline')} actionLabel={t('tops.retry')} onAction={retry} testID="tops-offline" />
        ) : (
          <ActivityIndicator style={{ marginTop: spacing.xl }} color={colors.primary} accessibilityLabel={t('tops.loading')} />
        )
      ) : (
        <FlatList
          // Un autre endroit : la liste repart du haut.
          key={placeLabel}
          data={rows}
          keyExtractor={(place) => place.id}
          renderItem={renderRow}
          initialNumToRender={12}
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
              {hero ? <TopHero place={hero} subtitle={placeWhere(hero, scope)} placeLabel={placeLabel} onOpen={open} /> : null}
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

interface TopHeroProps {
  place: TopPlace;
  subtitle: string;
  placeLabel: string;
  onOpen: (place: TopPlace) => void;
}

/** Le numéro 1, en grande photo. */
function TopHero({ place, subtitle, placeLabel, onOpen }: TopHeroProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={() => onOpen(place)}
      accessibilityRole="button"
      accessibilityLabel={t('tops.rowA11y', { rank: 1, name: place.name, place: subtitle || placeLabel })}
      style={[styles.hero, { borderRadius: radius.lg, backgroundColor: colors.primary }]}
      testID="top-1">
      <RemoteImage source={{ uri: place.photo?.url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View style={[styles.heroCaption, { backgroundColor: colors.overlay, padding: spacing.md, gap: spacing.md }]}>
        <Rank rank={1} />
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={2} style={{ color: colors.onMedia }}>
            {place.name}
          </Text>
          {subtitle ? (
            <Text variant="footnote" numberOfLines={1} style={{ color: colors.onMedia }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

function Rank({ rank }: { rank: number }) {
  const { colors } = useTheme();
  const podium = rank <= 3;
  return (
    <View style={[styles.rank, { backgroundColor: podium ? colors.primary : colors.surface }]}>
      <Text variant="caption" weight="bold" style={{ color: podium ? colors.onPrimary : colors.primary }} maxFontSizeMultiplier={1.2}>
        {rank}
      </Text>
    </View>
  );
}

interface TopRowItemProps extends TopHeroProps {
  kind: TopKind;
  /** `null` : sans article, donc sans numéro. */
  rank: number | null;
  testID: string;
}

function TopRowItem({ place, kind, rank, subtitle, placeLabel, onOpen, testID }: TopRowItemProps) {
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  return (
    <ListRow
      title={place.name}
      subtitle={subtitle || undefined}
      left={
        <View style={[styles.thumb, { borderRadius: radius.md, backgroundColor: colors.primarySoft }]}>
          {place.photo && !failed ? (
            <RemoteImage
              source={{ uri: thumbUrl(place.photo) }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              onError={() => setFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Icon name={TOP_ICONS[kind]} size={26} tone="primary" />
          )}
          {rank === null ? null : (
            <View style={styles.badge}>
              <Rank rank={rank} />
            </View>
          )}
        </View>
      }
      onPress={() => onOpen(place)}
      accessibilityLabel={rank === null ? undefined : t('tops.rowA11y', { rank, name: place.name, place: subtitle || placeLabel })}
      chevron
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { overflow: 'hidden' },
  thumb: { width: THUMB, height: THUMB, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badge: { position: 'absolute', left: 4, top: 4 },
  rank: { minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  hero: { height: 200, overflow: 'hidden', justifyContent: 'flex-end' },
  heroCaption: { flexDirection: 'row', alignItems: 'center' },
});
