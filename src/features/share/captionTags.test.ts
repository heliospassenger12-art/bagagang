import { buildCaption, buildHashtags } from '@/domain/social';

import { addCaptionTag, captionHasTag, removeCaptionTag, toggleCaptionTag } from './captionTags';

describe('captionHasTag', () => {
  it('reconnaît le hashtag entier, sans tenir compte des majuscules', () => {
    expect(captionHasTag('Souvenirs #Rome #Voyage', '#Rome')).toBe(true);
    expect(captionHasTag('Souvenirs #rome', '#Rome')).toBe(true);
    expect(captionHasTag('#Rome', '#Rome')).toBe(true);
  });

  it('ne confond pas avec un hashtag plus long ou collé', () => {
    expect(captionHasTag('#RomeAntique', '#Rome')).toBe(false);
    expect(captionHasTag('#Romé', '#Rom')).toBe(false);
    expect(captionHasTag('##Rome', '#Rome')).toBe(false);
    expect(captionHasTag('Rome', '#Rome')).toBe(false);
  });
});

describe('addCaptionTag', () => {
  it('complète la ligne des hashtags', () => {
    expect(addCaptionTag('Rome\n\n#Voyage', '#Escale')).toBe('Rome\n\n#Voyage #Escale');
  });

  it('ouvre une ligne de hashtags après un texte simple', () => {
    expect(addCaptionTag('Belle journée  \n', '#Rome')).toBe('Belle journée\n\n#Rome');
  });

  it('gère la légende vide et le doublon', () => {
    expect(addCaptionTag('', '#Rome')).toBe('#Rome');
    expect(addCaptionTag('#Rome', '#rome')).toBe('#Rome');
  });
});

describe('removeCaptionTag', () => {
  it('retire le hashtag et les espaces en trop', () => {
    expect(removeCaptionTag('Rome\n\n#Rome #Voyage #Escale', '#Voyage')).toBe('Rome\n\n#Rome #Escale');
    expect(removeCaptionTag('Rome\n\n#Rome #Voyage', '#Rome')).toBe('Rome\n\n#Voyage');
    expect(removeCaptionTag('Rome\n\n#Rome', '#Rome')).toBe('Rome');
  });

  it('laisse intacts les hashtags plus longs', () => {
    expect(removeCaptionTag('#RomeAntique #Rome', '#Rome')).toBe('#RomeAntique');
  });
});

describe('toggleCaptionTag', () => {
  it('fait l’aller-retour sur une légende pré-remplie', () => {
    const trip = { destination: 'Rome', type: 'city', startDate: '2027-01-08', endDate: '2027-01-10' } as const;
    const caption = buildCaption({ trip, albumName: 'Colisée' });
    const [first] = buildHashtags(trip, 'Colisée');
    expect(captionHasTag(caption, first)).toBe(true);
    const without = toggleCaptionTag(caption, first);
    expect(captionHasTag(without, first)).toBe(false);
    expect(captionHasTag(toggleCaptionTag(without, first), first)).toBe(true);
  });
});
