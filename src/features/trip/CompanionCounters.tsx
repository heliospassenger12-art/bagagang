import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { KID_MAX_AGE, KIDS, MAX_PET_NAME, maxOf, PETS, type Companion } from '@/domain/companions';
import type { ID, Trip } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setCompanionCount, setOtherPetName, useCompanions, useParty } from '@/services/companions';
import { a11yState, Card, Divider, Icon, IconButton, PressableScale, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

type Section = 'kids' | 'pets';
const SECTIONS: Record<Section, { icon: IconName; parts: readonly Companion[] }> = {
  kids: { icon: 'happy-outline', parts: KIDS },
  pets: { icon: 'paw-outline', parts: PETS },
};

const isKid = (companion: Companion): companion is (typeof KIDS)[number] => (KIDS as readonly string[]).includes(companion);

/**
 * « Adultes », « Enfants », « Animaux » : trois lignes toujours visibles. Les adultes se comptent tout de suite ; le
 * « + » des enfants et des animaux déplie leurs catégories. Les nombres restent sur le téléphone de la personne : ils
 * comptent le gang, règlent les valises, les idées d'Explorer et « Sur place ».
 */
export function CompanionCounters({ trip, meId, titled = false, testID = 'companions' }: { trip: Trip; meId: ID; titled?: boolean; testID?: string }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const counts = useCompanions(trip.id, meId);
  const party = useParty(trip, meId);
  // Ancien « animal » sans dire lequel : la liste s'ouvre d'elle-même, on ne devine pas.
  const [open, setOpen] = useState<Record<Section, boolean>>({ kids: false, pets: counts.unknownPet === true });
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
          <Icon name={icon} size={22} tone={total > 0 ? 'primary' : 'secondary'} />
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
          <Icon name="person-outline" size={22} tone="primary" />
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
});
