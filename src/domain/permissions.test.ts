import {
  GROUP,
  PRIVATE,
  audienceOf,
  canBroadcastMedia,
  canContribute,
  canManage,
  canManageMedia,
  canMoveMedia,
  canView,
  canViewMedia,
  isShared,
  normalizeShare,
} from './permissions';
import { makeAlbum, makeTrip } from './testing';
import type { Shareable } from './types';

const trip = makeTrip({ memberIds: ['me', 'lea', 'malik'] });

const privateItem: Shareable = { ownerId: 'me', visibility: 'private', sharedWith: [] };
const groupItem: Shareable = { ownerId: 'me', visibility: 'group', sharedWith: [] };
const customItem: Shareable = { ownerId: 'me', visibility: 'custom', sharedWith: ['lea'] };

describe('valeurs par défaut', () => {
  it('tout nouvel élément est privé', () => {
    expect(PRIVATE).toEqual({ visibility: 'private', sharedWith: [] });
    expect(GROUP).toEqual({ visibility: 'group', sharedWith: [] });
    expect(isShared(privateItem)).toBe(false);
    expect(isShared(groupItem)).toBe(true);
    expect(isShared(customItem)).toBe(true);
  });
});

describe('canView', () => {
  it('un élément privé n’est vu que par son propriétaire', () => {
    expect(canView(privateItem, 'me', trip)).toBe(true);
    expect(canView(privateItem, 'lea', trip)).toBe(false);
    expect(canView(privateItem, 'malik', trip)).toBe(false);
  });

  it('un élément partagé au groupe est vu par tous les participants', () => {
    expect(canView(groupItem, 'lea', trip)).toBe(true);
    expect(canView(groupItem, 'malik', trip)).toBe(true);
  });

  it('un élément partagé à certains n’est vu que par eux', () => {
    expect(canView(customItem, 'lea', trip)).toBe(true);
    expect(canView(customItem, 'malik', trip)).toBe(false);
  });

  it('une personne extérieure au voyage ne voit rien, même partagé', () => {
    expect(canView(groupItem, 'inconnu', trip)).toBe(false);
    expect(canView({ ...customItem, sharedWith: ['inconnu'] }, 'inconnu', trip)).toBe(false);
    expect(canView(groupItem, 'lea', null)).toBe(false);
  });

  it('le propriétaire voit toujours son élément', () => {
    expect(canView(privateItem, 'me', null)).toBe(true);
  });

  it('repasser en privé retire immédiatement l’accès', () => {
    const shared: Shareable = { ...groupItem };
    expect(canView(shared, 'lea', trip)).toBe(true);
    const backToPrivate: Shareable = { ...shared, ...PRIVATE };
    expect(canView(backToPrivate, 'lea', trip)).toBe(false);
  });
});

describe('canManage / canContribute', () => {
  it('seul le propriétaire gère le partage, même sur un élément partagé', () => {
    expect(canManage(groupItem, 'me')).toBe(true);
    expect(canManage(groupItem, 'lea')).toBe(false);
  });

  it('voir = pouvoir contribuer', () => {
    expect(canContribute(groupItem, 'lea', trip)).toBe(true);
    expect(canContribute(privateItem, 'lea', trip)).toBe(false);
    expect(canContribute(customItem, 'malik', trip)).toBe(false);
  });
});

describe('normalizeShare', () => {
  it('vide la liste quand elle ne sert pas', () => {
    expect(normalizeShare({ visibility: 'private', sharedWith: ['lea'] }, 'me', trip)).toEqual(PRIVATE);
    expect(normalizeShare({ visibility: 'group', sharedWith: ['lea'] }, 'me', trip)).toEqual(GROUP);
  });

  it('retire le propriétaire, les doublons et les personnes hors voyage', () => {
    expect(
      normalizeShare({ visibility: 'custom', sharedWith: ['lea', 'lea', 'me', 'inconnu'] }, 'me', trip),
    ).toEqual({ visibility: 'custom', sharedWith: ['lea'] });
  });

  it('un partage « à certains » sans personne redevient privé', () => {
    expect(normalizeShare({ visibility: 'custom', sharedWith: [] }, 'me', trip)).toEqual(PRIVATE);
    expect(normalizeShare({ visibility: 'custom', sharedWith: ['me', 'inconnu'] }, 'me', trip)).toEqual(PRIVATE);
  });
});

describe('audienceOf', () => {
  it('liste qui voit réellement l’élément', () => {
    expect(audienceOf(privateItem, trip)).toEqual(['me']);
    expect(audienceOf(groupItem, trip)).toEqual(['me', 'lea', 'malik']);
    expect(audienceOf(customItem, trip)).toEqual(['me', 'lea']);
    expect(audienceOf({ ...customItem, sharedWith: ['lea', 'inconnu'] }, trip)).toEqual(['me', 'lea']);
  });
});

