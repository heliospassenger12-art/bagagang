/**
 * Papiers d'entrée par pays pour un voyageur FRANÇAIS, relevés sur diplomatie.gouv.fr (fiches « Entrée / séjour ») et
 * service-public.gouv.fr. Le relevé est fabriqué par docs/papiers/gen.py, citations à l'appui : ne rien ajouter de mémoire.
 * Un pays absent renvoie au site officiel. Liens de demande = ceux que donne la fiche du ministère.
 */
import { ENTRY_RULES_WORLD } from './entryRulesWorld';

/** Date du relevé, affichée sous les informations. */
export const ENTRY_RULES_CHECKED_ON = '2027-01-01';

/** Site officiel des conseils aux voyageurs (ministère de l'Europe et des Affaires étrangères). */
export const ENTRY_ADVICE_SITE = 'https://www.diplomatie.gouv.fr/';

export const ENTRY_RULES = ENTRY_RULES_WORLD;
