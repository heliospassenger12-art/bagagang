/** Range une liste deux par deux, pour des lignes de deux tuiles ; la dernière peut être seule. */
export function pairs<T>(items: readonly T[]): [T, T?][] {
  const rows: [T, T?][] = [];
  for (let index = 0; index < items.length; index += 2) rows.push(index + 1 < items.length ? [items[index], items[index + 1]] : [items[index]]);
  return rows;
}
