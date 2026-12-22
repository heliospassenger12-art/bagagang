import type { InspirationTheme } from './inspiration';
import { isPartnerPhotoActive, partnerPhotographers, partnerPlacePhoto, withPartnerPhotos, type PartnerPhoto } from './partnerPhotos';
import { photoCredit, type PlacePhoto } from './placePhotos';

const free: PlacePhoto = {
  url: 'https://upload.wikimedia.org/a.jpg',
  width: 640,
  height: 480,
  author: 'Auteur libre',
  license: 'CC BY-SA 4.0',
  pageUrl: 'https://commons.wikimedia.org/wiki/File:a.jpg',
};

const THEMES: readonly InspirationTheme[] = [
  {
    key: 'mer',
    title: 'La mer',
    icon: 'water-outline',
    cover: free,
    destinations: [
      { id: 'cadaques', name: 'Cadaqués', country: 'Espagne', pitch: 'Un village blanc.', photo: free },
      { id: 'piran', name: 'Piran', country: 'Slovénie', pitch: 'Une presqu’île.', photo: null },
    ],
  },
];

/** Photographe inventé pour les tests : aucune licence n'existe encore. */
const lent: PartnerPhoto = {
  targetId: 'cadaques',
  url: 'https://photos.example.org/cadaques.jpg',
  width: 1600,
  height: 1200,
  author: ' Jeanne Exemple ',
  link: 'https://jeanne.example.org',
  from: '2027-01-01',
  until: '2027-12-31',
};

describe('photos de photographes partenaires', () => {
  it('ne compte que pendant la licence, premier et dernier jour inclus', () => {
    expect(isPartnerPhotoActive(lent, '2026-12-31')).toBe(false);
    expect(isPartnerPhotoActive(lent, '2027-01-01')).toBe(true);
    expect(isPartnerPhotoActive(lent, '2027-12-31')).toBe(true);
    expect(isPartnerPhotoActive(lent, '2028-01-01')).toBe(false);
  });

  it('écarte une fiche incomplète : image ou lien hors https, nom vide, taille inconnue', () => {
    expect(isPartnerPhotoActive({ ...lent, url: 'http://photos.example.org/a.jpg' }, '2027-06-01')).toBe(false);
    expect(isPartnerPhotoActive({ ...lent, link: 'javascript:alert(1)' }, '2027-06-01')).toBe(false);
    expect(isPartnerPhotoActive({ ...lent, author: '   ' }, '2027-06-01')).toBe(false);
    expect(isPartnerPhotoActive({ ...lent, width: 0 }, '2027-06-01')).toBe(false);
  });

  it('remplace la photo libre de la destination visée, et elle seule', () => {
    const shown = withPartnerPhotos(THEMES, [lent], '2027-06-01');
    const [cadaques, piran] = shown[0].destinations;
    expect(cadaques.photo).toEqual({
      url: 'https://photos.example.org/cadaques.jpg',
      width: 1600,
      height: 1200,
      author: 'Jeanne Exemple',
      license: 'photographe partenaire',
      pageUrl: 'https://jeanne.example.org',
      partner: true,
    });
    expect(piran.photo).toBeNull();
    expect(shown[0].cover).toBe(free);
    // Le relevé d'origine n'est pas modifié.
    expect(THEMES[0].destinations[0].photo).toBe(free);
  });

  it('revient toute seule à la photo libre après le dernier jour, et ne touche à rien sans partenaire', () => {
    expect(withPartnerPhotos(THEMES, [lent], '2028-01-01')).toBe(THEMES);
    expect(withPartnerPhotos(THEMES, [], '2027-06-01')).toBe(THEMES);
    expect(withPartnerPhotos(THEMES, [{ ...lent, targetId: 'inconnue' }], '2027-06-01')[0].destinations[0].photo).toBe(free);
  });

  it('peut illustrer la couverture d’une envie, et donner une photo à une destination qui n’en avait pas', () => {
    const shown = withPartnerPhotos(THEMES, [{ ...lent, targetId: 'theme:mer' }, { ...lent, targetId: 'piran' }], '2027-06-01');
    expect(shown[0].cover?.partner).toBe(true);
    expect(shown[0].destinations[1].photo?.author).toBe('Jeanne Exemple');
    expect(shown[0].destinations[0].photo).toBe(free);
  });

  it('crédite le photographe par son nom, sans laisser croire à une photo de Wikimedia', () => {
    expect(photoCredit(partnerPlacePhoto(lent))).toBe('Jeanne Exemple · photographe partenaire');
    expect(photoCredit(free)).toBe('Auteur libre · CC BY-SA 4.0 · Wikimedia Commons');
  });

  it('liste une fois chaque photographe dont une licence court', () => {
    const other: PartnerPhoto = { ...lent, targetId: 'piran', author: 'Ali Exemple', link: 'https://ali.example.org' };
    const ended: PartnerPhoto = { ...lent, author: 'Zoé Exemple', until: '2027-02-01' };
    expect(partnerPhotographers([lent, { ...lent, targetId: 'piran' }, other, ended], '2027-06-01')).toEqual([
      { name: 'Ali Exemple', link: 'https://ali.example.org' },
      { name: 'Jeanne Exemple', link: 'https://jeanne.example.org' },
    ]);
    expect(partnerPhotographers([], '2027-06-01')).toEqual([]);
  });
});
