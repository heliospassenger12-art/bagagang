/**
 * Les envies et destinations de « Où partir ? » telles que l'app les montre : le relevé généré
 * (`inspiration.ts`, photos libres de Wikimedia Commons), avec la photo d'un photographe
 * partenaire là où une licence court aujourd'hui (`PARTNER_PHOTOS`, livrée vide).
 * Les écrans lisent `INSPIRATION` ICI, jamais dans le fichier généré.
 */
import { todayISO } from '@/domain/dates';
import { withPartnerPhotos } from '@/domain/partnerPhotos';

import { INSPIRATION as GENERATED } from './inspiration';
import { PARTNER_PHOTOS } from './partners';

export const INSPIRATION = withPartnerPhotos(GENERATED, PARTNER_PHOTOS, todayISO());
