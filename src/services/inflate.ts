/** La décompression écrite en JavaScript, chargée seulement quand le navigateur n'a pas la sienne, ou dans l'app. */
export const loadInflate = () => import('pako').then((module) => module.Inflate);
