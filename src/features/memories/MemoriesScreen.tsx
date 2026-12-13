import { t } from '@/i18n';
import { EmptyState, Screen, ScreenHeader } from '@/ui';

/** « Souvenirs » : albums, vidéos et cartes postales gardés dans l'app, tous voyages confondus. */
export function MemoriesScreen() {
  return (
    <Screen header={<ScreenHeader title={t('memories.title')} back />} testID="memories">
      <EmptyState icon="heart-outline" title={t('memories.title')} />
    </Screen>
  );
}
