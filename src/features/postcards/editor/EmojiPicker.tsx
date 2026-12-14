import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text as RNText, View } from 'react-native';

import { EMOJI_GROUPS, firstEmoji, type EmojiGroupId } from '@/domain/postcardStickers';
import { t } from '@/i18n';
import { Button, Chip, a11yState, useTheme, useToast } from '@/ui';

import { FieldsSheet } from './FieldsSheet';

export interface EmojiPickerProps {
  /** Émoji actuellement choisi (entouré dans la grille). */
  value?: string;
  onPick: (emoji: string) => void;
  testID: string;
}

/**
 * Choix d'un émoji : une palette classée par thème, et un bouton pour taper n'importe quel
 * autre émoji avec le clavier du téléphone.
 */
export function EmojiPicker({ value, onPick, testID }: EmojiPickerProps) {
  const { colors, spacing, radius } = useTheme();
  const toast = useToast();
  const [group, setGroup] = useState<EmojiGroupId>('travel');
  const [typing, setTyping] = useState(false);
  const emojis = EMOJI_GROUPS.find((item) => item.id === group)?.emojis ?? [];

  return (
    <View style={{ gap: spacing.xs }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: spacing.xs, paddingRight: spacing.md }}
        accessibilityLabel={t('postcards.editor.stickers.group')}>
        {EMOJI_GROUPS.map((item) => (
          <Chip
            key={item.id}
            label={t(`postcards.emojiGroups.${item.id}`)}
            selected={item.id === group}
            onPress={() => setGroup(item.id)}
            testID={`${testID}-group-${item.id}`}
          />
        ))}
      </ScrollView>
      <View style={styles.grid}>
        {emojis.map((emoji, index) => {
          const selected = emoji === value;
          return (
            <Pressable
              key={emoji}
              onPress={() => onPick(emoji)}
              style={[styles.cell, { borderRadius: radius.sm, backgroundColor: selected ? colors.primarySoft : 'transparent' }]}
              accessibilityRole="button"
              accessibilityLabel={t('postcards.editor.stickers.addEmoji', { emoji })}
              {...a11yState({ selected })}
              testID={`${testID}-${index}`}>
              <RNText allowFontScaling={false} style={styles.emoji}>
                {emoji}
              </RNText>
            </Pressable>
          );
        })}
      </View>
      <Button
        title={t('postcards.editor.stickers.customEmoji')}
        icon="happy-outline"
        variant="secondary"
        size="sm"
        onPress={() => setTyping(true)}
        testID={`${testID}-custom`}
      />
      <FieldsSheet
        visible={typing}
        title={t('postcards.editor.stickers.customEmoji')}
        fields={[{ key: 'emoji', label: t('postcards.editor.stickers.customEmojiHint'), value: '', maxLength: 32, placeholder: '🙂' }]}
        onClose={() => setTyping(false)}
        onSubmit={(values) => {
          const emoji = firstEmoji(values.emoji);
          if (emoji) onPick(emoji);
          else toast.show(t('postcards.editor.stickers.customEmojiInvalid'), { tone: 'danger' });
        }}
        testID={`${testID}-sheet`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  // Huit émojis par ligne, chacun dans une case d'au moins 44 pt de haut.
  cell: { width: '12.5%', height: 44, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 26, lineHeight: 34 },
});
