import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { CURRENCY_CODES, getCurrency } from '@/domain/money';
import type { ProfileInput } from '@/domain/profile';
import { OptionSheet, type SheetOption } from '@/features/trip/OptionSheet';
import { PickerField } from '@/features/trip/PickerField';
import { t } from '@/i18n';
import { AlertDot, InfoButton, MoreOptions, TextField, useTheme } from '@/ui';

import type { ProfileErrorTexts } from './profileErrors';

export interface ProfileFieldsProps {
  value: ProfileInput;
  onChange: (next: ProfileInput) => void;
  errors: ProfileErrorTexts;
  /** Ouvre « Plus d'options » d'entrée (fiche déjà remplie, ou erreur dans un champ rangé). */
  optionsOpen: boolean;
  onOptionsOpenChange: (open: boolean) => void;
  /** Pastille rouge à côté de l'e-mail. */
  emailMissing?: boolean;
  /** Valider au clavier depuis le prénom (accueil). */
  onSubmitName?: () => void;
  autoFocus?: boolean;
  /** Début des testID (« profile » par défaut, « onboarding » à l'accueil). */
  testIDPrefix?: string;
}

/**
 * Champs de la fiche personnelle, communs à l'accueil et à « Mon profil » : prénom (seul
 * obligatoire), nom ; devise, téléphone et e-mail rangés dans « Plus d'options ».
 */
export function ProfileFields({
  value,
  onChange,
  errors,
  optionsOpen,
  onOptionsOpenChange,
  emailMissing = false,
  onSubmitName,
  autoFocus = false,
  testIDPrefix = 'profile',
}: ProfileFieldsProps) {
  const { spacing } = useTheme();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const patch = (changes: Partial<ProfileInput>) => onChange({ ...value, ...changes });

  const currencyOptions = useMemo<SheetOption[]>(
    () =>
      CURRENCY_CODES.map((code) => {
        const currency = getCurrency(code);
        return { value: code, label: t('profile.currencyOption', { code, name: currency.name }), subtitle: currency.symbol };
      }),
    [],
  );
  const currency = value.homeCurrency ? getCurrency(value.homeCurrency) : null;

  return (
    <View style={{ gap: spacing.lg }}>
      <TextField
        label={t('profile.firstName')}
        value={value.name}
        onChangeText={(name) => patch({ name })}
        placeholder={t('profile.firstNamePlaceholder')}
        error={errors.name}
        maxLength={30}
        autoFocus={autoFocus}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType={onSubmitName ? 'done' : 'next'}
        onSubmitEditing={onSubmitName}
        testID={`${testIDPrefix}-name`}
      />
      <TextField
        label={t('profile.lastName')}
        value={value.lastName}
        onChangeText={(lastName) => patch({ lastName })}
        placeholder={t('profile.lastNamePlaceholder')}
        maxLength={40}
        autoCapitalize="words"
        autoCorrect={false}
        autoComplete="family-name"
        textContentType="familyName"
        testID={`${testIDPrefix}-last-name`}
      />

      <MoreOptions
        open={optionsOpen}
        onOpenChange={onOptionsOpenChange}
        summary={t('profile.moreSummary')}
        testID={`${testIDPrefix}-more`}>
        <PickerField
          label={t('profile.currency')}
          value={currency ? t('profile.currencyOption', { code: currency.code, name: currency.name }) : t('profile.currencyNone')}
          icon="cash-outline"
          onPress={() => setCurrencyOpen(true)}
          testID={`${testIDPrefix}-currency`}
        />
        <TextField
          label={t('profile.phone')}
          value={value.phone}
          onChangeText={(phone) => patch({ phone })}
          placeholder={t('profile.phonePlaceholder')}
          error={errors.phone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={24}
          testID={`${testIDPrefix}-phone`}
        />
        <View>
          {emailMissing ? <AlertDot size={10} style={{ position: 'absolute', right: 2, top: 5 }} testID={`${testIDPrefix}-email-dot`} /> : null}
        <TextField
          label={t('profile.email')}
          value={value.email}
          onChangeText={(email) => patch({ email })}
          placeholder={t('profile.emailPlaceholder')}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          maxLength={254}
          testID={`${testIDPrefix}-email`}
        />
        </View>
        <InfoButton
          title={t('profile.info')}
          label={t('profile.info')}
          lines={[t('profile.info1'), t('profile.info2'), t('profile.info3')]}
          testID={`${testIDPrefix}-info`}
        />
      </MoreOptions>

      <OptionSheet
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        title={t('profile.currency')}
        options={currencyOptions}
        value={value.homeCurrency ?? ''}
        onSelect={(homeCurrency) => patch({ homeCurrency })}
        testID={`${testIDPrefix}-currency-sheet`}
      />
    </View>
  );
}
