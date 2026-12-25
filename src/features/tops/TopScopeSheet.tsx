import { View } from 'react-native';

import { topChoices, WORLD_SCOPE, type Continent, type TopPlace, type TopScope } from '@/domain/tops';
import { t, tn } from '@/i18n';
import { Button, Card, SectionHeader, SelectRow, Sheet, useTheme } from '@/ui';

import { countryName, scopeName } from './topNames';

export interface TopScopeSheetProps {
  visible: boolean;
  onClose: () => void;
  places: readonly TopPlace[];
  scope: TopScope;
  onChange: (scope: TopScope) => void;
}

/**
 * « Où ? » : on descend du monde à la région. En haut, là où l'on est (toucher pour remonter) ; dessous, le niveau suivant.
 * La feuille reste ouverte tant qu'il y a plus précis à choisir.
 */
export function TopScopeSheet({ visible, onClose, places, scope, onChange }: TopScopeSheetProps) {
  const { spacing } = useTheme();
  // Une région choisie : on montre ses voisines, pour en changer d'un geste.
  const level: TopScope = { ...scope, region: null };
  const path: TopScope[] = [
    WORLD_SCOPE,
    ...(scope.continent ? [{ ...WORLD_SCOPE, continent: scope.continent }] : []),
    ...(scope.country ? [level] : []),
  ];
  const next = topChoices(places, level)
    .map((choice) => {
      const target: TopScope = scope.country
        ? { ...level, region: choice.value }
        : scope.continent
          ? { ...level, country: choice.value }
          : { ...level, continent: choice.value as Continent };
      return { ...choice, target, label: scope.country ? choice.value : scope.continent ? countryName(choice.value) : scopeName(target) };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
  const section = scope.country ? 'regions' : scope.continent ? 'countries' : 'continents';

  const pick = (target: TopScope) => {
    onChange(target);
    if (target.region || topChoices(places, target).length === 0) onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('tops.where')} scroll testID="tops-scope">
      <View style={{ gap: spacing.md }}>
        <Card padding="none" elevated={false}>
          {path.map((step, index) => (
            <SelectRow
              key={scopeName(step)}
              title={scopeName(step)}
              selected={!scope.region && index === path.length - 1}
              onPress={() => pick(step)}
              testID={`scope-up-${index}`}
            />
          ))}
        </Card>
        <Button title={t('tops.see', { place: scopeName(scope) })} onPress={onClose} fullWidth testID="scope-see" />
        {next.length > 0 ? (
          <View>
            <SectionHeader title={t(`tops.sections.${section}`)} />
            <Card padding="none" elevated={false}>
              {next.map((choice) => (
                <SelectRow
                  key={choice.value}
                  title={choice.label}
                  subtitle={tn('tops.count', choice.count)}
                  selected={scope.region === choice.value}
                  onPress={() => pick(choice.target)}
                  testID={`scope-${choice.value}`}
                />
              ))}
            </Card>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}
