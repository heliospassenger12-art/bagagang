import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { countdownLabel, formatDateRange, timeZoneLabel, tripDurationDays } from '@/domain/dates';
import { getCurrency } from '@/domain/money';
import type { Visibility } from '@/domain/types';
import { CallButton } from '@/features/calls';
import { errorMessage } from '@/features/common/errorMessage';
import { DiscoverEntry } from '@/features/discover/DiscoverEntry';
import { TripMemoriesLink } from '@/features/memories';
import { OfflineBanner } from '@/features/offline';
import { TransportShortcut } from '@/features/transport';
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
  ListRow,
  SectionHeader,
  Text,
  useSafeInsets,
  useTheme,
  useToast,
  VISIBILITY_ORDER,
  VisibilityBadge,
  type IconName,
} from '@/ui';

import { CurrentUserChip } from './CurrentUserChip';
import { IdentitySwitcher } from './IdentitySwitcher';
import { tripDeleteMessage } from './tripDeleteMessage';
import { TripUnavailable } from './TripUnavailable';

const COVER_HEIGHT = 220;

const VISIBILITY_HINTS: Record<Visibility, 'common.visibility.privateHint' | 'common.visibility.groupHint' | 'common.visibility.customHint'> = {
  private: 'common.visibility.privateHint',
  group: 'common.visibility.groupHint',
  custom: 'common.visibility.customHint',
};

/**
 * Onglet « Voyage » : la page d'accueil d'un voyage. Couverture, sélecteur
 * « Je suis… », accès au planning et aux billets, rappel du principe
 * privé / partagé, participants et actions (modifier, supprimer).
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
  const { trip, tripId, me, members, usersById } = context;

  const creator = usersById[trip.createdBy];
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

  const entry = (icon: IconName, title: string, hint: string, href: string, testID: string) => (
    <Card onPress={() => router.push(href)} accessibilityLabel={`${title}. ${hint}`} style={styles.flex} testID={testID}>
      <View style={[styles.entryIcon, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
        <Icon name={icon} size={24} tone="primary" />
      </View>
      <Text variant="headline" style={{ marginTop: spacing.md }}>
        {title}
      </Text>
      <Text variant="footnote" tone="secondary" style={{ marginTop: spacing.xs }}>
        {hint}
      </Text>
    </Card>
  );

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
          {/* --- Je suis… -------------------------------------------------- */}
          <Card>
            <IdentitySwitcher members={members} />
          </Card>

          {/* --- Planning et billets --------------------------------------- */}
          <View style={[styles.row, { gap: spacing.md }]}>
            {entry(
              'calendar-outline',
              t('trip.overview.planning'),
              t('trip.overview.planningHint'),
              `/trip/${tripId}/planning`,
              'open-planning',
            )}
            {entry(
              'ticket-outline',
              t('trip.overview.tickets'),
              t('trip.overview.ticketsHint'),
              `/trip/${tripId}/tickets`,
              'open-tickets',
            )}
          </View>

          {/* --- Itinéraire et cartes postales ------------------------------ */}
          <View style={[styles.row, { gap: spacing.md }]}>
            {entry(
              'map-outline',
              t('trip.overview.itinerary'),
              t('trip.overview.itineraryHint'),
              `/trip/${tripId}/itinerary`,
              'open-itinerary',
            )}
            {entry(
              'mail-outline',
              t('trip.overview.postcards'),
              t('trip.overview.postcardsHint'),
              `/trip/${tripId}/postcards`,
              'open-postcards',
            )}
          </View>

          {/* --- Montage vidéo et hors ligne -------------------------------- */}
          <View style={[styles.row, { gap: spacing.md }]}>
            {entry(
              'film-outline',
              t('trip.overview.montage'),
              t('trip.overview.montageHint'),
              `/trip/${tripId}/montage`,
              'open-montage',
            )}
            {entry(
              'cloud-done-outline',
              t('trip.overview.offline'),
              t('trip.overview.offlineHint'),
              `/trip/${tripId}/offline`,
              'open-offline',
            )}
          </View>

          {/* --- Souvenirs de ce voyage (cartes postales, vidéos, albums) ----- */}
          <TripMemoriesLink tripId={tripId} viewerId={me.id} />

          {/* --- Activités proches de la vôtre (Découvrir) ------------------------ */}
          <DiscoverEntry tripId={tripId} />

          {/* --- Comment se déplacer ici ? (masqué si « propre véhicule ») ---------- */}
          <TransportShortcut trip={trip} />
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
          </Card>

          {/* --- Informations ---------------------------------------------- */}
          <SectionHeader title={t('trip.overview.info')} />
          <Card padding="none">
            <ListRow
              title={t('trip.overview.duration')}
              left={<Icon name="hourglass-outline" tone="secondary" />}
              right={<Text tone="secondary">{tn('trip.overview.durationDays', days)}</Text>}
            />
            <Divider inset={spacing.lg} />
            <ListRow
              title={t('trip.overview.currency')}
              left={<Icon name="cash-outline" tone="secondary" />}
              right={<Text tone="secondary">{`${currency.code} (${currency.symbol})`}</Text>}
            />
            <Divider inset={spacing.lg} />
            <ListRow
              title={t('trip.overview.timezone')}
              subtitle={timeZoneLabel(trip.timezone)}
              left={<Icon name="time-outline" tone="secondary" />}
            />
          </Card>

          {/* --- Privé / partagé (rappel, en bas de page) ------------------ */}
          <Card style={{ marginTop: spacing.lg }}>
            <Text variant="title2" accessibilityRole="header">
              {t('trip.overview.privacyTitle')}
            </Text>
            <Text variant="callout" tone="secondary" style={{ marginTop: spacing.xs }}>
              {t('trip.overview.privacyBody')}
            </Text>
            <View style={{ gap: spacing.md, marginTop: spacing.md }}>
              {VISIBILITY_ORDER.map((visibility) => (
                <View key={visibility} style={{ gap: spacing.xs }}>
                  <View style={styles.inline}>
                    <VisibilityBadge visibility={visibility} sharedWithCount={2} long editable={false} />
                  </View>
                  <Text variant="footnote" tone="secondary">
                    {t(VISIBILITY_HINTS[visibility])}
                  </Text>
                </View>
              ))}
            </View>
            <Divider spacing="md" />
            <Text variant="footnote" tone="secondary">
              {t('trip.overview.privacyFooter')}
            </Text>
          </Card>

          {/* --- Actions ---------------------------------------------------- */}
          <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
            <Button
              title={t('trip.overview.edit')}
              onPress={() => router.push(`/trip/${tripId}/edit`)}
              variant="secondary"
              icon="create-outline"
              fullWidth
              testID="trip-edit-button"
            />
            {isCreator ? (
              <Button
                title={t('trip.overview.delete')}
                onPress={() => void removeTrip()}
                variant="danger"
                icon="trash-outline"
                fullWidth
                testID="trip-delete"
              />
            ) : (
              <Text variant="footnote" tone="secondary" align="center">
                {t('trip.overview.onlyCreatorCanDelete', { name: creator?.name ?? '?' })}
              </Text>
            )}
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
  cover: { overflow: 'hidden' },
  coverImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  coverBar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coverText: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  entryIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
