import { useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Button, Chip, SectionHeader, Text, TextField, useTheme } from '@/ui';

import { CAPTION_MAX_LENGTH, captionHasTag } from './captionTags';

export interface CaptionEditorProps {
  value: string;
  onChange: (text: string) => void;
  /** Hashtags proposés (destination, type de voyage…). */
  tags: readonly string[];
  onToggleTag: (tag: string) => void;
  onCopy: () => void;
}

/** Légende modifiable : champ de texte, compteur, hashtags à basculer et bouton « Copier ». */
export function CaptionEditor({ value, onChange, tags, onToggleTag, onCopy }: CaptionEditorProps) {
  const { spacing } = useTheme();
  const [focused, setFocused] = useState(false);
  const atLimit = value.length >= CAPTION_MAX_LENGTH;
  // Sur téléphone le champ grandit tout seul. Dans un navigateur il faut lui dire
  // combien de lignes afficher (estimation : environ 36 caractères par ligne).
  const webRows =
    Platform.OS === 'web'
      ? Math.max(4, value.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 36)), 0) + 1)
      : undefined;

  return (
    <View>
      {/* Dans un champ à plusieurs lignes, « Retour » ajoute une ligne : il faut un bouton pour ranger le clavier. */}
      <SectionHeader
        title={t('share.caption.title')}
        actionLabel={focused ? t('common.done') : undefined}
        onAction={focused ? () => Keyboard.dismiss() : undefined}
      />
      <View style={{ gap: spacing.sm }}>
        <TextField
          value={value}
          onChangeText={onChange}
          multiline
          // Le champ grandit avec le texte ; c'est l'écran qui défile, pas le champ.
          scrollEnabled={false}
          rows={webRows}
          maxLength={CAPTION_MAX_LENGTH}
          placeholder={t('share.caption.placeholder')}
          accessibilityLabel={t('share.caption.a11y')}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          testID="share-caption"
        />
        <View style={[styles.meta, { gap: spacing.md }]}>
          <Text variant="caption" tone="secondary" style={styles.why}>
            {t('share.caption.why')}
          </Text>
          <Text
            variant="caption"
            tone={atLimit ? 'danger' : 'tertiary'}
            accessibilityLabel={t('share.caption.counterA11y', { count: value.length, max: CAPTION_MAX_LENGTH })}
            testID="share-caption-counter">
            {t('share.caption.counter', { count: value.length, max: CAPTION_MAX_LENGTH })}
          </Text>
        </View>

        {tags.length > 0 ? (
          <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            <Text variant="subhead" weight="medium" tone="secondary">
              {t('share.caption.hashtags')}
            </Text>
            <View style={[styles.tags, { gap: spacing.sm }]}>
              {tags.map((tag) => {
                const selected = captionHasTag(value, tag);
                return (
                  <Chip
                    key={tag}
                    label={tag}
                    selected={selected}
                    onPress={() => onToggleTag(tag)}
                    accessibilityLabel={t(selected ? 'share.caption.tagRemoveA11y' : 'share.caption.tagAddA11y', { tag })}
                    testID={`share-tag-${tag.replace('#', '')}`}
                  />
                );
              })}
            </View>
          </View>
        ) : null}

        <Button
          title={t('share.caption.copy')}
          onPress={onCopy}
          variant="tonal"
          icon="copy-outline"
          disabled={value.trim().length === 0}
          fullWidth
          style={{ marginTop: spacing.xs }}
          testID="share-copy-caption"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: 'row', alignItems: 'flex-start' },
  why: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap' },
});
