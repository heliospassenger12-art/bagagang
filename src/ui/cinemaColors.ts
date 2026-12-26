/**
 * Couleurs de la vue « À bord » (`src/earth/cinema`) : le décor autour du véhicule, dans la palette de BagaGang.
 * Le ciel et la lumière viennent de `skyMoods` (`earthColors.ts`) ; ici, la matière des choses sous une lumière blanche.
 */
export const cinemaColors = {
  /** La mer : au fond, dans les vagues que la lumière traverse, puis l'écume. */
  sea: { deep: '#0A5E74', shallow: '#27B7B4', foam: '#F4FCFF' },
  land: {
    meadow: '#8FBF5A',
    meadowDry: '#D3C06A',
    field: '#E3C46C',
    forest: '#2F6B45',
    earth: '#A5835B',
    rock: '#8D8390',
    rockLight: '#B9A9A4',
    snow: '#F2F7FD',
    wall: '#F1E4D0',
    roof: '#C9553B',
  },
  way: { asphalt: '#4A505C', mark: '#F7F4EF', verge: '#B9A585', ballast: '#8E8078', sleeper: '#6B5647', rail: '#A9A6A8', post: '#EDE7DC', pole: '#7C8A92' },
  trees: { fir: '#2C6B4C', firLight: '#4C935A', leaf: '#5E9F46', leafLight: '#9CC858', autumn: '#E0954A', trunk: '#7A5238', bush: '#6FA64E' },
  flowers: ['#F2603F', '#FFC94A', '#F7F4EF', '#E58AB4'],
  /** Au ras du sol, sous l'avion, quand la mer de nuages s'ouvre. */
  below: { day: '#2F9FB4', night: '#0A2036' },
  /** Lueur du soleil dans l'objectif : au ras de l'horizon, puis en plein jour. */
  flare: { low: '#FFB06A', high: '#FFF3DC' },
  moon: '#E6EDFF',
  /** Lumière de la lune sur les choses. */
  moonlight: '#BCCBF2',
  /** Phares sur la route et dans la brume. */
  beam: '#FFE1A6',
  /** Teinte donnée aux ombres et aux lumières de l'image finale : le jour, au couchant, la nuit. */
  grade: {
    day: { shade: '#F0F7FF', light: '#FFFDF8' },
    low: { shade: '#EDE6FF', light: '#FFF6EA' },
    night: { shade: '#E2EBFF', light: '#FFFAF0' },
  },
} as const;
