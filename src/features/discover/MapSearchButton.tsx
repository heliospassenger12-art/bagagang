import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { searchOnMap } from '@/services/places';
import { Button, useToast } from '@/ui';

/** « Chercher sur une carte » : Plans ou Google Maps, avec ces mots (déjà à l'écran) et le nom de la VILLE. Rien d'autre ne part. */
export function MapSearchButton({ words, city, testID = 'map-search' }: { words: string; city: string; testID?: string }) {
  const toast = useToast();
  const search = async () => {
    if (await searchOnMap(words, city)) haptics.light();
    else toast.show(t('discover.search.onMapFailed'), { tone: 'danger' });
  };
  return <Button title={t('discover.search.onMap')} accessibilityLabel={t('discover.search.onMapA11y', { words })} icon="map-outline" variant="tonal" onPress={() => void search()} testID={testID} />;
}
