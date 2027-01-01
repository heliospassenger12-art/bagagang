import { router } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ALL_COUNTRIES, knownDestination } from '@/data/destinations';
import { skiResortByKey } from '@/data/ski';
import { destinationDefaults, type Destination } from '@/domain/destinations';
import { isRoadTrip, mainDestination, withStop } from '@/domain/roadTrip';
import { isSkiSeason } from '@/domain/skiResorts';
import { listenForPick } from '@/features/globe/globePick';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { settledDestination } from '@/services/towns';
import { BrandTitle, Button, COVER_BY_TRIP_TYPE, Text, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

import { DestinationField } from './DestinationField';
import { NewTripMode } from './NewTripMode';
import { RouteStopsEditor } from './RouteStopsEditor';
import { StepScreen } from './StepScreen';
import { TripDatesCard } from './TripDatesCard';
import { autoTripName, hasErrors, validateTripForm, type TripFormErrors, type TripFormValues } from './tripFormModel';

export interface NewTripFormProps {
  initialValues: TripFormValues;
  onClose: () => void;
  /** Le clavier s'ouvre sur « Où allez-vous ? ». */
  autoFocus?: boolean;
  /** Après les dates : bloc qui peut lire et remplir le formulaire (« Déjà réservé ? »). Absent quand on revient en arrière. */
  extra?: (form: { values: TripFormValues; fill: (changes: Partial<TripFormValues>) => void }) => ReactNode;
  /** Enregistre le voyage. Le bouton attend la fin de la promesse. */
  onSubmit: (values: TripFormValues) => Promise<void>;
}

/**
 * Question 1 de la création : « Où allez-vous ? » et « Quand ? », sur un seul écran. Sert aussi quand on y revient
 * depuis « Qui vient ? » (`TripStartScreen`) : le voyage existe déjà, il est alors modifié.
 * Tout le reste est réglé d'office et se change ensuite dans « Modifier le voyage » : le nom est celui de la
 * destination, fuseau et devise viennent de la ville, une station en hiver donne un voyage « Ski ».
 */
export function NewTripForm({ initialValues, onClose, autoFocus = false, extra, onSubmit }: NewTripFormProps) {
  const { colors, spacing } = useTheme();
  const [values, setValues] = useState<TripFormValues>(initialValues);
  const [errors, setErrors] = useState<TripFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  // Road trip : plusieurs étapes, écrites dans la destination (« Lisbonne → Porto »).
  const [road, setRoad] = useState(() => isRoadTrip(initialValues.destination));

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
    // Import de plusieurs villes : le formulaire passe en road trip.
    if (changes.destination !== undefined) setRoad(isRoadTrip(changes.destination));
  };

  const recognize = (destination: Destination) => {
    const { timezone, currency } = destinationDefaults(destination, ALL_COUNTRIES);
    patch({ ...(timezone ? { timezone } : {}), ...(currency ? { baseCurrency: currency } : {}) });
  };

  // L'endroit choisi sur le globe arrive ici ; les dates et le reste ne bougent pas. Road trip : une étape de plus.
  const receive = useEffectEvent((picked: string) => {
    const destination = road ? withStop(values.destination, picked) : picked;
    patch({ destination });
    const known = knownDestination(mainDestination(destination));
    if (known) recognize(known);
  });
  useEffect(() => listenForPick((picked) => receive(picked)), []);

  const isSki = useMemo(() => {
    if (road || !values.startDate) return false;
    const known = knownDestination(values.destination);
    const resort = known && skiResortByKey(known.key);
    return !!resort && isSkiSeason(values.startDate, resort.latitude);
  }, [road, values.startDate, values.destination]);

  const submit = async () => {
    if (submitting) return;
    const destination = settledDestination(values.destination);
    const named: TripFormValues = {
      ...values,
      destination,
      name: values.name.trim() || autoTripName(destination),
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
    <StepScreen
      step={1}
      title={t('trip.form.destination')}
      closing
      onBack={onClose}
      onGlobe={() => router.push('/globe?pick=1')}
      footer={<Button title={t('trip.start.next')} variant="accent" onPress={() => void submit()} loading={submitting} size="lg" fullWidth testID="trip-submit" />}
      testID="trip-form"
      hero={
        <>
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
        </>
      }>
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
          oneWay={values.oneWay}
          onChange={({ start, end }) => patch({ startDate: start, endDate: end, oneWay: end === null })}
        />
        {extra ? <View style={{ marginTop: spacing.sm }}>{extra({ values, fill })}</View> : null}
      </View>
    </StepScreen>
  );
}
