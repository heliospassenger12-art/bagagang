import { Pressable, StyleSheet, View } from 'react-native';

import { formatMoney, getCurrency } from '@/domain/money';
import type { ID, SplitMode, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import {
  Avatar,
  Button,
  Card,
  Divider,
  Icon,
  IconButton,
  SegmentedControl,
  Text,
  TextField,
  a11yState,
  useTheme,
  type IconName,
  type TextTone,
} from '@/ui';

import { nameOrMe } from './expenseDisplay';
import { MAX_WEIGHT, minorToInput, spreadRemainder, type DraftEvaluation, type ExpenseDraft } from './expenseModel';

export interface SplitEditorProps {
  draft: ExpenseDraft;
  /** Résultat de `evaluateDraft` : parts calculées, reste à répartir, erreurs. */
  evaluation: DraftEvaluation;
  /** Participants, et amis sans l'app. */
  people: User[];
  usersById: Record<ID, User>;
  /** Identité affichée. */
  meId: ID;
  onChange: (changes: Partial<ExpenseDraft>) => void;
  /** `true` après une tentative d'enregistrement : les avertissements passent en rouge. */
  showErrors: boolean;
}

interface Summary {
  text: string;
  tone: TextTone;
  icon?: IconName;
}

/**
 * Répartition d'une dépense commune : qui est concerné (case à cocher) et
 * comment on partage (égal, par parts, ou montants saisis à la main : la dernière
 * case se remplit toute seule avec ce qui reste).
 */
export function SplitEditor({ draft, evaluation, people, usersById, meId, onChange, showErrors }: SplitEditorProps) {
  const { colors, spacing } = useTheme();
  const currency = getCurrency(draft.currency);
  const mode = draft.splitMode;

  const toggle = (id: ID) => {
    const included = draft.included.includes(id);
    if (included) haptics.light();
    else haptics.selection();
    onChange({ included: included ? draft.included.filter((other) => other !== id) : [...draft.included, id] });
  };
  const setWeight = (id: ID, weight: number) => {
    haptics.selection();
    onChange({ weights: { ...draft.weights, [id]: Math.min(MAX_WEIGHT, Math.max(1, weight)) } });
  };

  const spread = () => {
    haptics.selection();
    onChange(spreadRemainder(draft, people.map((person) => person.id)));
  };

  // Phrase sous la liste : ce qui manque pour pouvoir enregistrer, ou la confirmation que tout est réparti.
  const summary = ((): Summary | null => {
    const error = evaluation.splitError;
    if (error === 'no-participants') {
      return { text: t('expenses.split.errors.noParticipants'), tone: 'danger', icon: 'alert-circle' };
    }
    if (error === 'invalid-member-amount') {
      return { text: t('expenses.split.errors.invalidMemberAmount'), tone: 'danger', icon: 'alert-circle' };
    }
    if (error === 'invalid-weights') {
      return { text: t('expenses.split.errors.invalidWeights'), tone: 'danger', icon: 'alert-circle' };
    }
    if (evaluation.amountMinor === null) {
      return mode === 'amounts' ? { text: t('expenses.split.needAmount'), tone: showErrors ? 'danger' : 'secondary' } : null;
    }
    if (mode === 'amounts' && evaluation.remainingMinor !== null) {
      const rest = evaluation.remainingMinor;
      if (rest === 0) return { text: t('expenses.split.allSplit'), tone: 'success', icon: 'checkmark-circle' };
      const amount = formatMoney(Math.abs(rest), draft.currency);
      return rest > 0
        ? { text: t('expenses.split.remaining', { amount }), tone: showErrors ? 'danger' : 'warning', icon: 'alert-circle' }
        : { text: t('expenses.split.over', { amount }), tone: 'danger', icon: 'alert-circle' };
    }
    if (mode === 'equal') {
      return { text: tn('expenses.split.equalSummary', evaluation.participantIds.length), tone: 'secondary' };
    }
    return null;
  })();

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="subhead" weight="medium" tone="secondary">
        {t('expenses.split.title')}
      </Text>
      <SegmentedControl<SplitMode>
        options={[
          { value: 'equal', label: t('expenses.split.equal') },
          { value: 'shares', label: t('expenses.split.shares') },
          { value: 'amounts', label: t('expenses.split.amounts') },
        ]}
        value={mode}
        onChange={(splitMode) => onChange({ splitMode })}
        accessibilityLabel={t('expenses.split.modeLabel')}
        testID="split-mode"
      />
      <Card padding="none" elevated={false} style={styles.clip} testID="split-members">
        {people.map((member, index) => {
          const included = draft.included.includes(member.id);
          const name = nameOrMe(usersById, member.id, meId);
          const share = evaluation.shareByUser[member.id];
          const shareText = share !== undefined ? formatMoney(share, draft.currency) : '—';
          const weight = draft.weights[member.id] ?? 1;
          // Case laissée vide : ce qui reste s'y écrit tout seul, et suit les autres montants.
          const filled = evaluation.filledIds.includes(member.id) && share !== undefined;
          return (
            <View key={member.id}>
              {index > 0 ? <Divider inset={spacing.md} /> : null}
              <View style={[styles.row, { paddingRight: spacing.md, gap: spacing.sm }]}>
                {/* Toute la partie gauche est la case à cocher : cible large, facile à toucher. */}
                <Pressable
                  onPress={() => toggle(member.id)}
                  accessibilityRole="checkbox"
                  accessibilityLabel={t('expenses.split.include', { name })}
                  {...a11yState({ checked: included })}
                  testID={`split-member-${member.name}`}
                  style={({ pressed }) => [
                    styles.main,
                    { paddingLeft: spacing.md, gap: spacing.sm },
                    pressed ? { backgroundColor: colors.pressed } : null,
                  ]}>
                  <Icon
                    name={included ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={included ? colors.primary : colors.textTertiary}
                  />
                  <Avatar name={member.name} color={member.color} avatar={member.avatar} size={28} />
                  <View style={styles.texts}>
                    <Text variant="callout" tone={included ? 'default' : 'tertiary'} numberOfLines={1}>
                      {name}
                    </Text>
                    {included && mode === 'shares' ? (
                      <Text variant="footnote" tone="secondary" testID={`split-share-${member.name}`}>
                        {shareText}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                {included && mode === 'equal' ? (
                  <Text variant="callout" weight="semibold" testID={`split-share-${member.name}`}>
                    {shareText}
                  </Text>
                ) : null}
                {included && mode === 'shares' ? (
                  <View style={[styles.stepper, { gap: spacing.xs }]}>
                    <IconButton
                      icon="remove"
                      size="sm"
                      filled
                      disabled={weight <= 1}
                      onPress={() => setWeight(member.id, weight - 1)}
                      accessibilityLabel={t('expenses.split.less', { name })}
                      testID={`split-less-${member.name}`}
                    />
                    <Text
                      variant="callout"
                      weight="semibold"
                      align="center"
                      accessibilityLabel={tn('expenses.split.weight', weight)}
                      style={styles.weight}
                      testID={`split-weight-${member.name}`}>
                      {weight}
                    </Text>
                    <IconButton
                      icon="add"
                      size="sm"
                      filled
                      disabled={weight >= MAX_WEIGHT}
                      onPress={() => setWeight(member.id, weight + 1)}
                      accessibilityLabel={t('expenses.split.more', { name })}
                      testID={`split-more-${member.name}`}
                    />
                  </View>
                ) : null}
                {included && mode === 'amounts' ? (
                  <TextField
                    value={draft.amountTexts[member.id] ?? ''}
                    onChangeText={(text) => onChange({ amountTexts: { ...draft.amountTexts, [member.id]: text } })}
                    placeholder={filled ? minorToInput(share, draft.currency) : t('expenses.form.amountPlaceholder')}
                    placeholderTextColor={filled ? colors.text : undefined}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    accessibilityLabel={t('expenses.split.memberAmount', { name })}
                    right={<Text tone="secondary">{currency.symbol}</Text>}
                    containerStyle={styles.amountField}
                    testID={`split-amount-${member.name}`}
                  />
                ) : null}
              </View>
            </View>
          );
        })}
      </Card>
      {summary ? (
        <View style={[styles.summary, { gap: spacing.xs + 2 }]} accessibilityLiveRegion="polite">
          {summary.icon ? <Icon name={summary.icon} size={18} tone={summary.tone} /> : null}
          <Text variant="subhead" weight="medium" tone={summary.tone} style={styles.texts} testID="split-summary">
            {summary.text}
          </Text>
        </View>
      ) : null}
      {mode === 'amounts' && (evaluation.remainingMinor ?? 0) > 0 ? (
        <Button title={t('expenses.split.spread')} variant="tonal" size="sm" onPress={spread} testID="split-spread" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  texts: { flex: 1, minWidth: 0 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center' },
  weight: { minWidth: 24 },
  amountField: { width: 128 },
  // Le fond « pressé » d'une ligne ne dépasse pas des coins arrondis de la carte.
  clip: { overflow: 'hidden' },
});
