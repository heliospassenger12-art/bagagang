import type { DrawnPostcard } from '@/domain/postcardDelivery';
import type { PrintPlan } from '@/domain/postcardPrint';

/**
 * Site : le PDF de la mise en page choisie, prêt avant le toucher (Safari n'ouvre le partage que juste après un geste).
 * `undefined` : en préparation. Sur téléphone, `expo-print` le fabrique au moment de l'export : `null`, rien à préparer.
 */
export function useCardPdf(drawn: DrawnPostcard | null, plan: PrintPlan, texts: { title: string; caption: string }): string | null | undefined {
  void drawn;
  void plan;
  void texts;
  return null;
}
