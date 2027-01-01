/**
 * Enseignes de restauration présentes dans beaucoup de pays. Tenue à la main, d'après les noms les plus fréquents du catalogue
 * (`public/monde/table`) : OpenStreetMap n'y répète pas l'enseigne quand elle est déjà dans le nom (« Subway »). Elle ne cache rien :
 * ces tables passent seulement après les autres.
 */
const CHAINS: ReadonlySet<string> = new Set([
  'mcdonalds', 'mccafe', 'starbucks', 'starbucks coffee', 'subway', 'pizza hut', 'pizza hut delivery', 'pizza hut express', 'burger king', 'dominos', 'dominos pizza', 'kfc',
  'kentucky fried chicken', 'dunkin', 'dunkin donuts', 'tim hortons', 'taco bell', 'wendys', 'papa johns', 'papa johns pizza', 'applebees', 'costa coffee', 'costa drive thru',
  'arbys', 'ihop', 'popeyes', 'dq grill chill', 'dairy queen', 'dennys', 'little caesars', 'chick fil a', 'mixue', 'luckin coffee', 'chilis', 'panera bread', 'chipotle', 'greggs', 'waffle house',
  'buffalo wild wings', 'dutch bros coffee', 'panda express', 'five guys', 'olive garden', 'jack in the box', 'nandos', 'hardees', 'paris baguette', 'outback steakhouse', 'a w', 'jimmy johns',
  'pizzaexpress', 'pizza express', 'carls jr', 'caffe nero', 'telepizza', 'autogrill', 'tgi fridays', 'krispy kreme', 'cinnabon', 'mister donut', 'baskin robbins', 'haagen dazs', 'hard rock cafe',
  'hungry jacks', 'red rooster', 'the coffee club', 'gloria jeans', 'gloria jeans coffees', 'the coffee bean tea leaf', 'wimpy', 'steers', 'jollibee', 'mos burger', 'gong cha', 'chatime', 'old wild west',
  'segafredo', 'quick', 'pret a manger', 'vapiano', 'hippopotamus', 'buffalo grill', 'flunch', 'courtepaille', 'memphis coffee', 'del arte', 'la croissanterie', 'brioche doree',
  'columbus cafe', 'columbus cafe co', 'marie blachere', 'feuillette', 'paul', 'otacos', 'o tacos', 'pizza inn', 'chicken inn', 'debonairs pizza', 'espresso house', 'coffee fellows', 'hooters', 'shake shack',
  'lunch garden', 'novotel cafe', 'ibis kitchen', 'ikea restaurant', 'restaurant ikea', 'la pataterie', 'leon de bruxelles', 'leon', 'pizza del arte', 'bistro regent', 'campanile', 'crescendo',
]);

/** « McDonald’s (麦当劳) » et « Domino's » : sans accents, sans signes, sans ce qui est entre parenthèses. */
const plain = (name: string): string =>
  name.replace(/\s*\(.*$/, '').normalize('NFD').replace(/[\u0300-\u036f'’`]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const isChain = (name: string): boolean => CHAINS.has(plain(name));
