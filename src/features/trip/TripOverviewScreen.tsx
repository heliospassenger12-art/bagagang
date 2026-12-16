import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { countdownLabel, formatDateRange, timeZoneLabel, todayISO, tripDurationDays, tripStatus } from '@/domain/dates';
import { getCurrency } from '@/domain/money';
import type { Visibility } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { discoverPath } from '@/features/discover/discoverDisplay';
import { memoriesPath } from '@/features/memories';
import { OfflineBanner } from '@/features/offline';
import { transportPath } from '@/features/transport';
import { wantsTransportIdeas } from '@/domain/transport';
import { orderedTripTiles, type TripTile } from '@/domain/tripTiles';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { deleteTrip } from '@/services/trips';
import {
  Badge,
  Button,
  Card,
  confirm,
  COVERS,
  Icon,
  IconButton,
  InfoButton,
  Text,
  useSafeInsets,
  useTheme,
  useToast,
  VISIBILITY_ORDER,
  visibilityMeta,
  tileColors,
  type TileColor,
} from '@/ui';


import { CoverParticipants } from './CoverParticipants';
import { CurrentUserChip } from './CurrentUserChip';
import { NextStepCard } from './NextStepCard';
import { SimulationBanner } from './SimulationBanner';
import { tripDeleteMessage } from './tripDeleteMessage';
import { TripUnavailable } from './TripUnavailable';

/** Icônes des raccourcis : chacune existe en version pleine et en contour (`-outline`). */
type TileIcon = 'document-text' | 'calendar' | 'bulb' | 'ticket' | 'map' | 'compass' | 'navigate' | 'heart' | 'mail' | 'film' | 'cloud-done';

const COVER_HEIGHT = 264;

const VISIBILITY_HINTS: Record<Visibility, 'common.visibility.privateHint' | 'common.visibility.groupHint' | 'common.visibility.customHint'> = {
  private: 'common.visibility.privateHint',
  group: 'common.visibility.groupHint',
  custom: 'common.visibility.customHint',
};

/**
 * Onglet « Voyage » : la page d'accueil d'un voyage. Couverture, « Salut {prénom} ! »,
 * participants sur la photo (sous les dates), grille de raccourcis (une icône colorée, un mot), infos en une ligne, explication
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
  // `fill` : couleur de l'intérieur de l'icône (null = couleur principale, ex. la flèche des transports).
  // `flash` : tuile entière en couleur vive (« Documents légaux », à retrouver d'un coup d'œil).
  type Tile = { icon: TileIcon; fill: TileColor | null; title: string; hint: string; href: string; testID: string; flash?: boolean };
  const TILES: Record<TripTile, Tile> = {
    documents: { icon: 'document-text', fill: 'flash', flash: true, title: t('entry.screenTitle'), hint: t('entry.tileHint'), href: `/trip/${tripId}/documents`, testID: 'open-documents' },
    planning: { icon: 'calendar', fill: 'white', title: t('trip.overview.planning'), hint: t('trip.overview.planningHint'), href: `/trip/${tripId}/planning`, testID: 'open-planning' },
    wishes: { icon: 'bulb', fill: 'yellow', title: t('trip.overview.wishes'), hint: t('trip.overview.wishesHint'), href: `/trip/${tripId}/wishes`, testID: 'open-wishes' },
    tickets: { icon: 'ticket', fill: 'orange', title: t('trip.overview.tickets'), hint: t('trip.overview.ticketsHint'), href: `/trip/${tripId}/tickets`, testID: 'open-tickets' },
    itinerary: { icon: 'map', fill: 'beige', title: t('trip.overview.itinerary'), hint: t('trip.overview.itineraryHint'), href: `/trip/${tripId}/itinerary`, testID: 'open-itinerary' },
    discover: { icon: 'compass', fill: 'offWhite', title: t('trip.overview.discover'), hint: t('discover.entryA11y'), href: discoverPath(tripId), testID: 'open-discover' },
    transport: { icon: 'navigate', fill: null, title: t('trip.overview.transport'), hint: t('transport.entryA11y'), href: transportPath(tripId), testID: 'open-transport' },
    memories: { icon: 'heart', fill: 'red', title: t('trip.overview.memories'), hint: t('trip.overview.memoriesHint'), href: memoriesPath({ tripId }), testID: 'open-trip-memories' },
    postcards: { icon: 'mail', fill: 'paleYellow', title: t('trip.overview.postcards'), hint: t('trip.overview.postcardsHint'), href: `/trip/${tripId}/postcards`, testID: 'open-postcards' },
    montage: { icon: 'film', fill: 'white', title: t('trip.overview.montage'), hint: t('trip.overview.montageHint'), href: `/trip/${tripId}/montage`, testID: 'open-montage' },
    offline: { icon: 'cloud-done', fill: 'lightGray', title: t('trip.overview.offline'), hint: t('trip.overview.offlineHint'), href: `/trip/${tripId}/offline`, testID: 'open-offline' },
  };
  // Avant, pendant, après le voyage : ce qui sert maintenant passe devant (src/domain/tripTiles.ts).
  const status = tripStatus(trip, todayISO(new Date(), trip.timezone));
  // Toutes les icônes sont visibles (pas de « Plus ») ; l'ordre suit le moment du voyage.
  const tiles: Tile[] = orderedTripTiles(status, wantsTransportIdeas(trip)).map((key) => TILES[key]);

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
            {/* --- Participants, sur la photo sous les dates -------------------- */}
            <View style={{ marginTop: spacing.sm }}>
              <CoverParticipants trip={trip} members={members} me={me} deviceUserId={deviceUserId} />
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
                onPress={() => router.push(tile.href)}
                accessibilityLabel={`${tile.title}. ${tile.hint}`}
                style={[styles.tile, tile.flash ? { backgroundColor: tileColors.flash } : null]}
                testID={tile.testID}>
                <View style={[styles.tileInner, { gap: spacing.xs }]}>
                  <View
                    style={[
                      styles.entryIcon,
                      { backgroundColor: tile.flash ? tileColors.white : colors.primarySoft, borderRadius: radius.md },
                    ]}>
                    {tile.flash ? (
                      <Icon name={tile.icon} size={24} color={tileColors.flash} />
                    ) : (
                      // Icône pleine colorée, puis son contour par-dessus dans la couleur principale.
                      <View style={styles.tileGlyph}>
                        <Icon name={tile.icon} size={24} color={tile.fill ? tileColors[tile.fill] : colors.primary} />
                        <Icon name={`${tile.icon}-outline`} size={24} tone="primary" style={StyleSheet.absoluteFill} />
                      </View>
                    )}
                  </View>
                  <Text
                    variant="footnote"
                    weight={tile.flash ? 'bold' : 'semibold'}
                    align="center"
                    numberOfLines={tile.flash ? 2 : 1}
                    adjustsFontSizeToFit={!tile.flash}
                    style={tile.flash ? { color: tileColors.white } : null}>
                    {tile.title}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </View>

        <View style={{ paddingHorizontal: spacing.lg }}>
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
  tileGlyph: { width: 24, height: 24 },
  entryIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
