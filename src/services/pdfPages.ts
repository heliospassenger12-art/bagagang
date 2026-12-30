/** Sur téléphone, un PDF s'ouvre dans l'aperçu du système (`previewDocument`) : rien à dessiner ici (jumeau : `.web.ts`). */

/** Une page dessinée : une image, et sa forme. */
export interface PdfPage {
  uri: string;
  width: number;
  height: number;
}

/** `locked` : le PDF demande un mot de passe. `failed` : illisible, ou lecteur introuvable (première fois sans réseau). */
export type PdfDrawing = 'done' | 'locked' | 'failed';

export interface PdfJob {
  /** Chaque page dès qu'elle est prête, dans l'ordre. */
  onPage: (page: PdfPage, total: number) => void;
  /** La fenêtre est refermée : on s'arrête là. */
  stopped: () => boolean;
}

export async function drawPdf(uri: string, job: PdfJob): Promise<PdfDrawing> {
  void uri;
  void job;
  return 'failed';
}

export function dropPages(pages: readonly PdfPage[]): void {
  void pages;
}

/** Site : garde le lecteur de PDF sur le téléphone, pour ouvrir le billet sans réseau. */
export function keepPdfReader(): void {}
