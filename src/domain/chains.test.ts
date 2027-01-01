import { isChain } from './chains';

it('reconnaît une enseigne à son nom, même écrit deux fois ou avec des signes', () => {
  for (const name of ['Subway', 'McDonald’s', "McDonald's (麦当劳)", 'Caffè Nero', "Domino's", 'Chick-fil-A', "O'Tacos"]) expect(isChain(name)).toBe(true);
  for (const name of ['Depot', 'Chez Paul', 'Subway Bar & Grill', '', '(麦当劳)']) expect(isChain(name)).toBe(false);
});
