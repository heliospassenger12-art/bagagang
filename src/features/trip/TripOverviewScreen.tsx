import { router } from 'expo-router';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { countdownLabel, formatDateRange, timeZoneLabel, todayISO, tripDurationDays, tripStatus } from '@/domain/dates';
import { getCurrency } from '@/domain/money';
import type { Visibility } from '@/domain/types';
import { CallButton } from '@/features/calls';
import { errorMessage } from '@/features/common/errorMessage';
import { discoverPath } from '@/features/discover/discoverDisplay';
import { memoriesPath } from '@/features/memories';
import { OfflineBanner } from '@/features/offline';
import { transportPath } from '@/features/transport';
import { wantsTransportIdeas } from '@/domain/transport';
import { MAIN_TILE_COUNT, orderedTripTiles, type TripTile } from '@/domain/tripTiles';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { deleteTrip } from '@/services/trips';
import {
  Avatar,
  Badge,
  Button,
  Card,
  confirm,
  COVERS,
  Divider,
  Icon,
  IconButton,
  InfoButton,
  ListRow,
  SectionHeader,
  Text,
  useSafeInsets,
  useTheme,
  useToast,
  VISIBILITY_ORDER,
  visibilityMeta,
  type IconName,
} from '@/ui';

import { CurrentUserChip } from './CurrentUserChip';
import { NextStepCard } from './NextStepCard';
import { SimulationBanner } from './SimulationBanner';
import { tripDeleteMessage } from './tripDeleteMessage';
import { TripUnavailable } from './TripUnavailable';

const COVER_HEIGHT = 220;

const VISIBILITY_HINTS: Record<Visibility, 'common.visibility.privateHint' | 'common.visibility.groupHint' | 'common.visibility.customHint'> = {
  private: 'common.visibility.privateHint',
  group: 'common.visibility.groupHint',
  custom: 'common.visibility.customHint',
};

/**
 * Onglet « Voyage » : la page d'accueil d'un voyage. Couverture, « Salut {prénom} ! »,
 * grille de raccourcis (une icône, un mot), participants, infos en une ligne, explication
 * privé / partagé derrière un « i », suppression (créateur seulement). Modifier = crayon en haut.
 */
