import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useTripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { countdownLabel, timeZoneLabel, todayISO, tripDurationDays, tripStatus } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import { getCurrency } from '@/domain/money';
import type { Visibility } from '@/domain/types';
import { MustSeeStrip } from '@/features/discover/MustSeeStrip';
import { WhatToDo } from '@/features/discover/WhatToDo';
import { ArrivalsCard } from '@/features/account/ArrivalsCard';
import { JourneyTripCard } from '@/features/journey/JourneyTripCard';
import { PositionTripCard } from '@/features/position/PositionTripCard';
import { OfflineBanner } from '@/features/offline';
import { TodayWeather } from '@/features/weather';
import { t, tn } from '@/i18n';
import {
  Badge,
  Card,
  Icon,
  IconButton,
  InfoButton,
  Text,
  useReveal,
  useSafeInsets,
  useTheme,
  VISIBILITY_ORDER,
  visibilityMeta,
} from '@/ui';


import { CoverParticipants } from './CoverParticipants';
import { CurrentUserChip } from './CurrentUserChip';
import { KeepTripCard } from './KeepTripCard';
import { NewsCard } from './NewsCard';
import { NextStepCard } from './NextStepCard';
import { PrepSection } from './PrepCard';
import { TripCoverImage } from './TripCoverImage';
import { TodayCard } from './TodayCard';
import { TripMenu } from './TripMenu';
import { TripUnavailable } from './TripUnavailable';
import { routeLabel } from '@/domain/roadTrip';
import { RouteCard } from '@/features/roadtrip/RouteCard';
import { CatalogCard } from '@/features/stay/CatalogCard';

const COVER_HEIGHT = 264;

const VISIBILITY_HINTS: Record<Visibility, 'common.visibility.privateHint' | 'common.visibility.groupHint' | 'common.visibility.customHint'> = {
  private: 'common.visibility.privateHint',
  group: 'common.visibility.groupHint',
  custom: 'common.visibility.customHint',
};

/**
 * Onglet « Voyage » : la page d'accueil d'un voyage. Couverture (nom, dates, participants), le fil « Préparer le
 * voyage » tant qu'il reste une étape (`PrepSection`), le menu en lignes (`TripMenu`), les lieux à ne pas manquer, puis les infos en une ligne et l'explication privé / partagé derrière un « i ». Modifier = crayon en haut.
 */
