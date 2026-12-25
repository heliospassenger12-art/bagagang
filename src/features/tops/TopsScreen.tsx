import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_BEACHES, TOP_PARKS } from '@/data/catalog/tops';
import { DESTINATION_COUNTRIES } from '@/data/destinations';
import {
  decodeTop,
  EUROPE_SCOPE,
  topCountries,
  topDestination,
  topOf,
  topRegions,
  type TopKind,
  type TopPlace,
  type TopScope,
} from '@/domain/tops';
import { t, tn } from '@/i18n';
import { Button, Card, Divider, Icon, InfoButton, ListRow, Screen, ScreenHeader, SectionHeader, SegmentedControl, Text, useTheme } from '@/ui';

import { TopPlaceSheet } from './TopPlaceSheet';
import { TopScopeSheet } from './TopScopeSheet';

const PLACES: Record<TopKind, readonly TopPlace[]> = { beach: TOP_BEACHES.map(decodeTop), park: TOP_PARKS.map(decodeTop) };

export function countryName(code: string): string {
  return DESTINATION_COUNTRIES[code]?.name ?? code;
}

/** « Les tops » : un genre, un endroit, et la liste numérotée des plus connus. */
export function TopsScreen() {
  const { spacing } = useTheme();
  const [kind, setKind] = useState<TopKind>('beach');
  const [scope, setScope] = useState<TopScope>(EUROPE_SCOPE);
  const [choosing, setChoosing] = useState(false);
  const [opened, setOpened] = useState<TopPlace | null>(null);
  const [showing, setShowing] = useState(false);
  const wantsTrip = useRef<TopPlace | null>(null);

  const places = PLACES[kind];
  const list = useMemo(() => topOf(places, scope), [places, scope]);
  const countries = useMemo(
    () => topCountries(places).sort((a, b) => countryName(a.value).localeCompare(countryName(b.value), 'fr')),
    [places],
  );
  const regions = useMemo(() => (scope.country ? topRegions(places, scope.country) : []), [places, scope.country]);
  // Sans vrai article, rien ne permet de classer : ces lieux n'ont pas de numéro.
  const ranked = list.filter((place) => place.fame > 0);
  const others = list.filter((place) => place.fame === 0);
  const placeLabel = scope.region ?? (scope.country ? countryName(scope.country) : t('tops.europe'));

  const changeKind = (next: TopKind) => {
    setKind(next);
    // Ce pays ou cette région peut n'avoir aucun lieu de l'autre genre.
    if (topOf(PLACES[next], scope).length > 0) return;
    const country = { country: scope.country, region: null };
    setScope(topOf(PLACES[next], country).length > 0 ? country : EUROPE_SCOPE);
  };

  const open = (place: TopPlace) => {
    setOpened(place);
    setShowing(true);
  };

  const subtitleOf = (place: TopPlace) =>
    [place.town, scope.region ? null : place.region, scope.country ? null : countryName(place.country)].filter(Boolean).join(' · ');

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('tops.title')}
          subtitle={`${placeLabel} · ${tn('tops.count', list.length)}`}
          back
          right={
            <InfoButton
              title={t('tops.title')}
              lines={kind === 'beach' ? [t('tops.info'), t('tops.infoOthers'), t('tops.infoEurope'), t('tops.infoMissing')] : [t('tops.info')]}
              testID="tops-info"
            />
          }
        />
      }
      testID="tops-screen">
      <View style={{ gap: spacing.md, paddingBottom: spacing.xl }}>
        <SegmentedControl
          options={[
            { value: 'beach', label: t('tops.kinds.beach'), icon: 'umbrella-outline' },
            { value: 'park', label: t('tops.kinds.park'), icon: 'balloon-outline' },
          ]}
          value={kind}
          onChange={changeKind}
          accessibilityLabel={t('tops.kindsA11y')}
          testID="tops-kind"
        />
        <Button
          title={placeLabel}
          icon="location-outline"
          variant="secondary"
          onPress={() => setChoosing(true)}
          accessibilityLabel={t('tops.whereA11y', { place: placeLabel })}
          testID="tops-where"
        />
        {ranked.length > 0 ? <TopCard places={ranked} numbered subtitleOf={subtitleOf} placeLabel={placeLabel} onOpen={open} /> : null}
        {others.length > 0 ? (
          <View>
            <SectionHeader title={t('tops.others')} />
            <TopCard places={others} subtitleOf={subtitleOf} placeLabel={placeLabel} onOpen={open} />
          </View>
        ) : null}
      </View>
      <TopScopeSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        scope={scope}
        countries={countries.map((choice) => ({ ...choice, label: countryName(choice.value) }))}
        regions={regions}
        onChange={setScope}
      />
      <TopPlaceSheet
        place={opened}
        kind={kind}
        visible={showing}
        onClose={() => setShowing(false)}
        // Le nouveau voyage s'ouvre une fois la feuille vraiment fermée : sinon elle resterait par-dessus sur iPhone.
        onClosed={() => {
          const place = wantsTrip.current;
          wantsTrip.current = null;
          if (place) router.push(`/trip/new?destination=${encodeURIComponent(`${topDestination(place)}, ${countryName(place.country)}`)}`);
        }}
        onCreateTrip={(place) => {
          wantsTrip.current = place;
          setShowing(false);
        }}
      />
    </Screen>
  );
}

interface TopCardProps {
  places: readonly TopPlace[];
  numbered?: boolean;
  subtitleOf: (place: TopPlace) => string;
  placeLabel: string;
  onOpen: (place: TopPlace) => void;
}

function TopCard({ places, numbered = false, subtitleOf, placeLabel, onOpen }: TopCardProps) {
  const { colors } = useTheme();
  return (
    <Card padding="none">
      {places.map((place, index) => {
        const subtitle = subtitleOf(place);
        const podium = numbered && index < 3;
        return (
          <View key={place.id}>
            {index > 0 ? <Divider inset={56} /> : null}
            <ListRow
              title={place.name}
              subtitle={subtitle || undefined}
              left={
                <View style={[styles.rank, { backgroundColor: podium ? colors.primary : colors.primarySoft }]}>
                  {numbered ? (
                    <Text variant="footnote" weight="bold" style={{ color: podium ? colors.onPrimary : colors.primary }} maxFontSizeMultiplier={1.2}>
                      {index + 1}
                    </Text>
                  ) : (
                    <Icon name="location-outline" size={16} tone="primary" />
                  )}
                </View>
              }
              onPress={() => onOpen(place)}
              accessibilityLabel={
                numbered ? t('tops.rowA11y', { rank: index + 1, name: place.name, place: subtitle || placeLabel }) : undefined
              }
              chevron
              testID={numbered ? `top-${index + 1}` : `top-other-${index + 1}`}
            />
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  rank: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
