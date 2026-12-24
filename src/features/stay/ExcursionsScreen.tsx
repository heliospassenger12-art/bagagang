import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { webSearchUrl } from '@/data/transport/build';
import { EXCURSION_KINDS, excursionSearchQuery, type ExcursionKind } from '@/domain/excursion';
import { formatDistance } from '@/domain/itinerary';
import { areaGuides, type Venue } from '@/domain/tripCatalog';
import { kindLabel, placePath } from '@/features/discover/discoverDisplay';
import { stayMonthLabel } from '@/features/discover/seasonalDisplay';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { EXCURSION_ICONS, excursionKindLabel, newExcursionPath } from '@/features/planning/excursionDisplay';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { openOfficialLink } from '@/services/officialLinks';
import { Button, Card, Chip, Divider, Icon, IconButton, InfoButton, ListRow, Screen, ScreenHeader, Text, useTheme, useToast } from '@/ui';

import { CatalogStatus } from './CatalogStatus';
import { useStayCatalog } from './useStayCatalog';

/** Guides et agences montrés d'abord (les guides, puis les plus proches). */
const FIRST = 6;

/**
 * « Excursions » : aucune source libre ne liste les excursions ni leurs prix, donc l'app n'en invente pas. Un type = une
 * recherche web neutre (type, ville, mois) ; les guides et agences viennent d'OpenStreetMap, d'après l'étiquette seulement.
 */
export function ExcursionsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <ExcursionsContent ctx={ctx} />;
}

function ExcursionsContent({ ctx }: { ctx: TripContext }) {
  const { tripId } = ctx;
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const stay = useStayCatalog(ctx);
  const { placeName, stay: dates } = useDiscoverData(ctx);
  const guides = useMemo(() => areaGuides(stay.area), [stay.area]);
  const [all, setAll] = useState(false);
  const shown = all ? guides : guides.slice(0, FIRST);
  const when = dates ? stayMonthLabel(dates.start) : '';

  const fail = () => toast.show(t('planning.excursion.find.cannotOpen'), { tone: 'danger' });
  const search = async (kind: ExcursionKind) => {
    if (!(await openEventLink(webSearchUrl(excursionSearchQuery(kind, placeName, when))))) fail();
  };
  const openSite = async ({ place }: Venue) => {
    if (!place.website || !(await openOfficialLink(place.website))) fail();
  };

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('planning.excursion.find.title')}
          subtitle={placeName || undefined}
          back
          right={
            <InfoButton
              title={t('planning.excursion.find.infoTitle')}
              lines={[t('planning.excursion.find.info1'), t('planning.excursion.find.info2'), t('planning.excursion.find.info3')]}
              testID="excursions-info"
            />
          }
        />
      }
      testID="excursions-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <View style={{ gap: spacing.sm }}>
        <Button
          title={t('planning.excursion.find.booked')}
          icon="calendar-outline"
          variant="accent"
          fullWidth
          onPress={() => router.push(newExcursionPath(tripId))}
          testID="excursions-booked"
        />
        <Button
          title={t('planning.excursion.find.readBooking')}
          icon="mail-open-outline"
          variant="secondary"
          fullWidth
          onPress={() => router.push(`/trip/${tripId}/tickets/new?for=program&mail=1`)}
          testID="excursions-read-booking"
        />
        </View>
        <StopSwitcher trip={ctx.trip} />

        {/* --- Un type = une recherche web neutre ------------------------------------ */}
        <Card testID="excursions-kinds">
          <View style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.icon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
              <Icon name="search-outline" size={22} tone="primary" />
            </View>
            <View style={styles.flex}>
              <Text variant="headline">{t('planning.excursion.find.open')}</Text>
              <Text variant="footnote" tone="secondary">
                {t('planning.excursion.find.hint')}
              </Text>
            </View>
          </View>
          <View style={[styles.row, styles.wrap, { gap: spacing.sm, marginTop: spacing.md }]}>
            {EXCURSION_KINDS.map((kind) => {
              const what = kind === 'other' ? t('planning.types.other') : excursionKindLabel(kind);
              return (
                <Chip
                  key={kind}
                  label={what}
                  icon={EXCURSION_ICONS[kind]}
                  onPress={() => void search(kind)}
                  accessibilityLabel={t('planning.excursion.find.searchA11y', { what, place: placeName, when })}
                  testID={`excursions-search-${kind}`}
                />
              );
            })}
          </View>
        </Card>

        {/* --- Guides et agences d'OpenStreetMap ---------------------------------------- */}
        <View style={{ gap: spacing.sm }} testID="excursions-guides">
          <Text variant="title2" accessibilityRole="header">
            {t('planning.excursion.find.guides')}
          </Text>
          <CatalogStatus stay={stay} when="pending" />
          {guides.length === 0 ? (
            stay.area?.parts.guide ? (
              <Text variant="footnote" tone="secondary" testID="excursions-no-guides">
                {t('planning.excursion.find.none')}
              </Text>
            ) : null
          ) : (
            <Card padding="none">
              {shown.map((guide, index) => {
                const facts = [kindLabel(guide.place.kind), formatDistance(guide.distanceMeters)].join(' · ');
                return (
                  <View key={guide.place.id}>
                    {index > 0 ? <Divider inset={spacing.md} /> : null}
                    <ListRow
                      title={guide.place.name}
                      subtitle={facts}
                      onPress={() => router.push(placePath(tripId, guide.place.id))}
                      accessibilityLabel={`${t('planning.excursion.find.openA11y', { name: guide.place.name })}. ${facts}`}
                      chevron={!guide.place.website}
                      right={
                        guide.place.website ? (
                          <IconButton
                            icon="globe-outline"
                            tone="primary"
                            onPress={() => void openSite(guide)}
                            accessibilityLabel={t('planning.excursion.find.siteA11y', { name: guide.place.name })}
                            testID={`excursions-site-${guide.place.id}`}
                          />
                        ) : undefined
                      }
                      testID={`excursions-guide-${guide.place.id}`}
                    />
                  </View>
                );
              })}
            </Card>
          )}
          {guides.length > FIRST && !all ? (
            <Button
              title={tn('planning.excursion.find.all', guides.length - FIRST)}
              variant="ghost"
              icon="chevron-down"
              onPress={() => setAll(true)}
              testID="excursions-more-guides"
            />
          ) : null}
        </View>
        <Text variant="caption" tone="tertiary" align="center">
          {t('discover.osm.credit')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
