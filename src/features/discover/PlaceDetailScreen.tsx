import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ALL_CATALOG_PLACES } from '@/data/catalog';
import { PARTNER_PROGRAMS } from '@/data/partners';
import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { appleMapsDirectionsUrl, formatDistance, googleMapsDirectionsUrl, haversineMeters } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { bookingCategoryFor, placeBookingLink } from '@/domain/partners';
import { placeFacts } from '@/domain/companions';
import { placePhones } from '@/domain/phone';
import { mealSuggestions, needsOnSiteCheck, scorePlace, slotInstant, type Place } from '@/domain/places';
import { momentStartMinutes } from '@/domain/programDraft';
import type { User } from '@/domain/types';
import { oftenShutThen } from '@/domain/visitHours';
import { errorMessage } from '@/features/common/errorMessage';
import { DetailRow } from '@/features/planning/DetailRow';
import { PartnerMention } from '@/features/partners';
import { capacityLabel, hoursLabel, sportsLabel } from '@/features/stay/stayDisplay';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { openBookingLink } from '@/services/booking';
import { sendPlaceToChat } from '@/services/chatShare';
import { useGangSize, useNeedsAccess } from '@/services/companions';
import { addWish, removeWish } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import {
  AvatarStack,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  EmptyState,
  Icon,
  IconTile,
  Screen,
  ScreenHeader,
  Text,
  useTheme,
  useToast,
} from '@/ui';

import { AddToProgramSheet } from './AddToProgramSheet';
import {
  awayOf,
  CLOSE_BY_M,
  cuisineNames,
  dietLabel,
  durationLabel,
  findPlace,
  placeIcon,
  kindLabel,
  accessLabel,
  placePath,
  priceLabel,
  reasonOf,
  THEME_ICONS,
  themeLabel,
} from './discoverDisplay';
import { EscaleStars, fameOf } from './EscaleStars';
import { familyPath } from './explore';
import { MealRow } from './MealRow';
import { useMyPosition } from './phoneMemory';
import { PlaceLinkButtons } from './PlaceLinkButtons';
import { PlaceMap } from './PlaceMap';
import { PlacePhotoHeader } from './PlacePhotoHeader';
import { clearSlotTarget, slotTargetLabel, useSlotTarget } from './slotTarget';
import { useDiscoverData } from './useDiscoverData';
import { useFullPlace } from './useFullPlace';
import { useGangPlace } from './useGangPlace';
import { useWishShare } from './useWishShare';

/** Fiche d'un lieu : description, durée, horaires, prix, itinéraire, ajout au programme et aux envies. */
export function PlaceDetailScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ placeId?: string | string[]; from?: string | string[] }>();
  const placeId = decodeURIComponent((Array.isArray(params.placeId) ? params.placeId[0] : params.placeId) ?? '');
  const from = Array.isArray(params.from) ? params.from[0] : params.from;
  if (!ctx) return <TripUnavailable />;
  // Hors catalogue : le fichier du pays peut arriver juste après l'ouverture de la fiche.
  return <PlaceLookup ctx={ctx} placeId={placeId} from={from} />;
}

function PlaceLookup({ ctx, placeId, from }: { ctx: TripContext; placeId: string; from?: string }) {
  const { places } = useDiscoverData(ctx);
  const gangPlace = useGangPlace(ctx, placeId);
  const known = findPlace(placeId) ?? places.find((item) => item.id === placeId);
  const shared = useFullPlace(known ? undefined : gangPlace);
  const place = known ?? shared;
  if (!place) {
    return (
      <Screen header={<ScreenHeader look="ideas" title={t('discover.title')} back />} testID="place-unavailable">
        <EmptyState
          icon="compass-outline"
          title={t('discover.place.unavailableTitle')}
          message={t('discover.place.unavailableMessage')}
          actionLabel={t('discover.place.back')}
          onAction={() => router.back()}
        />
      </Screen>
    );
  }
  return <PlaceDetail key={`${ctx.me.id}-${place.id}`} ctx={ctx} place={place} from={from} />;
}

