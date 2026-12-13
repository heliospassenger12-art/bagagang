/**
 * Cartes postales : description d'une carte (recto et verso).
 *
 * Tout ce qui permet de REDESSINER la carte est ici, sous forme de données simples (enregistrables
 * en JSON, donc demain dans une colonne `jsonb`). Les positions sont exprimées en fraction de la
 * carte (0 à 1) pour rester justes quelle que soit la taille d'affichage ou d'impression.
 */

/** Version du format : à augmenter si la structure change, pour savoir relire les anciennes cartes. */
export const POSTCARD_DESIGN_VERSION = 1;

export interface PostcardDesign {
  version: number;
}

/**
 * Chemins relatifs de TOUS les fichiers (photos) utilisés par le dessin d'une carte.
 * Sert à les effacer avec la carte et à vérifier qu'ils sont bien sur le téléphone (hors ligne).
 */
export function postcardDesignFiles(design: PostcardDesign): string[] {
  void design;
  return [];
}
