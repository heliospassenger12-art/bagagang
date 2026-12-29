/** Adresse publique de BagaGang (l'accueil du site), ou `null` tant qu'elle n'est pas réglée. */
export function publicSite(): string | null {
  const web = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  return web && /^https:\/\//.test(web) ? web : null;
}
