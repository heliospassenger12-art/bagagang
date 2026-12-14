/**
 * Cartes postales : moteur de rendu, éditeur et accès aux écrans.
 *
 *   import { PostcardFront, PostcardView, PostcardCaptureStage, newPostcardPath } from '@/features/postcards';
 *
 * - Rendu : `PostcardFront`, `PostcardBack`, `PostcardView` (carte qui se retourne) dessinent une
 *   carte à partir de son `design` et d'une largeur ; `PostcardCaptureStage` prépare l'image HD.
 * - Écrans : `postcardsPath` (grille), `postcardPath` (fiche : envoyer, imprimer),
 *   `newPostcardPath(tripId, mediaId?)`, `editPostcardPath`.
 * - Envoi : `usePostcardRenders` (images finales HD), `SendMessageSheet`, `PrintSheet`, `LogSendSheet`.
 * - Données : `src/services/postcards.ts`, `src/services/postcardDelivery.ts` ; logique pure :
 *   `src/domain/postcard*.ts`.
 */
export * from './render';
export { PostcardCard, type PostcardCardProps } from './PostcardCard';
export { PostcardTile, type PostcardTileProps } from './PostcardTile';
export { PostcardPreviewSheet, type PostcardPreviewSheetProps } from './PostcardPreviewSheet';
export { PostcardEditor, type PostcardEditorProps } from './editor/PostcardEditor';
export { PhotoSourceSheet, type PhotoSourceSheetProps } from './editor/PhotoSourceSheet';
export { defaultPostcardTitle, editPostcardPath, newPostcardPath, postcardPath, postcardsPath, templateContextFor } from './postcardContext';
export { usePostcardRenders, type PostcardRenderStatus, type PostcardRenders } from './delivery/usePostcardRenders';
export { SendMessageSheet, type SendMessageSheetProps } from './delivery/SendMessageSheet';
export { PrintSheet, type PrintSheetProps } from './delivery/PrintSheet';
export { PrintPreview, type PrintPreviewProps } from './delivery/PrintPreview';
export { LogSendSheet, type LogSendDraft, type LogSendSheetProps, type LoggedChannel } from './delivery/LogSendSheet';
export { SendHistory, type SendHistoryProps } from './delivery/SendHistory';
export { fileLabels, sendLine, type SendLine } from './delivery/deliveryLabels';
