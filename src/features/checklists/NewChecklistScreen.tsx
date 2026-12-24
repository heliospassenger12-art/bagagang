import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { templatesFor } from '@/domain/checklistTemplates';
import { activitiesUsedBy, adaptTemplateItems, type PackingContext } from '@/domain/packingPlan';
import type { ChecklistTemplate, TemplateCompanion } from '@/domain/checklistTemplates';
import { KIDS, PETS, type CompanionCounts } from '@/domain/companions';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import type { ChecklistKind } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { TripUnavailable } from '@/features/trip';
import { CompanionCounters } from '@/features/trip/CompanionCounters';
import { t, tn } from '@/i18n';
import { createChecklist } from '@/services/checklists';
import { useCompanions } from '@/services/companions';
import { haptics } from '@/services/haptics';

import { usePackingContext } from './usePackingContext';
import {
  a11yState,
  Button,
  Card,
  Icon,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  TextField,
  useTheme,
  useToast,
  VisibilityBadge,
  VisibilityPicker,
  type IconName,
} from '@/ui';

/** `null` = « Liste vide » (aucun modèle). */
type TemplateChoice = string | null;

/** Création d'une liste : type, modèle de départ, nom et partage (privé par défaut). */
export default function NewChecklistScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <NewChecklistForm ctx={ctx} />;
}

function defaultBlankTitle(kind: ChecklistKind): string {
  return kind === 'packing' ? t('checklists.create.defaultPacking') : t('checklists.create.defaultTodo');
}

/** « 5 nuits · hiver · randonnée, plage » : ce qui a servi à adapter la valise. */
function packingReasons(context: PackingContext, template: ChecklistTemplate, count = 1): string {
  const activities = activitiesUsedBy(template, context)
    .map((activity) => t(`checklists.create.activities.${activity}`))
    .join(', ');
  const people = context.people > 1 ? tn('checklists.create.people', context.people) : '';
  // Valise vide de l'animal « autre » : rien n'a été adapté.
  if (template.companion === 'other') return '';
  // Valise d'un enfant ou d'un animal : leur nombre et la durée.
  if (template.companion) {
    const who = template.companion === 'pet' ? '' : tn(`checklists.create.companions.${template.companion}`, count);
    return [who, context.nights === 0 ? t('checklists.create.dayTrip') : tn('checklists.create.nights', context.nights)].filter((part) => part.length > 0).join(' · ');
  }
  if (template.kind === 'todo' || template.audience === 'group') {
    return [people, activities].filter((part) => part.length > 0).join(' · ');
  }
  const parts = [
    context.nights === 0 ? t('checklists.create.dayTrip') : tn('checklists.create.nights', context.nights),
    context.seasons.map((season) => t(`checklists.create.seasons.${season}`)).join(' / '),
    activities,
  ];
  return parts.filter((part) => part.length > 0).join(' · ');
}

/** « Valise : furet » pour l'animal « autre » dont on connaît le nom ; sinon le titre du modèle. */
function templateTitle(template: ChecklistTemplate, counts: CompanionCounts): string {
  return template.companion === 'other' && counts.otherName ? t('checklists.create.otherPetTitle', { name: counts.otherName }) : template.title;
}

