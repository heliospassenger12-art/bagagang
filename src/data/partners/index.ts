/**
 * Partenaires de BagaGang. LIVRÉ VIDE ET INACTIF : aucun contrat n'est signé.
 *
 * Pour activer un programme d'affiliation (après inscription au programme ET création de l'entreprise,
 * voir docs/legal/MONETISATION-ET-REGLES.md) :
 *   1. ajouter le programme ci-dessous avec `tracking: null` ;
 *   2. une fois l'identifiant de suivi reçu, renseigner `tracking` ;
 *   3. vérifier que `npm test` passe, puis mettre à jour la page « Comment sont choisies les suggestions ? ».
 * Le test « aucun programme n'est actif » (src/domain/partners.test.ts) devra alors être mis à jour
 * consciemment : c'est voulu, pour qu'aucun lien rémunéré n'arrive dans l'app par erreur.
 *
 * Pour un lieu partenaire (restaurant, activité qui paie pour être mis en avant) : contrat écrit + facture,
 * puis une ligne dans `PLACE_PARTNERSHIPS` (identifiant du lieu, raison sociale, dates).
 *
 * Plus tard, ces listes viendront du serveur (Supabase) pour changer sans publier une nouvelle version.
 */
import type { PartnerPhoto } from '@/domain/partnerPhotos';
import type { PartnerProgram, PlacePartnership } from '@/domain/partners';

export const PARTNER_PROGRAMS: readonly PartnerProgram[] = [];

export const PLACE_PARTNERSHIPS: readonly PlacePartnership[] = [];

/**
 * Photos prêtées par des photographes partenaires. LIVRÉE VIDE : aucune licence n'est signée.
 *
 * Pour ajouter une photo (licence écrite signée, modèle docs/legal/CONTRAT-PHOTOGRAPHE.md) :
 *   1. déposer le fichier HORS de ce dépôt (il est public et garde tout son historique) : dans l'espace
 *      de fichiers de l'app, voir docs/legal/MONETISATION-ET-REGLES.md ;
 *   2. ajouter son hôte à la liste `img-src` de scripts/web-security.mjs (sinon la version web la bloque) ;
 *   3. ajouter une ligne ici : destination visée, adresse https, taille, nom à créditer, lien du
 *      photographe, premier et dernier jour de la licence. Après le dernier jour, l'app revient toute
 *      seule à la photo libre ;
 *   4. mettre à jour consciemment le test « aucune photo partenaire » (src/domain/partners.test.ts).
 */
export const PARTNER_PHOTOS: readonly PartnerPhoto[] = [];
