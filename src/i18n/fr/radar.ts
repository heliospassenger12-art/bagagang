/** Textes du radar : les trains en route, sur le globe. */
export const radar = {
  offline: 'Pas de connexion',
  offlineHint: 'Le radar a besoin d’Internet.',
  retry: 'Nouvel essai dans un instant.',

  board: 'Monter à bord',
  leave: 'Descendre',
  close: 'Fermer la fiche',
  closer: '{name} : s’approcher pour les voir',
  onTime: 'À l’heure',
  late: '+{time}',
  /** Lu par VoiceOver : le véhicule touché, où il en est, puis ses deux bouts. */
  a11y: '{title}. {status}. De {from}, {departure}, à {to}, {arrival}.',

  trains: {
    home: 'Revoir toute la France',
    onScreen: { one: '{count} train · touchez-le', other: '{count} trains · touchez-en un' },
    loading: 'Recherche des trains…',
    silent: 'La SNCF ne répond pas',
    none: 'Aucun train par ici',
    noneHint: 'Le radar suit les trains de la SNCF.',
    group: { fast: 'TGV', classic: 'Intercités', regional: 'Régionaux' },

    next: 'Prochain arrêt : {name}, {time}',
    standing: 'À quai : {name}, départ {time}',
    arrived: 'Arrivé à {name}',
    note: 'Position calculée d’après les horaires de la SNCF',
    family: {
      inoui: 'TGV INOUI',
      ouigo: 'OUIGO',
      lyria: 'TGV Lyria',
      ice: 'ICE',
      intercites: 'Intercités',
      night: 'Intercités de nuit',
      train: 'Train',
      ter: 'TER',
      tramTrain: 'Tram-train',
      shuttle: 'Navette',
      other: 'Train',
    },

    infoTitle: 'Les trains en direct',
    infoTime: 'Dernières heures reçues : {time}.',
    infoPlace: 'La SNCF donne l’heure de chaque train dans chaque gare, retards compris, mais pas sa position. BagaGang la calcule : elle est proche de la vraie, jamais exacte.',
    infoRails: 'Le train est posé sur les vrais rails, par la ligne la plus probable.',
    infoWhich: 'On voit les trains que la SNCF annonce : TGV, OUIGO, Intercités, TER, une partie de la banlieue. Pas ceux des autres compagnies.',
    infoPrivate: 'Personne ne sait ce que vous regardez : l’app lit d’un coup tous les trains du pays.',
    infoCredit: 'Horaires : SNCF, par transport.data.gouv.fr. Rails : © les contributeurs d’OpenStreetMap et SNCF. Licence ODbL.',
  },
} as const;
