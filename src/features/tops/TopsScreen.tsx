import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { TOP_ATLAS, TOP_BEACHES, TOP_HIKES, TOP_PARKS } from '@/data/catalog/tops';
import {
  decodeTop,
  EUROPE_SCOPE,
  topDestination,
  topOf,
  widenScope,
  type TopKind,
  type TopPlace,
  type TopRow,
  type TopScope,
} from '@/domain/tops';
import { t, tn } from '@/i18n';
import { Button, Card, Divider, Icon, InfoButton, ListRow, Screen, ScreenHeader, SectionHeader, SegmentedControl, Text, useTheme } from '@/ui';

import { countryName, placeWhere, scopeName } from './topNames';
import { TopPlaceSheet } from './TopPlaceSheet';
import { TopScopeSheet } from './TopScopeSheet';

const ROWS: Record<TopKind, readonly TopRow[]> = { beach: TOP_BEACHES, hike: TOP_HIKES, park: TOP_PARKS };
const decoded: Partial<Record<TopKind, readonly TopPlace[]>> = {};
/** Décodé une fois par genre, à sa première ouverture. */
const placesOf = (kind: TopKind): readonly TopPlace[] => (decoded[kind] ??= ROWS[kind].map((row) => decodeTop(row, TOP_ATLAS)));

const INFO: Record<TopKind, string[]> = {
  beach: [t('tops.info'), t('tops.infoOthers'), t('tops.infoEurope'), t('tops.infoMissing'), t('tops.infoAdvice')],
  hike: [t('tops.info'), t('tops.infoEurope'), t('tops.infoSites'), t('tops.infoHike'), t('tops.infoAdvice')],
  park: [t('tops.info'), t('tops.infoAdvice')],
};

/** « Les tops » : un genre, un endroit, et la liste numérotée des plus connus. */
export function TopsScreen() {
  const { spacing } = useTheme();
  const [kind, setKind] = useState<TopKind>('beach');
  const [scope, setScope] = useState<TopScope>(EUROPE_SCOPE);
  const [choosing, setChoosing] = useState(false);
  const [opened, setOpened] = useState<TopPlace | null>(null);
  const [showing, setShowing] = useState(false);
  const wantsTrip = useRef<TopPlace | null>(null);

  const places = placesOf(kind);
  const list = useMemo(() => topOf(places, scope), [places, scope]);
  // Sans vrai article, rien ne permet de classer : ces lieux n'ont pas de numéro.
  const ranked = list.filter((place) => place.fame > 0);
  const others = list.filter((place) => place.fame === 0);
  const placeLabel = scopeName(scope);

  const changeKind = (next: TopKind) => {
    setKind(next);
    // Ce pays ou cette région peut n'avoir aucun lieu de l'autre genre.
    setScope(widenScope(placesOf(next), scope));
  };

  const open = (place: TopPlace) => {
    setOpened(place);
    setShowing(true);
  };

  const subtitleOf = (place: TopPlace) => placeWhere(place, scope);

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
              lines={INFO[kind]}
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
            { value: 'hike', label: t('tops.kinds.hike'), icon: 'walk-outline' },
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
      <TopScopeSheet visible={choosing} onClose={() => setChoosing(false)} places={places} scope={scope} onChange={setScope} />
      <TopPlaceSheet
        place={opened}
        kind={kind}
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
