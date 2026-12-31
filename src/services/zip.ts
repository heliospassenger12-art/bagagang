/** Pour lire une archive ZIP (jszip, 100 Ko) : un fichier à part, chargé seulement quand on en ouvre une. L'app s'ouvre sans l'attendre. */
export const loadZip = () => import('jszip').then((module) => module.default);
