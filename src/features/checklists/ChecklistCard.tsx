import { StyleSheet, View } from 'react-native';

import { computeProgress } from '@/domain/checklists';
import type { Checklist, ChecklistItem, User } from '@/domain/types';
import { t } from '@/i18n';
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
 */
export function ChecklistCard({ list, items, owner, mine, onPress }: ChecklistCardProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const progress = computeProgress(items);
  const complete = progress.total > 0 && progress.done === progress.total;
  const text = progressText(progress);

  return (
    <Card
      onPress={onPress}
      accessibilityLabel={t('checklists.cardA11y', {
        title: list.title,
        visibility: visibilityMeta(theme, list.visibility).label,
        progress: text,
      })}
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
              <Avatar name={owner.name} color={owner.color} size={20} />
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
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  bubble: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  owner: { flexDirection: 'row', alignItems: 'center' },
  bottom: { flexDirection: 'row', alignItems: 'center' },
});
