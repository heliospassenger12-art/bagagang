import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

/** Une page rangée dans l'app, lue une seule fois. */
function pageLoader(module: () => number): () => Promise<string> {
  let page: Promise<string> | null = null;
  const read = async () => {
    const asset = await Asset.fromModule(module()).downloadAsync();
    return new File(asset.localUri ?? asset.uri).text();
  };
  return () => {
    page ??= read().catch((error: unknown) => {
      // On pourra réessayer.
      page = null;
      throw error;
    });
    return page;
  };
}

/**
 * La page de la carte en 3D, rangée dans l'app (téléphone seulement). Tout son code est dedans : l'app lui confie
 * l'endroit du logement et des étapes, elle ne doit donc jamais exécuter un code venu d'Internet.
 */
export const loadEarthPage = pageLoader(() => require('@/assets/earth/page.html') as number);

/** Celle de la vue « À bord » : mêmes règles. */
export const loadCinemaPage = pageLoader(() => require('@/assets/earth/cinema.html') as number);
