import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AIRPORTS } from '@/data/airports';
import { catalogCityFor } from '@/data/catalog';
import { DESTINATIONS, ALL_COUNTRIES, knownDestination } from '@/data/destinations';
import { skiResorts } from '@/data/ski';
import { TRANSPORT_CITIES } from '@/data/transport';
import { cityTransitFor } from '@/data/transport/generic';
import { airportInText } from '@/domain/airportAccess';
import { destinationLabel, normalizeDestination, searchDestinations, type Destination } from '@/domain/destinations';
import { isSkiDestinationKey, searchSkiResorts, skiResortAsDestination } from '@/domain/skiResorts';
import { thumbUrl } from '@/domain/placePhotos';
import { cityFromText } from '@/domain/transport';
import { t } from '@/i18n';
import { rememberTown, useTownBook } from '@/data/townBook';
import type { Town } from '@/domain/towns';
import { catalogPhoto } from '@/services/placePhotos';
import { townArt } from '@/services/townArt';
import { useTownSearch } from '@/services/towns';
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
  /** « Nouveau voyage » : barre ronde posée sur le fond lagon, comme celle de l'accueil. L'erreur s'écrit ailleurs. */
  hero?: boolean;
}

/** Propositions : les villes que l'app connaît le mieux, les stations de ski, puis toutes les autres villes. */
const SHOWN = 6;
function suggest(text: string, towns: readonly Town[]): Destination[] {
  // Écrite en entier : il ne reste que ses homonymes (« Saint-Denis »).
  if (knownDestination(text)) return towns.slice(0, 3);
  const cities = searchDestinations(text, DESTINATIONS, 4);
  const resorts = searchSkiResorts(text, skiResorts(), 2).map(skiResortAsDestination);
  const names = new Set([...cities, ...resorts].map((one) => normalizeDestination(one.name)));
  const others = towns.filter((town) => !names.has(normalizeDestination(town.name)));
  // Une grande ville passe avant une petite station au nom voisin.
  return [...cities, ...others.slice(0, SHOWN - cities.length - resorts.length), ...resorts];
}

/** Ce que l'app a déjà de prêt pour cette ville (transports, aéroport, activités). */
function readyItems(name: string): string[] {
  const items: string[] = [];
  if (cityFromText(name, TRANSPORT_CITIES) || cityTransitFor(name)) items.push(t('trip.form.destinationReady.transport'));
  if (airportInText(name, AIRPORTS)) items.push(t('trip.form.destinationReady.airport'));
  if (catalogCityFor(name)) items.push(t('trip.form.destinationReady.activities'));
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
  hero = false,
}: DestinationFieldProps) {
  const { colors, spacing, radius, shadow, typography } = useTheme();
  const { exact, suggestions: towns } = useTownSearch(value);
  // Le livre des villes grandit après la saisie : on relit quand il change.
  const book = useTownBook((state) => state.byName);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const recognized = useMemo(() => knownDestination(value), [value, book]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const suggestions = useMemo(() => suggest(value, towns), [value, towns, book]);
  // Ville écrite en entier sans toucher la liste : reconnue dès que son fichier est lu.
  const typed = exact && recognized === null ? exact : null;
  useEffect(() => {
    if (!typed) return;
    rememberTown(value, typed);
    onRecognized(typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);
  const ski = recognized !== null && isSkiDestinationKey(recognized.key);
  const ready = useMemo(() => {
    if (!recognized) return [];
    return ski ? [t('trip.form.destinationReady.ski')] : readyItems(recognized.name);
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

      {suggestions.length > 0 ? (
        <View
          style={[styles.list, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
          testID="destination-suggestions">
          {suggestions.map((destination, index) => (
            <PressableScale
              key={destination.key}
              onPress={() => {
                if ('point' in destination) rememberTown(destination.name, destination as Town);
                onChangeText(destination.name);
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
              <Text variant="body" weight="semibold" numberOfLines={1} style={styles.flexShrink}>
                {destination.name}
              </Text>
              <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flexShrink}>
                {[regionOf(destination), ALL_COUNTRIES[destination.country]?.name, isSkiDestinationKey(destination.key) ? t('trip.form.destinationReady.ski') : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </PressableScale>
          ))}
        </View>
      ) : null}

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
    </View>
  );
}

/** « Haute-Savoie », sauf quand le nom le dit déjà (« Saint-Denis (La Réunion) »). */
function regionOf(destination: Destination): string | null {
  const region = (destination as Partial<Town>).region;
  return region && !destination.name.includes(`(${region})`) ? region : null;
}

/** Vignette d'une proposition : photo de la station de ski, dessin BagaGang de la ville, sinon une icône. */
function DestinationThumb({ destination }: { destination: Destination }) {
  const destinationKey = destination.key;
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const ski = isSkiDestinationKey(destinationKey);
  const photo = ski ? catalogPhoto(destinationKey) : null;
  const source = photo ? { uri: thumbUrl(photo) } : ski ? null : townArt(destination.name, destination.country);
  return (
    <View style={[styles.thumb, { borderRadius: radius.sm, backgroundColor: colors.primarySoft }]}>
      {source && !failed ? (
        <RemoteImage source={source} style={styles.thumbImage} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      ) : (
        <Icon name={ski ? 'snow-outline' : 'location-outline'} size={18} tone="primary" />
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
