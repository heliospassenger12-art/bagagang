import { StyleSheet, View } from 'react-native';

import { DIETS, dietsIn, type Diet, type Food } from '@/domain/foodTags';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Chip, Sheet, Text, useTheme } from '@/ui';

import { dietLabel } from './discoverDisplay';
import { setDiets, useDiets } from './phoneMemory';

/**
 * « Un régime, une allergie ? » : ne garde que les restos où OpenStreetMap l'écrit, et combien ils sont ici. Le choix peut parler de
 * santé ou de religion : il reste en mémoire, jamais enregistré ni montré au groupe.
 */
export function DietSheet({ visible, onClose, userId, places }: { visible: boolean; onClose: () => void; userId: ID; places: readonly Food[] }) {
  const { spacing } = useTheme();
  const wanted = useDiets(userId);
  const known = new Map(dietsIn(places).map(({ diet, count }) => [diet, count]));
  const toggle = (diet: Diet) => setDiets(userId, wanted.includes(diet) ? wanted.filter((one) => one !== diet) : [...wanted, diet]);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('discover.diets.title')}
      footer={<Button title={t('discover.diets.apply')} onPress={onClose} fullWidth testID="diets-apply" />}
      testID="diets-sheet">
      <View style={{ gap: spacing.lg, paddingBottom: spacing.md }}>
        <Text variant="callout" tone="secondary">
          {t('discover.diets.hint')}
        </Text>
        <View style={[styles.wrap, { gap: spacing.sm }]}>
          {DIETS.map((diet) => (
            <Chip key={diet} label={`${dietLabel(diet)} · ${known.get(diet) ?? 0}`} icon={wanted.includes(diet) ? 'checkmark' : undefined} selected={wanted.includes(diet)} onPress={() => toggle(diet)} testID={`diet-${diet}`} />
          ))}
        </View>
        <Text variant="footnote" tone="secondary">
          {`${t('discover.diets.allergy')} ${t('discover.diets.private')}`}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap' } });
