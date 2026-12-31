import {
  CREDITS_MS,
  DEFAULT_MONTAGE_EDIT,
  EDIT_TITLE_CARD_MS,
  EDIT_VIDEO_FALLBACK_MS,
  MAX_CAPCUT_MEDIA,
  MIX_SEQUENCE,
  MONTAGE_STYLES,
  MONTAGE_STYLES_ORDER,
  MUSIC_DUCK,
  allIdsOf,
  applyMontageStyle,
  buildPlayback,
  capcutSelection,
  changeMontageEdit,
  clipFor,
  detectStyle,
  filmDurationMs,
  kenBurnsMotion,
  musicVolumeAt,
  normalizeMontageEdit,
  resolveTransition,
  sameMontageEdit,
  setClipEdit,
  slideIndexAt,
  toggleGroup,
} from './montageEdit';
import { MONTAGE_MUSIC, findMusic, tempoOf } from './montageMusic';
import type { MediaItem, MontageEdit } from './types';

const AT = '2027-05-12T10:00:00.000Z';

function media(id: string, overrides: Partial<MediaItem> = {}): MediaItem {
  return {
    id,
    createdAt: AT,
    updatedAt: AT,
    tripId: 'trip-1',
    albumId: 'album-1',
    kind: 'photo',
    file: `media/${id}.jpg`,
    thumbnailFile: null,
    width: 1600,
    height: 1200,
    durationMs: null,
    sizeBytes: null,
    authorId: 'me',
    takenAt: AT,
    favoriteBy: [],
    ...overrides,
  };
}

const credits = { names: ['Camille', ' Pierre ', ''], startDate: '2027-05-12', endDate: '2027-05-18' };