function PlaceDetail({ ctx, place, from }: { ctx: TripContext; place: Place; from?: string }) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const needsAccess = useNeedsAccess(tripId, me.id);
  const toast = useToast();
  const data = useDiscoverData(ctx);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [addedName, setAddedName] = useState<string | null>(null);
  // Case de la « Proposition de séjour » à remplir (« mardi matin ») : l'ajout se fait à ce moment-là.
  const target = useSlotTarget(tripId, me.id);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);

  const wished = !!data.myRow?.wishes.some((wish) => wish.placeId === place.id);
  const keep = useWishShare(ctx);
  const gangSize = useGangSize(trip, me.id);
  const match = scorePlace(place, data.profiles, null, data.radiusKm);
  const likers = match.likedBy.map((id) => usersById[id]).filter((user): user is User => !!user);
  // Les thèmes sont écrits juste au-dessus : ici, seulement à qui ils parlent.
  const tastes = reasonOf({ likedBy: match.likedBy, wishedBy: [], mustBy: [] }, { meId: me.id, usersById, gangSize });
  // Déjà au programme : une étape VISIBLE au même nom et au même endroit (à 100 m près).
  const inProgram =
    justAdded ||
    events.some(
      (event) =>
        canView(event, me.id, trip) &&
        event.title === place.name &&
        event.latitude != null &&
        event.longitude != null &&
        haversineMeters(place, { latitude: event.latitude, longitude: event.longitude }) < 100,
    );

  // Distance depuis le point « Autour de… » choisi sur l'écran précédent.
  const fromPlace = from && from !== place.id ? findPlace(from) : undefined;
  const fromStep = from?.startsWith('event:') ? data.steps.find((step) => `event:${step.event.id}` === from) : undefined;
  const myPosition = useMyPosition(me.id);
  const fromPoint = fromPlace ?? fromStep?.point ?? (from === 'city' ? data.center : from === 'me' ? myPosition : null);
  const fromLabel = fromPlace?.name ?? fromStep?.event.title;
  const away = fromPoint ? haversineMeters(fromPoint, place) : null;
  // Une étape ou un lieu : « 300 m de « Musée » » ; sinon le centre de la ville, ou moi.
  const distance =
    away === null
      ? null
      : fromLabel
        ? away < CLOSE_BY_M
          ? t('discover.place.distanceClose', { from: fromLabel })
          : t('discover.place.distanceValue', { distance: formatDistance(away), from: fromLabel })
        : awayOf({ place, distanceMeters: away }, from === 'me' ? 'me' : data.from);

  const meals = useMemo(
    () => mealSuggestions(place, ALL_CATALOG_PLACES.filter((item) => item.id !== place.id), data.profiles, 'lunch'),
    [place, data.profiles],
  );

  const toggleWish = async () => {
    try {
      if (wished) {
        await removeWish(tripId, place.id, me.id);
        toast.show(t('discover.place.wishRemoved'), { icon: 'heart-dislike-outline' });
      } else {
        await addWish(tripId, place, me.id);
        haptics.success();
        keep.wished();
      }
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const sendToChat = async () => {
    try {
      await sendPlaceToChat(tripId, place, me.id);
      haptics.success();
      toast.show(t('chatShare.sent'), { tone: 'success', icon: 'chatbubbles' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  const directions = async () => {
    const url = Platform.OS === 'ios' ? appleMapsDirectionsUrl(place, 'walking') : googleMapsDirectionsUrl(place, 'walking');
    if (!(await openMapLink(url))) toast.show(t('discover.place.directionsFailed'), { tone: 'danger' });
  };

  // « Réserver » : lien d'un partenaire signé, sinon recherche neutre ; rien pour un lieu gratuit en plein air.
  const booking = placeBookingLink(place, data.city?.name ?? data.placeName, PARTNER_PROGRAMS, {
    activities: t('partners.book.searchActivities'),
    restaurants: t('partners.book.searchRestaurants'),
  });
  const forTable = bookingCategoryFor(place) === 'restaurants';
  const bookingTitle = forTable ? t('partners.book.restaurants') : t('partners.book.activities');
  // Le menu et le site : sous « Réserver une table » pour un restaurant, au-dessus de la billetterie pour le reste.
  const links = <PlaceLinkButtons place={place} city={data.city?.name ?? data.placeName} resort={data.resort} />;
  const book = async () => {
    if (!booking) return;
    haptics.selection();
    if (!(await openBookingLink(booking))) toast.show(t('partners.book.failed'), { tone: 'danger' });
  };

  const infoRows = [
    place.brand ? { icon: 'storefront-outline' as const, label: t('discover.place.brand'), value: place.brand } : null,
    // Stade ou salle : les sports et la capacité qu'OpenStreetMap écrit (rien d'ajouté).
    sportsLabel(place) ? { icon: 'trophy-outline' as const, label: t('discover.place.sports'), value: sportsLabel(place) ?? '' } : null,
    capacityLabel(place) ? { icon: 'people-outline' as const, label: t('discover.place.capacity'), value: capacityLabel(place) ?? '' } : null,
    // Cuisine et régimes : seulement ce qu'OpenStreetMap écrit.
    place.cuisines?.length ? { icon: 'restaurant-outline' as const, label: t('discover.diets.cuisine'), value: cuisineNames(place.cuisines, 4) } : null,
    place.label ? { icon: 'ribbon-outline' as const, label: t('discover.place.label'), value: t(`discover.labels.${place.label}`) } : null,
    place.diets?.length ? { icon: 'leaf-outline' as const, label: t('discover.diets.fact'), value: `${place.diets.map(dietLabel).join(', ')}. ${t('discover.diets.note')}` } : null,
    place.durationMin ? { icon: 'hourglass-outline' as const, label: t('discover.place.duration'), value: durationLabel(place.durationMin) } : null,
    place.hours ? { icon: 'time-outline' as const, label: t('discover.place.hours'), value: hoursLabel(place) ?? place.hours } : null,
    place.price !== null
      ? { icon: 'pricetag-outline' as const, label: t('discover.place.price'), value: place.priceNote ? `${priceLabel(place.price)} · ${place.priceNote}` : priceLabel(place.price) }
      : null,
    place.address ? { icon: 'location-outline' as const, label: t('discover.place.address'), value: place.address } : place.near ? { icon: 'location-outline' as const, label: t('discover.place.address'), value: t('discover.place.near', { address: place.near }) } : null,
    // Téléphone : seulement celui qu'OpenStreetMap écrit.
    place.phone ? { icon: 'call-outline' as const, label: t('discover.place.phone'), value: placePhones(place.phone) } : null,
    distance ? { icon: 'navigate-outline' as const, label: t('discover.place.distanceFrom'), value: distance } : null,
  ].filter((row): row is { icon: 'time-outline'; label: string; value: string } => row !== null);

  return (
    <Screen scroll header={<ScreenHeader look="ideas" sticker="worldGlobe" title={kindLabel(place.kind, place.topKind, place.name)} back />} testID="place-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xl }}>
        <PlacePhotoHeader place={place} />
        {/* --- En-tête ----------------------------------------------------------------- */}
        <View style={[styles.row, { gap: spacing.md }]}>
          <IconTile icon={placeIcon(place)} size={56} />
          <View style={[styles.flex, { gap: spacing.xs }]}>
            <Text variant="title" accessibilityRole="header" testID="place-name">
              {place.name}
            </Text>
            <EscaleStars place={place} long />
          </View>
        </View>

        <View style={[styles.wrap, { gap: spacing.sm }]}>
          {place.bookingAdvised ? <Badge text={t('discover.place.booking')} tone="warning" /> : null}
          {inProgram ? <Badge text={t('discover.place.inProgram')} tone="success" /> : null}
          {/* Faits écrits dans OpenStreetMap ou Acceslibre (accès en fauteuil, table à langer, chiens) : affichés tels quels, rien de déduit. */}
          {placeFacts(place).map((fact) => (
            <Badge key={fact} text={t(`discover.place.facts.${fact}`)} tone={fact === 'accessYes' ? 'success' : 'neutral'} />
          ))}
          {needsAccess && !place.wheelchair ? <Badge text={accessLabel(place)} tone="neutral" /> : null}
        </View>
        {place.kind === 'lake' || place.kind === 'swimming' ? (
          <Text variant="footnote" tone="secondary" testID="place-swim-note">
            {t('discover.place.swimNote')}
          </Text>
        ) : null}
        {oftenShutThen(place, trip.startDate) ? (
          <Text variant="footnote" tone="secondary" testID="place-season-note">
            {t('discover.place.seasonNote')}
          </Text>
        ) : null}
        {needsOnSiteCheck(place.kind) ? (
          <Text variant="footnote" tone="secondary" testID="place-thrill-note">
            {t('discover.place.thrillNote')}
          </Text>
        ) : null}

        {place.description ? (
          <Text variant="body" testID="place-description">
            {place.description}
          </Text>
        ) : null}

        {/* --- Infos pratiques ------------------------------------------------------------ */}
        {infoRows.length > 0 ? (
          <Card elevated={false} padding="md">
            {infoRows.map((row, index) => (
              <View key={row.label}>
                {index > 0 ? <Divider /> : null}
                <DetailRow icon={row.icon} label={row.label} value={row.value} />
              </View>
            ))}
          </Card>
        ) : null}
        <Text variant="caption" tone="tertiary">
          {place.source === 'osm'
            ? `${t('discover.osm.noRating')} ${t('discover.osm.credit')}`
            : place.id.startsWith('wikidata:')
              ? t('discover.stars.explainVenue')
              : place.wikidata
              ? `${place.wikipedia ? `${t('discover.place.wikipediaText', { title: place.wikipedia })} ` : ''}${fameOf(place) ? t('discover.fame.explain') : ''}`
              : `${t('discover.place.indicative')} ${t('discover.stars.explain')}`}
        </Text>

        {/* --- Actions -------------------------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          <Button
            title={t('discover.place.addToProgram')}
            icon="calendar-outline"
            onPress={() => setAdding(true)}
            fullWidth
            testID="place-add-to-program"
          />
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Button
              title={t('discover.place.wishShort')}
              accessibilityLabel={wished ? t('discover.place.wished') : t('discover.place.wish')}
              icon={wished ? 'heart' : 'heart-outline'}
              variant={wished ? 'tonal' : 'secondary'}
              onPress={() => void toggleWish()}
              style={styles.flex}
              testID="place-wish"
            />
            <Button
              title={t('discover.place.directions')}
              icon="navigate-outline"
              variant="secondary"
              onPress={() => void directions()}
              style={styles.flex}
              testID="place-directions"
            />
          </View>
          {members.length > 1 ? (
            <Button
              title={t('chatShare.action')}
              icon="chatbubbles-outline"
              variant="secondary"
              onPress={() => void sendToChat()}
              fullWidth
              testID="place-chat"
            />
          ) : null}
          {forTable && booking ? null : links}
          {booking ? (
            <View style={{ gap: spacing.sm }} testID="place-booking">
              <Button
                title={bookingTitle}
                icon={forTable ? 'restaurant-outline' : 'ticket-outline'}
                variant="tonal"
                onPress={() => void book()}
                fullWidth
                accessibilityLabel={t('partners.book.a11y', { action: bookingTitle, name: place.name })}
                testID="place-book"
              />
              {booking.partner ? (
                <PartnerMention kind="link" name={booking.partner.name} testID="place-book-partner" />
              ) : (
                <Text variant="caption" tone="tertiary" testID="place-book-neutral">
                  {t('partners.book.neutralHint')}
                </Text>
              )}
              {forTable ? links : null}
            </View>
          ) : null}
        </View>

        <PlaceMap place={place} />

        {/* --- Thèmes et goûts du groupe ------------------------------------------------------- */}
        {place.themes.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="headline">{t('discover.place.themes')}</Text>
            <View style={[styles.wrap, { gap: spacing.sm }]}>
              {place.themes.map((theme) => (
                <Chip key={theme} label={themeLabel(theme)} icon={THEME_ICONS[theme]} selected={match.matchedThemes.includes(theme)} />
              ))}
            </View>
            {tastes ? (
              <View style={[styles.row, { gap: spacing.sm, marginTop: spacing.xs }]}>
                <AvatarStack users={likers} size={24} ringColor={colors.background} />
                <Text variant="footnote" tone="secondary" style={styles.flex} testID="place-tastes">
                  {tastes}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* --- Activités proches ----------------------------------------------------------------- */}
        <Card
          onPress={() => router.push(familyPath(tripId, 'all', place.id))}
          accessibilityLabel={t('discover.place.nearby')}
          testID="place-nearby">
          <View style={[styles.row, { gap: spacing.md }]}>
            <Icon name="compass-outline" size={24} tone="primary" />
            <View style={styles.flex}>
              <Text variant="headline">{t('discover.place.nearby')}</Text>
              <Text variant="footnote" tone="secondary">
                {t('discover.place.nearbyHint', { km: data.radiusKm })}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} tone="tertiary" />
          </View>
        </Card>

        {/* --- Où manger à côté ? ---------------------------------------------------------------- */}
        {meals.length > 0 ? (
          <View style={{ gap: spacing.sm }} testID="place-meals">
            <Text variant="headline">{t('discover.place.mealsTitle')}</Text>
            <Card padding="sm">
              {meals.map((meal, index) => (
                <View key={meal.place.id}>
                  {index > 0 ? <Divider /> : null}
                  <MealRow ranked={meal} onOpen={() => router.push(placePath(tripId, meal.place.id))} />
                </View>
              ))}
            </Card>
          </View>
        ) : null}
      </View>

      <AddToProgramSheet
        visible={adding}
        onClose={() => setAdding(false)}
        ctx={ctx}
        place={place}
        suggestedStart={target ? slotInstant(target.day, momentStartMinutes(target.moment), trip.timezone) : null}
        note={target ? slotTargetLabel(target) : undefined}
        onAdded={(event) => {
          setAdding(false);
          setJustAdded(true);
          if (target) {
            // La case est remplie : retour sur la proposition (elle remplace cette fiche, « retour » mène à Explorer).
            clearSlotTarget();
            toast.show(t('discover.add.added', { name: event.title }), { tone: 'success', icon: 'calendar' });
            router.replace(`/trip/${tripId}/wishes/organize`);
            return;
          }
          setAddedName(event.title);
        }}
        onClosed={() => {
          if (!addedName) return;
          toast.show(t('discover.add.added', { name: addedName }), { tone: 'success', icon: 'calendar' });
          setAddedName(null);
        }}
      />
      {keep.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  hero: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
});
