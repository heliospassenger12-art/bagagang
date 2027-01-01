import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { formatRelativeDay, parseISODate, toISODate, todayISO } from '@/domain/dates';
import { CURRENCY_CODES, formatMoney, getCurrency } from '@/domain/money';
import type { Expense, ExpenseCategory, ISODate } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { shareItemToChat } from '@/features/common/shareToChat';
import { savedDraft, useDraft } from '@/features/common/useDraft';
import { leaveUnsaved, useUnsavedGuard } from '@/features/common/useUnsavedGuard';
import { OptionSheet } from '@/features/trip/OptionSheet';
import { PickerField } from '@/features/trip/PickerField';
import { t, tn } from '@/i18n';
import { createExpense, updateExpense } from '@/services/expenses';
import { haptics } from '@/services/haptics';
import {
  Button,
  Card,
  ChoiceTiles,
  DateField,
  KEYBOARD_DISMISS,
  MoreOptions,
  Screen,
  ScreenHeader,
  SwitchRow,
  Text,
  TextField,
  VisibilityBadge,
  useTheme,
  useToast,
} from '@/ui';

import { CATEGORY_ICONS, editedLabel, leaveToExpenses, nameOf, nameOrMe } from './expenseDisplay';
import {
  EXPENSE_CATEGORIES,
  currencyPatch,
  draftFromExpense,
  evaluateDraft,
  inputFromExpense,
  newDraft,
  type ExpenseDraft,
} from './expenseModel';
import { MemberChip } from './MemberChip';
import { MissingPeople } from './MissingPeople';
import { removeExpense } from './removeExpense';
import { SplitEditor } from './SplitEditor';
import { peopleOf, type ExpenseContext } from './useExpenseContext';

export interface ExpenseFormProps {
  ctx: ExpenseContext;
  /** Dépense à modifier ; absente pour une nouvelle dépense. */
  expense?: Expense;
  /** Nouvelle dépense ouverte depuis « Mon budget » : démarre en dépense perso. */
  initialPrivate?: boolean;
  /** Nouvelle dépense : catégorie déjà choisie. */
  initialCategory?: ExpenseCategory;
  /** Nouvelle dépense : titre et jour repris d'un événement du programme. */
  initial?: { title: string; date: ISODate };
}

