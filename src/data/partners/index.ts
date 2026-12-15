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
import type { PartnerProgram, PlacePartnership } from '@/domain/partners';

export const PARTNER_PROGRAMS: readonly PartnerProgram[] = [];

export const PLACE_PARTNERSHIPS: readonly PlacePartnership[] = [];