export function TripOverviewScreen() {
  const theme = useTheme();
  const insets = useSafeInsets();
  const context = useTripContext();
  const deviceUserId = useSession((state) => state.deviceUserId);
  const { colors, spacing } = theme;
  const { scroller, frame, onScroll, reveal } = useReveal(spacing.lg);
  if (!context) return <TripUnavailable edges={['top']} />;
  const { trip, tripId, me, members } = context;

  const currency = getCurrency(trip.baseCurrency);
  const duration = trip.oneWay ? t('trip.form.oneWay') : tn('trip.overview.durationDays', tripDurationDays(trip.startDate, trip.endDate));

  const backHome = () => router.dismissTo('/');

  const status = tripStatus(trip, todayISO(new Date(), trip.timezone));

  const privacyLines = [
    t('trip.overview.privacyBody'),
    ...VISIBILITY_ORDER.map((visibility) => `${visibilityMeta(theme, visibility).label} : ${t(VISIBILITY_HINTS[visibility])}`),
    t('trip.overview.privacyFooter'),
  ];

  return (
    <View ref={frame} style={[styles.flex, { backgroundColor: colors.background }]} testID="trip-overview">
      <ScrollView
        ref={scroller}
        onScroll={onScroll}
        scrollEventThrottle={32}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        // La couverture monte sous l'heure et la batterie : pas de marge automatique en haut.
        contentInsetAdjustmentBehavior="never">
        {/* --- Couverture ------------------------------------------------- */}
        <View style={[styles.cover, { height: COVER_HEIGHT + insets.top, backgroundColor: colors.surfaceAlt }]}>
          {/* Largeur et hauteur explicites : sans elles, l'image garde sa taille d'origine et déborde. */}
          <TripCoverImage trip={trip} accessibilityLabel={t('trip.overview.coverLabel')} style={styles.coverImage} />
          {/* Voile sombre : le texte blanc reste lisible quelle que soit l'illustration. */}
          <LinearGradient colors={['transparent', colors.overlay, colors.overlay]} locations={[0, 0.42, 1]} style={StyleSheet.absoluteFill} />
          <View style={[styles.coverBar, { paddingTop: insets.top + spacing.xs, paddingHorizontal: spacing.md }]}>
            <IconButton
              icon="chevron-back"
              onPress={backHome}
              accessibilityLabel={t('trip.overview.back')}
              tone="inverse"
              filled
              testID="trip-back"
            />
            <View style={styles.flex} />
            <IconButton
              icon="create-outline"
              onPress={() => router.push(`/trip/${tripId}/edit`)}
              accessibilityLabel={t('trip.overview.edit')}
              tone="inverse"
              filled
              testID="trip-edit"
            />
            <CurrentUserChip onPhoto />
          </View>
          <View style={[styles.coverText, { padding: spacing.lg, gap: spacing.xs }]}>
            <Text variant="largeTitle" tone="inverse" numberOfLines={2} accessibilityRole="header">
              {trip.name}
            </Text>
            {trip.destination && routeLabel(trip.destination) !== trip.name ? (
              <View style={[styles.inline, { gap: spacing.xs }]}>
                <Icon name="location" size={16} tone="inverse" />
                <Text variant="callout" tone="inverse" numberOfLines={1} style={styles.flexShrink}>
                  {routeLabel(trip.destination)}
                </Text>
              </View>
            ) : null}
            <View style={[styles.inline, styles.wrap, { columnGap: spacing.sm, rowGap: spacing.xs, marginTop: spacing.xs }]}>
              <Text variant="subhead" tone="inverse" weight="medium">
                {formatTripDates(trip)}
              </Text>
              <Badge text={countdownLabel(trip)} tone="accent" />
              {/* Sur place : « je prends le parapluie ? », sans rien chercher. */}
              {status === 'ongoing' ? <TodayWeather trip={trip} testID="trip-weather" /> : null}
            </View>
            {/* --- Participants, sur la photo sous les dates -------------------- */}
            <View style={{ marginTop: spacing.sm }}>
              <CoverParticipants trip={trip} members={members} me={me} deviceUserId={deviceUserId} />
            </View>
          </View>
        </View>

        {/* --- Que faire sur place : visible sans descendre -- */}
        {status !== 'past' ? <WhatToDo key={`todo-${me.id}`} ctx={context} /> : null}
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.lg }}>
          <OfflineBanner />
          {status !== 'past' ? <KeepTripCard trip={trip} /> : null}
          {/* --- Seulement quand quelqu'un voyage, ou part dans la journée -- */}
          <JourneyTripCard key={`journey-${me.id}`} ctx={context} />
          {/* --- Seulement quand quelqu'un me montre sa position, ou que je montre la mienne -- */}
          <PositionTripCard key={`position-${me.id}`} ctx={context} />
          {/* --- Pendant le voyage : ce qui se passe maintenant, et ensuite -- */}
          {status === 'ongoing' ? <TodayCard key={`today-${me.id}`} ctx={context} /> : null}
          {/* --- Le fil « Préparer le voyage », tant qu'il reste une étape. Puis les nouvelles, sinon UNE suggestion -- */}
          <PrepSection key={`prep-${me.id}`} ctx={context} status={status} onReveal={reveal} />
          <ArrivalsCard tripId={tripId} />
          <NewsCard key={`news-${me.id}`} ctx={context} fallback={<NextStepCard key={me.id} ctx={context} />} />
        </View>

        {/* --- À ne pas manquer : quelques lieux en photos (avant et pendant le voyage) -- */}
        {status !== 'past' ? <MustSeeStrip key={me.id} ctx={context} /> : null}

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.lg }}>
          <RouteCard trip={trip} />
          <TripMenu key={`menu-${me.id}`} ctx={context} status={status} />
          {/* --- Catalogue du séjour : tant qu'il se télécharge (« Revenez plus tard… ») -- */}
          <CatalogCard ctx={context} when="pending" compact />
        </View>

        {/* --- Voyage terminé : son résumé en une image à partager -------------------- */}
        {status === 'past' ? (
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
            <Card onPress={() => router.push(`/trip/${tripId}/recap`)} accessibilityLabel={`${t('recap.entry')}. ${t('recap.entryHint')}`} testID="trip-recap">
              <View style={[styles.inline, { gap: spacing.md }]}>
                <Icon name="sparkles-outline" size={22} tone="primary" />
                <View style={styles.flex}>
                  <Text variant="headline">{t('recap.entry')}</Text>
                  <Text variant="footnote" tone="secondary">
                    {t('recap.entryHint')}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={18} tone="tertiary" />
              </View>
            </Card>
          </View>
        ) : null}

        <View style={{ paddingHorizontal: spacing.lg }}>
          {/* --- Durée, devise, fuseau : une seule ligne -------------------- */}
          <View style={[styles.facts, { gap: spacing.md, marginTop: spacing.lg }]} testID="trip-facts">
            <View style={[styles.inline, { gap: spacing.xs }]} accessible accessibilityLabel={`${t('trip.overview.duration')} : ${duration}`}>
              <Icon name={trip.oneWay ? 'arrow-forward-outline' : 'hourglass-outline'} size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary">
                {duration}
              </Text>
            </View>
            <View style={[styles.inline, { gap: spacing.xs }]} accessible accessibilityLabel={`${t('trip.overview.currency')} : ${currency.code}`}>
              <Icon name="cash-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary">
                {`${currency.code} (${currency.symbol})`}
              </Text>
            </View>
            <View style={[styles.inline, styles.flexShrink, { gap: spacing.xs }]} accessible accessibilityLabel={`${t('trip.overview.timezone')} : ${timeZoneLabel(trip.timezone)}`}>
              <Icon name="time-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flexShrink}>
                {timeZoneLabel(trip.timezone)}
              </Text>
            </View>
          </View>

          {/* --- Privé / partagé : l'explication derrière un « i » ------------- */}
          <View style={{ marginTop: spacing.md }}>
            <InfoButton title={t('trip.overview.privacyTitle')} label={t('trip.overview.privacyTitle')} lines={privacyLines} testID="trip-privacy-info" />
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  cover: { overflow: 'hidden' },
  coverImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  coverBar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coverText: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
});
