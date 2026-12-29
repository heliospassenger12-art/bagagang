import { StyleSheet, View } from 'react-native';

import { computeProgress, remainingCount } from '@/domain/checklists';
import type { Checklist, ChecklistItem, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Avatar, Card, Icon, ProgressBar, Text, useTheme, VisibilityBadge, visibilityMeta } from '@/ui';

import { dePrefix } from './checklistModel';
import { progressText } from './progressText';

export interface ChecklistCardProps {
  list: Checklist;
  /** Lignes de cette liste (pour l'avancement). */
  items: readonly ChecklistItem[];
  /** Propriétaire de la liste ; affiché seulement si ce n'est pas l'identité courante. */
  owner: User | undefined;
  mine: boolean;
  onPress: () => void;
}

/**
 * Carte d'une liste dans l'onglet : titre, badge privé/partagé toujours
 * visible, propriétaire si ce n'est pas moi, et avancement « 12/20 effectués ».
 * Tant que la liste n'est pas complète, une pastille ronde en haut à droite donne le nombre
 * d'éléments restants (comme une notification) ; elle disparaît à 100 %.
 */
export function ChecklistCard({ list, items, owner, mine, onPress }: ChecklistCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const progress = computeProgress(items);
  const complete = progress.total > 0 && progress.done === progress.total;
  const text = progressText(progress);
  const remaining = remainingCount(items);
  const a11y = {
    title: list.title,
    visibility: visibilityMeta(theme, list.visibility).label,
    progress: text,
  };

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={
        remaining > 0
          ? t('checklists.cardRemainingA11y', { ...a11y, remaining: tn('checklists.remaining', remaining) })
          : t('checklists.cardA11y', a11y)
      }
      testID={`list-card-${list.id}`}>
      <View style={[styles.top, { gap: spacing.md }]}>
        <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name={list.kind === 'packing' ? 'briefcase-outline' : 'checkbox-outline'} size={20} tone="primary" />
        </View>
        <View style={[styles.flex, { gap: spacing.xs }]}>
          <Text variant="headline" numberOfLines={2}>
            {list.title}
          </Text>
          {!mine && owner ? (
            <View style={[styles.owner, { gap: spacing.xs + 2 }]}>
              <Avatar name={owner.name} color={owner.color} avatar={owner.avatar} size={20} />
              <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
                {t('checklists.ownerList', { de: dePrefix(owner.name), name: owner.name })}
              </Text>
            </View>
          ) : null}
        </View>
        <VisibilityBadge visibility={list.visibility} sharedWithCount={list.sharedWith.length} />
      </View>
      <ProgressBar
        value={progress.ratio}
        tone={complete ? 'success' : 'primary'}
        accessibilityLabel={t('checklists.progressA11y')}
        style={{ marginTop: spacing.md }}
      />
      <View style={[styles.bottom, { marginTop: spacing.sm, gap: spacing.xs }]}>
        {complete ? <Icon name="checkmark-circle" size={16} tone="success" /> : null}
        <Text variant="footnote" tone={complete ? 'success' : 'secondary'} weight={complete ? 'semibold' : undefined}>
          {text}
        </Text>
      </View>
      {remaining > 0 ? (
        // Pastille « notification » posée sur le coin de la carte (lue avec la carte par VoiceOver).
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[styles.pill, { backgroundColor: colors.accent, borderColor: colors.background }]}
          testID={`list-card-remaining-${list.id}`}>
          <Text variant="caption" weight="bold" style={{ color: colors.onAccent }} numberOfLines={1}>
            {remaining > 99 ? '99+' : String(remaining)}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  bubble: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  owner: { flexDirection: 'row', alignItems: 'center' },
  bottom: { flexDirection: 'row', alignItems: 'center' },
  pill: {
    position: 'absolute',
    top: -8,
    right: -8,
    minWidth: 26,
    height: 26,
    paddingHorizontal: 7,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
