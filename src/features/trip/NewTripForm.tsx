import { useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { DESTINATION_COUNTRIES, knownDestination } from '@/data/destinations';
import { toISODate } from '@/domain/dates';
import { destinationDefaults, type Destination } from '@/domain/destinations';
import { isRoadTrip, mainDestination, routeLabel } from '@/domain/roadTrip';
import { isSkiDestinationKey, isSkiSeason } from '@/domain/skiResorts';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { BrandTitle, Button, COVER_BY_TRIP_TYPE, Icon, PlaneTrail, PressableScale, Screen, Text, useSafeInsets, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

import { DestinationField } from './DestinationField';
import { NewTripMode } from './NewTripMode';
import { RouteStopsEditor } from './RouteStopsEditor';
import { TripDatesCard } from './TripDatesCard';
import { endAfterStart, hasErrors, validateTripForm, type TripFormErrors, type TripFormValues } from './tripFormModel';

export interface NewTripFormProps {
  initialValues: TripFormValues;
  onClose: () => void;
  /** Le clavier s'ouvre sur « Où allez-vous ? ». */
  autoFocus?: boolean;
  /** Après les dates : bloc qui peut lire et remplir le formulaire (« Déjà réservé ? »). */
  extra: (form: { values: TripFormValues; fill: (changes: Partial<TripFormValues>) => void }) => ReactNode;
  /** Enregistre le voyage. Le bouton attend la fin de la promesse. */
  onSubmit: (values: TripFormValues) => Promise<void>;
}

/**
 * « Nouveau voyage » : deux questions, « Où allez-vous ? » (sur le fond lagon de l'accueil) et « Quand ? ».
 * Tout le reste est réglé d'office et se change ensuite dans « Modifier le voyage » : le nom est celui de la
 * destination, fuseau et devise viennent de la ville, une station en hiver donne un voyage « Ski ».
 */
export function NewTripForm({ initialValues, onClose, autoFocus = false, extra, onSubmit }: NewTripFormProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  const [values, setValues] = useState<TripFormValues>(initialValues);
  const [errors, setErrors] = useState<TripFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  // Road trip : plusieurs étapes, écrites dans la destination (« Lisbonne → Porto »).
  const [road, setRoad] = useState(() => isRoadTrip(initialValues.destination));
  // Tant que la personne n'a pas choisi la fin elle-même, elle suit le début (le lendemain).
  const [endChosen, setEndChosen] = useState(false);

  const patch = (changes: Partial<TripFormValues>) => {
    setValues((current) => ({ ...current, ...changes }));
    // Ce qui vient d'être rempli n'est plus en erreur.
    setErrors((current) => {
      const next = { ...current };
      for (const field of Object.keys(changes)) delete next[field as keyof TripFormErrors];
      return next;
    });
  };

  const fill = (changes: Partial<TripFormValues>) => {
    patch(changes);
    if (changes.endDate) setEndChosen(true);
    // Import de plusieurs villes : le formulaire passe en road trip.
    if (changes.destination !== undefined) setRoad(isRoadTrip(changes.destination));
  };

  const recognize = (destination: Destination) => {
    const { timezone, currency } = destinationDefaults(destination, DESTINATION_COUNTRIES);
    patch({ ...(timezone ? { timezone } : {}), ...(currency ? { baseCurrency: currency } : {}) });
  };

  const isSki = useMemo(() => {
    if (road || !values.startDate || !isSkiSeason(values.startDate)) return false;
    const known = knownDestination(values.destination);
    return known !== null && isSkiDestinationKey(known.key);
  }, [road, values.startDate, values.destination]);

  const submit = async () => {
    if (submitting) return;
    const named: TripFormValues = {
      ...values,
      name: values.name.trim() || routeLabel(values.destination).trim().slice(0, 60),
      ...(isSki ? { type: 'ski', coverKey: COVER_BY_TRIP_TYPE.ski } : {}),
    };
    const found = validateTripForm(named, { road });
    // Sans destination, c'est elle qui manque, pas le nom.
    delete found.name;
    setErrors(found);
    if (hasErrors(found)) {
      haptics.warning();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(named);
    } finally {
      setSubmitting(false);
    }
  };

  const changeMode = (next: boolean) => {
    // Retour à un seul endroit : on garde la première étape.
    if (!next) patch({ destination: mainDestination(values.destination) });
    setRoad(next);
  };

  const destinationError = errors.destination ? t(errors.destination) : undefined;

  return (
    <Screen
      padded={false}
      edges={['bottom']}
      footer={<Button title={t('trip.form.create')} variant="accent" onPress={() => void submit()} loading={submitting} size="lg" fullWidth testID="trip-submit" />}
      testID="trip-form">
      {/* Ce défilement remonte tout seul le champ en cours de saisie au-dessus du clavier. */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}>
        <View style={[styles.hero, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }]}>
          {/* Prolonge la couleur au-dessus quand on tire l'écran vers le bas. */}
          <View style={styles.above} />
          <View style={[styles.plane, { top: insets.top + 14 }]} pointerEvents="none">
            <PlaneTrail width={112} />
          </View>
          <PressableScale onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} style={styles.close} testID="trip-form-close">
            <Icon name="close" size={24} color={brand.colors.sable} />
          </PressableScale>
          <BrandTitle size={34} color={brand.colors.sable} style={{ marginTop: spacing.xl }}>
            {t('trip.form.destination')}
          </BrandTitle>
          <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
            {road ? null : (
              <DestinationField
                hero
                value={values.destination}
                error={destinationError}
                onChangeText={(destination) => patch({ destination })}
                onRecognized={recognize}
                autoFocus={autoFocus}
              />
            )}
            {destinationError && !road ? (
              <Text variant="footnote" weight="semibold" style={{ color: brand.colors.soleil }} accessibilityLiveRegion="polite">
                {destinationError}
              </Text>
            ) : null}
            <NewTripMode road={road} onChange={changeMode} />
          </View>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.md }}>
          {road ? (
            <View style={{ marginBottom: spacing.md }}>
              <RouteStopsEditor
                value={values.destination}
                error={destinationError}
                startDate={values.startDate}
                endDate={values.endDate}
                onChangeText={(destination) => patch({ destination })}
                onRecognized={recognize}
              />
            </View>
          ) : null}
          <BrandTitle size={24} color={colors.text} style={{ paddingHorizontal: spacing.xs }}>
            {t('trip.form.when')}
          </BrandTitle>
          <TripDatesCard
            startDate={values.startDate}
            endDate={values.endDate}
            startError={errors.startDate ? t(errors.startDate) : undefined}
            endError={errors.endDate ? t(errors.endDate) : undefined}
            onStart={(date) => {
              const startDate = toISODate(date);
              patch({ startDate, endDate: endAfterStart(startDate, values.endDate, endChosen) });
            }}
            onEnd={(date) => {
              setEndChosen(true);
              patch({ endDate: toISODate(date) });
            }}
          />
          <View style={{ marginTop: spacing.sm }}>{extra({ values, fill })}</View>
        </View>
      </KeyboardAwareScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  plane: { position: 'absolute', right: 22 },
  close: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
});