describe('catalogue de musiques', () => {
  it('a des identifiants uniques et des titres', () => {
    const ids = MONTAGE_MUSIC.map((track) => track.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(MONTAGE_MUSIC.every((track) => track.title.length > 0 && track.durationMs > 0)).toBe(true);
    expect(findMusic('douce-balade')?.title).toBe('Doux souvenirs');
    expect(findMusic('inconnue')).toBeUndefined();
    expect(findMusic(null)).toBeUndefined();
  });

  it('classe le tempo', () => {
    expect(tempoOf(72)).toBe('slow');
    expect(tempoOf(100)).toBe('medium');
    expect(tempoOf(128)).toBe('fast');
  });

  it('chaque style désigne un morceau du catalogue', () => {
    for (const id of MONTAGE_STYLES_ORDER) expect(findMusic(MONTAGE_STYLES[id].musicId)).toBeDefined();
  });
});

describe('normalizeMontageEdit', () => {
  it('donne les réglages par défaut pour une valeur absente ou abîmée', () => {
    expect(normalizeMontageEdit(undefined)).toEqual(DEFAULT_MONTAGE_EDIT);
    expect(normalizeMontageEdit('n’importe quoi')).toEqual(DEFAULT_MONTAGE_EDIT);
    expect(normalizeMontageEdit([1, 2])).toEqual(DEFAULT_MONTAGE_EDIT);
    expect(DEFAULT_MONTAGE_EDIT.styleId).toBe('soft');
  });

  it('borne les nombres et rejette les valeurs inconnues', () => {
    const edit = normalizeMontageEdit({
      photoDurationMs: 999999,
      transitionMs: -5,
      transition: 'explosion',
      filter: 'fluo',
      musicVolume: 3,
      kenBurns: 'oui',
      endCreditsText: `  Merci   à tous ${'x'.repeat(300)}`,
    });
    expect(edit.photoDurationMs).toBe(15000);
    expect(edit.transitionMs).toBe(0);
    expect(edit.transition).toBe('fade');
    expect(edit.filter).toBe(DEFAULT_MONTAGE_EDIT.filter);
    expect(edit.musicVolume).toBe(1);
    expect(edit.kenBurns).toBe(true);
    expect(edit.endCreditsText.startsWith('Merci à tous')).toBe(true);
    expect(edit.endCreditsText.length).toBe(120);
  });

  it('garde « aucune musique » et oublie un morceau disparu du catalogue', () => {
    expect(normalizeMontageEdit({ musicId: null }).musicId).toBeNull();
    expect(normalizeMontageEdit({ musicId: 'disparu' }).musicId).toBeNull();
    expect(normalizeMontageEdit({ musicId: 'retro-arcade' }).musicId).toBe('retro-arcade');
  });

  it('passe en « Personnalisé » quand les réglages ne suivent plus le style annoncé', () => {
    expect(normalizeMontageEdit({ styleId: 'soft', filter: 'mono' }).styleId).toBeNull();
    expect(normalizeMontageEdit({ ...MONTAGE_STYLES.retro, styleId: 'retro' }).styleId).toBe('retro');
  });

  it('nettoie les réglages par média et oublie ceux des médias retirés', () => {
    const edit = normalizeMontageEdit(
      {
        clips: {
          a: { caption: '  Le Colisée  ', transition: 'zoom', durationMs: 4000 },
          b: { caption: 'parti' },
          c: { caption: '', transition: null, durationMs: null },
          d: 'abîmé',
          e: { transition: 'inconnue', durationMs: 50 },
        },
        capcutMediaIds: ['a', 'a', 3, 'b'],
      },
      ['a', 'c', 'd', 'e'],
    );
    expect(edit.clips).toEqual({
      a: { caption: 'Le Colisée', transition: 'zoom', durationMs: 4000 },
      e: { caption: '', transition: null, durationMs: 1000 },
    });
    // Une ancienne sélection CapCut enregistrée dans le montage partagé est oubliée.
    expect('capcutMediaIds' in edit).toBe(false);
  });

  it('compare deux réglages', () => {
    expect(sameMontageEdit(DEFAULT_MONTAGE_EDIT, normalizeMontageEdit({}))).toBe(true);
    expect(sameMontageEdit(DEFAULT_MONTAGE_EDIT, { ...DEFAULT_MONTAGE_EDIT, grain: true })).toBe(false);
  });
});

describe('styles et changements', () => {
  it('un style règle tout d’un toucher sans toucher aux textes', () => {
    const base = { ...DEFAULT_MONTAGE_EDIT, endCreditsText: 'Merci', clips: { a: { caption: 'x', transition: null, durationMs: null } } };
    const cinema = applyMontageStyle(base, 'cinema');
    expect(cinema.styleId).toBe('cinema');
    expect(cinema.letterbox).toBe(true);
    expect(cinema.transition).toBe('fadeBlack');
    expect(cinema.endCreditsText).toBe('Merci');
    expect(cinema.clips.a.caption).toBe('x');
    expect(detectStyle(cinema)).toBe('cinema');
  });

  it('changer un réglage du style passe en « Personnalisé », y revenir retrouve le style', () => {
    const custom = changeMontageEdit(DEFAULT_MONTAGE_EDIT, { grain: true });
    expect(custom.styleId).toBeNull();
    expect(changeMontageEdit(custom, { grain: false }).styleId).toBe('soft');
    // Un texte ne change pas le style.
    expect(changeMontageEdit(DEFAULT_MONTAGE_EDIT, { endCredits: false }).styleId).toBe('soft');
  });

  it('les styles sont tous différents', () => {
    const keys = MONTAGE_STYLES_ORDER.map((id) => JSON.stringify(MONTAGE_STYLES[id]));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('réglages par média : ajout, retour au général', () => {
    let edit = setClipEdit(DEFAULT_MONTAGE_EDIT, 'a', { caption: 'Trevi' });
    expect(clipFor(edit, 'a')).toEqual({ caption: 'Trevi', transition: null, durationMs: null });
    edit = setClipEdit(edit, 'a', { durationMs: 6000, transition: 'cube' });
    expect(clipFor(edit, 'a')).toEqual({ caption: 'Trevi', transition: 'cube', durationMs: 6000 });
    edit = setClipEdit(edit, 'a', { caption: '', durationMs: null, transition: null });
    expect(edit.clips).toEqual({});
    expect(clipFor(edit, 'zzz')).toEqual({ caption: '', transition: null, durationMs: null });
  });
});

describe('buildPlayback', () => {
  const items = [media('p1'), media('v1', { kind: 'video', durationMs: 8000 }), media('p2'), media('v2', { kind: 'video' })];

  it('titre, médias puis générique, avec les bons débuts et la durée totale', () => {
    const playback = buildPlayback({
      montage: { title: 'Rome', intro: 'Rome · mai 2027', mediaIds: items.map((i) => i.id), edit: { ...DEFAULT_MONTAGE_EDIT, endCreditsText: 'Merci !' } },
      items,
      credits,
    });
    expect(playback.slides.map((slide) => slide.kind)).toEqual(['title', 'photo', 'video', 'photo', 'video', 'credits']);
    const photo = DEFAULT_MONTAGE_EDIT.photoDurationMs;
    expect(playback.slides.map((slide) => slide.startMs)).toEqual([
      0,
      EDIT_TITLE_CARD_MS,
      EDIT_TITLE_CARD_MS + photo,
      EDIT_TITLE_CARD_MS + photo + 8000,
      EDIT_TITLE_CARD_MS + 2 * photo + 8000,
      EDIT_TITLE_CARD_MS + 2 * photo + 8000 + EDIT_VIDEO_FALLBACK_MS,
    ]);
    expect(playback.totalMs).toBe(EDIT_TITLE_CARD_MS + 2 * photo + 8000 + EDIT_VIDEO_FALLBACK_MS + CREDITS_MS);
    const title = playback.slides[0];
    expect(title.kind === 'title' && title.subtitle).toBe('Rome');
    const end = playback.slides[5];
    expect(end.kind === 'credits' && end.names).toEqual(['Camille', 'Pierre']);
    expect(end.kind === 'credits' && end.text).toBe('Merci !');
  });

  it('sans titre ni générique, avec durées et transitions par média, légendes masquables', () => {
    let edit: MontageEdit = { ...DEFAULT_MONTAGE_EDIT, titleCard: false, endCredits: false, transition: 'slideLeft', kenBurns: false };
    edit = setClipEdit(edit, 'p2', { durationMs: 6000, transition: 'cube', caption: 'Trevi' });
    const playback = buildPlayback({ montage: { title: 'Rome', intro: '', mediaIds: ['p1', 'p2'], edit }, items: [media('p1'), media('p2')], credits });
    expect(playback.slides.map((slide) => slide.transition)).toEqual(['slideLeft', 'cube']);
    expect(playback.slides[1].durationMs).toBe(6000);
    const second = playback.slides[1];
    expect(second.kind === 'photo' && second.caption).toBe('Trevi');
    expect(second.kind === 'photo' && second.motion).toBeNull();
    const hidden = buildPlayback({ montage: { title: 'Rome', intro: '', mediaIds: ['p2'], edit: { ...edit, captions: false } }, items: [media('p2')], credits });
    const only = hidden.slides[0];
    expect(only.kind === 'photo' && only.caption).toBe('');
  });

  it('« Variées » alterne les transitions et « aucune » coupe net', () => {
    const many = ['a', 'b', 'c', 'd'].map((id) => media(id));
    const mixed = buildPlayback({
      montage: { title: 'T', intro: '', mediaIds: many.map((m) => m.id), edit: { ...DEFAULT_MONTAGE_EDIT, titleCard: false, endCredits: false, transition: 'mix' } },
      items: many,
      credits,
    });
    expect(mixed.slides.map((slide) => slide.transition)).toEqual(MIX_SEQUENCE.slice(0, 4));
    const cut = buildPlayback({
      montage: { title: 'T', intro: '', mediaIds: ['a'], edit: { ...DEFAULT_MONTAGE_EDIT, transition: 'none' } },
      items: [media('a')],
      credits,
    });
    expect(cut.slides[1].transitionMs).toBe(0);
    expect(cut.slides[2].transition).toBe('none');
    expect(resolveTransition('zoom', 5)).toBe('zoom');
  });

  it('pas de générique sans média visible', () => {
    const playback = buildPlayback({ montage: { title: 'Rome', intro: '', mediaIds: ['x'] }, items: [], credits });
    expect(playback.slides.map((slide) => slide.kind)).toEqual(['title']);
  });

  it('les mouvements lents alternent', () => {
    expect(kenBurnsMotion(0)).not.toEqual(kenBurnsMotion(1));
    expect(kenBurnsMotion(4)).toEqual(kenBurnsMotion(0));
  });

  it('retrouve la diapositive à un instant', () => {
    const slides = [
      { startMs: 0, durationMs: 1000 },
      { startMs: 1000, durationMs: 1000 },
    ];
    expect(slideIndexAt(slides, 0)).toBe(0);
    expect(slideIndexAt(slides, 1500)).toBe(1);
    expect(slideIndexAt(slides, 99999)).toBe(1);
  });
});

describe('musicVolumeAt', () => {
  const edit = { musicVolume: 0.8, musicFadeIn: true, musicFadeOut: true, videoSound: true };
  it('monte au début, descend à la fin, baisse pendant les vidéos', () => {
    expect(musicVolumeAt(edit, 0, 30000, false)).toBe(0);
    expect(musicVolumeAt(edit, 1000, 30000, false)).toBe(0.4);
    expect(musicVolumeAt(edit, 10000, 30000, false)).toBe(0.8);
    expect(musicVolumeAt(edit, 10000, 30000, true)).toBe(0.8 * MUSIC_DUCK);
    expect(musicVolumeAt(edit, 28500, 30000, false)).toBe(0.4);
    expect(musicVolumeAt(edit, 30000, 30000, false)).toBe(0);
  });
  it('sans fondus ni son des vidéos : volume constant', () => {
    const flat = { musicVolume: 0.5, musicFadeIn: false, musicFadeOut: false, videoSound: false };
    expect(musicVolumeAt(flat, 0, 30000, true)).toBe(0.5);
    expect(musicVolumeAt(flat, 29999, 30000, false)).toBe(0.5);
  });
});

describe('export vers CapCut', () => {
  it('propose la dernière sélection, sinon celle du montage', () => {
    expect(capcutSelection({ mediaIds: ['a', 'b', 'a'] })).toEqual(['a', 'b']);
    expect(capcutSelection({ mediaIds: ['a'] }, ['c', 'd', 'c'])).toEqual(['c', 'd']);
    expect(capcutSelection({ mediaIds: ['a'] }, null)).toEqual(['a']);
  });
  it('tout sélectionner, par album, et limite', () => {
    const groups = [{ items: [{ id: 'a' }, { id: 'b' }] }, { items: [{ id: 'c' }] }];
    expect(allIdsOf(groups)).toEqual(['a', 'b', 'c']);
    expect(toggleGroup(['a'], ['b', 'c'], true)).toEqual(['a', 'b', 'c']);
    expect(toggleGroup(['a', 'b', 'c'], ['a', 'b'], false)).toEqual(['c']);
    const big = Array.from({ length: MAX_CAPCUT_MEDIA + 10 }, (_, i) => `m${i}`);
    expect(toggleGroup([], big, true)).toHaveLength(MAX_CAPCUT_MEDIA);
    expect(toggleGroup(['a'], ['b', 'c'], true, 2)).toEqual(['a', 'b']);
    expect(allIdsOf(groups, 2)).toEqual(['a', 'b']);
  });
});

describe('filmDurationMs', () => {
  it('compte le titre, les médias réglés et le générique ; 0 sans média', () => {
    const items = [media('a'), media('b')];
    const edit = setClipEdit({ ...DEFAULT_MONTAGE_EDIT, photoDurationMs: 3000 }, 'b', { durationMs: 6000 });
    expect(filmDurationMs({ title: 'Rome', intro: '', mediaIds: ['a', 'b'], edit }, items)).toBe(EDIT_TITLE_CARD_MS + 9000 + CREDITS_MS);
    expect(filmDurationMs({ title: 'Rome', intro: '', mediaIds: [] }, [])).toBe(0);
  });
});
