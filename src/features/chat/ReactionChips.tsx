import { Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { HitZone, Text, useTheme } from '@/ui';

import type { ReactionEntry } from './chatModel';

export interface ReactionChipsProps {
  entries: readonly ReactionEntry[];
  /** Aligne les pastilles à droite (sous mes messages). */
  alignEnd: boolean;
  onToggle: (emoji: string) => void;
}

/** Réactions sous une bulle : émoji + nombre ; en couleur quand l'identité affichée a réagi. Un toucher ajoute ou retire. */
export function ReactionChips({ entries, alignEnd, onToggle }: ReactionChipsProps) {
  const { colors, spacing, radius } = useTheme();
  if (entries.length === 0) return null;
  return (
    <View style={[styles.row, { gap: spacing.xs, marginTop: spacing.xs }, alignEnd ? styles.end : null]}>
      {entries.map((entry) => (
        <Pressable
          key={entry.emoji}
          onPress={() => onToggle(entry.emoji)}
          // La pastille est petite : on agrandit la zone de toucher jusqu'à 44 pt.
          hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }}
          accessibilityRole="button"
          accessibilityLabel={t('chat.reaction.toggle', { emoji: entry.emoji, count: entry.count })}
          accessibilityState={{ selected: entry.mine }}
          aria-pressed={entry.mine}
          testID={`chat-reaction-${entry.emoji}`}
          style={[
            styles.chip,
            {
              gap: spacing.xs,
              paddingHorizontal: spacing.sm,
              borderRadius: radius.pill,
              backgroundColor: entry.mine ? colors.primarySoft : colors.surface,
              borderColor: entry.mine ? colors.primary : colors.border,
            },
          ]}>
          <HitZone slop={{ top: 8, bottom: 8, left: 2, right: 2 }} />
          <Text variant="footnote">{entry.emoji}</Text>
          <Text variant="caption" weight="semibold" tone={entry.mine ? 'primary' : 'secondary'}>
            {entry.count}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  end: { justifyContent: 'flex-end' },
  chip: { flexDirection: 'row', alignItems: 'center', height: 28, borderWidth: 1 },
});
