import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { KIND_ART } from '@/data/kindArt';
import { webSearchUrl } from '@/data/transport/build';
import { diffDays, formatDayShort, todayISO } from '@/domain/dates';
import { fixturesDuring, type Fixture, type NearFixture } from '@/domain/fixtures';
import { formatDistance, type GeoPoint } from '@/domain/itinerary';
import type { SpectatorSport } from '@/domain/sports';
import type { ISODate } from '@/domain/types';
import { t, tn } from '@/i18n';
import { loadFixtures } from '@/services/fixtures';
import { openEventLink } from '@/services/localEvents';
import { Button, Card, Divider, ListRow, Text, useTheme, useToast } from '@/ui';

import { sportLabel } from './stayDisplay';

/** Petit dessin du sport ; le football a son stade. Toujours une image de l’app (`require`), donc un numéro. */
const sportDrawing = (sport: SpectatorSport) => KIND_ART[sport === 'football' ? 'stadium' : `sport${sport[0]!.toUpperCase()}${sport.slice(1)}`]?.[0]?.mini;

/** Matchs montrés d'abord. */
const FIRST = 4;

/** « Pendant votre séjour » : les matchs connus près de la ville, aux dates du voyage. Rien du tout quand il n'y en a pas. */
export function StayFixtures({ center, start, end, timezone }: { center: GeoPoint; start: ISODate; end: ISODate; timezone: string }) {
  const { spacing, radius } = useTheme();
  const toast = useToast();
  const [rows, setRows] = useState<readonly Fixture[]>([]);
  const [all, setAll] = useState(false);
  const { latitude, longitude } = center;

  useEffect(() => {
    const controller = new AbortController();
    void loadFixtures({ latitude, longitude }, controller.signal).then((found) => {
      if (!controller.signal.aborted) setRows(found ?? []);
    });
    return () => controller.abort();
  }, [latitude, longitude]);

  const matches = useMemo(
    () => fixturesDuring(rows, { latitude, longitude }, start, end, todayISO(new Date(), timezone)),
    [rows, latitude, longitude, start, end, timezone],
  );
  if (matches.length === 0) return null;

  const open = async (match: NearFixture) => {
    const query = `${match.title} ${match.day.slice(0, 4)} ${t('stay.matches.queryTickets')}`;
    if (!(await openEventLink(webSearchUrl(query)))) toast.show(t('stay.matches.cannotOpen'), { tone: 'danger' });
  };
  const shown = all ? matches : matches.slice(0, FIRST);

  return (
    <View style={{ gap: spacing.sm }} testID="matches-stay">
      <Text variant="title2" accessibilityRole="header">
        {t('stay.matches.during')}
      </Text>
      <Card padding="none">
        {shown.map((match, index) => {
          const day = formatDayShort(match.day);
          const when = match.end
            ? t(!match.sure && diffDays(match.day, match.end) === 1 ? 'stay.matches.either' : 'stay.matches.range', { first: day, last: formatDayShort(match.end) })
            : match.sure ? [day, match.time].filter(Boolean).join(' · ') : t('stay.matches.unsure', { day });
          const where = [match.league, formatDistance(match.distanceMeters), match.venue].filter(Boolean).join(' · ');
          return (
            <View key={match.id}>
              {index > 0 ? <Divider inset={spacing.md} /> : null}
              <ListRow
                kind={sportLabel(match.sport)}
                title={match.title}
                subtitleLines={3}
                subtitle={`${when}\n${where}`}
                left={
                  <View aria-hidden>
                    <Image source={sportDrawing(match.sport) as number} style={[styles.art, { borderRadius: radius.md }]} contentFit="cover" accessible={false} />
                  </View>
                }
                onPress={() => void open(match)}
                accessibilityLabel={t('stay.matches.fixtureA11y', { title: match.title, sport: sportLabel(match.sport), when, where })}
                testID={`matches-stay-${index}`}
              />
            </View>
          );
        })}
      </Card>
      {matches.length > FIRST && !all ? (
        <Button title={tn('stay.matches.allVenues', matches.length - FIRST)} variant="ghost" icon="chevron-down" onPress={() => setAll(true)} testID="matches-stay-more" />
      ) : null}
      <Text variant="caption" tone="tertiary" align="center">
        {t('stay.matches.fixturesCredit')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  art: { width: 64, height: 64 },
});
