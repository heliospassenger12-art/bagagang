import { useState, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useTripMembers } from '@/data/hooks';
import { gangPeople, KID_MAX_AGE, KIDS, looseReduced, MAX_PET_NAME, maxOf, PETS, type Companion, type GangPerson } from '@/domain/companions';
import { plannedGuestsOf } from '@/domain/plannedGuests';
import type { ID, Trip } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setCompanionCount, setOtherPetName, setReducedMobility, useCompanions, useParty } from '@/services/companions';
import { a11yState, Card, Chip, Divider, Icon, IconButton, IconTile, PressableScale, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

type Section = 'kids' | 'pets';
const SECTIONS: Record<Section, { icon: IconName; parts: readonly Companion[] }> = {
  kids: { icon: 'happy-outline', parts: KIDS },
  pets: { icon: 'paw-outline', parts: PETS },
};

const isKid = (companion: Companion): companion is (typeof KIDS)[number] => (KIDS as readonly string[]).includes(companion);

/**
 * « Adultes », « Enfants », « Animaux » : trois lignes toujours visibles. Les adultes se comptent tout de suite ; le
 * « + » des enfants et des animaux déplie leurs catégories. Les nombres restent sur le téléphone de la personne : ils
 * comptent le gang, règlent les valises, les idées d'Explorer et « Sur place ». Dessous, « Mobilité réduite (PMR) » : on coche
 * qui est concerné, adulte, ado, enfant ou bébé (demande du propriétaire, 31/12).
 */
export function CompanionCounters({ trip, meId, titled = false, scroller, testID = 'companions' }: {
  trip: Trip;
  meId: ID;
  titled?: boolean;
  /** Le défilement de l'écran, quand ce bloc est à la fin : ce qu'on déplie tout en bas se montre. */
  scroller?: RefObject<Pick<ScrollViewInstance, 'scrollToEnd'> | null>;
  testID?: string;
}) {
  const { spacing } = useTheme();
  const toast = useToast();
  const counts = useCompanions(trip.id, meId);
  const party = useParty(trip, meId);
  // Ancien « animal » sans dire lequel : la liste s'ouvre d'elle-même, on ne devine pas.
  const [open, setOpen] = useState<Record<Section, boolean>>({ kids: false, pets: counts.unknownPet === true });
  const members = useTripMembers(trip.id);
  const people = gangPeople([...members, ...plannedGuestsOf(trip)], counts, party);
  const [who, setWho] = useState(false);
  const still = useReducedMotion();
  const showWho = () => {
    setWho(!who);
    if (!who) setTimeout(() => scroller?.current?.scrollToEnd({ animated: !still }), 80);
  };
  // Ce qu'on tape ; enregistré au fur et à mesure, sans que le nettoyage (espaces) gêne la saisie.
  const [name, setName] = useState(counts.otherName ?? '');

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
  const change = (companion: Companion, count: number) => {
    if (companion === 'other' && count === 0) setName('');
    void run(() => setCompanionCount(trip.id, companion, count, meId));
  };
  const labelOf = (companion: Companion) => t(`trip.companions.many.${companion}`);

  const counter = (companion: Companion, count: number, min: number) => {
    const what = labelOf(companion);
    return (
      <>
        <IconButton
          icon="remove"
          size="lg"
          onPress={() => change(companion, count - 1)}
          disabled={count <= min}
          accessibilityLabel={t('trip.companions.remove', { what, count })}
          testID={`${testID}-${companion}-minus`}
        />
        <Text
          variant="headline"
          align="center"
          tone={count > 0 ? 'primary' : 'tertiary'}
          style={styles.count}
          accessibilityLabel={t('trip.companions.value', { what, count })}
          accessibilityLiveRegion="polite"
          testID={`${testID}-${companion}-count`}>
          {count}
        </Text>
        <IconButton
          icon="add"
          size="lg"
          onPress={() => change(companion, count + 1)}
          disabled={count >= maxOf(companion)}
          accessibilityLabel={t('trip.companions.add', { what, count })}
          testID={`${testID}-${companion}-plus`}
        />
      </>
    );
  };

  /** « Vous », « Léa », « Adulte 3 », « Enfant » (seul de sa sorte) ou « Enfant 2 ». */
  const callOf = ({ key, kind, rank, name: given }: GangPerson) => {
    if (key === meId) return t('trip.companions.you');
    if (given) return given;
    const one = t(`trip.companions.one.${kind}`);
    return kind === 'adult' || counts[kind] > 1 ? `${one} ${rank + 1}` : one;
  };
  const choices = [...people.map((one) => ({ key: one.key, label: callOf(one) })), ...looseReduced(counts, people).map((key) => ({ key, label: t('trip.companions.someone') }))];
  const reduced = choices.filter(({ key }) => counts.reduced?.includes(key));

  const section = (key: Section) => {
    const { icon, parts } = SECTIONS[key];
    const title = t(`trip.companions.${key}`);
    const total = parts.reduce((sum, part) => sum + counts[part], 0);
    const chosen = parts.filter((part) => counts[part] > 0).map((part) => `${counts[part]} ${labelOf(part).toLocaleLowerCase('fr')}`);
    const expanded = open[key];
    return (
      <>
        <PressableScale
          onPress={() => setOpen((state) => ({ ...state, [key]: !state[key] }))}
          scaleTo={0.99}
          accessibilityRole="button"
          accessibilityLabel={[title, ...chosen].join(', ')}
          {...a11yState({ expanded })}
          style={[styles.row, { gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.lg }]}
          testID={`${testID}-${key}`}>
          <IconTile icon={icon} />
          <View style={styles.flex}>
            <Text variant="callout" weight="semibold">
              {title}
            </Text>
            {chosen.length > 0 && !expanded ? (
              <Text variant="footnote" tone="secondary" numberOfLines={2}>
                {chosen.join(', ')}
              </Text>
            ) : null}
          </View>
          {total > 0 ? (
            <Text variant="headline" tone="primary" testID={`${testID}-${key}-count`}>
              {total}
            </Text>
          ) : null}
          <Icon name={expanded ? 'chevron-up' : 'add'} size={24} tone="primary" />
        </PressableScale>
        {expanded ? (
          <View style={{ paddingBottom: spacing.sm }} testID={`${testID}-${key}-open`}>
            {key === 'pets' && counts.unknownPet ? (
              <Text variant="footnote" tone="secondary" style={{ paddingHorizontal: spacing.lg }} testID={`${testID}-which-pet`}>
                {t('trip.companions.whichPet')}
              </Text>
            ) : null}
            {parts.map((part) => (
              <SubRow
                key={part}
                title={labelOf(part)}
                note={isKid(part) ? t('trip.companions.upTo', { age: KID_MAX_AGE[part] }) : part === 'rodent' ? t('trip.companions.rodentHint') : undefined}
                testID={`${testID}-${part}`}>
                {counter(part, counts[part], 0)}
              </SubRow>
            ))}
            {key === 'pets' && counts.other > 0 ? (
              <View style={{ paddingLeft: spacing.xxl, paddingRight: spacing.lg, paddingTop: spacing.xs, paddingBottom: spacing.sm }}>
                <TextField
                  label={t('trip.companions.otherLabel')}
                  placeholder={t('trip.companions.otherPlaceholder')}
                  value={name}
                  onChangeText={(text) => {
                    setName(text);
                    void run(() => setOtherPetName(trip.id, text, meId));
                  }}
                  maxLength={MAX_PET_NAME}
                  returnKeyType="done"
                  testID={`${testID}-other-name`}
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </>
    );
  };

  return (
    <View style={{ gap: spacing.sm }} testID={testID}>
      {titled ? (
        <Text variant="headline" accessibilityRole="header">
          {t('trip.start.whoTitle')}
        </Text>
      ) : null}
      <Card padding="none" elevated={false}>
        <View style={[styles.row, { gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID={`${testID}-adult`}>
          <IconTile icon="person-outline" />
          <View style={styles.flex}>
            <Text variant="callout" weight="semibold">
              {labelOf('adult')}
            </Text>
            <Text variant="footnote" tone="secondary">
              {t('trip.companions.adultHint')}
            </Text>
          </View>
          {counter('adult', party.adults, party.minAdults)}
        </View>
        <Divider inset={spacing.lg} />
        {section('kids')}
        <Divider inset={spacing.lg} />
        {section('pets')}
        <Divider inset={spacing.lg} />
        <PressableScale
          onPress={showWho}
          scaleTo={0.99}
          accessibilityRole="button"
          accessibilityLabel={[t('trip.companions.reduced'), ...reduced.map(({ label }) => label)].join(', ')}
          {...a11yState({ expanded: who })}
          style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg }]}
          testID={`${testID}-reduced`}>
          <IconTile icon="accessibility-outline" />
          <View style={styles.flex}>
            <Text variant="callout" weight="semibold">
              {t('trip.companions.reduced')}
            </Text>
            {reduced.length > 0 && !who ? (
              <Text variant="footnote" tone="secondary" numberOfLines={2}>
                {reduced.map(({ label }) => label).join(', ')}
              </Text>
            ) : null}
          </View>
          {reduced.length > 0 ? (
            <Text variant="headline" tone="primary" testID={`${testID}-reduced-count`}>
              {reduced.length}
            </Text>
          ) : null}
          <Icon name={who ? 'chevron-up' : 'add'} size={24} tone="primary" />
        </PressableScale>
        {who ? (
          <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm }} testID={`${testID}-reduced-open`}>
            <Text variant="footnote" tone="secondary">
              {t('trip.companions.reducedWho')}
            </Text>
            <View style={[styles.chips, { gap: spacing.sm }]}>
              {choices.map(({ key, label }) => {
                const on = counts.reduced?.includes(key) === true;
                return (
                  <Chip
                    key={key}
                    label={label}
                    icon={on ? 'checkmark-circle' : 'ellipse-outline'}
                    selected={on}
                    onPress={() => void run(() => setReducedMobility(trip.id, key, !on, meId))}
                    accessibilityLabel={t('trip.companions.reducedA11y', { who: label })}
                    testID={`${testID}-reduced-${key}`}
                  />
                );
              })}
            </View>
          </View>
        ) : null}
      </Card>
      <Text variant="footnote" tone="secondary">
        {t('trip.companions.hint')}
      </Text>
    </View>
  );
}

function SubRow({ title, note, testID, children }: { title: string; note?: string; testID: string; children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.md, paddingLeft: spacing.xxl, paddingRight: spacing.sm }]} testID={testID}>
      <View style={styles.flex}>
        <Text variant="callout">{title}</Text>
        {note ? (
          <Text variant="footnote" tone="secondary">
            {note}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  flex: { flex: 1 },
  count: { minWidth: 24 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
