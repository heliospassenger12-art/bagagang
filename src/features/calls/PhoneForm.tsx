import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { checkPhone, formatPhone } from '@/domain/phone';
import type { ID, User } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { pickContact, type ContactPhone } from '@/services/contacts';
import { haptics } from '@/services/haptics';
import { setUserPhone } from '@/services/users';
import { Button, Chip, confirm, Text, TextField, useTheme } from '@/ui';

import { phoneProblemMessage } from './callText';

export interface PhoneFormProps {
  /** Personne dont on règle le numéro. */
  user: User;
  /** Identité qui agit (elle-même, ou un compagnon de voyage pour un voyageur simulé). */
  actorId: ID;
  /** Numéro actuel (forme enregistrée), ou `null`. */
  currentPhone: string | null;
  /** Appelé après un enregistrement ou une suppression réussis. */
  onDone: (result: 'saved' | 'removed') => void;
  /** Bouton secondaire « retour » (dans la feuille d'appel). Absent : pas de bouton. */
  onBack?: () => void;
  /** Ouvre le clavier dès l'affichage. */
  autoFocus?: boolean;
}

/** Numéro tel qu'on le propose dans le champ : lisible, avec des espaces simples (modifiables au clavier). */
function editable(phone: string | null): string {
  return phone ? formatPhone(phone).replace(/ /g, ' ') : '';
}

/**
 * Formulaire « numéro de téléphone » : saisie, ou choix dans le répertoire du téléphone.
 * L'aperçu montre le numéro tel qu'il sera enregistré. Les erreurs s'affichent ici même :
 * le formulaire vit dans une feuille, un toast passerait dessous.
 */
export function PhoneForm({ user, actorId, currentPhone, onDone, onBack, autoFocus = false }: PhoneFormProps) {
  const { spacing } = useTheme();
  const [value, setValue] = useState(() => editable(currentPhone));
  const [error, setError] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const [choices, setChoices] = useState<ContactPhone[]>([]);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);

  const check = checkPhone(value);
  // Aperçu en direct de ce qui sera enregistré (rien tant que le numéro est incomplet).
  let preview: string | undefined;
  if (check.ok) {
    const shown = formatPhone(check.phone);
    if (check.assumedFrench) preview = t('calls.form.assumedFrench', { phone: shown });
    else if (check.international) preview = t('calls.form.willSave', { phone: shown });
    else preview = t('calls.form.noCode', { phone: shown });
  }

  const change = (text: string) => {
    setValue(text);
    if (error) setError(undefined);
  };

  const save = async () => {
    if (busy) return;
    if (!check.ok) {
      haptics.warning();
      setError(phoneProblemMessage(check.problem));
      return;
    }
    setBusy(true);
    try {
      await setUserPhone(user.id, check.phone, actorId);
      haptics.success();
      onDone('saved');
    } catch (failure) {
      haptics.error();
      setError(
        errorMessage(failure, { invalid: t('calls.form.errors.invalid'), forbidden: t('calls.form.errors.forbidden') }),
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    const confirmed = await confirm({
      title: t('calls.form.removeConfirmTitle'),
      message: t('calls.form.removeConfirmMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      await setUserPhone(user.id, null, actorId);
      onDone('removed');
    } catch (failure) {
      setError(errorMessage(failure, { forbidden: t('calls.form.errors.forbidden') }));
    } finally {
      setBusy(false);
    }
  };

  const pick = async () => {
    if (picking) return;
    setPicking(true);
    setNotice(undefined);
    setChoices([]);
    try {
      const result = await pickContact();
      if (result.status === 'cancelled') return;
      if (result.status === 'denied') {
        setNotice(t('calls.form.pickDenied'));
        return;
      }
      if (result.status === 'unavailable') {
        setNotice(t('calls.form.pickUnavailable'));
        return;
      }
      const { name, phones } = result.contact;
      if (phones.length === 0) {
        setNotice(t('calls.form.pickNoPhone'));
        return;
      }
      const contactName = name || user.name;
      if (phones.length === 1) {
        change(phones[0].number);
        setNotice(t('calls.form.pickedFrom', { name: contactName }));
        return;
      }
      // Plusieurs numéros : on laisse choisir, sans rien enregistrer d'office.
      setChoices(phones);
      setNotice(t('calls.form.pickChoose', { name: contactName }));
    } finally {
      setPicking(false);
    }
  };

  const choose = (phone: ContactPhone) => {
    haptics.selection();
    change(phone.number);
    setChoices([]);
    setNotice(undefined);
  };

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        label={t('calls.form.label')}
        value={value}
        onChangeText={change}
        placeholder={t('calls.form.placeholder')}
        error={error}
        helper={preview ?? t('calls.form.helper')}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoCorrect={false}
        maxLength={24}
        autoFocus={autoFocus}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
        testID="phone-input"
      />

      <Button
        title={t('calls.form.pick')}
        icon="people-circle-outline"
        variant="secondary"
        onPress={() => void pick()}
        loading={picking}
        fullWidth
        testID="phone-pick-contact"
      />
      {notice ? (
        <Text variant="footnote" tone="secondary" accessibilityLiveRegion="polite" testID="phone-notice">
          {notice}
        </Text>
      ) : null}
      {choices.length > 0 ? (
        <View style={[styles.choices, { gap: spacing.sm }]}>
          {choices.map((phone) => (
            <Chip
              key={phone.number}
              label={phone.label ? `${phone.label} · ${phone.number}` : phone.number}
              icon="call-outline"
              onPress={() => choose(phone)}
            />
          ))}
        </View>
      ) : null}

      <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
        <Button title={t('calls.form.save')} onPress={() => void save()} loading={busy} fullWidth testID="phone-save" />
        {currentPhone ? (
          <Button
            title={t('calls.form.remove')}
            icon="trash-outline"
            variant="ghost"
            onPress={() => void remove()}
            disabled={busy}
            fullWidth
            testID="phone-remove"
          />
        ) : null}
        {onBack ? (
          <Button
            title={t('calls.form.back')}
            icon="chevron-back"
            variant="ghost"
            onPress={onBack}
            disabled={busy}
            fullWidth
            testID="phone-back"
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap' },
});
