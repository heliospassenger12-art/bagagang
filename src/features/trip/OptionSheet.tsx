import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Icon, SelectRow, Sheet, Text, TextField, useTheme } from '@/ui';

export interface SheetOption {
  value: string;
  label: string;
  subtitle?: string;
}

export interface OptionSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: readonly SheetOption[];
  value: string;
  /** Appelé avec la valeur choisie ; la feuille se ferme toute seule juste après. */
  onSelect: (value: string) => void;
  /** Affiche un champ de recherche au-dessus de la liste (listes longues). */
  searchPlaceholder?: string;
  /** Texte affiché quand la recherche ne donne rien. */
  emptyLabel?: string;
  testID?: string;
}

/** Sans accents ni majuscules, pour que « genève » trouve « Genève ». */
function fold(text: string): string {
  return text
    .toLocaleLowerCase('fr-FR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Feuille de choix unique dans une liste (devise, fuseau horaire…), avec recherche facultative. */
export function OptionSheet({
  visible,
  onClose,
  title,
  options,
  value,
  onSelect,
  searchPlaceholder,
  emptyLabel,
  testID,
}: OptionSheetProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const { spacing } = theme;

  const filtered = useMemo(() => {
    const needle = fold(query.trim());
    if (needle === '') return options;
    return options.filter((option) => fold(`${option.label} ${option.subtitle ?? ''} ${option.value}`).includes(needle));
  }, [options, query]);

  return (
    <Sheet visible={visible} onClose={onClose} title={title} scroll onClosed={() => setQuery('')} testID={testID}>
      {searchPlaceholder ? (
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          accessibilityLabel={searchPlaceholder}
          autoCorrect={false}
          returnKeyType="search"
          left={<Icon name="search" size={18} tone="tertiary" />}
          containerStyle={{ marginBottom: spacing.sm }}
        />
      ) : null}
      {filtered.length === 0 && emptyLabel ? (
        <Text variant="callout" tone="secondary" align="center" style={{ paddingVertical: spacing.xl }}>
          {emptyLabel}
        </Text>
      ) : (
        <View accessibilityRole="radiogroup">
          {filtered.map((option) => (
            <SelectRow
              key={option.value}
              title={option.label}
              subtitle={option.subtitle}
              selected={option.value === value}
              onPress={() => {
                onSelect(option.value);
                onClose();
              }}
            />
          ))}
        </View>
      )}
    </Sheet>
  );
}
