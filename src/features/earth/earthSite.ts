const SITE = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');

/**
 * App iPhone : les images, les polices et la forme des véhicules viennent du site ; le code, lui, est dans l'app
 * (`services/earthPage.ts`). `null` : adresse du site inconnue, la 3D ne s'ouvre pas.
 */
export const EARTH_SITE = SITE?.startsWith('https://') ? `${SITE}/earth/` : null;
