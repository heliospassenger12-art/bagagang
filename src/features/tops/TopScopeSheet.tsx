import { View } from 'react-native';

import { EUROPE_SCOPE, type TopChoice, type TopScope } from '@/domain/tops';
import { t, tn } from '@/i18n';
import { Card, SectionHeader, SelectRow, Sheet } from '@/ui';

export interface TopScopeSheetProps {
  visible: boolean;
  onClose: () => void;
  scope: TopScope;
  countries: readonly (TopChoice & { label: string })[];
  /** Régions du pays choisi ; vide quand on ne les connaît pas. */
  regions: readonly TopChoice[];
  onChange: (scope: TopScope) => void;
}

/** « Où ? » : l'Europe, un pays, puis ses régions. Un pays à régions laisse la feuille ouverte pour choisir la suite. */
export function TopScopeSheet({ visible, onClose, scope, countries, regions, onChange }: TopScopeSheetProps) {
  const pick = (next: TopScope) => {
    onChange(next);
    onClose();
  };
  const country = countries.find((choice) => choice.value === scope.country);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('tops.where')} scroll testID="tops-scope">
      {country && regions.length > 1 ? (
        <View>
          <SectionHeader title={`${country.label} : ${t('tops.regions').toLowerCase()}`} />
          <Card padding="none" elevated={false}>
            <SelectRow
              title={t('tops.wholeCountry')}
              subtitle={tn('tops.count', country.count)}
              selected={!scope.region}
              onPress={() => pick({ country: country.value, region: null })}
              testID="scope-country-all"
            />
            {regions.map((region) => (
              <SelectRow
                key={region.value}
                title={region.value}
                subtitle={tn('tops.count', region.count)}
                selected={scope.region === region.value}
                onPress={() => pick({ country: country.value, region: region.value })}
                testID={`scope-region-${region.value}`}
              />
            ))}
          </Card>
        </View>
      ) : null}
      <SectionHeader title={t(country ? 'tops.otherPlace' : 'tops.countries')} />
      <Card padding="none" elevated={false}>
        <SelectRow title={t('tops.europe')} selected={!scope.country} onPress={() => pick(EUROPE_SCOPE)} testID="scope-europe" />
        {countries.map((choice) => (
          <SelectRow
            key={choice.value}
            title={choice.label}
            subtitle={tn('tops.count', choice.count)}
            selected={scope.country === choice.value}
            onPress={() => pick({ country: choice.value, region: null })}
            testID={`scope-${choice.value}`}
          />
        ))}
      </Card>
    </Sheet>
  );
}
