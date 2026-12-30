import type { TicketFileKind } from '@/domain/types';

export interface DocumentViewerProps {
  /** Le document à montrer, ou `null` quand la fenêtre est fermée. */
  file: { uri: string; kind: TicketFileKind } | null;
  title: string;
  onClose: () => void;
  onShare: () => void;
}

/** Sur téléphone, c'est l'aperçu du système qui ouvre un document (`previewDocument`). Le site a sa fenêtre : `.web.tsx`. */
export function DocumentViewer(props: DocumentViewerProps) {
  void props;
  return null;
}