function NewChecklistForm({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, members } = ctx;
  const theme = useTheme();
  const { colors, spacing } = theme;
  const toast = useToast();
  const packing = usePackingContext(ctx);

  const [kind, setKind] = useState<ChecklistKind>('packing');
  // Enfants et animaux (dits sur ce téléphone) : leurs valises s'ajoutent aux modèles proposés.
  const counts = useCompanions(tripId, me.id);
  const companions = useMemo<TemplateCompanion[]>(
    () => [...[...KIDS, ...PETS].filter((one) => counts[one] > 0), ...(counts.unknownPet ? (['pet'] as const) : [])],
    [counts],
  );
  const countOf = (template: ChecklistTemplate | undefined) => (template?.companion && template.companion !== 'pet' ? Math.max(1, counts[template.companion]) : 1);
  const templates = useMemo(() => templatesFor(kind, trip.type, companions), [kind, trip.type, companions]);
  // Le premier modèle est celui qui correspond au type de voyage : on le propose d'office.
  const [pickedKey, setTemplateKey] = useState<TemplateChoice>(() => templatesFor('packing', trip.type)[0]?.key ?? null);
  // Une valise « bébé » choisie puis décochée dans « Avec vous » n'est plus proposée : on revient au premier modèle.
  const templateKey: TemplateChoice = pickedKey === null || templates.some((template) => template.key === pickedKey) ? pickedKey : (templates[0]?.key ?? null);
  // Tant qu'on n'a pas tapé son propre nom (`null`), le nom suit le modèle choisi.
  const [typedTitle, setTypedTitle] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [share, setShare] = useState<ShareSettings>(PRIVATE);
  const [shareOpen, setShareOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [allShown, setAllShown] = useState(false);

  const titleFor = (nextKind: ChecklistKind, key: TemplateChoice): string =>
    {
    const template = templatesFor(nextKind, trip.type, companions).find((one) => one.key === key);
    return template ? templateTitle(template, counts) : defaultBlankTitle(nextKind);
  };

  const title = typedTitle ?? titleFor(kind, templateKey);

  const changeKind = (next: ChecklistKind) => {
    if (next === kind) return;
    const first = templatesFor(next, trip.type)[0]?.key ?? null;
    setKind(next);
    setAllShown(false);
    setTemplateKey(first);
  };

  const chooseTemplate = (key: TemplateChoice) => {
    haptics.selection();
    setTemplateKey(key);
    if (typedTitle === null) setTitleError(undefined);
  };

  const submit = async () => {
    if (saving) return;
    if (title.trim().length === 0) {
      setTitleError(t('checklists.create.nameRequired'));
      haptics.warning();
      return;
    }
    setSaving(true);
    try {
      const list = await createChecklist({ tripId, title, kind, templateKey, share, packing, companionCount: countOf(templates.find((template) => template.key === templateKey)) }, me.id);
      haptics.success();
      // `replace` : le bouton retour de la liste ramène à l'onglet, pas à ce formulaire.
      router.replace(`/trip/${tripId}/list/${list.id}`);
    } catch (error) {
      setSaving(false);
      toast.show(errorMessage(error, { invalid: t('checklists.create.nameRequired') }), { tone: 'danger' });
    }
  };

  // Ce qui a servi à adapter la liste choisie (vide : rien d'adapté, la ligne ne s'affiche pas).
  const selectedTemplate = templates.find((template) => template.key === templateKey);
  const reasons =
    packing && selectedTemplate && (kind === 'packing' || selectedTemplate.key === 'todo-preparation')
      ? packingReasons(packing, selectedTemplate, countOf(selectedTemplate))
      : '';

  // Peu de choix d'abord : le modèle du voyage, ceux de « Avec vous », le matériel commun à plusieurs, et celui qu'on a choisi ; les autres repliés.
  const isFront = (template: ChecklistTemplate) => template === templates[0] || Boolean(template.companion) || (template.audience === 'group' && (packing?.people ?? 1) > 1) || template.key === templateKey;
  const hiddenCount = templates.filter((template) => !isFront(template)).length;
  const foldable = !allShown && hiddenCount > 1;

  const shareHint =
    share.visibility === 'private'
      ? t('checklists.create.privateByDefault')
      : share.visibility === 'group'
        ? t('checklists.create.sharedGroupHint')
        : t('checklists.create.sharedCustomHint');

  const renderChoice = (
    key: TemplateChoice,
    icon: IconName,
    choiceTitle: string,
    description: string,
    count: number | null,
    recommended: boolean,
  ) => {
    const selected = templateKey === key;
    const countText = count === null ? '' : tn('checklists.create.itemCount', count);
    return (
      <Pressable
        key={key ?? 'blank'}
        onPress={() => chooseTemplate(key)}
        accessibilityRole="radio"
        accessibilityLabel={
          count === null ? choiceTitle : t('checklists.create.templateA11y', { title: choiceTitle, count: countText })
        }
        {...a11yState({ selected, checked: selected })}
        testID={`template-${key ?? 'blank'}`}
        style={[
          styles.choice,
          {
            backgroundColor: selected ? colors.primarySoft : colors.surface,
            borderColor: selected ? colors.primary : colors.border,
            borderRadius: theme.radius.lg,
            padding: spacing.md,
            gap: spacing.md,
          },
        ]}>
        <View style={[styles.choiceIcon, { backgroundColor: selected ? colors.surface : colors.surfaceAlt }]}>
          <Icon name={icon} size={20} tone={selected ? 'primary' : 'secondary'} />
        </View>
        <View style={[styles.flex, { gap: 2 }]}>
          <View style={[styles.choiceTitle, { gap: spacing.sm }]}>
            <Text variant="callout" weight="semibold" style={styles.shrink}>
              {choiceTitle}
            </Text>
            {recommended ? (
              <Text variant="caption" weight="semibold" tone="primary">
                {t('checklists.create.recommended')}
              </Text>
            ) : null}
          </View>
          <Text variant="footnote" tone="secondary">
            {description}
          </Text>
          {count === null ? null : (
            <Text variant="caption" tone="tertiary">
              {countText}
            </Text>
          )}
        </View>
        <Icon
          name={selected ? 'radio-button-on' : 'radio-button-off'}
          size={22}
          color={selected ? colors.primary : colors.textTertiary}
        />
      </Pressable>
    );
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      header={<ScreenHeader title={t('checklists.create.title')} back />}
      footer={
        <Button
          title={t('checklists.create.submit')}
          onPress={submit}
          loading={saving}
          fullWidth
          size="lg"
          testID="list-create"
        />
      }
      testID="list-new-screen">
      <View style={{ gap: spacing.xl, paddingTop: spacing.sm }}>
        <SegmentedControl
          options={[
            { value: 'packing', label: t('checklists.kind.packing'), icon: 'briefcase-outline' },
            { value: 'todo', label: t('checklists.kind.todo'), icon: 'checkbox-outline' },
          ]}
          value={kind}
          onChange={changeKind}
          accessibilityLabel={t('checklists.kind.label')}
          testID="list-kind"
        />

        {kind === 'packing' ? <CompanionCounters trip={trip} meId={me.id} titled testID="list-companions" /> : null}

        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('checklists.create.templateSection')}</Text>
          <View accessibilityRole="radiogroup" style={{ gap: spacing.sm, marginTop: spacing.xs }}>
            {(foldable ? templates.filter(isFront) : templates).map((template) =>
              renderChoice(
                template.key,
                kind === 'packing' ? 'briefcase-outline' : 'checkbox-outline',
                templateTitle(template, counts),
                template.description,
                template.items.length > 0 ? adaptTemplateItems(template, packing, countOf(template)).length : null,
                template === templates[0] && template.tripType !== null && template.tripType === trip.type,
              ),
            )}
            {renderChoice(
              null,
              'add-circle-outline',
              t('checklists.create.blankTitle'),
              t('checklists.create.blankDescription'),
              null,
              false,
            )}
          </View>
          {foldable ? (
            <Button
              title={tn('checklists.create.moreTemplates', hiddenCount)}
              variant="ghost"
              size="sm"
              onPress={() => setAllShown(true)}
              testID="list-more-templates"
            />
          ) : null}
          {reasons.length > 0 ? (
            <View
              accessible
              accessibilityLabel={t('checklists.create.adaptedA11y', { reasons })}
              style={[styles.adapted, { gap: spacing.sm, marginTop: spacing.xs }]}
              testID="list-adapted">
              <Icon name="sparkles-outline" size={18} tone="primary" />
              <View style={styles.flex}>
                <Text variant="footnote" weight="semibold" tone="primary">
                  {t('checklists.create.adapted')}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {reasons}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        <TextField
          label={t('checklists.create.nameLabel')}
          placeholder={t('checklists.create.namePlaceholder')}
          value={title}
          onChangeText={(text) => {
            setTypedTitle(text);
            if (titleError) setTitleError(undefined);
          }}
          error={titleError}
          maxLength={60}
          returnKeyType="done"
          testID="list-title"
        />

        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('checklists.create.visibilitySection')}</Text>
          <Card elevated={false} padding="md">
            <View style={[styles.shareRow, { gap: spacing.md }]}>
              <View style={[styles.flex, { gap: spacing.sm }]}>
                <VisibilityBadge
                  visibility={share.visibility}
                  sharedWithCount={share.sharedWith.length}
                  long
                  style={styles.badge}
                  testID="list-new-badge"
                />
                <Text variant="footnote" tone="secondary" testID="list-new-share-hint">
                  {shareHint}
                </Text>
              </View>
              <Button
                title={t('checklists.create.changeVisibility')}
                variant="tonal"
                size="sm"
                onPress={() => setShareOpen(true)}
                testID="list-new-share"
              />
            </View>
          </Card>
        </View>
      </View>

      {/* Toujours présent : on pilote `visible` (c'est ce qui permet l'animation de fermeture). */}
      <VisibilityPicker
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        value={share}
        onChange={setShare}
        members={members}
        ownerId={me.id}
        canEdit
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  adapted: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  choice: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, minHeight: 64 },
  choiceIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  shareRow: { flexDirection: 'row', alignItems: 'center' },
  badge: { alignSelf: 'flex-start' },
});