export function TripOverviewScreen() {
  const theme = useTheme();
  const toast = useToast();
  const insets = useSafeInsets();
  const context = useTripContext();
  const deviceUserId = useSession((state) => state.deviceUserId);
  const { colors, spacing, radius } = theme;
  // Cartes postales et montages cités dans la confirmation de suppression : `tripDeleteMessage` ne
  // compte que ceux que l'identité affichée voit, jamais les éléments privés d'un autre participant.
  const viewedTripId = context?.tripId ?? null;
  const tripPostcards = useRows('postcards', (row) => row.tripId === viewedTripId, [viewedTripId]);
  const tripMontages = useRows('montages', (row) => row.tripId === viewedTripId, [viewedTripId]);
  const [showAllTiles, setShowAllTiles] = useState(false);

  if (!context) return <TripUnavailable edges={['top']} />;
  const { trip, tripId, me, members } = context;

  const isCreator = me.id === trip.createdBy;
  const currency = getCurrency(trip.baseCurrency);
  const days = tripDurationDays(trip.startDate, trip.endDate);

  const backHome = () => router.dismissTo('/');

  const removeTrip = async () => {
    const confirmed = await confirm({
      title: t('trip.overview.deleteConfirmTitle', { name: trip.name }),
      message: tripDeleteMessage(trip, me.id, { postcards: tripPostcards, montages: tripMontages }),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      // On quitte d'abord l'écran : il ne doit pas afficher « voyage introuvable » pendant la suppression.
      backHome();
      await deleteTrip(tripId, me.id);
      haptics.success();
      toast.show(t('trip.overview.deleted'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  // Raccourcis : une icône et un mot. L'explication reste dans l'annonce VoiceOver.
  type Tile = { icon: IconName; title: string; hint: string; href: string | null; testID: string };
  const TILES: Record<TripTile, Tile> = {
    planning: { icon: 'calendar-outline', title: t('trip.overview.planning'), hint: t('trip.overview.planningHint'), href: `/trip/${tripId}/planning`, testID: 'open-planning' },
    wishes: { icon: 'bulb-outline', title: t('trip.overview.wishes'), hint: t('trip.overview.wishesHint'), href: `/trip/${tripId}/wishes`, testID: 'open-wishes' },
    tickets: { icon: 'ticket-outline', title: t('trip.overview.tickets'), hint: t('trip.overview.ticketsHint'), href: `/trip/${tripId}/tickets`, testID: 'open-tickets' },
    itinerary: { icon: 'map-outline', title: t('trip.overview.itinerary'), hint: t('trip.overview.itineraryHint'), href: `/trip/${tripId}/itinerary`, testID: 'open-itinerary' },
    discover: { icon: 'compass-outline', title: t('trip.overview.discover'), hint: t('discover.entryA11y'), href: discoverPath(tripId), testID: 'open-discover' },
    transport: { icon: 'navigate-outline', title: t('trip.overview.transport'), hint: t('transport.entryA11y'), href: transportPath(tripId), testID: 'open-transport' },
    memories: { icon: 'heart-outline', title: t('trip.overview.memories'), hint: t('trip.overview.memoriesHint'), href: memoriesPath({ tripId }), testID: 'open-trip-memories' },
    postcards: { icon: 'mail-outline', title: t('trip.overview.postcards'), hint: t('trip.overview.postcardsHint'), href: `/trip/${tripId}/postcards`, testID: 'open-postcards' },
    montage: { icon: 'film-outline', title: t('trip.overview.montage'), hint: t('trip.overview.montageHint'), href: `/trip/${tripId}/montage`, testID: 'open-montage' },
    offline: { icon: 'cloud-done-outline', title: t('trip.overview.offline'), hint: t('trip.overview.offlineHint'), href: `/trip/${tripId}/offline`, testID: 'open-offline' },
  };
  // Avant, pendant, après le voyage : ce qui sert maintenant passe devant (src/domain/tripTiles.ts).
  const status = tripStatus(trip, todayISO(new Date(), trip.timezone));
  const allTiles: Tile[] = orderedTripTiles(status, wantsTransportIdeas(trip)).map((key) => TILES[key]);
  // Moins de choses à l'écran : l'essentiel d'abord, le reste derrière « Plus ».
  const tiles = showAllTiles
    ? [...allTiles, { icon: 'chevron-up' as IconName, title: t('trip.overview.less'), hint: t('trip.overview.lessHint'), href: null, testID: 'tiles-less' }]
    : [
        ...allTiles.slice(0, MAIN_TILE_COUNT),
        { icon: 'ellipsis-horizontal' as IconName, title: t('trip.overview.more'), hint: t('trip.overview.moreHint'), href: null, testID: 'tiles-more' },
      ];

  const privacyLines = [
    t('trip.overview.privacyBody'),
    ...VISIBILITY_ORDER.map((visibility) => `${visibilityMeta(theme, visibility).label} : ${t(VISIBILITY_HINTS[visibility])}`),
    t('trip.overview.privacyFooter'),
  ];

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]} testID="trip-overview">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        // La couverture monte sous l'heure et la batterie : pas de marge automatique en haut.
        contentInsetAdjustmentBehavior="never">
        {/* --- Couverture ------------------------------------------------- */}
        <View style={[styles.cover, { height: COVER_HEIGHT + insets.top, backgroundColor: colors.surfaceAlt }]}>
          {/* Largeur et hauteur explicites : sans elles, l'image garde sa taille d'origine et déborde. */}
          <Image
            source={COVERS[trip.coverKey]}
            resizeMode="cover"
            accessibilityLabel={t('trip.overview.coverLabel')}
            style={styles.coverImage}
          />
          {/* Voile sombre : le texte blanc reste lisible quelle que soit l'illustration. */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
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
            <CurrentUserChip members={members} />
          </View>
          <View style={[styles.coverText, { padding: spacing.lg, gap: spacing.xs }]}>
            <Text variant="largeTitle" tone="inverse" numberOfLines={2} accessibilityRole="header">
              {trip.name}
            </Text>
            {trip.destination ? (
              <View style={[styles.inline, { gap: spacing.xs }]}>
                <Icon name="location" size={16} tone="inverse" />
                <Text variant="callout" tone="inverse" numberOfLines={1} style={styles.flexShrink}>
                  {trip.destination}
                </Text>
              </View>
            ) : null}
            <View style={[styles.inline, { gap: spacing.sm, marginTop: spacing.xs }]}>
              <Text variant="subhead" tone="inverse" weight="medium">
                {formatDateRange(trip.startDate, trip.endDate)}
              </Text>
              <Badge text={countdownLabel(trip)} tone="accent" />
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.lg }}>
          <OfflineBanner />
          {/* --- Salut ! (changer d'identité pour tester : pastille en haut à droite) -- */}
          <View style={{ gap: spacing.sm }}>
            <Text variant="title" accessibilityRole="header" testID="trip-hello">
              {t('trip.overview.hello', { name: me.name })}
            </Text>
            <SimulationBanner />
          </View>

          {/* --- Une seule suggestion, au bon moment (inviter, une envie, organiser…) -- */}
          <NextStepCard key={me.id} ctx={context} />

          {/* --- Raccourcis : une grille d'icônes ------------------------------ */}
          <View style={[styles.grid, { gap: spacing.sm }]} testID="trip-shortcuts">
            {tiles.map((tile) => (
              <Card
                key={tile.testID}
                padding="sm"
                onPress={() => (tile.href ? router.push(tile.href) : setShowAllTiles(!showAllTiles))}
                accessibilityLabel={`${tile.title}. ${tile.hint}`}
                style={styles.tile}
                testID={tile.testID}>
                <View style={[styles.tileInner, { gap: spacing.xs }]}>
                  <View style={[styles.entryIcon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
                    <Icon name={tile.icon} size={24} tone="primary" />
                  </View>
                  <Text variant="footnote" weight="semibold" align="center" numberOfLines={1} adjustsFontSizeToFit>
                    {tile.title}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </View>

        {/* --- Participants ------------------------------------------------ */}
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader
            title={`${t('trip.overview.participants')} · ${members.length}`}
            actionLabel={t('trip.overview.manageParticipants')}
            onAction={() => router.push(`/trip/${tripId}/edit`)}
          />
          <Card padding="none">
            {members.map((user, index) => {
              const role =
                user.id === trip.createdBy
                  ? t('trip.overview.roleCreator')
                  : user.id === deviceUserId
                    ? t('trip.overview.roleDevice')
                    : user.isSimulated
                      ? t('trip.overview.roleSimulated')
                      : undefined;
              return (
                <View key={user.id}>
                  {index > 0 ? <Divider inset={spacing.lg + 40 + spacing.md} /> : null}
                  <ListRow
                    title={user.id === deviceUserId ? t('trip.identity.meSuffix', { name: user.name }) : user.name}
                    subtitle={role}
                    left={<Avatar name={user.name} color={user.color} size={40} />}
                    right={
                      user.id === me.id ? (
                        <Badge text={t('trip.overview.currentIdentity')} tone="primary" />
                      ) : (
                        // `key` : la feuille d'appel repart de zéro quand on change d'identité (« Je suis… »).
                        <CallButton key={me.id} person={user} viewer={me} />
                      )
                    }
                  />
                </View>
              );
            })}
            <Divider inset={spacing.lg + 40 + spacing.md} />
            <ListRow
              title={t('account.invite.entry')}
              left={
                <View style={[styles.inviteIcon, { backgroundColor: colors.primarySoft }]}>
                  <Icon name="person-add-outline" size={20} tone="primary" />
                </View>
              }
              onPress={() => router.push(`/trip/${tripId}/invite`)}
              accessibilityLabel={t('account.invite.entryA11y')}
              chevron
              testID="trip-invite"
            />
          </Card>

          {/* --- Durée, devise, fuseau : une seule ligne -------------------- */}
          <View style={[styles.facts, { gap: spacing.md, marginTop: spacing.lg }]} testID="trip-facts">
            <View style={[styles.inline, { gap: spacing.xs }]} accessible accessibilityLabel={`${t('trip.overview.duration')} : ${tn('trip.overview.durationDays', days)}`}>
              <Icon name="hourglass-outline" size={16} tone="secondary" />
              <Text variant="footnote" tone="secondary">
                {tn('trip.overview.durationDays', days)}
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

          {/* --- Supprimer (le créateur seulement ; modifier = crayon en haut) -- */}
          {isCreator ? (
            <Button
              title={t('trip.overview.delete')}
              onPress={() => void removeTrip()}
              variant="ghost"
              icon="trash-outline"
              fullWidth
              style={{ marginTop: spacing.lg }}
              testID="trip-delete"
            />
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  inviteIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  inline: { flexDirection: 'row', alignItems: 'center' },
  cover: { overflow: 'hidden' },
  coverImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  coverBar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coverText: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // Trois tuiles par ligne (deux espaces de 8 pt entre elles).
  tile: { width: '31.5%', flexGrow: 1 },
  tileInner: { alignItems: 'center' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' },
  entryIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
