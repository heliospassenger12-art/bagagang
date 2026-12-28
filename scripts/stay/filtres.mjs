/** Les étiquettes demandées à OpenStreetMap, relues ici : un même élément sert à plusieurs parties du catalogue. */

const PIECE = /\["([^"]+)"(?:(=|~|!=)"([^"]*)"(,i)?)?\]/g;

/** `["leisure"="park"]["name"]` → une fonction qui dit si les étiquettes d'un élément correspondent. */
export function matcher(filter) {
  const pieces = [...filter.matchAll(PIECE)];
  if (pieces.map((one) => one[0]).join('') !== filter) throw new Error(`filtre non compris : ${filter}`);
  const tests = pieces.map(([, key, sign, value, soft]) => {
    if (!sign) return (tags) => tags[key] !== undefined;
    if (sign === '=') return (tags) => tags[key] === value;
    if (sign === '!=') return (tags) => tags[key] !== value;
    const pattern = new RegExp(value, soft ? 'i' : '');
    return (tags) => tags[key] !== undefined && pattern.test(tags[key]);
  });
  return (tags) => tests.every((test) => test(tags));
}

export const anyOf = (filters) => {
  const all = filters.map(matcher);
  return (tags) => all.some((test) => test(tags));
};
