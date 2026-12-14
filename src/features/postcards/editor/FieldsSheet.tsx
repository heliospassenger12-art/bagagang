import { useState } from 'react';
import { View } from 'react-native';

import { t } from '@/i18n';
import { Button, Sheet, Text, TextField, useTheme } from '@/ui';

export interface SheetField {
  key: string;
  label: string;
  value: string;
  maxLength: number;
  placeholder?: string;
  multiline?: boolean;
}

export interface FieldsSheetProps {
  visible: boolean;
  title: string;
  fields: readonly SheetField[];
  /** Petite explication sous les champs. */
  note?: string;
  onClose: () => void;
  /** Reçoit les textes saisis, par clé de champ. */
  onSubmit: (values: Record<string, string>) => void;
  testID?: string;
}

/**
 * Feuille de saisie de texte de l'éditeur (texte d'un calque, message, adresse…).
 * Les champs sont dans une feuille plutôt que dans le panneau du bas : le clavier ne cache ainsi
 * jamais ce que l'on écrit, et la carte reste visible derrière.
 */
export function FieldsSheet({ visible, title, fields, note, onClose, onSubmit, testID }: FieldsSheetProps) {
  const { spacing } = useTheme();
  const [draft, setDraft] = useState<Record<string, string>>({});
  // À chaque ouverture, on repart des valeurs actuelles (et non d'une ancienne saisie abandonnée).
  const [wasVisible, setWasVisible] = useState(false);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setDraft(Object.fromEntries(fields.map((field) => [field.key, field.value])));
  }

  const submit = () => {
    onSubmit(Object.fromEntries(fields.map((field) => [field.key, draft[field.key] ?? field.value])));
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      scroll
      footer={<Button title={t('postcards.editor.validate')} onPress={submit} fullWidth testID={testID ? `${testID}-submit` : undefined} />}
      testID={testID}>
      <View style={{ gap: spacing.md }}>
        {fields.map((field, index) => {
          const value = draft[field.key] ?? field.value;
          return (
            <TextField
              key={field.key}
              label={field.label}
              value={value}
              onChangeText={(text) => setDraft((current) => ({ ...current, [field.key]: text }))}
              maxLength={field.maxLength}
              placeholder={field.placeholder}
              multiline={field.multiline}
              numberOfLines={field.multiline ? 5 : 1}
              autoFocus={visible && index === 0}
              returnKeyType={field.multiline ? 'default' : 'done'}
              onSubmitEditing={field.multiline ? undefined : submit}
              helper={field.multiline ? t('postcards.editor.message.counter', { count: value.length, max: field.maxLength }) : undefined}
              testID={testID ? `${testID}-${field.key}` : undefined}
            />
          );
        })}
        {note ? (
          <Text variant="footnote" tone="secondary">
            {note}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}
