import { Redirect } from 'expo-router';

import { AppThemeProvider, ToastProvider } from '@/ui';

/** Notre atelier : dans l'app livrée, la galerie n'existe pas (elle n'est même pas dans le fichier à télécharger). */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const gallery = __DEV__ ? (require('@/ui/gallery/UiGallery') as typeof import('@/ui/gallery/UiGallery')) : null;

/**
 * Route `/dev/ui` : galerie de contrôle visuel du design system, en développement seulement.
 * Fichier volontairement fin : l'écran vit dans src/ui/gallery. Les deux
 * fournisseurs (thème, bandeaux) sont répétés ici pour que la galerie
 * fonctionne même si l'écran racine ne les installe pas encore ; les avoir
 * deux fois est sans effet.
 */
export default function DevUiRoute() {
  if (!gallery) return <Redirect href="/" />;
  return (
    <AppThemeProvider>
      <ToastProvider>
        <gallery.UiGallery />
      </ToastProvider>
    </AppThemeProvider>
  );
}
