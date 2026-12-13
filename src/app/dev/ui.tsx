import { AppThemeProvider, ToastProvider } from '@/ui';
import { UiGallery } from '@/ui/gallery/UiGallery';

/**
 * Route `/dev/ui` : galerie de contrôle visuel du design system.
 * Fichier volontairement fin : l'écran vit dans src/ui/gallery. Les deux
 * fournisseurs (thème, bandeaux) sont répétés ici pour que la galerie
 * fonctionne même si l'écran racine ne les installe pas encore ; les avoir
 * deux fois est sans effet.
 */
export default function DevUiRoute() {
  return (
    <AppThemeProvider>
      <ToastProvider>
        <UiGallery />
      </ToastProvider>
    </AppThemeProvider>
  );
}
