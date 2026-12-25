import { parseRoadCost, roadCosts } from './ownWay';

describe('« On se débrouille »', () => {
  it('propose les frais à partager selon le moyen, aucun si chacun part de son côté ou sans réponse', () => {
    expect(roadCosts('carpool')).toEqual(['carpool', 'tolls', 'parking']);
    expect(roadCosts('car')).toEqual(['fuel', 'tolls', 'parking']);
    expect(roadCosts('apart')).toEqual([]);
    expect(roadCosts(undefined)).toEqual([]);
  });

  it('ne reprend de l’adresse qu’un frais connu', () => {
    expect(parseRoadCost('tolls')).toBe('tolls');
    expect(parseRoadCost('<b>')).toBeNull();
    expect(parseRoadCost(undefined)).toBeNull();
  });
});