/** Formulaire d'une dépense, utilisé pour l'ajout comme pour la modification. */
export function ExpenseForm({ ctx, expense, initialPrivate = false, initialCategory, initial }: ExpenseFormProps) {
  const { tripId, trip, me, usersById } = ctx;
  // Qui peut payer et partager : les participants et les amis sans l'app.
  const people = useMemo(() => peopleOf(ctx, expense), [ctx, expense]);
  const peopleIds = useMemo(() => people.map((person) => person.id), [people]);
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const toast = useToast();

  const draftKey = `expense:${tripId}:${initialPrivate}`;
  const [resumed] = useState(() => (expense ? null : savedDraft<ExpenseDraft>(draftKey)));
  const [draft, setDraft] = useState<ExpenseDraft>(() =>
    expense
      ? draftFromExpense(expense, trip.baseCurrency, peopleIds)
      : {
          ...newDraft({
            baseCurrency: trip.baseCurrency,
            memberIds: peopleIds,
            meId: me.id,
            today: todayISO(),
            isPrivate: initialPrivate,
            category: initialCategory,
          }),
          ...initial,
          ...resumed,
        },
  );
  // Brouillon tel qu'il était à l'ouverture : sert à savoir si des changements attendent d'être enregistrés.
  const [openedDraft] = useState(() => JSON.stringify(draft));
  const [showErrors, setShowErrors] = useState(false);
  const { saving, setSaving, askFirst } = useUnsavedGuard([draft], resumed !== null);
  useDraft(draftKey, expense || saving || (resumed === null && JSON.stringify(draft) === openedDraft) ? null : draft);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  // Date, catégorie, répartition et note sont rangées : ouvertes d'office si la dépense en a de particulières.
  const [optionsOpen, setOptionsOpen] = useState(
    () =>
      !!expense &&
      (draft.note.trim() !== '' || draft.splitMode !== 'equal' || !trip.memberIds.every((id) => draft.included.includes(id))),
  );

  const patch = (changes: Partial<ExpenseDraft>) => setDraft((current) => ({ ...current, ...changes }));

  // Tout est recalculé à chaque frappe : parts, reste à répartir, conversion, erreurs.
  const evaluation = useMemo(
    () => evaluateDraft(draft, trip.baseCurrency, peopleIds),
    [draft, trip.baseCurrency, peopleIds],
  );

  const currencyOptions = useMemo(
    () =>
      CURRENCY_CODES.map((code) => {
        const currency = getCurrency(code);
        return {
          value: code,
          label: t('expenses.form.currencyOption', { code, name: currency.name }),
          subtitle: currency.symbol,
        };
      }),
    [],
  );

  const currency = getCurrency(draft.currency);
  // Passer de commune à perso change qui voit la dépense : réservé à la personne qui l'a créée.
  const canChangePrivacy = !expense || expense.ownerId === me.id;
  const ownerName = expense ? nameOf(usersById, expense.ownerId) : me.name;
  const edited = expense ? editedLabel(expense, usersById, me.id) : null;

  const amountError =
    evaluation.amountError === 'invalid'
      ? t('expenses.form.amountInvalid')
      : evaluation.amountError === 'required' && showErrors
        ? t('expenses.form.amountRequired')
        : undefined;

  const leave = () => leaveToExpenses(tripId);

  const save = async () => {
    const input = evaluation.input;
    if (!input) {
      // On montre toutes les erreurs d'un coup plutôt que de griser le bouton sans explication.
      setShowErrors(true);
      // Une erreur de répartition est rangée dans « Plus d'options » : on la montre.
      if (evaluation.splitError) setOptionsOpen(true);
      haptics.warning();
      toast.show(t('expenses.form.fixErrors'), { tone: 'danger' });
      return;
    }
    setSaving(true);
    try {
      if (expense) await updateExpense(expense.id, input, me.id);
      else await createExpense(tripId, input, me.id);
      haptics.success();
      toast.show(t(expense ? 'expenses.form.updated' : 'expenses.form.created'), { tone: 'success' });
      leave();
    } catch (error) {
      haptics.error();
      toast.show(
        errorMessage(error, {
          forbidden: t(canChangePrivacy ? 'expenses.errors.forbidden' : 'expenses.errors.forbiddenPrivacy'),
          invalid: t('expenses.errors.invalid'),
          'not-found': t('expenses.errors.notFound'),
        }),
        { tone: 'danger' },
      );
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!expense) return;
    try {
      const { removed, undo } = await removeExpense(expense, ctx);
      if (!removed) return;
      leaveUnsaved();
      haptics.success();
      toast.show(t('expenses.form.deleted'), undoable(undo));
      leave();
    } catch (error) {
      toast.show(
        errorMessage(error, { forbidden: t('expenses.errors.forbidden'), 'not-found': t('expenses.errors.notFound') }),
        { tone: 'danger' },
      );
    }
  };

  const sendToChat = async () => {
    if (!expense) return;
    // Le chat montrerait l'ancienne version : on fait d'abord enregistrer les changements en cours.
    if (JSON.stringify(draft) !== openedDraft) {
      haptics.warning();
      toast.show(t('expenses.form.saveBeforeChat'));
      return;
    }
    const result = await shareItemToChat({
      tripId,
      me,
      item: expense,
      type: 'expense',
      ownerName,
      // Une dépense perso doit d'abord devenir commune : elle garde son montant, payée par et pour son auteur.
      makeGroup: () => updateExpense(expense.id, inputFromExpense(expense, false), me.id),
    });
    if (result === 'sent') {
      haptics.success();
      toast.show(t('chatShare.sent'), { tone: 'success' });
    } else if (result === 'failed') {
      toast.show(t('chatShare.failed'), { tone: 'danger' });
    }
  };

  const optionsSummary = [
    formatRelativeDay(draft.date, todayISO()),
    evaluation.category ? t(`expenses.categories.${evaluation.category}`) : null,
    draft.isPrivate
      ? null
      : // Un ami sans l'app compte par défaut : on écrit alors le nombre plutôt que « Entre tous ».
        draft.splitMode === 'equal' && draft.included.length === people.length && people.length === trip.memberIds.length
        ? t('expenses.form.splitAll')
        : tn('expenses.form.splitSome', evaluation.participantIds.length),
  ]
    .filter(Boolean)
    .join(' · ');

  const label = (text: string) => (
    <Text variant="subhead" weight="medium" tone="secondary">
      {text}
    </Text>
  );

  return (
    <Screen
      padded={false}
      header={<ScreenHeader look="money" sticker="pizza" title={t(expense ? 'expenses.form.editTitle' : 'expenses.form.newTitle')} back={() => void askFirst(leave)} />}
      footer={
        <Button
          title={t(expense ? 'expenses.form.save' : 'expenses.form.create')}
          onPress={() => void save()}
          loading={saving}
          size="lg"
          fullWidth
          testID="expense-save"
        />
      }
      testID="expense-form">
      {/* Ce défilement remonte tout seul le champ en cours de saisie au-dessus du clavier. */}
      <KeyboardAwareScrollView
        bottomOffset={spacing.xl}
        keyboardShouldPersistTaps="handled"
        // Faire défiler le formulaire range le clavier (le pavé numérique de l'iPhone n'a pas de touche « OK »).
        keyboardDismissMode={KEYBOARD_DISMISS}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg }}>
        {/* Privé ou partagé : toujours visible en haut, et mis à jour dès qu'on touche l'interrupteur. */}
        <View style={{ gap: spacing.xs }}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <VisibilityBadge
              visibility={draft.isPrivate ? 'private' : 'group'}
              long
              editable={false}
              testID="expense-visibility"
            />
            {expense ? (
              <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex} testID="expense-owner">
                {expense.ownerId === me.id
                  ? t('expenses.form.createdByYou')
                  : t('expenses.form.createdBy', { name: ownerName })}
              </Text>
            ) : null}
          </View>
          {/* Tout le monde peut corriger une dépense commune : on voit qui l'a fait. */}
          {edited ? (
            <Text variant="footnote" tone="secondary" testID="expense-edited">
              {edited}
            </Text>
          ) : null}
        </View>

        <TextField
          label={t('expenses.form.title')}
          value={draft.title}
          onChangeText={(title) => patch({ title })}
          placeholder={t('expenses.form.titlePlaceholder')}
          error={showErrors && evaluation.titleMissing ? t('expenses.form.titleRequired') : undefined}
          maxLength={80}
          autoCapitalize="sentences"
          returnKeyType="next"
          testID="expense-title"
        />

        <View style={[styles.rowTop, { gap: spacing.md }]}>
          <TextField
            label={t('expenses.form.amount')}
            value={draft.amountText}
            onChangeText={(amountText) => patch({ amountText })}
            placeholder={t('expenses.form.amountPlaceholder')}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={amountError}
            right={<Text tone="secondary">{currency.symbol}</Text>}
            containerStyle={styles.amount}
            testID="expense-amount"
          />
          <PickerField
            label={t('expenses.form.currency')}
            value={draft.currency}
            onPress={() => setCurrencyOpen(true)}
            style={styles.flex}
            testID="expense-currency"
          />
        </View>

        {evaluation.foreign ? (
          <View style={{ gap: spacing.sm }}>
            <TextField
              label={t('expenses.form.rate')}
              value={draft.rateText}
              onChangeText={(rateText) => patch({ rateText })}
              keyboardType="decimal-pad"
              inputMode="decimal"
              left={<Text tone="secondary">{t('expenses.form.rateLeft', { from: draft.currency })}</Text>}
              right={<Text tone="secondary">{trip.baseCurrency}</Text>}
              error={evaluation.rate === null ? t('expenses.form.rateInvalid') : undefined}
              helper={t('expenses.form.rateHint')}
              testID="expense-rate"
            />
            <View
              style={[
                styles.row,
                { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
              ]}>
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {t('expenses.form.convertedLabel')}
              </Text>
              <Text variant="headline" testID="expense-converted">
                {evaluation.baseMinor !== null
                  ? t('expenses.form.converted', { amount: formatMoney(evaluation.baseMinor, trip.baseCurrency) })
                  : '—'}
              </Text>
            </View>
          </View>
        ) : null}

        <Card padding="none" elevated={false} style={styles.clip}>
          <SwitchRow
            label={t('expenses.form.private')}
            description={
              canChangePrivacy
                ? t('expenses.form.privateHint')
                : t('expenses.form.privateLocked', { name: ownerName })
            }
            icon="lock-closed-outline"
            value={draft.isPrivate}
            onValueChange={(isPrivate) => patch({ isPrivate })}
            disabled={!canChangePrivacy}
            testID="expense-private"
          />
        </Card>

        {/* Jamais « partagée avec le groupe » avec soi seul, sans le dire. */}
        {draft.isPrivate ? null : (
          <MissingPeople ctx={ctx} onAdded={(ids) => setDraft((current) => ({ ...current, included: [...new Set([...current.included, ...ids])] }))} />
        )}

        {draft.isPrivate ? null : (
          <View style={{ gap: spacing.xs + 2 }}>
            {label(t('expenses.form.paidBy'))}
            <View style={[styles.chips, { gap: spacing.sm }]} accessibilityRole="radiogroup">
              {people.map((person) => (
                <MemberChip
                  key={person.id}
                  user={person}
                  label={nameOrMe(usersById, person.id, me.id)}
                  selected={draft.paidBy === person.id}
                  onPress={() => patch({ paidBy: person.id })}
                  testID={`expense-payer-${person.name}`}
                />
              ))}
            </View>
          </View>
        )}

        <MoreOptions open={optionsOpen} onOpenChange={setOptionsOpen} summary={optionsSummary} testID="expense-more">
          <DateField
            label={t('expenses.form.date')}
            value={parseISODate(draft.date)}
            onChange={(date) => patch({ date: toISODate(date) })}
            testID="expense-date"
          />

          <View style={{ gap: spacing.xs + 2 }}>
            {label(t('expenses.form.category'))}
            <ChoiceTiles
              options={EXPENSE_CATEGORIES.map((category) => ({ value: category, label: t(`expenses.categories.${category}`), icon: CATEGORY_ICONS[category], testID: `expense-category-${category}` }))}
              value={evaluation.category}
              onChange={(category) => patch({ category })}
            />
          </View>

          {draft.isPrivate ? null : (
            <SplitEditor
              draft={draft}
              evaluation={evaluation}
              people={people}
              usersById={usersById}
              meId={me.id}
              onChange={patch}
              showErrors={showErrors}
            />
          )}

          <TextField
            label={t('expenses.form.note')}
            value={draft.note}
            onChangeText={(note) => patch({ note })}
            placeholder={t('expenses.form.notePlaceholder')}
            multiline
            maxLength={500}
            testID="expense-note"
          />
        </MoreOptions>

        {expense ? (
          <View style={{ gap: spacing.sm }}>
            <Button
              title={t('chatShare.action')}
              icon="chatbubble-ellipses-outline"
              variant="tonal"
              onPress={() => void sendToChat()}
              fullWidth
              testID="expense-send-chat"
            />
            <Button
              title={t('expenses.form.delete')}
              icon="trash-outline"
              variant="danger"
              onPress={() => void remove()}
              fullWidth
              testID="expense-delete"
            />
          </View>
        ) : null}
      </KeyboardAwareScrollView>

      {/* La feuille reste montée : c'est `visible` qui l'ouvre et la ferme. */}
      <OptionSheet
        visible={currencyOpen}
        onClose={() => setCurrencyOpen(false)}
        title={t('expenses.form.currency')}
        options={currencyOptions}
        value={draft.currency}
        onSelect={(code) => patch(currencyPatch(code, trip.baseCurrency))}
        searchPlaceholder={t('expenses.form.currencySearch')}
        emptyLabel={t('expenses.form.currencyEmpty')}
        testID="expense-currency-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  amount: { flex: 1.4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  clip: { overflow: 'hidden' },
});
