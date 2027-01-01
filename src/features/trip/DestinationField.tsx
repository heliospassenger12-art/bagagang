import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AIRPORTS } from '@/data/airports';
import { catalogCityFor } from '@/data/catalog';
import { ALL_COUNTRIES, countryHint, knownDestination, PLACES, writtenPlace } from '@/data/destinations';
import { skiResorts } from '@/data/ski';
import { isNetworkOf, TRANSPORT_CITIES } from '@/data/transport';
import { transitNamed } from '@/data/transport/generic';
import { airportInText } from '@/domain/airportAccess';
import { destinationLabel, isZone, normalizeDestination, sameCountry, searchDestinations, type Destination } from '@/domain/destinations';
import { shortPlaceName } from '@/domain/placeNames';
import { isSkiDestinationKey, searchSkiResorts, skiResortAsDestination } from '@/domain/skiResorts';
import { thumbUrl } from '@/domain/placePhotos';
import { cityFromText } from '@/domain/transport';
import { t } from '@/i18n';
import { rememberTown, useTownBook } from '@/data/townBook';
import type { Town } from '@/domain/towns';
import { catalogPhoto } from '@/services/placePhotos';
import { townArt } from '@/services/townArt';
import { townText, useDestinationSearch } from '@/services/towns';
import { Icon, IconButton, PressableScale, RemoteImage, Text, TextField, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

export interface DestinationFieldProps {
  value: string;
  error?: string;
  /** Texte tapé (ville connue ou non : rien n'est bloqué). */
  onChangeText: (text: string) => void;
  /** Ville de la liste choisie dans les propositions, ou reconnue telle quelle. */
  onRecognized: (destination: Destination) => void;
  /** Étape d'un road trip : son propre libellé (« Étape 2 »), son texte d'aide et son identifiant de test. */
  label?: string;
  placeholder?: string;
  maxLength?: number;
  testID?: string;
  /** Le libellé est déjà écrit à côté (carte d'une étape) : il n'est gardé que pour VoiceOver. */
  hideLabel?: boolean;
  autoFocus?: boolean;
  /** Les autres étapes du road trip : un nom partagé (« Lagos ») est celui qui est sur la route. */
  others?: readonly string[];
  /** « Nouveau voyage » : barre ronde posée sur le fond lagon, comme celle de l'accueil. L'erreur s'écrit ailleurs. */
  hero?: boolean;
}

/** Propositions : ce que l'app connaît le mieux (villes, régions, pays, parcs), puis toutes les autres villes, puis les stations de ski. */
const SHOWN = 6;
const PLACES_SHOWN = 4;
function suggest(text: string, recognized: Destination | null, towns: readonly Destination[]): Destination[] {
  const typed = normalizeDestination(text);
  // Une ville écrite en entier n'est pas une faute de frappe : « Lagos » ne propose pas le Laos.
  const known = searchDestinations(text, PLACES, SHOWN, countryHint).filter((one) => !recognized || !isTown(recognized) || normalizeDestination(one.name).startsWith(typed));
  // Écrit en entier : il ne reste que les endroits du même nom (« Saint-Denis »).
  const resorts = recognized ? [] : searchSkiResorts(text, skiResorts(), 2).map(skiResortAsDestination);
  const names = new Set([...known, ...resorts].map((one) => normalizeDestination(one.name)));
  const others = towns.filter((town) => !names.has(normalizeDestination(town.name)));
  // Une grande ville passe avant une petite station au nom voisin.
  const places: Destination[] = known.slice(0, others.length + resorts.length > 0 ? PLACES_SHOWN : SHOWN);
  // « Valen » : celle de la Drôme, que le nom seul désigne, puis celle d'Espagne.
  const shared = places.findIndex((one) => one.frenchFirst);
  const twin = others.find((one) => isTown(one) && one.country === 'FR' && normalizeDestination(shortPlaceName(one.name)) === normalizeDestination(places[shared]?.name ?? ''));
  if (twin) {
    places.splice(shared, 0, twin);
    others.splice(others.indexOf(twin), 1);
  }
  return [...places, ...others.slice(0, SHOWN - places.length - resorts.length), ...resorts];
}

const isTown = (destination: Destination): destination is Town => 'population' in destination;
const NO_STOPS: readonly string[] = [];

/** Ce qui s'écrit quand on touche une proposition. `shared` : le nom seul veut dire une autre ville, plus près des autres étapes. */
function pickedText(destination: Destination, shared: boolean): string {
  const text = isTown(destination) ? townText(destination) : writtenPlace(destination);
  return shared && !/[,(]/.test(text) ? `${text}, ${ALL_COUNTRIES[destination.country]?.name ?? destination.country}` : text;
}

/** Ce que l'app a déjà de prêt pour cette ville (transports, aéroport, activités). */
function readyItems(destination: Destination): string[] {
  const { name, country, frenchFirst } = destination;
  const items: string[] = [];
  const point = 'point' in destination ? (destination as Town).point : null;
  if (cityFromText(name, TRANSPORT_CITIES) || transitNamed(name).some((network) => isNetworkOf(network, destination, point))) items.push(t('trip.form.destinationReady.transport'));
  // Strasbourg, au Canada, n'a pas l'aéroport d'Alsace.
  const airport = airportInText(name, AIRPORTS);
  if (airport && sameCountry(airport.country, country)) items.push(t('trip.form.destinationReady.airport'));
  if (catalogCityFor(writtenPlace({ name, country, frenchFirst }))) items.push(t('trip.form.destinationReady.activities'));
  return items;
}

/**
 * « Où allez-vous ? » : pendant la saisie, l'app propose les villes qu'elle connaît. Une ville
 * reconnue affiche une coche (fuseau et devise réglés, données prêtes) ; une ville inconnue
 * passe telle quelle, sans message d'erreur.
 */
export function DestinationField({
  value,
  error,
  onChangeText,
  onRecognized,
  label,
  placeholder,
  maxLength = 80,
  testID = 'trip-destination',
  hideLabel = false,
  autoFocus = false,
  others = NO_STOPS,
  hero = false,
}: DestinationFieldProps) {
  const { colors, spacing, radius, shadow, typography } = useTheme();
  const { exact, nearby, suggestions: towns } = useDestinationSearch(value, others);
  // Le livre des villes grandit après la saisie : on relit quand il change.
  const book = useTownBook((state) => state.byName);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recognized = useMemo(() => nearby ?? knownDestination(value), [value, book, nearby]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suggestions = useMemo(() => suggest(value, recognized, towns), [value, recognized, towns, book]);
  // Ville écrite en entier sans toucher la liste : reconnue dès que son fichier est lu.
  const typed = nearby ?? (recognized === null ? exact : null);
  useEffect(() => {
    if (!typed) return;
    rememberTown(typed === nearby ? townText(typed) : value, typed);
    onRecognized(typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);
  const ski = recognized !== null && isSkiDestinationKey(recognized.key);
  const ready = useMemo(() => {
    if (!recognized) return [];
    return ski ? [t('trip.form.destinationReady.ski')] : readyItems(recognized);
  }, [recognized, ski]);

  const input = {
    accessibilityLabel: label ?? t('trip.form.destination'),
    value,
    onChangeText: (text: string) => {
      onChangeText(text);
      const exact = knownDestination(text);
      if (exact) onRecognized(exact);
    },
    placeholder: placeholder ?? t('trip.form.destinationPlaceholder'),
    maxLength,
    autoCapitalize: 'words' as const,
    autoCorrect: false,
    autoFocus,
    returnKeyType: 'done' as const,
    testID,
  };

  return (
    <View style={{ gap: hero ? spacing.sm : spacing.xs }}>
      {hero ? (
        <View
          style={[
            styles.pill,
            shadow.lg,
            { backgroundColor: colors.surface, paddingLeft: spacing.lg, gap: spacing.sm, borderColor: error ? colors.danger : colors.surface },
          ]}>
          <Icon name="search" size={20} tone="primary" />
          <TextInput
            {...input}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.primary}
            style={[styles.pillInput, { color: colors.text, fontSize: typography.body.fontSize + 1 }]}
          />
          {value ? (
            <IconButton
              icon="close-circle"
              tone="tertiary"
              onPress={() => onChangeText('')}
              accessibilityLabel={t('trip.form.destinationClear')}
              testID={`${testID}-clear`}
            />
          ) : null}
        </View>
      ) : (
        <TextField {...input} label={hideLabel ? undefined : (label ?? t('trip.form.destination'))} error={error} />
      )}

      {recognized ? (
        <View
          style={[styles.recognized, { gap: spacing.xs }]}
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={[
            t(ski ? 'trip.form.destinationRecognizedSki' : 'trip.form.destinationRecognized', {
              place: destinationLabel(recognized, ALL_COUNTRIES),
            }),
            ...ready,
          ].join(', ')}
          testID="destination-recognized">
          <Icon name={ski ? 'snow' : 'checkmark-circle'} size={16} {...(hero ? { color: brand.colors.soleil } : { tone: 'success' as const })} />
          <Text variant="footnote" tone="secondary" style={[styles.flexShrink, hero ? { color: brand.colors.sable } : null]}>
            {[destinationLabel(recognized, ALL_COUNTRIES), ...ready].join(' · ')}
          </Text>
        </View>
      ) : null}

      {suggestions.length > 0 ? (
        <View
          style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          testID="destination-suggestions">
          {suggestions.map((destination, index) => (
            <PressableScale
              key={`${destination.key}-${destination.country}`}
              onPress={() => {
                const text = pickedText(destination, nearby !== null);
                if (isTown(destination)) rememberTown(text, destination);
                onChangeText(text);
                onRecognized(destination);
              }}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={[destinationLabel(destination, ALL_COUNTRIES), isSkiDestinationKey(destination.key) ? t('trip.form.destinationReady.ski') : null]
                .filter(Boolean)
                .join(', ')}
              testID={`destination-${destination.key}`}
              style={[
                styles.row,
                { gap: spacing.sm, paddingHorizontal: spacing.md },
                index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border } : null,
              ]}>
              <DestinationThumb destination={destination} />
              <View style={styles.flexShrink}>
                <Text variant="body" weight="semibold" numberOfLines={1}>
                  {isTown(destination) ? shortPlaceName(destination.name) : destination.name}
                </Text>
                {/* Sur sa propre ligne, le pays devant : deux villes du même nom ne se confondent pas, même sur un petit écran. */}
                <Text variant="footnote" tone="secondary" numberOfLines={1}>
                  {whatItIs(destination)}
                </Text>
              </View>
            </PressableScale>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** « France · Haute-Savoie », « Région · France », « Pays », « Suisse · station de ski ». */
function whatItIs(destination: Destination): string {
  const country = ALL_COUNTRIES[destination.country]?.name;
  const parts = isZone(destination)
    ? [destination.kind === 'place' ? null : t(`trip.form.placeKind.${destination.kind}`), destination.kind === 'country' ? null : country]
    : isTown(destination)
      ? [country, destination.region]
      : [country, isSkiDestinationKey(destination.key) ? t('trip.form.destinationReady.ski') : null];
  return parts.filter(Boolean).join(' · ');
}

/** Vignette d'une proposition : photo de la station de ski, dessin BagaGang de la ville (jamais pour une région), sinon une icône. */
function DestinationThumb({ destination }: { destination: Destination }) {
  const destinationKey = destination.key;
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const ski = isSkiDestinationKey(destinationKey);
  const photo = ski ? catalogPhoto(destinationKey) : null;
  const zone = isZone(destination);
  const source = photo ? { uri: thumbUrl(photo) } : ski || zone ? null : townArt(destination.name, destination.country);
  return (
    <View style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.primarySoft }]}>
      {source && !failed ? (
        <RemoteImage source={source} style={styles.thumbImage} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : (
        <Icon name={ski ? 'snow-outline' : !zone ? 'location-outline' : destination.kind === 'country' ? 'flag-outline' : 'map-outline'} size={18} tone="primary" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  thumbImage: { width: 40, height: 40 },
  list: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  pill: { flexDirection: 'row', alignItems: 'center', height: 60, borderRadius: 30, borderWidth: 2, paddingRight: 6 },
  pillInput: { flex: 1, minWidth: 0, height: '100%', outlineWidth: 0, outlineStyle: 'solid' },
  recognized: { flexDirection: 'row', alignItems: 'center' },
  flexShrink: { flexShrink: 1 },
});
