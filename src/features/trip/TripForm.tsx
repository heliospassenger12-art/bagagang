import { useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { DESTINATION_COUNTRIES, knownDestination } from '@/data/destinations';
import { COMMON_TIMEZONES, deviceTimeZone, parseISODate, timeZoneLabel, toISODate } from '@/domain/dates';
import { destinationDefaults } from '@/domain/destinations';
import { isSkiDestinationKey, isSkiSeason } from '@/domain/skiResorts';
import { CURRENCY_CODES, getCurrency } from '@/domain/money';
import { isRoadTrip, routeLabel } from '@/domain/roadTrip';
import type { CoverKey, ID, TripType, User } from '@/domain/types';
import { t } from '@/i18n';
import { MobilityField } from '@/features/transport';
import { haptics } from '@/services/haptics';
import {
  BrandTitle,
  Button,
  Chip,
  COVER_BY_TRIP_TYPE,
  DateField,
  MoreOptions,
  Screen,
  Text,
  TextField,
  useTheme,
  useToast,
  type IconName,
} from '@/ui';

import { CoverPicker } from './CoverPicker';
import { OptionSheet, type SheetOption } from './OptionSheet';
import { ParticipantsEditor } from './ParticipantsEditor';
import { PickerField } from './PickerField';
import { WhereField } from './WhereField';
import {
  hasErrors,
  TRIP_TYPES,
  validateTripForm,
  type TripFormErrors,
  type TripFormValues,
} from './tripFormModel';

export interface TripFormProps {
  /** En-tête de l'écran (titre + bouton fermer ou retour). */
  header: ReactNode;
  initialValues: TripFormValues;
  /** Utilisateurs connus de l'app (pour proposer les voyageurs simulés existants). */
  knownUsers: readonly User[];
  currentUserId: ID;
  /** Participants qu'on ne peut pas retirer (créateur, soi-même). */
  lockedUserIds: readonly ID[];
  /** Vrai quand des dépenses existent déjà : changer de devise fausserait tous les comptes. */
  currencyLocked?: boolean;
  /** Phrase affichée sous les participants (ex. pourquoi certains ne peuvent pas être retirés). */
  participantsHint?: string;
  /** « Comment vous déplacez-vous ? » : verrouillé pour qui n'a pas créé le voyage. */
  mobilityLocked?: boolean;
  /** Prénom du créateur du voyage (explique le verrou du réglage de déplacement). */
  creatorName?: string;
  submitLabel: string;
  /**
   * Création : « Où allez-vous ? », « Quand ? », et c'est tout. Le nom est facultatif (celui de la destination
   * sinon), le type et l'illustration rejoignent « Plus d'options », les participants viennent juste après.
   */
  compact?: boolean;
  /** Création : le clavier s'ouvre sur « Où allez-vous ? ». */
  autoFocus?: boolean;
  /** Après les dates : bloc qui peut lire et remplir le formulaire (« Importer une réservation »). */
  extra?: (form: { values: TripFormValues; fill: (changes: Partial<TripFormValues>) => void }) => ReactNode;
  /** Tout en bas du formulaire, après « Plus d'options » (ex. : « Supprimer le voyage »). */
  bottom?: ReactNode;
  /** Enregistre le voyage. Le bouton affiche un indicateur d'attente tant que la promesse n'est pas terminée. */
  onSubmit: (values: TripFormValues) => Promise<void>;
}

const TYPE_ICONS: Record<TripType, IconName> = {
  beach: 'sunny-outline',
  boat: 'boat-outline',
  trek: 'trail-sign-outline',
  ski: 'snow-outline',
  city: 'business-outline',
  weekend: 'cafe-outline',
  other: 'compass-outline',
};

/**
 * Formulaire de voyage, commun à la création et à la modification :
 * nom, destination, dates, type, illustration, participants ; devise, fuseau et déplacement
 * sont rangés dans « Plus d'options ».
 */
export function TripForm({
  header,
  initialValues,
  knownUsers,
  currentUserId,
  lockedUserIds,
  currencyLocked = false,
  participantsHint,
  mobilityLocked = false,
  creatorName,
  submitLabel,
  compact = false,
  autoFocus = false,
  extra,
  bottom,
  onSubmit,
}: TripFormProps) {
  const theme = useTheme();
  const toast = useToast();
  const { spacing } = theme;

  const [values, setValues] = useState<TripFormValues>(initialValues);
  const [errors, setErrors] = useState<TripFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  // Road trip : plusieurs étapes, écrites dans la destination (« Lisbonne → Porto »).
  const [road, setRoad] = useState(() => isRoadTrip(initialValues.destination));
  // Tant que l'utilisateur n'a pas choisi lui-même une illustration, elle suit le type de voyage.
  const [coverChosen, setCoverChosen] = useState(initialValues.coverKey !== COVER_BY_TRIP_TYPE[initialValues.type]);
  // Création guidée : tant que l'utilisateur n'a pas choisi un type, une station de ski en hiver propose « Ski ».
  const [typeChosen, setTypeChosen] = useState(!compact);
  const [sheet, setSheet] = useState<'currency' | 'timezone' | null>(null);

  const patch = (changes: Partial<TripFormValues>) => setValues((current) => ({ ...current, ...changes }));
  const clearError = (field: keyof TripFormErrors) =>
    setErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const currencyOptions = useMemo<SheetOption[]>(() => {
    const codes = CURRENCY_CODES.includes(initialValues.baseCurrency)
      ? CURRENCY_CODES
      : [initialValues.baseCurrency, ...CURRENCY_CODES];
    return codes.map((code) => {
      const currency = getCurrency(code);
      return { value: code, label: t('trip.form.currencyOption', { code, name: currency.name }), subtitle: currency.symbol };
    });
  }, [initialValues.baseCurrency]);

  const timezoneOptions = useMemo<SheetOption[]>(() => {
    // Le fuseau du téléphone et celui déjà enregistré sont toujours proposés, même hors de la liste courante.
    const extra = [deviceTimeZone(), initialValues.timezone].filter(
      (tz, index, list) => list.indexOf(tz) === index && !COMMON_TIMEZONES.some((zone) => zone.id === tz),
    );
    return [
      ...extra.map((tz) => ({ value: tz, label: timeZoneLabel(tz), subtitle: tz })),
      ...COMMON_TIMEZONES.map((zone) => ({ value: zone.id, label: zone.label, subtitle: zone.id })),
    ];
  }, [initialValues.timezone]);

  // Remplissage venu d'ailleurs (import) : les champs remplis ne sont plus en erreur.
  const fill = (changes: Partial<TripFormValues>) => {
    patch(changes);
    for (const field of ['name', 'destination', 'startDate', 'endDate'] as const) {
      if (field in changes) clearError(field);
    }
  };

  // Station de ski (un seul endroit) et départ entre décembre et avril : « Ski », visible dans « Plus d'options »
  // et modifiable. Rien n'est écrit dans le formulaire : le choix de l'utilisateur passe toujours devant.
  const skiSuggested = useMemo(() => {
    if (typeChosen || road || !values.startDate || !isSkiSeason(values.startDate)) return false;
    const known = knownDestination(values.destination);
    return known !== null && isSkiDestinationKey(known.key);
  }, [typeChosen, road, values.startDate, values.destination]);
  const shownType: TripType = skiSuggested ? 'ski' : values.type;
  const shownCover: CoverKey = skiSuggested && !coverChosen ? COVER_BY_TRIP_TYPE.ski : values.coverKey;

  const setType = (type: TripType) => {
    setTypeChosen(true);
    patch(coverChosen ? { type } : { type, coverKey: COVER_BY_TRIP_TYPE[type] });
  };

  const setCover = (coverKey: CoverKey) => {
    setCoverChosen(true);
    patch({ coverKey });
  };

  const setStartDate = (date: Date) => {
    const startDate = toISODate(date);
    // Une fin restée avant le nouveau début n'a pas de sens : on l'aligne sur le début.
    setValues((current) => ({
      ...current,
      startDate,
      endDate: current.endDate && current.endDate < startDate ? startDate : current.endDate,
    }));
    clearError('startDate');
    clearError('endDate');
  };

  const currency = getCurrency(values.baseCurrency);
  // Voyage sans nom : il prend celui de sa destination (« Lisbonne → Porto »).
  const suggestedName = routeLabel(values.destination).trim().slice(0, 60);

  const submit = async () => {
    if (submitting) return;
    const named = compact && values.name.trim() === '' ? { ...values, name: suggestedName } : values;
    const found = validateTripForm(named, { road });
    // Sans destination, c'est elle qui manque : le nom facultatif n'est jamais signalé.
    if (compact) delete found.name;
    setErrors(found);
    if (hasErrors(found)) {
      haptics.warning();
      toast.show(t('trip.form.errors.summary'), { tone: 'danger' });
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({ ...named, type: shownType, coverKey: shownCover });
    } finally {
      setSubmitting(false);
    }
  };

  const optionsSummary = [
    ...(compact ? [t(`trip.form.types.${shownType}`)] : []),
    currency.code,
    timeZoneLabel(values.timezone),
    t(values.mobility === 'own' ? 'trip.form.mobilityOwn' : 'trip.form.mobilityIdeas'),
  ].join(' · ');

  const nameField = (
    <TextField
      label={t(compact ? 'trip.form.nameOptional' : 'trip.form.name')}
      value={values.name}
      onChangeText={(name) => {
        patch({ name });
        clearError('name');
      }}
      placeholder={(compact && suggestedName) || t('trip.form.namePlaceholder')}
      error={errors.name ? t(errors.name) : undefined}
      maxLength={60}
      autoCapitalize="sentences"
      returnKeyType="next"
      testID="trip-name"
    />
  );

  // Type et illustration : dans le formulaire, ou rangés dans « Plus d'options » en création guidée.
  const typeAndCover = (
    <>
      <View style={{ gap: spacing.xs + 2 }}>
        <Text variant="subhead" weight="medium" tone="secondary">
          {t('trip.form.type')}
        </Text>
        <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
          {TRIP_TYPES.map((type) => (
            <Chip
              key={type}
              label={t(`trip.form.types.${type}`)}
              icon={TYPE_ICONS[type]}
              selected={shownType === type}
              onPress={() => setType(type)}
              testID={`trip-type-${type}`}
            />
          ))}
        </View>
      </View>

      <CoverPicker value={shownCover} onChange={setCover} />
    </>
  );

  return (
    <Screen
      padded={false}
      header={header}
      footer={
        <Button
          title={submitLabel}
          onPress={() => void submit()}
          loading={submitting}
          size="lg"
          fullWidth
          testID="trip-submit"
        />
      }
      testID="trip-form">
      {/* Ce défilement remonte tout seul le champ en cours de saisie au-dessus du clavier. */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        // Faire défiler le formulaire range le clavier (le pavé numérique de l'iPhone n'a pas de touche « OK »).
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg }}>
        {compact ? null : nameField}
        {compact ? (
          <BrandTitle size={30} color={theme.colors.text} style={{ marginBottom: -spacing.xs }}>
            {t('trip.form.destination')}
          </BrandTitle>
        ) : null}
        <WhereField
          asked={compact}
          autoFocus={autoFocus}
          road={road}
          onRoadChange={(next) => {
            setRoad(next);
            clearError('destination');
          }}
          startDate={values.startDate}
          endDate={values.endDate}
          value={values.destination}
          onChangeText={(destination) => {
            patch({ destination });
            clearError('destination');
          }}
          // Ville reconnue : fuseau et devise réglés d'office (on peut les changer dans « Plus d'options »).
          onRecognized={(destination) => {
            const { timezone, currency } = destinationDefaults(destination, DESTINATION_COUNTRIES);
            patch({
              ...(timezone ? { timezone } : {}),
              ...(currency && !currencyLocked ? { baseCurrency: currency } : {}),
            });
          }}
          error={errors.destination ? t(errors.destination) : undefined}
        />

        {compact ? (
          <BrandTitle size={24} color={theme.colors.text} style={{ marginTop: spacing.sm, marginBottom: -spacing.xs }}>
            {t('trip.form.when')}
          </BrandTitle>
        ) : null}
        <View style={[styles.row, { gap: spacing.md }]}>
          <DateField
            label={t('trip.form.startDate')}
            value={values.startDate ? parseISODate(values.startDate) : null}
            onChange={setStartDate}
            placeholder={t('trip.form.datePlaceholder')}
            error={errors.startDate ? t(errors.startDate) : undefined}
            style={styles.flex}
            short
            testID="trip-start"
          />
          <DateField
            label={t('trip.form.endDate')}
            value={values.endDate ? parseISODate(values.endDate) : null}
            onChange={(date) => {
              patch({ endDate: toISODate(date) });
              clearError('endDate');
            }}
            minimumDate={values.startDate ? parseISODate(values.startDate) : undefined}
            placeholder={t('trip.form.datePlaceholder')}
            error={errors.endDate ? t(errors.endDate) : undefined}
            style={styles.flex}
            short
            testID="trip-end"
          />
        </View>

        {compact ? nameField : null}
        {extra?.({ values, fill })}

        {compact ? null : typeAndCover}

        {compact ? null : (
          <ParticipantsEditor
            participants={values.participants}
            onChange={(participants) => patch({ participants })}
            knownUsers={knownUsers}
            currentUserId={currentUserId}
            lockedUserIds={lockedUserIds}
            hint={participantsHint}
          />
        )}

        {/* Devise, fuseau, déplacement : déjà bien réglés d'office, donc rangés. */}
        <MoreOptions summary={optionsSummary} testID="trip-more">
          {compact ? typeAndCover : null}
          <PickerField
            label={t('trip.form.currency')}
            value={t('trip.form.currencyOption', { code: currency.code, name: currency.name })}
            helper={currencyLocked ? t('trip.form.currencyLockedHint') : undefined}
            icon={currencyLocked ? 'lock-closed-outline' : 'cash-outline'}
            onPress={() => {
              if (currencyLocked) {
                haptics.warning();
                toast.show(t('trip.form.currencyLockedHint'));
                return;
              }
              setSheet('currency');
            }}
            testID="trip-currency"
          />
          <PickerField
            label={t('trip.form.timezone')}
            value={timeZoneLabel(values.timezone)}
            icon="time-outline"
            onPress={() => setSheet('timezone')}
            testID="trip-timezone"
          />

          <MobilityField
            value={values.mobility}
            onChange={(mobility) => patch({ mobility })}
            locked={mobilityLocked}
            creatorName={creatorName}
          />
        </MoreOptions>
        {bottom}
      </KeyboardAwareScrollView>

      {/* Les feuilles restent montées : c'est `visible` qui les ouvre et les ferme (animation de sortie). */}
      <OptionSheet
        visible={sheet === 'currency'}
        onClose={() => setSheet(null)}
        title={t('trip.form.currency')}
        options={currencyOptions}
        value={values.baseCurrency}
        onSelect={(baseCurrency) => patch({ baseCurrency })}
        testID="currency-sheet"
      />
      <OptionSheet
        visible={sheet === 'timezone'}
        onClose={() => setSheet(null)}
        title={t('trip.form.timezone')}
        options={timezoneOptions}
        value={values.timezone}
        onSelect={(timezone) => patch({ timezone })}
        searchPlaceholder={t('trip.form.timezoneSearch')}
        emptyLabel={t('trip.form.timezoneEmpty')}
        testID="timezone-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
