/** Réservations, partenaires et transparence du classement. */
export const partners = {
  book: {
    activities: 'Billets et réservation',
    restaurants: 'Réserver une table',
    /** Mots ajoutés à la recherche web neutre. */
    searchActivities: 'billets réservation',
    searchRestaurants: 'réserver une table',
    neutralHint: 'Ouvre une recherche sur le web. BagaGang ne touche rien sur ce lien.',
    failed: 'Impossible d’ouvrir le lien. Vérifiez la connexion.',
    a11y: '{action} : {name}',
  },
  /** Ce qu'on n'a pas encore réservé : des sites connus, ouverts dans le navigateur. */
  search: {
    tickets: 'Chercher un billet',
    lodging: 'Chercher un logement',
    rental: 'Chercher une location',
    rentalHint: 'Pas encore réservé ?',
    hint: 'Réservez sur leur site, puis revenez ranger la réservation ici.',
    order: 'Rangés par genre, puis par ordre alphabétique. Rien de votre voyage ne leur est envoyé.',
    free: 'Aucun ne paie BagaGang.',
    what: {
      train: 'Trains',
      plane: 'Avions',
      bus: 'Cars',
      boat: 'Ferries',
      hotel: 'Hôtels et locations',
      rental: 'Locations',
      cottage: 'Gîtes et chambres d’hôtes',
      hostel: 'Auberges de jeunesse',
    },
  },
  network: {
    title: 'Réserver un billet, une table, un logement',
    hint: 'Le site de réservation ou la recherche web s’ouvre en ligne. Le reste du voyage reste consultable.',
  },
  mention: {
    label: 'Partenaire',
    link: 'Lien partenaire · {name}',
    linkHint: 'Si vous réservez par ce lien, {name} peut verser une commission à BagaGang. Votre prix ne change pas.',
    featured: 'Partenaire · mis en avant',
    featuredBy: 'Lieu partenaire : {name}',
    featuredHint:
      '{name} paie pour apparaître ici. Ce lieu correspond quand même à vos filtres et à vos goûts ; la liste des suggestions, elle, n’est pas modifiée.',
    more: 'En savoir plus',
  },
  rules: {
    title: 'Suggestions et partenaires',
    link: 'Comment sont choisies ces suggestions ?',
    intro:
      'BagaGang est gratuit. Voici, en toute transparence, comment les lieux vous sont proposés et comment l’app pourra gagner de l’argent sans vous faire payer.',
    rankingTitle: 'Le classement',
    ranking:
      'Les lieux sont classés selon quatre critères, toujours les mêmes : les goûts PARTAGÉS du groupe (la plus grande part), le coup de cœur de la rédaction (1 à 5 étoiles) ou la renommée du lieu, la distance par rapport au point choisi, et les envies déjà notées par le groupe. Seuls les lieux dans le rayon choisi sont proposés. Si un budget est réglé, les lieux plus chers que ce budget sont mis de côté (« Tout voir » les remontre) : c’est le même repère pour tous les lieux.',
    starsTitle: 'Les étoiles',
    stars:
      'Les étoiles sont un choix de la rédaction BagaGang, pas des avis de clients. Un lieu ne peut pas les acheter. Les lieux trouvés sur OpenStreetMap n’ont pas d’étoiles. « Très connu » et « Connu » disent seulement qu’on les lit beaucoup sur Wikipédia et que les guides de voyage les citent.',
    paidTitle: 'Ce qui ne s’achète pas',
    paid:
      'Aucun lieu ni aucune entreprise ne peut payer pour être mieux classé dans les suggestions, ni pour obtenir des étoiles.',
    partnersTitle: 'Les partenaires',
    partners:
      'Un lieu partenaire peut payer pour être mis en avant dans UN encart séparé, toujours marqué « Partenaire », et seulement s’il correspond déjà à vos filtres et à vos goûts. Quand vous réservez par un lien partenaire (marqué lui aussi), le site peut verser une commission à BagaGang, sans changer votre prix.',
    photosTitle: 'Les photos',
    photos:
      'Les photos viennent de Wikimedia Commons (licences libres), avec le nom de leur auteur. Un photographe peut aussi prêter ses photos par contrat écrit : son nom est alors écrit sur la photo, avec « photographe partenaire ». Une photo ne change jamais le classement.',
    seasonalTitle: 'Fêtes, festivals, compétitions',
    seasonal:
      'Les rendez-vous « Éphémère » viennent de Wikipédia. Ils sont rangés par date, à part des lieux. Personne ne paie pour y figurer. Les périodes suivent la règle habituelle : vérifiez toujours les dates.',
    brandsTitle: 'Les enseignes',
    brands:
      'Bowlings, spas, salles de sport ou boutiques à thème viennent d’OpenStreetMap, avec leur enseigne quand elle y est écrite. Aucune enseigne ne paie pour apparaître, ni pour passer devant une autre. « Ça vous tente ? » laisse de côté les restos de chaîne ; ils restent dans Explorer.',
    dailyTitle: 'Commerces, stades, matchs',
    daily:
      'Supermarchés, boulangeries, pharmacies, stades et salles viennent d’OpenStreetMap : les commerces du plus proche au plus loin, les stades du plus grand au plus petit. Personne ne paie pour y figurer. « Matchs à voir » ouvre des recherches web neutres ; l’app n’invente aucun match.',
    photographers: 'Photographes partenaires :',
    photographerA11y: 'Ouvrir la page de {name}',
    currentTitle: 'Aujourd’hui',
    currentNone: 'Aucun lieu ni site partenaire pour le moment : les liens « Réserver » sont des recherches neutres, et les sites où chercher un billet ou un logement sont rangés par ordre alphabétique.',
    currentSome: 'Partenaires actuels : {names}.',
    privacyTitle: 'Vos données',
    privacy:
      'Aucune donnée personnelle n’est vendue ni transmise aux partenaires. Un lien de réservation ne contient que le nom du lieu et la ville, et rien ne part tant que vous ne l’avez pas touché. Le catalogue du séjour se télécharge tout seul depuis OpenStreetMap : seuls partent le centre de la ville et votre logement arrondi à 1 km environ (à couper dans Réglages).',
    contactTitle: 'Vous êtes un lieu ou une entreprise ?',
    contact:
      'Un lieu peut demander à devenir partenaire. La mise en avant se fait par contrat écrit, avec facture, pour une durée définie.',
  },
} as const;
