/** Sur téléphone, rien à découvrir : l'écran de démarrage du système s'efface tout seul (`_layout.tsx`). Jumeau : `pageCover.web.ts`. */
export function uncover(done?: () => void): () => void {
  done?.();
  return () => undefined;
}
