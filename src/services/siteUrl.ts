/** Adresse d'un fichier hébergé avec le site (version web), sous son dossier (« /bagagang » sur GitHub Pages). */
export function siteUrl(path: string): string {
  const script = document.querySelector<HTMLScriptElement>('script[src*="/_expo/"]');
  const base = script ? script.src.slice(0, script.src.indexOf('/_expo/')) : window.location.origin;
  return `${base}/${path}`;
}
