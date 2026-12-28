import { t } from '@/i18n';
import { Icon, IconButton, TextField } from '@/ui';

/** « Un lieu, une idée… » : cherche dans ce que l'app connaît ici, rien ne part sur Internet. */
export function PlaceSearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <TextField
      value={value}
      onChangeText={onChange}
      placeholder={t('discover.explore.search')}
      accessibilityLabel={t('discover.explore.search')}
      autoCorrect={false}
      returnKeyType="search"
      maxLength={60}
      left={<Icon name="search" size={18} tone="secondary" />}
      right={value ? <IconButton icon="close-circle" tone="tertiary" onPress={() => onChange('')} accessibilityLabel={t('discover.explore.searchClear')} testID="explore-search-clear" /> : undefined}
      testID="explore-search"
    />
  );
}
