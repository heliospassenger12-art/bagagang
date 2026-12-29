/**
 * Où faire imprimer le livre du voyage : des imprimeurs qui prennent un PDF tout prêt et vendent à l'unité. Rangés par
 * ordre alphabétique ; aucun ne nous paie. Adresses relevées le 29 décembre 2026.
 */
export interface BookPrinter {
  id: string;
  name: string;
  /** La page où l'on dépose son PDF. */
  url: string;
}

export const BOOK_PRINTERS: readonly BookPrinter[] = [
  { id: 'flexilivre', name: 'FlexiLivre', url: 'https://www.flexilivre.com/fichier/' },
  { id: 'peecho', name: 'Peecho', url: 'https://www.peecho.com/how-it-works/direct-order/' },
];
