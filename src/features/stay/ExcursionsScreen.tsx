import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { webSearchUrl } from '@/data/transport/build';
import { excursionKindsFor, excursionSearchQuery, type ExcursionKind } from '@/domain/excursion';
import { formatDistance } from '@/domain/itinerary';
import { areaGuides, type Venue } from '@/domain/tripCatalog';
import { kindLabel, placePath } from '@/features/discover/discoverDisplay';
import { drawing } from '@/features/discover/explore';
import { PictureGrid, PicturePage } from '@/features/discover/PicturePage';
import { PictureTile } from '@/features/discover/PictureTile';
import { RoundIcon } from '@/features/discover/RoundIcon';
import { stayMonthLabel } from '@/features/discover/seasonalDisplay';
import { useDiscoverData } from '@/features/discover/useDiscoverData';
import { excursionKindLabel, newExcursionPath } from '@/features/planning/excursionDisplay';
import { StopSwitcher } from '@/features/roadtrip/StopSwitcher';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { openEventLink } from '@/services/localEvents';
import { openOfficialLink } from '@/services/officialLinks';
import { BrandTitle, Button, Card, Divider, elevation, Icon, IconButton, ListRow, PressableScale, Sheet, Text, useTheme, useToast } from '@/ui';
import { brand } from '@/ui/brand';
import { outingColors } from '@/ui/familyColors';

import { CatalogStatus } from './CatalogStatus';
import { useStayCatalog } from './useStayCatalog';

/** Guides et agences montrés d'abord (les guides, puis les plus proches). */
const FIRST = 6;

const ART: Record<ExcursionKind, string> = {
  boat: 'boatTrip',
  safari: 'safari',
  hike: 'guidedHike',
  snowmobile: 'snowmobile',
  sledDogs: 'sledDogs',
  sleigh: 'sleighRide',
  dayTrip: 'dayTrip',
  other: 'balloon',
};

/**
 * « Excursions » : aucune source libre ne liste les excursions ni leurs prix, donc l'app n'en invente pas. Une image = une
 * recherche web neutre (type, ville, mois) ; les guides et agences viennent d'OpenStreetMap, d'après l'étiquette seulement.
 */
export function ExcursionsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <ExcursionsContent ctx={ctx} />;
}

function ExcursionsContent({ ctx }: { ctx: TripContext }) {
  const { tripId } = ctx;
  const theme = useTheme();
  const { radius, spacing } = theme;
  const toast = useToast();
  const stay = useStayCatalog(ctx);
  const { placeName, stay: dates, center } = useDiscoverData(ctx);
  const guides = useMemo(() => areaGuides(stay.area), [stay.area]);
  const [all, setAll] = useState(false);
  const [info, setInfo] = useState(false);
  const kinds = useMemo(() => excursionKindsFor(center, dates?.start ?? null), [center, dates?.start]);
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
    <PicturePage
      title={placeName && placeName.length <= 22 ? t('planning.excursion.find.question', { city: placeName }) : t('planning.excursion.find.questionHere')}
      colors={outingColors.excursions}
      info={<RoundIcon icon="information" onPress={() => setInfo(true)} accessibilityLabel={t('common.moreInfo', { title: t('planning.excursion.find.infoTitle') })} testID="excursions-info" />}
      testID="excursions-screen">
      <StopSwitcher trip={ctx.trip} />

      {/* --- Une image = une recherche web neutre --------------------------------- */}
      <View style={{ gap: spacing.sm }}>
        <PictureGrid testID="excursions-kinds">
          {kinds.map((kind, index) => (
            <PictureTile
              key={kind}
              art={drawing(ART[kind])}
              label={t(`planning.excursion.find.tiles.${kind}`)}
              colors={outingColors[kind]}
              external
              wide={kinds.length % 2 === 1 && index === kinds.length - 1}
              onPress={() => void search(kind)}
              accessibilityLabel={t('planning.excursion.find.searchA11y', { what: kind === 'other' ? t('planning.types.other') : excursionKindLabel(kind), place: placeName, when })}
              testID={`excursions-search-${kind}`}
            />
          ))}
        </PictureGrid>
        <Text variant="caption" tone="tertiary" align="center">
          {t('planning.excursion.find.hint')}
        </Text>
      </View>

      {/* --- Déjà réservée : la ranger, à la main ou depuis la confirmation -------- */}
      <View style={{ gap: spacing.xs }}>
        <PressableScale
          haptic="light"
          onPress={() => router.push(newExcursionPath(tripId))}
          accessibilityRole="button"
          accessibilityLabel={`${t('planning.excursion.find.booked')} ${t('planning.excursion.find.bookedHint')}`}
          style={[styles.booked, elevation(theme, 'md'), { backgroundColor: brand.colors.soleil, borderRadius: radius.xl, paddingHorizontal: spacing.lg, gap: spacing.md }]}
          testID="excursions-booked">
          <Icon name="ticket" size={32} color={brand.colors.nuit} />
          <View style={styles.flex}>
            <BrandTitle size={22} color={brand.colors.nuit}>
              {t('planning.excursion.find.booked')}
            </BrandTitle>
            <Text variant="footnote" weight="medium" style={{ color: brand.colors.nuit }}>
              {t('planning.excursion.find.bookedHint')}
            </Text>
          </View>
        </PressableScale>
        <Button
          title={t('planning.excursion.find.readBooking')}
          icon="mail-open-outline"
          variant="ghost"
          size="sm"
          onPress={() => router.push(`/trip/${tripId}/tickets/new?for=program&mail=1`)}
          testID="excursions-read-booking"
        />
      </View>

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
                    left={
                      <View style={[styles.icon, { backgroundColor: outingColors[guide.place.kind === 'guide' ? 'hike' : 'dayTrip'].fill }]}>
                        <Icon name={guide.place.kind === 'guide' ? 'walk' : 'briefcase'} size={22} color={outingColors.hike.ink} />
                      </View>
                    }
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
      <Sheet visible={info} onClose={() => setInfo(false)} title={t('planning.excursion.find.infoTitle')} testID="excursions-info-sheet">
        <View style={{ gap: spacing.md, paddingBottom: spacing.lg }}>
          {[t('planning.excursion.find.info1'), t('planning.excursion.find.info2'), t('planning.excursion.find.info3')].map((line) => (
            <Text key={line} variant="callout">
              {line}
            </Text>
          ))}
        </View>
      </Sheet>
    </PicturePage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  booked: { minHeight: 76, flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
