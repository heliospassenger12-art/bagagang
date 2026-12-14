import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { hasRecipient, updateRecipient } from '@/domain/postcardEdit';
import { POSTCARD_LIMITS } from '@/domain/postcards';
import { t } from '@/i18n';
import { Button, Text, useTheme } from '@/ui';

import { FieldsSheet, type SheetField } from '../FieldsSheet';
import type { PanelProps } from '../panelTypes';

/** Destinataire : un nom et jusqu'à quatre lignes d'adresse, tous facultatifs. */
export function RecipientPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { design, apply } = editor;
  const { recipient } = design.back;
  const [editing, setEditing] = useState(false);
  const filled = hasRecipient(design);

  const fields: SheetField[] = [
    {
      key: 'name',
      label: t('postcards.editor.recipient.name'),
      value: recipient.name,
      maxLength: POSTCARD_LIMITS.shortTextLength,
      placeholder: t('postcards.editor.recipient.namePlaceholder'),
    },
    ...Array.from({ length: POSTCARD_LIMITS.recipientLines }, (_, index): SheetField => ({
      key: `line${index}`,
      label: t('postcards.editor.recipient.line', { index: index + 1 }),
      value: recipient.lines[index] ?? '',
      maxLength: POSTCARD_LIMITS.shortTextLength,
      placeholder:
        index === 0 ? t('postcards.editor.recipient.linePlaceholder1') : index === 1 ? t('postcards.editor.recipient.linePlaceholder2') : undefined,
    })),
  ];

  return (
    <View style={{ gap: spacing.sm }}>
      {filled ? (
        <View accessible testID="postcard-recipient-summary">
          {recipient.name ? (
            <Text variant="subhead" weight="semibold">
              {recipient.name}
            </Text>
          ) : null}
          {recipient.lines.filter(Boolean).map((line, index) => (
            <Text key={index} variant="footnote" tone="secondary">
              {line}
            </Text>
          ))}
        </View>
      ) : (
        <Text variant="footnote" tone="secondary">
          {t('postcards.editor.recipient.empty')}
        </Text>
      )}
      <View style={[styles.wrap, { gap: spacing.xs }]}>
        <Button
          title={filled ? t('postcards.editor.recipient.editFilled') : t('postcards.editor.recipient.edit')}
          icon="create-outline"
          variant={filled ? 'tonal' : 'primary'}
          size="sm"
          onPress={() => setEditing(true)}
          testID="postcard-recipient-edit"
        />
        {filled ? (
          <Button
            title={t('postcards.editor.recipient.clear')}
            icon="trash-outline"
            variant="ghost"
            size="sm"
            onPress={() => apply((current) => updateRecipient(current, { name: '', lines: [] }))}
            testID="postcard-recipient-clear"
          />
        ) : null}
      </View>
      <Text variant="caption" tone="secondary">
        {t('postcards.editor.recipient.privacy')}
      </Text>
      <FieldsSheet
        visible={editing}
        title={t('postcards.editor.recipient.sheetTitle')}
        fields={fields}
        note={t('postcards.editor.recipient.privacy')}
        onClose={() => setEditing(false)}
        onSubmit={(values) =>
          apply((current) =>
            updateRecipient(current, {
              name: (values.name ?? '').trim(),
              // Les lignes laissées vides au milieu sont retirées : l'adresse reste compacte.
              lines: Array.from({ length: POSTCARD_LIMITS.recipientLines }, (_, index) => (values[`line${index}`] ?? '').trim()).filter(Boolean),
            }),
          )
        }
        testID="postcard-recipient-sheet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