describe('médias', () => {
  const privateAlbumOfLea = makeAlbum({ id: 'a-lea', ownerId: 'lea', visibility: 'private' });
  const sharedAlbumOfLea = makeAlbum({ id: 'a-shared', ownerId: 'lea', visibility: 'group' });
  const customAlbumOfLea = makeAlbum({ id: 'a-custom', ownerId: 'lea', visibility: 'custom', sharedWith: ['malik'] });

  it('un média hérite de la visibilité de son album', () => {
    expect(canViewMedia({ albumId: 'a-lea' }, privateAlbumOfLea, 'lea', trip)).toBe(true);
    expect(canViewMedia({ albumId: 'a-lea' }, privateAlbumOfLea, 'me', trip)).toBe(false);
    expect(canViewMedia({ albumId: 'a-shared' }, sharedAlbumOfLea, 'me', trip)).toBe(true);
    expect(canViewMedia({ albumId: 'a-custom' }, customAlbumOfLea, 'me', trip)).toBe(false);
    expect(canViewMedia({ albumId: 'a-custom' }, customAlbumOfLea, 'malik', trip)).toBe(true);
  });

  it('refuse si l’album est absent ou n’est pas celui du média', () => {
    expect(canViewMedia({ albumId: 'a-lea' }, null, 'lea', trip)).toBe(false);
    expect(canViewMedia({ albumId: 'autre' }, sharedAlbumOfLea, 'me', trip)).toBe(false);
  });

  it('l’auteur du média ou le propriétaire de l’album peuvent le gérer', () => {
    const media = { albumId: 'a-shared', authorId: 'me' };
    expect(canManageMedia(media, sharedAlbumOfLea, 'me')).toBe(true);
    expect(canManageMedia(media, sharedAlbumOfLea, 'lea')).toBe(true);
    expect(canManageMedia(media, sharedAlbumOfLea, 'malik')).toBe(false);
    expect(canManageMedia(media, null, 'me')).toBe(false);
  });

  it('seule la personne qui a pris une photo la déplace, pas la propriétaire de l’album', () => {
    const media = { albumId: 'a-shared', authorId: 'me' };
    expect(canMoveMedia(media, 'me')).toBe(true);
    expect(canMoveMedia(media, 'lea')).toBe(false);
  });

  describe('diffusion vers les réseaux sociaux', () => {
    it('je peux diffuser mon propre média sans demander d’accord', () => {
      const mine = { albumId: 'album-1', authorId: 'me' };
      expect(canBroadcastMedia(mine, makeAlbum(), 'me', trip)).toEqual({ allowed: true, needsAuthorConsent: false });
    });

    it('le média PRIVÉ d’un autre participant n’est JAMAIS diffusable', () => {
      const leaPhoto = { albumId: 'a-lea', authorId: 'lea' };
      expect(canBroadcastMedia(leaPhoto, privateAlbumOfLea, 'me', trip)).toEqual({
        allowed: false,
        reason: 'private-of-other',
      });
      expect(canBroadcastMedia(leaPhoto, privateAlbumOfLea, 'malik', trip)).toEqual({
        allowed: false,
        reason: 'private-of-other',
      });
    });

    it('un album partagé à d’autres que moi n’est pas diffusable par moi', () => {
      const leaPhoto = { albumId: 'a-custom', authorId: 'lea' };
      expect(canBroadcastMedia(leaPhoto, customAlbumOfLea, 'me', trip)).toEqual({ allowed: false, reason: 'not-visible' });
    });

    it('le média d’un autre dans un album partagé demande son accord', () => {
      const leaPhoto = { albumId: 'a-shared', authorId: 'lea' };
      expect(canBroadcastMedia(leaPhoto, sharedAlbumOfLea, 'me', trip)).toEqual({
        allowed: true,
        needsAuthorConsent: true,
      });
    });

    it('si l’album repasse en privé, la diffusion par les autres est de nouveau bloquée', () => {
      const leaPhoto = { albumId: 'a-shared', authorId: 'lea' };
      const backToPrivate = { ...sharedAlbumOfLea, ...PRIVATE };
      expect(canBroadcastMedia(leaPhoto, backToPrivate, 'me', trip).allowed).toBe(false);
    });

    it('refuse sans album ou hors du voyage', () => {
      const photo = { albumId: 'a-shared', authorId: 'lea' };
      expect(canBroadcastMedia(photo, null, 'me', trip)).toEqual({ allowed: false, reason: 'not-visible' });
      expect(canBroadcastMedia(photo, sharedAlbumOfLea, 'inconnu', trip)).toEqual({
        allowed: false,
        reason: 'not-visible',
      });
    });
  });
});
