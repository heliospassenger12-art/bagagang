/**
 * Apple Wallet / Google Wallet : emplacement réservé (bouton « Ajouter à Wallet · Bientôt »).
 *
 * Ce qui marche déjà, sans ce fichier : un .pkpass REÇU d'une compagnie peut
 * être ouvert avec `previewDocument` / `shareDocument` (documents.ts), et iOS
 * propose alors lui-même de l'ajouter à Wallet. Dans l'autre sens, une carte
 * déjà dans Wallet s'importe en fichier (`WalletImportSheet` guide la personne) :
 * iOS ne laisse aucune app lire directement les cartes de Wallet.
 *
 * Ce qui manque pour créer NOS propres passes à partir d'un billet :
 * 1. Un compte Apple Developer (payant) avec un « Pass Type ID » et son
 *    certificat de signature. Un pass non signé est refusé par Wallet.
 * 2. Un petit service côté serveur (ex. fonction Supabase) qui fabrique le
 *    pass.json, y joint les images, signe l'archive avec le certificat et
 *    renvoie le .pkpass. Le certificat ne doit JAMAIS être dans l'app.
 * 3. Une « development build » (plus Expo Go) avec un module natif PassKit
 *    pour afficher la feuille « Ajouter à Cartes » directement.
 * 4. Pour Android : un compte émetteur Google Wallet et l'API Google Wallet
 *    (pass signé en JWT par le serveur, puis lien « Ajouter à Google Wallet »).
 */
import type { ID } from '@/domain/types';

export type WalletStatus = 'soon';

/** Code (non affiché tel quel) expliquant pourquoi la fonction n'est pas encore là. */
export const WALLET_SOON_REASON = 'needs_developer_account_and_signing_service';

/** Disponibilité de la création de passes : toujours « bientôt » pour l'instant. */
export function walletAvailability(): { addGeneratedPass: WalletStatus; reason: string } {
  return { addGeneratedPass: 'soon', reason: WALLET_SOON_REASON };
}

/** Appelée par le bouton « Ajouter à Wallet · Bientôt » : ne fait rien pour l'instant. */
export async function addTicketToWallet(ticketId: ID): Promise<{ status: WalletStatus }> {
  void ticketId;
  return { status: 'soon' };
}
