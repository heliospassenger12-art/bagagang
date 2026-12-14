import { t } from '@/i18n';

import type { PostcardEditorApi } from './usePostcardEditor';

/** Ce que reçoit chaque panneau d'outil de l'éditeur. */
export interface PanelProps {
  editor: PostcardEditorApi;
}

/** « 120 % » à partir de 1,2. */
export function percentLabel(value: number): string {
  return t('postcards.editor.controls.percent', { value: Math.round(value * 100) });
}

/** « 15° » */
export function degreesLabel(value: number): string {
  return t('postcards.editor.controls.degrees', { value: Math.round(value) });
}
