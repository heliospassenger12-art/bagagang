import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

let page: Promise<string> | null = null;

async function read(): Promise<string> {
  const asset = await Asset.fromModule(require('@/assets/earth/page.html') as number).downloadAsync();
  return new File(asset.localUri ?? asset.uri).text();
}

/**
 * La page de la carte en 3D, rangée dans l'app (téléphone seulement). Tout son code est dedans : l'app lui confie
 * l'endroit du logement et des étapes, elle ne doit donc jamais exécuter un code venu d'Internet. Lue une seule fois.
 */
export function loadEarthPage(): Promise<string> {
  page ??= read().catch((error: unknown) => {
    // On pourra réessayer.
    page = null;
    throw error;
  });
  return page;
}
