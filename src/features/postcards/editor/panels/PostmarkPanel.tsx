import { useState } from 'react';
import { View } from 'react-native';

import { updateBack, updatePostmark } from '@/domain/postcardEdit';
import { POSTCARD_INKS } from '@/domain/postcardPalette';
import { t } from '@/i18n';
import { Button, SwitchRow, useTheme } from '@/ui';

import { ColorRow } from '../ColorRow';
import { FieldsSheet } from '../FieldsSheet';
import type { PanelProps } from '../panelTypes';

/** Cachet de la poste (lieu, date, lignes ondulées) et étiquette « PAR AVION ». */
export function PostmarkPanel({ editor }: PanelProps) {
  const { spacing } = useTheme();
  const { design, apply } = editor;
  const { postmark, airmail } = design.back;
  const [editing, setEditing] = useState(false);

  return (
    <View style={{ gap: spacing.sm }}>
      <SwitchRow
        label={t('postcards.editor.postmark.enabled')}
        description={t('postcards.editor.postmark.enabledHint')}
        value={postmark.enabled}
        onValueChange={(enabled) => apply((current) => updatePostmark(current, { enabled }))}
        testID="postcard-postmark-enabled"
      />
      {postmark.enabled ? (
        <>
          <Button
            title={t('postcards.editor.postmark.edit')}
            icon="create-outline"
            variant="tonal"
            size="sm"
            onPress={() => setEditing(true)}
            testID="postcard-postmark-edit"
          />
          <ColorRow
            label={t('postcards.editor.postmark.color')}
            value={postmark.color}
            colors={POSTCARD_INKS}
            onChange={(color) => apply((current) => updatePostmark(current, { color }))}
            testID="postcard-postmark-color"
          />
        </>
      ) : null}
      <SwitchRow
        label={t('postcards.editor.postmark.airmail')}
        description={t('postcards.editor.postmark.airmailHint')}
        value={airmail}
        onValueChange={(value) => apply((current) => updateBack(current, { airmail: value }))}
        testID="postcard-airmail"
      />
      <FieldsSheet
        visible={editing}
        title={t('postcards.editor.postmark.sheetTitle')}
        fields={[
          { key: 'place', label: t('postcards.editor.postmark.place'), value: postmark.place, maxLength: 28 },
          { key: 'date', label: t('postcards.editor.postmark.date'), value: postmark.date, maxLength: 20 },
        ]}
        onClose={() => setEditing(false)}
        onSubmit={(values) => apply((current) => updatePostmark(current, { place: values.place.trim(), date: values.date.trim() }))}
        testID="postcard-postmark-sheet"
      />
    </View>
  );
}
