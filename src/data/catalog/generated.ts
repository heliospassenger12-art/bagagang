/**
 * FICHIER GÉNÉRÉ par docs/destinations/gen.py : ne pas le modifier à la main.
 * Lieux connus des destinations du « top 100 » (docs/destinations/top100.json), lus sur Wikidata et Wikipédia.
 * Étoiles = notoriété (nombre de langues de Wikipédia). Texte = début de l’article Wikipédia (CC BY-SA 4.0).
 * Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.
 */
import type { CatalogCity, Place } from '@/domain/places';

import { wikiPlaceFactory } from './build';

export interface GeneratedCity {
  city: CatalogCity;
  places: Place[];
}

export const GENERATED_CITIES: readonly GeneratedCity[] = [
  (() => {
    const p = wikiPlaceFactory('paris');
    return {
      city: {
        key: 'paris',
        name: 'Paris',
        aliases: ['paris'],
        center: { latitude: 48.8566, longitude: 2.3518 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q550', 'Avenue des Champs-Élysées', 'neighborhood', ['photo', 'shopping'], 48.86967, 2.30786, 4, 'L’avenue des Champs-Élysées (souvent abrégé les Champs-Élysées, parfois les Champs) est une voie de Paris.', 'Avenue des Champs-Élysées, Paris 3 October 2010.jpg', 'Avenue des Champs-Élysées', 89),
        // prettier-ignore
        p('Q64436', 'Arc de triomphe de l\'Étoile', 'monument', ['monuments', 'history', 'photo'], 48.87378, 2.29504, 4, 'L\'arc de triomphe de l\'Étoile, le plus souvent appelé simplement l\'Arc de Triomphe, est un monument de type tétrapyle situé à Paris, en un point haut à la jonction des territoires des 8e, 16e et 17e arrondissements, notamment au sommet de l\'avenue des…', 'Arc de Triomphe - Août 2026.jpg', 'Arc de triomphe de l\'Étoile', 85),
        // prettier-ignore
        p('Q13205', 'Stade de France', 'monument', ['sport', 'monuments'], 48.92444, 2.36, 4, 'Le Stade de France est un stade multifonction situé à Saint-Denis, dans la proche banlieue nord de Paris, dans la région Île-de-France.', 'StadeFranceNationsLeague2018.jpg', 'Stade de France', 70),
        // prettier-ignore
        p('Q311', 'Cimetière du Père-Lachaise', 'monument', ['monuments', 'history', 'photo'], 48.86111, 2.39417, 4, 'Le cimetière du Père-Lachaise est le plus grand cimetière parisien intra muros et l\'un des plus célèbres dans le monde. Situé dans le 20e arrondissement, accueillant 70 000 sépultures, de nombreuses personnes célèbres y sont enterrées.', 'Main gate of the Père-Lachaise Cemetery, Paris 13 June 2014.jpg', 'Cimetière du Père-Lachaise', 67),
        // prettier-ignore
        p('Q188190', 'Palais de l\'Élysée', 'monument', ['monuments', 'history', 'photo'], 48.87028, 2.31639, 4, 'Le palais de l\'Élysée, dit l\'Élysée et anciennement l\'Élysée-Bourbon, est un ancien hôtel particulier parisien, situé au no 55 de la rue du Faubourg-Saint-Honoré, dans le 8e arrondissement de Paris.', 'Secretary Pompeo Arrives to Meet with French Foreign Minister Le Drian in Paris (50610423656) (cropped).jpg', 'Palais de l\'Élysée', 64),
        // prettier-ignore
        p('Q188856', 'Panthéon', 'monument', ['monuments', 'history', 'photo'], 48.8462, 2.34611, 4, 'Le Panthéon de Paris est un monument situé dans le 5e arrondissement, servant de nécropole nationale où sont inhumées des personnalités ayant marqué l’histoire de la France.', 'Panthéon, Paris 25 March 2012.jpg', 'Panthéon (Paris)', 60),
        // prettier-ignore
        p('Q189503', 'Place de la Concorde', 'monument', ['monuments', 'history', 'photo'], 48.86563, 2.32124, 4, 'La place de la Concorde, initialement appelée place Louis XV puis place de la Révolution de 1792 à 1795, qui s’étend sur 7,56 hectares, est la plus grande place de Paris. Elle est située dans le 8e arrondissement.', 'Place de la Concorde from the Eiffel Tower, Paris April 2011.jpg', 'Place de la Concorde', 60),
        // prettier-ignore
        p('Q217925', 'Champ-de-Mars', 'monument', ['monuments', 'history', 'photo'], 48.85613, 2.29803, 4, 'Le Champ-de-Mars est un vaste jardin public entièrement ouvert, situé à Paris dans le quartier du Gros-Caillou du 7e arrondissement, entre la tour Eiffel au nord-ouest et l\'École militaire au sud-est.', 'MG-Paris-Champ de Mars.jpg', 'Champ-de-Mars (Paris)', 56),
        // prettier-ignore
        p('Q188977', 'Hôtel des Invalides', 'monument', ['monuments', 'history', 'photo'], 48.855, 2.3125, 4, 'L\'hôtel des Invalides est un monument parisien, situé dans le 7e arrondissement, dont la construction est ordonnée par Louis XIV par l\'édit royal du 24 février 1670, pour accueillir les invalides de ses armées.', 'Hôtel des Invalides - 20150801 16h09 (10630).jpg', 'Hôtel des Invalides', 120),
        // prettier-ignore
        p('Q1538826', 'Musée des Arts et Métiers', 'museum', ['museums', 'history'], 48.86611, 2.35528, 3, 'Le musée des Arts et Métiers, ou MuAM, est un musée des sciences et des technologies, du Conservatoire national des arts et métiers, dans le 3e arrondissement de Paris.', 'Musée des Arts et Métiers 337.jpg', 'Musée des Arts et Métiers', 53),
        // prettier-ignore
        p('Q209626', 'Bois de Boulogne', 'park', ['nature', 'family'], 48.86472, 2.25083, 3, 'Le bois de Boulogne est une étendue boisée, située dans le 16e arrondissement de Paris.', 'La Défense and Bois de Boulogne from the Eiffel Tower, 11 June 2017 001.jpg', 'Bois de Boulogne', 49),
        // prettier-ignore
        p('Q818517', 'Jardin des Tuileries', 'park', ['nature', 'family'], 48.86389, 2.32611, 3, 'Le jardin des Tuileries, parfois appelé jardins des Tuileries au pluriel, est un parc grillagé parisien du 1er arrondissement créé au XVIe siècle, à l\'emplacement d\'anciennes tuileries qui lui ont donné son nom.', 'Grande Roue de Paris - Louvre et Jardins des Tuileries.jpg', 'Jardin des Tuileries', 47),
        // prettier-ignore
        p('Q329948', 'Palais-Royal', 'monument', ['monuments', 'history', 'photo'], 48.86333, 2.33694, 3, 'Le Palais-Royal, ensemble monumental (palais, jardin, galeries, théâtre) au nord du palais du Louvre dans le 1er arrondissement de Paris, est un haut lieu de l’histoire de France et de la vie parisienne.', 'Conseil d\'Etat Paris WA.jpg', 'Palais-Royal', 47),
        // prettier-ignore
        p('Q820892', 'Petit Palais', 'museum', ['museums', 'art'], 48.86603, 2.31456, 3, 'Le Petit Palais, construit à l\'occasion de l\'Exposition universelle de 1900 par l\'architecte Charles Girault, abrite le musée des Beaux-Arts de la ville de Paris.', 'Petit Palais Paris 2.jpg', 'Petit Palais', 47),
        // prettier-ignore
        p('Q271639', 'Bois de Vincennes', 'park', ['nature', 'family'], 48.82806, 2.43306, 3, 'Le bois de Vincennes est un bois situé dans le 12e arrondissement de Paris. Avec une superficie de 995 hectares, dont plus de la moitié boisée, c\'est le premier espace vert parisien, devant le bois de Boulogne à l\'ouest de la capitale.', 'Bois de Vincennes DSC03761.JPG', 'Bois de Vincennes', 46),
        // prettier-ignore
        p('Q28924', 'Catacombes de Paris', 'museum', ['museums', 'history'], 48.83397, 2.33245, 3, 'Les catacombes de Paris, terme utilisé pour nommer l\'ossuaire municipal, sont à l\'origine une partie des anciennes carrières souterraines situées dans le 14e arrondissement de Paris, reliées entre elles par des galeries d\'inspection.', 'Catacumbas, París, Francia, 2022-11-01, DD 117-119 HDR.jpg', 'Catacombes de Paris', 46),
        // prettier-ignore
        p('Q392564', 'Grande mosquée de Paris', 'church', ['monuments', 'history'], 48.84194, 2.355, 3, 'La grande mosquée de Paris (GMP) est une mosquée française construite dans le style hispano-mauresque avec un minaret de 33 mètres. Elle est située dans le quartier du Jardin-des-Plantes du 5e arrondissement de Paris, au no 2 bis place du Puits-de-l\'Ermite.', 'Grande Mosquée de Paris.JPG', 'Grande mosquée de Paris', 46),
        // prettier-ignore
        p('Q330564', 'Église de la Madeleine', 'church', ['monuments', 'history'], 48.87, 2.32444, 3, 'L’église de la Madeleine est une église paroissiale catholique située sur la place de la Madeleine, dans le 8e arrondissement de Paris.', 'Eglise de la Madeleine 2024.jpg', 'Église de la Madeleine', 46),
        // prettier-ignore
        p('Q390418', 'Pont Alexandre-III', 'monument', ['monuments', 'history', 'photo'], 48.86361, 2.31361, 3, 'Le pont Alexandre-III est un pont franchissant la Seine entre le 7e et le 8e arrondissement de Paris.', 'Pont Alexandre III from pont de la Concorde, Paris 17 May 2012.jpg', 'Pont Alexandre-III', 44),
        // prettier-ignore
        p('Q335277', 'Pont Neuf', 'monument', ['monuments', 'history', 'photo'], 48.8575, 2.34167, 3, 'Le pont Neuf ou Pont-Neuf est, malgré son nom, actuellement le pont le plus ancien existant à Paris. Il traverse la Seine à la pointe ouest de l\'île de la Cité.', 'The western sides of the Île de la Cité and the Pont Neuf, 14 July 2008.jpg', 'Pont Neuf', 43),
        // prettier-ignore
        p('Q936633', 'Palais Bourbon', 'monument', ['monuments', 'history', 'photo'], 48.86207, 2.31868, 3, 'Le palais Bourbon est le bâtiment qui abrite depuis 1879 l\'Assemblée nationale française, situé sur le quai d\'Orsay dans le 7e arrondissement de Paris, dans l’enfilade du pont de la Concorde et de la place de la Concorde.', 'Concorde Assemblée Nationale.jpg', 'Palais Bourbon', 42),
        // prettier-ignore
        p('Q857276', 'Musée d\'Art moderne de Paris', 'museum', ['museums', 'art'], 48.8643, 2.2978, 3, 'Le musée d\'Art moderne de Paris (anciennement : musée d\'Art moderne de la Ville de Paris, MAMVP), ou MAM Paris, situé au 11, avenue du Président-Wilson dans le 16e arrondissement de Paris, est un musée d\'art français.', 'Musée d\'Art moderne de la Ville de Paris.jpg', 'Musée d\'Art moderne de Paris', 40),
        // prettier-ignore
        p('Q1327886', 'Musée Marmottan Monet', 'museum', ['museums', 'art'], 48.85928, 2.26738, 3, 'Le musée Marmottan, devenu musée Marmottan Monet dans les années 1990, est un musée des beaux-arts situé à Paris.', 'Paris.- Musée Marmottan Monet.jpg', 'Musée Marmottan Monet', 39),
        // prettier-ignore
        p('Q334186', 'Abbaye Royale de Saint-Germain-des-Prés', 'church', ['monuments', 'history'], 48.85389, 2.33444, 3, 'L\'abbaye Saint-Germain-des-Prés (Sancti Germani de pratis), qui comprend l\'actuelle église Saint-Germain-des-Prés, est une ancienne abbaye bénédictine de Paris (France), située 3 place Saint-Germain-des-Prés dans l\'actuel 6e arrondissement.', 'Paris St-Germain-des-Prés.jpg', 'Abbaye de Saint-Germain-des-Prés', 38),
        // prettier-ignore
        p('Q1094338', 'Cité des sciences et de l\'industrie', 'museum', ['museums', 'history'], 48.89556, 2.38806, 3, 'La Cité des sciences et de l\'industrie (CSI) est un établissement français spécialisé dans la diffusion de la culture scientifique et technique.', 'Radio telescope de la Villette.jpg', 'Cité des sciences et de l\'industrie', 38),
        // prettier-ignore
        p('Q743206', 'Musée Picasso', 'museum', ['museums', 'art'], 48.85973, 2.36244, 3, 'Le musée Picasso est le musée national français consacré à la vie et à l\'œuvre de Pablo Picasso ainsi qu\'aux artistes qui lui furent liés.', 'Paris 3e Hôtel Salé 640.jpg', 'Musée Picasso (Paris)', 38),
        // prettier-ignore
        p('Q838691', 'Muséum national d\'histoire naturelle', 'museum', ['museums', 'history'], 48.84222, 2.35611, 3, 'Le Muséum national d\'histoire naturelle (MNHN) est un établissement français d\'enseignement supérieur, de recherche et de diffusion de la culture scientifique naturaliste (sciences de la vie, sciences de la Terre, anthropologie et disciplines dérivées),…', 'Grande galerie de l\'évolution, Paris 10 April 2014.jpg', 'Muséum national d\'histoire naturelle', 38),
        // prettier-ignore
        p('Q1414059', 'Parc Monceau', 'park', ['nature', 'family'], 48.8794, 2.30923, 3, 'Le parc Monceau (parfois appelé parc de Monceau) est un jardin d\'agrément situé dans le quartier de l\'Europe du 8e arrondissement de Paris.', 'Parc Monceau 20060812 35.jpg', 'Parc Monceau', 37),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('london');
    return {
      city: {
        key: 'london',
        name: 'Londres',
        aliases: ['londres', 'london'],
        center: { latitude: 51.5072, longitude: -0.1275 },
        timezone: 'Europe/London',
      },
      places: [
        // prettier-ignore
        p('Q42182', 'Palais de Buckingham', 'monument', ['monuments', 'history', 'photo'], 51.501, -0.142, 5, 'Le palais de Buckingham (en anglais : Buckingham Palace) est la résidence officielle des souverains britanniques.', 'Buckingham Palace, London - April 2009.jpg', 'Palais de Buckingham', 93),
        // prettier-ignore
        p('Q83125', 'Tower Bridge', 'monument', ['monuments', 'history', 'photo'], 51.50556, -0.07528, 4, 'Le Tower Bridge (en français : « pont de la Tour ») est un pont basculant britannique situé à Londres et permettant notamment le passage de la Tamise aux véhicules motorisés.', 'London - London Tower Bridge - 140806 171049.jpg', 'Tower Bridge', 85),
        // prettier-ignore
        p('Q160659', 'London Eye', 'viewpoint', ['viewpoints', 'photo'], 51.50333, -0.11972, 4, 'London Eye (« l\'œil de Londres »), également surnommé Millennium Wheel (« la roue du millénaire »), est une grande roue mise en place à Londres pour les festivités de l\'an 2000, au même moment que le Dôme du Millénaire de Greenwich.', 'London Eye seen from the north bank of the Thames, London.jpg', 'London Eye', 120),
        // prettier-ignore
        p('Q130206', 'Pont de Londres', 'monument', ['monuments', 'history', 'photo'], 51.50806, -0.08778, 4, 'Le pont de Londres (en anglais : London Bridge) est un pont britannique enjambant la Tamise au niveau de la Cité de Londres — étant l\'un des quatre ponts gérés par les services du lord-maire — pour rejoindre les quartiers de Southwark et de Newington dans…', 'London Bridge from South bank.jpg', 'Pont de Londres', 77),
        // prettier-ignore
        p('Q163995', 'Emirates Stadium', 'monument', ['sport', 'monuments'], 51.555, -0.10833, 4, 'L\'Emirates Stadium, référencé sous le nom d\'Arsenal Stadium pour les compétitions de l\'UEFA, est un stade de football situé dans le nord de Londres, à Highbury dans le borough londonien d\'Islington.', 'London Emirates Stadium arsenal.jpg', 'Emirates Stadium', 75),
        // prettier-ignore
        p('Q173882', 'Cathédrale Saint-Paul de Londres', 'church', ['monuments', 'history'], 51.51378, -0.09831, 4, 'La cathédrale Saint-Paul de Londres est la cathédrale du diocèse de Londres de l\'Église d\'Angleterre. Elle a été construite après la destruction de l\'ancien édifice lors du grand incendie de Londres de 1666.', 'St Pauls aerial (cropped).jpg', 'Cathédrale Saint-Paul de Londres', 72),
        // prettier-ignore
        p('Q129143', 'Trafalgar Square', 'monument', ['monuments', 'history', 'photo'], 51.50806, -0.12806, 4, 'La place de Trafalgar (en anglais : Trafalgar Square) est une place de Westminster à Londres, au Royaume-Uni.', 'Trafalgar Square, London 2 - Jun 2009.jpg', 'Trafalgar Square', 72),
        // prettier-ignore
        p('Q186309', 'Madame Tussauds', 'museum', ['museums', 'history'], 51.52279, -0.15517, 4, 'Le musée de Madame Tussaud, ou Madame Tussauds (sans l\'apostrophe), est un musée de cire fondé en 1835 à Londres par l\'artiste française Marie Tussaud.', 'MadameTussaudMuseumLondon.JPG', 'Madame Tussauds', 67),
        // prettier-ignore
        p('Q169101', '10 Downing Street', 'monument', ['monuments', 'history', 'photo'], 51.50333, -0.12778, 4, 'Le 10 Downing Street est la résidence officielle et le lieu de travail du Premier ministre du Royaume-Uni de Grande-Bretagne et d\'Irlande du Nord, situé sur Downing Street dans la Cité de Westminster, près des chambres du Parlement, au cœur de Londres.', '10 Downing Street. MOD 45155532 (cropped).jpg', '10 Downing Street', 65),
        // prettier-ignore
        p('Q192988', 'Observatoire royal de Greenwich', 'monument', ['monuments', 'history', 'photo'], 51.47783, -0.00139, 4, 'L\'Observatoire royal de Greenwich (en anglais Royal Observatory, Greenwich abrégé par le sigle ROG ; anciennement Royal Greenwich Observatory ou RGO) est un observatoire astronomique britannique situé dans Greenwich Park, dans la banlieue est de Londres,…', 'Royal observatory greenwich.jpg', 'Observatoire royal de Greenwich', 60),
        // prettier-ignore
        p('Q213322', 'Victoria and Albert Museum', 'museum', ['museums', 'art'], 51.49685, -0.17162, 4, 'Le Victoria and Albert Museum, souvent abrégé « V&A », est un musée national d\'art situé à Londres, dans le quartier de South Kensington.', 'Victoria & Albert Museum Entrance, London, UK - Diliff.jpg', 'Victoria and Albert Museum', 60),
        // prettier-ignore
        p('Q207385', 'Palais de Kensington', 'monument', ['monuments', 'history', 'photo'], 51.50528, -0.18833, 3, 'Le palais de Kensington (en anglais : Kensington Palace) est une résidence royale de Londres, capitale du Royaume-Uni.', 'Kensington Palace.jpg', 'Palais de Kensington', 53),
        // prettier-ignore
        p('Q272162', 'Palais Saint James', 'monument', ['monuments', 'history', 'photo'], 51.50472, -0.13778, 3, 'Le palais Saint James (en anglais : St. James’s Palace) est l’un des plus vieux palais de Londres. Il est situé entre Pall Mall et The Mall, juste au nord de St James’s Park.', 'St James\'s Palace, London - geograph.org.uk - 7963883.jpg', 'Palais Saint James', 50),
        // prettier-ignore
        p('Q674773', 'Science Museum de Londres', 'museum', ['museums', 'history'], 51.4975, -0.17472, 3, 'Le Science Museum (en français : « Musée de la science ») est un musée scientifique gratuit situé dans le quartier de Kensington à Londres et qui expose une collection de plus de 300 000 objets, instruments ou machines témoins de la science de leur temps.', 'Science Museum, Exhibition Road (cropped).jpg', 'Science Museum de Londres', 47),
        // prettier-ignore
        p('Q332474', 'Harrods', 'shopping', ['shopping'], 51.49959, -0.16352, 3, 'Harrods est un grand magasin de luxe, situé sur Brompton Road dans le quartier de Knightsbridge, à Londres. La société a été membre de l\'Association Internationale des Grands Magasins de 1928 à 1935.', 'HarrodsDay.jpg', 'Harrods', 46),
        // prettier-ignore
        p('Q739364', 'Cathédrale de Westminster', 'church', ['monuments', 'history'], 51.49583, -0.13947, 3, 'La cathédrale métropolitaine du Très-Précieux-Sang, communément dénommée cathédrale de Westminster, est la cathédrale catholique de l\'archidiocèse catholique de Westminster, siège primatial et métropolitain de l\'Église catholique en Angleterre et Pays de…', 'Westminster Cathedral London, 4th May 2024 - 53708806889.jpg', 'Cathédrale de Westminster', 45),
        // prettier-ignore
        p('Q216185', 'Charing Cross', 'monument', ['monuments', 'history', 'photo'], 51.5073, -0.12755, 3, 'Charing Cross est une intersection de six rues importantes de Londres : The Mall (passant sous l\'Admiralty Arch), Whitehall, The Strand, Pall Mall, Cockspur Street, et Northumberland Avenue.', 'Charing Cross station Eleanor cross.jpg', 'Charing Cross', 44),
        // prettier-ignore
        p('Q270263', 'Zoo de Londres', 'zoo', ['funParks', 'family', 'nature'], 51.53556, -0.15583, 3, 'Le zoo de Londres est un parc zoologique anglais, situé dans le district de la Cité de Westminster de la capitale, Londres. Il a ouvert ses portes le 27 avril 1828, ce qui en fait le plus ancien zoo scientifique du monde.', 'Snowdon Aviary at London Zoo, England-16Aug2009.jpg', 'Zoo de Londres', 44),
        // prettier-ignore
        p('Q171255', 'Cutty Sark', 'museum', ['museums', 'history'], 51.48278, -0.00972, 3, 'Le Cutty Sark est un voilier clipper trois-mâts carré britannique, mis à l\'eau en 1869.', 'Cutty Sark (16719233476).jpg', 'Cutty Sark', 42),
        // prettier-ignore
        p('Q460735', 'West End', 'neighborhood', ['photo', 'shopping'], 51.51333, -0.12861, 3, 'Le terme West End est communément utilisé pour faire référence au West End of London, une aire urbaine de Londres largement incluse dans la cité de Westminster, mais aussi partiellement dans le borough londonien de Camden.', 'Open Happiness Piccadilly Circus Blue-Pink Hour 120917-1126-jikatu.jpg', 'West End', 42),
        // prettier-ignore
        p('Q739341', 'Regent\'s Park', 'park', ['nature', 'family'], 51.53222, -0.15667, 3, 'Regent\'s Park (officiellement The Regent\'s Park) est l\'un des parcs royaux de Londres.', 'Regent\'s Park London.jpg', 'Regent\'s Park', 41),
        // prettier-ignore
        p('Q270920', 'Royal Academy', 'museum', ['museums', 'art'], 51.50917, -0.13944, 3, 'La Royal Academy of Arts est une institution britannique dont l\'objectif est la promotion des arts visuels (peinture, gravure, sculpture, architecture…) par des expositions et l\'organisation d\'un enseignement et de débats.', 'Royal Academy Simon Fieldhouse.jpg', 'Royal Academy of Arts', 41),
        // prettier-ignore
        p('Q749808', 'Imperial War Museum', 'museum', ['museums', 'history'], 51.49583, -0.10861, 3, 'L’Imperial War Museum (Musée Impérial de la Guerre) est un organisme national de musées militaires britannique créé en 1917 et aujourd\'hui composé de cinq sites, dont trois à Londres.', 'Imperial War Museum. London, UK.jpg', 'Imperial War Museum', 36),
        // prettier-ignore
        p('Q917820', 'Musée de Londres', 'museum', ['museums', 'history'], 51.5179, -0.1048, 3, 'Le musée de Londres (en anglais : London Museum) est un musée de Londres (Royaume-Uni), fondé en 1976, consacré à l\'histoire de la capitale britannique du paléolithique jusqu\'à aujourd\'hui.', 'Museum of London interior Lord Mayors Coach.jpg', 'Musée de Londres', 36),
        // prettier-ignore
        p('Q525481', 'Queen Elizabeth Olympic Park', 'park', ['nature', 'family'], 51.54615, -0.01269, 3, 'Le parc olympique de Londres, officiellement baptisé Queen Elizabeth Olympic Park, est un complexe sportif se trouvant à Stratford, dans le borough londonien de Newham, construit pour les Jeux olympiques d\'été de 2012.', 'Olympic Park, London, 16 April 2012.jpg', 'Parc olympique de Londres', 36),
        // prettier-ignore
        p('Q1335201', 'St Martin-in-the-Fields', 'church', ['monuments', 'history'], 51.50889, -0.12694, 3, 'L\'église St Martin-in-the-Fields (littéralement, Saint-Martin-des-Champs) est une église anglicane située au coin nord-est de Trafalgar Square dans la Cité de Westminster, Londres. Elle est dédiée à saint Martin de Tours.', 'St martin in the fields exterior.jpg', 'St Martin-in-the-Fields (Londres)', 36),
        // prettier-ignore
        p('Q533697', 'Cimetière de Highgate', 'monument', ['monuments', 'history', 'photo'], 51.567, -0.147, 3, 'Le cimetière de Highgate est un cimetière situé à Highgate, un quartier du nord de Londres (Royaume-Uni).', 'Highgate Cemetery East.JPG', 'Cimetière de Highgate', 35),
        // prettier-ignore
        p('Q822607', 'Kensington Gardens', 'park', ['nature', 'family'], 51.50722, -0.18028, 3, 'Les Kensington Gardens, autrefois les jardins privés du palais de Kensington, sont l\'un des parcs royaux de Londres et se trouvent immédiatement à l\'ouest de Hyde Park.', 'Hyde Park Albert Memorial Jan 2006.jpg', 'Kensington Gardens', 35),
        // prettier-ignore
        p('Q195436', 'Tate Britain', 'museum', ['museums', 'art'], 51.49111, -0.1275, 3, 'La Tate Britain, connue de 1897 à 1932 sous le nom de National Gallery of British Art, puis de Tate Gallery de 1932 à 2000, est un musée d\'art situé dans le quartier de Millbank, dans la Cité de Westminster, à Londres, en Angleterre.', 'Tate Britain, Millbank - panoramio (1).jpg', 'Tate Britain', 35),
        // prettier-ignore
        p('Q1130266', 'Lambeth Palace', 'church', ['monuments', 'history'], 51.49556, -0.11972, 3, 'Lambeth Palace est la résidence londonienne officielle de l’archevêque de Canterbury. Il se trouve, comme son nom l\'indique, à Lambeth sur la rive sud de la Tamise un peu en amont du palais de Westminster qui se trouve sur l\'autre berge.', 'Lambeth Palace London 240404.jpg', 'Lambeth Palace', 34),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('rome');
    return {
      city: {
        key: 'rome',
        name: 'Rome',
        aliases: ['rome', 'roma'],
        center: { latitude: 41.8887, longitude: 12.4866 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q159884', 'Stade olympique de Rome', 'monument', ['sport', 'monuments'], 41.93389, 12.45472, 4, 'Le stade olympique de Rome (en italien : stadio olimpico di Roma) est un stade construit en 1953 au cœur du Foro Italico au Nord de Rome.', 'Stadio Olimpico (Roma, ITA).jpg', 'Stade olympique de Rome', 73),
        // prettier-ignore
        p('Q192784', 'Colonne Trajane', 'monument', ['monuments', 'history', 'photo'], 41.89583, 12.48417, 3, 'La colonne Trajane (en latin : Columna Traiani) est une colonne triomphale romaine située sur le forum de Trajan à Rome. Elle mesure 40 mètres de hauteur.', 'Trajan column (Rome) September 2015-2.jpg', 'Colonne Trajane', 54),
        // prettier-ignore
        p('Q223079', 'Palais du Quirinal', 'monument', ['monuments', 'history', 'photo'], 41.9, 12.4875, 3, 'Le palais du Quirinal (en italien : Palazzo del Quirinale) est un palais romain, qui se trouve sur la colline du Quirinal et qui fait face à la place du même nom, à Rome. Il est situé à l\'intérieur du complexe de rues connu sous le nom de Trident.', 'Quirinale palazzo e obelisco con dioscuri Roma.jpg', 'Palais du Quirinal', 51),
        // prettier-ignore
        p('Q211233', 'Esquilin', 'viewpoint', ['viewpoints', 'photo'], 41.89556, 12.49667, 3, 'L\'Esquilin (en latin : Esquilinus ou Exquilinus) est l\'une des sept collines de Rome, située à l\'est du centre historique de la ville.', 'Esquilino - tempio di Minerva medica - Horti liciniani 2059.JPG', 'Esquilin', 50),
        // prettier-ignore
        p('Q5786', 'Arc de Constantin', 'monument', ['monuments', 'history', 'photo'], 41.88983, 12.49061, 3, 'L’arc de Constantin est un arc de triomphe à Rome, situé entre le Colisée et le Palatin. Il se trouve de nos jours dans le rione du Celio, l\'ancienne route des triomphes.', 'Arch of Constantine (Rome) - South side, from Via triumphalis.jpg', 'Arc de Constantin', 48),
        // prettier-ignore
        p('Q625149', 'Mur d\'Aurélien', 'monument', ['monuments', 'history', 'photo'], 41.87329, 12.49896, 3, 'Le mur d\'Aurélien (en latin : Muri Aureliani, littéralement « les murs d\'Aurélien ») est une enceinte fortifiée construite de 271 à 282 afin de protéger la ville de Rome, capitale de l\'Empire romain, à une époque où l\'insécurité a mis fin à la période de…', 'Celio - le mura tra porta san Sebastiano e porta Ardeatina 1974.JPG', 'Mur d\'Aurélien', 46),
        // prettier-ignore
        p('Q216104', 'Cælius', 'viewpoint', ['viewpoints', 'photo'], 41.88359, 12.49499, 3, 'Le Cælius (en latin : Caelianus ou Caelius Mons ; en italien : Celio) est une des sept collines de Rome et se situe au sud-est du centre historique de Rome, dans l\'actuel rione de Celio.', 'Caelian Hill.jpg', 'Cælius', 44),
        // prettier-ignore
        p('Q719794', 'Église du Gesù', 'church', ['monuments', 'history'], 41.89583, 12.47972, 3, 'L\'église du Gesù (en italien, chiesa del Gesù) ou église de Jésus, église du Saint-Nom-de-Jésus, est un édifice religieux catholique de Rome, situé près de la piazza Venezia.', 'Jesus Church.jpg', 'Église du Gesù de Rome', 41),
        // prettier-ignore
        p('Q770847', 'Mausolée d\'Auguste', 'monument', ['monuments', 'history', 'photo'], 41.90611, 12.47639, 3, 'Le mausolée d\'Auguste est un monument funéraire construit à partir de 28 av. J.-C. par Auguste — alors appelé Imperator Caesar Divi Filius Octavianus — pour lui-même et les membres de la famille impériale.', 'Photographs of the Mausoleum of Augustus 14 (cropped).jpg', 'Mausolée d\'Auguste', 38),
        // prettier-ignore
        p('Q15124814', 'Piazza di Spagna', 'monument', ['monuments', 'history', 'photo'], 41.90595, 12.48206, 3, 'La place d\'Espagne (piazza di Spagna, en italien) est l\'une des principales places piétonnes touristiques du centre historique de Rome en Italie, située dans le quartier des boutiques de luxe de Rome, avec les via Condotti, via del Corso, via Borgognona,…', 'Scalinata della Trinità dei Monti.jpg', 'Piazza di Spagna', 100),
        // prettier-ignore
        p('Q753791', 'Temple de Vesta', 'monument', ['monuments', 'history', 'photo'], 41.89171, 12.48621, 3, 'Le temple de Vesta (en latin : Aedes Vestae) est un temple romain dédié à Vesta situé sur le Forum romain. Ce très ancien petit temple rond aurait été édifié, à Rome, sous le règne de Numa Pompilius, au VIIe siècle av.', 'Temple of Vesta 3D.jpg', 'Temple de Vesta (Rome)', 38),
        // prettier-ignore
        p('Q281330', 'Muraille Servienne', 'monument', ['monuments', 'history', 'photo'], 41.90167, 12.50167, 3, 'La muraille Servienne ou mur Servien (en latin Murus Servii Tullii, « mur de Servius Tullius ») ou encore muraille républicaine est une enceinte défensive élevée à partir du VIe siècle av. J.-C. autour des sept collines de Rome et protégeant la ville antique.', 'Servian Wall.JPG', 'Muraille Servienne', 37),
        // prettier-ignore
        p('Q738214', 'Basilique Saint-Laurent-hors-les-Murs', 'church', ['monuments', 'history'], 41.90253, 12.52055, 3, 'La basilique Saint-Laurent-hors-les-Murs (basilica di San Lorenzo fuori le mura en italien) est une basilique mineure de Rome.', 'Basilica of Saint Lawrence outside the Walls.jpg', 'Basilique Saint-Laurent-hors-les-Murs', 36),
        // prettier-ignore
        p('Q848386', 'Palais Farnèse', 'monument', ['monuments', 'history', 'photo'], 41.89469, 12.47081, 3, 'Le palais Farnèse est un palais de la Haute Renaissance à Rome, situé à Regole, sur la place Farnèse. Il est l\'un des édifices les plus importants de la Renaissance italienne.', 'Palais Farnese.jpg', 'Palais Farnèse', 36),
        // prettier-ignore
        p('Q318660', 'Basilique Santa Maria in Aracoeli', 'church', ['monuments', 'history'], 41.89389, 12.48333, 3, 'La basilique Santa Maria in Aracoeli (en français : basilique Sainte-Marie d\'Aracœli soit « Sainte Marie de l\'autel du ciel ») est une basilique de Rome, située au sommet du Capitole, derrière le monument à Victor-Emmanuel II.', 'Santa Maria in Aracoeli (Rome) - Facade.jpg', 'Basilique Santa Maria in Aracoeli', 35),
        // prettier-ignore
        p('Q746102', 'Cloaca Maxima', 'monument', ['monuments', 'history', 'photo'], 41.88889, 12.48028, 3, 'La Cloaca Maxima est un long canal, principal égout collecteur de la Rome antique.', '040227 tevere16CloacaMaxima.jpg', 'Cloaca Maxima', 35),
        // prettier-ignore
        p('Q622438', 'Domus aurea', 'monument', ['monuments', 'history', 'photo'], 41.89139, 12.49528, 3, 'La Domus aurea ou Maison dorée est un immense palais impérial de la Rome antique, construit pour Néron, qui couvrait une partie importante de Rome intra muros sur plusieurs dizaines d\'hectares.', 'EingangDomusAurea.jpg', 'Domus aurea', 35),
        // prettier-ignore
        p('Q1127325', 'Pont Milvius', 'monument', ['monuments', 'history', 'photo'], 41.93556, 12.46694, 3, 'Le pont Milvius (en italien ponte Milvio, dans l\'usage familier des Romains ponte Mollo ou ponte Molle — littéralement « pont mou » — aussi, en latin : pons Mulvius ou pons Milvius) est un pont romain en arc fortifié-porte de ville du IIe siècle av.', 'Ponte Milvio HD.jpg', 'Pont Milvius', 35),
        // prettier-ignore
        p('Q863593', 'Église Santa Maria Della Vittoria de Rome', 'church', ['monuments', 'history'], 41.90466, 12.49434, 3, 'L’église Santa Maria della Vittoria de Rome est une église baroque romaine. Elle est le siège du titre cardinalice Santa Maria della Vittoria. Elle se situe au 17 de la Via XX Settembre (métro ligne A : Repubblica).', 'Santa Maria della Vittoria in Rome - Front.jpg', 'Église Santa Maria della Vittoria de Rome', 35),
        // prettier-ignore
        p('Q944814', 'Théâtre de Pompée', 'monument', ['localCulture', 'monuments'], 41.89528, 12.47361, 3, 'Le théâtre de Pompée est un théâtre romain situé au Champ de Mars, à Rome, dans l\'actuel rione du Parione, construit par le consul Pompée, « un des grands conquérants de Rome » entre 61 et 55 av. J.-C.', 'Theatre of Pompey 3D cut out.png', 'Théâtre de Pompée', 34),
        // prettier-ignore
        p('Q867329', 'Église Saint-Charles-des-Quatre-Fontaines', 'church', ['monuments', 'history'], 41.90181, 12.49074, 3, 'L\'église Saint-Charles-aux-Quatre-Fontaines (en italien San Carlo alle Quattro Fontane) est une église de Rome, située dans le rione (quartier) Monti.', 'San Carlo alle Quattro Fontane - Front.jpg', 'Église Saint-Charles-aux-Quatre-Fontaines', 34),
        // prettier-ignore
        p('Q685940', 'Basilique Sainte-Croix-de-Jérusalem', 'church', ['monuments', 'history'], 41.88778, 12.51639, 3, 'La basilique Sainte-Croix-de-Jérusalem (en latin : Basilica Sanctae Crucis in Hierusalem, en italien : Basilica di Santa Croce in Gerusalemme) est une basilique catholique de Rome. C\'est l\'une des sept églises de pèlerinage de Rome.', 'Santa croce di gerusalemme at Night.jpg', 'Basilique Sainte-Croix-de-Jérusalem', 33),
        // prettier-ignore
        p('Q42003', 'Jardins du Vatican', 'park', ['nature', 'family'], 41.90306, 12.45056, 3, 'Les jardins du Vatican (en italien : Giardini Vaticani) au Vatican sont un ensemble de jardins urbains qui couvrent plus de la moitié de la superficie du territoire du Vatican, du Sud au Nord-Est.', 'Vatikanische Gaerten Museen Rom.jpg', 'Jardins du Vatican', 32),
        // prettier-ignore
        p('Q2266081', 'Galerie nationale d\'art ancien', 'museum', ['museums', 'art'], 41.90278, 12.48953, 2, 'La galerie nationale d’Art ancien (en italien : Gallerie nazionali d\'Arte antica) est une galerie de peintures fondée en 1895 à Rome.', 'PalaisBarberini-Facade avant du palais.JPG', 'Galerie nationale d\'Art ancien', 28),
        // prettier-ignore
        p('Q1492387', 'Galerie Nationale d\'Art Moderne et Contemporain', 'museum', ['museums', 'art'], 41.91705, 12.47998, 2, 'La galerie nationale d\'Art moderne et contemporain (en italien : Galleria nazionale d\'arte moderna e contemporanea) ou GNAM, est un musée national italien situé dans la villa Borghèse à Rome et ouvert en 1883.', 'Galleria nazionale d\'arte moderna - Rome, Italy - DSC05142.jpg', 'Galerie nationale d\'Art moderne et contemporain', 27),
        // prettier-ignore
        p('Q15055388', 'Musée national étrusque de la villa Giulia', 'museum', ['museums', 'art'], 41.91864, 12.47626, 2, 'Le Musée national étrusque de la villa Giulia (en italien, Museo Nazionale Etrusco di Villa Giulia) est un musée de Rome consacré aux civilisations étrusque et falisque. C\'est le plus grand musée étrusque du monde.', 'Villa Giulia modified.jpg', 'Musée national étrusque de la villa Giulia', 21),
        // prettier-ignore
        p('Q1971299', 'Palais Colonna', 'museum', ['museums', 'art'], 41.89764, 12.48421, 2, 'Le palais Colonna est la demeure historique de la famille Colonna. Le palais est proche de la piazza Venezia à Rome, il abrite notamment la galerie Colonna, la salle de l\'apothéose de Martin V et les appartements Isabella.', 'Trevi - palazzo colonna e basilica santi apostoli 01.JPG', 'Palais Colonna (Rome)', 20),
        // prettier-ignore
        p('Q2669644', 'Musée d\'Art contemporain de Rome', 'museum', ['museums', 'art'], 41.91282, 12.50222, 2, 'Le musée d\'Art contemporain de Rome, ou MACRo (Museo di Arte contemporanea di Roma), est un musée municipal d\'art contemporain situé près de porta Pia dans le quartier Salario à Rome.', 'Macro Rome2.jpg', 'Musée d\'Art contemporain de Rome', 15),
        // prettier-ignore
        p('Q1318133', 'Musée national d\'art oriental', 'museum', ['museums', 'art'], 41.83246, 12.47167, 2, 'Le musée national d\'Art oriental (en italien : Museo nazionale d\'arte orientale) était un musée de Rome, en Italie, consacré aux arts de l\'Orient, depuis le Moyen-Orient jusqu\'au Japon et sur une très longue période qui va, par exemple, depuis l\'Anatolie…', 'Museo Nazionale Arte Orientale Palazzo Brancaccio.jpg', 'Musée national d\'Art oriental', 14),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('barcelona');
    return {
      city: {
        key: 'barcelona',
        name: 'Barcelone',
        aliases: ['barcelone', 'barcelona'],
        center: { latitude: 41.3825, longitude: 2.1769 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q159848', 'Camp Nou', 'monument', ['sport', 'monuments'], 41.38083, 2.12278, 4, 'Le Camp Nou ([ˈkam ˈnɔw], « nouveau terrain » en catalan), également appelé Spotify Camp Nou par contrat de nommage depuis 2022, est un stade de football, situé à Barcelone dans le district des Corts, en Espagne.', 'Camp Nou aerial (cropped).jpg', 'Camp Nou', 88),
        // prettier-ignore
        p('Q336246', 'Tour Glòries', 'monument', ['monuments', 'history', 'photo'], 41.40349, 2.18952, 3, 'La tour Glòries /ˈɡɫɔɾiəs/, anciennement tour Agbar /əɡˈbaɾ/, est un gratte-ciel de Barcelone en Espagne, datant du début du XXIe siècle.', 'Torre Agbar - Barcelona, Spain - Jan 2007.jpg', 'Tour Glòries', 40),
        // prettier-ignore
        p('Q850593', 'La Rambla', 'monument', ['monuments', 'history', 'photo'], 41.38139, 2.17306, 3, 'La Rambla, les Ramblas ou les Rambles (prononcé en catalan : [lə(s) ˈram.bɫə(s)]) est une avenue emblématique de Barcelone qui relie la place de Catalogne, centre névralgique de la ville, au Port Vell où se dresse la colonne Christophe Colomb.', '15-10-27-Vista des de l\'estàtua de Colom a Barcelona-WMA 2791.jpg', 'La Rambla', 90),
        // prettier-ignore
        p('Q822881', 'Place de Catalogne', 'monument', ['monuments', 'history', 'photo'], 41.38703, 2.17008, 3, 'La place de Catalogne (en catalan : Plaça de Catalunya) est une des principales places de Barcelone, en Espagne. D\'une superficie d\'environ 5 hectares, elle relie la Vieille-ville de Barcelone et l\'Eixample.', '14-08-06-barcelona-RalfR-304.jpg', 'Place de Catalogne (Barcelone)', 35),
        // prettier-ignore
        p('Q746333', 'Casa Vicens', 'museum', ['museums', 'history'], 41.40349, 2.15064, 3, 'La Casa Vicens est un édifice moderniste situé à Barcelone, dans le district de Gràcia. Construit par Antoni Gaudí, c’est le premier projet majeur de l’architecte.', 'Gaudí - Casa Vicens.JPG', 'Casa Vicens', 32),
        // prettier-ignore
        p('Q597051', 'Palais Güell', 'monument', ['monuments', 'history', 'photo'], 41.37882, 2.17439, 3, 'Le palais Güell (en catalan : Palau Güell) est l\'une des réalisations de l\'architecte Antoni Gaudí à Barcelone qui sont inscrites depuis 1984 sur la liste du patrimoine mondial de l\'Unesco sous la dénomination « Œuvres d’Antoni Gaudí ».', 'Palau Güell, Antoni Gaudi, Barcelona 2.jpg', 'Palais Güell', 31),
        // prettier-ignore
        p('Q867072', 'Fondation Joan-Miró', 'museum', ['museums', 'art'], 41.36861, 2.16, 3, 'La fondation Joan-Miró, initialement baptisée Centre d\'études d\'art contemporain de Barcelone, est une institution privée qui a pour principale activité la conservation et l\'exposition d\'œuvres de Joan Miró.', 'Fundació Miró.JPG', 'Fondation Joan-Miró', 30),
        // prettier-ignore
        p('Q941385', 'Vieille ville de Barcelone', 'neighborhood', ['photo', 'shopping'], 41.38083, 2.17306, 3, 'La Vieille ville (en catalan : Ciutat Vella) est l\'un des dix districts (district n° I) de la ville de Barcelone (Catalogne).', 'Barcellona ramblas 2004 09.jpg', 'Vieille ville de Barcelone', 30),
        // prettier-ignore
        p('Q908802', 'Église Sainte-Marie-de-la-Mer de Barcelone', 'church', ['monuments', 'history'], 41.38361, 2.18194, 2, 'La basilique Sainte-Marie-de-la-Mer (en catalan : Basílica Santa Maria del Mar, en espagnol : Basílica de Santa María del Mar) est une église de Barcelone en Catalogne, située dans le quartier de la Ribera.', 'Santa Maria del Mar, Barcelona 05.jpg', 'Basilique Sainte-Marie-de-la-Mer de Barcelone', 29),
        // prettier-ignore
        p('Q631075', 'Arc de triomphe', 'monument', ['monuments', 'history', 'photo'], 41.39111, 2.18056, 2, 'L\'Arc de triomphe de Barcelone (Arc de Triomf de Barcelona en catalan) a été construit par l\'architecte Josep Vilaseca i Casanovas (1848-1910), en tant que porte principale de l\'Exposition universelle de 1888 situé dans le parc de la Ciutadella.', 'Arc de Triomf Barcelona.jpg', 'Arc de triomphe (Barcelone)', 27),
        // prettier-ignore
        p('Q616238', 'Musée du FC Barcelone', 'museum', ['museums', 'history'], 41.38039, 2.12064, 2, 'Le musée FCBarcelona Président Nuñez est le musée du FC Barcelone. Il se trouve au Camp Nou et a été inauguré le 24 septembre 1984, sous la présidence de Josep Lluís Núñez.', 'Barcelona 274.JPG', 'Musée du FC Barcelone', 26),
        // prettier-ignore
        p('Q1067140', 'Musée d\'art contemporain de Barcelone', 'museum', ['museums', 'art'], 41.38311, 2.16679, 2, 'Le musée d\'Art contemporain de Barcelone (Museu d\'Art Contemporani de Barcelona), ou MACBA, est un musée consacré principalement à l\'exposition d\'œuvres réalisées pendant la seconde moitié du XXe siècle.', 'Barcelona - Museu d\'Art Contemporani de Barcelona (MACBA).jpg', 'Musée d\'Art contemporain de Barcelone', 25),
        // prettier-ignore
        p('Q220013', 'Jardin zoologique de Barcelone', 'zoo', ['funParks', 'family', 'nature'], 41.38788, 2.19119, 2, 'Le parc zoologique de Barcelone est un parc zoologique espagnol de Catalogne géré et administrée par la mairie de Barcelone, à travers la société anonyme Barcelona de Serveis Municipals) (B:SM).', 'Zoo de Barcelona.JPG', 'Parc zoologique de Barcelone', 24),
        // prettier-ignore
        p('Q301135', 'Parc de la Ciutadella', 'park', ['nature', 'family'], 41.38811, 2.18752, 2, 'Le parc de la Ciutadella est un parc situé dans le centre de Barcelone. Il fut construit sur les terrains laissés par une citadelle détruite en 1868 et qui lui donnent son nom pour l\'Exposition universelle de 1888.', 'Vista aèria Ciutadella 1960.jpg', 'Parc de la Ciutadella', 24),
        // prettier-ignore
        p('Q2288815', 'Colonne Christophe Colomb de Barcelone', 'monument', ['monuments', 'history', 'photo'], 41.3758, 2.17776, 2, 'La colonne Christophe Colomb est une colonne commémorative de Barcelone conçue par l\'architecte Gaietà Buïgas, élevée en 1888 en l’honneur de Christophe Colomb, sur la Rambla.', 'Monument a Colom 2.jpg', 'Colonne Christophe Colomb', 23),
        // prettier-ignore
        p('Q1373728', 'Observatoire Fabra', 'monument', ['monuments', 'history', 'photo'], 41.41841, 2.12405, 2, 'L\'Observatoire Fabra (catalan : Observatori Fabra) est un observatoire astronomique de Barcelone, en Catalogne, Espagne, situé à 415 mètres d\'altitude. Fondé en 1904, il est le quatrième plus ancien observatoire en activité dans le monde.', 'Observatori Fabra - Vista des del Tibidabo - 1.jpg', 'Observatoire Fabra', 22),
        // prettier-ignore
        p('Q2013874', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 41.37504, 2.14911, 2, 'La place d\'Espagne (en catalan : Plaça d\'Espanya) est une place publique du centre de Barcelone, située à la frontière des arrondissements de l\'Eixample et de Sants-Montjuïc. Elle est la porte d\'entrée, urbanistique et touristique, de la colline de Montjuïc.', 'Plaça d\'Espanya (Barcelona) 03.jpg', 'Place d\'Espagne (Barcelone)', 22),
        // prettier-ignore
        p('Q1200948', 'Aquarium de Barcelone', 'aquarium', ['funParks', 'family'], 41.37667, 2.18417, 2, 'L\'aquarium de Barcelone (en catalan : Aquàrium de Barcelona), situé dans le port Vell de Barcelone, est le principal et unique grand aquarium de la ville et de la Catalogne.', 'Queen Angelfish 14-05-2009 15-24-48.JPG', 'Aquarium de Barcelone', 20),
        // prettier-ignore
        p('Q791045', 'Avinguda Diagonal', 'neighborhood', ['photo', 'shopping'], 41.39639, 2.15806, 2, 'L’avenue Diagonale (nom officiel en catalan : avinguda Diagonal) est une avenue et l\'une des principales artères de Barcelone, Catalogne, en Espagne.', 'AvingudaDiagonal.jpg', 'Avenue Diagonale', 20),
        // prettier-ignore
        p('Q593202', 'Dona i ocell', 'monument', ['monuments', 'history', 'photo'], 41.37781, 2.14697, 2, 'La sculpture Femme et oiseau (en catalan : dona i ocell [ˈdɔ.nə j uˈseʎ]) est une œuvre de Joan Miró de 22 mètres de haut située dans le parc Joan-Miró de Barcelone. Réalisée en 1983, C\'est la dernière œuvre de grande dimension du maître.', 'Dona i Ocell.JPG', 'Femme et Oiseau', 20),
        // prettier-ignore
        p('Q3571337', 'Museu Historia de Barcelone', 'museum', ['museums', 'history'], 41.3839, 2.17769, 2, 'Le musée d\'Histoire de Barcelone (en catalan : Museu d\'Història de Barcelona ; en espagnol : Museo de Historia de Barcelona), également connu par son acronyme MUHBA, est un musée qui conserve, étudie, expose et transmet le patrimoine historique de la ville…', 'MUHBA- Façana.350002.JPG', 'Musée d\'Histoire de Barcelone', 20),
        // prettier-ignore
        p('Q1046405', 'Casa Calvet', 'monument', ['monuments', 'history', 'photo'], 41.39083, 2.17306, 2, 'La casa Calvet est un bâtiment construit à Barcelone par l\'architecte catalan Antoni Gaudí.', 'Gaudí Calvet edited.jpg', 'Casa Calvet', 19),
        // prettier-ignore
        p('Q1062480', 'Poble espanyol', 'monument', ['monuments', 'history', 'photo'], 41.36914, 2.14669, 2, 'Le Poble Espanyol (nom catalan) ou Pueblo Español (nom espagnol), dont le nom signifie « village espagnol », est un musée à l\'air libre situé sur la montagne de Montjuïc, dans la ville de Barcelone.', 'Porta del Poble Espanyol de Montjuïc - 20200818 181705.jpg', 'Poble espanyol', 19),
        // prettier-ignore
        p('Q2500125', 'Château de Montjuïc', 'monument', ['monuments', 'history', 'photo'], 41.36342, 2.16617, 2, 'Le château de Montjuïc est une ancienne forteresse militaire qui surplombe la ville de Barcelone depuis la montagne de Montjuïc à 176 mètres d\'altitude. Il est transformé en musée militaire après la guerre d\'Espagne par le dictateur Franco.', 'Κάστρο Μονζουίκ 3231 - 3233.jpg', 'Château de Montjuïc', 17),
        // prettier-ignore
        p('Q126453', 'Cimetière de Montjuïc', 'monument', ['monuments', 'history', 'photo'], 41.35213, 2.15363, 2, 'Le cimetière de Montjuïc (en catalan : Cementiri de Montjuïc), anciennement « cimetière du Sud-Ouest » et appelé populairement « nouveau cimetière », est un cimetière situé sur la colline de Montjuïc à Barcelone.', 'Montijuïc Cemetery.jpg', 'Cimetière de Montjuïc', 17),
        // prettier-ignore
        p('Q2293331', 'Église Notre-Dame-du-Pin de Barcelone', 'church', ['monuments', 'history'], 41.38222, 2.17389, 2, 'L\'église Notre-Dame-du-Pin est un édifice religieux catholique d\'architecture gothique datant du XVe siècle, située à Barcelone. Elle a reçu le titre de basilique mineure en 1925.', 'Basilique Ste Marie Pin Barcelone 6.jpg', 'Église Notre-Dame-du-Pin de Barcelone', 17),
        // prettier-ignore
        p('Q1321526', 'Monastère de Pedralbes', 'church', ['monuments', 'history'], 41.39556, 2.11222, 2, 'Le monastère royal de Sainte Marie de Pedralbes est un ensemble de bâtiments gothiques de Barcelone.', 'Monestir de Pedralbes. Aèria.jpg', 'Monastère de Pedralbes', 16),
        // prettier-ignore
        p('Q2890127', 'Musée du chocolat de Barcelone', 'museum', ['museums', 'history'], 41.38706, 2.18182, 2, 'Le Musée du chocolat de Barcelone (en catalan Museu de la Xocolata) se situe dans la ville de Barcelone en Catalogne (Espagne).', 'Museu de la Xocolata de Barcelona façana.JPG', 'Musée du chocolat de Barcelone', 16),
        // prettier-ignore
        p('Q1048705', 'Château des trois dragons', 'museum', ['museums', 'history'], 41.38807, 2.18339, 2, 'Le Château des Trois Dragons (en catalan, Castell dels Tres Dragons) est le nom populaire du bâtiment moderniste construit par Lluís Domènech i Montaner en 1887-1888 pour accueillir un café-restaurant pour l\'Exposition universelle de 1888.', 'Tres Dragons 2022.jpg', 'Château des Trois Dragons', 15),
        // prettier-ignore
        p('Q1286354', 'Musée maritime de Barcelone', 'museum', ['museums', 'history'], 41.37503, 2.17637, 2, 'Le musée maritime de Barcelone (MMB) (Museu Marítim de Barcelona) est situé dans le bâtiment des Drassanes, arsenaux royaux de Barcelone, destinés à la construction navale entre le XIIIe siècle et le XVIIIe siècle.', 'Drassanes barcelona.jpg', 'Musée maritime de Barcelone', 15),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('madrid');
    return {
      city: {
        key: 'madrid',
        name: 'Madrid',
        aliases: ['madrid'],
        center: { latitude: 40.4333, longitude: -3.6833 },
        heart: { latitude: 40.41694, longitude: -3.70361 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q164027', 'Bernabéu', 'monument', ['sport', 'monuments'], 40.45306, -3.68835, 4, 'Le stade Bernabéu (anciennement Stade Santiago Bernabéu) est un stade de football situé à Madrid, en Espagne. Inauguré le 14 décembre 1947 et propriété du Real Madrid, sa capacité est depuis 2024 de 83 186 places.', 'Estadio Santiago Bernabéu Madrid.jpg', 'Bernabéu', 79),
        // prettier-ignore
        p('Q160112', 'Musée du Prado', 'museum', ['museums', 'art'], 40.41389, -3.69222, 4, 'Le musée du Prado (en espagnol : Museo Nacional del Prado) à Madrid (Espagne) est l\'une des plus grandes et des plus importantes pinacothèques du monde.', 'Museo del Prado 2016 (25185969599).jpg', 'Musée du Prado', 78),
        // prettier-ignore
        p('Q460889', 'Musée national centre d\'art Reina Sofía', 'museum', ['museums', 'art'], 40.40857, -3.694, 3, 'Le musée national centre d\'art Reina Sofía (en espagnol, Museo Nacional Centro de Arte Reina Sofía, abrégé en MNCARS), appelé simplement le « Reina Sofia » est un musée national espagnol d’art moderne et contemporain situé à Madrid, qui couvre la période…', 'MNCARS 05.jpg', 'Musée national centre d\'art Reina Sofía', 46),
        // prettier-ignore
        p('Q171517', 'Palais royal de Madrid', 'monument', ['monuments', 'history', 'photo'], 40.41795, -3.71431, 3, 'Le palais royal de Madrid (Palacio Real de Madrid) est la résidence officielle du roi d\'Espagne. Les rois actuels n\'y résident pas, demeurant plutôt au palais de la Zarzuela. Le palais royal est utilisé pour des fonctions protocolaires.', 'Palacio Real de Madrid Julio 2016 (cropped).jpg', 'Palais royal de Madrid', 44),
        // prettier-ignore
        p('Q849711', 'Cathédrale de l\'Almudena', 'church', ['monuments', 'history'], 40.41556, -3.71444, 3, 'La cathédrale Sainte-Marie-Royale de l\'Almudena (en espagnol : catedral de Santa María la Real de la Almudena) est la toute récente cathédrale de Madrid, capitale du royaume d\'Espagne, construite face au palais royal au cours du XXe siècle.', 'Almudena 2022 - overview.jpg', 'Cathédrale de l\'Almudena', 43),
        // prettier-ignore
        p('Q176251', 'Musée Thyssen-Bornemisza', 'museum', ['museums', 'art'], 40.41604, -3.69493, 3, 'Le musée national Thyssen-Bornemisza est un musée d\'art ancien, moderne et contemporain situé à Madrid (Espagne).', 'Site of the Retiro and the Prado in Madrid 49 (29684554308).jpg', 'Musée Thyssen-Bornemisza', 37),
        // prettier-ignore
        p('Q1123493', 'Plaza Mayor de Madrid', 'monument', ['monuments', 'history', 'photo'], 40.41546, -3.70738, 3, 'La Plaza Mayor (en français, équivalent de « grand-place ») est une place de la ville de Madrid, en Espagne.', 'Madrid, Plaza Mayor, 2016, (02).jpg', 'Plaza Mayor de Madrid', 37),
        // prettier-ignore
        p('Q1131807', 'Parc du Retiro', 'park', ['nature', 'family'], 40.415, -3.68389, 3, 'Le parc du Retiro est un grand parc de 125 hectares et plus de 15 000 arbres situé à Madrid. Il fut créé entre 1630 et 1640.', 'June Parc Retiro Madrid - Mythos Spain Photography 2014 - panoramio (8).jpg', 'Parc du Retiro', 33),
        // prettier-ignore
        p('Q427163', 'Puerta del Sol', 'monument', ['monuments', 'history', 'photo'], 40.41694, -3.70361, 3, 'La Puerta del Sol (littéralement « porte du Soleil » en espagnol) est l\'une des places les plus connues et les plus animées de Madrid, en Espagne.', 'Puerta del Sol (Madrid) 10.jpg', 'Puerta del Sol (Madrid)', 33),
        // prettier-ignore
        p('Q1352282', 'Musée archéologique national de Madrid', 'museum', ['museums', 'history'], 40.42365, -3.68942, 3, 'Le musée archéologique national (museo arqueológico nacional) d\'Espagne est situé à Madrid, dans le palais de la bibliothèque et des musées nationaux, à côté de la place Colomb, partageant ses locaux avec la Bibliothèque nationale d\'Espagne.', 'Museo Arqueológico Nacional (35039235760).jpg', 'Musée archéologique national de Madrid', 32),
        // prettier-ignore
        p('Q1367970', 'Palais de la Moncloa', 'monument', ['monuments', 'history', 'photo'], 40.44361, -3.73694, 3, 'Le palais de la Moncloa (en espagnol : Palacio de la Moncloa) est une résidence d\'État située à Madrid, en Espagne. Il constitue la résidence officielle du président du gouvernement depuis 1977.', 'Fachada Moncloa.png', 'Palais de la Moncloa', 30),
        // prettier-ignore
        p('Q1140249', 'Temple d\'Amon', 'monument', ['monuments', 'history', 'photo'], 40.42405, -3.71778, 2, 'Le temple d\'Amon, situé à l\'origine à Debod, aussi connu comme le temple de Debod, est un temple nubien de l\'Égypte antique, datant du IIe siècle avant notre ère, dédié au dieu égyptien Amon.', 'Templo de Debod Madrid.JPG', 'Temple d\'Amon (Debod)', 29),
        // prettier-ignore
        p('Q756621', 'Las Ventas', 'monument', ['monuments', 'history', 'photo'], 40.43208, -3.66328, 2, 'Les arènes de las Ventas (Plaza de toros Monumental de Las Ventas, en espagnol, souvent abrégé en Las Ventas ou La Monumental) sont les arènes principales de la ville de Madrid en Espagne.', 'Plaza de Toros de Las Ventas (Madrid) 04.jpg', 'Las Ventas', 28),
        // prettier-ignore
        p('Q1322403', 'Académie royale des beaux-arts Saint-Ferdinand', 'museum', ['museums', 'art'], 40.4178, -3.7007, 2, 'L\'Académie royale des beaux-arts Saint-Ferdinand ou Académie royale des beaux-arts de San Fernando (en espagnol : Real Academia de Bellas Artes de San Fernando) est un organisme culturel, membre de l\'Institut d\'Espagne, dont le siège se situe à Madrid.', 'Palacio de Goyeneche - Real Academia de Bellas Artes de San Fernando.jpg', 'Académie royale des beaux-arts Saint-Ferdinand', 27),
        // prettier-ignore
        p('Q1326261', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 40.42339, -3.71223, 2, 'La place d\'Espagne (en espagnol : Plaza de España) est une place située dans le centre de Madrid, en Espagne, entre la Gran Vía et la rue de la Princesse.', 'Plaza de España de Madrid - 02.jpg', 'Place d\'Espagne (Madrid)', 27),
        // prettier-ignore
        p('Q1141262', 'Puerta de Europa', 'monument', ['monuments', 'history', 'photo'], 40.46639, -3.68778, 2, 'La porte de l\'Europe (en espagnol : Puerta de Europa), également connue sous le nom de « tours KIO », est un ensemble de deux immeubles de bureaux situés à Madrid, capitale de l\'Espagne.', 'Castellana300308.JPG', 'Porte de l\'Europe (Madrid)', 25),
        // prettier-ignore
        p('Q1537446', 'Place de Cibeles', 'monument', ['monuments', 'history', 'photo'], 40.41917, -3.69306, 2, 'La place de Cybèle (en espagnol : plaza de Cibeles) est une place publique de Madrid, en Espagne.', 'Cibeles desde el Ayuntamiento (Madrid) (14203354114).jpg', 'Place de Cybèle', 24),
        // prettier-ignore
        p('Q1140634', 'Porte de Alcalá', 'monument', ['monuments', 'history', 'photo'], 40.42002, -3.68873, 2, 'La porte d\'Alcalá (en espagnol : Puerta de Alcalá) est un des monuments de la ville de Madrid, en Espagne. Elle est l\'une des cinq anciennes portes qui donnaient accès à la ville,', '2026. La Puerta de Alcalá (Madrid). España. Spain.jpg', 'Porte d\'Alcalá', 24),
        // prettier-ignore
        p('Q1592523', 'Musée Sorolla', 'museum', ['museums', 'art'], 40.4354, -3.69254, 2, 'Le musée Sorolla est un musée espagnol, situé à Madrid, dans la dernière maison habitée par le peintre Joaquín Sorolla. Il a été fondé par Clotilde García del Castillo, épouse de l\'artiste, et abrite une collection des tableaux de ce dernier.', 'Museo Sorolla (Madrid) 07.jpg', 'Musée Sorolla', 22),
        // prettier-ignore
        p('Q1046524', 'Casa de Campo', 'park', ['nature', 'family'], 40.42291, -3.75595, 2, 'La Casa de Campo est un jardin historique et le principal parc public de Madrid, en Espagne. Ancienne réserve de chasse pour la royauté, il s\'étend sur 1 722 hectares dans l\'ouest de la ville.', 'Casa de Campo Lago y vista.jpg', 'Casa de Campo', 20),
        // prettier-ignore
        p('Q970525', 'Place Colomb', 'monument', ['monuments', 'history', 'photo'], 40.42493, -3.68944, 2, 'La place Colomb (en espagnol : Plaza de Colón) est l\'une des places centrales de Madrid, en Espagne. Elle porte le nom de Christophe Colomb.', 'Plaza de Colón (Madrid) 06.jpg', 'Place Colomb (Madrid)', 20),
        // prettier-ignore
        p('Q2568412', 'Musée de l\'Amérique', 'museum', ['museums', 'art'], 40.43813, -3.72207, 2, 'Le musée de l\'Amérique (Museo de América en espagnol) est un musée national situé à Madrid, en Espagne, et dépendant du ministère de la Culture.', 'Museo de América de Madrid - 01.jpg', 'Musée de l\'Amérique', 19),
        // prettier-ignore
        p('Q1473674', 'Boulevard Castellana', 'neighborhood', ['photo', 'shopping'], 40.44389, -3.69139, 2, 'Le Paseo de la Castellana est l\'une des plus grandes et célèbres artères de Madrid.', 'Vista de Madrid - Salamanca 01.jpg', 'Paseo de la Castellana', 18),
        // prettier-ignore
        p('Q2268271', 'Monastère des Déchaussées royales', 'church', ['monuments', 'history'], 40.41827, -3.70619, 2, 'Le monastère des Déchaussées royales (en espagnol monasterio de las Descalzas Reales) est un monument de Madrid.', 'Monasterio de las Descalzas Reales (Madrid) 07.jpg', 'Monastère des Déchaussées royales', 16),
        // prettier-ignore
        p('Q9054619', 'Palais des Cortes', 'monument', ['monuments', 'history', 'photo'], 40.4164, -3.69654, 2, 'Le palais des Cortès (en espagnol : Palacio de las Cortes) est le nom du bâtiment qui abrite le Congrès des députés (Congreso de los Diputados), l\'une des deux chambres des Cortes Generales, le parlement espagnol.', 'Congreso de los Diputados (España) 17.jpg', 'Palais des Cortès', 16),
        // prettier-ignore
        p('Q2473884', 'Basilique Saint-François-le-Grand', 'church', ['monuments', 'history'], 40.41048, -3.71439, 2, 'La basilique royale Saint-François-le-Grand (en espagnol : Real Basílica de San Francisco el Grande) est une basilique catholique située à Madrid, en Espagne.', 'Madrid Real Basílica de San Francisco el Grande 16-03-2010 16-35-14.JPG', 'Basilique Saint-François-le-Grand de Madrid', 15),
        // prettier-ignore
        p('Q2193218', 'Place de l\'Orient', 'monument', ['monuments', 'history', 'photo'], 40.41806, -3.71222, 2, 'La place de l\'Orient (en espagnol : plaza de Oriente) est une place publique de Madrid, en Espagne.', 'Madrid - Royal Palace of Madrid - 20171027160239.jpg', 'Place de l\'Orient', 15),
        // prettier-ignore
        p('Q2369398', 'Parc de l\'Ouest', 'park', ['nature', 'family'], 40.42833, -3.72417, 2, 'Le parc de l\'Ouest est un parc de Madrid (Espagne) situé entre la route de La Corogne, la Cité universitaire et le quartier de Moncloa.', 'Madrid - parque del Oeste.jpg', 'Parc de l\'Ouest (Madrid)', 14),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('amsterdam');
    return {
      city: {
        key: 'amsterdam',
        name: 'Amsterdam',
        aliases: ['amsterdam'],
        center: { latitude: 52.3667, longitude: 4.8833 },
        timezone: 'Europe/Amsterdam',
      },
      places: [
        // prettier-ignore
        p('Q924335', 'Stedelijk Museum Amsterdam', 'museum', ['museums', 'art'], 52.35778, 4.87972, 3, 'Le Stedelijk Museum Amsterdam (ou Het Stedelijk) est une fondation d\'art moderne et d\'art contemporain de la capitale néerlandaise Amsterdam. Il est situé près du Rijksmuseum, du musée Van Gogh et du Concertgebouw, dans le quartier d\'Amsterdam Oud-Zuid.', 'De nieuwe vleugel van het Stedelijk Museum Amsterdam.jpg', 'Stedelijk Museum Amsterdam', 39),
        // prettier-ignore
        p('Q1056152', 'Palais royal d\'Amsterdam', 'monument', ['monuments', 'history', 'photo'], 52.37317, 4.89136, 3, 'Le palais royal d\'Amsterdam (Koninklijk Paleis te Amsterdam) est un palais royal qui se trouve à Amsterdam, la capitale des Pays-Bas, sur le Dam, la principale place de la ville.', 'Palacio Real, Ámsterdam, Países Bajos, 2016-05-30, DD 07-09 HDR.jpg', 'Palais royal d\'Amsterdam', 36),
        // prettier-ignore
        p('Q839050', 'Place du Dam', 'monument', ['monuments', 'history', 'photo'], 52.37306, 4.89278, 3, 'La place du Dam, en abrégé le Dam (De Dam en néerlandais), est la principale place de la capitale néerlandaise Amsterdam. Ses remarquables bâtiments en font l\'un des endroits les plus connus et importants de la ville.', 'Amsterdam - Dak van de Stad (14).jpg', 'Place du Dam', 48),
        // prettier-ignore
        p('Q713124', 'Artis', 'zoo', ['funParks', 'family', 'nature'], 52.36611, 4.91667, 2, 'Artis, abréviation de Natura Artis Magistra (du latin signifiant « la nature nous enseigne les arts »), est le plus vieux zoo des Pays-Bas. Il abrite 700 espèces et possède un aquarium important.', 'NL-Artis-ingang.jpg', 'Artis', 29),
        // prettier-ignore
        p('Q1131589', 'Wereldmuseum Amsterdam', 'museum', ['museums', 'history'], 52.3625, 4.92111, 2, 'Le Wereldmuseum Amsterdam en français : « Musée du Monde Amsterdam » est un musée ethnographique situé dans l\'arrondissement d\'Amsterdam-Oost, à Amsterdam aux Pays-Bas.', 'Wereldmuseum Amsterdam (2025).jpg', 'Wereldmuseum Amsterdam', 29),
        // prettier-ignore
        p('Q277316', 'Musée de la maison de Rembrandt', 'museum', ['museums', 'art'], 52.36944, 4.90139, 2, 'Le musée de la maison de Rembrandt (Museum het Rembrandthuis) est une maison située sur la Jodenbreestraat, à Amsterdam, dans laquelle vécut Rembrandt de 1639 à 1656.', 'Rembrandshuis.jpg', 'Musée de la maison de Rembrandt', 27),
        // prettier-ignore
        p('Q1130722', 'Westerkerk', 'church', ['monuments', 'history'], 52.3745, 4.8839, 2, 'La Westerkerk (en néerlandais : « église de l\'Ouest ») est une église protestante néerlandaise située à Amsterdam, dans le district de Centrum. Bâtie entre le Prinsengracht et Keizersgracht, elle est l\'un des points de repère les plus connus du Grachtengordel.', 'Amsterdam (NL), Westerkerk -- 2015 -- 7186.jpg', 'Westerkerk (Amsterdam)', 27),
        // prettier-ignore
        p('Q1419675', 'Nieuwe Kerk', 'church', ['monuments', 'history'], 52.37389, 4.89194, 2, 'La Nouvelle église d\'Amsterdam (en néerlandais : Nieuwe Kerk van Amsterdam) est une église d\'Amsterdam de style gothique dont la construction commence en 1408.', 'Iglesia Nueva, Ámsterdam, Países Bajos, 2016-05-30, DD 10-12 HDR.jpg', 'Nieuwe Kerk d\'Amsterdam', 24),
        // prettier-ignore
        p('Q1422000', 'NEMO', 'museum', ['museums', 'history'], 52.37411, 4.91239, 2, 'NEMO est depuis l\'année 2000 le nom du musée scientifique d\'Amsterdam. Visité par environ 545 000 personnes en 2013, il est construit sur les fondations du IJ-tunnel et situé sur le Oosterdok (en français, le dock de l\'est).', 'NEMO (Amsterdam).jpg', 'NEMO (Amsterdam)', 23),
        // prettier-ignore
        p('Q639321', 'Place du Musée', 'monument', ['monuments', 'history', 'photo'], 52.35761, 4.88162, 2, 'La Museumplein, en français la place du Musée, est l\'une des principales places de la ville d\'Amsterdam, capitale des Pays-Bas. Elle est située dans le Museumkwartier qui fait partie de l\'arrondissement Zuid, au sud de la limite avec le centre-ville.', 'Dsc 0200 1 Jpg (151469793).jpeg', 'Museumplein', 22),
        // prettier-ignore
        p('Q1344400', 'Magere Brug', 'monument', ['monuments', 'history', 'photo'], 52.36359, 4.90236, 2, 'Le Magere Brug (Pont Maigre en Français) est un pont sur l\'Amstel au centre d\'Amsterdam aux Pays-Bas. Il relie les deux rives de la rivière à hauteur de la Kerkstraat, entre le Keizersgracht et le Prinsengracht.', 'Magere Brug.jpg', 'Magere Brug', 21),
        // prettier-ignore
        p('Q623558', 'Vieille église d\'Amsterdam', 'church', ['monuments', 'history'], 52.37417, 4.89806, 2, 'L\'Oude Kerk (en français « Vieille Église ») est une église d\'Amsterdam dont la construction a débuté en 1300. Elle est la plus ancienne église de la ville.', 'Amsterdam-508-Oude Kerk-2010-gje.jpg', 'Oude Kerk d\'Amsterdam', 21),
        // prettier-ignore
        p('Q1350009', 'H\'Art Museum', 'museum', ['museums', 'art'], 52.365, 4.9025, 2, 'L’Hermitage Amsterdam est une dépendance du musée de l\'Ermitage de Saint-Pétersbourg à Amsterdam. La dépendance est située à l\'Amstelhof. Le musée a été ouvert partiellement en 2004 et complètement le 19 juin 2009.', 'Hermitage Amsterdam - Ingang.JPG', 'Musée H\'ART', 19),
        // prettier-ignore
        p('Q1820897', 'Musée d\'Amsterdam', 'museum', ['museums', 'history'], 52.37028, 4.89083, 2, 'Le musée d\'Amsterdam (en néerlandais : Amsterdam Museum, appelé jusqu\'en 2011 Amsterdams Historisch Museum, « musée historique d\'Amsterdam ») est le musée historique de la ville néerlandaise d\'Amsterdam.', 'Amsterdams Historisch Museum.jpg', 'Musée d\'Amsterdam', 19),
        // prettier-ignore
        p('Q1853707', 'Synagogue portugaise d\'Amsterdam', 'church', ['monuments', 'history'], 52.3675, 4.90528, 2, 'La Synagogue portugaise, également connue sous les noms d\'Esnoga (en judéo-espagnol אסנוגה) ou de Snoge, est une synagogue séfarade du XVIIe siècle, située à Amsterdam aux Pays-Bas. Elle est située sur le Mr.', 'EsnogaAmsterdam.jpg', 'Synagogue portugaise d\'Amsterdam', 18),
        // prettier-ignore
        p('Q1576733', 'Jardin botanique d\'Amsterdam', 'park', ['nature', 'family'], 52.36697, 4.90844, 2, 'Le Jardin botanique d\'Amsterdam ou l\'Hortus Botanicus Amsterdam a été fondé à Amsterdam aux Pays-Bas en 1638. Il contient plus de six mille arbres et plantes, tropicales et indigènes.', 'Hortus Botanicus (17527952245).jpg', 'Jardin botanique d\'Amsterdam', 17),
        // prettier-ignore
        p('Q702726', 'Musée historique juif', 'museum', ['museums', 'history'], 52.3673, 4.90384, 2, 'Le musée historique juif (Joods Historisch Museum en néerlandais) est un musée de la ville d\'Amsterdam consacré à l\'histoire, la culture et la religion du peuple juif à la fois aux Pays-Bas et dans le reste du monde.', 'Mikwe1.jpg', 'Musée historique juif', 16),
        // prettier-ignore
        p('Q1616123', 'Nederlands Scheepvaartmuseum', 'museum', ['museums', 'history'], 52.37139, 4.91472, 2, 'Le Scheepvaartmuseum ou Nederlands Scheepvaartmuseum Amsterdam (en français, musée maritime des Pays-Bas) est le plus grand musée au monde consacré à la navigation.', 'Nederlands Scheepvaartmuseum 2024.jpg', 'Nederlands Scheepvaartmuseum', 16),
        // prettier-ignore
        p('Q1568693', 'Nieuwmarkt', 'monument', ['monuments', 'history', 'photo'], 52.37257, 4.9005, 2, 'Le Nieuwmarkt (« Nouveau Marché » en néerlandais) est une place principale de la ville d\'Amsterdam située dans l\'arrondissement dit Centrum.', 'Amsterdam(iget) (15872111880).jpg', 'Nieuwmarkt', 15),
        // prettier-ignore
        p('Q1579642', 'Place Rembrandt', 'monument', ['monuments', 'history', 'photo'], 52.36602, 4.89664, 2, 'La Rembrandtplein, également connue en français en tant que place Rembrandt, est une place de la capitale néerlandaise Amsterdam, située dans l\'arrondissement Centrum, dans le prolongement de la Reguliersbreestraat et de l\'Amstelstraat (menant au…', 'NieuwRembrandtplein.JPG', 'Rembrandtplein', 15),
        // prettier-ignore
        p('Q1350750', 'Église Saint-Nicolas d\'Amsterdam', 'church', ['monuments', 'history'], 52.37653, 4.90111, 2, 'La basilique Saint-Nicolas (en néerlandais : Basiliek van de Heilige Nicolaas) est une basilique mineure catholique du centre-ville d\'Amsterdam aux Pays-Bas, située en vis-à-vis de la gare centrale d\'Amsterdam.', 'Amsterdam St Nicolaaskerk 1900.jpg', 'Basilique Saint-Nicolas d\'Amsterdam', 15),
        // prettier-ignore
        p('Q3329876', 'Musée de l\'érotisme', 'museum', ['museums', 'history'], 52.37658, 4.89728, 2, 'Amsterdam est la seule ville au monde à avoir deux musées de l\'érotisme, le plus grand étant celui sur le Damrak, l\'autre se trouvant dans le Red light district.', 'Sexmuseum Amsterdam 01.jpg', 'Musée de l\'érotisme (Amsterdam)', 14),
        // prettier-ignore
        p('Q493160', 'Ons\' Lieve Heer op Solder', 'church', ['monuments', 'history'], 52.37508, 4.89936, 2, 'Ons\' Lieve Heer op Solder (en français : Notre-Seigneur au grenier) est une église située dans des maisons particulières du XVIIe siècle situées au centre d\'Amsterdam, sur Oudezijds Voorburgwal.', 'Amsterdam - Museum Ons\' Lieve Heer op Solder - hidden church.JPG', 'Ons\' Lieve Heer op Solder', 14),
        // prettier-ignore
        p('Q1409805', 'Leidseplein', 'monument', ['monuments', 'history', 'photo'], 52.36413, 4.88297, 2, 'La Leidseplein (« Place de Leyde » en néerlandais) est l\'une des places principales de la capitale néerlandaise Amsterdam, située au sud-ouest du centre-ville et au nord-ouest du Rijksmuseum, dans l\'arrondissement Centre.', 'Leidseplein Amsterdam3.jpg', 'Leidseplein', 13),
        // prettier-ignore
        p('Q683180', 'Muntplein', 'monument', ['monuments', 'history', 'photo'], 52.36694, 4.89333, 2, 'La Muntplein, également connue en français en tant que place de la Monnaie, est une métonymie désignant le pont enjambant le Singel, à l\'endroit où il prend naissance comme prolongement de l\'Amstel, en tant que place, dans la capitale néerlandaise Amsterdam.', 'Munttoren (Amsterdam).JPG', 'Muntplein (Amsterdam)', 13),
        // prettier-ignore
        p('Q2301532', 'Waterlooplein', 'monument', ['monuments', 'history', 'photo'], 52.36833, 4.90167, 2, 'La Waterlooplein (« Place Waterloo » en néerlandais) est l\'une des places principales de la capitale néerlandaise Amsterdam, située dans l\'arrondissement Centre, non loin des quais de la rive droite de l\'Amstel et du Blauwbrug, vers lesquels elle mène…', 'Amsterdam - Waterlooplein - Waterlooplein Market.jpg', 'Waterlooplein', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('istanbul');
    return {
      city: {
        key: 'istanbul',
        name: 'Istanbul',
        aliases: ['istanbul'],
        center: { latitude: 41.0122, longitude: 28.976 },
        timezone: 'Europe/Istanbul',
      },
      places: [
        // prettier-ignore
        p('Q80541', 'Mosquée bleue', 'church', ['monuments', 'history'], 41.00539, 28.97682, 4, 'La Mosquée bleue ou la mosquée du sultan Ahmet (en turc : Sultan Ahmet Camii ou Sultanahmet Camii) est l\'une des mosquées historiques d\'Istanbul.', 'Exterior of Sultan Ahmed I Mosque in Istanbul, Turkey 002.jpg', 'Mosquée bleue', 87),
        // prettier-ignore
        p('Q170495', 'Palais de Topkapı', 'monument', ['monuments', 'history', 'photo'], 41.013, 28.984, 4, 'Le palais de Topkapı ou Topkapi (en turc : Topkapı Sarayı [top.kɑ.\'pɯ sɑ.ɾɑ.\'jɯ], en turc ottoman : طوپقپو سرايى) est un palais d\'Istanbul, en Turquie. De 1465 à 1853, il est la résidence de ville, principale et officielle, du sultan ottoman.', 'Topkapi Palace Seen From Harem.JPG', 'Palais de Topkapı', 78),
        // prettier-ignore
        p('Q81492', 'Nouveau complexe sportif Ali-Sami-Yen', 'monument', ['sport', 'monuments'], 41.10339, 28.991, 4, 'Le Rams Park est un stade de football situé dans le district de Sarıyer à Istanbul, en Turquie. L\'édifice est le domicile du Galatasaray SK en remplacement de son ancien stade Ali Sami Yen, qui était jugé trop petit pour un club de cette envergure.', 'Galatasaray Arena North-West Corner.jpg', 'Nouveau complexe sportif Ali-Sami-Yen', 70),
        // prettier-ignore
        p('Q178643', 'Mosquée Süleymaniye', 'church', ['monuments', 'history'], 41.01611, 28.96389, 4, 'La mosquée Süleymaniye ou mosquée de Soliman (en turc Süleymaniye Camii) est une mosquée impériale ottomane d\'Istanbul, conçue par l\'architecte Sinan pour le sultan Soliman le Magnifique et construite de 1550 à 1557.', 'SüleymaniyeMosqueIstanbul (cropped).jpg', 'Mosquée de Soliman', 67),
        // prettier-ignore
        p('Q4484', 'Pont du Bosphore', 'monument', ['monuments', 'history', 'photo'], 41.04556, 29.03403, 4, 'Le pont du Bosphore (en turc Boğaziçi Köprüsü), aussi appelé premier pont du Bosphore, et depuis le 25 juillet 2016 pont des Martyrs du 15-Juillet (en turc 15. Temmuz Şehitler Köprüsü), est l\'un des trois ponts suspendus d\'Istanbul, en Turquie.', 'Bosphorus Bridge1.JPG', 'Pont des Martyrs du 15-Juillet', 57),
        // prettier-ignore
        p('Q91274', 'Tour de Galata', 'monument', ['monuments', 'history', 'photo'], 41.02563, 28.97415, 4, 'La tour de Galata (en turc : Galata Kulesi) est une construction médiévale située à Istanbul dans le quartier de Galata en Turquie. La tour donne ainsi une vue sur Istanbul et comporte également un musée.', 'Istanbul asv2020-02 img48 Galata Tower.jpg', 'Tour de Galata', 57),
        // prettier-ignore
        p('Q274141', 'Palais de Dolmabahçe', 'monument', ['monuments', 'history', 'photo'], 41.03944, 29.00167, 3, 'Le palais de Dolmabahçe situé à Istanbul, en Turquie, sur le côté européen du Bosphore, a été la résidence du sultan de 1853 à 1922, à l\'exception d’une vingtaine d’années, entre 1889 et 1909, où fut utilisé le palais de Yıldız.', 'Palacio de Dolmabahçe, Estambul, Turquía, 2024-09-29, DD 24.jpg', 'Palais de Dolmabahçe', 53),
        // prettier-ignore
        p('Q736072', 'Place Taksim', 'monument', ['monuments', 'history', 'photo'], 41.03694, 28.98583, 3, 'La place Taksim (en turc : Taksim Meydanı) est une vaste place publique d\'Istanbul en Turquie. Par extension, Taksim désigne le quartier moderne qui s\'étend aux alentours, sur la rive occidentale (européenne) de la ville.', 'Istanbul Taksim.png', 'Place Taksim', 50),
        // prettier-ignore
        p('Q505954', 'Grand bazar d\'Istanbul', 'market', ['markets', 'localFood'], 41.01058, 28.96793, 3, 'Le Grand bazar d\'Istanbul (en turc : Kapalıçarşı, littéralement « marché couvert ») est un marché couvert situé dans le quartier d\'Eminönü dans le district de Fatih à Istanbul. Il est l\'un des plus grands et des plus anciens marchés du monde, ouvert en 1455.', 'Ворота Beyazıt .jpg', 'Grand bazar d\'Istanbul', 46),
        // prettier-ignore
        p('Q849489', 'Saint-Sauveur-in-Chora', 'church', ['monuments', 'history'], 41.03111, 28.93917, 3, 'Saint-Sauveur-in-Chora (turc : Kariye Müzesi, Kariye Kilisesi ou Kariye Camii soit « musée de la Chora », « église de la Chora » ou « mosquée de la Chora ») est un des plus beaux exemples d\'église byzantine.', 'Chora Church 2024.jpg', 'Saint-Sauveur-in-Chora', 44),
        // prettier-ignore
        p('Q848397', 'Tour de Léandre', 'monument', ['monuments', 'history', 'photo'], 41.02111, 29.00417, 3, 'La tour de Léandre (Leandros) ou tour de la jeune fille (en turc Kız Kulesi), est bâtie sur une petite île du détroit du Bosphore, au large du quartier d\'Üsküdar, à Istanbul.', 'Istanbul asv2020-02 img53 Maiden\'s Tower.jpg', 'Tour de Léandre', 43),
        // prettier-ignore
        p('Q644677', 'Mosquée Şehzade Mehmet', 'church', ['monuments', 'history'], 41.01379, 28.95717, 3, 'La mosquée Şehzade (Şehzade Camii, en turc) ou mosquée du prince Mehmet est une mosquée impériale ottomane, située dans le quartier Şehzadebaşı (entre Beyazıt et Zeyrek, municipalité de Fatih) sur la troisième colline d\'Istanbul en Turquie.', 'Princova mešita.jpg', 'Mosquée Şehzade Mehmet', 42),
        // prettier-ignore
        p('Q369967', 'Pont Fatih Sultan Mehmet', 'monument', ['monuments', 'history', 'photo'], 41.09111, 29.06139, 3, 'Le pont Fatih Sultan Mehmet, aussi appelé second pont du Bosphore (turc : Fatih Sultan Mehmet Köprüsü ou FSM Köprüsü ou 2. Boğaziçi Köprüsü), est un pont suspendu qui relie les continents européen et asiatique sur le détroit du Bosphore à Istanbul, en Turquie.', 'Fatih Sultan Mehmet Bridge1.JPG', 'Pont Fatih Sultan Mehmet', 42),
        // prettier-ignore
        p('Q911720', 'Mosquée neuve', 'church', ['monuments', 'history'], 41.01687, 28.97214, 3, 'La mosquée neuve ou mosquée Nouvelle (turc : Yeni Cami ou Valide Sultan Camii) est une mosquée impériale ottomane située dans le quartier d\'Eminönü à Istanbul, en Turquie.', 'Mezquita Nueva, Estambul, Turquía, 2024-09-29, DD 39-41 HDR.jpg', 'Mosquée neuve', 40),
        // prettier-ignore
        p('Q216511', 'Citerne Basilique', 'monument', ['monuments', 'history', 'photo'], 41.0084, 28.97792, 3, 'La Citerne Basilique, aussi connue sous le nom turc Yerebatan Sarnıcı (« la citerne enfouie sous terre »), est une gigantesque citerne souterraine de Constantinople, la capitale de l\'Empire byzantin, dont elle est l\'un des monuments les plus spectaculaires…', 'Cisterna Basílica, Estambul, Turquía, 2024-09-28, DD 58-60 HDR.jpg', 'Citerne Basilique (Yerebatan Sarnıcı)', 39),
        // prettier-ignore
        p('Q756189', 'Mosquée Fatih', 'church', ['monuments', 'history'], 41.01972, 28.94972, 3, 'La Mosquée Fatih (en turc : Fatih Camii) ou Mosquée du Conquérant est une mosquée impériale ottomane située dans le district de Fatih (district) en Turquie.', 'FatihMosque.jpg', 'Mosquée Fatih', 39),
        // prettier-ignore
        p('Q81523', 'Pont de Galata', 'monument', ['monuments', 'history', 'photo'], 41.02, 28.97306, 3, 'Le pont de Galata (en turc : Galata Köprüsü) est un pont d\'Istanbul en Turquie. Il enjambe la Corne d\'Or.', 'Galata Bridge From Tower.JPG', 'Pont de Galata', 38),
        // prettier-ignore
        p('Q636978', 'Musée archéologique d\'Istanbul', 'museum', ['museums', 'history'], 41.01167, 28.98139, 3, 'Le musée archéologique d\'Istanbul (en turc, İstanbul Arkeoloji Müzesi) est un musée archéologique situé dans le district d\'Eminönü à Istanbul, en Turquie, près du parc Gülhane, dans la première cour du palais de Topkapı.', 'Istanbularcheology.jpg', 'Musée archéologique d\'Istanbul', 36),
        // prettier-ignore
        p('Q911734', 'Palais de Yıldız', 'monument', ['monuments', 'history', 'photo'], 41.0494, 29.0111, 3, 'Le palais de Yıldız est un ensemble de constructions d\'époque ottomane, notamment des pavillons et autres villas, situé à Istanbul en Turquie.', 'İstanbul 5716.jpg', 'Palais de Yıldız', 34),
        // prettier-ignore
        p('Q90801', 'Rumeli Hisarı', 'monument', ['monuments', 'history', 'photo'], 41.08472, 29.05611, 3, 'Rumeli Hisarı est une forteresse située au nord du quartier de Bebek à Istanbul, en Turquie. Elle a donné le nom au quartier qui l\'entoure sur une colline de la partie rouméliote du Bosphore.', 'Twierdza Rumeli Istambuł RB1.jpg', 'Rumeli Hisarı', 34),
        // prettier-ignore
        p('Q952924', 'Aqueduc de Valens', 'monument', ['monuments', 'history', 'photo'], 41.01603, 28.95548, 3, 'L’aqueduc de Valens est un aqueduc romain, principale source d’approvisionnement en eau de Constantinople (aujourd’hui Istanbul en Turquie).', 'Unkapanı -İstanbul - panoramio.jpg', 'Aqueduc de Valens', 33),
        // prettier-ignore
        p('Q668641', 'Bazar aux épices', 'market', ['markets', 'localFood'], 41.01639, 28.97056, 3, 'Le Bazar aux épices ou Marché aux épices, appelé également Marché égyptien (en turc : Mısır Çarşısı) est un marché couvert situé dans le quartier d\'Eminönü dans le district de Fatih à Istanbul. Après le Grand Bazar, c\'est le deuxième marché couvert d\'Istanbul.', 'Spice Bazaar Istanbul Feb 2020, img 2.jpg', 'Bazar aux épices', 55),
        // prettier-ignore
        p('Q794349', 'Palais de Beylerbeyi', 'monument', ['monuments', 'history', 'photo'], 41.0426, 29.0399, 3, 'Le palais de Beylerbeyi (en turc : Beylerbeyi Sarayı) est un palais situé dans le quartier de Beylerbeyi, au nord du pont du Bosphore, sur la rive asiatique d\'Istanbul en Turquie.', 'Bosfor B17-35.jpg', 'Palais de Beylerbeyi', 33),
        // prettier-ignore
        p('Q81650', 'Anadolu Hisarı', 'museum', ['museums', 'history'], 41.08214, 29.06703, 3, 'Anadolu Hisarı (Château de l\'Anatolie) est une forteresse située à Istanbul, Turquie sur le côté asiatique du Bosphore, qui donne son nom au quartier autour de lui.', 'Anadolu Hisarı in 2024 (cropped).jpg', 'Anadolu Hisarı', 32),
        // prettier-ignore
        p('Q525939', 'Musée des Arts turcs et islamiques', 'museum', ['museums', 'history'], 41.00628, 28.97456, 2, 'Le Musée des Arts turcs et islamiques (en turc : Türk ve İslam Eserleri Müzesi) est un musée situé sur la place Sultanahmet dans le district de Fatih d\'Istanbul, en Turquie. Fondé en 1914, il a été le premier musée d\'art islamique de l\'Empire ottoman.', 'Turkish and Islamic Arts Museum 01.jpg', 'Musée des Arts turcs et islamiques', 28),
        // prettier-ignore
        p('Q15961492', 'Musée de l\'innocence', 'museum', ['museums', 'history'], 41.03093, 28.97982, 2, 'Le Musée de l\'Innocence (en turc : Masumiyet Müzesi) est un musée situé dans le quartier Çukurcuma du quartier de Beyoğlu à Istanbul, en Turquie.', 'The Museum of Innocence.jpg', 'Musée de l\'innocence (musée)', 26),
        // prettier-ignore
        p('Q1560106', 'Parc Gülhane', 'park', ['nature', 'family'], 41.01222, 28.98, 2, 'Le parc Gülhane (en turc : Gülhane parkı, « parc de la roseraie » en français) est un parc urbain historique du district d\'Eminönü d\'Istanbul, en Turquie. Il est situé sur les terres et en lisière du palais de Topkapı.', 'Topkapi2.JPG', 'Parc Gülhane', 26),
        // prettier-ignore
        p('Q1662392', 'Musée Pera', 'museum', ['museums', 'art'], 41.03181, 28.97519, 2, 'Le musée Pera (en turc : Pera Müzesi) est une galerie d\'art et un musée privé d’Istanbul, fondé en 2005 par la « Fondation Suna et İnan Kıraç », Suna Kıraç étant la benjamine des enfants du magnat de l\'automobile, Vehbi Koç (İnan Kıraç est son époux).', 'Istanbul Beyoglu Pera museum.jpg', 'Musée Pera', 24),
        // prettier-ignore
        p('Q1463961', 'Musée d\'art moderne d\'Istanbul', 'museum', ['museums', 'art'], 41.026, 28.98294, 2, 'Le musée d\'art moderne d\'Istanbul (Istanbul Modern) (en turc : İstanbul Modern Sanat Müzesi) est un musée d\'art contemporain situé à Istanbul en Turquie. Inauguré le 11 décembre 2004, le musée met principalement en valeur les œuvres d\'artistes turcs.', 'Outside view of the Istanbul Modern, 2022.jpg', 'Musée d\'Art moderne d\'Istanbul', 23),
        // prettier-ignore
        p('Q6048634', 'Parc Gezi', 'park', ['nature', 'family'], 41.03833, 28.98694, 2, 'Le parc Gezi (en turc, Gezi signifie « promenade ») est un parc urbain d\'Istanbul situé dans le quartier de Taksim. Sa suppression est envisagée par le projet de piétonnisation de la place Taksim et engendre un mouvement protestataire.', 'İstanbul - Taksim Gezi Parkı - Mart 2013 - r7.JPG', 'Parc Gezi', 23),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('milan');
    return {
      city: {
        key: 'milan',
        name: 'Milan',
        aliases: ['milan', 'milano'],
        center: { latitude: 45.4666, longitude: 9.1666 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q133566', 'Stade Giuseppe-Meazza', 'monument', ['sport', 'monuments'], 45.47806, 9.12389, 4, 'Le stade Giuseppe-Meazza, aussi appelé le stade San Siro, est un stade de football situé dans la ville italienne de Milan (Lombardie). L’enceinte est le lieu de résidence des deux clubs de la ville : l\'AC Milan et l\'Inter.', 'Stadio Meazza 2021 3.jpg', 'Stade San Siro', 79),
        // prettier-ignore
        p('Q18068', 'Dôme de Milan', 'church', ['monuments', 'history'], 45.46397, 9.19058, 4, 'La cathédrale de Milan (en italien : Duomo di Milano; en lombard : Domm de Milan), officiellement la cathédrale métropolitaine de la Nativité-de-la-Sainte-Vierge-Marie (cattedrale metropolitana della Natività della Beata Vergine Maria), souvent abrégée en…', '20110724 Milan Cathedral 5260.jpg', 'Dôme de Milan', 75),
        // prettier-ignore
        p('Q244952', 'Église Santa Maria delle Grazie de Milan', 'church', ['monuments', 'history'], 45.46583, 9.17111, 3, 'Santa Maria delle Grazie est une église et un monastère dominicain de Milan.', '3048 - Milano - S. Maria delle Grazie - Facciata - Foto Giovanni Dall\'Orto - 6-Mar-2008.jpg', 'Église Santa Maria delle Grazie (Milan)', 54),
        // prettier-ignore
        p('Q23354', 'Château des Sforza', 'monument', ['monuments', 'history', 'photo'], 45.471, 9.17969, 3, 'Le château des Sforza (Castello Sforzesco en italien, Castell Sforzesch en lombard), situé dans le centre-ville de Milan en Italie, est une forteresse construite au XVe siècle par Francesco Sforza, duc de Milan, sur les ruines d\'une citadelle édifiée au…', '20110725 Castello Sforzesco Milan 5557.jpg', 'Château des Sforza', 43),
        // prettier-ignore
        p('Q51112', 'Galeries Victor-Emmanuel II', 'monument', ['monuments', 'history', 'photo'], 45.46564, 9.19, 3, 'La Galleria Vittorio Emanuele II est une galerie commerçante historique de prestige de style néo-classique à tendance baroque du XIXe siècle du centre de Milan.', 'Veduta della Galleria Vittorio Emanuele II da piazza del Duomo, Milano.jpg', 'Galleria Vittorio Emanuele II', 40),
        // prettier-ignore
        p('Q150066', 'Pinacothèque de Brera', 'museum', ['museums', 'art'], 45.47194, 9.18768, 3, 'La pinacothèque de Brera est un musée d\'art ancien et moderne de Milan (Italie), qui se trouve au 28 Via Brera, dans le quartier du même nom.', 'Milan - Pinacothèque de Brera - Cour intérieure.jpg', 'Pinacothèque de Brera', 35),
        // prettier-ignore
        p('Q1071570', 'Basilique Saint-Ambroise', 'church', ['monuments', 'history'], 45.4625, 9.17583, 2, 'La basilique Saint-Ambroise (en italien : Basilica di Sant\'Ambrogio, en dialecte milanais : basilega de Sant Ambroeus, ou encore basilique Martyrum) est l\'une des plus anciennes églises de Milan, en Lombardie.', 'Milan Sant\'Ambrogio 016 4923.jpg', 'Basilique Saint-Ambroise de Milan', 25),
        // prettier-ignore
        p('Q525297', 'Piazzale Loreto', 'monument', ['monuments', 'history', 'photo'], 45.48623, 9.21677, 2, 'Le Piazzale Loreto est une place-carrefour de Milan, situé à l\'extrémité du corso Buenos Aires, dans la zone 2, aux limites de la zone 3) et à l\'origine de viale Monza et de via Padova.', 'Milano - piazzale Loreto.jpg', 'Piazzale Loreto', 25),
        // prettier-ignore
        p('Q920809', 'Tour Pirelli', 'monument', ['monuments', 'history', 'photo'], 45.48479, 9.20122, 2, 'La tour Pirelli (italien : Grattacielo Pirelli), également appelée « Pirellone » (littéralement « grand Pirelli »), est un gratte-ciel de Milan, en Italie. Construit entre 1956 et 1960 sur demande d\'Alberto Pirelli, le bâtiment mesure 127,1 mètres de hauteur.', 'Mi-Milano-1959-Grattacielo-Pirelli.jpg', 'Tour Pirelli', 25),
        // prettier-ignore
        p('Q1190657', 'Musée Poldi-Pezzoli', 'museum', ['museums', 'art'], 45.46866, 9.19158, 2, 'Le musée Poldi Pezzoli (Museo Poldi Pezzoli) est une casa museo (« maison-musée ») située au 12 via Manzoni, au centre de la ville de Milan, près du Teatro alla Scala, inauguré officiellement le 25 avril 1881.', 'Il palazzo che ospita il Museo Poldi-Pezzoli in via Manzoni, Milano.jpg', 'Musée Poldi-Pezzoli', 22),
        // prettier-ignore
        p('Q51105', 'Palais royal de Milan', 'museum', ['museums', 'art'], 45.46305, 9.19115, 2, 'Le palais royal de Milan (en italien, Palazzo Reale di Milano) est un palais du centre de Milan, situé face au Duomo.', 'Veduta di tre quarti del Palazzo Reale di Milano.jpg', 'Palais royal de Milan', 21),
        // prettier-ignore
        p('Q963111', 'Tour Unicredit', 'monument', ['monuments', 'history', 'photo'], 45.48384, 9.18988, 2, 'La tour UniCredit (en italien : Torre UniCredit) est un gratte-ciel de Milan en Italie.', 'Milan skyline with Unicredit Tower and Bosco Verticale.jpg', 'Tour UniCredit', 21),
        // prettier-ignore
        p('Q810080', 'Basilique Saint-Laurent de Milan', 'church', ['monuments', 'history'], 45.45806, 9.18212, 2, 'La basilique Saint-Laurent de Milan (en italien, Chiesa di San Lorenzo Maggiore) est une église construite entre 364 et 402 et remaniée au XVIIIe siècle, dédiée à Laurent de Rome, située dans la ville de Milan en Italie.', 'Milano - Basilica san Lorenzo a porta Ticinese.jpg', 'Basilique Saint-Laurent de Milan', 20),
        // prettier-ignore
        p('Q1533416', 'Museo Civico di Storia Naturale de Milan', 'museum', ['museums', 'history'], 45.47278, 9.20246, 2, 'Le Museo Civico di Storia Naturale di Milano (« Musée public d’Histoire naturelle de Milan ») a été fondé en 1838.', 'Veduta del Museo civico di storia naturale di Milano.jpg', 'Museo Civico di Storia Naturale di Milano', 18),
        // prettier-ignore
        p('Q261233', 'Museo del Novecento', 'museum', ['museums', 'art'], 45.46341, 9.19026, 2, 'Le Museo del Novecento (en français : « musée du vingtième siècle ») est un musée d\'art moderne situé à Milan, en Italie, consacré à l\'art italien du XXe siècle.', 'Arengario da Piazzetta Reale.jpg', 'Museo del Novecento', 17),
        // prettier-ignore
        p('Q2705493', 'Triennale de Milan', 'museum', ['museums', 'art'], 45.47181, 9.17371, 2, 'La Triennale de Milan (en italien : Triennale Milano) est une institution culturelle et muséale italienne dont le siège se trouve au Palazzo dell\'Arte, situé dans le parc Sempione à Milan.', 'Parco Sempione (Milan), Wikimania 2016, MP 003.jpg', 'Triennale de Milan', 17),
        // prettier-ignore
        p('Q589462', 'Église Santa Maria presso San Satiro', 'church', ['monuments', 'history'], 45.46261, 9.18803, 2, 'L\'église Santa Maria presso San Satiro est une église paroissiale de Milan, dans la région Italienne de Lombardie.', 'Milan Santa Maria presso San Satiro 016 4771.jpg', 'Église Santa Maria presso San Satiro', 17),
        // prettier-ignore
        p('Q133963', 'Parco Sempione', 'park', ['nature', 'family'], 45.47333, 9.17528, 2, 'Le Parco Sempione est un espace vert d\'une superficie de 386 000 m2 situé à Milan près du château des Sforza. Construit à la fin du XIXe siècle, le parc est complètement enclos et vidéosurveillé.', 'Parco Sempione Milano.jpg', 'Parco Sempione', 46),
        // prettier-ignore
        p('Q1255904', 'Basilique Saint-Nazaire de Brolo', 'church', ['monuments', 'history'], 45.45879, 9.19289, 2, 'La basilique Saint-Nazaire de Brolo (en italien basilica San Nazaro in Brolo) est une église située dans le quartier Niguarda de Milan, en Italie, et consacrée à Nazaire de Milan.', 'La Basilica di San Nazaro in Brolo, Milano, veduta della Cappella Trivulzio.jpg', 'Basilique Saint-Nazaire de Brolo', 15),
        // prettier-ignore
        p('Q608405', 'Cimetière monumental de Milan', 'monument', ['monuments', 'history', 'photo'], 45.48577, 9.17907, 2, 'Le cimetière monumental de Milan (en italien, Cimitero monumentale di Milano) est un des cimetières de Milan en Italie, célèbre par son art funéraire.', 'Cimitero Monumentale di Milano nella sua vista esterna frontale.jpg', 'Cimetière monumental de Milan', 15),
        // prettier-ignore
        p('Q1156274', 'Tour Velasca', 'monument', ['monuments', 'history', 'photo'], 45.46, 9.19056, 2, 'La tour Velasca (en italien Torre Velasca), avec ses 26 étages et 106 mètres de hauteur est l\'un des gratte-ciel les plus élevés de Milan. Elle est située au numéro 5 de la place homonyme, dans le centre de la capitale lombarde et au sud du Dôme.', 'Torre Velasca 01.jpg', 'Tour Velasca', 15),
        // prettier-ignore
        p('Q3995200', 'Allianz Tower', 'monument', ['monuments', 'history', 'photo'], 45.47761, 9.15729, 2, 'La tour Allianz ou tour Isozaki ou encore Il Dritto est un gratte-ciel de 209 mètres construit en 2015 à Milan en Italie.', 'Torre Isozaki Milano.jpg', 'Tour Allianz', 14),
        // prettier-ignore
        p('Q2054135', 'Gallerie di Piazza Scala', 'museum', ['museums', 'art'], 45.46735, 9.19004, 2, 'Le Gallerie di Piazza Scala est un musée d\'art moderne et contemporain situé sur la Piazza della Scala de Milan, en Italie.', 'Veduta del Palazzo della Banca Commerciale Italiana, piazza della Scala, Milano, tre quarti da sinistra.jpg', 'Gallerie di Piazza Scala', 14),
        // prettier-ignore
        p('Q616863', 'Palazzo Lombardia', 'monument', ['monuments', 'history', 'photo'], 45.4866, 9.1961, 2, 'Le Palazzo Lombardia (au cours de la phase de chantier, Nouveau siège de la Région Lombardie) est un complexe de bâtiments, dont une tour de 161 mètres, inauguré le 21 mars 2011, construit à Milan par l\'architecte sino-américain Ieoh Ming Pei qui s\'inscrit…', 'Palazzo Lombardia (17165328959).jpg', 'Palazzo Lombardia', 14),
        // prettier-ignore
        p('Q3757721', 'Galerie d\'art moderne de Milan', 'museum', ['museums', 'art'], 45.4725, 9.19972, 2, 'La Galerie d\'art moderne de Milan (en italien : Galleria d\'Arte Moderna, dit aussi GAM) est un musée d\'art moderne dont les collections sont hébergées dans la Villa Reale situé au 16, via Palestro à Milan (Italie).', 'La Villa Reale di Milano, vista generale.jpg', 'Galerie d\'art moderne de Milan', 13),
        // prettier-ignore
        p('Q604908', 'Musée archéologique de Milan', 'museum', ['museums', 'history'], 45.46562, 9.17872, 2, 'Le musée archéologique de Milan (en italien, Civico Museo Archeologico di Milano) est un musée d\'archéologie situé à Milan en Italie.', 'Civico museo archeologico di Milano a01.jpg', 'Musée archéologique de Milan', 13),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('berlin');
    return {
      city: {
        key: 'berlin',
        name: 'Berlin',
        aliases: ['berlin'],
        center: { latitude: 52.5167, longitude: 13.3833 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q82425', 'Porte de Brandebourg', 'monument', ['monuments', 'history', 'photo'], 52.51627, 13.37772, 4, 'La porte de Brandebourg, qui se situe à l\'entrée de l\'ancien Berlin, est un symbole de la ville, mais fut pendant presque trois décennies le symbole de la division de la ville : le monument faisait partie intégrante du mur de Berlin.', 'Brandenburger Tor morgens.jpg', 'Porte de Brandebourg', 84),
        // prettier-ignore
        p('Q151897', 'Palais du Reichstag', 'monument', ['monuments', 'history', 'photo'], 52.51861, 13.37611, 4, 'Le palais du Reichstag est un bâtiment de Berlin en Allemagne, construit pour abriter le Reichstag (Diète du Reich) à partir de 1894 et jusqu\'à son incendie dans la nuit du 27 au 28 février 1933.', 'Reichstagsgebäude von Westen.jpg', 'Palais du Reichstag', 72),
        // prettier-ignore
        p('Q151356', 'Fernsehturm de Berlin', 'viewpoint', ['viewpoints', 'photo'], 52.52083, 13.40944, 4, 'La Fernsehturm de Berlin (en allemand : Berliner Fernsehturm [beːɐˈliːnɐ ˈfɛrnzeːˌtʊrm] ) est un émetteur de télévision situé au centre-ville de Berlin en Allemagne. Actuellement, elle héberge des émetteurs FM, DAB+ et TV-TNT.', 'Tv-turm - panoramio.jpg', 'Fernsehturm de Berlin', 56),
        // prettier-ignore
        p('Q154563', 'Berliner Dom', 'church', ['monuments', 'history'], 52.51917, 13.40111, 3, 'La cathédrale de Berlin (en allemand : Berliner Dom, ou officiellement : Oberpfarr- und Domkirche « Église paroissiale supérieure et collégiale ») est l\'église principale protestante historique de Berlin située sur l\'île aux Musées à Berlin-Mitte.', 'Berliner Dom von Humboldt-Box.jpg', 'Cathédrale de Berlin', 50),
        // prettier-ignore
        p('Q154828', 'Jardin zoologique de Berlin', 'zoo', ['funParks', 'family', 'nature'], 52.50833, 13.3375, 3, 'Le jardin zoologique de Berlin (en allemand : Zoologischer Garten Berlin) est un zoo allemand, situé dans l\'arrondissement de Mitte, au sein du quartier de Tiergarten.', 'Giraffe-berlin-zoo.jpg', 'Jardin zoologique de Berlin', 49),
        // prettier-ignore
        p('Q152252', 'Potsdamer Platz', 'monument', ['monuments', 'history', 'photo'], 52.50894, 13.37633, 3, 'La Potsdamer Platz (« place de Potsdam ») est une place du centre de Berlin, en Allemagne.', 'PotsdamerPlatz Vogelperspektive 2004 1.jpg', 'Potsdamer Platz', 48),
        // prettier-ignore
        p('Q160899', 'Unter den Linden', 'neighborhood', ['photo', 'shopping'], 52.51658, 13.381, 3, 'Unter den Linden (« sous les tilleuls ») est une célèbre avenue de la ville de Berlin en Allemagne.', 'Unter den Linden von oben.jpg', 'Unter den Linden', 48),
        // prettier-ignore
        p('Q152783', 'Alexanderplatz', 'monument', ['monuments', 'history', 'photo'], 52.52167, 13.41361, 3, 'L\'Alexanderplatz [ʔalɛkˈsandɐˌplat͡s] est une place de Berlin. Située dans le quartier Mitte (Centre), dans la partie est de la ville, l\'Alex, comme la surnomment les Berlinois, est un des principaux centres d\'activité de Berlin.', 'Berlin - Alexanderplatz1.jpg', 'Alexanderplatz', 47),
        // prettier-ignore
        p('Q154996', 'Château de Charlottenbourg', 'monument', ['monuments', 'history', 'photo'], 52.52111, 13.29583, 3, 'Le château de Charlottenbourg (en allemand : Schloss Charlottenburg [ ʃlɔs ʃaʁˈlɔtn̩bʊʁk]), est un château situé dans le quartier de Charlottenbourg à Berlin. C\'est la plus ancienne résidence des Hohenzollern et le plus grand palais de Berlin.', 'Schloss Charlottenburg 2025.jpg', 'Château de Charlottenbourg', 47),
        // prettier-ignore
        p('Q157316', 'Neues Museum', 'museum', ['museums', 'history'], 52.5202, 13.3976, 3, 'Le Neues Museum (« Nouveau musée ») est l\'un des musées nationaux de Berlin, dans l\'île aux Musées.', 'Neues Museum - Joy of Museums.jpg', 'Neues Museum', 46),
        // prettier-ignore
        p('Q154987', 'Colonne de la Victoire', 'monument', ['monuments', 'history', 'photo'], 52.51451, 13.35011, 3, 'La colonne de la Victoire (Siegessäule [ˈziːɡəsˌzɔɪlə] en allemand) est une colonne monumentale qui s\'élève au centre du Großer Tiergarten, à Berlin, en Allemagne.', 'Siegessaeule Berlin09072023.png', 'Colonne de la Victoire (Berlin)', 44),
        // prettier-ignore
        p('Q156722', 'Altes Museum', 'museum', ['museums', 'art'], 52.51944, 13.39889, 3, 'L’Altes Museum (soit « Vieux Musée » en allemand) est un des nombreux musées de l\'île aux Musées à Berlin. Depuis sa restauration en 1966, il abrite la collection d\'œuvres antiques (Antikensammlung) des Musées Nationaux de Berlin.', 'Berlín Staré muzeum 4.jpg', 'Altes Museum', 43),
        // prettier-ignore
        p('Q157825', 'Bode-Museum', 'museum', ['museums', 'art'], 52.52194, 13.39472, 3, 'Le Bode-Museum est un des musées de la ville de Berlin. Il se dresse à la pointe nord de l\'île aux Musées, au bord de la Sprée, en plein centre de Berlin, à proximité du musée de Pergame. On y accède par le pont Monbijou (Monbijoubrücke en allemand).', 'Berlin Museumsinsel Fernsehturm.jpg', 'Bode-Museum', 43),
        // prettier-ignore
        p('Q160700', 'Mémorial aux Juifs assassinés d\'Europe', 'monument', ['monuments', 'history', 'photo'], 52.51389, 13.37889, 3, 'Le Mémorial aux Juifs assassinés d\'Europe (allemand : Denkmal für die ermordeten Juden Europas), également appelé Mémorial de l\'Holocauste (allemand : Holocaust-Mahnmal), est un monument situé au centre de Berlin, entre la porte de Brandebourg et la…', 'Berlin Holocaust-Mahnmal in Mitte 1.jpg', 'Mémorial aux Juifs assassinés d\'Europe', 78),
        // prettier-ignore
        p('Q165631', 'Gemäldegalerie', 'museum', ['museums', 'art'], 52.50861, 13.36472, 3, 'La Gemäldegalerie ou Galerie de peintures (Pinacothèque) est l\'un des musées d\'État de Berlin, situés dans le complexe muséal du Kulturforum ouvert en 1998.', 'Kulturforum.Berlin.Portal.jpg', 'Gemäldegalerie (Berlin)', 39),
        // prettier-ignore
        p('Q155210', 'Rotes Rathaus', 'monument', ['monuments', 'history', 'photo'], 52.51861, 13.40833, 3, 'Le Rotes Rathaus [ˈʀoːtəs ˈʀaːtˌhaʊ̯s] est l\'hôtel de ville de Berlin, siège du bourgmestre-gouverneur et de la chancellerie de son gouvernement, le Sénat de Berlin. Il est situé près de l\'Alexanderplatz, dans le quartier central de Mitte.', 'Ayuntamiento Rojo, Berlín, Alemania, 2026-05-02, DD 46.jpg', 'Rotes Rathaus', 39),
        // prettier-ignore
        p('Q162111', 'Alte Nationalgalerie', 'museum', ['museums', 'art'], 52.52081, 13.39835, 3, 'La Alte Nationalgalerie (anciennement Nationalgalerie — Galerie nationale) est un musée situé sur l\'île aux musées à Berlin.', 'AlteNationalgalerie 1a.jpg', 'Alte Nationalgalerie', 37),
        // prettier-ignore
        p('Q157003', 'Musée juif de Berlin', 'museum', ['museums', 'history'], 52.50231, 13.39545, 3, 'Le Musée juif de Berlin (en allemand : Jüdisches Museum Berlin) est un musée situé dans le quartier de Kreuzberg, à Berlin. Avec une surface d’exposition de 3 017,42 m2, il est le plus grand musée juif d\'Europe par sa superficie.', 'Berlin Jüdisches Museum und der Libeskind-Bau (cropped).jpg', 'Musée juif de Berlin', 37),
        // prettier-ignore
        p('Q317091', 'Château de Bellevue', 'monument', ['monuments', 'history', 'photo'], 52.5175, 13.35333, 3, 'Le château de Bellevue (Schloss Bellevue en allemand) est la résidence officielle du président fédéral d\'Allemagne, située au nord-ouest du parc de Großer Tiergarten sur le bord de la Spree, à proximité du palais du Reichstag, de la colonne de la Victoire…', 'Berlin - Schloss Bellevue2.jpg', 'Château de Bellevue (Berlin)', 36),
        // prettier-ignore
        p('Q170123', 'Cathédrale Sainte-Edwige de Berlin', 'church', ['monuments', 'history'], 52.51583, 13.39472, 3, 'La cathédrale Sainte-Edwige (en allemand : Sankt Hedwigskathedrale) est une cathédrale catholique située sur la Bebelplatz à Berlin en Allemagne. C\'est la plus ancienne église catholique de Berlin encore ouverte au culte.', 'Berlin Bebelplatz asv2018-05 img1.jpg', 'Cathédrale Sainte-Edwige de Berlin', 35),
        // prettier-ignore
        p('Q694020', 'Großer Tiergarten', 'park', ['nature', 'family'], 52.51667, 13.36667, 3, 'Le großer Tiergarten [ˈɡʀoːsɐ ˈtiːɐ̯ˌɡaʁtn̩] (littéralement « grand jardin aux animaux ») est un parc du centre de Berlin (à l\'ouest de la porte de Brandebourg), situé dans le quartier auquel il a donné son nom Berlin-Tiergarten dans l’arrondissement de…', 'Bln Tiergtn8.jpg', 'Großer Tiergarten', 35),
        // prettier-ignore
        p('Q156716', 'Pariser Platz', 'monument', ['monuments', 'history', 'photo'], 52.51639, 13.37889, 3, 'La Pariser Platz (« place de Paris ») est un espace public situé en plein centre de Berlin, dans le quartier de Mitte. Elle se trouve à l\'extrémité ouest de l\'avenue Unter den Linden, précédant ainsi la porte de Brandebourg.', 'Pariser Platz (Berlin-Mitte) msu-1602-.jpg', 'Pariser Platz', 33),
        // prettier-ignore
        p('Q233098', 'Musée d\'histoire naturelle de Berlin', 'museum', ['museums', 'history'], 52.5302, 13.3792, 3, 'Le musée d\'histoire naturelle de Berlin est le principal musée d\'histoire naturelle de la ville de Berlin, capitale de l\'Allemagne.', 'Berlin, Mitte, Invalidenstrasse 43, Museum für Naturkunde.jpg', 'Musée d\'histoire naturelle de Berlin', 31),
        // prettier-ignore
        p('Q160272', 'Kurfürstendamm', 'neighborhood', ['photo', 'shopping'], 52.50083, 13.31278, 3, 'Le Kurfürstendamm [ˌkuːɐ̯fʏʁstn̩ˈdam] (appelé aussi Ku\'damm [ˈkuːˌdam] par bérolinisme) est une avenue de Berlin en Allemagne.', 'Kurfürstendamm 2003.JPG', 'Kurfürstendamm', 48),
        // prettier-ignore
        p('Q170103', 'Gendarmenmarkt', 'monument', ['monuments', 'history', 'photo'], 52.51361, 13.39278, 2, 'Le Gendarmenmarkt (en français : « Place du Marché des Gendarmes ») est une place située au centre de Berlin, dans l\'arrondissement de Mitte et le quartier historique de Friedrichstadt.', 'Gendarmenmarkt 2010 11 01.jpg', 'Gendarmenmarkt', 29),
        // prettier-ignore
        p('Q679101', 'Église Sainte-Marie de Berlin', 'church', ['monuments', 'history'], 52.52056, 13.40667, 2, 'L\'église Sainte-Marie (en allemand : St. Marien ou Marienkirche) est une église luthérienne-évangélique de Berlin située sur la Karl-Liebknecht-Straße, à proximité de la Fernsehturm, dans le quartier de Mitte.', '2018-08-09 DE Berlin-Mitte, Marienkirche (49912530273).jpg', 'Église Sainte-Marie de Berlin', 29),
        // prettier-ignore
        p('Q688335', 'Musée historique allemand', 'museum', ['museums', 'history'], 52.51806, 13.39694, 2, 'Le Musée historique allemand (Deutsches Historisches Museum, DHM) est un musée créé en 1987 à Berlin-Ouest par la République fédérale d’Allemagne et consacré à l’histoire de l’Allemagne. C’est l’un des musées les plus visités de Berlin.', 'Berlin, Mitte, Unter den Linden, Zeughaus 09.jpg', 'Musée historique allemand', 28),
        // prettier-ignore
        p('Q637834', 'Deutsche Oper Berlin', 'monument', ['localCulture', 'monuments'], 52.51278, 13.30833, 2, 'L\'Opéra allemand de Berlin (en allemand : Deutsche Oper Berlin) est une salle d\'opéra située dans le quartier de Berlin-Charlottenbourg de la capitale allemande. Cette salle de 1865 places est l\'un des plus grands théâtres de l’État.', 'Berlin DeutscheOper asv2021-03 img1.jpg', 'Opéra allemand de Berlin', 27),
        // prettier-ignore
        p('Q315694', 'Französischer Dom', 'church', ['monuments', 'history'], 52.51444, 13.39222, 2, 'Le Dôme français ou la Cathédrale française (Französischer Dom), ou le Temple français de la Friedrichstadt (Französische Friedrichstadtkirche), est un temple protestant sur le Gendarmenmarkt à Berlin-Mitte.', 'Berlin, Französischer Dom -- 2013 -- 4581.jpg', 'Cathédrale française de Berlin', 27),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('vienna');
    return {
      city: {
        key: 'vienna',
        name: 'Vienne',
        aliases: ['vienne', 'wien', 'vienna'],
        center: { latitude: 48.2083, longitude: 16.3725 },
        timezone: 'Europe/Vienna',
      },
      places: [
        // prettier-ignore
        p('Q131330', 'Château de Schönbrunn', 'monument', ['monuments', 'history', 'photo'], 48.18479, 16.31227, 4, 'Le château de Schönbrunn est un élément significatif de la culture autrichienne. Depuis les années 1960, c\'est l\'un des sites touristiques les plus visités de Vienne. Le château de Schönbrunn est classé au patrimoine mondial de l\'Unesco depuis 1996.', 'Wien - Schloss Schönbrunn.JPG', 'Château de Schönbrunn', 65),
        // prettier-ignore
        p('Q211818', 'Palais du Belvédère', 'monument', ['monuments', 'history', 'photo'], 48.1934, 16.38052, 4, 'Le palais du Belvédère (en allemand Schloss Belvedere) est l\'un des plus grands palais baroques de Vienne, situé dans le troisième arrondissement (Landstrasse) de la ville. Son architecture est du style baroque. Il a été construit par Lukas von Hildebrandt.', 'Wien - Schloss Belvedere, oberes (2).JPG', 'Palais du Belvédère (Vienne)', 61),
        // prettier-ignore
        p('Q5943', 'Cathédrale Saint-Étienne de Vienne', 'church', ['monuments', 'history'], 48.20843, 16.37326, 4, 'La cathédrale Saint-Étienne (Stephansdom en allemand) ou officiellement cathédrale et église Saint-Étienne-et-de-Tous-les-Saints (Dom- und Metropolitankirche zu St. Stephan und allen Heiligen), est la cathédrale de Vienne, en Autriche.', 'Wien - Stephansdom (1).JPG', 'Cathédrale Saint-Étienne de Vienne', 59),
        // prettier-ignore
        p('Q46242', 'Hofburg', 'monument', ['monuments', 'history', 'photo'], 48.20639, 16.36528, 3, 'La Hofburg est le plus grand palais de Vienne, situé dans le 1er arrondissement de la capitale autrichienne. Il est construit progressivement depuis le XIIIe siècle.', 'Wien - Neue Hofburg.JPG', 'Hofburg', 54),
        // prettier-ignore
        p('Q209937', 'Opéra d\'État de Vienne', 'monument', ['localCulture', 'monuments'], 48.20333, 16.36917, 3, 'L\'opéra d\'État de Vienne (en allemand : Wiener Staatsoper) est une compagnie publique d’opéra et de ballet située à Vienne. C\'est l’un des plus prestigieux opéras du monde, et l’une des toutes premières institutions culturelles de la capitale autrichienne.', 'Staatsoper Wien DSC 5273w.jpg', 'Opéra d\'État de Vienne', 53),
        // prettier-ignore
        p('Q95569', 'Musée d\'Histoire de l\'art de Vienne', 'museum', ['museums', 'art'], 48.20388, 16.3616, 3, 'Le musée d\'Histoire de l\'art (en allemand : Kunsthistorisches Museum, abrégé KHM), est un musée d\'art situé à Vienne, en Autriche. Inauguré en 1891, il est considéré comme l\'un des premiers musées d\'art ancien du monde.', 'Wien Kunsthistorisches Museum.jpg', 'Musée d\'Histoire de l\'art de Vienne', 51),
        // prettier-ignore
        p('Q185741', 'Stade Ernst-Happel', 'monument', ['sport', 'monuments'], 48.20722, 16.42083, 3, 'Le stade Ernst-Happel (; anciennement stade du Prater), situé à Vienne dans le parc du Prater, est le plus grand stade autrichien. C\'est dans ce stade que se sont joués plusieurs matchs de la phase finale de l\'Euro 2008, notamment la finale.', 'Euro 2008 ernst happel stadium vienna 2.jpg', 'Stade Ernst-Happel', 51),
        // prettier-ignore
        p('Q371908', 'Albertina', 'museum', ['museums', 'art'], 48.20472, 16.36833, 3, 'Le palais Albertina à Vienne est situé dans le premier arrondissement, près du palais de la Hofburg. Aménagé en 1801 pour abriter les dessins, estampes et aquarelles réunis par le duc Albert de Saxe-Teschen, gendre de Marie-Thérèse, c\'est aujourd\'hui un musée.', 'Wien - Albertina (b).JPG', 'Albertina (musée)', 46),
        // prettier-ignore
        p('Q304037', 'Bibliothèque nationale autrichienne', 'museum', ['museums', 'history'], 48.20538, 16.36528, 3, 'La Bibliothèque nationale autrichienne (en allemand : Österreichische Nationalbibliothek, ÖNB) est la bibliothèque nationale de la république d\'Autriche.', 'State Hall of the Austrian National Library NightFall404 1.jpg', 'Bibliothèque nationale autrichienne', 44),
        // prettier-ignore
        p('Q308720', 'Burgtheater', 'monument', ['localCulture', 'monuments'], 48.21028, 16.36139, 3, 'Le Burgtheater est un théâtre de Vienne fondé en 1741. Théâtre le plus important d\'Autriche, il est considéré comme l\'une des scènes les plus importantes d\'Europe.', 'Wien - Burgtheater.JPG', 'Burgtheater', 42),
        // prettier-ignore
        p('Q688704', 'Muséum d\'histoire naturelle de Vienne', 'museum', ['museums', 'history'], 48.20513, 16.35993, 3, 'Le musée d\'histoire naturelle de Vienne, en allemand Naturhistorisches Museum Wien, est l’un des plus grands musées autrichiens. Il a été ouvert en 1889, soit deux ans avant le musée d\'Histoire de l\'Art, qui lui fait face.', 'Naturhistorisches Museum Wien 2.jpg', 'Musée d\'histoire naturelle de Vienne', 41),
        // prettier-ignore
        p('Q408847', 'Église Saint-Charles-Borromée', 'church', ['monuments', 'history'], 48.19828, 16.37188, 3, 'L\'église Saint-Charles-Borromée (en allemand : Karlskirche) est une église catholique située sur la Karlsplatz dans le 4e arrondissement de Vienne, Autriche.', 'Wien - Karlskirche (1).JPG', 'Église Saint-Charles-Borromée de Vienne', 38),
        // prettier-ignore
        p('Q752283', 'Jardin zoologique de Schönbrunn', 'zoo', ['funParks', 'family', 'nature'], 48.18222, 16.3025, 3, 'Le jardin zoologique de Schönbrunn est un parc zoologique autrichien situé dans la capitale, Vienne, sur les terrains du château de Schönbrunn. Il fut fondé en 1752 et est resté en activité depuis, ce qui en fait le plus ancien zoo du monde encore en activité.', 'Tiergarten Schoenbrunn Koala 1.jpg', 'Jardin zoologique de Schönbrunn', 36),
        // prettier-ignore
        p('Q686468', 'Rathaus', 'monument', ['monuments', 'history', 'photo'], 48.2108, 16.3574, 3, 'La Rathaus (l\'hôtel de ville) est un bâtiment officiel de la ville de Vienne qui sert de siège à la fois au conseil municipal et au Landtag de l\'État de Vienne, État fédéré de la République d\'Autriche.', 'Wien Rathaus hochauflösend.jpg', 'Rathaus (Vienne)', 36),
        // prettier-ignore
        p('Q493126', 'Hundertwasserhaus', 'monument', ['monuments', 'history', 'photo'], 48.2075, 16.3939, 3, 'La Hundertwasserhaus est un immeuble viennois de conception inhabituelle. Il est situé au 34-38 de la Kegelgasse, dans le 3e arrondissement (Landstraße) de Vienne. Il a été construit entre 1983 et 1985 par la commune de Vienne.', 'Wien - Hundertwasserhaus (03).JPG', 'Hundertwasserhaus', 35),
        // prettier-ignore
        p('Q264752', 'Prater de Vienne', 'park', ['nature', 'family'], 48.21611, 16.39556, 3, 'Le Prater est une grande étendue verte au sein de la ville de Vienne, située entre le Danube et le canal du Danube.', '13-05-24-wien-RalfR-200.jpg', 'Prater de Vienne', 65),
        // prettier-ignore
        p('Q686720', 'Musikverein', 'monument', ['localCulture', 'monuments'], 48.20049, 16.37274, 3, 'Le Musikverein — de son nom original en allemand Haus des Wiener Musikvereins (« Maison de l’Union musicale de Vienne ») – inauguré le 6 janvier 1870, est une salle de concert réputée pour son acoustique et considérée comme l\'une des trois plus belles…', 'Wien - Haus des Wiener Musikvereins (1).JPG', 'Musikverein (Vienne)', 33),
        // prettier-ignore
        p('Q374336', 'Theater an der Wien', 'monument', ['localCulture', 'monuments'], 48.19968, 16.36393, 3, 'Le Theater an der Wien est un théâtre historique de Vienne construit au début du XIXe siècle dans le style Empire sous l\'impulsion de l\'impresario Emanuel Schikaneder.', 'TheateranDerWienJakobAlt.jpg', 'Theater an der Wien', 32),
        // prettier-ignore
        p('Q254476', 'Église votive', 'church', ['monuments', 'history'], 48.21545, 16.3591, 3, 'L\'église votive (en allemand : Votivkirche) de Vienne est une église catholique de style néogothique.', 'Wien - Votivkirche (a).JPG', 'Église votive (Vienne)', 32),
        // prettier-ignore
        p('Q80495', 'Millennium Tower', 'monument', ['monuments', 'history', 'photo'], 48.24, 16.38694, 2, 'La Millennium Tower de Vienne est un gratte-ciel de Vienne, en Autriche. D’une hauteur de 202 mètres, les bureaux occupent sa surface jusqu’à 171 mètres de hauteur. Une partie de la tour est occupée par un centre commercial, des restaurants et un cinéma.', 'Wien - Millennium Tower (1).JPG', 'Millennium Tower (Vienne)', 28),
        // prettier-ignore
        p('Q700751', 'Musée d\'histoire militaire de Vienne', 'museum', ['museums', 'history'], 48.18536, 16.38739, 2, 'Le musée d\'Histoire militaire (en allemand : Heeresgeschichtliches Museum, HGM) de Vienne est le musée de référence de la Bundesheer autrichienne.', 'Arsenal Heeresgeschichtliches Museum Mittelbau-DSC 8010w.jpg', 'Musée d\'Histoire militaire de Vienne', 28),
        // prettier-ignore
        p('Q265129', 'Palais de la Sécession', 'museum', ['museums', 'art'], 48.2004, 16.36593, 2, 'Le palais de la Sécession a été construit à Vienne, en Autriche, par Joseph Maria Olbrich en 1897.', 'Wien - Secessionsgebäude.JPG', 'Palais de la Sécession', 27),
        // prettier-ignore
        p('Q686544', 'Tour du Danube', 'viewpoint', ['viewpoints', 'photo'], 48.24023, 16.41003, 2, 'La Tour du Danube (Donauturm en allemand) est une tour destinée aux radio-télécommunications de 252 mètres de haut située à Vienne, près du parc du Danube (Donaupark en allemand).', 'Donauturm 20120714.JPG', 'Tour du Danube', 27),
        // prettier-ignore
        p('Q697527', 'Gazomètres de Vienne', 'monument', ['localCulture', 'monuments'], 48.18489, 16.41997, 2, 'Les Gazomètres de Vienne sont quatre anciens réservoirs à gaz, situés à Simmering, 11e district de Vienne en Autriche. Ils avaient à l\'origine chacun une capacité de stockage de 90 000 m3 et faisaient partie de l\'usine à gaz de Vienne.', 'Simmering (Wien) - Gasometer (2).JPG', 'Gazomètres de Vienne', 26),
        // prettier-ignore
        p('Q478455', 'MAK – Musée autrichien d’arts appliqués / art contemporain', 'museum', ['museums', 'art'], 48.20767, 16.38137, 2, 'Le MAK – Musée autrichien d’arts appliqués / art contemporain est un musée d’arts décoratifs sur le Stubenring 1 dans le centre-ville de Vienne.', 'M.A.K. Vienna June 2006 017.jpg', 'Musée des arts appliqués (Vienne)', 26),
        // prettier-ignore
        p('Q699943', 'Museumsquartier', 'museum', ['museums', 'art'], 48.20333, 16.35889, 2, 'Le MuseumsQuartier Wien (MQ) est, à Vienne en Autriche, un complexe culturel, installé dans les anciennes écuries impériales. Il s\'étend sur 9, ce qui en fait l\'un des plus grands complexes culturels au monde.', 'MuseumsQuartier Wien Sept 2020 1.jpg', 'Museumsquartier', 26),
        // prettier-ignore
        p('Q532127', 'Observatoire de Vienne', 'monument', ['monuments', 'history', 'photo'], 48.23188, 16.33417, 2, 'L\'observatoire de Vienne (Universitäts-Sternwarte Wien) est un observatoire astronomique situé à Vienne, en Autriche. Le premier observatoire fut construit en 1753-1754, sur les bâtiments de l\'université de Vienne.', 'Wien - Universitätssternwarte.JPG', 'Observatoire de Vienne', 26),
        // prettier-ignore
        p('Q694747', 'Opéra populaire', 'monument', ['localCulture', 'monuments'], 48.2245, 16.3504, 2, 'L\'Opéra populaire de Vienne, en allemand Volksoper, est après l\'opéra national (Staatsoper) le second plus important opéra viennois.', 'Wien - Volksoper.JPG', 'Opéra populaire', 26),
        // prettier-ignore
        p('Q59435', 'Musée Leopold', 'museum', ['museums', 'art'], 48.20265, 16.35914, 2, 'Le musée Leopold (en allemand : Leopold Museum) est un musée de Vienne en Autriche, ouvert en 2001. Le musée abrite la plus grande collection mondiale de tableaux d\'Egon Schiele.', 'Wien 07 Leopold Museum a.jpg', 'Musée Leopold', 25),
        // prettier-ignore
        p('Q253663', 'Stadttempel', 'church', ['monuments', 'history'], 48.21165, 16.37483, 2, 'Le Stadttempel (« Temple de la ville » en allemand) est la synagogue principale de Vienne. Il se trouve au 4 Seitenstettengasse dans le premier arrondissement viennois, l\'Innere Stadt, d\'où le nom qu\'on lui donne parfois de "Seitenstettentempel".', 'Stadttempel Vienna September 2006 010.jpg', 'Stadttempel', 25),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('prague');
    return {
      city: {
        key: 'prague',
        name: 'Prague',
        aliases: ['prague', 'praha', 'prag'],
        center: { latitude: 50.0878, longitude: 14.4205 },
        timezone: 'Europe/Prague',
      },
      places: [
        // prettier-ignore
        p('Q193369', 'Château de Prague', 'monument', ['monuments', 'history', 'photo'], 50.08975, 14.3984, 4, 'Le château de Prague (en tchèque : Pražský hrad) est le château où les rois de Bohême, les empereurs du Saint-Empire romain germanique, les présidents de la République tchécoslovaque, puis de la Tchéquie, siègent ou ont siégé.', 'Chateau de Prague.jpg', 'Château de Prague', 65),
        // prettier-ignore
        p('Q204871', 'Pont Charles', 'monument', ['monuments', 'history', 'photo'], 50.08639, 14.41167, 4, 'Le pont Charles (en tchèque : Karlův most ) est un pont qui relie la Vieille Ville de Prague (Staré Město en tchèque) au quartier de Malá Strana, au pied du château de Prague. Sa construction remonte au XIVe siècle.', 'Puente Carlos, Praga, República Checa, 2022-07-02, DD 215.jpg', 'Pont Charles', 61),
        // prettier-ignore
        p('Q5949', 'Cathédrale Saint-Guy de Prague', 'church', ['monuments', 'history'], 50.09083, 14.40083, 4, 'La cathédrale Saint-Guy (en tchèque : Katedrála svatého Víta) est une cathédrale à Prague, capitale de la Tchéquie, et le siège de l\'archevêché de Prague.', 'Prag, Prager Burg, Veitsdom -- 2019 -- 6648-50.jpg', 'Cathédrale Saint-Guy de Prague', 59),
        // prettier-ignore
        p('Q729370', 'Horloge astronomique de Prague', 'monument', ['monuments', 'history', 'photo'], 50.08699, 14.4207, 3, 'L\'horloge astronomique de Prague (en tchèque Pražský orloj) est une horloge astronomique médiévale qui se trouve à Prague, capitale de la Tchéquie, sur la place de la Vieille-Ville. L\'horloge est située sur le mur sud de l\'hôtel de ville.', 'Astronomical Clock (8341899828).jpg', 'Horloge astronomique de Prague', 46),
        // prettier-ignore
        p('Q748211', 'Vieille Ville', 'neighborhood', ['photo', 'shopping'], 50.0847, 14.4203, 3, 'La Vieille Ville de Prague (Staré Město) ou Vieille Ville pragoise (Staré Město pražské) est, avec le château de Prague, la partie la plus ancienne de la ville de Prague, son centre historique.', 'Staré Město Pražské (znak).jpg', 'Vieille Ville (Prague)', 43),
        // prettier-ignore
        p('Q188112', 'Musée national de Tchéquie', 'museum', ['museums', 'history'], 50.07883, 14.4308, 3, 'Le musée national de Tchéquie (en tchèque : Národní muzeum, abrégé en NM) est le plus important musée de Prague et de République tchèque. Il a été fondé en 1818 et comprenait les collections privées de la noblesse tchèque de l’époque.', 'Picture of the Czech National Museum in Prague - Photo du Musée national de Tchéquie à Prague.jpg', 'Musée national de Tchéquie', 41),
        // prettier-ignore
        p('Q847613', 'Place Venceslas', 'monument', ['monuments', 'history', 'photo'], 50.08139, 14.4275, 3, 'La place Venceslas (en tchèque Václavské náměstí ) est, au cœur de la ville, une des places principales de Prague, en République tchèque. Il s\'agit d\'une ancienne place, appelée autrefois le Marché aux chevaux (Kǒnský trh).', 'Peter Stehlik 2011.07.29 A.jpg', 'Place Venceslas', 40),
        // prettier-ignore
        p('Q421678', 'Place de la Vieille-Ville', 'monument', ['monuments', 'history', 'photo'], 50.0875, 14.42139, 3, 'La place de la Vieille-Ville (en tchèque Staroměstské náměstí et en allemand Altstädter Ring), à Prague (Tchéquie), est située au cœur du centre historique de la capitale tchèque.', 'Prague 07-2016 View from Old Town Hall Tower img3.jpg', 'Place de la Vieille-Ville', 40),
        // prettier-ignore
        p('Q1453427', 'Église Notre-Dame du Týn', 'church', ['monuments', 'history'], 50.08771, 14.4227, 3, 'L\'église Notre-Dame du Týn (en tchèque : Chrám Panny Marie před Týnem) est une église de Prague, qui domine la place de la Vieille-Ville, face à l\'École Týn, avec des clochers de 80 mètres de hauteur.', 'Prague 07-2016 View from Old Town Hall Tower img2.jpg', 'Église Notre-Dame du Týn', 55),
        // prettier-ignore
        p('Q732697', 'Théâtre national', 'monument', ['localCulture', 'monuments'], 50.08111, 14.41361, 3, 'Le Théâtre national (en tchèque : Národní divadlo), situé quai Masaryk à Prague est le plus célèbre théâtre de la République tchèque.', 'Prague 07-2016 View from Petrinska Tower img4.jpg', 'Théâtre national (Prague)', 36),
        // prettier-ignore
        p('Q969482', 'Monastère de Strahov', 'church', ['monuments', 'history'], 50.086, 14.39, 3, 'Le monastère de Strahov, situé dans le quartier de Hradčany à Prague, est le plus ancien monastère prémontré de Bohême, fondé en 1143, et l’un des plus importants monuments architecturaux de la République tchèque.', 'Prague 07-2016 View from Lesser Town Nicholas Church img7.jpg', 'Monastère de Strahov', 32),
        // prettier-ignore
        p('Q443107', 'Synagogue vieille-nouvelle', 'church', ['monuments', 'history'], 50.09, 14.41861, 3, 'La synagogue vieille-nouvelle du quartier juif de Josefov à Prague (aussi connue sous les noms de Alt-neu Shul en yiddish, Altneuschule, Altneusynagoge en allemand ou Staronová synagoga en tchèque) est la plus ancienne synagogue d\'Europe toujours en activité.', 'Old New Synagogue 01(js).jpg', 'Synagogue vieille-nouvelle', 32),
        // prettier-ignore
        p('Q1413217', 'Tour de télévision de Žižkov', 'monument', ['monuments', 'history', 'photo'], 50.08083, 14.45139, 2, 'La tour de télévision de Žižkov (en tchèque : Žižkovská televizní věž) est une tour de télécommunications et d\'observation construite entre 1985 et 1992 à Prague, à l\'époque en République socialiste tchécoslovaque, selon les plans de l\'architecte Václav…', 'Žižkov tv tower.jpg', 'Tour de télévision de Žižkov', 28),
        // prettier-ignore
        p('Q438026', 'Vieux cimetière juif de Prague', 'monument', ['monuments', 'history', 'photo'], 50.08972, 14.41722, 2, 'Le vieux cimetière juif de Prague, en Tchéquie, se situe dans l\'ancien quartier juif de Josefov dans la Vieille Ville. Parmi les plus grands d\'Europe, il est l\'un des monuments historiques juifs les plus importants de Prague.', 'Praha Jewish Cemetery 2003.jpg', 'Vieux cimetière juif de Prague', 28),
        // prettier-ignore
        p('Q1488700', 'Tour Poudrière de Prague', 'monument', ['monuments', 'history', 'photo'], 50.08722, 14.42778, 2, 'La tour poudrière (en tchèque Prašná brána) est un des édifices les plus connus de la ville de Prague. Elle est la limite entre la vieille Ville et la nouvelle Ville.', 'Prague 07-2016 Powder Tower from Republic Square.jpg', 'Tour Poudrière de Prague', 27),
        // prettier-ignore
        p('Q990003', 'Synagogue espagnole', 'church', ['monuments', 'history'], 50.09036, 14.42083, 2, 'La synagogue espagnole (en tchèque Španělská Synagoga) a été construite en 1868 à l\'emplacement de la plus ancienne synagogue Altshul de Prague qui datait du XIIe siècle et qui a été détruite en 1867.', 'Sinagoga Española, Praga, República Checa, 2022-07-02, DD 29.jpg', 'Synagogue espagnole (Prague)', 26),
        // prettier-ignore
        p('Q220086', 'Zoo de Prague', 'zoo', ['funParks', 'family', 'nature'], 50.11694, 14.40611, 2, 'Le zoo de Prague est un parc zoologique tchèque situé dans le district de Troja, au nord de Prague, à côté du château de Troja. Il a été fondé en 1931 dans le but « d\'avancer l\'étude de la zoologie, de protéger la faune sauvage et d\'éduquer le public ».', 'Zoo Praha.JPG', 'Zoo de Prague', 26),
        // prettier-ignore
        p('Q956163', 'Cathédrale Saints-Cyrille-et-Méthode de Prague', 'church', ['monuments', 'history'], 50.07596, 14.41703, 2, 'La cathédrale Saints-Cyrille-et-Méthode (en tchèque : Katedrální chrám sv. Cyrila a Metoděje) est une cathédrale orthodoxe du centre de Prague, située rue Resslova, datant du XVIIIe siècle.', 'Pravoslavny katedralni chram sv. Cyrila a Metodeje Resslova Praha.jpg', 'Cathédrale Saints-Cyrille-et-Méthode de Prague', 25),
        // prettier-ignore
        p('Q1630131', 'Mur Lennon', 'monument', ['monuments', 'history', 'photo'], 50.08624, 14.40695, 2, 'Le mur Lennon (en tchèque : Lennonova zeď) ou « Lennon Wall » est un mémorial informel à John Lennon à Prague, en République tchèque. Depuis les années 1980, il recueille des hommages sous la forme de graffitis.', 'JohnLennonWall.jpg', 'Mur Lennon', 25),
        // prettier-ignore
        p('Q569877', 'Palais Wallenstein', 'monument', ['monuments', 'history', 'photo'], 50.09, 14.40667, 2, 'Le palais Wallenstein (en tchèque : Valdštejnský palác) est un palais construit dans le quartier de Malá Strana à Prague en Tchéquie. C\'est un très bel exemple d\'architecture baroque dans sa première phase. Depuis 1992, il abrite le siège du Sénat tchèque.', 'Valdstejnsky Palace Lobkowicz wing.jpg', 'Palais Wallenstein', 24),
        // prettier-ignore
        p('Q521155', 'Théâtre des États', 'monument', ['localCulture', 'monuments'], 50.08611, 14.42389, 2, 'Le théâtre des États (en tchèque : Stavovské divadlo) est une salle de théâtre d\'architecture baroque située à Prague et dont le nom rappelle la division en trois ordres (ou états) de la couronne de Bohême.', 'Praha Stavovské divadlo 5.jpg', 'Théâtre des États', 24),
        // prettier-ignore
        p('Q12256', 'Tour de Petřín', 'monument', ['monuments', 'history', 'photo'], 50.0835, 14.39507, 2, 'La tour de Petřín (en tchèque Petřínská rozhledna) est une tour en acier, d\'une hauteur de 63 mètres qui domine la ville de Prague.', 'Prague 07-2016 View from Lesser Town Nicholas Church img5.jpg', 'Tour de Petřín', 21),
        // prettier-ignore
        p('Q2424070', 'Belvédère de la reine Anne', 'viewpoint', ['viewpoints', 'photo'], 50.09361, 14.40542, 2, 'Le belvédère de la reine Anne (en tchèque : Letohrádek královny Anny), dit aussi maison mathématique (Matematický dům), est un château de la Renaissance dans le jardin royal de Prague, en Tchéquie.', 'Pražský hrad, Letohrádek královny Anny 02.jpg', 'Belvédère de la reine Anne', 19),
        // prettier-ignore
        p('Q1886083', 'Opéra d\'État de Prague', 'monument', ['localCulture', 'monuments'], 50.0806, 14.43278, 2, 'L’opéra d’État de Prague (Státní opera) est un opéra de 1041 places situé à Prague, en Tchéquie. Il abrite une troupe de ballet et d\'opéra parmi les plus reconnues en Europe. À ne pas confondre avec le Théâtre des États de Prague.', 'Státní opera in Prague, 2010.jpg', 'Opéra d\'État de Prague', 19),
        // prettier-ignore
        p('Q4306202', 'Musée Franz-Kafka', 'museum', ['museums', 'history'], 50.08806, 14.41056, 2, 'Le musée Franz-Kafka est un musée situé à Prague dédié à l\'auteur tchèque Franz Kafka. Le musée abrite un certain nombre de livres de Kafka en première édition, ainsi que des lettres originales, des journaux et des dessins créés par Kafka.', 'Kafka Museum - panoramio.jpg', 'Musée Franz-Kafka', 15),
        // prettier-ignore
        p('Q96482839', 'Musée national des Techniques de Prague', 'museum', ['museums', 'history'], 50.0972, 14.42472, 2, 'Le musée national des Techniques de Prague est le plus grand musée des techniques de toute la Tchéquie. Fondé en 1908, il assure la conservation de 3 500 m linéaires d\'archives et d\'environ 250 000 livres.', 'NTM logo detail.JPG', 'Musée national des Techniques de Prague', 15),
        // prettier-ignore
        p('Q2503978', 'Jardin royal', 'park', ['nature', 'family'], 50.09313, 14.40198, 2, 'Le Jardin royal (en tchèque : Královská zahrada), situé dans l\'enceinte du château de Prague, date de la Renaissance et est à l’origine, un jardin d\'acclimatation de plantes exotiques, un champ de tir et un lieu de réception en plein air.', 'Královská zahrada Pražského hradu.jpg', 'Jardin royal (château de Prague)', 13),
        // prettier-ignore
        p('Q813969', 'Musée Bedřich-Smetana', 'museum', ['museums', 'history'], 50.08548, 14.41299, 2, 'Le musée Bedřich-Smetana, ou Muzeum Bedřicha Smetany en tchèque, est un musée de Prague, en République tchèque. Dédié au compositeur Bedřich Smetana, il est situé en bordure de la Vieille Ville, sur les quais de la Vltava, depuis son ouverture le 12 mai 1936.', 'Museo Bedřich Smetana, Praga, República Checa, 2022-07-02, DD 222.jpg', 'Musée Bedřich-Smetana', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('lisbon');
    return {
      city: {
        key: 'lisbon',
        name: 'Lisbonne',
        aliases: ['lisbonne', 'lisboa', 'lisbon'],
        center: { latitude: 38.71, longitude: -9.14 },
        timezone: 'Europe/Lisbon',
      },
      places: [
        // prettier-ignore
        p('Q7875112', 'Estádio da Luz', 'monument', ['sport', 'monuments'], 38.75268, -9.18468, 3, 'L\'Estádio da Luz (stade de la Luz), officiellement Estádio do Sport Lisboa e Benfica, est le stade de football du SL Benfica, club de Lisbonne, au Portugal.', 'Estadio da Luz 2012 ground.jpg', 'Estádio da Luz', 48),
        // prettier-ignore
        p('Q721152', 'Pont du 25-Avril', 'monument', ['monuments', 'history', 'photo'], 38.69963, -9.17753, 3, 'Le pont du 25-Avril (en portugais : Ponte 25 de Abril) est un pont suspendu au-dessus du Tage, situé à Lisbonne, au Portugal.', 'Ponte 25 de Abril Lisboa.jpg', 'Pont du 25-Avril', 33),
        // prettier-ignore
        p('Q432290', 'Cathédrale Sainte-Marie-Majeure de Lisbonne', 'church', ['monuments', 'history'], 38.70972, -9.13306, 3, 'La cathédrale Sainte-Marie-Majeure de Lisbonne (en portugais : Igreja de Santa Maria Maior puis aujourd\'hui Sé Patriarcal de Lisboa) est la cathédrale de Lisbonne, la plus ancienne église de la ville et le siège du patriarcat de Lisbonne.', 'West facade of Lisbon Cathedral (retouched).jpg', 'Cathédrale Sainte-Marie-Majeure de Lisbonne', 31),
        // prettier-ignore
        p('Q1133712', 'Padrão dos Descobrimentos', 'monument', ['monuments', 'history', 'photo'], 38.69361, -9.20572, 3, 'Le Padrão dos Descobrimentos (en français : le « Monument aux Découvertes ») est un imposant monument portugais situé dans le quartier de Belém à Lisbonne, sur la rive droite septentrionale du Tage.', 'Lisboa January 2015-49a.jpg', 'Padrão dos Descobrimentos', 31),
        // prettier-ignore
        p('Q999002', 'Praça do Comércio', 'monument', ['monuments', 'history', 'photo'], 38.7077, -9.13638, 3, 'La Praça do Comércio (« Place du Commerce » en français) est une célèbre place du quartier de Baixa à Lisbonne. La place a été nommée Praça do Comércio, la Place du Commerce, pour indiquer sa nouvelle fonction dans l\'économie de Lisbonne.', 'View of Praça do Comércio from the river.jpg', 'Praça do Comércio', 31),
        // prettier-ignore
        p('Q212459', 'Musée national d\'Art ancien', 'museum', ['museums', 'art'], 38.7053, -9.16072, 2, 'Le musée national d\'Art ancien (en portugais : Museu Nacional de Arte Antiga) ou musée des Fenêtres vertes (Museu das Janelas Verdes) est un musée d\'art situé à Lisbonne, au Portugal.', 'MNAA.jpg', 'Musée national d\'Art ancien', 25),
        // prettier-ignore
        p('Q3115759', 'Mosquée centrale de Lisbonne', 'church', ['monuments', 'history'], 38.73555, -9.15853, 2, 'La mosquée centrale de Lisbonne (en portugais : Mesquita Central de Lisboa) est un sanctuaire islamique de la ville de Lisbonne, capitale du Portugal. Le plus grand temple musulman du pays est situé sur l\'avenue José Malhoa, à proximité de la place d\'Espagne.', 'Mesquita Central de Lisboa Joao Paulo Conceiçao 2.jpg', 'Mosquée centrale de Lisbonne', 20),
        // prettier-ignore
        p('Q1464499', 'Palais de São Bento', 'monument', ['monuments', 'history', 'photo'], 38.71182, -9.15323, 2, 'Le palais de São Bento (Palácio de São Bento en portugais) est le nom communément donné au bâtiment qui abrite l\'Assemblée de la République portugaise, situé dans le centre-ville de Lisbonne.', null, 'Palais de São Bento', 20),
        // prettier-ignore
        p('Q623228', 'Aqueduc des Eaux Libres', 'monument', ['monuments', 'history', 'photo'], 38.72667, -9.16667, 2, 'L\'aqueduc des Eaux Libres (aqueduto das Águas Livres) est un système complexe de collecte, d\'approvisionnement et de distribution des eaux de la ville de Lisbonne, Portugal.', 'Aqueduto das Águas Livres (1).jpg', 'Aqueduc des Eaux Libres', 18),
        // prettier-ignore
        p('Q1776168', 'Monastère de Saint-Vincent de Fora', 'church', ['monuments', 'history'], 38.71472, -9.12778, 2, 'Le monastère Saint-Vincent hors-les-murs (Igreja de São Vicente da Fora en portugais) est une église et un monastère portugais augustin situé dans la ville de Lisbonne. C\'est l\'architecte italien Filippo Terzi qui érigea de 1582 à 1627 le monastère actuel.', 'Igreja e Mosteiro de São Vicente de Fora.jpg', 'Monastère de Saint-Vincent de Fora', 18),
        // prettier-ignore
        p('Q1478288', 'Palais national d\'Ajuda', 'monument', ['monuments', 'history', 'photo'], 38.7075, -9.19778, 2, 'Le Palais national d\'Ajuda, ou Palais de Notre-Dame d\'Ajuda, est un monument national portugais, situé dans la paroisse d\'Ajuda, à Lisbonne.', 'Main façade of Palácio Nacional da Ajuda 043.jpg', 'Palais national d\'Ajuda', 18),
        // prettier-ignore
        p('Q1549270', 'Rossio', 'monument', ['monuments', 'history', 'photo'], 38.7139, -9.13944, 2, 'Le Rossio est le nom historique de la place Don Pedro IV (en portugais : Praça de D. Pedro IV) à Lisbonne au Portugal.', 'Praça Don Pedro IV (Rossio).jpg', 'Rossio', 18),
        // prettier-ignore
        p('Q637590', 'Arc de triomphe de la rue Augusta', 'monument', ['monuments', 'history', 'photo'], 38.7084, -9.1368, 2, 'L\'arc de triomphe de la rue Augusta est un arc de triomphe situé à l\'extrémité nord de la Praça do Comércio, dans le prolongement de la rue Augusta à Lisbonne, au Portugal.', 'Lisbon Praça do Comércio BW 2018-10-03 13-33-44 s.jpg', 'Arc de triomphe de la rue Augusta', 17),
        // prettier-ignore
        p('Q2657972', 'Basilique d\'Estrela', 'church', ['monuments', 'history'], 38.71333, -9.16056, 2, 'La basilique d\'Estrela (en portugais : Basílica da Estrela), ou basilique royale et couvent du Sacré-Cœur de Jésus, est une église catholique de style baroque, située à Lisbonne, au Portugal.', 'Main facade of Basílica da Estrela 57.jpg', 'Basilique d\'Estrela', 17),
        // prettier-ignore
        p('Q1470414', 'Couvent des Carmes de Lisbonne', 'church', ['monuments', 'history'], 38.71215, -9.14028, 2, 'Le couvent des Carmes (Convento do Carmo en portugais) est situé sur le Largo do Carmo à Lisbonne, au Portugal. Il domine le Rossio.', 'Nave of Igreja do Convento do Carmo (Lisbon) 81.jpg', 'Couvent des Carmes de Lisbonne', 17),
        // prettier-ignore
        p('Q1954384', 'Musée national d\'Archéologie de Lisbonne', 'museum', ['museums', 'history'], 38.69728, -9.20706, 2, 'Le musée national d\'Archéologie de Lisbonne (en portugais : Museu Nacional de Arqueologia do Dr. Leite de Vasconcelos) a été fondé à Lisbonne en 1893, à l\'initiative de José Leite de Vasconcelos, sous le nom de Museu Etnográfico Português.', 'Museo Nacional de Arqueología. Lisboa.jpg', 'Musée national d\'Archéologie de Lisbonne', 17),
        // prettier-ignore
        p('Q1262183', 'Musée de l\'Électricité', 'museum', ['museums', 'history'], 38.69556, -9.19611, 2, 'Le musée de l\'Électricité est un musée créé en 1990 par la compagnie d\'électricité portugaise Energias de Portugal (EDP). Entièrement consacré à l\'électricité, il est situé à Lisbonne dans une ancienne centrale thermique Central Tejo.', 'Exterior of Museu da Electricidade 16.jpg', 'Musée de l\'Électricité (Lisbonne)', 15),
        // prettier-ignore
        p('Q959567', 'Praça dos Restauradores', 'monument', ['monuments', 'history', 'photo'], 38.71583, -9.14167, 2, 'La place des Restaurateurs (en portugais Praça dos Restauradores) est une place de Lisbonne, capitale du Portugal. Elle est située à l\'extrémité sud-est de l\'avenue de la Liberté (Avenida da Liberdade), non loin de la place Rossio.', 'Lisboa - Praça dos Restauradores (53868860069).jpg', 'Praça dos Restauradores', 15),
        // prettier-ignore
        p('Q1540177', 'Musée de la Marine', 'museum', ['museums', 'history'], 38.6971, -9.20814, 2, 'Le musée de la Marine de Lisbonne (en portugais : museu de Marinha) est un musée consacré à l\'histoire de la marine et de la construction navale au Portugal. Il a été fondé par le roi Louis Ier le 22 juillet 1863.', '2002-10-26 11-15 (Andalusien & Lissabon 268) Lissabon, Belém, Mosteiro dos Jerónimos.jpg', 'Musée de la Marine (Lisbonne)', 14),
        // prettier-ignore
        p('Q2034183', 'Parc Eduardo VII', 'park', ['nature', 'family'], 38.72826, -9.15283, 2, 'Le parc Eduardo VII (en portugais Parque Eduardo VII) est un parc public à Lisbonne, au Portugal. Il est situé au centre de la ville, au nord de l\'Avenida da Liberdade et de la Place du Marquis de Pombal, et s\'étend sur 26 hectares.', 'Lisbon Pombal Sqaure P1000835.JPG', 'Parc Eduardo VII', 14),
        // prettier-ignore
        p('Q1305091', 'Praça da Figueira', 'monument', ['monuments', 'history', 'photo'], 38.71278, -9.13889, 2, 'La Praça da Figueira (« place du figuier ») est une grande place carrée du centre de Lisbonne, au Portugal. Elle fait partie du quartier Baixa pombalina. On y trouve notamment l\'ancienne pâtisserie Confeitaria Nacional.', 'Praca da Figueira Lisboa.JPG', 'Praça da Figueira', 14),
        // prettier-ignore
        p('Q2065139', 'Observatoire astronomique de Lisbonne', 'monument', ['monuments', 'history', 'photo'], 38.71054, -9.18751, 2, 'L\'Observatoire astronomique de Lisbonne, situé dans la Tapada da Ajuda à Lisbonne, est une institution reconnue mondialement par la qualité de ses travaux en astronomie de position et cela depuis la deuxième moitié du XIXe siècle.', 'Fotooal.jpg', 'Observatoire astronomique de Lisbonne', 13),
        // prettier-ignore
        p('Q14040866', 'Parc forestier de Monsanto', 'park', ['nature', 'family'], 38.71972, -9.20306, 2, 'Le parc forestier de Monsanto est situé à l\'ouest du centre-ville de Lisbonne réparti sur plusieurs freguesias : Campolide, São Domingos de Benfica, Benfica, Alcântara, Ajuda, Santa Maria de Belém et São Francisco Xavier.', 'Monsanto 6.JPG', 'Parc forestier de Monsanto', 13),
        // prettier-ignore
        p('Q1807096', 'Place du Marquis de Pombal', 'monument', ['monuments', 'history', 'photo'], 38.72536, -9.1487, 2, 'La Place du Marquis de Pombal (en portugais Praça Marquês de Pombal) est une place de Lisbonne située entre l\'avenue de la Liberté (Avenida da Liberdade) et le parc Eduardo VII (Parque Eduardo VII).', 'Lisboa, Praça do Marquês de Pombal (7).jpg', 'Place du Marquis de Pombal', 13),
        // prettier-ignore
        p('Q3113484', 'Synagogue de Lisbonne', 'church', ['monuments', 'history'], 38.7203, -9.1532, 2, 'La synagogue Shaaré Tikva de Lisbonne a été inaugurée le 18 mai 1904 (5 Sivan 5664). Le nom de la synagogue signifie « les portes de l\'espoir ». Elle est de rite séfarade-marocain, typique de la péninsule Ibérique.', 'Fachada da sinagoga Shaare Tikva, em Lisboa.jpg', 'Synagogue de Lisbonne', 13),
        // prettier-ignore
        p('Q116125', 'Théâtre national Dona Maria II', 'monument', ['localCulture', 'monuments'], 38.71479, -9.1398, 2, 'Le Théâtre national Dona Maria II (en portugais : Teatro Nacional D. Maria II) est un théâtre situé à Lisbonne au Portugal, sur le Rossio, dans le cœur historique de la vieille ville. Le théâtre compte parmi les salles les plus prestigieuses du pays.', 'Pça. do Rossio - Lisboa (Portugal).jpg', 'Théâtre national Dona Maria II', 13),
        // prettier-ignore
        p('Q220063', 'Zoo de Lisbonne', 'zoo', ['funParks', 'family', 'nature'], 38.74491, -9.17148, 2, 'Le zoo de Lisbonne est un parc zoologique portugais situé au nord de Lisbonne, dans la freguesia de São Domingos de Benfica. Créé en 1884, il présente sur 22 hectares près de 2 000 animaux de 300 espèces.', 'Jardim Zoologico Lisboa 1.JPG', 'Zoo de Lisbonne', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('venice');
    return {
      city: {
        key: 'venice',
        name: 'Venise',
        aliases: ['venise', 'venezia', 'venice'],
        center: { latitude: 45.4398, longitude: 12.3319 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q172988', 'Basilique Saint-Marc de Venise', 'church', ['monuments', 'history'], 45.4344, 12.3398, 4, 'La basilique cathédrale Saint-Marc (en italien : Basilica Cattedrale di San Marco), est la plus importante basilique de Venise.', 'Venezia Basilica di San Marco Fassade 2.jpg', 'Basilique Saint-Marc de Venise', 62),
        // prettier-ignore
        p('Q189883', 'Palais des Doges', 'monument', ['monuments', 'history', 'photo'], 45.43384, 12.34028, 4, 'Le palais des Doges (en italien : Palazzo Ducale) est un palais vénitien de styles gothique et Renaissance situé sur la place Saint-Marc.', '(Venice) Doge\'s Palace facing the sea.jpg', 'Palais des Doges', 59),
        // prettier-ignore
        p('Q52505', 'Pont du Rialto', 'monument', ['monuments', 'history', 'photo'], 45.43601, 12.32842, 3, 'Le pont du Rialto (Ponte di Rialto) est l\'un des quatre ponts qui traversent le Grand Canal de Venise, avec le pont de l\'Académie (Ponte dell\'Accademia), le pont des Déchaussés (Ponte degli Scalzi), et le tout nouveau pont de la Constitution (Ponte della…', 'Rialto Bridge 1 (7224051360).jpg', 'Pont du Rialto', 51),
        // prettier-ignore
        p('Q52517', 'Pont des Soupirs', 'monument', ['monuments', 'history', 'photo'], 45.43417, 12.34111, 3, 'Le pont des Soupirs ou Ponte dei sospiri, construit au début du XVIIe siècle est l\'un des nombreux ponts de Venise en Italie.', 'Antonio Contin - Ponte dei sospiri (Venice).jpg', 'Pont des Soupirs', 50),
        // prettier-ignore
        p('Q52531', 'Basilique Santa Maria della Salute de Venise', 'church', ['monuments', 'history'], 45.43045, 12.33464, 3, 'La basilique Santa Maria della Salute (Sainte-Marie-du-Salut) est une église de Venise située à l\'extrémité sud du Grand Canal. La sacristie renferme de nombreux tableaux, dont les célèbres Noces de Cana du Tintoret.', 'Santa Maria della Salute from Hotel Monaco.jpg', 'Basilique Santa Maria della Salute de Venise', 44),
        // prettier-ignore
        p('Q338330', 'Galeries de l\'Académie de Venise', 'museum', ['museums', 'art'], 45.43124, 12.32798, 3, 'Les galeries de l\'Académie (Gallerie dell\'Accademia) rassemblent la plus importante collection au monde de peintures vénitiennes, datant du XIVe siècle au XVIIIe siècle.', 'Accademia (Venice).jpg', 'Galeries de l\'Académie de Venise', 41),
        // prettier-ignore
        p('Q820872', 'Ca\' d\'Oro', 'museum', ['museums', 'art'], 45.44068, 12.33386, 3, 'La Ca\' d\'Oro est l\'un des palais les plus connus du Grand Canal dans le sestiere (quartier) du Cannaregio (N.A.3933) à Venise.', 'Ca\' d\'Oro facciata.jpg', 'Ca\' d\'Oro', 34),
        // prettier-ignore
        p('Q126327', 'Île de San Giorgio Maggiore', 'church', ['monuments', 'history'], 45.42833, 12.34416, 3, 'L’île de San Giorgio Maggiore, parfois appelée en français, Saint-Georges-Majeur, est une île de Venise, située face au palais des Doges, à l\'entrée du Grand Canal.', 'San Giorgio.png', 'Île de San Giorgio Maggiore', 33),
        // prettier-ignore
        p('Q224961', 'Basilique Sainte-Marie-Glorieuse-des-Frères de Venise', 'church', ['monuments', 'history'], 45.4368, 12.32645, 3, 'La basilique Sainte-Marie-Glorieuse-des-Frères (en italien : basilica di Santa Maria Gloriosa dei Frari, appelée communément I Frari), est une des principales églises de Venise. Elle est située sur le Campo dei Frari, dans le sestiere de San Polo.', 'Basilica di Santa Maria dei Frari - Venezia.jpg', 'Basilique Sainte-Marie-Glorieuse-des-Frères de Venise', 31),
        // prettier-ignore
        p('Q830807', 'Église du Rédempteur de Venise', 'church', ['monuments', 'history'], 45.4249, 12.33238, 3, 'L\'église du Rédempteur (Basilica del Redentore) est une église vénitienne (Vénétie en Italie), située sur l\'île de la Giudecca, conçue et commencée en 1577 par l\'architecte Andrea Palladio, et terminée par Antonio da Ponte en 1592.', 'Chiesa del Redentore retouched.jpg', 'Église du Rédempteur de Venise', 31),
        // prettier-ignore
        p('Q1791020', 'San Lazzaro degli Armeni', 'church', ['monuments', 'history'], 45.41198, 12.36142, 2, 'San Lazzaro degli Armeni (en français littéralement « Saint-Lazare des Arméniens » ; en vénitien San Làzaro dei Armeni ; en arménien Սուրբ Ղազար կղզի, « île Saint-Lazare ») est à la fois un monastère arménien catholique et la petite île dans la lagune de…', 'San Lazzaro degli Armeni, Venice aerial photo 2013.jpg', 'San Lazzaro degli Armeni', 28),
        // prettier-ignore
        p('Q957551', 'Ca\' Foscari', 'monument', ['monuments', 'history', 'photo'], 45.43446, 12.3266, 2, 'Le Ca’ Foscari est un célèbre palais de style gothique situé à Venise dans le sestiere de Dorsoduro. Il se trouve sur la plus grande boucle du Grand Canal. Il est le siège de l\'université Ca\' Foscari Venise.', '(Venice) Ca\' Foscari.jpg', 'Ca\' Foscari', 27),
        // prettier-ignore
        p('Q1134699', 'Pont de la Liberté', 'monument', ['monuments', 'history', 'photo'], 45.44861, 12.30722, 2, 'Le pont de la Liberté, ou Ponte della Libertà en italien, relie le centre historique de la commune de Venise à ses municipalités de terre ferme, situées au nord-ouest de la lagune.', 'Venise Aero Pont de la Liberté.jpg', 'Pont de la Liberté (Venise)', 25),
        // prettier-ignore
        p('Q1049033', 'Collection Peggy-Guggenheim', 'museum', ['museums', 'history'], 45.43056, 12.33111, 2, 'La collection Peggy-Guggenheim est un ensemble d\'œuvres d\'art accumulées par la collectionneuse et mécène Peggy Guggenheim (1898-1979) au cours de sa vie, et exposées au palais Venier dei Leoni à Venise.', 'Guggenheim Venedig.jpg', 'Collection Peggy-Guggenheim', 24),
        // prettier-ignore
        p('Q907964', 'Palais Grassi', 'museum', ['museums', 'art'], 45.43369, 12.32781, 2, 'Le palais Grassi est un des plus importants et derniers palais construits à Venise au XVIIIe siècle au cœur de la ville, au bord du Grand Canal.', 'Palais Grassi.jpg', 'Palais Grassi', 24),
        // prettier-ignore
        p('Q52501', 'Pont de la Constitution', 'monument', ['monuments', 'history', 'photo'], 45.43887, 12.31943, 2, 'Le pont de la Constitution (Ponte della Costituzione en italien, di Calatrava pour les Vénitiens) est le dernier des quatre ponts construit sur le Grand Canal de Venise. Il relie les quartiers de Cannaregio et de Santa Croce.', 'Calatrava, Venezia.jpg', 'Pont de la Constitution', 24),
        // prettier-ignore
        p('Q182708', 'Fondaco dei Turchi', 'monument', ['monuments', 'history', 'photo'], 45.442, 12.32868, 2, 'L\'entrepôt des Turcs, en italien, Fondaco dei Turchi (en vénitien Fontego dei Turchi) est un édifice de style vénéto-gothique, situé dans le quartier de Santa Croce, le long du Grand Canal à Venise en Italie.', 'Fondaco dei Turchi.jpg', 'Fondaco dei Turchi', 21),
        // prettier-ignore
        p('Q1470912', 'Musée Correr', 'museum', ['museums', 'art'], 45.434, 12.338, 2, 'Le musée Correr (en italien : Museo Correr) est le musée municipal de Venise, en Italie.', 'Venezia piazza s.Marco.JPG', 'Musée Correr', 21),
        // prettier-ignore
        p('Q966625', 'Tour de l\'Horloge', 'monument', ['monuments', 'history', 'photo'], 45.43472, 12.33889, 2, 'La tour de l\'Horloge est un bâtiment Renaissance situé sur la place Saint-Marc à Venise.', '0 Venise, la Tour de l\'Horloge - Place Saint-Marc (1).JPG', 'Tour de l\'Horloge (Venise)', 21),
        // prettier-ignore
        p('Q1259067', 'Fontego dei Tedeschi', 'monument', ['monuments', 'history', 'photo'], 45.43824, 12.33673, 2, 'La Fondago dei Tedeschi ou Fondaco dei Tedeschi (en vénitien Fòntego dei Todeschi, en français : « comptoir des Allemands ») est un édifice de style vénéto-Renaissance situé à Venise en Italie, surplombant le Grand Canal dans une position adjacente au pont…', 'Fontego dei Tedeschi Venedig.jpg', 'Fontego dei Tedeschi', 20),
        // prettier-ignore
        p('Q52508', 'Pont des Déchaussés', 'monument', ['monuments', 'history', 'photo'], 45.44105, 12.32276, 2, 'Le pont des Déchaussés (Ponte degli Scalzi) est l\'un des quatre ponts qui traversent le Grand Canal de Venise, avec le pont du Rialto (Ponte di Rialto), le pont de l\'Académie (Ponte dell\'Accademia) et le nouveau pont de la Constitution (Ponte della…', 'Ponte degli Scalzi (Venice).jpg', 'Pont des Déchaussés', 18),
        // prettier-ignore
        p('Q2931413', 'Punta della Dogana', 'museum', ['museums', 'history'], 45.431, 12.336, 2, 'La Punta della Dogana (« Pointe de la Douane ») est un musée d\'art situé dans les anciennes douanes (« Dogana da Mar » : « douanes de mer ») de Venise. Elle jouxte la basilique Santa Maria della Salute de Venise.', '0 Venise, Canal della Giudecca, Dogana, Santa. Maria della Salute et Canal Grande.JPG', 'Punta della Dogana', 18),
        // prettier-ignore
        p('Q1270723', 'Scuola Grande de San Rocco', 'museum', ['museums', 'history'], 45.43657, 12.32531, 2, 'La Scuola Grande de San Rocco fut l\'une des plus riches Scuole de Venise, une institution reconnue par le Conseil des Dix, dont le rôle a été de lutter contre les épidémies de peste et destinée à aider la population.', 'Scuola Grande di San Rocco (Venice).jpg', 'Scuola Grande de San Rocco', 18),
        // prettier-ignore
        p('Q473237', 'Statue du Colleone', 'monument', ['monuments', 'history', 'photo'], 45.4392, 12.3414, 2, 'La statue du Colleone est une statue équestre en bronze représentant le condottiere Bartolomeo Colleoni. Elle se dresse sur le campo dei Santi Giovanni e Paolo à Venise, face à la Basilique San Zanipolo.', 'Bartolomeo Colleoni by Andrea del Verrocchio.jpg', 'Statue du Colleone', 17),
        // prettier-ignore
        p('Q934025', 'Palais Cavalli-Franchetti', 'monument', ['monuments', 'history', 'photo'], 45.43172, 12.32961, 2, 'Le palais Cavalli-Franchetti, ou simplement palais Franchetti, est un bâtiment à Venise situé dans le quartier de San Marco, à proximité immédiate du pont de l\'Accademia. Il s\'étend à l\'arrière du Campo Santo Stefano, près de l\'église San Vidal.', 'Palazzo Cavalli Franchetti (Venice).jpg', 'Palais Cavalli-Franchetti', 16),
        // prettier-ignore
        p('Q1585745', 'Palais Contarini del Bovolo', 'monument', ['monuments', 'history', 'photo'], 45.43479, 12.33449, 2, 'Le palais Contarini del Bovolo (aussi appelé palais Contarini Minelli dal Bovolo) est un petit palais à Venise, fameux pour son escalier extérieur en colimaçon avec de multiples arches, connu comme la Scala Contarini del Bovolo (de l\'escargot).', 'Scala Contarini del Bovolo (Venice).jpg', 'Palais Contarini del Bovolo', 15),
        // prettier-ignore
        p('Q52629', 'Palais Dario', 'monument', ['monuments', 'history', 'photo'], 45.43084, 12.33223, 2, 'Le palais Dario ou Palazzo Dario, est un palais situé entre le palais Barbaro Wolkoff et l\'étroit Rio delle Torreselle sur le Grand Canal dans le sestiere de Dorsoduro de la ville de Venise, en Italie.', 'Venice - Dario\'s Palace.jpg', 'Palais Dario', 15),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('florence');
    return {
      city: {
        key: 'florence',
        name: 'Florence',
        aliases: ['florence', 'firenze'],
        center: { latitude: 43.7717, longitude: 11.2536 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q179900', 'David', 'monument', ['monuments', 'history', 'photo'], 43.7767, 11.25945, 4, 'David est une sculpture de la Renaissance réalisée par Michel-Ange entre 1501 et 1504.', 'Michelangelo\'s David - right view 2.jpg', 'David (Michel-Ange)', 77),
        // prettier-ignore
        p('Q51252', 'Galerie des Offices', 'monument', ['monuments', 'history', 'photo'], 43.76833, 11.25528, 4, 'Le palais des Offices (Palazzo degli Uffizi en italien) est un palais de Florence, en Toscane, abritant dans la galerie des Offices l\'un des patrimoines artistiques les plus célèbres au monde, qui constitue une partie du complexe muséal officiellement…', 'Florence, Italy - panoramio (125).jpg', 'Palais des Offices', 71),
        // prettier-ignore
        p('Q191739', 'Cathédrale Santa Maria del Fiore', 'church', ['monuments', 'history'], 43.77306, 11.25694, 4, 'La cathédrale de Florence (en italien : Duomo di Firenze) ou cathédrale Sainte-Marie-de-la-Fleur (Cattedrale Santa Maria del Fiore), baptisée ainsi en rapport au lys de Florence, est la cathédrale du XIIIe siècle de l\'archidiocèse de Florence à Florence en…', 'Florence Duomo from Michelangelo hill.jpg', 'Cathédrale Santa Maria del Fiore', 69),
        // prettier-ignore
        p('Q29286', 'Palais Pitti', 'museum', ['museums', 'art'], 43.76515, 11.25001, 4, 'Le palais Pitti est un palais de style Renaissance situé à Florence, en Italie. Il a été érigé dans le quartier Oltrarno (rive ouest du fleuve Arno), non loin du Ponte Vecchio.', 'Palazzo Pitti nel tardo pomeriggio.jpg', 'Palais Pitti', 57),
        // prettier-ignore
        p('Q208633', 'Ponte Vecchio', 'monument', ['monuments', 'history', 'photo'], 43.76799, 11.25319, 3, 'Le Ponte Vecchio est un pont bâti de Florence, en Italie. Édifié au XIVe siècle, il est à la fois la galerie marchande, la rue piétonne et le pont le plus ancien, le plus célèbre et le plus touristique de la ville, dont il est un des emblèmes.', 'Ponte Vecchio sobre el río Arno, Florencia, Italia, 2022-09-19, DD 02.jpg', 'Ponte Vecchio', 49),
        // prettier-ignore
        p('Q51177', 'Basilique Santa Croce de Florence', 'church', ['monuments', 'history'], 43.76845, 11.26274, 3, 'La basilique Santa Croce est un édifice religieux catholique située à Florence (en Italie). Sa construction commença le 3 mai 1294 sur les fondations d\'une petite église érigée en 1252 par des franciscains peu après la mort de saint François d\'Assise.', 'ITA Firenze Basilica di Santa Croce 2.jpg', 'Basilique Santa Croce de Florence', 46),
        // prettier-ignore
        p('Q271928', 'Palais de la Seigneurie', 'museum', ['museums', 'art'], 43.76944, 11.25611, 3, 'Le Palazzo Vecchio est l\'hôtel de ville de Florence, chef-lieu de la Toscane en Italie. Ce palais-forteresse, en forme de parallélépipède situé sur la Piazza della Signoria, est un des plus beaux bâtiments de la ville.', 'Piazza della signoria, palazzo vecchio, veduta 01.jpg', 'Palazzo Vecchio', 46),
        // prettier-ignore
        p('Q732511', 'Baptistère Saint-Jean', 'church', ['monuments', 'history'], 43.77306, 11.255, 3, 'Le baptistère Saint-Jean-Baptiste, à Florence, est situé face à la cathédrale Santa Maria del Fiore. Dédié au saint patron de la ville de Florence, le baptistère a été élevé au rang de basilique mineure.', 'Firenze Battistero di San Giovanni Esterno 04.jpg', 'Baptistère Saint-Jean de Florence', 41),
        // prettier-ignore
        p('Q270474', 'Stade Artemio-Franchi', 'monument', ['sport', 'monuments'], 43.78082, 11.28226, 3, 'Le stade Artemio-Franchi est le plus grand stade de la ville de Florence en Italie. Il est utilisé par le club de football l\'ACF Fiorentina. Il offre une capacité de 45 809 places assises.', 'Firenze, stadio artemio franchi, campo da gioco, 10,0.jpg', 'Stade Artemio-Franchi (Florence)', 41),
        // prettier-ignore
        p('Q388448', 'Musée national du Bargello', 'museum', ['museums', 'art'], 43.7704, 11.25801, 3, 'Le musée national du Bargello est un musée de Florence installé depuis 1865 dans le palais du Bargello qui lui donne son nom, avec des collections de sculptures gothiques et de la Renaissance, qui sont les plus importantes d\'Italie et qui sont considérées…', 'Palazzo del bargello visto da piazza san firenze.JPG', 'Musée national du Bargello', 39),
        // prettier-ignore
        p('Q51175', 'Basilique Santa Maria Novella', 'church', ['monuments', 'history'], 43.7743, 11.24937, 3, 'L\'église Santa Maria Novella, la première basilique de Florence, en Toscane (Italie), est située sur la Piazza Santa Maria Novella.', 'Florencia - Firenze - Basilica de Santa Maria Novella - Exterior - 01.jpg', 'Basilique Santa Maria Novella', 37),
        // prettier-ignore
        p('Q856419', 'Bibliothèque Laurentienne', 'monument', ['monuments', 'history', 'photo'], 43.77466, 11.25454, 3, 'La bibliothèque Laurentienne (Biblioteca Medicea Laurenziana en italien) est une bibliothèque publique d\'État située dans l\'enceinte du monastère de la basilique San Lorenzo de Florence, contenant plus de 11 000 manuscrits et 4 500 premiers livres imprimés.', 'Medicibib.jpg', 'Bibliothèque Laurentienne', 37),
        // prettier-ignore
        p('Q573881', 'Basilique San Lorenzo', 'church', ['monuments', 'history'], 43.775, 11.25389, 3, 'La basilique San Lorenzo est l\'un des principaux lieux de culte catholique de Florence, situé sur la place du même nom dans le centre historique de la ville.', 'Florencia, Italia - panoramio (2).jpg', 'Basilique San Lorenzo de Florence', 35),
        // prettier-ignore
        p('Q888825', 'Jardin de Boboli', 'park', ['nature', 'family'], 43.7618, 11.24661, 3, 'Le jardin de Boboli (en italien : Giardino di Boboli) est un parc historique de la ville de Florence, adjacent au palais Pitti, de la Porta Romana au Forte Belvedere.', 'Jardín de Bóboli, Florencia, Italia, 2022-09-19, DD 26.jpg', 'Jardin de Boboli', 32),
        // prettier-ignore
        p('Q521619', 'Palais Strozzi', 'monument', ['monuments', 'history', 'photo'], 43.7713, 11.25239, 3, 'Le palais Strozzi (en italien, Palazzo Strozzi) est un chef-d\'œuvre de l\'architecture civile de la Renaissance italienne situé à Florence, qui donne sur la piazza Strozzi, la via Tornabuoni, la via Porta Rossa et la via degli Strozzi, une voie privée entre…', 'Palais Strozzi - Florence (IT52) - 2022-08-31 - 1.jpg', 'Palais Strozzi', 30),
        // prettier-ignore
        p('Q911047', 'Palais Medici-Riccardi', 'museum', ['museums', 'history'], 43.77529, 11.25599, 2, 'Le palais Medici-Riccardi (en italien : Palazzo Medici Riccardi) est l\'un des palais Renaissance de la ville de Florence. Il est acquis par la famille Riccardi en 1659, et appartient actuellement à la ville.', 'Palazzo Medici Riccardi.JPG', 'Palais Medici-Riccardi', 29),
        // prettier-ignore
        p('Q844337', 'Basilique San Miniato al Monte', 'church', ['monuments', 'history'], 43.75944, 11.265, 2, 'La basilique San Miniato al Monte, située dans le quartier de l\'Oltrarno, à Florence, en Toscane (Italie), est une basilique de style roman toscan élevée en hommage au premier martyr de la ville, saint Miniat, enseveli à cet emplacement au IIIe siècle,…', 'Sanminiato.jpg', 'Basilique San Miniato al Monte', 27),
        // prettier-ignore
        p('Q637237', 'Musée archéologique national de Florence', 'museum', ['museums', 'history'], 43.77622, 11.26225, 2, 'Le Musée archéologique national de Florence se trouve dans un palais construit en 1620 par Giulio Parigi pour être la résidence de la princesse Marie-Madeleine d\'Autriche, sur la place Santissima Annunziata.', 'Museo archeologico nazionale, ingresso 01.JPG', 'Musée archéologique national (Florence)', 22),
        // prettier-ignore
        p('Q1200696', 'Museo dell\'Opera del Duomo', 'museum', ['museums', 'art'], 43.7727, 11.25582, 2, 'Le museo dell\'Opera del Duomo est le musée de l\'Œuvre de la cathédrale Santa Maria del Fiore et du baptistère Saint-Jean-Baptiste dans la commune de Florence. Il accueille les traces des projets successifs et les œuvres d\'art déplacées au cours des siècles.', 'Museum Facade Opera del Duomo 2015.jpg', 'Museo dell\'Opera del Duomo (Florence)', 21),
        // prettier-ignore
        p('Q1668196', 'Musée Galilée', 'museum', ['museums', 'history'], 43.76768, 11.25602, 2, 'Le musée Galilée (autrefois Institut et musée d’histoire de la science, en italien, Istituto e Museo di Storia della Scienza) est un des musées de la ville de Florence, capitale de la Toscane (Italie). Il contient également son institut.', 'Palazzo Castellani esterno.jpg', 'Musée Galilée', 21),
        // prettier-ignore
        p('Q2418618', 'Casa Buonarroti', 'museum', ['museums', 'art'], 43.76981, 11.26359, 2, 'La Casa Buonarroti est un musée de Florence, consacré à Michel-Ange et situé dans le palazzo de la famille Buonarroti, à l\'angle de la Via Ghibellina et de la Via Buonarroti.', '3035 - Firenze - Busto sopra l\'ingresso di Casa Buonarroti - Foto Giovanni Dall\'Orto, 28-Oct-2007.jpg', 'Casa Buonarroti', 20),
        // prettier-ignore
        p('Q631933', 'Observatoire d\'Arcetri', 'monument', ['monuments', 'history', 'photo'], 43.75059, 11.25443, 2, 'L\'Observatoire d\'Arcetri (Osservatorio Astrofisico di Arcetri) est un observatoire astronomique professionnel italien appartenant à l\'Istituto nazionale di astrofisica.', 'Osservatorio di arcetri, planetario 01.JPG', 'Observatoire d\'Arcetri', 17),
        // prettier-ignore
        p('Q2094778', 'Villa Medicea di Castello', 'monument', ['monuments', 'history', 'photo'], 43.81944, 11.22817, 2, 'La Villa Medicea di Castello est une villa médicéenne qui se situe dans la zone collinaire de Castello à Florence.', 'Villa Castello Florence Apr 2008 (37).JPG', 'Villa Medicea di Castello', 17),
        // prettier-ignore
        p('Q1348158', 'Piazzale Michelangelo', 'monument', ['monuments', 'history', 'photo'], 43.76292, 11.26516, 2, 'L\'esplanade Michel-Ange (Piazzale Michelangelo en italien) à Florence est une place en belvédère qui permet le plus fameux panorama sur toute la ville, près de son centre historique.', 'Blick auf und vom Piazzale Michelangelo (LM28908).jpg', 'Piazzale Michelangelo', 16),
        // prettier-ignore
        p('Q368346', 'Villa Medicea di Careggi', 'monument', ['monuments', 'history', 'photo'], 43.80792, 11.25028, 2, 'La villa Medicea di Careggi est une villa médicéenne, une des plus anciennes ayant appartenu à la famille Médicis et qui se situe sur une colline de la périphérie de Florence, le quartier Careggi.', 'Villa di careggi 01.JPG', 'Villa Medicea di Careggi', 15),
        // prettier-ignore
        p('Q657629', 'Palazzo Davanzati', 'monument', ['monuments', 'history', 'photo'], 43.7702, 11.25286, 2, 'Le Palazzo Davanzati est un palais qui se trouve au 9 via di Porta Rossa à Florence en Toscane (Italie). Il héberge le Museo della Casa Fiorentina Antica.', 'Palazzo davanzati 12.JPG', 'Palazzo Davanzati', 13),
        // prettier-ignore
        p('Q1283790', 'Piazza della Repubblica', 'monument', ['monuments', 'history', 'photo'], 43.77139, 11.25389, 2, 'La Piazza della Repubblica (place de la république) est une des plus importantes places de Florence.', 'Флоренция. - panoramio (17).jpg', 'Piazza della Repubblica (Florence)', 13),
        // prettier-ignore
        p('Q206365', 'Villa Medicea di Fiesole', 'monument', ['monuments', 'history', 'photo'], 43.80572, 11.28912, 2, 'La villa Medicea di Fiesole (ou villa Medici a Fiesole) est une villa médicéenne construite par l\'architecte Michelozzo. C\'est l\'une des plus anciennes, construite entre 1451 et 1457, et la mieux conservée.', 'Villa medici di belcanto, veduta 00.JPG', 'Villa Medicea di Fiesole', 13),
        // prettier-ignore
        p('Q917483', 'Loggia del Mercato Nuovo', 'market', ['markets', 'localFood'], 43.76999, 11.25429, 2, 'La Loggia del Mercato nuovo est un lieu populaire de la ville de Florence, ainsi appelée pour la distinguer du Mercato Vecchio (Vieux marché), qui était situé sur l\'emplacement de la récente Piazza della Repubblica avant son aménagement du XIXe siècle.', 'Firenze-mercato.jpg', 'Loggia del Mercato Nuovo', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('athens');
    return {
      city: {
        key: 'athens',
        name: 'Athènes',
        aliases: ['athenes', 'athens', 'athina'],
        center: { latitude: 37.9667, longitude: 23.7167 },
        heart: { latitude: 37.97637, longitude: 23.72587 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q131013', 'Acropole d\'Athènes', 'monument', ['monuments', 'history', 'photo'], 37.97153, 23.72653, 5, 'L\'acropole d\'Athènes est un plateau rocheux calcaire s\'élevant au centre de la ville d\'Athènes à laquelle elle a longtemps servi de citadelle, de l\'Athènes antique à l\'occupation ottomane, ainsi que de sanctuaire religieux durant l\'Antiquité.', 'Attica 06-13 Athens 50 View from Philopappos - Acropolis Hill.jpg', 'Acropole d\'Athènes', 93),
        // prettier-ignore
        p('Q202487', 'Aréopage', 'viewpoint', ['viewpoints', 'photo'], 37.9725, 23.72306, 4, 'L’Aréopage est le « roc d\'Arès » à Athènes.', 'Areopagus from the Acropolis.jpg', 'Aréopage', 55),
        // prettier-ignore
        p('Q208811', 'Stade panathénaïque', 'monument', ['sport', 'monuments'], 37.96833, 23.74111, 3, 'Le Stade panathénaïque est un stade antique d’Athènes, rénové pour les premiers Jeux olympiques de l’ère moderne, en 1896. Son nom usuel en grec, Καλλιμάρμαρο / Kallimármaro (« d’un beau marbre »), fait référence au marbre dont il est revêtu.', 'At the Panathenaic Stadium of Athens.jpg', 'Stade panathénaïque', 46),
        // prettier-ignore
        p('Q384813', 'Temple d\'Athéna Nikè', 'monument', ['monuments', 'history', 'photo'], 37.9715, 23.7249, 3, 'Le temple d\'Athéna Nikè (grec moderne : Ναός Αθηνάς Νίκης) est un temple grec ionique amphiprostyle tétrastyle qui se dresse sur le bord sud-ouest du plateau de l\'acropole au-dessus du bastion escarpé et adjacent aux Propylées.', 'Athen BW 2017-10-09 13-41-30.jpg', 'Temple d\'Athéna Nikè', 42),
        // prettier-ignore
        p('Q637187', 'Musée archéologique national d\'Athènes', 'museum', ['museums', 'history'], 37.98917, 23.7325, 3, 'Le Musée archéologique national d’Athènes (en grec moderne : Εθνικό Αρχαιολογικό Μουσείο) est le principal musée archéologique de Grèce. Il possède l’une des plus vastes collections d’antiquités grecques au monde.', 'Archäologisches Nationalmuseum Athen.jpg', 'Musée archéologique national d\'Athènes', 41),
        // prettier-ignore
        p('Q1123019', 'Olympiéion', 'monument', ['monuments', 'history', 'photo'], 37.96937, 23.73308, 3, 'L’Olympiéion (grec ancien : Ὀλυμπιεῖον), ou temple de Zeus olympien (grec ancien : Ναὸς τοῦ Ὀλυμπίου Διός), est un vaste temple d\'ordre corinthien à Athènes, dont il reste aujourd’hui quinze colonnes. Sa construction débute au VIe siècle av.', 'Attica 06-13 Athens 25 Olympian Zeus Temple.jpg', 'Olympiéion (Athènes)', 38),
        // prettier-ignore
        p('Q1357713', 'Lycabette', 'viewpoint', ['viewpoints', 'photo'], 37.98194, 23.74306, 3, 'Le Lycabette ou Lykavittós est une colline de l\'Attique appartenant à la chaîne du Pentélique, située à Athènes. La colline a donné son nom au quartier de Lykavittós, qui constitue une sous-partie informelle des quartiers de Kolonáki et Neápoli.', 'Mount Lycabettus.jpg', 'Lycabette', 48),
        // prettier-ignore
        p('Q395367', 'Agora d\'Athènes', 'monument', ['monuments', 'history', 'photo'], 37.975, 23.7225, 3, 'L’Agora d\'Athènes, ou agora classique, est une ancienne place publique d\'Athènes située au pied de la butte de Colonos Agoraios. Créée au VIe siècle av.', null, 'Agora d\'Athènes', 35),
        // prettier-ignore
        p('Q372717', 'Tour des Vents', 'monument', ['monuments', 'history', 'photo'], 37.97418, 23.727, 3, 'La tour des Vents, appelée aussi horloge d\'Andronicos, est une horloge hydraulique antique monumentale d’Athènes, située sur l\'agora romaine.', 'Το Ωρολόγιον του Ανδρονίκου Κυρρήστου στις 16 Σεπτεμβρίου 2019.jpg', 'Tour des Vents', 35),
        // prettier-ignore
        p('Q1137997', 'Place Sýntagma', 'monument', ['monuments', 'history', 'photo'], 37.97556, 23.73472, 3, 'La place Sýntagma est une des places réputées au centre d’Athènes, en Grèce. Elle se situe face à l\'actuel bâtiment du Parlement grec (anciennement place du Vieux Palais). La place est étroitement liée à l\'histoire athénienne et grecque.', 'Syntagma Square (2015).jpg', 'Place Sýntagma', 34),
        // prettier-ignore
        p('Q1227044', 'Théâtre de Dionysos', 'monument', ['localCulture', 'monuments'], 37.97035, 23.72781, 3, 'Le théâtre de Dionysos (grec moderne : Θέατρο του Διονύσου) à Athènes est un des théâtres de la Grèce antique ; il est considéré comme le premier théâtre du monde, berceau du théâtre grec antique et de la tragédie.', 'Theatre of Dionysus Acropolis Athens Greece.jpg', 'Théâtre de Dionysos', 33),
        // prettier-ignore
        p('Q147478', 'Zappéion', 'monument', ['monuments', 'history', 'photo'], 37.97139, 23.73639, 3, 'Le Zappéion (en grec moderne : Ζάππειον μέγαρο) est un monument situé dans le Jardin national d’Athènes, au cœur de la capitale grecque.', 'Attica 06-13 Athens 27 Zappeion.jpg', 'Zappéion', 33),
        // prettier-ignore
        p('Q1125096', 'Pnyx', 'viewpoint', ['viewpoints', 'photo'], 37.97167, 23.71944, 2, 'La Pnyx est une colline du centre d’Athènes, située à l\'ouest de l\'Acropole et surplombant l\'ancienne Agora. Elle est entourée par la colline des Nymphes et celle des Muses.', 'Pnyx-berg2.png', 'Pnyx', 28),
        // prettier-ignore
        p('Q816669', 'Musée Benaki', 'museum', ['museums', 'history'], 37.97583, 23.74028, 2, 'Le musée Benáki (en grec moderne : Μουσείο Μπενάκη) est un musée d\'art et d\'histoire de la Grèce fondé à Athènes par Antónis Benákis en 1930.', 'Benaki Museum, Athens - Joy of Museums - 2.jpg', 'Musée Benaki', 27),
        // prettier-ignore
        p('Q981372', 'Cathédrale de l\'Annonciation d\'Athènes', 'church', ['monuments', 'history'], 37.97528, 23.73, 2, 'La cathédrale métropolitaine d’Athènes ou cathédrale de l’Annonciation (grec moderne : Καθεδρικός Ναός Ευαγγελισμού της Θεοτόκου) est l’église orthodoxe cathédrale de l’archevêque d’Athènes et primat de toute la Grèce.', 'Μητρόπολη Αθηνών 3321.jpg', 'Cathédrale de l\'Annonciation d\'Athènes', 26),
        // prettier-ignore
        p('Q1160691', 'Monument de Lysicrate', 'monument', ['monuments', 'history', 'photo'], 37.97108, 23.72995, 2, 'Le Monument de Lysicrate est un édifice chorégique élevé à Athènes, près de l\'acropole, par le chorège Lysicrate en -335/-334, sous l\'archontat d\'Euainétos, pour commémorer un premier prix qu\'il avait remporté cette année-là au théâtre de Dionysos avec un…', 'The Choragic Monument of Lysicrates on December 12, 2019.jpg', 'Monument de Lysicrate', 25),
        // prettier-ignore
        p('Q1235440', 'Monastiráki', 'neighborhood', ['photo', 'shopping'], 37.97637, 23.72587, 2, 'Monastiráki (grec moderne : Μοναστηράκι, « petit monastère ») est un quartier et une des places de la vieille ville d\'Athènes en Grèce. La zone est célèbre pour son marché aux puces.', 'Πλατεία Μοναστηρακίου 3645.jpg', 'Monastiráki', 55),
        // prettier-ignore
        p('Q646284', 'Jardin national d\'Athènes', 'park', ['nature', 'family'], 37.97417, 23.73833, 2, 'Le jardin national d\'Athènes (en grec moderne : Εθνικός Κήπος), également appelé le jardin Amalia, auparavant connu sous le nom de jardin royal d\'Athènes, est un parc public de 15,4 ha situé au cœur de la capitale grecque.', 'Εθνικός Κήπος.jpg', 'Jardin national d\'Athènes', 22),
        // prettier-ignore
        p('Q1760491', 'Monument de Philopappos', 'monument', ['monuments', 'history', 'photo'], 37.96722, 23.72139, 2, 'Le monument de Philopappos (en grec moderne : Μνημείο Φιλοπάππου) est un monument funéraire élevé entre 114 et 119 au sommet de la colline des Muses, au sud-ouest de l\'acropole d\'Athènes, en l\'honneur du sénateur romain Caius Iulius Antiochus Epiphanes…', 'The upper and lower part of the Philopappos Monument sculpture reliefs.jpg', 'Monument de Philopappos', 22),
        // prettier-ignore
        p('Q582203', 'Palais de la musique d\'Athènes', 'monument', ['localCulture', 'monuments'], 37.98111, 23.75416, 2, 'Le palais de la musique d\'Athènes, également connu sous le nom de Megaron, est une salle de concert située sur l\'avenue Vasilíssis Sofías à Athènes.', 'Christmas Concert of the Athens State Orchestra (18-12-2021) (03).jpg', 'Palais de la musique d\'Athènes', 22),
        // prettier-ignore
        p('Q425754', 'Place Omónia', 'monument', ['monuments', 'history', 'photo'], 37.98417, 23.7278, 2, 'La place Omónia est une des principales places d\'Athènes. En dessous se trouve la station du métro d\'Athènes appelée Omónia, nom qui souvent désigne aussi l\'ensemble du quartier.', 'Πλατεία Ομονοίας, 2026.jpg', 'Place Omónia', 21),
        // prettier-ignore
        p('Q1230253', 'Musée d\'Art cycladique', 'museum', ['museums', 'art'], 37.97583, 23.74194, 2, 'Le musée d\'Art cycladique, en grec moderne : Μουσείο Κυκλαδικής Τέχνης, dit parfois « musée d\'art Goulandrís », est un musée d\'Athènes. Il abrite une importante collection d\'objets du IIIe millénaire av.', 'Cycladic Art Museum, Athens, Greece (New Wing) (3308924199).jpg', 'Musée d\'Art cycladique', 20),
        // prettier-ignore
        p('Q1567576', 'Porte d\'Hadrien', 'monument', ['monuments', 'history', 'photo'], 37.97017, 23.732, 2, 'La porte d\'Hadrien (en grec moderne : Πύλη του Αδριανού) ou l\'arc d\'Hadrien (Αψίδα του Αδριανού) est un monument d\'Athènes situé à environ 500 mètres au sud-est de l\'Acropole, non loin de l\'Olympiéion.', 'Attica 06-13 Athens 24 Arch of Hadrian.jpg', 'Porte d\'Hadrien', 20),
        // prettier-ignore
        p('Q1018775', 'Musée byzantin et chrétien d\'Athènes', 'museum', ['museums', 'art'], 37.967, 23.717, 2, 'Le musée byzantin et chrétien d\'Athènes (en grec moderne : Βυζαντινό και Χριστιανικό Μουσείο) est le principal musée athénien, et l\'un des plus importants de Grèce, pour les collections d\'art de l\'Antiquité tardive et du Moyen Âge byzantin et post-byzantin.', 'BCMA Villa Ilissia.jpg', 'Musée byzantin et chrétien d\'Athènes', 19),
        // prettier-ignore
        p('Q822101', 'Musée d\'histoire nationale d\'Athènes', 'museum', ['museums', 'history'], 37.9775, 23.73278, 2, 'Le musée d\'histoire nationale d\'Athènes (en grec moderne : Εθνικό Ιστορικό Μουσείο) est un musée centré sur l\'histoire de la Grèce de la prise de Constantinople par les Turcs en 1453 à la Seconde Guerre mondiale.', 'Old Parliament Athens.JPG', 'Musée d\'histoire nationale d\'Athènes', 19),
        // prettier-ignore
        p('Q1788831', 'Musée de la Guerre d\'Athènes', 'museum', ['museums', 'history'], 37.97528, 23.74528, 2, 'Le musée de la Guerre (grec moderne : Πολεμικό Μουσείο) est un musée situé à Athènes, en Grèce.', 'Artillery Officer pouch (1852-1868) - Athens War Museum.jpg', 'Musée de la Guerre d\'Athènes', 19),
        // prettier-ignore
        p('Q658339', 'Musée numismatique d\'Athènes', 'museum', ['museums', 'history'], 37.9778, 23.7354, 2, 'Le musée numismatique d’Athènes (en grec moderne : Νομισματικό Μουσείο Αθηνών) se situe dans l’ancienne maison de Heinrich Schliemann, l\'Ilíou Mélathron (Ιλίου Μέλαθρον, « le palais d\'Ilion »), qui fut dessinée par l’architecte allemand Ernst Ziller.', 'Numismatic Museum of Athens 2011.JPG', 'Musée numismatique d\'Athènes', 19),
        // prettier-ignore
        p('Q1167467', 'Pinacothèque nationale d\'Athènes', 'museum', ['museums', 'art'], 37.98667, 23.77833, 2, 'La pinacothèque nationale d’Athènes (en grec moderne : Εθνική Πινακοθήκη), officiellement pinacothèque nationale - musée Aléxandros Soútzos (Εθνική Πινακοθήκη-Μουσείο Αλεξάνδρου Σούτζου), située dans le quartier Pangráti de la capitale grecque, abrite les…', 'National Art Gallery building in Athens.jpg', 'Pinacothèque nationale d\'Athènes', 19),
        // prettier-ignore
        p('Q1628075', 'Cathédrale Saint-Denys-l\'Aréopagite d\'Athènes', 'church', ['monuments', 'history'], 37.9791, 23.73461, 2, 'La cathédrale Saint-Denys-l\'Aréopagite d\'Athènes (en grec moderne : Καθολικός Καθεδρικός Ναός Αγίου Διονυσίου Αρεοπαγίτη) est une cathédrale catholique située à Athènes en Grèce, siège de l\'archidiocèse d\'Athènes. Elle est dédiée à Denys l\'Aréopagite.', 'Άγιος Διονύσιος Αεροπαγίτης 6648.jpg', 'Cathédrale Saint-Denys-l\'Aréopagite d\'Athènes', 17),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('budapest');
    return {
      city: {
        key: 'budapest',
        name: 'Budapest',
        aliases: ['budapest'],
        center: { latitude: 47.4983, longitude: 19.0408 },
        timezone: 'Europe/Budapest',
      },
      places: [
        // prettier-ignore
        p('Q46313', 'Palais de Budavár', 'monument', ['monuments', 'history', 'photo'], 47.49611, 19.03972, 3, 'Le palais de Budavár ou palais de Buda (en hongrois : Budavári Palota ; en allemand : Burgpalast), anciennement appelé palais royal (en hongrois : királyi palota), est le château historique des rois de Hongrie inscrit, conjointement avec Budapest, les…', 'Budavári Palota, ABCDEF épület.jpg', 'Palais de Budavár', 47),
        // prettier-ignore
        p('Q299973', 'Hősök tere', 'monument', ['monuments', 'history', 'photo'], 47.51498, 19.07793, 3, 'La place des Héros est une vaste place publique monumentale de Budapest en Hongrie. Construite pour célébrer les mille ans d\'installation des Magyars dans la plaine de Hongrie, elle est classée au patrimoine mondial par l\'UNESCO.', 'Hősök tere éjszaka - Budapest.jpg', 'Hősök tere', 45),
        // prettier-ignore
        p('Q465534', 'Széchenyi lánchíd', 'monument', ['monuments', 'history', 'photo'], 47.49889, 19.04361, 3, 'Le Széchenyi lánchíd ([ˈseːtʃeːɲi ˈlaːnts.hiːd], en français : « Pont aux chaînes Széchenyi ») ou Lánchíd (« Pont aux chaînes ») est un pont suspendu qui enjambe le Danube à Budapest.', 'Széchenyi Chain Bridge in Budapest at night.jpg', 'Széchenyi lánchíd', 45),
        // prettier-ignore
        p('Q338665', 'Basilique Saint-Étienne de Pest', 'church', ['monuments', 'history'], 47.50083, 19.05389, 3, 'La basilique Saint-Étienne de Pest (en hongrois : Szent István-bazilika) ou église paroissiale de Lipótváros (Lipótvárosi plébániatemplom) est la plus grande église catholique de Budapest, située dans le quartier de Lipótváros.', '20190502 Bazylika św. Stefana w Budapeszcie 1752 2173 DxO.jpg', 'Basilique Saint-Étienne de Pest', 42),
        // prettier-ignore
        p('Q493133', 'Église Notre-Dame-de-l\'Assomption de Budavár', 'church', ['monuments', 'history'], 47.50194, 19.03417, 3, 'L’église Notre-Dame-de-l\'Assomption de Budavár (Budavári Nagyboldogasszony-templom), église du couronnement de Budavár (Budavári Koronázó Főtemplom) ou église Matthias (Mátyás-templom) est l\'un des principaux sanctuaires catholiques de Budapest, située sur…', 'MatyasTemplomFotoThalerTamas20162.JPG', 'Église Notre-Dame-de-l\'Assomption de Budavár', 38),
        // prettier-ignore
        p('Q840886', 'Musée des Beaux-Arts de Budapest', 'museum', ['museums', 'art'], 47.51611, 19.07639, 3, 'Le musée des Beaux-Arts (Szépművészeti Múzeum) est un musée d\'art situé sur la place des Héros à Budapest en face du Műcsarnok à proximité du Városliget. Il a été construit à l\'occasion des festivités du Millénaire de 1896.', 'Museum of Fine Arts Budapest Cézanne exhibition 2012-11-04 cropped.jpg', 'Musée des Beaux-Arts de Budapest', 36),
        // prettier-ignore
        p('Q754397', 'Grande synagogue de Budapest', 'church', ['monuments', 'history'], 47.49583, 19.06028, 3, 'La Grande Synagogue de Budapest (en hongrois : Nagy Zsinagóga, en hébreu : בית הכנס הגדול של בודפשט) ou synagogue de Dohány utca (Dohány utcai zsinagóga) est une synagogue située dans le quartier d\'Erzsébetváros, dans le 7e arrondissement de Budapest,…', 'Budapest grandesynagogue01.jpg', 'Grande synagogue de Budapest', 35),
        // prettier-ignore
        p('Q914141', 'Musée national hongrois', 'museum', ['museums', 'history'], 47.49111, 19.06278, 3, 'Le musée national hongrois est un musée consacré à l\'histoire de la Hongrie. Symbole de la Révolution hongroise de 1848, il est situé à Budapest. L\'édifice est l\'œuvre de Mihály Pollack. Ce site est desservi par la station Kálvin tér : 47 49.', 'Mnmlogo.png', 'Musée national hongrois', 34),
        // prettier-ignore
        p('Q915195', 'Pont de la Liberté', 'monument', ['monuments', 'history', 'photo'], 47.48556, 19.055, 3, 'Le pont de la Liberté (en hongrois : Szabadság híd) est un pont de Budapest. Il franchit le Danube à hauteur du sud du quartier de Gellérthegy. Il relie les 5e et 9e arrondissements côté oriental (Pest) au 11e arrondissement côté occidental (Buda).', 'Szabadság híd (410. számú műemlék) 16.jpg', 'Pont de la Liberté (Budapest)', 33),
        // prettier-ignore
        p('Q577122', 'Gellért-hegy', 'viewpoint', ['viewpoints', 'photo'], 47.48694, 19.0472, 3, 'Le Gellért-hegy ([ˈgɛlleːɾt ˈhɛɟ], littéralement « mont Gellért », en latin : Mons Sancti Gerhardi) est une colline de Budapest.', 'Citadella - Budapest.jpg', 'Gellért-hegy', 46),
        // prettier-ignore
        p('Q372376', 'Maison de la terreur', 'museum', ['museums', 'history'], 47.50694, 19.06528, 3, 'La Maison de la terreur (en hongrois : Terror Háza) est un musée hongrois qui se donne pour objet de retracer l\'histoire des régimes fasciste et communiste en Hongrie.', 'Budapest Haus des Terrors.jpg', 'Maison de la terreur', 30),
        // prettier-ignore
        p('Q927806', 'Palais Sándor', 'monument', ['monuments', 'history', 'photo'], 47.49783, 19.0382, 3, 'Le palais Sándor (en hongrois : Sándor-palota), est un bâtiment de style néo-classique, situé à Budapest, capitale de la Hongrie. Il est la résidence officielle du président de la République depuis 2003.', 'Sándor-palota napsütésben.jpg', 'Palais Sándor', 30),
        // prettier-ignore
        p('Q1092030', 'Château de Vajdahunyad', 'monument', ['monuments', 'history', 'photo'], 47.51528, 19.08222, 2, 'Le château de Vajdahunyad (en hongrois : Vajdahunyad vára) ou Historial architectural (Történelmi Épületcsoport) est un ensemble architectural original situé au bord de l\'étang de Városliget, dans le 14e arrondissement de Budapest.', 'Mujegpalya Ice Rink.jpg', 'Château de Vajdahunyad', 24),
        // prettier-ignore
        p('Q1088467', 'Musée hongrois des Arts décoratifs', 'museum', ['museums', 'art'], 47.4861, 19.06833, 2, 'Le musée hongrois des Arts décoratifs (Magyar Iparművészeti Múzeum) est un musée de Budapest, en Hongrie. Le bâtiment du musée se dresse à proximité du Nagykörút, dans le 9e arrondissement de Budapest.', 'Museum of Applied Arts (Budapest).jpg', 'Musée hongrois des Arts décoratifs', 24),
        // prettier-ignore
        p('Q781659', 'Pont Petőfi', 'monument', ['monuments', 'history', 'photo'], 47.47861, 19.06306, 2, 'Le pont Petőfi est un pont qui franchit le Danube, situé à Budapest, capitale de la Hongrie.', 'Budapest Petofi Bridge.jpg', 'Pont Petőfi', 23),
        // prettier-ignore
        p('Q252452', 'Pont Árpád', 'monument', ['monuments', 'history', 'photo'], 47.5375, 19.05417, 2, 'Le pont Árpád (en hongrois, Árpád híd [ˈaːɾpaːd ˈhiːd]), est un pont qui franchit le Danube, situé à Budapest, capitale de la Hongrie.', 'Árpádhíd Légifotó.jpg', 'Pont Árpád', 22),
        // prettier-ignore
        p('Q922178', 'Ménagerie et Jardin des plantes métropolitain', 'zoo', ['funParks', 'family', 'nature'], 47.51802, 19.0775, 2, 'La Ménagerie et Jardin des plantes métropolitain (Fővárosi Állat- és Növénykert) est le principal zoo de Budapest. Il est situé dans le Városliget (14e arrondissement), à proximité des thermes Széchenyi.', 'Logo budapestzoo.svg', 'Ménagerie et Jardin des plantes métropolitain (Budapest)', 21),
        // prettier-ignore
        p('Q854317', 'Palais Gresham', 'monument', ['monuments', 'history', 'photo'], 47.4997, 19.048, 2, 'Le palais Gresham (en hongrois : Gresham-palota) est un édifice abritant le Four Seasons Gresham Palace Hotel dans le 5e arrondissement de Budapest. L\'établissement est situé dans le quartier de Belváros, en face du Széchenyi Lánchíd sur Széchenyi István tér.', 'Gresham palota.jpg', 'Palais Gresham', 20),
        // prettier-ignore
        p('Q288130', 'Cimetière national de Fiumei út', 'monument', ['monuments', 'history', 'photo'], 47.495, 19.09111, 2, 'Le cimetière national de Fiumei út (en hongrois : Fiumei úti Nemzeti Sírkert), connu également sous le nom de cimetière Kerepesi (en hongrois : Kerepesi temető), est un des principaux cimetières de Budapest, en Hongrie.', 'Kerepesi Cemetery Arcades 3.jpg', 'Cimetière national de Fiumei út', 18),
        // prettier-ignore
        p('Q897556', 'Müpa Budapest', 'museum', ['museums', 'art'], 47.46945, 19.0717, 2, 'Müpa Budapest (Palais des Arts, en hongrois: Müpa – Művészetek Palotája) est un musée situé dans le 9e arrondissement de Budapest. Il a pour vocation de valoriser une approche transdisciplinaire des Arts, mêlant musique, arts visuels et arts du spectacle.', 'Lagymanyosihidlegifoto1.jpg', 'Müpa Budapest', 18),
        // prettier-ignore
        p('Q904825', 'Deák Ferenc tér', 'monument', ['monuments', 'history', 'photo'], 47.49754, 19.05493, 2, 'Deák Ferenc tér est une vaste place de Budapest, située dans les quartiers de Belváros (5e arrondissement) et de Terézváros 6e arrondissement.', 'Hungary, Budapest, Downtown- Deak square 02.jpg', 'Deák Ferenc tér', 17),
        // prettier-ignore
        p('Q778686', 'Musée hongrois d\'histoire naturelle', 'museum', ['museums', 'history'], 47.48222, 19.08556, 2, 'Le Musée hongrois d\'histoire naturelle est un musée situé à Budapest en Hongrie, fondé en 1802.', 'Ludovika PB010335-1000.jpg', 'Musée hongrois d\'histoire naturelle', 17),
        // prettier-ignore
        p('Q839142', 'Église troglodyte Notre-Dame-des-Hongrois', 'church', ['monuments', 'history'], 47.48489, 19.05213, 2, 'L\'église troglodyte Notre-Dame-des-Hongrois (en hongrois : Magyarok Nagyasszonya sziklatemplom) est une église catholique romaine de Budapest située à flanc du Gellért-hegy, en face du Szabadság híd. Elle est aménagée dans une cavité souterraine.', 'Rockchapel.JPG', 'Église troglodyte Notre-Dame-des-Hongrois', 17),
        // prettier-ignore
        p('Q299975', 'Szabadság tér', 'monument', ['monuments', 'history', 'photo'], 47.50472, 19.05028, 2, 'Szabadság tér (en français : « place de la Liberté ») est une place de Budapest, située dans le quartier de Lipótváros (5e arrondissement), à proximité de Kossuth Lajos tér. On y trouve notamment le Mémorial soviétique et l\'ancien Palais de la Bourse.', 'Budapest, Szabadság tér légifotó.jpg', 'Szabadság tér', 16),
        // prettier-ignore
        p('Q636088', 'Musée ethnographique', 'museum', ['museums', 'history'], 47.51161, 19.08094, 2, 'Le Musée ethnographique (hongrois : Néprajzi Múzeum) est un musée situé à Budapest en Hongrie. Ses collections ont surtout pour vocation de favoriser la connaissance des modes de vie traditionnels des populations vivant en Hongrie.', 'Budapest, Néprajzi Múzeum 2022 01.jpg', 'Musée ethnographique (Budapest)', 15),
        // prettier-ignore
        p('Q934011', 'Kálvin tér', 'monument', ['monuments', 'history', 'photo'], 47.4894, 19.0613, 2, 'Kálvin tér est une vaste place triangulaire située au croisement des quartiers de Belváros (5e arr.), Palotanegyed (8e arr.) et Belső-Ferencváros (9e arr.) à Budapest.', 'Budapest modern centre 01.jpg', 'Kálvin tér', 14),
        // prettier-ignore
        p('Q727749', 'Théâtre Erkel', 'monument', ['localCulture', 'monuments'], 47.49721, 19.07643, 2, 'Le Théâtre Erkel (en hongrois : Erkel Színház) est un théâtre situé dans le 8e arrondissement de Budapest.', 'Erkel theatre 2009.jpg', 'Théâtre Erkel', 13),
        // prettier-ignore
        p('Q999637', 'Église paroissiale Sainte-Anne de Felsővíziváros', 'church', ['monuments', 'history'], 47.50565, 19.03843, 2, 'L\'église paroissiale Sainte-Anne de Felsővíziváros (Felsővízivárosi Szent Anna-plébánia) est une église catholique de Budapest située dans le quartier de Víziváros sur Batthyány tér. Elle est considérée comme l\'un des plus beaux édifices baroques de Budapest.', 'Budapest, felsővízivárosi római katolikus templom 2021 01.jpg', 'Église paroissiale Sainte-Anne de Felsővíziváros', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('dublin');
    return {
      city: {
        key: 'dublin',
        name: 'Dublin',
        aliases: ['dublin'],
        center: { latitude: 53.3434, longitude: -6.2676 },
        timezone: 'Europe/Dublin',
      },
      places: [
        // prettier-ignore
        p('Q306434', 'Abbey Theatre', 'monument', ['localCulture', 'monuments'], 53.34833, -6.25722, 3, 'L’Abbey Theatre (« Théâtre de l’Abbaye » en français, parfois surnommé « l’Abbaye »), également désigné sous le nom de National Theatre of Ireland (Théâtre national d’Irlande), est une salle de théâtre située à Dublin, en Irlande.', 'Abbey Theatre exterior.jpg', 'Abbey Theatre', 46),
        // prettier-ignore
        p('Q244402', 'Aviva Stadium', 'monument', ['sport', 'monuments'], 53.33496, -6.22825, 3, 'L\'Aviva Stadium (Staid Aviva en irlandais) est un stade situé à Dublin en Irlande. Inauguré le 15 mai 2010, il est le domicile des équipes d\'Irlande de football et de rugby à XV.', 'Dublin aviva stadium.jpg', 'Aviva Stadium', 45),
        // prettier-ignore
        p('Q742767', 'Château de Dublin', 'monument', ['monuments', 'history', 'photo'], 53.34306, -6.2675, 3, 'Le château de Dublin (Dublin Castle) est un château situé dans Dame Street à Dublin. Il s\'agit d\'une ancienne motte castrale, choisi pour sa position au point le plus élevé du centre de Dublin.', 'Dublin castle.JPG', 'Château de Dublin', 38),
        // prettier-ignore
        p('Q846365', 'Cathédrale Saint-Patrick de Dublin', 'church', ['monuments', 'history'], 53.3394, -6.27139, 3, 'La cathédrale Saint-Patrick (Árd Eaglais Naomh Pádraig en gaélique), siège du culte anglican de l\'Église d\'Irlande s\'élève dans les quartiers sud de la vieille ville de Dublin, la capitale de l’Irlande, sur un ancien lieu de culte.', 'St Patrick\'s Cathedral Exterior, Dublin, Ireland - Diliff.jpg', 'Cathédrale Saint-Patrick de Dublin', 55),
        // prettier-ignore
        p('Q1134365', 'Spire de Dublin', 'monument', ['monuments', 'history', 'photo'], 53.34972, -6.26028, 3, 'Le Spire de Dublin, officiellement baptisé Monument of Light (Monument à la lumière, An Túr Solais en irlandais), est une sculpture en forme d\'aiguille haute de cent vingt mètres dont l\'extrémité est illuminée.', 'E4324-Spire-of-Dublin.jpg', 'Spire de Dublin', 31),
        // prettier-ignore
        p('Q1067803', 'Cathédrale Christ Church de Dublin', 'church', ['monuments', 'history'], 53.34337, -6.27098, 2, 'La cathédrale Christ Church (Christ Church) ou cathédrale de la Sainte-Trinité (The Cathedral of the Holy Trinity) de Dublin est une cathédrale anglicane irlandaise.', 'Christ Church Cathedral, Dublin - Cathédrale Christ Church de Dublin.jpg', 'Cathédrale Christ Church de Dublin', 29),
        // prettier-ignore
        p('Q2018379', 'Galerie nationale d\'Irlande', 'museum', ['museums', 'history'], 53.34091, -6.25255, 2, 'La galerie nationale d\'Irlande (en anglais : National Gallery of Ireland, en irlandais : Ghailearaí Náisiúnta na hÉireann) abrite la collection nationale d\'art irlandais et européen. Fondée en 1854 à Dublin, elle ouvrit ses portes dix ans plus tard.', 'National Gallery of Ireland 2006.jpg', 'Galerie nationale d\'Irlande', 29),
        // prettier-ignore
        p('Q377937', 'Phoenix Park', 'park', ['nature', 'family'], 53.36, -6.325, 2, 'Phoenix Park (irlandais : Páirc an Fhionnuisce) est un vaste parc de Dublin situé à 3 km au nord-ouest du centre-ville.', 'Phoenix Park Monument.jpg', 'Phoenix Park', 29),
        // prettier-ignore
        p('Q1432605', 'St Stephen\'s Green', 'park', ['nature', 'family'], 53.33806, -6.25917, 2, 'St Stephen\'s Green (en irlandais : Faiche Stiabhna) est un parc public situé à Dublin. Il est localisé au centre-ville, proche du centre commercial homonyme situé au bout de Grafton Street.', 'Park in Dublin St Stephen\'s Green aerial (21951006350).jpg', 'St Stephen\'s Green', 27),
        // prettier-ignore
        p('Q391976', 'Bibliothèque Chester-Beatty', 'museum', ['museums', 'history'], 53.342, -6.267, 2, 'La bibliothèque Chester-Beatty a été fondée en 1950 à Dublin en Irlande dans le but de conserver les collections du magnat de l\'industrie minière Sir Alfred Chester Beatty.', 'Alig Chester Beatty Library en008.jpg', 'Bibliothèque Chester-Beatty', 25),
        // prettier-ignore
        p('Q1193916', 'Pont Samuel Beckett', 'monument', ['monuments', 'history', 'photo'], 53.34667, -6.24028, 2, 'Le pont Samuel Beckett (en anglais : Samuel Beckett Bridge) est un pont à haubans de Dublin en Irlande, visant à relier Macken Street au sud de la rivière Liffey, à Guild Street et North Wall Quay dans la zone des Dublin Docklands.', 'Samuel Beckett in place incomplete.JPG', 'Pont Samuel Beckett', 24),
        // prettier-ignore
        p('Q1538285', 'Musée irlandais d\'Art moderne', 'museum', ['museums', 'art'], 53.3429, -6.3, 2, 'Le musée irlandais d\'Art moderne (en anglais : Irish Museum of Modern Art, en irlandais : Músaem Nua-Ealaíne na hÉireann, abrégé en IMMA) a ouvert en mai 1991.', 'IMMA north facade wiki.jpg', 'Musée irlandais d\'Art moderne', 22),
        // prettier-ignore
        p('Q920229', 'Temple Bar', 'monument', ['monuments', 'history', 'photo'], 53.34556, -6.26278, 2, 'Temple Bar (Barra an Teampaill en irlandais) est un quartier du centre historique de Dublin. Ce quartier doit son nom à William Temple (1628-1699), recteur de Trinity College.', 'Temple Bar street scenes, Dublin.jpg', 'Temple Bar (Dublin)', 75),
        // prettier-ignore
        p('Q1263215', 'Cimetière de Glasnevin', 'monument', ['monuments', 'history', 'photo'], 53.37222, -6.27778, 2, 'Le cimetière de Glasnevin, connu aussi sous le nom de cimetière de Prospect, est le plus important cimetière catholique de Dublin avec environ 1.5 million de sépultures. Il se situe à Glasnevin, une ville au nord de Dublin.', 'Round Tower In Glasnevin (7051951043).jpg', 'Cimetière de Glasnevin', 19),
        // prettier-ignore
        p('Q1034624', 'Ha\'penny Bridge', 'monument', ['monuments', 'history', 'photo'], 53.34635, -6.26314, 2, 'Le Ha\'penny Bridge (en irlandais Droichead na Leathphingine) est une passerelle au-dessus de la Liffey à Dublin construite en 1816. Le pont est en fonte. Ses éléments ont été fabriqués à Coalbrookdale, dans le Shropshire.', 'HalfPennyBridge.jpg', 'Ha\'penny Bridge', 19),
        // prettier-ignore
        p('Q220027', 'Zoo de Dublin', 'zoo', ['funParks', 'family', 'nature'], 53.35389, -6.30389, 2, 'Le zoo de Dublin (en irlandais : Zú Bhaile Átha Cliath) est un parc zoologique irlandais, situé dans la capitale, Dublin, au sein du Phoenix Park. Ouvert en 1831, il couvre aujourd\'hui plus de 28 hectares de ce parc.', 'ORIGINAL Dublin Zoo Logo.JPG', 'Zoo de Dublin', 18),
        // prettier-ignore
        p('Q1798235', 'Pro-cathédrale Sainte-Marie de Dublin', 'church', ['monuments', 'history'], 53.35083, -6.25917, 2, 'La pro-cathédrale Sainte-Marie de Dublin (en irlandais : Leas-Ardeaglais Naomh Muire, en anglais : St Mary\'s Pro-Cathedral) est une pro-cathédrale catholique irlandaise dédiée à la Vierge Marie.', 'Dublin St. Mary\'s Pro-Cathedral at Marlborough Street 2012 09 28.jpg', 'Pro-cathédrale Sainte-Marie de Dublin', 16),
        // prettier-ignore
        p('Q726404', 'Château d\'Ashtown', 'monument', ['monuments', 'history', 'photo'], 53.36577, -6.33057, 2, 'Le château d\'Ashtown (irlandais : Caisleán Bhaile an Ásaigh) est une maison-tour située dans le parc Phoenix à Dublin, en Irlande.', 'Ashtown Castle1.JPG', 'Château d\'Ashtown', 15),
        // prettier-ignore
        p('Q630780', 'Merrion Square', 'monument', ['monuments', 'history', 'photo'], 53.33972, -6.24917, 2, 'Merrion Square est une place de style architecture georgienne et un parc arboré située près du centre de la ville de Dublin en Irlande. La place a été créée en 1752, et a été en grande partie terminée au début du XIXe siècle.', 'FAI green door.jpg', 'Merrion Square', 14),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('munich');
    return {
      city: {
        key: 'munich',
        name: 'Munich',
        aliases: ['munich', 'munchen', 'muenchen'],
        center: { latitude: 48.15, longitude: 11.575 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q131610', 'Stade olympique de Munich', 'monument', ['sport', 'monuments'], 48.17306, 11.54667, 4, 'Le stade olympique de Munich (en allemand : Olympiastadion München) est un stade situé à Munich en Allemagne. Se trouvant dans le Parc olympique de Munich au nord de la ville, il a été construit pour accueillir les Jeux olympiques d\'été de 1972.', 'Olympiastadion Muenchen.jpg', 'Stade olympique de Munich', 55),
        // prettier-ignore
        p('Q131617', 'Deutsches Museum', 'museum', ['museums', 'history'], 48.13, 11.58333, 3, 'Le Deutsches Museum est l\'un des plus grands musées des sciences et de la technique au monde. Son bâtiment principal se situe à Munich, sur une île de l\'Isar. Le musée accueille chaque année plus de 1,5 million de visiteurs.', 'Museumsinsel München.jpg', 'Deutsches Museum', 53),
        // prettier-ignore
        p('Q131631', 'Château de Nymphenburg', 'monument', ['monuments', 'history', 'photo'], 48.15822, 11.50331, 3, 'Le château de Nymphenburg situé à Munich en Allemagne (en allemand : Schloss Nymphenburg ; littéralement, le « château des Nymphes »), parfois francisé château de Nymphenbourg, plus rarement château de Nymphembourg, était la résidence d’été des…', 'Image-Schloss Nymphenburg Munich CC.jpg', 'Château de Nymphenburg', 51),
        // prettier-ignore
        p('Q154568', 'Alte Pinakothek', 'museum', ['museums', 'art'], 48.14833, 11.57, 3, 'L’Alte Pinakothek, est un musée de Munich, capitale de la Bavière en Allemagne. L\'Alte Pinakothek compte parmi les plus riches et les plus vastes collections d\'œuvres d\'art du monde.', 'Alte Pinakothek.JPG', 'Alte Pinakothek', 46),
        // prettier-ignore
        p('Q167193', 'Cathédrale Notre-Dame de Munich', 'church', ['monuments', 'history'], 48.13861, 11.57389, 3, 'La cathédrale Notre-Dame de Munich (Dom zu Unserer Lieben Frau ou plus couramment Frauenkirche en allemand) est la plus grande église de Munich, capitale de la Bavière.', 'Frauenkirche Munich - View from Peterskirche Tower2.jpg', 'Cathédrale Notre-Dame de Munich', 44),
        // prettier-ignore
        p('Q162077', 'Glyptothèque de Munich', 'museum', ['museums', 'history'], 48.14639, 11.56583, 3, 'La glyptothèque de Munich est un des musées de Munich, en Bavière.', 'Glyptothek in München in 2013.jpg', 'Glyptothèque de Munich', 39),
        // prettier-ignore
        p('Q252648', 'Marienplatz', 'monument', ['monuments', 'history', 'photo'], 48.13722, 11.57528, 3, 'La Marienplatz (« place Sainte-Marie » en français) est la place la plus célèbre du centre de Munich fondée en 1158. Elle s\'appelait à l\'origine Schrannen.', 'Rathaus and Marienplatz from Peterskirche - August 2006.jpg', 'Marienplatz', 39),
        // prettier-ignore
        p('Q703212', 'Musée BMW', 'museum', ['museums', 'history'], 48.1765, 11.5591, 2, 'Le musée BMW est un musée du constructeur automobile allemand BMW. Il est inauguré en 1973, voisin du Parc olympique de Munich en Bavière, sur le site industriel et siège historique de la marque fondée en 1917 par Gustav Otto et Karl Rapp.', 'Musée BMW 004.jpg', 'Musée BMW', 27),
        // prettier-ignore
        p('Q700887', 'Theresienwiese', 'monument', ['monuments', 'history', 'photo'], 48.1333, 11.55, 2, 'La Theresienwiese est une vaste place bétonnée de 42 hectares se trouvant dans le quartier de Ludwigsvorstadt-Isarvorstadt à Munich. Une statue de 18,52 m, nommée Bavaria (une allégorie de la Bavière) trône sur la place accompagnée de son hall de la gloire.', '005 Theresienwiese.jpg', 'Theresienwiese', 26),
        // prettier-ignore
        p('Q259799', 'Église des Théatins', 'church', ['monuments', 'history'], 48.1419, 11.5764, 2, 'L\'église des Théatins (Theatinerkirche) est un édifice religieux catholique sis sur la place de l\'Odéon, à côté du Palais Moy, au cœur de la ville de Munich en Bavière (Allemagne).', '2019-03-04-Kirche-am-Odeonsplatz.jpg', 'Église des Théatins', 25),
        // prettier-ignore
        p('Q681931', 'Bayerische Staatsoper', 'monument', ['localCulture', 'monuments'], 48.1396, 11.5793, 2, 'Le Bayerische Staatsoper (Opéra d’État de Bavière) est une maison d’opéra et de ballet située à Munich. C\'est l’un des plus prestigieux opéras du monde.', 'Nationaltheater Muenchen.jpg', 'Bayerische Staatsoper', 23),
        // prettier-ignore
        p('Q152973', 'Église Saint-Jean-Népomucène de Munich', 'church', ['monuments', 'history'], 48.1351, 11.5695, 2, 'L\'église Saint-Jean-Népomucène de Munich, aussi appelée Asamkirche ou église Asam du nom de leurs architectes, est une église de Munich, construite entre 1733 et 1746 dans le style baroque et rococo par les frères Asam, Côme Damien Asam et Egid Quirin Asam.', 'St. Nepomuk retusche.jpg', 'Église Saint-Jean-Népomucène de Munich', 22),
        // prettier-ignore
        p('Q265745', 'Église Saint-Michel de Munich', 'church', ['monuments', 'history'], 48.1388, 11.5705, 2, 'L’église Saint-Michel est un large édifice religieux catholique sis au centre de la ville de Munich, en Bavière (Allemagne).', 'Michael-Kirche 2014-08-02.JPG', 'Église Saint-Michel de Munich', 22),
        // prettier-ignore
        p('Q251712', 'Feldherrnhalle', 'monument', ['monuments', 'history', 'photo'], 48.14139, 11.57722, 2, 'La Feldherrnhalle est une loggia située à Munich sur l\'Odeonsplatz (place de l\'Odéon en allemand).', 'Feldherrnhalle München.jpg', 'Feldherrnhalle', 21),
        // prettier-ignore
        p('Q697782', 'Haus der Kunst', 'museum', ['museums', 'history'], 48.14411, 11.58594, 2, 'La Haus der Kunst (« Maison de l\'Art ») est un musée allemand situé à Munich. Il est situé au 1, Prinzregentenstraße et au sud de l\'Englischer Garten, le plus grand parc de Munich.', 'Haus der Kunst - Munich - 2013.jpg', 'Haus der Kunst', 21),
        // prettier-ignore
        p('Q631056', 'Musée national bavarois', 'museum', ['museums', 'history'], 48.1432, 11.591, 2, 'Le Musée national bavarois (en allemand : Bayerisches Nationalmuseum) est un musée, fondé en 1855, situé sur la Prinzregentenstrasse à Munich en Bavière. Il abrite des salles d’exposition totalisant environ 13 000 mètres carrés sur trois étages.', 'Bayerisches Nationalmuseum Muenchen-1.jpg', 'Musée national bavarois', 21),
        // prettier-ignore
        p('Q707645', 'Église Saint-Pierre de Munich', 'church', ['monuments', 'history'], 48.1365, 11.5759, 2, 'L\'église Saint-Pierre (Peterskirche), dont la tour est surnommée der Alte Peter (le Vieux Pierre), est l\'église la plus ancienne de Munich.', 'St. Peter - Alter Peter - München.jpg', 'Église Saint-Pierre de Munich', 21),
        // prettier-ignore
        p('Q259839', 'Odeonsplatz', 'monument', ['monuments', 'history', 'photo'], 48.14222, 11.5775, 2, 'L\'Odeonsplatz (place de l\'Odéon en français) est une place de la ville de Munich en Allemagne. Elle marque la fin sud de la Ludwigstraße et se situe dans l\'alignement Siegestor, Ludwigstraße, Odeonsplatz.', 'Odeonsplatz, Múnich, Alemania, 2013-02-03, DD 02.JPG', 'Odeonsplatz', 20),
        // prettier-ignore
        p('Q383296', 'Parc olympique de Munich', 'park', ['nature', 'family'], 48.17, 11.5517, 2, 'Le Parc olympique de Munich (en allemand : Olympiapark) est le parc olympique des Jeux olympiques d\'été de 1972 à Munich en Allemagne.', 'München - Olympische Bauten.jpg', 'Parc olympique de Munich', 20),
        // prettier-ignore
        p('Q254294', 'Siegestor', 'monument', ['monuments', 'history', 'photo'], 48.15236, 11.58215, 2, 'La Siegestor (littéralement porte de la victoire) est un arc de triomphe qui se trouve à Munich en Allemagne. Il se trouve entre l\'université et la Ohmstraße, au croisement de la Leopoldstraße et de la Ludwigstraße.', 'Siegestor Munich at Dusk.JPG', 'Siegestor', 20),
        // prettier-ignore
        p('Q152971', 'Hofbräuhaus am Platzl', 'monument', ['monuments', 'history', 'photo'], 48.1375, 11.5797, 2, 'La Hofbräuhaus am Platzl est un célèbre Palais de la Bière (Bierpalast) traditionnel et institutionnel allemand du XVIe siècle, du centre-ville historique de Munich, capitale de la Bavière.', '2361 - München - Hofbräuhaus.JPG', 'Hofbräuhaus am Platzl', 55),
        // prettier-ignore
        p('Q707673', 'Hofgarten de Munich', 'park', ['nature', 'family'], 48.14278, 11.58, 2, 'Le Hofgarten (Jardin de Cour) est un parc baroque de Munich, faisant partie de la résidence de Munich et se trouvant directement dans le prolongement de l\'Englischer Garten.', 'Aerial image of the Hofgarten München (view from the southeast).jpg', 'Hofgarten de Munich', 19),
        // prettier-ignore
        p('Q686629', 'Viktualienmarkt', 'market', ['markets', 'localFood'], 48.1353, 11.5761, 2, 'Le Viktualienmarkt est un marché alimentaire journalier et une place au centre de Munich (Bavière), en Allemagne. Le Viktualienmarkt s\'est développé à partir d\'un marché pour les agriculteurs et est devenu un marché populaire pour les gourmets.', 'Logo Viktualienmarkt München.jpg', 'Viktualienmarkt', 50),
        // prettier-ignore
        p('Q264691', 'Zoo de Munich', 'zoo', ['funParks', 'family', 'nature'], 48.09934, 11.55796, 2, 'Le zoo de Munich (en allemand : Tierpark Hellabrunn) est un parc zoologique allemand situé en Bavière, à Munich. Présentant ses animaux dans un ordre géographique, non systématique, c\'est aussi le plus vieux « géozoo » dans le monde.', 'Elefantenhaus Tierpark Hellabrunn Muenchen-6.jpg', 'Zoo de Munich', 19),
        // prettier-ignore
        p('Q262234', 'Lenbachhaus', 'museum', ['museums', 'art'], 48.15, 11.575, 2, 'La Lenbachhaus (Städtische Galerie im Lenbachhaus), à Munich en Allemagne, est un musée municipal situé dans une maison de style florentin, ancienne propriété du peintre allemand Franz von Lenbach construite en 1887 et 1891.', '2008 Lenbachhaus Eingang.JPG', 'Lenbachhaus', 18),
        // prettier-ignore
        p('Q258597', 'Museum Brandhorst', 'museum', ['museums', 'history'], 48.14806, 11.57417, 2, 'Le Museum Brandhorst est un musée situé à Munich (Kunstareal) en Allemagne, ouvert depuis le 21 mai 2009. Il présente environ 200 pièces de la collection d’art moderne des héritiers du trust Henkel Udo et Anette Brandhorst.', 'Museum Brandhorst Muenchen 2008-12-28-4.jpg', 'Museum Brandhorst', 18),
        // prettier-ignore
        p('Q707981', 'Collections d\'Antiquités de l\'État bavarois', 'museum', ['museums', 'history'], 48.14519, 11.56493, 2, 'Les Collections d\'Antiquités de l\'État bavarois (en allemand : Staatliche Antikensammlungen) sont un musée de Munich, consacré aux antiquités grecques, romaines et étrusques.', 'Staatliche Antikensammlungen München.jpg', 'Collections d\'Antiquités de l\'État bavarois', 17),
        // prettier-ignore
        p('Q561084', 'Königsplatz', 'monument', ['monuments', 'history', 'photo'], 48.1869, 11.565, 2, 'La Königsplatz (en français « place Royale ») est une place de Munich située dans le Maxvorstadt, formant avec la Brienner Straße un des ensembles architecturaux les plus prestigieux de la ville.', 'Koenigsplatz.jpg', 'Königsplatz', 16),
        // prettier-ignore
        p('Q321485', 'Église Saint-Luc de Munich', 'church', ['monuments', 'history'], 48.1352, 11.5874, 2, 'L’église Saint-Luc (en allemand : St. Lukas ou Lukaskirche) est la plus grande église protestante de Munich, dans le sud de l’Allemagne. Elle a été construite en 1893–96, par Albert Schmidt.', 'Aerial image of St. Luke\'s Church, Munich (view from the east).jpg', 'Église Saint-Luc de Munich', 15),
        // prettier-ignore
        p('Q504642', 'Ange de la paix', 'monument', ['monuments', 'history', 'photo'], 48.1414, 11.5969, 2, 'L\'Ange de la Paix (en allemand : Friedensengel) est un monument situé dans le quartier munichois de Bogenhausen. Il a été conçu par Heinrich Düll, Georg Pezold et Max Heilmaier.', 'Muenchen- Friedensenangel.JPG', 'Ange de la paix (Munich)', 14),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('copenhagen');
    return {
      city: {
        key: 'copenhagen',
        name: 'Copenhague',
        aliases: ['copenhague', 'copenhagen', 'kobenhavn'],
        center: { latitude: 55.69, longitude: 12.586 },
        heart: { latitude: 55.67606, longitude: 12.56883 },
        timezone: 'Europe/Copenhagen',
      },
      places: [
        // prettier-ignore
        p('Q214619', 'La Petite Sirène', 'monument', ['monuments', 'history', 'photo'], 55.6928, 12.5992, 4, 'La Petite Sirène (en danois : Den lille Havfrue) est une statue en bronze placée sur un rocher dans le port de Copenhague, près de la berge du quai Langelinie au nord du parc Churchill et du Kastellet.', 'Petite sirène de Copenhague (conforme à la loi danoise).JPG', 'La Petite Sirène (Copenhague)', 82),
        // prettier-ignore
        p('Q33003', 'Parken Stadium', 'monument', ['sport', 'monuments'], 55.70247, 12.5722, 3, 'Le Parken (en français : le Parc) est un stade de football situé dans le quartier d\'Østerbro à Copenhague (Danemark).', 'Denmark copenhagen parken stadium.jpg', 'Parken Stadium', 51),
        // prettier-ignore
        p('Q211053', 'Amalienborg', 'monument', ['monuments', 'history', 'photo'], 55.68403, 12.59333, 3, 'Amalienborg est la résidence d\'hiver de la famille royale danoise située à Copenhague, au Danemark. Elle se compose de quatre palais aux façades néo-classiques identiques et aux intérieurs de style rococo.', 'Amalienborg Palace 6.jpg', 'Amalienborg', 44),
        // prettier-ignore
        p('Q940733', 'Christiansborg', 'monument', ['monuments', 'history', 'photo'], 55.67583, 12.57889, 3, 'Le château de Christiansborg (en danois : Christiansborg Slot) est un palais royal et bâtiment gouvernemental situé sur l\'île de Slotsholmen au centre de Copenhague. C\'est le siège du Parlement danois (le Folketing), du ministère d\'État et de la Cour suprême.', 'Christiansborg Slot - Christiansborg Palace (april 2022).jpg', 'Christiansborg', 39),
        // prettier-ignore
        p('Q110289', 'Jardins de Tivoli', 'themePark', ['funParks', 'family'], 55.67361, 12.56833, 3, 'Les jardins de Tivoli (en danois : Københavns Tivoli) sont une des attractions majeures au centre actuel de Copenhague, au Danemark.', 'Entrance to Tivoli.jpg', 'Jardins de Tivoli', 39),
        // prettier-ignore
        p('Q648166', 'Musée national du Danemark', 'museum', ['museums', 'history'], 55.67472, 12.57472, 3, 'Le Musée national du Danemark (en danois : Nationalmuseet) est un musée de préhistoire, d\'archéologie et d\'histoire du Danemark situé au centre de Copenhague, capitale du Danemark.', 'Nationalmuseet logo.svg', 'Musée national du Danemark', 32),
        // prettier-ignore
        p('Q671384', 'Statens Museum for Kunst', 'museum', ['museums', 'art'], 55.68861, 12.57833, 3, 'Le Statens Museum for Kunst (Musée national d’art, ou SMK) est le musée national du Danemark et le plus grand musée d’art du pays. Il est situé à Sølvgade, dans la capitale, Copenhague. Le musée abrite plus de 700 ans d\'art et d\'histoire de l\'art.', 'SMK Entrance.jpg', 'Statens Museum for Kunst', 32),
        // prettier-ignore
        p('Q1140534', 'Rundetårn', 'monument', ['monuments', 'history', 'photo'], 55.68139, 12.57583, 2, 'Rundetårn (ou Rundetaarn, littéralement « la tour ronde ») est une tour du XVIIe siècle à Copenhague au Danemark.', 'Copenhagen - Rundetårn - 2013.jpg', 'Rundetårn', 28),
        // prettier-ignore
        p('Q1992413', 'Musée Thorvaldsen', 'museum', ['museums', 'history'], 55.6767, 12.5783, 2, 'Le musée Thorvaldsen est un musée de Copenhague, Danemark, consacré à l\'œuvre du sculpteur danois néoclassique Bertel Thorvaldsen, qui vécut et travailla à Rome la majeure partie de sa vie.', 'Thorvaldsens museum.jpg', 'Musée Thorvaldsen', 24),
        // prettier-ignore
        p('Q29157', 'Église de Notre-Sauveur de Copenhague', 'church', ['monuments', 'history'], 55.67284, 12.59428, 2, 'L\'église de Notre-Sauveur (en danois: Vor Frelsers Kirke) est une église baroque de Copenhague, au Danemark, dans le quartier de Christianshavn.', 'Vor Frelsers Kirke Copenhagen 2.jpg', 'Église de Notre-Sauveur de Copenhague', 22),
        // prettier-ignore
        p('Q220057', 'Zoo de Copenhague', 'zoo', ['funParks', 'family', 'nature'], 55.67278, 12.52139, 2, 'Le zoo de Copenhague (danois : København Zoo) est un parc zoologique danois situé dans la municipalité de Frederiksberg, enclavée au sein de la capitale, Copenhague.', 'Copenhagen Zoo Tower (1106238343).jpg', 'Zoo de Copenhague', 21),
        // prettier-ignore
        p('Q665954', 'Palais de Frederiksberg', 'monument', ['monuments', 'history', 'photo'], 55.67167, 12.525, 2, 'La palais de Frederiksberg (Frederiksberg Slot en danois) est un ancien palais royal situé à Copenhague au Danemark, construit en 1703 sur un projet des architectes Ernst Brandenburger, puis pour les extensions Johan Conrad Ernst et Lauritz de Thurah.', 'Frederiksberg Have 2006.jpg', 'Palais de Frederiksberg', 19),
        // prettier-ignore
        p('Q892711', 'Jardin botanique de Copenhague', 'park', ['nature', 'family'], 55.68694, 12.57389, 2, 'Le jardin botanique de Copenhague (Botanisk have) est un jardin botanique situé au Danemark à Copenhague. Il dépend du Muséum d\'histoire naturelle du Danemark, qui est une filiale de l\'université de Copenhague, et s\'étend sur 10 hectares.', 'Palm House, Copenhagen Botanical Garden.jpg', 'Jardin botanique de Copenhague', 18),
        // prettier-ignore
        p('Q952817', 'Fontaine de Gefion', 'monument', ['monuments', 'history', 'photo'], 55.68931, 12.59763, 2, 'La fontaine de Gefion (Gefionspringvandet) est une grande fontaine de Copenhague, au Danemark. Elle représente la déesse Gefjon sur une charrue tirée par ses quatre fils transformés en taureaux.', 'Gefion Fountain, Copenhagen.jpg', 'Fontaine de Gefion', 17),
        // prettier-ignore
        p('Q1589941', 'Kongens Nytorv', 'monument', ['monuments', 'history', 'photo'], 55.68028, 12.58583, 2, 'Kongens Nytorv (français : Nouvelle Place du Roi) est une place située au cœur du centre-ville historique d\'Indre By à Copenhague, la capitale et plus grande ville du Danemark.', 'Copenhagen Kongens Nytorv.jpg', 'Kongens Nytorv', 17),
        // prettier-ignore
        p('Q1238512', 'Cathédrale Saint-Anschaire de Copenhague', 'church', ['monuments', 'history'], 55.68611, 12.5925, 2, 'La cathédrale Saint-Anschaire ou Saint-Ansgar (Sankt Ansgars Domkirke) est la cathédrale du diocèse catholique de Copenhague qui regroupe tout le royaume de Danemark.', 'Sankt Ansgar Kirke (St. Ansgar Cathedral) 2017.jpg', 'Cathédrale Saint-Anschaire de Copenhague', 16),
        // prettier-ignore
        p('Q2504988', 'Palais Jaune', 'monument', ['monuments', 'history', 'photo'], 55.68294, 12.59264, 2, 'Le palais Jaune de Copenhague (en danois : Det Gule Palæ) est une ancienne résidence de la famille royale de Danemark. Le palais, commandé par Frederik Bargum, est construit entre 1759 et 1764 par l’architecte français Nicolas-Henri Jardin.', 'Det Gule Palae Copenhagen.jpg', 'Palais Jaune', 16),
        // prettier-ignore
        p('Q452470', 'Amager Strandpark', 'beach', ['beaches', 'water'], 55.654, 12.6475, 2, 'Amager Strandpark est une vaste plage et parc urbain côtier de Copenhague au Danemark situé à l\'ouest de l\'île de Amager. Il inclut 4,6 km de plage.', 'Amager Strandpark - kite surfers.jpg', 'Amager Strandpark', 15),
        // prettier-ignore
        p('Q2178686', 'Rådhuspladsen', 'monument', ['monuments', 'history', 'photo'], 55.67606, 12.56883, 2, 'Rådhuspladsen (en français, place de la Mairie ou de l\'Hôtel-de-Ville) est la place située devant l\'hôtel de ville de Copenhague au Danemark.', 'Copenhagen Town Hall Square.jpg', 'Rådhuspladsen', 15),
        // prettier-ignore
        p('Q1280223', 'Charlottenborg', 'monument', ['monuments', 'history', 'photo'], 55.68, 12.587, 2, 'Le palais de Charlottenborg est un ancien palais urbain et ancienne résidence royale situé à Copenhague au Danemark qui abrite aujourd\'hui différentes institutions nationales à caractère artistique ainsi qu\'un centre d\'expositions.', 'Charlottenborg-2006.jpg', 'Charlottenborg', 14),
        // prettier-ignore
        p('Q4346882', 'Grande synagogue de Copenhague', 'church', ['monuments', 'history'], 55.68112, 12.57346, 2, 'La grande synagogue est la principale synagogue de la communauté juive de Copenhague au Danemark.', 'THE GREAT SYNAGOGUE,COPENHAGEN, DENMARK.jpg', 'Grande synagogue de Copenhague', 14),
        // prettier-ignore
        p('Q11963844', 'Cirkelbroen', 'monument', ['monuments', 'history', 'photo'], 55.67234, 12.58385, 2, 'Le Cirkelbroen ou Circle Bridge, littéralement le pont aux cercles, est un pont piétonnier situé à l\'entrée sud du canal de Christianshavns, dans le quartier Christianshavn de Copenhague. Il relie Applebys Plads au sud, à Christiansbro, au nord.', 'Circle Bridge, Copenhagen 2017-08-16 3.jpg', 'Cirkelbroen', 13),
        // prettier-ignore
        p('Q844957', 'Observatoire d\'Østervold', 'monument', ['monuments', 'history', 'photo'], 55.68688, 12.57592, 2, 'L\'observatoire d\'Østervold est un ancien observatoire astronomique situé à Copenhague, au Danemark. Ouvert en 1861 en remplacement de l\'observatoire de Rundetårn, il appartient et est géré par l\'université de Copenhague (Københavns Universitet).', 'Østervold Observatory and statue.jpg', 'Observatoire d\'Østervold', 13),
        // prettier-ignore
        p('Q1602873', 'Église du Saint-Esprit', 'church', ['monuments', 'history'], 55.679, 12.57692, 2, 'L\'église du Saint-Esprit est un temple paroissial luthérien qui se trouve dans le centre historique de la ville de Copenhague au Danemark. Elle date de la fin du XIIIe siècle. C\'est donc l\'église la plus ancienne de la ville.', 'Helligaandskirken Copenhagen belfry from above.jpg', 'Église du Saint-Esprit (Copenhague)', 13),
        // prettier-ignore
        p('Q2136395', 'Boulevard H.C. Andersens', 'neighborhood', ['photo', 'shopping'], 55.6746, 12.57, 2, 'Le boulevard H.C. Andersens est l\'artère la plus large et la plus passante de Copenhague. Elle mesure 60 mètres de large.', 'CphDhView.jpg', 'Boulevard H.C. Andersens', 12),
        // prettier-ignore
        p('Q3305530', 'Cimetière Vestre', 'monument', ['monuments', 'history', 'photo'], 55.65874, 12.52943, 2, 'Le cimetière Vestre, en danois : Vestre Kirkegård, est situé à Copenhague dans le quartier de Kongens Enghave. Le nom signifie « cimetière de l\'Ouest » en raison de son emplacement par rapport au centre-ville de la capital danoise.', 'Vestre Kirkegaard Copenhagen portal.jpg', 'Cimetière Vestre', 12),
        // prettier-ignore
        p('Q834603', 'Designmuseum Danmark', 'museum', ['museums', 'history'], 55.68637, 12.59335, 2, 'Le Designmuseum Danmark (jusqu\'en 2011 Kunstindustrimuseet) est un musée de Copenhague (Danemark), consacré au design et à l\'artisanat.', 'Designmuseum Danmark.jpg', 'Designmuseum Danmark', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('porto');
    return {
      city: {
        key: 'porto',
        name: 'Porto',
        aliases: ['porto', 'oporto'],
        center: { latitude: 41.1495, longitude: -8.6108 },
        timezone: 'Europe/Lisbon',
      },
      places: [
        // prettier-ignore
        p('Q271454', 'Stade du Dragon', 'monument', ['sport', 'monuments'], 41.16176, -8.58393, 3, 'Le stade du Dragon (en portugais : Estádio do Dragão) est un stade de football situé à Porto au Portugal. Érigé en 2003 en vue de l\'Euro 2004 au Portugal, il est le domicile du FC Porto et remplace le Estádio das Antas devenu vétuste.', 'Porto Estádio do Dragão 1.jpg', 'Stade du Dragon', 43),
        // prettier-ignore
        p('Q1322447', 'Pont Dom-Luís', 'monument', ['monuments', 'history', 'photo'], 41.1399, -8.60934, 3, 'Le pont Louis Ier est l\'un des ponts situé sur le Douro au Portugal, reliant Porto à Vila Nova de Gaia.', 'Puente Don Luis I, Oporto, Portugal, 2012-05-09, DD 02.JPG', 'Pont Dom-Luís', 31),
        // prettier-ignore
        p('Q1550899', 'Pont Maria Pia', 'monument', ['monuments', 'history', 'photo'], 41.13972, -8.59722, 2, 'Le pont Maria Pia est un grand viaduc ferroviaire qui franchit le Douro à Porto (Portugal).', 'Ponte Maria Pia - Porto.JPG', 'Pont Maria Pia', 23),
        // prettier-ignore
        p('Q1441255', 'Cathédrale de Porto', 'church', ['monuments', 'history'], 41.13333, -8.66667, 2, 'La cathédrale de Porto est une église forteresse du XIIe siècle sise dans le centre historique de la vieille ville de Porto. De style roman, elle est remaniée aux XVIIe et XVIIIe siècles, mais n’en est pas moins un des monuments les plus anciens de la ville.', 'Catedral de Oporto, Portugal, 2012-05-09, DD 13.JPG', 'Cathédrale de Porto', 22),
        // prettier-ignore
        p('Q1371109', 'Palacio da Bolsa', 'monument', ['monuments', 'history', 'photo'], 41.14136, -8.61569, 2, 'Le Palácio da Bolsa ou « palais de la bourse » est un bâtiment de style néoclassique construit en 1834. Il est situé dans la ville de Porto, au Portugal.', 'Exterior of Palácio da Bolsa no Porto 22.jpg', 'Palacio da Bolsa', 20),
        // prettier-ignore
        p('Q2781524', 'Église Saint-Ildefonse de Porto', 'church', ['monuments', 'history'], 41.14629, -8.60648, 2, 'L\'église Saint-Ildefonse (portugais : Igreja de Santo Ildefonso) est une église catholique située près de la Praça de Batalha, dans la ville de Porto au nord du Portugal.', 'Main facade of the Igreja de Santo Ildefonso 47.jpg', 'Église Saint-Ildefonse de Porto', 18),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('nice');
    return {
      city: {
        key: 'nice',
        name: 'Nice',
        aliases: ['nice', 'nizza'],
        center: { latitude: 43.6959, longitude: 7.2714 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q127372', 'Allianz Riviera', 'monument', ['sport', 'monuments'], 43.70493, 7.19261, 3, 'L’Allianz Riviera, aussi appelé stade de Nice et stade Riviera, est un stade multifonction situé dans le quartier Saint-Isidore à Nice dans les Alpes-Maritimes.', 'Allianzrivierainauguration.jpg', 'Allianz Riviera', 43),
        // prettier-ignore
        p('Q508362', 'Observatoire de Nice', 'monument', ['monuments', 'history', 'photo'], 43.72744, 7.29907, 3, 'L\'observatoire de Nice est un observatoire astronomique situé à Nice, au sommet du mont Gros, à 370 mètres d\'altitude et au cœur d\'une forêt de trente-cinq hectares.', 'Observatoire de Nice.jpg', 'Observatoire de Nice', 30),
        // prettier-ignore
        p('Q1849491', 'Promenade des Anglais', 'neighborhood', ['photo', 'shopping'], 43.691, 7.24759, 3, 'La promenade des Anglais, appelée familièrement Prom\', est une avenue qui longe la côte face à la baie des Anges, à Nice (Alpes-Maritimes).', 'Promenadedesanglais.jpg', 'Promenade des Anglais', 30),
        // prettier-ignore
        p('Q2991466', 'Observatoire de la Côte d\'Azur', 'monument', ['monuments', 'history', 'photo'], 43.72333, 7.30167, 2, 'L\'Observatoire de la Côte d’Azur (OCA) est un observatoire des sciences de l\'univers (OSU) et un établissement public à caractère scientifique, culturel et professionnel (EPSCP) constitué sous la forme de grand établissement.', 'Le Grand Équatorial de l\'Observatoire de la Côte d\'Azur, sur le site de l\'observatoire de Nice.jpg', 'Observatoire de la Côte d\'Azur', 17),
        // prettier-ignore
        p('Q2886962', 'Basilique Notre-Dame-de-l\'Assomption de Nice', 'church', ['monuments', 'history'], 43.70319, 7.26579, 2, 'La basilique Notre-Dame-de-l\'Assomption de Nice est une basilique située avenue Jean-Médecin, dans le centre-ville.', 'Notre-Dame de Nice PC250048 (50551243457).jpg', 'Basilique Notre-Dame-de-l\'Assomption de Nice', 15),
        // prettier-ignore
        p('Q1084011', 'Cathédrale Sainte-Réparate de Nice', 'church', ['monuments', 'history'], 43.6972, 7.2758, 2, 'La cathédrale Sainte-Réparate de Nice (Catedrala Santa-Reparada en niçois) est une cathédrale catholique édifiée dans le Vieux-Nice, dont le bâtiment actuel est construit entre 1650 et 1699, année de sa consécration. Elle est le siège du diocèse de Nice.', 'Cathedrale Sainte-Reparate Nice.jpg', 'Cathédrale Sainte-Réparate de Nice', 15),
        // prettier-ignore
        p('Q3330218', 'Musée des Beaux-Arts Jules Chéret', 'museum', ['museums', 'art'], 43.69458, 7.24889, 2, 'Le musée des Beaux-Arts Jules Chéret est un musée municipal de la ville de Nice (Alpes-Maritimes), en France. Le musée possède une importante collection du peintre et affichiste Jules Chéret, mort à Nice en 1932.', 'Villa Thomson 03.jpg', 'Musée des Beaux-Arts Jules Chéret', 14),
        // prettier-ignore
        p('Q2205594', 'Cathédrale Saint-Nicolas de Nice', 'church', ['monuments', 'history'], 43.70389, 7.25389, 2, 'La cathédrale Saint-Nicolas est un édifice religieux orthodoxe russe, situé à Nice, en France. Construit au début du XXe siècle, il est l\'un des plus importants hors de Russie.', 'Cathédrale orthodoxe russe Saint-Nicolas de Nice.jpg', 'Cathédrale Saint-Nicolas de Nice', 13),
        // prettier-ignore
        p('Q3329265', 'Musée Marc-Chagall', 'museum', ['museums', 'history'], 43.70917, 7.26954, 2, 'Le musée Marc-Chagall (ou musée national du message biblique Marc-Chagall) est un musée national consacré à l\'œuvre du peintre Marc Chagall – essentiellement celle d\'inspiration religieuse – et situé à Nice dans les Alpes-Maritimes.', 'Musée Marc Chagall.jpg', 'Musée Marc-Chagall (Nice)', 13),
        // prettier-ignore
        p('Q1563354', 'Musée Matisse de Nice', 'museum', ['museums', 'art'], 43.71946, 7.27601, 2, 'Le musée Matisse de Nice est consacré à l\'œuvre du peintre français Henri Matisse.', 'Musée Matisse Nice Front.jpg', 'Musée Matisse de Nice', 13),
        // prettier-ignore
        p('Q1857046', 'Terra Amata', 'monument', ['monuments', 'history', 'photo'], 43.69778, 7.28944, 2, 'Terra Amata (en français « Terre aimée ») est un site préhistorique de plein air situé sur les pentes du mont Boron, à Nice (Alpes-Maritimes), à 26 m au-dessus du niveau actuel de la mer.', 'Terra-Amata-Hut.gif', 'Terra Amata', 12),
        // prettier-ignore
        p('Q2452513', 'Villa Ephrussi de Rothschild', 'monument', ['monuments', 'history', 'photo'], 43.69667, 7.32861, 2, 'La villa Ephrussi de Rothschild, appelée aussi villa Île-de-France, est l\'un des palais de la Côte d\'Azur, imitant les palais de style Renaissance, construit sur un sommet de la presqu\'île du cap Ferrat entre 1905 et 1912 à Saint-Jean-Cap-Ferrat par la…', 'Villa Ephrussi de Rothschild BW 2011-06-10 11-24-41.JPG', 'Villa Ephrussi de Rothschild', 11),
        // prettier-ignore
        p('Q1034146', 'Cap Ferrat', 'monument', ['monuments', 'history', 'photo'], 43.6875, 7.32917, 2, 'Le cap Ferrat est une presqu’île située sur la Côte d’Azur, dans le département des Alpes-Maritimes. Il sépare Beaulieu-sur-Mer de Villefranche-sur-Mer. La ville de Saint-Jean-Cap-Ferrat se développe sur sa côte orientale.', 'CapFerrat.JPG', 'Cap Ferrat', 10),
        // prettier-ignore
        p('Q3107385', 'Église Sainte-Jeanne-d\'Arc de Nice', 'church', ['monuments', 'history'], 43.71341, 7.2626, 2, 'L’église Sainte-Jeanne-d\'Arc est une église catholique située à Nice, dans le quartier de Fuon-Cauda et réputée pour son architecture originale. Elle est dédiée à sainte Jeanne d’Arc.', 'Nice, France, Église Jeanne d’Arc.jpg', 'Église Sainte-Jeanne-d\'Arc de Nice', 10),
        // prettier-ignore
        p('Q936859', 'Musée d\'Art moderne et d\'Art contemporain de Nice', 'museum', ['museums', 'art'], 43.70144, 7.27852, 2, 'Le musée d’Art moderne et d’Art contemporain, appelé aussi Mamac, est un musée consacré à l\'art moderne et l\'art contemporain ouvert depuis le 21 juin 1990 à Nice.', null, 'Musée d\'Art moderne et d\'Art contemporain de Nice', 8),
        // prettier-ignore
        p('Q1495042', 'Villa Léopolda', 'monument', ['monuments', 'history', 'photo'], 43.7093, 7.321, 2, 'La Villa La Leopolda est un célèbre et luxueux palais de Villefranche-sur-Mer, sur la Côte d\'Azur.', 'Villa Leopolda Villefranche-sur-Mer.JPG', 'Villa Léopolda', 8),
        // prettier-ignore
        p('Q2942491', 'Cathédrale Sainte-Marie du château de Nice', 'church', ['monuments', 'history'], 43.6957, 7.28089, 2, 'La cathédrale Sainte-Marie située sur la colline du château de Nice était une cathédrale de style pré-roman. Elle est désormais en ruine. Ce fut le siège du diocèse de Nice jusqu\'au transfert de l\'évêché dans la cathédrale Sainte-Réparate.', 'Vestiges de l\'ancienne cathédrale de Nice.jpg', 'Cathédrale Sainte-Marie du château de Nice', 7),
        // prettier-ignore
        p('Q2464410', 'Cimetière russe de Nice', 'monument', ['monuments', 'history', 'photo'], 43.67842, 7.21602, 2, 'Le cimetière russe de Nice, ou cimetière orthodoxe de Caucade, est un cimetière situé au sud-ouest de la ville de Nice (Alpes-Maritimes), au 78 avenue Sainte-Marguerite.', 'Cimetère russe nice.JPG', 'Cimetière russe de Nice', 7),
        // prettier-ignore
        p('Q1547643', 'Grotte du Lazaret', 'monument', ['monuments', 'history', 'photo'], 43.69073, 7.29479, 2, 'La grotte du Lazaret est un site préhistorique du Paléolithique moyen situé au pied du mont Boron, dans la partie sud-est de la ville de Nice, dans les Alpes-Maritimes. Elle a été classée au titre des Monuments historiques par arrêté du 21 mars 1963.', 'Grotte du Lazaret 2010.JPG', 'Grotte du Lazaret', 7),
        // prettier-ignore
        p('Q3360882', 'Palais Lascaris', 'monument', ['monuments', 'history', 'photo'], 43.6977, 7.27725, 2, 'Le palais Lascaris est une ancienne demeure aristocratique de Nice construite par la famille Lascaris de Vintimille dans la première moitié du XVIIe siècle, et aujourd\'hui un musée des instruments de musique anciens.', 'Lascaris2.JPG', 'Palais Lascaris', 7),
        // prettier-ignore
        p('Q3411269', 'Pyramide de Falicon et grotte de la Ratapignata', 'monument', ['monuments', 'history', 'photo'], 43.7499, 7.26037, 2, 'La pyramide de Falicon est un monument en forme de pyramide situé sur la commune de Falicon, au nord de Nice, dans le département des Alpes-Maritimes.', 'La pyramide de Falicon et le mont Chauve en arrière-plan.JPG', 'Pyramide de Falicon et grotte de la Ratapignata', 7),
        // prettier-ignore
        p('Q3508075', 'Synagogue de Nice', 'church', ['monuments', 'history'], 43.69981, 7.26934, 2, 'La synagogue de Nice, appelée aussi grande synagogue, est un lieu de culte juif, situé en plein centre-ville de Nice, au n°7 de la rue Gustave-Deloye. Elle a été inaugurée en 1886.', 'Synagogue de Nice P1010540.JPG', 'Synagogue de Nice', 7),
        // prettier-ignore
        p('Q3330734', 'Musée national du Sport', 'museum', ['museums', 'history'], 43.70638, 7.19238, 2, 'Le musée national du Sport, créé en 1963, est un musée français traitant du phénomène sportif dans sa globalité. Ses collections comptent plus 45 000 objets et 400 000 documents qui retracent l\'histoire du sport dès ses origines.', 'Musée national du sport logo.png', 'Musée national du Sport', 6),
        // prettier-ignore
        p('Q3363889', 'Parc Phœnix', 'zoo', ['funParks', 'family', 'nature'], 43.66831, 7.21754, 2, 'Le parc Phœnix est un parc botanique et zoologique situé à Nice, dans le département des Alpes-Maritimes, en France, labellisé jardin remarquable.', 'Parc Phoenix serre Nice.jpg', 'Parc Phœnix', 6),
        // prettier-ignore
        p('Q3389982', 'Place Masséna', 'monument', ['monuments', 'history', 'photo'], 43.69725, 7.27014, 2, 'La place Masséna est une place du centre-ville de Nice.', 'Place-Masséna 01.jpg', 'Place Masséna', 55),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('seville');
    return {
      city: {
        key: 'seville',
        name: 'Séville',
        aliases: ['seville', 'sevilla'],
        center: { latitude: 37.3833, longitude: -5.9966 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q231606', 'Cathédrale Notre-Dame-du-Siège de Séville', 'church', ['monuments', 'history'], 37.38583, -5.99306, 4, 'La cathédrale Notre-Dame-du-Siège (en espagnol : Catedral de Santa María de la Sede) de Séville est l\'église-mère de l\'archidiocèse de Séville, en Andalousie.', 'Sevilla Cathedral - Southeast.jpg', 'Cathédrale Notre-Dame-du-Siège de Séville', 61),
        // prettier-ignore
        p('Q275429', 'Stade Ramón Sánchez Pizjuán', 'monument', ['sport', 'monuments'], 37.38406, -5.9705, 3, 'Le stade Ramón Sánchez Pizjuán (en espagnol : Estadio Ramón Sánchez Pizjuán) est un stade de football situé dans la ville de Séville en Espagne. Il se trouve dans le quartier de Nervión.', null, 'Stade Ramón Sánchez Pizjuán', 49),
        // prettier-ignore
        p('Q498261', 'Alcazar de Séville', 'monument', ['monuments', 'history', 'photo'], 37.38376, -5.9914, 3, 'L\'alcazar de Séville est un palais fortifié (alcazar) construit à Séville par les Omeyyades d\'Espagne et modifié à plusieurs reprises pendant et après la période musulmane.', 'Patio de la Montería, 01.jpg', 'Alcazar de Séville', 45),
        // prettier-ignore
        p('Q956018', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 37.37703, -5.98731, 2, 'La place d\'Espagne (en espagnol : Plaza de España) est une place emblématique située à Séville, en Espagne.', 'Plaza de España (Sevilla) - 01.jpg', 'Place d\'Espagne (Séville)', 26),
        // prettier-ignore
        p('Q1353494', 'Pont de l\'Alamillo', 'monument', ['monuments', 'history', 'photo'], 37.41333, -5.99028, 2, 'Le pont de l’Alamillo (en castillan Puente del Alamillo) est un pont de Séville (Andalousie, Espagne).', 'Puente del Alamillo Guadalquivir Seville Spain.jpg', 'Pont de l\'Alamillo', 22),
        // prettier-ignore
        p('Q1046529', 'Casa de Pilatos', 'museum', ['museums', 'history'], 37.39, -5.98722, 2, 'La Casa de Pilatos (« Maison de Pilate ») est un palais aristocratique situé dans le centre historique de la ville espagnole de Séville, en Andalousie.', 'Casa de pilatos1.jpg', 'Casa de Pilatos', 18),
        // prettier-ignore
        p('Q2665595', 'Palais de San Telmo', 'monument', ['monuments', 'history', 'photo'], 37.38015, -5.99373, 2, 'Le palais de San Telmo (en espagnol : Palacio de San Telmo) est un monument public bâti à compter de 1682 à Séville, en Andalousie (Espagne). Il abrite aujourd\'hui le siège de la présidence de la Junte d\'Andalousie, le gouvernement autonome andalou.', 'Palacio de San Telmo (Sevilla).jpg', 'Palais de San Telmo', 18),
        // prettier-ignore
        p('Q2163496', 'Musée des Beaux-Arts de Séville', 'museum', ['museums', 'art'], 37.3925, -5.99972, 2, 'Le musée des Beaux-Arts de Séville est la pinacothèque la plus importante d\'Andalousie, et l\'une des toutes premières d\'Espagne.', 'Portada museo bellas art 2018001.jpg', 'Musée des Beaux-Arts de Séville', 17),
        // prettier-ignore
        p('Q2627907', 'Parc de María Luisa', 'park', ['nature', 'family'], 37.37544, -5.98878, 2, 'Le parc de María Luisa est l\'un des parcs les plus grands de Séville (Andalousie, Espagne).', 'Isleta de los patos pml 2012001.jpg', 'Parc de María Luisa', 16),
        // prettier-ignore
        p('Q2746748', 'Tour Sevilla', 'monument', ['monuments', 'history', 'photo'], 37.39189, -6.00977, 2, 'La tour Sevilla est le premier gratte-ciel de Séville, en Espagne inauguré en 2016.', 'Torre Sevilla abril 2015 edited.jpg', 'Tour Sevilla', 14),
        // prettier-ignore
        p('Q2606632', 'Tour de l\'Argent', 'monument', ['monuments', 'history', 'photo'], 37.38316, -5.99539, 2, 'La Tour de l\'Argent (Torre de la Plata en espagnol) est une tour almohade de la ville andalouse de Séville (Espagne), construite vers 1220.', 'Torre de Plata (1).jpg', 'Tour de l\'Argent', 12),
        // prettier-ignore
        p('Q2961111', 'Isla Mágica', 'park', ['nature', 'family'], 37.4083, -6.00019, 2, 'Isla Mágica est un parc à thèmes situé à Séville, dans la communauté autonome d\'Andalousie, en Espagne. Il a été formé en profitant de certaines installations de l\'Exposition universelle de 1992 .', null, 'Isla Mágica', 11),
        // prettier-ignore
        p('Q1862973', 'Pont Isabelle-II', 'monument', ['monuments', 'history', 'photo'], 37.38622, -6.00233, 2, 'Le pont Isabelle-II (en castillan Puente de Isabel II) est un pont de Séville (Andalousie, Espagne). Il est mieux connu sous le nom de pont de Triana.', 'Pont Triana.jpg', 'Pont Isabelle-II', 10),
        // prettier-ignore
        p('Q637061', 'Musée archéologique de Séville', 'museum', ['museums', 'history'], 37.37094, -5.98709, 2, 'Le Musée Archéologique de Séville est situé plaza de América, face au Musée d\'Arts et Coutumes Populaires (ancien pavillon Mudéjar), dans le parc de María Luisa.', 'SevillaMuseoArqueologico02.JPG', 'Musée archéologique de Séville', 9),
        // prettier-ignore
        p('Q1108897', 'Basilique de la Macarena', 'church', ['monuments', 'history'], 37.4025, -5.98944, 2, 'La basilique de Sainte Marie de l’Espérance Macarena (en espagnol : Basílica de Santa María de la Esperanza Macarena), populairement connue comme la basilique de la Macarena (Basílica de La Macarena) est une église catholique située à Séville, en…', 'Entrada de la Macarena.JPG', 'Basilique de la Macarena', 8),
        // prettier-ignore
        p('Q2429567', 'Place d\'Amérique', 'monument', ['monuments', 'history', 'photo'], 37.37156, -5.98739, 2, 'La place d\'Amérique (espagnol : plaza de América) est une place de Séville (Andalousie, Espagne).', 'Plaza de América (Séville).JPG', 'Place d\'Amérique', 8),
        // prettier-ignore
        p('Q7419759', 'Église Sainte-Marie-Madeleine de Séville', 'church', ['monuments', 'history'], 37.39055, -5.99841, 2, 'L\'église Sainte-Maríe-Madeleine de Séville (en espagnol : Iglesia de Santa María Magdalena) est une église catholique et le siège d\'une paroisse royale de Séville, en Andalousie. Le bâtiment est de style baroque.', 'Iglesia Magdalena Sevilla 006.jpg', 'Église Sainte-Marie-Madeleine de Séville', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('naples');
    return {
      city: {
        key: 'naples',
        name: 'Naples',
        aliases: ['naples', 'napoli'],
        center: { latitude: 40.8333, longitude: 14.25 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q82709', 'Stade Diego-Armando-Maradona', 'monument', ['sport', 'monuments'], 40.82797, 14.19301, 3, 'Le stade Diego-Armando-Maradona, anciennement stade San Paolo, est un stade italien situé à Naples en Campanie en Italie. Il accueille les matchs du SSC Naples.', 'Stadio Maradona Serie A.jpg', 'Stade Diego-Armando-Maradona (Naples)', 50),
        // prettier-ignore
        p('Q628491', 'Teatro San Carlo', 'monument', ['localCulture', 'monuments'], 40.83739, 14.24958, 3, 'Le Teatro San Carlo, ou Teatro di San Carlo, Real Teatro di San Carlo, édifié le 4 novembre 1737, est l\'opéra de Naples.', 'Teatro de San Carlos, Nápoles, Italia, 2023-03-25, DD 184-186 HDR.jpg', 'Teatro San Carlo', 42),
        // prettier-ignore
        p('Q637248', 'Musée archéologique national de Naples', 'museum', ['museums', 'history'], 40.85338, 14.25049, 3, 'Le musée archéologique national de Naples (en italien, Museo archeologico nazionale di Napoli) est un musée principalement consacré à l\'antiquité classique qui rassemble une des plus riches collections gréco-romaines existant au monde.', 'Museo Archeologico Nazionale di Napoli - panoramio (1).jpg', 'Musée archéologique national de Naples', 37),
        // prettier-ignore
        p('Q290549', 'Musée de Capodimonte', 'museum', ['museums', 'history'], 40.867, 14.25056, 3, 'Le musée de Capodimonte (en italien Museo nazionale di Capodimonte) est l\'un des musées les plus importants de Naples, et l\'un des plus grands musées d\'Italie.', 'Museo Capodimonte Napoli facciata Sudovest.jpg', 'Musée de Capodimonte', 34),
        // prettier-ignore
        p('Q781219', 'Castel Nuovo', 'monument', ['monuments', 'history', 'photo'], 40.8384, 14.25267, 3, 'Castel Nuovo (en français: Château Neuf), est un édifice historique et un des symboles de la ville de Naples. Il est connu par les Napolitains sous le nom de Maschio Angioino (« donjon angevin »).', 'Castel Nuovo, Nápoles, Italia, 2023-03-25, DD 146.jpg', 'Castel Nuovo', 33),
        // prettier-ignore
        p('Q256486', 'Cathédrale Notre-Dame-de-l\'Assomption de Naples', 'church', ['monuments', 'history'], 40.8525, 14.2596, 3, 'La cathédrale de Naples, officiellement cathédrale Notre-Dame-de-l\'Assomption de Naples (en italien : cattedrale metropolitana di Santa Maria Assunta), bâtie à la fin du XIIIe et du début du XIVe siècle, est le siège de l\'archidiocèse de Naples.', 'Naples Cathedral - Duomo di Napoli, Façade (5315-Pan).jpg', 'Cathédrale Notre-Dame-de-l\'Assomption de Naples', 32),
        // prettier-ignore
        p('Q426339', 'Palais royal de Naples', 'monument', ['monuments', 'history', 'photo'], 40.83614, 14.24928, 2, 'Le palais royal de Naples est l\'une des quatre résidences royales utilisées par les Bourbons durant le royaume des Deux-Siciles. Il clôt la symétrie de la monumentale Piazza del Plebiscito, face à la façade néoclassique de la Basilique San Francesco di Paola.', 'Il Palazzo reale (cropped).jpg', 'Palais royal de Naples', 29),
        // prettier-ignore
        p('Q645041', 'Castel dell\'Ovo', 'monument', ['monuments', 'history', 'photo'], 40.82824, 14.24729, 2, 'Le Castel dell\'Ovo (en français : château de l\'Œuf) est un château situé dans la ville italienne de Naples.', 'Castel dell\' Ovo.jpg', 'Castel dell\'Ovo', 26),
        // prettier-ignore
        p('Q897839', 'Chapelle Sansevero', 'church', ['monuments', 'history'], 40.84919, 14.25488, 2, 'La chapelle Sansevero (en italien cappella Sansevero ou chiesa di Santa Maria della Pietà) est une chapelle située dans le centre historique de la ville de Naples en Italie.', 'Immagine d\'insieme 2, Cappella Sansevero.jpg', 'Chapelle Sansevero', 21),
        // prettier-ignore
        p('Q1048627', 'Château Sant\'Elmo', 'monument', ['monuments', 'history', 'photo'], 40.84381, 14.23901, 2, 'Le château Sant’Elmo est un château médiéval et un musée, situé sur la colline du Vomero, à Naples. Il était autrefois appelé Paturcium et se trouve dans le lieu où il y avait, au Xe siècle, une église dédiée à saint Érasme.', 'Napoli -mix- 2019 by-RaBoe 069.jpg', 'Château Sant\'Elmo', 21),
        // prettier-ignore
        p('Q810104', 'Basilique Sainte-Claire de Naples', 'church', ['monuments', 'history'], 40.84694, 14.2528, 2, 'La basilique Sainte-Claire est une basilique de Naples, consacrée à sainte Claire. Elle a en annexe un monastère double. Les deux édifices ont été construits entre 1310 et 1340 à l\'emplacement de thermes romains.', 'Santa Chiara (Naples) - Exterior.jpg', 'Basilique Sainte-Claire de Naples', 18),
        // prettier-ignore
        p('Q1007726', 'Galleria Umberto I', 'shopping', ['shopping'], 40.83837, 14.24943, 2, 'La Galleria Umberto I est une galerie marchande construite à Naples entre 1887 et 1891.', 'Galleria San Martino. 01.JPG', 'Galleria Umberto I', 18),
        // prettier-ignore
        p('Q858940', 'Castel Capuano', 'monument', ['monuments', 'history', 'photo'], 40.85327, 14.26416, 2, 'Le castel Capuano est un château situé dans la ville de Naples dans le Sud de l\'Italie. Il tient son nom du fait qu\'il se trouvait à l\'emplacement d\'où partait la route vers Capoue dans les murs de la ville, à l\'extrémité du Decumanus maximus.', 'Napoli - Castel Capuano.jpg', 'Castel Capuano', 17),
        // prettier-ignore
        p('Q1084608', 'Basilique San Lorenzo Maggiore', 'church', ['monuments', 'history'], 40.85093, 14.25812, 2, 'San Lorenzo Maggiore est une des basiliques les plus anciennes de Naples.', 'San Lorenzo facciata.jpg', 'Basilique San Lorenzo Maggiore', 16),
        // prettier-ignore
        p('Q832957', 'Centre historique de Naples', 'neighborhood', ['photo', 'shopping'], 40.85111, 14.26306, 2, 'Le centre historique de Naples est un espace urbain antique influencé par différentes cultures successives qui ont toutes marqué de leur empreinte l\'architecture et le réseau urbain napolitains.', 'San lorenzo Maggiore.jpg', 'Centre historique de Naples', 16),
        // prettier-ignore
        p('Q924853', 'Grotte du Chien', 'monument', ['monuments', 'history', 'photo'], 40.8333, 14.1667, 2, 'La grotte du Chien (grotta del Cane) est située dans les champs Phlégréens près de Pouzzoles (région de Campanie, Italie), à proximité du lac d\'Agnano. Elle est le siège d\'émanations toxiques, dues à l\'activité volcanique de la région.', 'Grotta del Cane.jpg', 'Grotte du Chien (Pouzzoles)', 15),
        // prettier-ignore
        p('Q2034636', 'Observatoire astronomique de Capodimonte', 'monument', ['monuments', 'history', 'photo'], 40.86286, 14.25506, 2, 'L\'Observatoire astronomique de Capodimonte (Osservatorio Astronomico di Capodimonte) est le département napolitain de l\'Institut national d\'astrophysique (Istituto Nazionale di Astrofisica, INAF), le plus important centre de recherche italien qui favorise,…', 'Logo-inaf-oacn-2021.jpg', 'Observatoire astronomique de Capodimonte', 15),
        // prettier-ignore
        p('Q718774', 'Église du Gesù Nuovo de Naples', 'church', ['monuments', 'history'], 40.84762, 14.2518, 2, 'L\'église du Gesù Nuovo est un édifice religieux catholique de la ville de Naples (Italie), sis sur la grande place du même nom.', 'Chiesa del Gesù Nuovo Napoli.jpg', 'Église du Gesù Nuovo de Naples', 14),
        // prettier-ignore
        p('Q717930', 'Basilique Santa Maria del Carmine Maggiore', 'church', ['monuments', 'history'], 40.84677, 14.26823, 2, 'Santa Maria del Carmine Maggiore (Notre-Dame du Mont-Carmel) est une des plus grandes basiliques de Naples, en Italie.', 'CarmineMaggiore Napoli.png', 'Basilique Santa Maria del Carmine Maggiore', 13),
        // prettier-ignore
        p('Q926401', 'Piazza Dante', 'monument', ['monuments', 'history', 'photo'], 40.8489, 14.25038, 2, 'Piazza Dante (en français : « Place Dante ») est une importante place de Naples dédiée au poète Dante Alighieri dont la statue sculptée au XIXe siècle par Tito Angelini domine la place.', 'Piazza Dante (Naples).jpg', 'Piazza Dante (Naples)', 13),
        // prettier-ignore
        p('Q967776', 'Observatoire du Vésuve', 'monument', ['monuments', 'history', 'photo'], 40.8197, 14.1824, 2, 'L\'observatoire du Vésuve ou, plus rarement, l\'observatoire vésuvien (Osservatorio Vesuviano en italien) est l\'observatoire volcanologique italien qui assure l\'étude et la surveillance de trois volcans de Campanie, le Vésuve, les champs Phlégréens et…', 'Reale OsservatorioVesuviano 2016.jpg', 'Observatoire du Vésuve', 12),
        // prettier-ignore
        p('Q3737242', 'Pio Monte della Misericordia', 'museum', ['museums', 'history'], 40.85187, 14.26043, 2, 'Le Pio Monte della Misericordia est une église et un musée de Naples, en Italie, bâtiment monumental situé sur la Piazza Riario Sforza, le long du decumanus maximus.', 'Logo Pio Monte della Misericordia Napoli.svg', 'Pio Monte della Misericordia', 11),
        // prettier-ignore
        p('Q834089', 'Porta Capuana', 'monument', ['monuments', 'history', 'photo'], 40.8544, 14.26543, 2, 'La Porta Capuana est une porte monumentale du XVe siècle qui faisait partie jadis des murailles fortifiées de la ville de Naples. Elle marquait l\'entrée du decumanus maximus de la cité antique de Néapolis.', 'Porta Capuana 2025.jpg', 'Porta Capuana', 11),
        // prettier-ignore
        p('Q682173', 'Villa Pignatelli', 'museum', ['museums', 'history'], 40.8349, 14.2335, 2, 'La villa Pignatelli est une villa et un musée de Naples, dans le Sud de l\'Italie.', 'Napoli - Villa Pignatelli9.jpg', 'Villa Pignatelli', 11),
        // prettier-ignore
        p('Q3663206', 'Catacombes San Gennaro', 'monument', ['monuments', 'history', 'photo'], 40.86418, 14.24762, 2, 'Les catacombes San Gennaro (en français : catacombes Saint Janvier) sont des centres souterrains d\'enterrements paléochrétiens, situés à Naples, en Italie. Elles se trouvent dans la partie nord de la ville, dans le versant qui conduit à Capodimonte.', 'Catacumbas de San Gennaro 05.JPG', 'Catacombes San Gennaro', 46),
        // prettier-ignore
        p('Q718315', 'Villa Floridiana', 'monument', ['monuments', 'history', 'photo'], 40.8394, 14.23005, 2, 'La villa Floridiana désigne une villa néoclassique et un grand parc situés dans le quartier du Vomero à Naples. Elle donne sur les faubourgs occidentaux de Chiaia et Mergellina.', 'Villa floridiana02.jpg', 'Villa Floridiana', 10),
        // prettier-ignore
        p('Q3891121', 'Palais Zevallos', 'museum', ['museums', 'history'], 40.83973, 14.24861, 2, 'Le palais Zevallos (parfois appelé palais Colonna di Stigliano) est un palais construit au XVIIe siècle et situé à Naples, 185 Via Toledo, dans le quartier historique de San Ferdinando.', 'Napoli - Palazzo Colonna di Stigliano.jpg', 'Palais Zevallos', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('edinburgh');
    return {
      city: {
        key: 'edinburgh',
        name: 'Édimbourg',
        aliases: ['edimbourg', 'edinburgh'],
        center: { latitude: 55.9548, longitude: -3.2018 },
        timezone: 'Europe/London',
      },
      places: [
        // prettier-ignore
        p('Q212065', 'Château d\'Édimbourg', 'monument', ['monuments', 'history', 'photo'], 55.9486, -3.2008, 4, 'Le château d\'Édimbourg (Edinburgh Castle) est un château fort du XIIe siècle, d’Édimbourg en Écosse, au Royaume-Uni, devenu, en partie, un musée classé monument historique A.', 'Scotland-2016-Aerial-Edinburgh Castle.jpg', 'Château d\'Édimbourg', 57),
        // prettier-ignore
        p('Q505950', 'Palais de Holyrood', 'monument', ['monuments', 'history', 'photo'], 55.9525, -3.1725, 3, 'Le palais de Holyrood (Palace of Holyroodhouse est le nom anglais. En scots, Haly ruid signifie « Sainte croix ») se situe à Édimbourg en Écosse, dans le bas du Royal Mile, l’artère principale qui relie le palais de Holyrood au château d\'Édimbourg.', 'Holyrood Palace - aerial - 2025-04-19 01 (cropped).jpg', 'Palais de Holyrood', 43),
        // prettier-ignore
        p('Q942713', 'Galerie nationale d\'Écosse', 'museum', ['museums', 'art'], 55.95092, -3.19567, 3, 'La Galerie nationale d\'Écosse (en anglais : Scottish National Gallery ; en scots : Scots Naitional Gailerie et en gaélique écossais : Gailearaidh Nàiseanta na h-Alba) est le musée d\'art national d\'Écosse, situé à Édimbourg et regroupant les collections de…', 'Edinburgh National Gallery (8595574290).jpg', 'Galerie nationale d\'Écosse', 39),
        // prettier-ignore
        p('Q1633842', 'Musée national d\'Écosse', 'museum', ['museums', 'history'], 55.94722, -3.18972, 3, 'Le musée national d\'Écosse (en anglais : National Museum of Scotland) est créé en 2006 à la suite de la fusion du musée de l\'Écosse (ouvert en 1998) consacré à l\'histoire, aux antiquités, au peuple et à la culture de l\'Écosse et le musée royal (Royal…', 'Museum of Scotland.jpg', 'Musée national d\'Écosse', 31),
        // prettier-ignore
        p('Q1547466', 'Cathédrale Saint-Gilles d\'Édimbourg', 'church', ['monuments', 'history'], 55.94944, -3.19083, 2, 'La cathédrale Saint-Gilles (en anglais : Saint Giles\' Cathedral) est un édifice construit en 1120 et situé sur le Royal Mile, à Édimbourg, en Écosse. Il est considéré comme l\'église-mère du presbytérianisme.', 'St Giles Cathedral - 01.jpg', 'Cathédrale Saint-Gilles d\'Édimbourg', 29),
        // prettier-ignore
        p('Q1529544', 'Britannia', 'museum', ['museums', 'history'], 55.98213, -3.1773, 2, 'Le Britannia est le dernier yacht royal britannique, en service de 1953 à 1997.', 'HMY Britannia in the Pool of London for the very last time, 11-97 - geograph.org.uk - 144476.jpg', 'Britannia (navire)', 22),
        // prettier-ignore
        p('Q1284778', 'Zoo d\'Édimbourg', 'zoo', ['funParks', 'family', 'nature'], 55.94306, -3.26806, 2, 'Le zoo d\'Édimbourg (en anglais, Edinburgh Zoo, et anciennement connu comme le Scottish National Zoological Park) est parc zoologique écossais à but non lucratif de 33 hectares situé dans la capitale, Édimbourg.', 'Ez logo.png', 'Zoo d\'Édimbourg', 20),
        // prettier-ignore
        p('Q1807521', 'Jardin botanique royal d\'Édimbourg', 'park', ['nature', 'family'], 55.9656, -3.20666, 2, 'Le jardin botanique royal d’Édimbourg ou Royal Botanic Garden Edinburgh est une institution scientifique œuvrant pour l\'étude et la conservation des plantes.', 'Palmhouse.jpg', 'Jardin botanique royal d\'Édimbourg', 19),
        // prettier-ignore
        p('Q2441562', 'Scottish National Portrait Gallery', 'museum', ['museums', 'art'], 55.95551, -3.19361, 2, 'La Scottish National Portrait Gallery, fondée par le magnat de la presse John Ritchie Findlay en 1889, est un musée d\'art sur Queen Street à Édimbourg en Écosse.', 'Scottish National Portrait Gallery.jpg', 'Scottish National Portrait Gallery', 18),
        // prettier-ignore
        p('Q2746031', 'Bâtiment du Parlement écossais', 'monument', ['monuments', 'history', 'photo'], 55.95216, -3.1752, 2, 'Le bâtiment du Parlement écossais (Scottish Parliament Building en anglais et Pàrlamaid na h-Alba en écossais) est le siège du Parlement écossais à Holyrood dans le centre d\'Édimbourg, à proximité du palais de Holyrood.', 'Parlement Écosse Édimbourg 5.jpg', 'Bâtiment du Parlement écossais', 17),
        // prettier-ignore
        p('Q2502213', 'Scott Monument', 'monument', ['monuments', 'history', 'photo'], 55.95242, -3.19328, 2, 'Le Scott Monument est un monument de style néogothique situé à Édimbourg en Écosse. Il a été édifié en l\'honneur de Walter Scott, grand écrivain né dans la ville.', 'Edinburgh Scott Monument.jpg', 'Scott Monument', 17),
        // prettier-ignore
        p('Q1144643', 'Mosquée centrale d\'Édimbourg', 'church', ['monuments', 'history'], 55.945, -3.18611, 2, 'La Mosquée centrale d\'Édimbourg est une mosquée située à Édimbourg en Écosse. Elle a été inaugurée en 1998 et a une capacité d\'accueil de 1 250 personnes.', 'Edinburgh Trip 3.27.2011 075.JPG', 'Mosquée centrale d\'Édimbourg', 16),
        // prettier-ignore
        p('Q432422', 'Château de Craigmillar', 'monument', ['monuments', 'history', 'photo'], 55.93, -3.14, 2, 'Le château de Craigmillar est un château en ruine se trouvant à Édimbourg, en Écosse. Il est situé à 4,8 km au sud-est du centre-ville, sur une petite colline au sud de la banlieue moderne de Craigmillar.', 'Craigmillar Castle.jpg', 'Château de Craigmillar', 15),
        // prettier-ignore
        p('Q3106882', 'Observatoire royal d\'Édimbourg', 'monument', ['monuments', 'history', 'photo'], 55.92319, -3.18788, 2, 'L\'Observatoire royal d\'Édimbourg est un observatoire astronomique situé sur la colline de Blackford Hill, au sud de la ville d\'Édimbourg, en Écosse. Il est nommé Observatoire Playfair à sa création et se trouvait alors sur la colline Calton Hill.', 'Royal Observatory Edinburgh East Tower 2010.jpg', 'Observatoire royal d\'Édimbourg', 15),
        // prettier-ignore
        p('Q1889944', 'Scottish National Gallery of Modern Art', 'museum', ['museums', 'art'], 55.9506, -3.22746, 2, 'La Scottish National Gallery of Modern Art est un musée d\'art à Édimbourg, au Royaume-Uni.', 'Scottish National Gallery of Modern Art, logo.jpg', 'Scottish National Gallery of Modern Art', 15),
        // prettier-ignore
        p('Q2324015', 'Cathédrale épiscopalienne Sainte-Marie d\'Édimbourg', 'church', ['monuments', 'history'], 55.94861, -3.21611, 2, 'La cathédrale épiscopalienne Sainte-Marie est un édifice religieux qui est la cathédrale de l\'Église épiscopalienne écossaise, située dans la ville d\'Édimbourg.', 'St Mary\'s Cathedral, Edinburgh.jpg', 'Cathédrale épiscopalienne Sainte-Marie d\'Édimbourg', 14),
        // prettier-ignore
        p('Q980646', 'Princes Street Gardens', 'park', ['nature', 'family'], 55.95005, -3.20299, 2, 'Princes Street Gardens est un parc public du centre d\'Édimbourg (Écosse), situé Princes Street, aux pieds du château d\'Édimbourg.', 'Princes Street Gardens, Edinburgh, Scotland (5898462457).jpg', 'Princes Street Gardens', 50),
        // prettier-ignore
        p('Q519072', 'Cathédrale catholique romaine Sainte-Marie d\'Édimbourg', 'church', ['monuments', 'history'], 55.9561, -3.1877, 2, 'La cathédrale catholique romaine Sainte-Marie d\'Édimbourg dédiée à Notre-Dame-de-l\'Assomption (en anglais : St Mary\'s Metropolitan Cathedral of Our Lady of the Assumption) est une cathédrale catholique située à Édimbourg, en Écosse.', 'St Mary\'s Roman Catholic Cathedral Edinburgh 2.JPG', 'Cathédrale catholique romaine Sainte-Marie d\'Édimbourg', 13),
        // prettier-ignore
        p('Q2876448', 'Greyfriars Kirkyard', 'monument', ['monuments', 'history', 'photo'], 55.947, -3.19272, 2, 'Greyfriars Kirkyard est le cimetière qui entoure l\'église Greyfriars Kirk à Édimbourg, en Écosse. Il est situé à l\'extrémité sud de la vieille ville (Old Town), à côté de l\'école George Heriot.', 'Greyfriars Kirkyard, east wall.jpg', 'Greyfriars Kirkyard', 12),
        // prettier-ignore
        p('Q6974379', 'Monument national d\'Écosse', 'monument', ['monuments', 'history', 'photo'], 55.95474, -3.18191, 2, 'Le Monument national d\'Écosse, à Édimbourg, est érigé à la mémoire des soldats et des marins écossais qui ont trouvé la mort lors des guerres napoléoniennes.', 'Tourists posing at the National Monument of Scotland.jpg', 'Monument national d\'Écosse', 12),
        // prettier-ignore
        p('Q1543570', 'Grassmarket', 'market', ['markets', 'localFood'], 55.9475, -3.19611, 2, 'Grassmarket est un marché historique, un lieu de rencontres et un espace événementiel situé dans la vieille ville d\'Édimbourg en Écosse.', 'East end of the Grassmarket, Edinburgh (composite).jpg', 'Grassmarket', 11),
        // prettier-ignore
        p('Q4979595', 'Bruntsfield Links', 'park', ['nature', 'family'], 55.9395, -3.2023, 2, 'Bruntsfield Links est un parc public de 14 hectares situé dans le quartier de Bruntsfield à Edimbourg, en Écosse. Il se trouve à 2 km du centre ville sur une colline à 85 mètres d\'altitude, au sud ouest de l\'espace vert The Meadows.', 'Bruntsfield Links, Edinburgh.jpg', 'Bruntsfield Links', 8),
        // prettier-ignore
        p('Q2969689', 'Château de Lauriston', 'monument', ['monuments', 'history', 'photo'], 55.97118, -3.27988, 2, 'Le château de Lauriston est une maison-tour du XVIe siècle à Édimbourg en Écosse, surplombant le Firth of Forth. Le vaste terrain, Lauriston Castle Gardens, est un parc local.', 'LauristonSE.jpg', 'Château de Lauriston', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('brussels');
    return {
      city: {
        key: 'brussels',
        name: 'Bruxelles',
        aliases: ['bruxelles', 'brussels', 'brussel'],
        center: { latitude: 50.8502, longitude: 4.35 },
        timezone: 'Europe/Brussels',
      },
      places: [
        // prettier-ignore
        p('Q215429', 'Grand-Place de Bruxelles', 'monument', ['monuments', 'history', 'photo'], 50.8467, 4.35252, 4, 'La Grand-Place, Grand Place ou Grand\'Place est la place centrale de la ville belge de Bruxelles. Elle est également appelée Grote Markt en néerlandais et Gruute Met en bruxellois.', 'Grand Place Bruselas 2.jpg', 'Grand-Place de Bruxelles', 55),
        // prettier-ignore
        p('Q180901', 'Atomium', 'monument', ['monuments', 'history', 'photo'], 50.895, 4.34139, 3, 'L’Atomium est un monument de Bruxelles, en Belgique, construit à l\'occasion de l\'Exposition universelle de 1958 et représentant la maille conventionnelle du cristal de fer (structure cubique centrée) agrandie 165 milliards de fois.', 'The Atomium during civil twilight (DSCF1135).jpg', 'Atomium', 52),
        // prettier-ignore
        p('Q239028', 'Palais Stoclet', 'monument', ['monuments', 'history', 'photo'], 50.83518, 4.41625, 3, 'Le palais Stoclet (néerlandais : Stocletpaleis) est un bâtiment de style Art Nouveau à tendance géométrique viennoise situé au 279-281 avenue de Tervueren à Woluwe-Saint-Pierre, dans la région de Bruxelles-Capitale en Belgique.', '20120923 Brussels PalaisStoclet Hoffmann DSC06725 PtrQs.jpg', 'Palais Stoclet', 44),
        // prettier-ignore
        p('Q622671', 'Stade Roi Baudouin', 'monument', ['sport', 'monuments'], 50.89571, 4.33408, 3, 'Le stade Roi Baudouin (en néerlandais : Koning Boudewijnstadion), d\'abord appelé stade du Centenaire et parfois stade du Jubilé avant 1945 puis stade du Heysel jusqu\'en 1993, est un stade multisports belge, souvent désigné comme le « stade national ».', 'Stade Roi Baudouin.JPG', 'Stade Roi Baudouin', 41),
        // prettier-ignore
        p('Q269654', 'Cathédrale Saints-Michel-et-Gudule de Bruxelles', 'church', ['monuments', 'history'], 50.84778, 4.36028, 3, 'La cathédrale Saints-Michel-et-Gudule (en néerlandais : Kathedraal van Sint-Michiel en Sint-Goedele) située à Bruxelles, en Belgique, est la cocathédrale de l\'archidiocèse catholique de Malines-Bruxelles.', 'Saints-Michel-et-Gudule Luc Viatour.jpg', 'Cathédrale Saints-Michel-et-Gudule de Bruxelles', 35),
        // prettier-ignore
        p('Q846006', 'Basilique du Sacré-Cœur de Bruxelles', 'church', ['monuments', 'history'], 50.867, 4.31708, 3, 'La basilique nationale du Sacré-Cœur (en néerlandais : Nationale Basiliek van het Heilig Hart), familièrement appelée basilique de Koekelberg (en néerlandais : Basiliek van Koekelberg) car sise sur le plateau de Koekelberg, est un édifice religieux…', 'Bruxelles - Basilique Nationale du Sacré-Cœur à Koekelberg (5).jpg', 'Basilique du Sacré-Cœur de Bruxelles', 31),
        // prettier-ignore
        p('Q635307', 'Palais royal de Bruxelles', 'monument', ['monuments', 'history', 'photo'], 50.8419, 4.3624, 3, 'Le palais royal de Bruxelles (en néerlandais : Koninklijk Paleis van Brussel ; en allemand : Königspalast von Brüssel) est le lieu de travail et de réception du roi des Belges, située au cœur de la capitale belge.', 'Palacio Real, Bruselas, Bélgica, 2021-12-15, DD 55.jpg', 'Palais royal de Bruxelles', 30),
        // prettier-ignore
        p('Q1542585', 'Château de Laeken', 'monument', ['monuments', 'history', 'photo'], 50.8862, 4.3601, 2, 'Le château de Laeken (en néerlandais : Kasteel van Laken; en allemand : Schloss Laeken), propriété de la Donation royale, est, sauf sous le règne du roi Albert II, le principal lieu de résidence du souverain belge.', 'Royal Palace Laeken from the Air.jpg', 'Château de Laeken', 28),
        // prettier-ignore
        p('Q1421339', 'Observatoire royal de Belgique', 'monument', ['monuments', 'history', 'photo'], 50.79818, 4.35863, 2, 'L’Observatoire royal de Belgique (ORB) est un observatoire astronomique belge fondé par Adolphe Quetelet. Il est actuellement situé au centre de l\'avenue Circulaire à Uccle.', 'Logo KSB zelf.png', 'Observatoire royal de Belgique', 24),
        // prettier-ignore
        p('Q1101790', 'Parc du Cinquantenaire', 'park', ['nature', 'family'], 50.84078, 4.39179, 2, 'Le parc du Cinquantenaire (en néerlandais : Jubelpark) est un parc dans l\'extension est de la ville de Bruxelles, en Belgique. Il est aménagé autour d\'un arc monumental à trois arches appelées les arcades du Cinquantenaire.', 'Parc du Cinquantenaire 30-05-06.JPG', 'Parc du Cinquantenaire', 23),
        // prettier-ignore
        p('Q1995367', 'Maison Horta', 'museum', ['museums', 'history'], 50.82417, 4.35556, 2, 'La maison et atelier de Victor Horta (devenue le musée Horta) est un édifice Art nouveau situé à Saint-Gilles, en région bruxelloise, en Belgique. L\'édifice est constitué de l\'habitation personnelle de l\'architecte Victor Horta ainsi que de son atelier.', 'Hortamuseum.tif', 'Maison Horta', 21),
        // prettier-ignore
        p('Q815542', 'Centre belge de la bande dessinée', 'museum', ['museums', 'history'], 50.85111, 4.36, 2, 'Le Centre belge de la bande dessinée (en néerlandais : Belgisch Stripcentrum), ou Musée de la BD, est un musée consacré à la bande dessinée.', 'Brussel - Zandstraat 20 - Belgisch Stripcentrum in het voormalig Waucquez-warenhuis (1903 door Victor Horta) 20230826.jpg', 'Centre belge de la bande dessinée', 19),
        // prettier-ignore
        p('Q1548310', 'Grande mosquée de Bruxelles', 'church', ['monuments', 'history'], 50.84349, 4.38773, 2, 'La grande mosquée de Bruxelles (en néerlandais : Grote Moskee van Brussel) ou la mosquée du Cinquantenaire est un lieu de culte musulman situé dans le parc du Cinquantenaire à Bruxelles.', 'Grande mosquée de Bruxelles en 2012.png', 'Grande mosquée de Bruxelles', 19),
        // prettier-ignore
        p('Q1547264', 'Église Notre-Dame de Laeken', 'church', ['monuments', 'history'], 50.87861, 4.35583, 2, 'L\'église Notre-Dame (en néerlandais : Onze-Lieve-Vrouwekerk) est une église néo-gothique du XIXe siècle, se trouvant à l’extrémité de l’avenue de la Reine à Laeken.', 'Église Notre-Dame de Laeken (DSCF1248-DSCF1251).jpg', 'Église Notre-Dame de Laeken', 18),
        // prettier-ignore
        p('Q833646', 'Bois de la Cambre', 'park', ['nature', 'family'], 50.80306, 4.38111, 2, 'Le bois de la Cambre (en néerlandais : Ter Kamerenbos) est un parc public situé à Bruxelles en Belgique. Il s\'étend sur environ 122 ha et constitue un prolongement naturel de la forêt de Soignes, qui pénètre profondément dans la ville au sud-est de Bruxelles.', 'Le bois de la Cambre et le lac.JPG', 'Bois de la Cambre', 15),
        // prettier-ignore
        p('Q2002492', 'Église Notre-Dame du Sablon de Bruxelles', 'church', ['monuments', 'history'], 50.84028, 4.35611, 2, 'L\'église Notre-Dame des Victoires au Sablon (en néerlandais : Onze-Lieve-Vrouw ter Zege op de Zavelkerk), ou simplement l\'église Notre-Dame du Sablon (en néerlandais : Onze-Lieve-Vrouw-ter-Zavelkerk), est un édifice religieux catholique situé en bordure du…', 'Kościół Notre-Dame du Sablon w Brukseli.jpg', 'Église Notre-Dame du Sablon de Bruxelles', 15),
        // prettier-ignore
        p('Q1395176', 'Musée royal de l\'Armée et d\'Histoire militaire', 'museum', ['museums', 'history'], 50.84082, 4.39336, 2, 'Le musée royal de l\'Armée et d\'Histoire militaire (MRA) (en néerlandais : Koninklijk Museum van het Leger en de Krijgsgeschiedenis) est un musée fédéral belge situé dans le parc du Cinquantenaire à Bruxelles.', 'Brussel Legermuseum R04.jpg', 'Musée royal de l\'Armée et d\'Histoire militaire', 14),
        // prettier-ignore
        p('Q1816400', 'Tour du Midi', 'monument', ['monuments', 'history', 'photo'], 50.83778, 4.3375, 2, 'La tour du Midi (en néerlandais : Zuidertoren) est un gratte-ciel de Bruxelles, en Belgique. Elle est située à Saint-Gilles, non loin de la gare de Bruxelles-Midi, dont elle tient son nom.', 'Tour du midi.jpg', 'Tour du Midi', 14),
        // prettier-ignore
        p('Q943581', 'Musée Magritte', 'museum', ['museums', 'art'], 50.8424, 4.35893, 2, 'Le musée Magritte (en néerlandais : Magritte Museum) est une section des musées royaux des Beaux-Arts de Belgique (MRBAB) logée dans l\'hôtel du Lotto, un édifice qui fait partie du vaste ensemble architectural de style néo-classique de la place Royale de…', 'Belgique - Bruxelles - Hôtel du Lotto - 02.JPG', 'Musée Magritte', 46),
        // prettier-ignore
        p('Q222297', 'Muséum des sciences naturelles', 'museum', ['museums', 'history'], 50.83653, 4.37669, 2, 'Le Muséum des sciences naturelles (en néerlandais : Museum voor Natuurwetenschappen), partie intégrante de l\'Institut royal des sciences naturelles de Belgique (IRSNB), est un musée d\'histoire naturelle et un centre de recherche scientifique belge de…', 'Muséum des Sciences naturelles de Belgique (entrée).JPG', 'Muséum des sciences naturelles', 13),
        // prettier-ignore
        p('Q109937087', 'Porte de Hal', 'monument', ['monuments', 'history', 'photo'], 50.83297, 4.34479, 2, 'La porte de Hal, parfois appelée porte de Halle (en néerlandais : Hallepoort), construite en 1381, est le dernier vestige de la seconde enceinte médiévale de la ville de Bruxelles.', 'Bruxelles Porte de Hal 5.jpg', 'Porte de Hal', 12),
        // prettier-ignore
        p('Q1165167', 'Musée juif de Belgique', 'museum', ['museums', 'history'], 50.84077, 4.35333, 2, 'Le musée juif de Belgique (en néerlandais : Joods Museum van België), situé rue des Minimes 21 à Bruxelles, rassemble une vaste collection d\'objets de tradition juive provenant essentiellement d\'Europe, d\'Asie et d\'Afrique, dont les plus anciens remontent…', 'LogoMuséejuifdeBelgique.jpg', 'Musée juif de Belgique', 11),
        // prettier-ignore
        p('Q1704088', 'Parc Josaphat', 'park', ['nature', 'family'], 50.86222, 4.38722, 2, 'Le parc Josaphat (en néerlandais : Josaphatpark) est un parc schaerbeekois de 20 ha à Bruxelles aménagé par le paysagiste Edmond Galoppin en 1904.', 'Parc Josaphat (DSCF1381).jpg', 'Parc Josaphat', 11),
        // prettier-ignore
        p('Q2636175', 'Tour Madou', 'monument', ['monuments', 'history', 'photo'], 50.84939, 4.3698, 2, 'La tour Madou (en néerlandais : Madoutoren), anciennement aussi tour Olivetti (en néerlandais : Olivettitoren), renommée « Madou Plaza » en 1988, est un gratte-ciel de style moderne situé place Madou, le long de la petite ceinture, à Saint-Josse-ten-Noode,…', 'Madou Plaza.JPG', 'Tour Madou', 11),
        // prettier-ignore
        p('Q2086424', 'Abbaye de la Cambre', 'church', ['monuments', 'history'], 50.8188, 4.3741, 2, 'L\'abbaye de la Cambre (en néerlandais : Abdij Ter Kameren) est un ancien monastère de moniales cisterciennes nobles, fondé en 1201 et supprimé en 1796.', 'Abb.de la Cambre entrée.JPG', 'Abbaye de la Cambre', 10),
        // prettier-ignore
        p('Q2068998', 'Avenue Louise', 'neighborhood', ['photo', 'shopping'], 50.82684, 4.36432, 2, 'L\'avenue Louise (en néerlandais : Louizalaan) est une avenue de l\'extension sud de la ville de Bruxelles, d\'Ixelles et de Saint-Gilles dans la Région de Bruxelles-Capitale en Belgique.', 'Avenue Louise (1).JPG', 'Avenue Louise', 10),
        // prettier-ignore
        p('Q2560724', 'Forest National', 'monument', ['localCulture', 'monuments'], 50.80975, 4.3263, 2, 'Forest National [fɔ.ʀɛ.na.sjɔ.nal] (néerlandais : Vorst-Nationaal), est une salle de concert située à Forest, en Région bruxelloise, en Belgique.', 'Fontaines D.C. in Vorst Nationaal, Brussels (15-11-2024) (2).jpg', 'Forest National', 10),
        // prettier-ignore
        p('Q1216084', 'Maison d\'Érasme', 'museum', ['museums', 'history'], 50.8365, 4.30814, 2, 'La maison d’Érasme (en néerlandais : Erasmushuis) ou musée de la Maison d\'Érasme, sise près de la collégiale Saints-Pierre-et-Guidon, à Anderlecht (Bruxelles) et datant du XVe siècle, est une ancienne maison de chanoine attaché à la collégiale.', 'Maison d\'Érasme.jpg', 'Maison d\'Érasme', 10),
        // prettier-ignore
        p('Q28485845', 'Palais de la Bourse', 'monument', ['monuments', 'history', 'photo'], 50.84797, 4.3504, 2, 'Le palais de la Bourse ou la Bourse (en néerlandais : Beurspaleis ou de Beurs) est un bâtiment éclectique mêlant les styles néo-Renaissance et Second Empire, construit entre 1868 et 1873 à Bruxelles (Belgique) par l\'architecte Léon Suys.', 'Front of Brussels Stock Exchange 2023 cropped.jpg', 'Palais de la Bourse (Bruxelles)', 10),
        // prettier-ignore
        p('Q3533638', 'Tour des Finances', 'monument', ['monuments', 'history', 'photo'], 50.85291, 4.36421, 2, 'La tour des Finances (en néerlandais : Financietoren) est un gratte-ciel de la ville de Bruxelles, en Belgique, culminant à 174 mètres de haut et abritant initialement l\'administration des Finances belges.', 'Belgique - Bruxelles - Tour des Finances - 02.jpg', 'Tour des Finances', 10),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('stockholm');
    return {
      city: {
        key: 'stockholm',
        name: 'Stockholm',
        aliases: ['stockholm'],
        center: { latitude: 59.3294, longitude: 18.0686 },
        timezone: 'Europe/Stockholm',
      },
      places: [
        // prettier-ignore
        p('Q750444', 'Palais royal de Stockholm', 'monument', ['monuments', 'history', 'photo'], 59.32667, 18.07167, 3, 'Le palais royal de Stockholm (en suédois : Stockholms slott) est un palais royal situé sur le Norrström, dans la partie nord de Gamla stan (la vieille ville) de Stockholm, en Suède. Il s\'agit de la résidence officielle des monarques de Suède.', 'Stockholms slott kollage 2011.jpg', 'Palais royal de Stockholm', 44),
        // prettier-ignore
        p('Q213988', 'Cimetière boisé de Stockholm', 'monument', ['monuments', 'history', 'photo'], 59.27556, 18.09944, 3, 'Le cimetière boisé de Stockholm (Skogskyrkogården i Stockholm) est un cimetière boisé situé dans le quartier Gamla Enskede à Stockholm en Suède.', 'Skogskyrkogården Gravfält.jpg', 'Cimetière boisé de Stockholm', 43),
        // prettier-ignore
        p('Q1138684', 'Strawberry Arena', 'monument', ['sport', 'monuments'], 59.3725, 18, 3, 'La Strawberry Arena (anciennement Friends Arena, également appelée Nationalarenan) est un stade à toit rétractable à Solna, près de Stockholm. Il est le plus grand stade des pays nordiques.', 'Friends Arena (7751335978).jpg', 'Strawberry Arena', 41),
        // prettier-ignore
        p('Q901371', 'Musée Vasa', 'museum', ['museums', 'history'], 59.32794, 18.09139, 3, 'Le musée Vasa (suédois : Vasamuseet) est un musée maritime situé en Suède à Stockholm, sur l\'île de Djurgården.', 'Stockholm Vasa Museum and Nordic Museum 09.jpg', 'Musée Vasa', 39),
        // prettier-ignore
        p('Q842858', 'Nationalmuseum', 'museum', ['museums', 'art'], 59.32861, 18.07833, 3, 'Le National museum est un musée situé à Stockholm en Suède, sur la presqu\'île de Blasieholmen. Il a été fondé en 1792, et est consacré à l\'art, du XVIe siècle au XXe siècle, avec une section consacrée au design contemporain.', 'Nationalmuseum stockholm 20050902 001.jpg', 'Nationalmuseum', 39),
        // prettier-ignore
        p('Q725108', 'Skansen', 'museum', ['museums', 'history'], 59.32611, 18.10361, 3, 'Skansen est un musée de plein air à vocation ethnologique ainsi qu\'un parc zoologique situé sur l\'île de Djurgården à Stockholm. Il a été fondé en 1891 par Artur Hazelius afin de montrer le mode de vie en Suède durant les siècles passés.', '2010-09-12 - Entrée du park SKANSEN.jpg', 'Skansen', 38),
        // prettier-ignore
        p('Q1968711', 'Musée Nobel', 'museum', ['museums', 'history'], 59.32464, 18.07143, 3, 'Le musée Nobel (Nobelmuseet) est un musée situé dans la vieille ville de Stockholm en Suède, au rez-de-chaussée du bâtiment de l\'Académie suédoise: Börshuset. Il a ouvert ses portes en 2001, pour les 100 ans du prix Nobel.', 'Nobelmuseet 2009.jpg', 'Musée Nobel', 35),
        // prettier-ignore
        p('Q1133075', 'Storkyrkan', 'church', ['monuments', 'history'], 59.32583, 18.07056, 3, 'La Storkyrkan (ce qui signifie littéralement « la grande église »), ou église Saint-Nicolas (Sankt Nikolai kyrka), également la cathédrale de Stockholm, est un édifice religieux, le deuxième plus ancien de Stockholm en Suède.', '2023 Storkyrkan, Stockholm (3).jpg', 'Storkyrkan', 34),
        // prettier-ignore
        p('Q1142142', 'Musée nordique', 'museum', ['museums', 'history'], 59.32917, 18.09333, 3, 'Le Musée nordique (Nordiska museet en suédois), situé à sur l\'île de Djurgården à Stockholm en Suède, est un musée consacré à l\'histoire du peuple suédois et de sa culture depuis la fin du Moyen Âge jusqu\'à l\'époque contemporaine.', 'Nordiska Museet Logo.svg', 'Musée nordique', 33),
        // prettier-ignore
        p('Q1274511', 'Moderna Museet', 'museum', ['museums', 'art'], 59.32639, 18.08361, 3, 'Moderna Museet est un musée d\'art moderne situé sur l\'île de Skeppsholmen dans le centre de Stockholm en Suède. Il a ouvert ses portes en 1958 et son premier directeur fut Pontus Hultén. Le musée dispose depuis 2009 d\'un second établissement à Malmö.', 'Moderna museet, 2006.jpg', 'Moderna Museet', 30),
        // prettier-ignore
        p('Q1420103', 'Musée suédois d\'histoire naturelle', 'museum', ['museums', 'history'], 59.36889, 18.05361, 3, 'Le Musée suédois d\'histoire naturelle (en suédois : Naturhistoriska riksmuseet) situé à Stockholm, a été fondé en 1819 par l\'Académie royale des sciences de Suède et reçoit des collections rassemblées par l\'Académie depuis sa fondation en 1739.', 'Naturhistoriska riksmuseet.JPG', 'Musée suédois d\'histoire naturelle', 30),
        // prettier-ignore
        p('Q657118', 'Église de Riddarholmen', 'church', ['monuments', 'history'], 59.32472, 18.06472, 3, 'L’église de Riddarholmen (en suédois : Riddarholmskyrkan) est une ancienne abbaye de la ville de Stockholm. Située sur l\'île de Riddarholmen, au cœur de la vieille ville (Gamla stan), elle est la nécropole des souverains suédois.', 'NZ7 3460 (52488109887).jpg', 'Église de Riddarholmen', 30),
        // prettier-ignore
        p('Q1726607', 'Musée historique de Stockholm', 'museum', ['museums', 'art'], 59.33472, 18.09028, 2, 'Le musée historique (Historiska museet) est un musée situé à Narvavägen 13 dans le quartier d\'Östermalm à Stockholm en Suède.', 'Historiska Logo.svg', 'Musée historique de Stockholm', 28),
        // prettier-ignore
        p('Q5574523', 'Château de Haga', 'monument', ['monuments', 'history', 'photo'], 59.36361, 18.03944, 2, 'Le château de Haga se situe à Solna dans le Grand Stockholm. Il est la résidence de la princesse héritière de Suède Victoria et de son mari, le prince Daniel.', 'Haga slott 2008b.jpg', 'Château de Haga', 25),
        // prettier-ignore
        p('Q2743819', 'ABBA the Museum', 'museum', ['museums', 'history'], 59.3179, 18.0857, 2, 'Abba the Museum (Abba, le musée en anglais) est un musée consacré au groupe de musique suédois ABBA, situé à Stockholm en Suède. Il a ouvert ses portes le 7 mai 2013.', 'ABBA The Museum logo.svg', 'ABBA the Museum', 50),
        // prettier-ignore
        p('Q844426', 'Sergels torg', 'monument', ['monuments', 'history', 'photo'], 59.3325, 18.06444, 2, 'Sergels torg, soit la place Sergel en français, est une place du centre de Stockholm en Suède. Elle porte le nom du sculpteur du XVIIIe siècle Johan Tobias Sergel, dont l\'atelier était situé dans les environs.', 'Sergelstorg 2008.jpg', 'Sergels torg', 21),
        // prettier-ignore
        p('Q260304', 'Gröna Lund', 'themePark', ['funParks', 'family'], 59.32373, 18.09882, 2, 'Gröna Lund est un parc d\'attractions situé sur l\'île de Djurgården à Stockholm, en Suède. Il a été créé en 1883 et est le plus vieux parc d\'attractions suédois. Il s\'étend sur une surface assez faible, mais contient les manèges les plus typiques.', 'Grona lund logo.gif', 'Gröna Lund', 20),
        // prettier-ignore
        p('Q666729', 'Kungsholmen', 'monument', ['monuments', 'history', 'photo'], 59.33294, 18.02348, 2, 'Kungsholmen est une île de Stockholm en Suède sur le lac Mälar, et qui a donné son nom à un district de Kungsholmen.', 'Mankell Kungsholmen.jpg', 'Kungsholmen', 20),
        // prettier-ignore
        p('Q298289', 'Musée des antiquités de l\'Extrême-Orient', 'museum', ['museums', 'history'], 59.32694, 18.08194, 2, 'Le musée des antiquités de l\'Extrême-Orient (Östasiatiska museet) est un musée public situé à Stockholm, en Suède, sur l\'île de Skeppsholmen, dans l\'édifice Tyghuset.', 'Östasiatiska museet 2009.jpg', 'Musée des antiquités de l\'Extrême-Orient', 20),
        // prettier-ignore
        p('Q15042147', 'Cathédrale Saint-Éric de Stockholm', 'church', ['monuments', 'history'], 59.31377, 18.07234, 2, 'La cathédrale Saint-Éric de Stockholm (en suédois : Sankt Eriks katolska domkyrka) est le siège épiscopal du diocèse catholique de Stockholm. Située dans le quartier de Södermalm, elle fut édifiée en 1892.', 'Katolska Domkyrkan Stockholm.JPG', 'Cathédrale Saint-Éric de Stockholm', 19),
        // prettier-ignore
        p('Q681497', 'Observatoire de Stockholm', 'monument', ['monuments', 'history', 'photo'], 59.34167, 18.05472, 2, 'L\'observatoire de Stockholm (en suédois : Stockholms observatorium) est un institut de recherche astronomique à Stockholm (Suède), fondé au XVIIIe siècle, et faisant partie aujourd\'hui de l\'université de Stockholm.', 'Observatoriet-2003-05-05.jpg', 'Observatoire de Stockholm', 18),
        // prettier-ignore
        p('Q59482', 'Palais de Rosendal', 'monument', ['monuments', 'history', 'photo'], 59.32888, 18.11731, 2, 'Le palais de Rosendal est une maison de plaisance qui est située sur l\'île de Djurgården à Stockholm en Suède. L\'édifice fut construit pendant les années 1823-1826, suivant le dessin de l\'architecte Fredrik Blom.', 'Rosendals palace May 2012.jpg', 'Palais de Rosendal', 18),
        // prettier-ignore
        p('Q1608760', 'Hötorget', 'monument', ['monuments', 'history', 'photo'], 59.335, 18.063, 2, 'Hötorget (littéralement « la place du foin »), est une place du centre de Stockholm en Suède, dans le district de Norrmalm. Elle accueille tous les jours un marché de fruits et légumes, et est vidée tous les soirs.', 'Hotorget-2003-05-12.jpg', 'Hötorget', 14),
        // prettier-ignore
        p('Q1750652', 'Norrmalmstorg', 'monument', ['monuments', 'history', 'photo'], 59.33333, 18.07278, 2, 'Norrmalmstorg (historiquement Packaretorget et aussi Fiskartorget) est une place située entre Hamngatan et Smålandsgatan à Norrmalm dans le centre de Stockholm. La place a reçu son nom actuel en 1853.', 'Norrmalmstorg 1900talet ugglan.jpg', 'Norrmalmstorg', 13),
        // prettier-ignore
        p('Q772914', 'Palais de Wrangel', 'monument', ['monuments', 'history', 'photo'], 59.32504, 18.06276, 2, 'Le palais de Wrangel ou palais Wrangelska (en suédois Wrangelska palatset) est un bâtiment situé sur l\'îlot Riddarholmen dans le centre historique de Stockholm.', 'Wrangelska palatset mot torget.jpg', 'Palais de Wrangel', 12),
        // prettier-ignore
        p('Q653726', 'Parc Haga', 'park', ['nature', 'family'], 59.36111, 18.03333, 2, 'Le parc Haga, en suédois Hagaparken, est un parc à l\'anglaise situé à Solna dans la proche banlieue de Stockholm en Suède. Créé sous l\'impulsion du roi Gustave III, il s\'étend sur 144 hectares, sur la rive ouest du lac Brunnsviken.', 'Hagaparken Kupferzelt 2007.jpg', 'Parc Haga', 12),
        // prettier-ignore
        p('Q1191599', 'Pavillon de Gustave III', 'monument', ['monuments', 'history', 'photo'], 59.36278, 18.03917, 2, 'Le pavillon de Gustave III est un bâtiment situé dans le parc Haga tout près de Stockholm en Suède. Il a été construit entre 1787 et 1792 à l\'initiative du roi Gustave III.', 'Gustav III paviljong maj 2010.jpg', 'Pavillon de Gustave III', 12),
        // prettier-ignore
        p('Q2261112', 'Stureplan', 'monument', ['monuments', 'history', 'photo'], 59.33611, 18.07278, 2, 'Stureplan est une place publique du centre-ville de Stockholm, la capitale de la Suède.', 'Stureplan 2007.jpg', 'Stureplan', 11),
        // prettier-ignore
        p('Q1897080', 'Mariatorget', 'monument', ['monuments', 'history', 'photo'], 59.31806, 18.0625, 2, 'Mariatorget est une place ainsi qu\'un parc situé sur l\'île de Södermalm, à Stockholm en Suède.', 'Torsfiske 002.jpg', 'Mariatorget', 10),
        // prettier-ignore
        p('Q1512169', 'Strandvägen', 'neighborhood', ['photo', 'shopping'], 59.33167, 18.08833, 2, 'Strandvägen (en français Route du Rivage) est une avenue prestigieuse de Stockholm (Suède).', 'Strandvägen.JPG', 'Strandvägen', 9),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('krakow');
    return {
      city: {
        key: 'krakow',
        name: 'Cracovie',
        aliases: ['cracovie', 'krakow', 'cracow'],
        center: { latitude: 50.067, longitude: 19.95 },
        timezone: 'Europe/Warsaw',
      },
      places: [
        // prettier-ignore
        p('Q638519', 'Cathédrale du Wawel', 'church', ['monuments', 'history'], 50.05464, 19.93542, 3, 'La cathédrale du Wawel ou basilique-cathédrale Saints-Stanislas-et-Venceslas de Cracovie (en polonais Bazylika archikatedralna św. Stanisława i św. Wacława) est l’église principale de l’archidiocèse de Cracovie.', 'Church of St. Stanislaus and St. Wenceslaus, Wawel 1, Old Town, Krakow, Poland.jpg', 'Cathédrale du Wawel', 43),
        // prettier-ignore
        p('Q1143171', 'Basilique Sainte-Marie de Cracovie', 'church', ['monuments', 'history'], 50.06167, 19.93917, 3, 'La basilique Sainte-Marie de Cracovie ou basilique Notre-Dame de Cracovie (en polonais Kościół Mariacki ou Kościół archiprezbiterialny pw.', 'Church of Our Lady Assumed into Heaven, 5 Mariacki square, Old Town, Kraków, Poland.jpg', 'Basilique Sainte-Marie de Cracovie', 37),
        // prettier-ignore
        p('Q770631', 'Place du marché de Cracovie', 'monument', ['monuments', 'history', 'photo'], 50.06167, 19.93722, 3, 'La place du marché (principal) (en polonais : Rynek Główny) de Cracovie — la deuxième ville de Pologne en population —, aménagée en 1257 est la plus grande place médiévale de toute l\'Europe.', 'Sukiennice and Main Market Square Krakow Poland.JPG', 'Place du marché de Cracovie', 30),
        // prettier-ignore
        p('Q1450630', 'Musée Czartoryski', 'museum', ['museums', 'history'], 50.06471, 19.94004, 2, 'Le musée Czartoryski de Cracovie a été ouvert en 1878. Ses origines remontent à 1801 et aux collections de la princesse Izabela Czartoryska, présentées dans son musée de Puławy. À la fin du XIXe siècle, les collections ont été transférées à Cracovie.', 'MNK logo 2023 kolorowe.png', 'Musée Czartoryski', 29),
        // prettier-ignore
        p('Q195311', 'Musée national de Cracovie', 'museum', ['museums', 'history'], 50.06, 19.92389, 2, 'Le musée national de Cracovie (Muzeum Narodowe w Krakowie) est le plus ancien et le plus grand musée national en Pologne. Il a été créé en 1879, alors que l\'État polonais n\'existait pas, par une résolution du conseil municipal de Cracovie.', 'MNK logo 2023 kolorowe.png', 'Musée national de Cracovie', 29),
        // prettier-ignore
        p('Q377904', 'Musée de l\'aviation polonaise', 'museum', ['museums', 'history'], 50.07767, 19.99242, 2, 'Le musée de l’Aviation polonaise de Cracovie (en polonais : Muzeum Lotnictwa Polskiego w Krakowie) est le plus important musée aéronautique de Pologne. Il occupe une partie de l\'ancien aéroport du Kraków-Rakowice-Czyżyny, au nord-est de Cracovie.', '20180919-DJI 0726.jpg', 'Musée de l\'aviation polonaise', 23),
        // prettier-ignore
        p('Q1195738', 'Église Saint-André de Cracovie', 'church', ['monuments', 'history'], 50.05661, 19.9384, 2, 'L\'église Saint-André de Cracovie (en polonais : Kościół św. Andrzeja) est une église monastique catholique romaine historique des Clarisses située à Cracovie au 54 rue Grodzka, dans la vieille ville.', 'Church of St. Andrew, 54 Grodzka Street, Old Town, Kraków, Poland.jpg', 'Église Saint-André de Cracovie', 20),
        // prettier-ignore
        p('Q1363724', 'Porte Florian', 'monument', ['monuments', 'history', 'photo'], 50.06472, 19.94139, 2, 'La porte Florian (en allemand : Florianstor ; ancien nom allemand : Florianertor) est la dernière porte de ville conservée des remparts de Cracovie. Construite au début du XIVe siècle, elle mesure 34,5 m de haut.', 'St. Florian\'s Gate, view from S, Pijarska street, Old Town, Kraków, Poland.jpg', 'Porte Florian', 18),
        // prettier-ignore
        p('Q1457419', 'Cimetière de Rakowice', 'monument', ['monuments', 'history', 'photo'], 50.07556, 19.95389, 2, 'Le cimetière de Rakowice ou Rakowicki (polonais : cmentarz Rakowicki) à Cracovie, conçu au début du XIXe siècle (1801-1802), est la nécropole de prestige de l\'ancienne capitale de la Pologne et un des cimetières les plus célèbres du pays.', 'Rakowicki Cemetery, Cracow, Poland 1.jpg', 'Cimetière de Rakowice', 16),
        // prettier-ignore
        p('Q1945780', 'Parc Planty de Cracovie', 'park', ['nature', 'family'], 50.06111, 19.94389, 2, 'Le parc Planty de Cracovie est un parc urbain situé à la périphérie de la vieille ville de Cracovie (Pologne).', 'Krakow Center - basic map.svg', 'Parc Planty de Cracovie', 16),
        // prettier-ignore
        p('Q3527492', 'Théâtre Juliusz-Słowacki', 'monument', ['localCulture', 'monuments'], 50.0639, 19.94306, 2, 'Le Théâtre Juliusz Słowacki à Cracovie (en polonais: Teatr im. Juliusza Słowackiego w Krakowie) est un des théâtres les plus connus de Pologne.', 'TeatrIm.JuliuszaSłowackiego-WidokZPlacuŚw.Ducha-POL, Kraków.jpg', 'Théâtre Juliusz-Słowacki', 15),
        // prettier-ignore
        p('Q1328725', 'Église Saint-François-d\'Assise de Cracovie', 'church', ['monuments', 'history'], 50.05913, 19.93573, 2, 'L\'église Saint-François-d\'Assise (en polonais : Bazylika św.', 'St. Francis of Assisi Church, 2 Franciszkańska street, bird\'s eye view 2025, Old Town, Kraków, Poland.jpg', 'Église Saint-François-d\'Assise de Cracovie', 15),
        // prettier-ignore
        p('Q936830', 'Sanctuaire de la Miséricorde divine de Cracovie', 'church', ['monuments', 'history'], 50.02, 19.9375, 2, 'Le sanctuaire de la Miséricorde divine (en polonais : Sanktuarium Bożego Miłosierdzia), situé à Cracovie en Pologne, est un sanctuaire international et une basilique de l\'Église catholique romaine en l\'honneur de l\'icône de la Miséricorde divine qui y est…', 'Church of Divine Mercy, 3 Siostry Faustyny street, Łagiewniki, Kraków Poland.jpg', 'Sanctuaire de la Miséricorde divine de Cracovie', 14),
        // prettier-ignore
        p('Q1420580', 'Skałka', 'church', ['monuments', 'history'], 50.04833, 19.93778, 2, 'La Basilique Saint Michel Archange et Saint Stanislas l\'Évêque et le Martyre, connue aussi sous les noms de Basilique des Paulins, Skałka ou Na Skałce (en polonais : sur la roche) est un complexe religieux polonais, comprenant une église et un monastère…', 'Kościół na Skłace od strony Wisły 2019.jpg', 'Skałka', 14),
        // prettier-ignore
        p('Q3329434', 'Musée archéologique de Cracovie', 'museum', ['museums', 'history'], 50.05774, 19.936, 2, 'Le musée archéologique de Cracovie (Muzeum Archeologiczne w Krakowie en polonais) a été fondé en 1850.', 'MuzeumArcheologiczne-WidokOdStronyPlant-POL, Kraków.jpg', 'Musée archéologique de Cracovie', 13),
        // prettier-ignore
        p('Q11787222', 'Musée d\'Art contemporain de Cracovie', 'museum', ['museums', 'art'], 50.04778, 19.9611, 2, 'Le Musée d\'art contemporain de Cracovie est un musée créé par la municipalité de Cracovie.', '2727 MOCAK 2011.jpg', 'Musée d\'Art contemporain de Cracovie', 13),
        // prettier-ignore
        p('Q136785685', 'Centre historique de Cracovie', 'neighborhood', ['photo', 'shopping'], 50.067, 19.96, 2, 'Le centre historique de Cracovie (en polonais Historyczne centrum Krakowa) est site du patrimoine mondial de l\'UNESCO. Le centre historique de Cracovie se compose de quatre anciens quartiers:', 'Main Market Square, view from S, Old Town, Kraków, Poland.jpg', 'Centre historique de Cracovie', 11),
        // prettier-ignore
        p('Q11823211', 'Monument Grunwald', 'monument', ['monuments', 'history', 'photo'], 50.06642, 19.94214, 2, 'Le monument Grunwald (en polonais pomnik Grunwaldzki) est une statue équestre du roi Ladislas II Jagellon II situé à Cracovie.', 'Grunwald Monument, Matejko Square, Kraków, Poland.jpg', 'Monument Grunwald (Cracovie)', 11),
        // prettier-ignore
        p('Q616675', 'Palais épiscopal de Cracovie', 'monument', ['monuments', 'history', 'photo'], 50.05954, 19.93513, 2, 'Le Palais épiscopal de Cracovie est situé rue Franciszkańska dans la vieille ville de Cracovie. Il est le siège des évêques de Cracovie depuis la fin du XIVe siècle.', 'Krakow BishopsPalace D10.jpg', 'Palais épiscopal de Cracovie', 11),
        // prettier-ignore
        p('Q9344362', 'Théâtre Stary', 'monument', ['localCulture', 'monuments'], 50.06321, 19.93545, 2, 'Le Théâtre Stary (Vieux Théâtre) de Cracovie est une scène polonaise inaugurée en 1781. Il est le deuxième théâtre le plus ancien de Pologne après le Théâtre national de Varsovie fondé en 1765.', 'National Old Theatre, 5 Jagiellońska Street, Old Town, Kraków, Poland.jpg', 'Théâtre Stary', 9),
        // prettier-ignore
        p('Q2358590', 'Błonia', 'park', ['nature', 'family'], 50.05951, 19.91014, 2, 'Le parc de Błonia est un espace vert de 48 hectares adjacent au centre historique de Cracovie, en Pologne.', 'Krakow Blonia (Meadow) view to W,Krakow,Poland.jpg', 'Błonia', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('palma');
    return {
      city: {
        key: 'palma',
        name: 'Palma de Majorque',
        aliases: ['palma', 'majorque', 'mallorca'],
        center: { latitude: 39.5667, longitude: 2.65 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q1298819', 'Cathédrale de Palma de Majorque', 'church', ['monuments', 'history'], 39.56731, 2.64846, 3, 'La cathédrale de Majorque, localement appelée Catedral-Basílica de Santa María de Palma de Mallorca ou Catedral de Mallorca est le plus grand édifice religieux de l\'île de Majorque et le deuxième d\'Espagne par sa longueur (109 mètres) après la cathédrale…', 'Mallorca - Kathedrale von Palma6.jpg', 'Cathédrale de Palma de Majorque', 32),
        // prettier-ignore
        p('Q261707', 'Château de Bellver', 'monument', ['monuments', 'history', 'photo'], 39.5638, 2.61937, 2, 'Le château de Bellver (en espagnol : Castillo de Bellver, en catalan : Castell de Bellver, littéralement « château belle vue ») date du XIVe siècle.', 'Mallorca - Palma de Mallorca - Castell de Bellver 1.jpg', 'Château de Bellver', 27),
        // prettier-ignore
        p('Q3176377', 'Palais royal de l\'Almudaina', 'monument', ['monuments', 'history', 'photo'], 39.5675, 2.64722, 2, 'Le palais de l’Almudaina est un palais et une des résidences du roi d\'Espagne situé à Palma à côté de La Seu.', 'Palma de Mallorca Royal Palace La Almudaina.jpg', 'Palais royal de l\'Almudaina', 14),
        // prettier-ignore
        p('Q949576', 'Fondation Pilar-et-Joan-Miró', 'museum', ['museums', 'history'], 39.555, 2.60917, 2, 'La Fondation Pilar et Joan Miró (en catalan Fundació Pilar i Joan Miró) est un musée d’art plastique situé à Palma de Majorque.', 'Miro\'s Studio Sert - Palma de Mallorca.jpg', 'Fondation Pilar-et-Joan-Miró', 11),
        // prettier-ignore
        p('Q5856454', 'Phare de Portopí', 'monument', ['monuments', 'history', 'photo'], 39.54857, 2.62363, 2, 'Le Phare de Portopí ou Porto Pí, ou encore Torre de Señales de Portopí est un phare situé dans le quartier de Portopí dans la ville de Palma, au sud-ouest de l\'île de Majorque, dans l\'archipel des Îles Baléares (Espagne).', 'Torre de Senyals de Porto Pi - RI-5I-0004926 -.JPG', 'Phare de Portopí', 7),
        // prettier-ignore
        p('Q1034758', 'Capocorb Vell', 'monument', ['monuments', 'history', 'photo'], 39.3976, 2.8241, 2, 'Capocorb Vell, ou selon son nom complet le village talayotique de Capocorb Vell, est un site archéologique situé dans la commune de Llucmajor, sur l\'île de Majorque dans l\'archipel des Baléares en Espagne.', 'Poblat Capocorb.jpg', 'Capocorb Vell', 6),
        // prettier-ignore
        p('Q3162407', 'Jardin botanique de Sóller', 'park', ['nature', 'family'], 39.76458, 2.70959, 2, 'Le jardin botanique de Sóller ou musée des Sciences Naturelles des Baléares à Sóller est consacré à l\'étude et à la conservation de la nature dans les îles Baléares, ainsi qu\'à la diffusion des informations afférentes à ces sujets.', 'Botanisk have i Sóller 1.jpg', 'Jardin botanique de Sóller', 6),
        // prettier-ignore
        p('Q11682892', 'Église Sainte-Eulalie de Palma', 'church', ['monuments', 'history'], 39.56917, 2.65111, 2, 'L\'église Sainte-Eulalie est une église catholique située à Palma (Majorque) nommée en référence à Eulalie de Barcelone.', '14-01-22-palma-de-mallorca-181.jpg', 'Église Sainte-Eulalie de Palma', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('valencia');
    return {
      city: {
        key: 'valencia',
        name: 'Valence',
        aliases: ['valence', 'valencia'],
        center: { latitude: 39.4702, longitude: -0.3768 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q202762', 'Stade de Mestalla', 'monument', ['sport', 'monuments'], 39.47466, -0.35836, 3, 'Le stade de Mestalla (familièrement « le Mestalla » ; stade Lluís Casanova entre 1969 et 1994) est un stade de football qui accueille les matchs du Valence CF depuis 1923.', 'Mestalla antes del partido Valencia-Barcelona LaLiga 2023-2024.jpg', 'Stade de Mestalla', 48),
        // prettier-ignore
        p('Q1466926', 'Cathédrale Sainte-Marie de Valence', 'church', ['monuments', 'history'], 39.47583, -0.375, 2, 'La cathédrale Sainte-Marie est une cathédrale située dans la ville de Valence en Espagne. Son appellation complète est église cathédrale-basilique métropolitaine de l\'Assomption de Notre-Dame de Valence.', '224 Catedral de València, porta de l\'Almoina, cimbori i el Miquelet.jpg', 'Cathédrale Sainte-Marie de Valence', 29),
        // prettier-ignore
        p('Q2447851', 'L\'Oceanogràfic', 'aquarium', ['funParks', 'family'], 39.45279, -0.34812, 2, 'L\'Oceanogràfic est un océanarium espagnol situé au sein de la Cité des arts et des sciences de Valence. Inauguré en 2003, il est la propriété de celle-ci, qui est une entreprise publique de la Généralité valencienne.', 'OceanograficLogo.jpg', 'L\'Oceanogràfic', 15),
        // prettier-ignore
        p('Q1748404', 'Musée des Beaux-Arts de Valence', 'museum', ['museums', 'art'], 39.47917, -0.37083, 2, 'Le musée des Beaux-Arts de Valence est le musée de peinture le plus important de Valence, en Espagne. C’est une référence importante pour les maîtres anciens et un des musées de référence en Espagne.', 'Museu belles arts valència2.jpg', 'Musée des Beaux-Arts de Valence (Espagne)', 14),
        // prettier-ignore
        p('Q2197068', 'Marché central de Valence', 'market', ['markets', 'localFood'], 39.4735, -0.37894, 2, 'Le marché central (en catalan : Mercat Central ; en espagnol : Mercado Central) de la ville de Valence, en Espagne, est un édifice conçu en 1914 par les architectes barcelonais Alexandre Soler i March et Francesc Guàrdia i Vial, tous deux formés à l\'Escola…', 'Mercat façana5.jpg', 'Marché central de Valence', 55),
        // prettier-ignore
        p('Q939288', 'Musée des sciences Príncipe Felipe', 'museum', ['museums', 'history'], 39.45605, -0.35248, 2, 'Le musée des sciences Príncipe Felipe est un musée de sciences naturelles qui fait partie de l’ensemble architectural de la Cité des arts et des sciences de Valence en Espagne.', 'Museo Príncipe Felipe, Ciudad de las Artes y las Ciencias, Valencia, España, 2014-06-29, DD 56.JPG', 'Musée des sciences Príncipe Felipe', 13),
        // prettier-ignore
        p('Q2458493', 'Pont de l\'Assut de l\'Or', 'monument', ['monuments', 'history', 'photo'], 39.4552, -0.34993, 2, 'Le Pont de l\'Assut de l\'Or ou Pont de la Serradora est un pont de Valence qui enjambe le fleuve Turia entre, à l\'est, la Cité des arts et des sciences et, à l\'ouest, l\'Ágora, tous trois étant des réalisations de l\'architecte valencien Santiago Calatrava…', 'Ágora, Ciudad de las Artes y las Ciencias, Valencia, España, 2014-06-29, DD 58.jpg', 'Pont de l\'Assut de l\'Or', 12),
        // prettier-ignore
        p('Q2713406', 'Jardins du Túria', 'park', ['nature', 'family'], 39.48013, -0.38611, 2, 'Les jardins du Turia (Jardín del Turia en espagnol, Jardí del Túria en valencien) sont un parc public de 110 hectares situé à Valence, en Espagne.', 'Jardí del Túria de València, riuet.JPG', 'Jardins du Túria', 11),
        // prettier-ignore
        p('Q1577723', 'Musée valencien d\'ethnologie', 'museum', ['museums', 'history'], 39.47842, -0.38313, 2, 'Le Musée valencien d’ethnologie (Museu Valencià d’Etnologia) fut créé en 1982 et ouvrit ses portes au public en 1983.', 'Museu Valencià d\'Etnologia, sala Secà i Muntanya, carro de televisions.JPG', 'Musée valencien d\'ethnologie', 11),
        // prettier-ignore
        p('Q3393221', 'Palais de la Généralité valencienne', 'monument', ['monuments', 'history', 'photo'], 39.47663, -0.37635, 2, 'Le palais de la Généralité valencienne (en catalan : Palau de la Generalitat Valenciana) est un palais gothique situé dans le centre de Valence où siègent le président et le conseil et de la Généralité valencienne.', 'Palau generalitat9.jpg', 'Palais de la Généralité valencienne', 10),
        // prettier-ignore
        p('Q2437999', 'L\'Umbracle', 'park', ['nature', 'family'], 39.45547, -0.35401, 2, 'L\'Umbracle est un petit jardin public qui fait partie de l\'ensemble architectural de la Cité des arts et des sciences de Valence, conçu par l\'architecte valencien Santiago Calatrava Valls.', 'L\'Umbracle, Valencia, Spain - Jan 2007.jpg', 'L\'Umbracle', 9),
        // prettier-ignore
        p('Q3312208', 'Palais vélodrome Luis Puig', 'monument', ['monuments', 'history', 'photo'], 39.50064, -0.42733, 2, 'Le Palais vélodrome Luis Puig (en valencien : Palau Velòdrom Lluís Puig ; en espagnol : Palacio Velódromo Luis Puig) est une salle de sport située à Valence en Espagne.', 'Velodromo Luis Puig.jpg', 'Palais vélodrome Luis Puig', 9),
        // prettier-ignore
        p('Q9007252', 'Église Saint-Nicolas-et-Saint-Pierre', 'church', ['monuments', 'history'], 39.47613, -0.37884, 2, 'L\'église Saint-Nicolas-et-Saint-Pierre de Valence (Espagne), dédiée à saint Nicolas et à saint Pierre de Vérone, est une église catholique de Valence.', 'Valencia - Iglesia de Sant Nicolau 03.jpg', 'Église Saint-Nicolas-et-Saint-Pierre', 9),
        // prettier-ignore
        p('Q2839013', 'Église Sainte-Catherine de Valence', 'church', ['monuments', 'history'], 39.47408, -0.37655, 2, 'L\'église Sainte-Catherine (catalan : església de Santa Caterina ; espagnol : iglesia de Santa Catalina) est une des églises gothiques valenciennes de la ville de Valence (Espagne).', 'Iglesia de Santa Catarina, Valencia, España, 2014-06-30, DD 143.jpg', 'Église Sainte-Catherine de Valence', 9),
        // prettier-ignore
        p('Q2345508', 'Parc Gulliver', 'park', ['nature', 'family'], 39.4625, -0.35967, 2, 'Le parc Gulliver est un parc situé au centre des Jardins du Turia à Valence, en Espagne. La principale attraction est une sculpture géante de Gulliver, le personnage de Jonathan Swift, au royaume des Lilliputiens.', 'Parque Gulliver 2007 - puroticorico.jpg', 'Parc Gulliver', 8),
        // prettier-ignore
        p('Q3331761', 'Plage de la Malva-Rosa', 'beach', ['beaches', 'water'], 39.47917, -0.32306, 2, 'La plage de la Malvarrosa (en catalan : Platja De La Malva-rosa) est une plage de Valence (Espagne). Son nom ainsi que celui du quartier où elle se trouve, date de 1848.', 'Playa de la Malvarrosa (Valencia) 01.jpg', 'Plage de la Malva-Rosa', 8),
        // prettier-ignore
        p('Q3393224', 'Église des Saints-Jean de Valence', 'church', ['monuments', 'history'], 39.47422, -0.37916, 2, 'L\'église des Saints-Jean de Valence (en catalan : església dels Sants Joans ; en espagnol : iglesia de los Santos Juanes) également connue comme église Saint-Jean du Marché (església de Sant Joan del Mercat ; iglesia de San Juan del Mercado) est une église…', 'Iglesia de los Juanes, Valencia, España, 2014-06-29, DD 19.JPG', 'Église des Saints-Jean de Valence', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('dubrovnik');
    return {
      city: {
        key: 'dubrovnik',
        name: 'Dubrovnik',
        aliases: ['dubrovnik'],
        center: { latitude: 42.6408, longitude: 18.1089 },
        timezone: 'Europe/Zagreb',
      },
      places: [
        // prettier-ignore
        p('Q2497590', 'Palais du Recteur', 'monument', ['monuments', 'history', 'photo'], 42.64028, 18.11083, 2, 'Le palais du Recteur (en croate : Knežev dvor ; en italien : Palazzo dei Rettori) est un palais situé dans la vieille ville de Dubrovnik. Comme son nom l\'indique, il servait de siège au recteur de la république de Raguse entre le XIVe siècle et 1808.', 'Rector\'s palace.jpg', 'Palais du Recteur', 26),
        // prettier-ignore
        p('Q3509032', 'Couvent franciscain de Dubrovnik', 'church', ['monuments', 'history'], 42.6418, 18.1078, 2, 'Le couvent franciscain de Dubrovnik, monastère franciscain de Raguse, dit aussi monastère franciscain des frères mineurs, est un monument considéré comme un chef-d\'œuvre de l\'art roman en Dalmatie.', 'Dubrovnik (57).JPG', 'Couvent franciscain de Dubrovnik', 20),
        // prettier-ignore
        p('Q2986276', 'Palais Sponza', 'monument', ['monuments', 'history', 'photo'], 42.64111, 18.11056, 2, 'Le palais Sponza (en croate : Palača Sponza ; en italien : Palazzo Sponza), également appelé Divona (de dogana, douane), est un palais du XVIe siècle situé à Dubrovnik, en Croatie.', 'Dubrovnik, Sponza\'s palace IMG 8147.jpg', 'Palais Sponza', 20),
        // prettier-ignore
        p('Q3396134', 'Lovrijenac', 'monument', ['monuments', 'history', 'photo'], 42.64073, 18.10441, 2, 'Lovrijenac ou fort Lovrijenac, parfois appelé forteresse Saint-Laurent et surnommé le « Gibraltar de Dubrovnik », est une forteresse située à l\'extérieur du mur ouest de la ville de Dubrovnik, en Croatie, près de la mer.', 'Fort Lovrijenac,Dubrovnik,Croatia.jpg', 'Lovrijenac', 19),
        // prettier-ignore
        p('Q3434033', 'Église Saint-Sauveur de Dubrovnik', 'church', ['monuments', 'history'], 42.6417, 18.1069, 2, 'L\'église Saint-Sauveur de Dubrovnik (en croate : Crkva sv. Spasa) est une petite église votive située à Dubrovnik, dans la Vieille Ville. Elle est dédiée à Jésus-Christ.', 'Saint Saviour Church (Dubrovnik).jpg', 'Église Saint-Sauveur de Dubrovnik', 18),
        // prettier-ignore
        p('Q1442774', 'Pont Franjo-Tuđman', 'monument', ['monuments', 'history', 'photo'], 42.66827, 18.07942, 2, 'Le pont Franjo Tuđman, en croate : Most dr. Franje Tuđmana, est un pont à haubans situé au nord de Dubrovnik en Croatie. Il permet à la route nationale croate D8 de franchir le Rijeka Dubrovačka, un aber de la Mer Adriatique.', 'Dubrovnik-bridge.jpg', 'Pont Franjo-Tuđman', 17),
        // prettier-ignore
        p('Q2750095', 'Synagogue de Dubrovnik', 'church', ['monuments', 'history'], 42.65056, 18.09139, 2, 'La synagogue de Dubrovnik ou Synagogue de Raguse fut construite en 1352. Elle est ainsi la plus ancienne synagogue séfarade encore utilisée aujourd\'hui et la seconde plus ancienne synagogue d\'Europe après la Synagogue vieille-nouvelle de Prague.', 'אבישי טייכר 157.jpg', 'Synagogue de Dubrovnik', 17),
        // prettier-ignore
        p('Q11908072', 'Plage de Banje', 'beach', ['beaches', 'water'], 42.64139, 18.11583, 2, 'Banje est la plage la plus célèbre et la plus populaire de Dubrovnik en Croatie. La plage de galets est située à proximité immédiate de la vieille ville à l\'est, entre l\'hôtel Excelsior et le Lazaret.', 'Banje Beach.jpg', 'Plage de Banje', 7),
        // prettier-ignore
        p('Q910661', 'Vieille ville de Dubrovnik', 'neighborhood', ['photo', 'shopping'], 42.64102, 18.1091, 2, 'La vieille ville de Dubrovnik ou vieille ville de Raguse est le centre historique de cette ville du Sud de la Croatie située sur la côte dalmate.', 'Dubrovnik crop.jpg', 'Vieille ville de Dubrovnik', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('malaga');
    return {
      city: {
        key: 'malaga',
        name: 'Malaga',
        aliases: ['malaga'],
        center: { latitude: 36.721, longitude: -4.4151 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q1582758', 'Cathédrale de l\'Incarnation de Malaga', 'church', ['monuments', 'history'], 36.72004, -4.42012, 2, 'La cathédrale de l\'Incarnation (en espagnol : catedral de la Encarnación), à Malaga, est un des monuments majeurs de la Renaissance en Andalousie.', '"Ein beeindruckendes Beispiel der spanischen Renaissance-Architektur". 07.jpg', 'Cathédrale de l\'Incarnation de Malaga', 29),
        // prettier-ignore
        p('Q3127243', 'Alcazaba', 'monument', ['monuments', 'history', 'photo'], 36.721, -4.416, 2, 'L\'Alcazaba de Malaga (de l\'arabe al-Qasbah, en arabe : قصبة, littéralement citadelle) est un palais et une forteresse bâtie par la Taïfa des Hammudites au XIe siècle dans la ville andalouse de Malaga.', 'Alcazaba de Málaga desde el puerto edited.JPG', 'Alcazaba (Malaga)', 23),
        // prettier-ignore
        p('Q1368396', 'Musée Picasso', 'museum', ['museums', 'history'], 36.72111, -4.41778, 2, 'Le musée Picasso de Malaga est un musée entièrement consacré à l\'artiste Pablo Picasso (1881-1973) ouvert en 2003 à Malaga, en Espagne, ville natale de l\'artiste.', 'MuseoPicassoMalaga.jpg', 'Musée Picasso (Malaga)', 17),
        // prettier-ignore
        p('Q1049197', 'Château du Gibralfaro', 'monument', ['monuments', 'history', 'photo'], 36.72333, -4.41167, 2, 'Le château du Gibralfaro est une forteresse située dans la ville de Malaga en Andalousie (Espagne).', 'Fale - Spain - Malaga - 3.jpg', 'Château du Gibralfaro', 12),
        // prettier-ignore
        p('Q11692328', 'Mosquée de Al-Andalus', 'church', ['monuments', 'history'], 36.7192, -4.4383, 2, 'La Mosquée de Al-Andalus (arabe : مسجد الأندلس), aussi connue sous le nom de Mosquée de Málaga, est un temple islamique situé dans la ville de Málaga, en Espagne. Elle a été inaugurée en 2008.', 'Mezquita de al-Ándalus1.jpg', 'Mosquée de Al-Andalus', 11),
        // prettier-ignore
        p('Q5043601', 'Musée Carmen-Thyssen', 'museum', ['museums', 'history'], 36.72139, -4.42278, 2, 'Le musée Carmen-Thyssen (Museo Carmen Thyssen Málaga) est l\'un des principaux musées de la ville espagnole de Malaga.', 'Museo Carmen Thyssen - Palacio de Villalón.jpg', 'Musée Carmen-Thyssen', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('lyon');
    return {
      city: {
        key: 'lyon',
        name: 'Lyon',
        aliases: ['lyon'],
        center: { latitude: 45.7578, longitude: 4.8322 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q511', 'Musée des Beaux-Arts de Lyon', 'museum', ['museums', 'art'], 45.76685, 4.83363, 2, 'Le musée des Beaux-Arts de Lyon est un musée municipal situé sur la place des Terreaux à Lyon (France) dans l\'abbaye de Saint-Pierre-les-Nonnains, plus connu sous le nom de palais Saint-Pierre.', 'MBA Lyon facade jour.jpg', 'Musée des Beaux-Arts de Lyon', 28),
        // prettier-ignore
        p('Q1521', 'Primatiale Saint-Jean de Lyon', 'church', ['monuments', 'history'], 45.7607, 4.8273, 2, 'La primatiale Saint-Jean-Baptiste-et-Saint-Étienne (dite aussi, plus simplement, cathédrale Saint-Jean) est le siège épiscopal de l\'archidiocèse de Lyon. Elle a rang de cathédrale et de primatiale : l\'archevêque de Lyon a le titre de primat des Gaules.', 'Lyon Cathedral (52163641867).jpg', 'Primatiale Saint-Jean de Lyon', 26),
        // prettier-ignore
        p('Q1516', 'Basilique Notre-Dame de Fourvière', 'church', ['monuments', 'history'], 45.76239, 4.82242, 2, 'La basilique Notre-Dame de Fourvière surplombe la ville de Lyon au sommet de la colline de Fourvière depuis la fin du XIXe siècle. Elle est construite à peu près sur l\'emplacement de l\'ancien forum de Trajan, Forum vetus.', 'Church of Notre Dame de Fourviere - Lyon, France - panoramio.jpg', 'Basilique Notre-Dame de Fourvière', 23),
        // prettier-ignore
        p('Q8399', 'Vieux Lyon', 'neighborhood', ['photo', 'shopping'], 45.76234, 4.82657, 2, 'Le Vieux Lyon est un quartier situé dans la ville de Lyon, le long de la rive droite de la Saône, au bas de la colline de Fourvière. Il est considéré comme le quartier médiéval et Renaissance de la ville.', 'Vieuxlyon saintjean toits.jpg', 'Vieux Lyon', 70),
        // prettier-ignore
        p('Q8656', 'Croix-Rousse', 'viewpoint', ['viewpoints', 'photo'], 45.77944, 4.8275, 2, 'La Croix-Rousse est une ancienne commune française, actuel quartier important de Lyon (département du Rhône) célèbre pour avoir été autrefois celui des canuts.', 'Croix-Rousse vue de Fourvière.jpg', 'Croix-Rousse (Lyon)', 55),
        // prettier-ignore
        p('Q614', 'Place Bellecour', 'monument', ['monuments', 'history', 'photo'], 45.75784, 4.83218, 2, 'La place Bellecour est une place du 2e arrondissement de Lyon, en France. Élément majeur de la ville, sa superficie de 62 400 m2 en fait sa plus grande place, mais aussi la cinquième plus grande du pays.', 'Place Bellecour (Lyon, 2024, version recentrée 2).jpg', 'Place Bellecour', 14),
        // prettier-ignore
        p('Q764519', 'Fourvière', 'viewpoint', ['viewpoints', 'photo'], 45.76255, 4.82173, 2, 'Fourvière est la colline qui domine le centre de Lyon à l\'ouest en rive droite de la Saône, et le quartier central de cette colline, dans le 5e arrondissement de la ville.', 'France-003038 - Basilica of Notre-Dame de Fourvière (15939822990).jpg', 'Fourvière', 13),
        // prettier-ignore
        p('Q516', 'Hôtel de ville de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.76778, 4.835, 2, 'L\'hôtel de ville de Lyon se situe dans le 1er arrondissement de Lyon, au no 1 place de la Comédie, où il fait face à l\'Opéra, anciennement le Grand Théâtre, du « siècle des Lumières ». Il est construit au XVIIe siècle, dans le quartier des Terreaux.', '01 Hôtel de ville de Lyon - Façade ouest-Edit.jpg', 'Hôtel de ville de Lyon', 13),
        // prettier-ignore
        p('Q3991', 'Parc de la Tête-d\'Or', 'park', ['nature', 'family'], 45.7806, 4.85417, 2, 'Le parc de la Tête-d\'Or est un parc urbain public situé à Lyon, l\'un des plus grands de France. Œuvre des frères Denis et Eugène Bühler, le parc est ouvert dès 1857 alors que les travaux ne sont pas achevés.', 'Parc de la Tête d\'Or Vue sur le lac7.jpg', 'Parc de la Tête-d\'Or', 13),
        // prettier-ignore
        p('Q3124', 'Amphithéâtre des Trois Gaules', 'monument', ['monuments', 'history', 'photo'], 45.77056, 4.83056, 2, 'L\'amphithéâtre des Trois Gaules de Lugdunum (l\'actuelle ville de Lyon) est un élément du sanctuaire fédéral des Trois Gaules dédié au culte de Rome et d\'Auguste célébré par les soixante nations gauloises réunies à Lugdunum.', 'Amphithéâtre des Trois Gaules Lyon.jpg', 'Amphithéâtre des Trois Gaules', 12),
        // prettier-ignore
        p('Q8291', 'Presqu\'île', 'neighborhood', ['photo', 'shopping'], 45.75784, 4.83218, 2, 'La Presqu\'île est une partie de la ville française de Lyon qui s\'étend sur ses 1er et 2e arrondissements. Elle est classée au patrimoine mondial de l\'UNESCO depuis 1999. Géographiquement, la Presqu\'île constitue la partie centrale de la ville de Lyon.', 'Lyon presquile P1190151.jpg', 'Presqu\'île (Lyon)', 12),
        // prettier-ignore
        p('Q1510', 'Théâtre antique de Lyon', 'monument', ['localCulture', 'monuments'], 45.75972, 4.81972, 2, 'Le théâtre antique de Lugdunum est un des principaux monuments romains visibles à Lyon. Il est adossé à la colline de Fourvière, en dessous de son sommet, ce qui le plaçait près du centre de la colonie romaine.', 'Lyon - Lugdunum - Théatre Romain.jpg', 'Théâtre antique de Lyon', 11),
        // prettier-ignore
        p('Q625', 'Tour métallique de Fourvière', 'monument', ['monuments', 'history', 'photo'], 45.76388, 4.82234, 2, 'La tour métallique de Fourvière est une tour située dans le 5e arrondissement de la ville française de Lyon, à proximité immédiate au nord de la basilique Notre-Dame de Fourvière.', 'Tour métallique (Lyon, 2026, 2).jpg', 'Tour métallique de Fourvière', 11),
        // prettier-ignore
        p('Q9496', 'Opéra de Lyon', 'monument', ['localCulture', 'monuments'], 45.76783, 4.83661, 2, 'L’opéra de Lyon, anciennement Grand Théâtre, est une salle d’opéra de la ville de Lyon, en France, situé place de la Comédie, en face de l\'hôtel de ville.', 'Place de la Comédie (Lyon, 2025).jpg', 'Opéra de Lyon', 10),
        // prettier-ignore
        p('Q1506', 'Place des Terreaux', 'monument', ['monuments', 'history', 'photo'], 45.76748, 4.83349, 2, 'La place des Terreaux est une place située dans le 1er arrondissement de Lyon, en France.', 'Place des Terreaux (Lyon, 2025).jpg', 'Place des Terreaux', 10),
        // prettier-ignore
        p('Q9466', 'Grande mosquée de Lyon', 'church', ['monuments', 'history'], 45.73679, 4.89024, 2, 'La grande mosquée de Lyon est un édifice religieux musulman, situé à Lyon, en France. Né de la volonté des édiles tant religieux que civils à la fin des années 1970, ce lieu de culte connaît une genèse mouvementée.', 'Lyon 8e - Grande mosquée de Lyon - Atrium.jpg', 'Grande mosquée de Lyon', 9),
        // prettier-ignore
        p('Q7902722', 'Mosquée Othmane de Villeurbanne', 'church', ['monuments', 'history'], 45.77904, 4.88926, 2, 'La mosquée Othmane est un édifice religieux musulman situé à Villeurbanne, en France.', null, 'Mosquée Othmane de Villeurbanne', 9),
        // prettier-ignore
        p('Q3067', 'Aqueduc du Gier', 'monument', ['monuments', 'history', 'photo'], 45.72142, 4.76018, 2, 'L’aqueduc du Gier est un des aqueducs antiques de Lyon desservant la ville antique de Lugdunum. Avec ses 85 km il est le plus long des quatre aqueducs ayant alimenté la ville en eau, et celui dont les structures sont le mieux conservées.', 'Aqueduc du Gier - Chaponost - Arches après rénovation 2009-2010.JPG', 'Aqueduc du Gier', 8),
        // prettier-ignore
        p('Q3246', 'Basilique Saint-Martin d\'Ainay', 'church', ['monuments', 'history'], 45.75371, 4.82726, 2, 'La basilique Saint-Martin d\'Ainay est une ancienne église abbatiale de style roman (XIIe siècle) située dans le quartier d\'Ainay, sur la presqu\'île de Lyon. Elle est élevée au rang de basilique mineure en 1905.', 'Basilique.Saint.Martin.d.Ainay.JPG', 'Basilique Saint-Martin d\'Ainay', 8),
        // prettier-ignore
        p('Q10144', 'Fontaine Bartholdi', 'monument', ['monuments', 'history', 'photo'], 45.76764, 4.83346, 2, 'La fontaine Bartholdi se situe place des Terreaux, dans le centre de la ville française de Lyon (1er arrondissement).', 'Lyon 1er - Fontaine Bartholdi - Statue et bassin.jpg', 'Fontaine Bartholdi', 8),
        // prettier-ignore
        p('Q8668', 'Jardin botanique de Lyon', 'park', ['nature', 'family'], 45.7754, 4.8564, 2, 'Le jardin botanique de Lyon est un jardin botanique qui s\'étend, au sein du parc de la Tête d\'or, sur 8 hectares dont 6 500 m2 de serres. Ses collections comprennent 15 000 taxons.', 'Jardin botanique lyon 2.JPG', 'Jardin botanique de Lyon', 8),
        // prettier-ignore
        p('Q509', 'Lugdunum', 'museum', ['museums', 'history'], 45.76042, 4.81991, 2, 'Lugdunum ou plus précisement Lugdunum Musée et théâtres romains, nom officiel depuis 2017, anciennement musée gallo-romain de Fourvière et musée de la Civilisation romaine, est un musée archéologique situé à Lyon, en France.', 'Exterior of Musée gallo-romain de Fourvière (3).jpg', 'Lugdunum (musée)', 50),
        // prettier-ignore
        p('Q8352', 'Musée des Confluences', 'museum', ['museums', 'history'], 45.73291, 4.8183, 2, 'Le musée des Confluences est un musée d\'histoire naturelle, d\'anthropologie, des sociétés et des civilisations situé à Lyon, dans la région Auvergne-Rhône-Alpes en France.', 'Lyon - Musée des Confluences (49525806051).jpg', 'Musée des Confluences', 8),
        // prettier-ignore
        p('Q3175', 'Odéon antique de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.75861, 4.81972, 2, 'L’odéon antique romain de Lugdunum est un des principaux monuments romains visibles à Lyon.', 'Lyon 5 - Odéon antique 01.jpg', 'Odéon antique de Lyon', 8),
        // prettier-ignore
        p('Q8600', 'Église Saint-Bruno-les-Chartreux de Lyon', 'church', ['monuments', 'history'], 45.77108, 4.82238, 2, 'L\'église Saint-Bruno-les-Chartreux est une église située dans le 1er arrondissement de Lyon, au-dessus du quai Saint-Vincent. C\'était l\'église de la Chartreuse de Lyon jusqu\'à la Révolution.', 'Lyon 1er - Église Saint-Bruno-les-Chartreux - Façade après restauration.jpg', 'Église Saint-Bruno-les-Chartreux de Lyon', 8),
        // prettier-ignore
        p('Q8250', 'Église Saint-Nizier de Lyon', 'church', ['monuments', 'history'], 45.76471, 4.8336, 2, 'L\'église Saint-Nizier est une église catholique de la ville de Lyon, située place Saint-Nizier au cœur de la Presqu\'île, entre la place des Terreaux et celle des Jacobins, dans le quartier des Cordeliers.', 'Église Saint Nizier - Lyon II (FR69) - 2023-12-28 - 6.jpg', 'Église Saint-Nizier de Lyon', 8),
        // prettier-ignore
        p('Q8238', 'Basilique Saint-Bonaventure de Lyon', 'church', ['monuments', 'history'], 45.76314, 4.8369, 2, 'La basilique Saint-Bonaventure de Lyon est un édifice religieux, voué au culte catholique, situé au cœur de la Presqu\'île à Lyon dans le quartier des Cordeliers.', 'Exterior of Église Saint-Bonaventure 03.jpg', 'Basilique Saint-Bonaventure de Lyon', 7),
        // prettier-ignore
        p('Q8397', 'Gadagne', 'museum', ['museums', 'art'], 45.76417, 4.8275, 2, 'Gadagne et ses deux musées forment un ensemble muséal à Lyon, en France.', 'Cour-gadagne Photo Service-communication-Gadagne 2021 (5).jpg', 'Gadagne (musées)', 7),
        // prettier-ignore
        p('Q4013', 'Hôtel-Dieu de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.75833, 4.83639, 2, 'L\'Hôtel-Dieu de Lyon est un bâtiment historique de la presqu\'île de Lyon, ancien hôpital reconverti en complexe regroupant des bureaux, commerces, restaurants, musées et hôtel. Il est construit en bordure ouest du Rhône, dans le quartier de Bellecour.', 'Lyon (52164665586).jpg', 'Hôtel-Dieu de Lyon', 7),
        // prettier-ignore
        p('Q3151766', 'Institut Lumière', 'museum', ['museums', 'history'], 45.74521, 4.87041, 2, 'L\'Institut Lumière, dont le siège se situe à la villa Lumière à Lyon, est une association loi 1901 créée à Lyon en 1982. Il consacre son activité à la diffusion et à la conservation du patrimoine cinématographique.', 'Institut Lumière Lyon.jpg', 'Institut Lumière', 7),
        // prettier-ignore
        p('Q8330', 'Musée d\'Art contemporain de Lyon', 'museum', ['museums', 'art'], 45.7842, 4.8524, 2, 'Le musée d\'art contemporain de Lyon (couramment dénommé « macLYON » par les Lyonnais) est un musée lyonnais dont le bâtiment, partie de l\'ancien palais de la foire de Lyon fut réalisé par l\'architecte Charles Meysson avant d\'être modifié par Renzo Piano.', 'Façade du macLYON.jpg', 'Musée d\'Art contemporain de Lyon', 7),
        // prettier-ignore
        p('Q8213', 'Palais de la Bourse', 'monument', ['monuments', 'history', 'photo'], 45.76389, 4.83639, 2, 'Le palais de la Bourse ou palais du Commerce est un édifice situé dans le 2e arrondissement de Lyon, en France. Inauguré en 1860 par l\'empereur Napoléon III, il fait l\'objet d’un classement au titre des monuments historiques depuis le 10 février 1994.', 'Palais Bourse Lyon 6.jpg', 'Palais de la Bourse (Lyon)', 7),
        // prettier-ignore
        p('Q10181', 'Église Saint-Georges de Lyon', 'church', ['monuments', 'history'], 45.75767, 4.82547, 2, 'L\'église Saint-Georges de Lyon est un lieu de culte catholique situé dans l\'ensemble de quartiers qualifiés de Vieux Lyon. Cette église dépend de la paroisse de la primatiale Saint-Jean de Lyon. Elle est dédiée au saint chrétien Georges de Lydda.', 'Église Saint-Georges, Lyon.jpg', 'Église Saint-Georges de Lyon', 7),
        // prettier-ignore
        p('Q3581819', 'Église Saint-Irénée de Lyon', 'church', ['monuments', 'history'], 45.75509, 4.81379, 2, 'L\'église Saint-Irénée, à Lyon, située sur les hauteurs de Lyon dans le quartier de Saint-Irénée, est, pour sa partie basse, l\'une des plus anciennes de France.', 'Lyon - Église Saint-Irénée-004 - Entrée.jpg', 'Église Saint-Irénée de Lyon', 7),
        // prettier-ignore
        p('Q5273', 'Cité internationale', 'neighborhood', ['photo', 'shopping'], 45.78493, 4.85426, 2, 'La Cité internationale est un quartier récent de la ville de Lyon. Il est situé entre une boucle du Rhône et le parc de la Tête d\'or. Il occupe l’espace de l\'ancien palais de la foire de Lyon.', 'Vue Salle3000 Lyon Helicoptere.jpg', 'Cité internationale (Lyon)', 6),
        // prettier-ignore
        p('Q1531', 'Grande synagogue de Lyon', 'church', ['monuments', 'history'], 45.7571, 4.8277, 2, 'La grande synagogue de Lyon est un édifice cultuel juif situé à Lyon dans la métropole de Lyon, en région Auvergne-Rhône-Alpes. Cette synagogue est édifiée au bords de la Saône par l’architecte Abraham Hirsch.', 'Synagogue Lyon2 fr facade.JPG', 'Grande synagogue de Lyon', 6),
        // prettier-ignore
        p('Q8220', 'Rue de la République', 'neighborhood', ['photo', 'shopping'], 45.76255, 4.83577, 2, 'La rue de la République est une voie majeure traversant les quartiers de la Presqu\'île des premier et deuxième arrondissements de Lyon, en France.', 'Rue de la République (Lyon, 2025).jpg', 'Rue de la République (Lyon)', 6),
        // prettier-ignore
        p('Q4221', 'Théâtre des Célestins', 'monument', ['localCulture', 'monuments'], 45.75994, 4.83137, 2, 'Le théâtre des Célestins, appelé désormais « Les Célestins, théâtre de Lyon », est un théâtre situé place des Célestins dans le quartier de Bellecour, du 2e arrondissement de Lyon.', 'Lyon 2e - Place des Célestins - Théâtre des Célestins.jpg', 'Théâtre des Célestins', 6),
        // prettier-ignore
        p('Q9528', 'Église Saint-Paul de Lyon', 'church', ['monuments', 'history'], 45.76693, 4.82695, 2, 'L’église Saint-Paul est l’une des plus anciennes églises de Lyon. C’est un édifice de style roman et gothique située dans le Vieux-Lyon, dans le quartier Saint-Paul.', 'Église Saint-Paul de Lyon.jpg', 'Église Saint-Paul de Lyon', 6),
        // prettier-ignore
        p('Q8417', 'Île Barbe', 'park', ['nature', 'family'], 45.7979, 4.8335, 2, 'L\'île Barbe, sur la Saône, est une île fluviale française intégrée dans le territoire de la commune de Lyon (9e arrondissement) depuis 1963.', 'Église Notre-Dame de l\'Île-Barbe - Depuis le quai Clémenceau.jpg', 'Île Barbe', 6),
        // prettier-ignore
        p('Q8348', 'Centre d\'histoire de la résistance et de la déportation', 'museum', ['museums', 'history'], 45.74704, 4.8358, 2, 'Le Centre d\'histoire de la résistance et de la déportation (CHRD) est un musée de France situé dans la ville de Lyon. Il traite l\'histoire de la Seconde Guerre mondiale.', 'CHRD-Lyon Scenographie exposition Lyon dans la guerre (3) @Pierre Verrier.jpg', 'Centre d\'histoire de la résistance et de la déportation', 5),
        // prettier-ignore
        p('Q3078037', 'Fort Saint-Jean', 'monument', ['monuments', 'history', 'photo'], 45.77058, 4.8151, 2, 'Le fort Saint-Jean et à l\'origine bastion Saint-Jean est un fort situé dans le 1er arrondissement de Lyon en rive gauche (côté Est) de la Saône. Il fait partie de la première ceinture de Lyon.', 'Fort Saint-Jean de nuit.JPG', 'Fort Saint-Jean (Lyon)', 5),
        // prettier-ignore
        p('Q8670', 'Jardin Rosa Mir', 'park', ['nature', 'family'], 45.78052, 4.83206, 2, 'Le jardin Rosa Mir est un jardin situé au cœur de la Croix-Rousse à Lyon, créé par Jules Senis. Il fait l’objet d’un classement au titre des monuments historiques depuis le 24 décembre 1987.', 'Rosa-mir-allee2.jpg', 'Jardin Rosa Mir', 5),
        // prettier-ignore
        p('Q2387471', 'Jardin zoologique de Lyon', 'zoo', ['funParks', 'family', 'nature'], 45.77736, 4.85543, 2, 'Le Zoo de Lyon, anciennement appelé Jardin zoologique de Lyon, mais aussi connu comme le Zoo du Parc de la Tête d\'or, est un parc zoologique municipal français situé en Auvergne-Rhône-Alpes au sein du parc de la Tête d\'or de la ville de Lyon.', 'Logo-Zoo-300x203.jpg', 'Jardin zoologique de Lyon', 5),
        // prettier-ignore
        p('Q8030', 'La Confluence', 'neighborhood', ['photo', 'shopping'], 45.74101, 4.81845, 2, 'La Confluence ou simplement Confluence est le nouveau secteur-sud du 2e arrondissement de Lyon, située à l\'extrémité sud de la presqu\'île de Lyon, proche de la confluence du Rhône et de la Saône.', 'BassinNautique Confluence Lyon.jpg', 'La Confluence', 5),
        // prettier-ignore
        p('Q8426', 'Palais de justice historique de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.76194, 4.82806, 2, 'Le palais de justice historique de Lyon, situé quai Romain-Rolland (rive droite de la Saône), dans le 5e arrondissement de Lyon, en plein cœur du Vieux-Lyon, a son décor intérieur classé monument historique.', '20151107 lyon005.jpg', 'Palais de justice historique de Lyon', 5),
        // prettier-ignore
        p('Q10180', 'Église Notre-Dame-Saint-Vincent de Lyon', 'church', ['monuments', 'history'], 45.76735, 4.82926, 2, 'L\'église Notre-Dame-Saint-Vincent de Paul, ou église Saint-Vincent et parfois église Saint-Louis, est une église catholique, située dans le 1er arrondissement de Lyon, quai Saint-Vincent en rive gauche de la Saône.', 'Lyon ND St Vincent.JPG', 'Église Notre-Dame-Saint-Vincent de Lyon', 5),
        // prettier-ignore
        p('Q3582223', 'Église Saint-Just de Lyon', 'church', ['monuments', 'history'], 45.75594, 4.82038, 2, 'L\'église Saint-Just ou Saint-Just-des-Macchabées est un édifice religieux situé à Lyon (Rhône), dans le Ve arrondissement.', 'Eglise st just Lyon5 fr.JPG', 'Église Saint-Just de Lyon', 5),
        // prettier-ignore
        p('Q10182', 'Église Saint-Polycarpe de Lyon', 'church', ['monuments', 'history'], 45.7701, 4.83375, 2, 'L\'église Saint-Polycarpe de Lyon est un édifice religieux situé dans le 1er arrondissement de Lyon, sur les pentes de la Croix-Rousse, entre les rues René Leynaud, Burdeau et les passages Mermet et Thiaffait.', 'Les pentes sont réputées.jpg', 'Église Saint-Polycarpe de Lyon', 5),
        // prettier-ignore
        p('Q9526', 'Église du Bon-Pasteur de Lyon', 'church', ['monuments', 'history'], 45.77169, 4.82996, 2, 'L’église du Bon-Pasteur est une église catholique désaffectée située à Lyon, rue Neyret sur les pentes de la Croix-Rousse, près de la montée de la Grande Côte.', 'Eglise Bon Pasteur.JPG', 'Église du Bon-Pasteur de Lyon', 5),
        // prettier-ignore
        p('Q2957338', 'Chapelle de la Trinité de Lyon', 'church', ['monuments', 'history'], 45.76549, 4.83731, 2, 'La chapelle de la Trinité est une église baroque désacralisée située dans le 2e arrondissement de Lyon et ouverte désormais comme une salle de concerts.', 'Chapelle-trinite-lyon.jpg', 'Chapelle de la Trinité de Lyon', 4),
        // prettier-ignore
        p('Q8630', 'Fort Montluc', 'monument', ['monuments', 'history', 'photo'], 45.75179, 4.86282, 2, 'Le fort Montluc est un ouvrage situé 5, rue du Général Mouton Duvernet, dans le 3e arrondissement de Lyon.', 'Fort Montluc Lyon.JPG', 'Fort Montluc', 4),
        // prettier-ignore
        p('Q10147', 'Fresque des Lyonnais', 'monument', ['monuments', 'history', 'photo'], 45.76811, 4.82791, 2, 'La Fresque des Lyonnais est une peinture murale de 800 m2 de surface, située à Lyon, en France. Elle représente vingt-quatre personnages historiques lyonnais et cinq personnages contemporains. Elle a été réalisée en 1994-1995 par CitéCréation.', 'Lyon 1er - Rue de la Martinière en partant du quai de Saône.jpg', 'Fresque des Lyonnais', 4),
        // prettier-ignore
        p('Q8389', 'Grand temple de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.76194, 4.84139, 2, 'Le Grand temple de Lyon, aussi appelé temple des Brotteaux, est un lieu de culte protestant situé rive gauche du Rhône, 3 quai Victor-Augagneur, dans le 3e arrondissement de Lyon. La paroisse est membre de l\'Église protestante unie de France.', 'Grand Temple - Lyon III (FR69) - 2026-03-07 - 6.jpg', 'Grand temple de Lyon', 4),
        // prettier-ignore
        p('Q3162538', 'Jardin des Curiosités', 'park', ['nature', 'family'], 45.7549, 4.8218, 2, 'Le jardin des Curiosités est un parc lyonnais de 6 000 m2. Situé dans le 5e arrondissement de Lyon sur les hauteurs de Saint-Just, on y accède par l\'extrémité est de la place Abbé-Larue.', 'Jardin des Curiosités 1.jpg', 'Jardin des Curiosités', 4),
        // prettier-ignore
        p('Q3502860', 'La Sucrière', 'monument', ['monuments', 'history', 'photo'], 45.73709, 4.81491, 2, 'La Sucrière est un bâtiment situé à Lyon, sur les quais de la Saône, dans le quartier de La Confluence. Construit dans les années 1930, cet ancien entrepôt était destiné au stockage du sucre.', 'La Sucriere Lyon 2026.jpg', 'La Sucrière', 4),
        // prettier-ignore
        p('Q9480', 'Les Subsistances', 'monument', ['monuments', 'history', 'photo'], 45.76806, 4.81694, 2, 'Les Subsistances sont un lieu culturel de diffusion et de production artistique situé dans le 1er arrondissement de Lyon qui associe aujourd’hui Les SUBS lieu de création (théâtre, danse, cirque, performance, arts visuels et numériques) de pratique…', 'France-lyon-conservatoire-musique-cour1.jpg', 'Les Subsistances', 4),
        // prettier-ignore
        p('Q8696', 'Montée de la Grande-Côte', 'neighborhood', ['photo', 'shopping'], 45.7716, 4.8316, 2, 'La montée de la Grande-Côte, ou de la Grand\'Côte, est une voie du quartier des pentes de la Croix-Rousse dans le 1er arrondissement de Lyon, en France. Elle tire son nom de sa forte déclivité en reliant le quartier des Terreaux au plateau de la Croix-Rousse.', 'Walking Down From Croix Rousse (161391717).jpeg', 'Montée de la Grande-Côte', 4),
        // prettier-ignore
        p('Q14922289', 'Mémorial lyonnais du génocide arménien', 'monument', ['monuments', 'history', 'photo'], 45.7565, 4.8338, 2, 'Le mémorial lyonnais du génocide arménien est un mémorial dédié au génocide arménien mais aussi aux autres génocides et crimes contre l\'humanité.', 'Souvenir d\'un génocide - Lyon,( place Antonin Poncet) (30917082992).jpg', 'Mémorial lyonnais du génocide arménien', 4),
        // prettier-ignore
        p('Q9502', 'Parc de la Feyssine', 'park', ['nature', 'family'], 45.78892, 4.87973, 2, 'Le parc de la Feyssine est un espace vert situé sur les bords du Rhône, au nord de la commune de Villeurbanne.', 'Parc de la Feyssine bord du Rhône.jpg', 'Parc de la Feyssine', 4),
        // prettier-ignore
        p('Q1535', 'Place Antonin-Poncet', 'monument', ['monuments', 'history', 'photo'], 45.75631, 4.83474, 2, 'La place Antonin-Poncet est une place située dans le 2e arrondissement de Lyon, en France. Jouxtant la place Bellecour, elle se trouve à la limite des quartiers de Bellecour et d\'Ainay.', 'Place Poncet (Lyon, 2025).jpg', 'Place Antonin-Poncet', 4),
        // prettier-ignore
        p('Q3389891', 'Place Jean-Macé', 'monument', ['monuments', 'history', 'photo'], 45.74594, 4.84222, 2, 'La place Jean-Macé est une place située dans le 7e arrondissement de Lyon, en France. La place porte le nom de l\'homme politique, journaliste et enseignant Jean Macé (1815-1894).', 'ElieRochette.jpg', 'Place Jean-Macé (Lyon)', 4),
        // prettier-ignore
        p('Q9516', 'Place Saint-Jean', 'monument', ['monuments', 'history', 'photo'], 45.761, 4.82652, 2, 'La place Saint-Jean est une place pavée semi-piétonne du 5e arrondissement de Lyon.', 'MK53742 Cathédrale Saint-Jean de Lyon.jpg', 'Place Saint-Jean (Lyon)', 4),
        // prettier-ignore
        p('Q3390131', 'Place Sathonay', 'monument', ['monuments', 'history', 'photo'], 45.76912, 4.83044, 2, 'La place Sathonay est une place située au pied du quartier des pentes de la Croix-Rousse dans le 1er arrondissement de Lyon, en France.', 'Place Sathonay (Lyon, 2025).jpg', 'Place Sathonay', 4),
        // prettier-ignore
        p('Q9517', 'Place de la Trinité', 'monument', ['monuments', 'history', 'photo'], 45.75945, 4.82549, 2, 'La place de la Trinité est une place du 5e arrondissement de Lyon, dans le Vieux Lyon.', 'Place de la Trinité.JPG', 'Place de la Trinité (Lyon)', 4),
        // prettier-ignore
        p('Q3397225', 'Pont de l\'Université', 'monument', ['monuments', 'history', 'photo'], 45.7526, 4.83527, 2, 'Le pont de l\'Université, ex-pont des Facultés, est un pont de France situé à Lyon et franchissant le Rhône.', 'Pont de l’Université (Lyon, 2026).jpg', 'Pont de l\'Université', 4),
        // prettier-ignore
        p('Q8654', 'Temple du Change', 'church', ['monuments', 'history'], 45.7645, 4.828, 2, 'Le temple du Change est une église protestante réformée située à Lyon, en France, sur la place du même nom.', 'Temple du Change (Lyon, 2026, 2).jpg', 'Temple du Change', 4),
        // prettier-ignore
        p('Q8305', 'Église Saint-Pothin de Lyon', 'church', ['monuments', 'history'], 45.76618, 4.84609, 2, 'L\'église Saint-Pothin est un édifice religieux de la ville de Lyon, situé place Édgar Quinet dans le quartier Foch, dans le 6e arrondissement.', 'SaintPothinLyon43.jpg', 'Église Saint-Pothin de Lyon', 4),
        // prettier-ignore
        p('Q2897101', 'Berges du Rhône', 'park', ['nature', 'family'], 45.75429, 4.83798, 2, 'Les berges du Rhône ou quais du Rhône sont un ensemble de voies bordant le Rhône à Lyon.', 'Lyon 3e - Berges du Rhône fermées d\'accès pendant la pandémie Covid-19 (3).jpg', 'Berges du Rhône', 3),
        // prettier-ignore
        p('Q2969565', 'Château de La Motte', 'monument', ['monuments', 'history', 'photo'], 45.74462, 4.85252, 2, 'Le château de La Motte (ou La Mothe) est situé dans le 7e arrondissement de Lyon, rive gauche, dans le département du Rhône.', 'Château de La Motte (Lyon) 1.JPG', 'Château de La Motte (Lyon)', 3),
        // prettier-ignore
        p('Q1540', 'Cimetière de Loyasse', 'viewpoint', ['viewpoints', 'photo'], 45.7625, 4.81167, 2, 'Le cimetière de Loyasse est situé à Lyon (5e arrondissement), sur la colline de Fourvière. Créé en 1807, c\'est le plus ancien cimetière de Lyon encore en activité.', 'Cimetière de Loyasse - Tombes.jpg', 'Cimetière de Loyasse', 3),
        // prettier-ignore
        p('Q2944976', 'Confluence', 'shopping', ['shopping'], 45.74141, 4.81585, 2, 'Le pôle de commerces et de loisirs Westfield Confluence se situe dans le quartier de la Confluence, à mi-chemin entre le quartier de Perrache au nord et le confluent à la pointe de la Presqu\'île au sud, et fait ainsi face au siège de la région…', 'Centre commercial de Confluence.JPG', 'Confluence (centre commercial)', 3),
        // prettier-ignore
        p('Q3078191', 'Fort de Loyasse', 'monument', ['monuments', 'history', 'photo'], 45.76595, 4.80922, 2, 'Le fort de Loyasse est un fort construit entre 1836 et 1840. Il se situe actuellement dans le 9e arrondissement de Lyon et fait partie de la première ceinture de Lyon.', 'Angle Nord Fort de Loyasse Lyon.JPG', 'Fort de Loyasse', 3),
        // prettier-ignore
        p('Q3078202', 'Fort de Montessuy', 'monument', ['monuments', 'history', 'photo'], 45.79189, 4.84754, 2, 'Le fort de Montessuy est un fort de la première ceinture de Lyon, situé dans le quartier de Montessuy sur le territoire communal de Caluire-et-Cuire dans le Rhône, en France.', 'Fort de Montessuy Caluire.jpg', 'Fort de Montessuy', 3),
        // prettier-ignore
        p('Q3078295', 'Fort de la Duchère', 'monument', ['monuments', 'history', 'photo'], 45.7879, 4.7976, 2, 'Le fort de la Duchère ou fort de Balmont est un fort situé dans le 9e arrondissement de Lyon. Composé de cinq bastions construits entre 1844 et 1851, il faisait partie de la première ceinture de Lyon.', 'Entrée Fort de la Duchère.jpg', 'Fort de la Duchère', 3),
        // prettier-ignore
        p('Q16303800', 'Gros Caillou', 'monument', ['monuments', 'history', 'photo'], 45.77466, 4.83517, 2, 'Le Gros Caillou est un des symboles du quartier de la Croix-Rousse à Lyon, en France.', 'Lyon 1 - Gros caillou.jpg', 'Gros Caillou (Lyon)', 3),
        // prettier-ignore
        p('Q9478', 'La Part-Dieu', 'shopping', ['shopping'], 45.76142, 4.85583, 2, 'Le centre commercial Westfield La Part-Dieu est un édifice du quartier de la Part-Dieu, dans le 3e arrondissement de Lyon, en France. C\'est le plus grand centre commercial de France en nombre de commerces et l\'un des plus grands centres commerciaux d\'Europe.', 'Westfield La Part-Dieu.png', 'La Part-Dieu (centre commercial)', 3),
        // prettier-ignore
        p('Q9485', 'Manécanterie', 'monument', ['monuments', 'history', 'photo'], 45.76062, 4.82681, 2, 'La Manécanterie est un monument historique situé à Lyon dans le quartier de Saint-Jean, accolé au sud sud-ouest de la cathédrale Saint-Jean en faisant partie de l\'ancien cloître de la cathédrale.', 'Manecanterie-lyon.jpg', 'Manécanterie (Lyon)', 3),
        // prettier-ignore
        p('Q8584', 'Montée du Gourguillon', 'neighborhood', ['photo', 'shopping'], 45.75871, 4.8246, 2, 'La montée du Gourguillon est une voie publique des pentes de la colline de Fourvière dans le 5e arrondissement de Lyon, en France.', 'Montée du Gourguillon -1.JPG', 'Montée du Gourguillon', 3),
        // prettier-ignore
        p('Q3364131', 'Parc Henry-Chabert', 'park', ['nature', 'family'], 45.72263, 4.82353, 2, 'Le parc de Gerland Henry-Chabert, anciennement parc de Gerland aussi appelé parc du Confluent, est un espace vert de Lyon, en France.', 'Parc gerland megaphorbiaie.jpg', 'Parc Henry-Chabert', 3),
        // prettier-ignore
        p('Q3364195', 'Parc de la Cerisaie', 'park', ['nature', 'family'], 45.7761, 4.81489, 2, 'Le parc de la Cerisaie est un parc lyonnais de 4,5 ha. Situé dans le 4e arrondissement de Lyon à la Croix-Rousse, on y accède par la rue Chazière. En pente, il permet de rejoindre les quais de la Saône.', 'Parc de la Cerisaie 1.JPG', 'Parc de la Cerisaie', 3),
        // prettier-ignore
        p('Q9504', 'Parc des Hauteurs', 'park', ['nature', 'family'], 45.76267, 4.82374, 2, 'Le parc des Hauteurs est un parc urbain situé à Lyon sur la colline de Fourvière. Il regroupe plusieurs lieux publics, des abords de la basilique de Fourvière jusqu\'au cimetière de Loyasse, en ajoutant le parc de la Visitation.', 'Lyon 5 - Parc des Hauteurs - Jardin du Rosaire -Une allée au printemps 2008.JPG', 'Parc des Hauteurs', 3),
        // prettier-ignore
        p('Q9507', 'Passage Thiaffait', 'shopping', ['shopping'], 45.77, 4.8331, 2, 'Le passage Thiaffait est une voie du quartier des pentes de la Croix-Rousse dans le 1er arrondissement de Lyon, en France.', 'Passage Thiaffait Lyon 69001 France - panoramio.jpg', 'Passage Thiaffait', 3),
        // prettier-ignore
        p('Q8324', 'Passage de l\'Argue', 'shopping', ['shopping'], 45.76115, 4.83481, 2, 'Le passage de l\'Argue est un passage couvert situé dans le quartier de Bellecour, dans le 2e arrondissement de Lyon, qui relie le 43 rue de Brest au 40 rue de la République, en traversant la rue Édouard-Herriot.', 'Passage de l’Argue (Lyon, 2025).jpg', 'Passage de l\'Argue', 3),
        // prettier-ignore
        p('Q3368308', 'Passerelle de la Paix', 'monument', ['monuments', 'history', 'photo'], 45.78688, 4.85423, 2, 'La passerelle de la Paix est une passerelle piétonne et cyclable qui franchit le Rhône et située entre le 6e arrondissement de Lyon et la commune de Caluire-et-Cuire dans le Grand Lyon en France.', 'Passerelle de la Paix - 1.jpg', 'Passerelle de la Paix', 3),
        // prettier-ignore
        p('Q3374933', 'Pentes de la Croix-Rousse', 'neighborhood', ['photo', 'shopping'], 45.77058, 4.83156, 2, 'Les Pentes de la Croix-Rousse forment un quartier qui fait la transition entre le quartier de la Presqu\'île et la colline de la Croix-Rousse ; elles sont situées à cheval sur le 1er et le tout début du 4e arrondissement de Lyon.', 'Croix-Rousse vue de Fourvière.jpg', 'Pentes de la Croix-Rousse', 3),
        // prettier-ignore
        p('Q4250', 'Place Ampère', 'monument', ['monuments', 'history', 'photo'], 45.75317, 4.82881, 2, 'La place Ampère est une place piétonne, presque carrée, du 2e arrondissement de Lyon, plus précisément du quartier d’Ainay, sur la Presqu\'île. Elle se trouve en marge de la rue Victor-Hugo.', 'Place Ampère (Lyon, 2025).jpg', 'Place Ampère', 3),
        // prettier-ignore
        p('Q4258', 'Place Carnot', 'monument', ['monuments', 'history', 'photo'], 45.75083, 4.8278, 2, 'La place Carnot est une place des quartiers d\'Ainay et de Perrache, située dans le 2e arrondissement de Lyon, en France.', 'Place Carnot (Lyon, 2025).jpg', 'Place Carnot (Lyon)', 3),
        // prettier-ignore
        p('Q3390431', 'Place de la République', 'monument', ['monuments', 'history', 'photo'], 45.76075, 4.83565, 2, 'La place de la République est une place située dans le 2e arrondissement de la ville de Lyon.', 'Place de la République (Lyon, 2025).jpg', 'Place de la République (Lyon)', 3),
        // prettier-ignore
        p('Q9518', 'Place des Célestins', 'monument', ['monuments', 'history', 'photo'], 45.75979, 4.83183, 2, 'La place des Célestins est une place située dans le 2e arrondissement de Lyon, en France. Elle existe sous sa forme actuelle depuis le début du XIXe siècle et doit son nom aux religieux de l\'ordre des Célestins, qui y étaient installés de 1407 à 1778.', 'Place des Célestins (Lyon, 2025).jpg', 'Place des Célestins', 3),
        // prettier-ignore
        p('Q10169', 'Place des Jacobins', 'monument', ['monuments', 'history', 'photo'], 45.7605, 4.83355, 2, 'La place des Jacobins est une place située dans le quartier de Bellecour, dans le 2e arrondissement de la ville de Lyon.', 'Place des Jacobins (Lyon, 2025).jpg', 'Place des Jacobins (Lyon)', 3),
        // prettier-ignore
        p('Q11029', 'Rue Mercière', 'neighborhood', ['photo', 'shopping'], 45.76249, 4.83279, 2, 'La rue Mercière est une rue du quartier des Cordeliers dans le 2e arrondissement de Lyon, en France.', 'Rue Mercière (Lyon, 2025).jpg', 'Rue Mercière (Lyon)', 3),
        // prettier-ignore
        p('Q8419', 'Rue du Bœuf', 'neighborhood', ['photo', 'shopping'], 45.76255, 4.82681, 2, 'La rue du Bœuf est une voie piétonne et pavée du quartier du Vieux-Lyon, dans le 5e arrondissement de Lyon, en France.', 'Rue du Bœuf (Lyon, 2025, 2).jpg', 'Rue du Bœuf', 3),
        // prettier-ignore
        p('Q10183', 'Église Saint-Nicolas de Lyon', 'church', ['monuments', 'history'], 45.76783, 4.86501, 2, 'L\'église Saint-Nicolas (russe : Храм Св. Николая Чудотворца) est un édifice religieux orthodoxe russe situé au 5, rue Sainte-Geneviève, dans le 6e arrondissement de Lyon, dans le quartier des Brotteaux.', 'Eglise orthodoxe Saint Nicolas Lyon.jpg', 'Église Saint-Nicolas de Lyon', 3),
        // prettier-ignore
        p('Q8294', 'Aquarium de Lyon', 'aquarium', ['funParks', 'family'], 45.728, 4.81548, 2, 'L\'Aquarium de Lyon est un aquarium privé situé dans la ville de La Mulatière, dans la métropole de Lyon.', 'Lyon-aquarium-globalview.jpg', 'Aquarium de Lyon', 2),
        // prettier-ignore
        p('Q2859228', 'Aqueduc de la Brévenne', 'monument', ['monuments', 'history', 'photo'], 45.76082, 4.78568, 2, 'L\'aqueduc de la Brévenne est un des aqueducs antiques desservant la ville antique de Lugdunum (actuelle ville française de Lyon).', 'Aqueduc de la Brévenne 01.jpg', 'Aqueduc de la Brévenne', 2),
        // prettier-ignore
        p('Q2887170', 'Basilique funéraire Saint-Laurent de Choulans', 'church', ['monuments', 'history'], 45.75202, 4.82128, 2, 'Saint-Laurent-de-Choulans est un site archéologique situé à Lyon au pied de l\'entrée du tunnel de Fourvière qui comporte les vestiges d\'une église entourée d\'une nécropole chrétienne clôturée, d\'une superficie de 0,5 à 1 ha.', 'Les vestiges de la basilique funéraire de Saint-Laurent-de-Choulans à Lyon.jpg', 'Basilique funéraire Saint-Laurent de Choulans', 2),
        // prettier-ignore
        p('Q51359714', 'Chapelle Sainte-Croix de Lyon', 'church', ['monuments', 'history'], 45.7643, 4.8472, 2, 'La chapelle Sainte-Croix ou chapelle des Missionnaires de Notre-Dame ou chapelle des Capucins ou encore chapelle des Martyrs est un édifice de style byzantin situé dans le 6e arrondissement de Lyon.', 'Chapelle de la Croix 01.JPG', 'Chapelle Sainte-Croix de Lyon', 2),
        // prettier-ignore
        p('Q979709', 'Château du Grand Perron', 'monument', ['monuments', 'history', 'photo'], 45.69974, 4.80951, 2, 'Le château du Grand Perron est un château dont les vestiges sont situés sur la commune de Pierre-Bénite, dans la Métropole de Lyon.', 'Le Grand Perron.jpg', 'Château du Grand Perron', 2),
        // prettier-ignore
        p('Q10141', 'Cour des Voraces', 'monument', ['monuments', 'history', 'photo'], 45.77191, 4.83483, 2, 'La Cour des Voraces est une cour d\'immeuble lyonnais, célèbre pour son monumental escalier de façade de six étages (escalier à volées libres).', 'Cour des Voraces - Escalier central avec vue sur l\'escalier monumental.jpg', 'Cour des Voraces', 2),
        // prettier-ignore
        p('Q3078315', 'Fort des Brotteaux', 'monument', ['monuments', 'history', 'photo'], 45.76737, 4.86057, 2, 'Le fort des Brotteaux est une fortification, aujourd\'hui disparue, faisant partie de la première ceinture de Lyon.', null, 'Fort des Brotteaux', 2),
        // prettier-ignore
        p('Q3126137', 'Halles de Lyon-Paul Bocuse', 'market', ['markets', 'localFood'], 45.76324, 4.85049, 2, 'Les Halles de Lyon Paul Bocuse ou La Halle ou parfois le ventre de Lyon sont des halles de 1971, du 3e arrondissement de Lyon, en Auvergne-Rhône-Alpes.', 'Halles de Lyon-Paul Bocuse 001.jpg', 'Halles de Lyon-Paul Bocuse', 2),
        // prettier-ignore
        p('Q3145777', 'Hôtel Bullioud', 'monument', ['monuments', 'history', 'photo'], 45.7654, 4.82731, 2, 'L’hôtel Bullioud, est un hôtel particulier de la rue Juiverie à Lyon. Il est connu pour la galerie de Philibert Delorme construite à la suite de son voyage en Italie (1536). Son décor constitue une des premières expériences en France du style Renaissance.', 'Lyon - Cour hôtel Bullioud.jpg', 'Hôtel Bullioud', 2),
        // prettier-ignore
        p('Q28495272', 'Jardin des plantes de Lyon', 'park', ['nature', 'family'], 45.77024, 4.83028, 2, 'Le jardin des plantes de Lyon est un jardin public et un ancien jardin botanique, situé sur le bas des pentes du quartier de la Croix-Rousse à Lyon, en France.', 'Fontaine de la rue Burdeau.JPG', 'Jardin des plantes de Lyon', 2),
        // prettier-ignore
        p('Q3279987', 'Maison du Chamarier', 'monument', ['monuments', 'history', 'photo'], 45.76167, 4.82722, 2, 'La maison du Chamarier, aussi connue sous le nom d\'hôtel d\'Estaing, est une maison située au 37 de la rue Saint-Jean dans le 5e arrondissement de Lyon. Elle fait l\'angle avec la rue de la Bombarde.', 'Maison du Chamarier.JPG', 'Maison du Chamarier', 2),
        // prettier-ignore
        p('Q17341711', 'Monument aux morts de l\'île du Souvenir', 'monument', ['monuments', 'history', 'photo'], 45.7806, 4.8519, 2, 'Le monument aux morts de l\'île du Souvenir est un monument aux morts dédié aux victimes de la Première Guerre mondiale situé sur l\'île du Souvenir (ou île-aux-Cygnes), dans le parc de la Tête-d\'Or, à Lyon, en France.', 'Monument aux morts - (Parc de la Tête d\'Or) - DSC05274.jpg', 'Monument aux morts de l\'île du Souvenir', 2),
        // prettier-ignore
        p('Q55598687', 'Murus gallicus de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.75583, 4.81944, 2, 'Le murus gallicus de Lyon est un mur gaulois découvert sur le plateau sud-ouest de Fourvière lors de fouilles préventives réalisées en 2014 place Abbé-Larue. Sa construction est estimée autour de la première moitié du Ier siècle av. J.-C.', 'Murus Gallicus de Lyon et rempart romain sur la colline de Fourvière.svg', 'Murus gallicus de Lyon', 2),
        // prettier-ignore
        p('Q16668902', 'Parc Blandan', 'park', ['nature', 'family'], 45.745, 4.854, 2, 'Le parc Blandan (ou parc Sergent-Blandan) est un parc public de 17 hectares ouvert au public le 13 septembre 2013, à l\'emplacement de la caserne sergent Blandan (ancien Fort Lamothe) dans le 7e arrondissement de Lyon.', 'Parc sergent Blandan.jpg', 'Parc Blandan', 2),
        // prettier-ignore
        p('Q3363900', 'Parc Saint-Clair', 'park', ['nature', 'family'], 45.78797, 4.85711, 2, 'Le parc Saint-Clair est un parc de l\'agglomération lyonnaise situé dans le quartier Saint-Clair dans la commune de Caluire-et-Cuire près de Lyon.', 'Parc Saint-Clair.JPG', 'Parc Saint-Clair', 2),
        // prettier-ignore
        p('Q3364150', 'Parc de Parilly', 'park', ['nature', 'family'], 45.7223, 4.9005, 2, 'Le parc de Parilly est un parc de l\'agglomération lyonnaise. Projeté en 1937, il s\'étend sur 178 hectares sur les communes de Bron et Vénissieux. De nombreux équipements sportifs y sont présents (pistes d\'athlétisme, hippodromes, terrains de basket-ball...).', 'Parilly-arche.jpg', 'Parc de Parilly', 2),
        // prettier-ignore
        p('Q16668920', 'Parc du Vallon', 'park', ['nature', 'family'], 45.78107, 4.79161, 2, 'Le parc du Vallon est un parc urbain situé dans le 9e arrondissement de Lyon près de la commune d’Écully, au sud du quartier de La Duchère. Comme son nom l’indique, ce parc est situé dans un vallon.', 'Lyon 9e - Parc du Vallon - Aval du ruisseau des Gorges de la Duchère.jpg', 'Parc du Vallon', 2),
        // prettier-ignore
        p('Q19958902', 'Place Ambroise-Courtois', 'monument', ['monuments', 'history', 'photo'], 45.7446, 4.8712, 2, 'La place Ambroise-Courtois, auparavant place de Monplaisir, est une place du quartier de Monplaisir dans le 8e arrondissement de Lyon, en France.', 'Place Ambroise-Courtois - carte OSM.png', 'Place Ambroise-Courtois', 2),
        // prettier-ignore
        p('Q10163', 'Place Benoît-Crépu', 'monument', ['monuments', 'history', 'photo'], 45.75834, 4.82631, 2, 'La place Benoît-Crépu est une place du quartier de Saint-Georges dans le 5e arrondissement de Lyon, en France.', 'Place Benoît-Crépu.jpg', 'Place Benoît-Crépu', 2),
        // prettier-ignore
        p('Q3396474', 'Pont Bonaparte', 'monument', ['monuments', 'history', 'photo'], 45.75947, 4.82869, 2, 'Le pont Bonaparte est un pont qui enjambe la Saône à Lyon. Il permet de joindre les quartiers de Bellecour et Saint-Jean.', 'Pont Bonaparte (Lyon, 2025).jpg', 'Pont Bonaparte', 2),
        // prettier-ignore
        p('Q3396607', 'Pont Lafayette', 'monument', ['monuments', 'history', 'photo'], 45.76356, 4.83984, 2, 'Le pont Lafayette à Lyon est le troisième plus ancien pont sur le Rhône.', 'Pont Lafayette (Lyon, 2026).jpg', 'Pont Lafayette (Lyon)', 2),
        // prettier-ignore
        p('Q19889155', 'Pont Saint-Clair', 'monument', ['monuments', 'history', 'photo'], 45.77282, 4.84096, 2, 'Le pont Saint-Clair est un ancien pont sur le Rhône à Lyon qui reliait le quartier de la balme Saint-Clair, sur la rive droite, au 6e arrondissement sur la rive gauche.', 'Pont Vaïsse.jpg', 'Pont Saint-Clair', 2),
        // prettier-ignore
        p('Q3396788', 'Pont Wilson', 'monument', ['monuments', 'history', 'photo'], 45.76007, 4.83931, 2, 'Le pont Wilson enjambe le Rhône à…', 'Pont Wilson (Lyon, 2026, 2).jpg', 'Pont Wilson (Lyon)', 2),
        // prettier-ignore
        p('Q3397269', 'Pont de la Guillotière', 'monument', ['monuments', 'history', 'photo'], 45.7567, 4.83825, 2, 'Le pont de la Guillotière, dénommé aussi autrefois pont du Rhône est le plus ancien des ponts lyonnais franchissant le Rhône.', 'Pont de la Guillotière (Lyon, 2026).jpg', 'Pont de la Guillotière', 2),
        // prettier-ignore
        p('Q82717319', 'Synagogue Keren Or', 'church', ['monuments', 'history'], 45.76967, 4.86465, 2, 'La synagogue Keren Or est une synagogue juive réformée située au 15 rue Jules-Vallès à Villeurbanne, Lyon, en France.', null, 'Synagogue Keren Or', 2),
        // prettier-ignore
        p('Q3523831', 'Thermes antiques de Lyon', 'monument', ['monuments', 'history', 'photo'], 45.75706, 4.81989, 2, 'Les thermes antiques de Lyon désignent plusieurs établissements thermaux romains situés à Lyon, en France.', 'Rue des Farges - Thermes antiques de Lyon - Vestiges.jpg', 'Thermes antiques de Lyon', 2),
        // prettier-ignore
        p('Q17347249', 'Vacherie du Parc', 'park', ['nature', 'family'], 45.7769, 4.8563, 2, 'La vacherie du Parc est une ancienne laiterie municipale située le long de l\'allée des Moutons du Jardin zoologique de Lyon, au sein du parc de la Tête-d\'Or à Lyon, en France.', 'Lyon 6e - Parc de la Tête d\'Or, vacherie (1).jpg', 'Vacherie du Parc', 2),
        // prettier-ignore
        p('Q3580449', 'Église Notre-Dame Saint-Louis de Lyon', 'church', ['monuments', 'history'], 45.75066, 4.84835, 2, 'Notre-Dame Saint-Louis est une église affectée au culte catholique, située dans le quartier de la Guillotière, dans le 7e arrondissement de Lyon, dont elle constitue le sanctuaire paroissial le plus ancien.', 'Eglise N.D. Saint-Louis de la Guillotière à Lyon (Façade).jpg', 'Église Notre-Dame Saint-Louis de Lyon', 2),
        // prettier-ignore
        p('Q3259169', 'Longue Traboule', 'monument', ['monuments', 'history', 'photo'], 45.76222, 4.82694, 2, 'La Longue Traboule ou Grande Traboule est une traboule du Vieux Lyon, en France', 'La longue traboule - Lyon (2).JPG', 'Longue Traboule', 1),
        // prettier-ignore
        p('Q3279836', 'Maison des Canuts', 'museum', ['museums', 'history'], 45.77715, 4.83385, 2, 'La maison des Canuts est un musée situé à Lyon, en France.', 'Enseigne Maison des Canuts.jpg', 'Maison des Canuts', 1),
        // prettier-ignore
        p('Q3330257', 'Musée Miniature et Cinéma', 'museum', ['museums', 'history'], 45.76187, 4.82734, 2, 'Le musée Miniature et Cinéma, anciennement musée des miniatures et décors de cinéma, est un musée privé fondé en 2005 par l\'artiste miniaturiste Dan Ohlmann.', 'Musée des Miniatures et du Cinéma - Lyon.jpg', 'Musée Miniature et Cinéma', 1),
        // prettier-ignore
        p('Q36076778', 'Musée d\'art religieux de Fourvière', 'museum', ['museums', 'art'], 45.76232, 4.82248, 2, 'Le musée d\'art religieux de Fourvière ou simplement musée de Fourvière est un musée d\'art sacré fondé en 1960 à Lyon en France.', 'Lyon 5e - Place de Fourvière - Musée d\'art religieux de Fourvière - Façade.jpg', 'Musée d\'art religieux de Fourvière', 1),
        // prettier-ignore
        p('Q3433528', 'Rives de Saône', 'neighborhood', ['photo', 'shopping'], 45.76262, 4.82934, 2, 'Les rives de Saône ou quais de Saône bordent la rivière, d\'un côté sur la partie historique du Vieux Lyon et de l\'autre côté sur le centre de la Presqu\'île.', 'Lyon Quais bouquinistes 3.JPG', 'Rives de Saône', 1),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('marseille');
    return {
      city: {
        key: 'marseille',
        name: 'Marseille',
        aliases: ['marseille'],
        center: { latitude: 43.2963, longitude: 5.3699 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q202150', 'Stade Vélodrome', 'monument', ['sport', 'monuments'], 43.26981, 5.39592, 4, 'Le stade Vélodrome, appelé CEPAC Vélodrome par contrat de nommage, est une enceinte sportive située dans le 8e arrondissement de Marseille (Bouches-du-Rhône), au sein du quartier de Saint-Giniez.', 'Marseille Basilique Notre-Dame-de-la-Garde Vue sur le Vélodrome 2.jpg', 'Stade Vélodrome', 55),
        // prettier-ignore
        p('Q622500', 'Château d\'If', 'monument', ['monuments', 'history', 'photo'], 43.27972, 5.32528, 3, 'Le château d\'If est une forteresse française édifiée sur les ordres du roi François Ier, entre 1529 et 1531 sur l\'îlot d\'If de l\'archipel du Frioul, proche des îles Pomègues et Ratonneau au centre de la rade de Marseille.', 'Chateau d\'If view.jpg', 'Château d\'If', 39),
        // prettier-ignore
        p('Q975925', 'Basilique Notre-Dame-de-la-Garde', 'church', ['monuments', 'history'], 43.28395, 5.37123, 3, 'La basilique Notre-Dame-de-la-Garde ou plus simplement Notre-Dame-de-la-Garde, souvent surnommée « la Bonne Mère », est une basilique mineure de l\'Église catholique datée du XIXe siècle.', '1027 Basilique Notre-Dame-de-la-Garde in Marseille at sunset Photo by Giles Laurent.jpg', 'Basilique Notre-Dame-de-la-Garde', 30),
        // prettier-ignore
        p('Q1419757', 'Cathédrale Notre-Dame-de-la-Major', 'church', ['monuments', 'history'], 43.30028, 5.36472, 2, 'La cathédrale Notre-Dame-de-la-Major, dite La Major, est le siège de l\'archevêque de Marseille. Elle est parfois appelée Sainte-Marie-Majeure, du nom du sanctuaire qu\'elle accueille en son sein.', '1024 Cathédrale Notre-Dame-de-la-Major in Marseille Photo by Giles Laurent.jpg', 'Cathédrale Notre-Dame-de-la-Major', 26),
        // prettier-ignore
        p('Q1103949', 'Observatoire de Marseille', 'monument', ['monuments', 'history', 'photo'], 43.30545, 5.39461, 2, 'L’Observatoire de Marseille est un observatoire astronomique professionnel situé à Marseille (Bouches-du-Rhône), dont l\'origine remonte au début du XVIIIe siècle.', 'Intérieur du Préau des Accoules.jpg', 'Observatoire de Marseille', 26),
        // prettier-ignore
        p('Q2808698', 'Musée des civilisations de l\'Europe et de la Méditerranée', 'museum', ['museums', 'history'], 43.2967, 5.36, 2, 'Le musée des civilisations de l\'Europe et de la Méditerranée (Mucem) est un musée national situé à Marseille, inauguré par le président François Hollande, le 7 juin 2013, alors que Marseille était capitale européenne de la culture.', 'Mucem, Marseille.jpeg', 'Musée des civilisations de l\'Europe et de la Méditerranée', 22),
        // prettier-ignore
        p('Q1858504', 'Abbaye Saint-Victor de Marseille', 'church', ['monuments', 'history'], 43.29047, 5.36554, 2, 'Selon la tradition, l\'abbaye Saint-Victor de Marseille est fondée au Ve siècle par Jean Cassien, à proximité des tombes de martyrs de Marseille, parmi lesquels saint Victor de Marseille († en 303 ou 304), qui lui donne son nom.', 'Marseille-Saint-Victor-bjs180810-01.jpg', 'Abbaye Saint-Victor de Marseille', 16),
        // prettier-ignore
        p('Q58208336', 'Tour La Marseillaise', 'monument', ['monuments', 'history', 'photo'], 43.31314, 5.36689, 2, 'La Tour La Marseillaise est un immeuble de grande hauteur (IGH) à usage de bureau.', 'Marseille Fort Saint-Jean Vue sur le Quai d\'Arenc.jpg', 'Tour La Marseillaise', 14),
        // prettier-ignore
        p('Q1905802', 'Fort Saint-Jean', 'monument', ['monuments', 'history', 'photo'], 43.29472, 5.3625, 2, 'Le fort Saint-Jean est une construction militaire située à Marseille, à l\'extrémité sud-ouest du vieux quartier du Panier ou de l\'Hôtel de ville.', 'Fort-Jean à Marseille 3.jpg', 'Fort Saint-Jean (Marseille)', 12),
        // prettier-ignore
        p('Q3086101', 'Musée Cantini', 'museum', ['museums', 'history'], 43.29225, 5.37817, 2, 'Le musée Cantini est un musée situé au 19 de la rue Grignan à Marseille. Ancien hôtel de Montgrand, il abrite des collections d\'art moderne et d’art contemporain que complètent celles du musée d\'art contemporain de Marseille.', 'Marseille (Bouches-du-Rhône) - la façade du musée Cantini rue Grignan.tif', 'Musée Cantini', 12),
        // prettier-ignore
        p('Q3533034', 'Tour CMA CGM', 'monument', ['monuments', 'history', 'photo'], 43.31504, 5.36497, 2, 'La tour CMA CGM, également appelée tour Jacques Saadé conçue par l\'architecte Zaha Hadid dans un style déconstructiviste, située à Marseille dans la zone d\'affaires Euroméditerranée à Arenc dans le 2e arrondissement, abrite le siège social de la CMA CGM,…', 'Digue du Fort Saint-Jean, Marseille - panoramio (1).jpg', 'Tour CMA CGM', 11),
        // prettier-ignore
        p('Q3115133', 'Grande synagogue de Marseille', 'church', ['monuments', 'history'], 43.28694, 5.37722, 2, 'La grande synagogue de Marseille est la principale synagogue de Marseille, (Bouches-du-Rhône). Elle a été construite dans la seconde moitié du XIXe siècle, la première pierre étant posée le 15 juillet 1863. Elle est inaugurée le 22 septembre 1864.', 'Marseille-synagogue.jpg', 'Grande synagogue de Marseille', 10),
        // prettier-ignore
        p('Q1619084', 'Palais Longchamp', 'monument', ['monuments', 'history', 'photo'], 43.3043, 5.3945, 2, 'Le Palais Longchamp est un palais et château d\'eau de style néo-classique-Second Empire du XIXe siècle, du quartier Cinq-Avenues du 4e arrondissement de Marseille, dans les Bouches-du-Rhône en Provence-Alpes-Côte d\'Azur.', 'Palais Longchamp (Marseille).jpg', 'Palais Longchamp', 10),
        // prettier-ignore
        p('Q1906882', 'Palais du Pharo', 'monument', ['monuments', 'history', 'photo'], 43.29417, 5.3583, 2, 'Le palais du Pharo (de l\'occitan faròt, phare) est un monument marseillais dont la construction est ordonnée par l\'empereur Napoléon III pour l\'impératrice Eugénie dans la seconde moitié du XIXe siècle.', 'Le palais du Pharo.jpg', 'Palais du Pharo', 10),
        // prettier-ignore
        p('Q3329666', 'Musée d\'Histoire de Marseille', 'museum', ['museums', 'history'], 43.29778, 5.37556, 2, 'Le musée d\'Histoire de Marseille est un musée consacré à l\'histoire de la ville de Marseille. Fondé en 1983, il a été entièrement rénové et a rouvert le 14 septembre 2013 à l\'occasion de Marseille-Provence 2013.', 'Le jardin des vestiges (Marseille) (14225076473).jpg', 'Musée d\'Histoire de Marseille', 8),
        // prettier-ignore
        p('Q2243437', 'Place Jules-Guesde', 'monument', ['monuments', 'history', 'photo'], 43.30186, 5.37472, 2, 'La place Jules-Guesde est une voie de la ville de Marseille.', 'Porte d\'Aix 03.jpg', 'Place Jules-Guesde', 8),
        // prettier-ignore
        p('Q3584646', 'Église Saint-Vincent-de-Paul de Marseille', 'church', ['monuments', 'history'], 43.2989, 5.38554, 2, 'L\'église Saint-Vincent-de-Paul est une église située dans le quartier Thiers, en haut de la Canebière, que les Marseillais nomment église des Réformés.', 'Église Saint-Vincent-de-Paul de Marseille-7706.jpg', 'Église Saint-Vincent-de-Paul de Marseille', 8),
        // prettier-ignore
        p('Q251672', 'Château Borély', 'museum', ['museums', 'history'], 43.25742, 5.38195, 2, 'Le château Borély est un château-bastide de style néo-classique du XVIIIe siècle, du quartier de Bonneveine, dans le 8e arrondissement de Marseille, dans les Bouches-du-Rhône en Provence-Alpes-Côte d\'Azur.', 'Parc Borély 002.jpg', 'Château Borély', 6),
        // prettier-ignore
        p('Q1763231', 'Fort Saint-Nicolas', 'monument', ['monuments', 'history', 'photo'], 43.29083, 5.3625, 2, 'Le fort Saint-Nicolas est un fort surplombant le Vieux port de Marseille.', 'Marseille Fort Saint Nicolas.jpg', 'Fort Saint-Nicolas (Marseille)', 6),
        // prettier-ignore
        p('Q3329184', 'Musée Grobet-Labadié', 'museum', ['museums', 'history'], 43.30333, 5.39278, 2, 'Le musée Grobet-Labadié est un musée marseillais abritant les collections ayant appartenu à une très riche famille marseillaise.', 'Musée-Grobet-Labadié.JPG', 'Musée Grobet-Labadié', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('hamburg');
    return {
      city: {
        key: 'hamburg',
        name: 'Hambourg',
        aliases: ['hambourg', 'hamburg'],
        center: { latitude: 53.55, longitude: 10 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q150933', 'Volksparkstadion', 'monument', ['sport', 'monuments'], 53.58694, 9.89861, 3, 'Le Volksparkstadion (ou Hamburg Arena pour les matchs de coupe d\'Europe) est le plus grand stade de la ville de Hambourg, il accueille les matchs du Hambourg SV qui évolue depuis 2025 en première division allemande (Bundesliga).', 'Volksparkstadion logo.svg', 'Volksparkstadion', 53),
        // prettier-ignore
        p('Q673223', 'Philharmonie de l\'Elbe', 'monument', ['localCulture', 'monuments'], 53.5414, 9.98419, 3, 'La Philharmonie de l’Elbe (Elbphilharmonie, surnommée Elphi) est une salle de concert symphonique située à Hambourg construite par les architectes Herzog & de Meuron.', 'Elbphilharmonie 2025.jpg', 'Philharmonie de l\'Elbe', 40),
        // prettier-ignore
        p('Q169542', 'Kunsthalle de Hambourg', 'museum', ['museums', 'art'], 53.555, 10.0033, 3, 'Le Kunsthalle de Hambourg (Hamburger Kunsthalle) est un musée d\'art de Hambourg, en Allemagne du Nord.', 'Hamburg.Kunsthalle.Kuppel.wmt.jpg', 'Kunsthalle de Hambourg', 34),
        // prettier-ignore
        p('Q425622', 'Église Saint-Nicolas de Hambourg', 'church', ['monuments', 'history'], 53.5475, 9.99056, 3, 'L\'église Saint-Nicolas (allemand : St.-Nikolai-Kirche), de style néogothique, était l\'une des cinq Hauptkirchen (églises principales) luthériennes de la ville de Hambourg.', 'Hamburg StNikolai Panorama.jpg', 'Église Saint-Nicolas de Hambourg', 30),
        // prettier-ignore
        p('Q685524', 'Miniatur-Wunderland', 'museum', ['museums', 'history'], 53.5439, 9.98889, 2, 'Le Miniatur-Wunderland (en français : « monde merveilleux miniature ») ou MIWULA est un réseau de train électrique miniature gigantesque.', 'Miniatur wunderland.jpg', 'Miniatur-Wunderland', 62),
        // prettier-ignore
        p('Q502326', 'Tierpark Hagenbeck', 'zoo', ['funParks', 'family', 'nature'], 53.5964, 9.93778, 2, 'Le Tierpark Hagenbeck (anciennement Hagenbecks Tierpark) est un parc zoologique allemand situé à Hambourg, au sein de l\'arrondissement de Hamburg-Eimsbüttel, dans le quartier de Stellingen. Il fut fondé en 1907 par Carl Hagenbeck.', 'Ehemaliger Haupteingang Hagenbeck.jpg', 'Tierpark Hagenbeck', 26),
        // prettier-ignore
        p('Q674472', 'Église Saint-Michel de Hambourg', 'church', ['monuments', 'history'], 53.54833, 9.97888, 2, 'L\'église Saint-Michel (en allemand : St.-Michaelis-Kirche), localement surnommée « Der Michel », est l\'une des cinq églises luthériennes principales (Hauptkirchen) de Hambourg, en Allemagne, et l\'une des plus connues de la ville, devenue le symbole de…', 'Sankt-Michaelis-Kirche Hamburg.jpg', 'Église Saint-Michel de Hambourg', 26),
        // prettier-ignore
        p('Q705453', 'Opéra d\'État de Hambourg', 'monument', ['localCulture', 'monuments'], 53.5567, 9.98889, 2, 'Le Hamburgische Staatsoper (Opéra d\'État de Hambourg) avec son orchestre le Philharmonique de Hambourg (auparavant "Orchestre philharmonique d\'État de Hambourg") est un des plus illustres opéras du monde.', '2025-03-31-Hamburgische-Staatsoper.jpg', 'Opéra d\'État de Hambourg', 24),
        // prettier-ignore
        p('Q535443', 'Église Saint-Pierre de Hambourg', 'church', ['monuments', 'history'], 53.55028, 9.99639, 2, 'L\'église Saint-Pierre (en allemand : Hauptkirche Sankt Petri) est une église luthérienne de Hambourg, en Allemagne. Elle est la plus ancienne église paroissiale de la ville. L\'édifice actuel date pour l\'essentiel du milieu du XIXe siècle.', 'Petrikirche Hamburg 2022 07.jpg', 'Église Saint-Pierre de Hambourg', 17),
        // prettier-ignore
        p('Q665171', 'Hamburgmuseum', 'museum', ['museums', 'history'], 53.55111, 9.97306, 2, 'Le Museum für Hamburgische Geschichte (musée d\'histoire de Hambourg) est un musée d\'histoire situé dans la ville de Hambourg, dans le Nord de l\'Allemagne.', 'Hh-hamburgmuseum.jpg', 'Hamburgmuseum', 16),
        // prettier-ignore
        p('Q573491', 'Cathédrale Sainte-Marie de Hambourg', 'church', ['monuments', 'history'], 53.5575, 10.01361, 2, 'La cathédrale Sainte-Marie ou Nouvelle cathédrale pour la distinguer de la cathédrale historique (en allemand : St.', 'Dom St. Marien Hamburg.jpg', 'Cathédrale Sainte-Marie de Hambourg', 15),
        // prettier-ignore
        p('Q896052', 'Musée des Arts et Métiers de Hambourg', 'museum', ['museums', 'art'], 53.55111, 10.00944, 2, 'Le musée des Arts et Métiers de Hambourg (en allemand Museum für Kunst und Gewerbe Hamburg) est un musée d\'arts décoratifs à Hambourg.', 'Museum für Kunst und Gewerbe Hamburg, Logo Extern positiv.jpg', 'Musée des Arts et Métiers de Hambourg', 15),
        // prettier-ignore
        p('Q540460', 'Monument de Bismarck', 'monument', ['monuments', 'history', 'photo'], 53.54861, 9.97194, 2, 'Le Monument de Bismarck est une statue colossale érigée à Hambourg, dans le quartier Sankt Pauli, en 1906.', 'Hamburg-Bismarck-Denkmal-frontal.jpg', 'Monument de Bismarck (Hambourg)', 13),
        // prettier-ignore
        p('Q520613', 'Pont de Köhlbrand', 'monument', ['monuments', 'history', 'photo'], 53.52167, 9.93833, 2, 'Le pont de Köhlbrand (en allemand : Köhlbrandbrücke) est un pont à haubans routier de Hambourg, en Allemagne. Il franchit le Köhlbrand, une partie de l\'Unterelbe, elle-même partie du fleuve Elbe.', '2013-06-08 Projekt Heißlufftballon DSCF7584.jpg', 'Pont de Köhlbrand', 11),
        // prettier-ignore
        p('Q937608', 'Musée maritime international', 'museum', ['museums', 'history'], 53.54334, 10, 2, 'Le musée Maritime international (en allemand: Internationales Maritimes Museum Hamburg) est un établissement culturel situé en Allemagne, dans le quartier de Speicherstadt à Hambourg.', 'Maritimes Museum Hamburg mit Schiffsschraube.jpg', 'Musée maritime international', 10),
        // prettier-ignore
        p('Q648375', 'Tour Heinrich-Hertz', 'monument', ['monuments', 'history', 'photo'], 53.56311, 9.97583, 2, 'La tour Heinrich-Hertz (en allemand: Heinrich-Hertz-Turm) est une tour de télécommunications située dans le centre de Hambourg en Allemagne. D\'une hauteur de 279,7 m, elle est un symbole de la ville (l\'autre symbole est l\'église Saint-Michel).', 'Heinrich-Hertz-Turm.jpg', 'Tour Heinrich-Hertz', 10),
        // prettier-ignore
        p('Q858079', 'MS Cap San Diego', 'museum', ['museums', 'history'], 53.5431, 9.9736, 2, 'Le MS Cap San Diego est un cargo, le dernier d\'une série de six navires de classe Cap San connus sous le nom de Die weißen Schwäne des Südatlantik (Cygnes blancs de l\'Atlantique Sud).', 'Cap San Diego in the Kiel Canal III.jpg', 'MS Cap San Diego', 9),
        // prettier-ignore
        p('Q961913', 'Planétarium de Hambourg', 'experience', ['family', 'nature'], 53.5972, 10.0089, 2, 'Le planétarium de Hambourg est installé dans un ancien château d\'eau du Stadtpark de Hambourg en Allemagne.', 'Hamburg Planetarium.jpg', 'Planétarium de Hambourg', 9),
        // prettier-ignore
        p('Q882620', 'U-434', 'museum', ['museums', 'history'], 53.54494, 9.95522, 2, 'Le U-434 (identification russe: Б-515, B-515) est un sous-marin soviétique de la classe Projekt 641B Som (classification de l\'OTAN, classe Tango). C\'est maintenant un navire musée sur l\'Elbe au centre de Hambourg.', 'U-434 03.jpg', 'U-434', 9),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('frankfurt');
    return {
      city: {
        key: 'frankfurt',
        name: 'Francfort',
        aliases: ['francfort', 'frankfurt'],
        center: { latitude: 50.117, longitude: 8.683 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q157273', 'Deutsche Bank Park', 'monument', ['sport', 'monuments'], 50.06861, 8.64528, 3, 'Le Deutsche Bank Park (auparavant Waldstadion) est un stade allemand de football situé à Francfort-sur-le-Main dans le Land de Hesse en Allemagne. Depuis 1925, c\'est le domicile du Eintracht Francfort du Championnat d\'Allemagne de football.', 'Deutsche bank park.jpg', 'Deutsche Bank Park', 52),
        // prettier-ignore
        p('Q151765', 'Commerzbank Tower', 'monument', ['monuments', 'history', 'photo'], 50.11116, 8.67437, 3, 'La Commerzbank Tower est un gratte-ciel situé à Francfort-sur-le-Main en Allemagne, de l\'architecte Norman Foster, inauguré en mai 1997.', 'Frankfurt Commerzbank vom Schaumainkai.jpg', 'Commerzbank Tower', 42),
        // prettier-ignore
        p('Q163804', 'Musée Städel', 'museum', ['museums', 'art'], 50.10278, 8.67389, 3, 'Le musée Städel ou Institut d\'art Städel et galerie municipale — raccourci en « Städel » (allemand : Städelsches Kunstinstitut) —, est l\'un des plus importants et des plus célèbres musées d’art en Allemagne, situé à Francfort-sur-le-Main.', 'Städel-Museum.svg', 'Musée Städel', 32),
        // prettier-ignore
        p('Q198106', 'Église Saint-Paul de Francfort', 'church', ['monuments', 'history'], 50.11111, 8.68083, 3, 'L’église Saint-Paul (Paulskirche) est une ancienne église luthérienne de Francfort-sur-le-Main construite de 1789 à 1833.', 'Paulskirche, Frankfurt, South view 20200419 1.jpg', 'Église Saint-Paul de Francfort', 30),
        // prettier-ignore
        p('Q708060', 'Tower 185', 'monument', ['monuments', 'history', 'photo'], 50.1106, 8.65629, 2, 'La Tower 185 ou T185 est un gratte-ciel de bureaux situé dans le Quartier d\'affaires à Francfort (Allemagne).', 'Tower 185.jpg', 'Tower 185', 23),
        // prettier-ignore
        p('Q195166', 'Tour Trianon', 'monument', ['monuments', 'history', 'photo'], 50.1125, 8.66667, 2, 'La Tour Trianon est un gratte-ciel de la ville de Francfort, en Allemagne. Vue du dessus, elle a approximativement la forme d\'un triangle équilatéral. La tour est haute de 186 m et comporte 47 étages.', 'Trianon Frankfurt.jpg', 'Tour Trianon', 20),
        // prettier-ignore
        p('Q706441', 'Muséum Senckenberg', 'museum', ['museums', 'history'], 50.1175, 8.65169, 2, 'Le muséum Senckenberg (ou Naturmuseum Senckenberg) de Francfort-sur-le-Main est le deuxième plus grand musée d\'histoire naturelle d\'Allemagne.', 'Senckenberganlage 29, Senckenberg Museum Frankfurt am Main 20200925 0035.jpg', 'Muséum Senckenberg', 19),
        // prettier-ignore
        p('Q321040', 'Siège de la Banque centrale européenne', 'monument', ['monuments', 'history', 'photo'], 50.10944, 8.7025, 2, 'La Skytower est un gratte-ciel situé dans la ville allemande de Francfort-sur-le-Main. Il se trouve dans le quartier d\'Ostend, sur la Sonnemannstraße. Achevé en 2014, il accueille le siège de la Banque centrale européenne.', 'Europäische Zentralbank - European Central Bank (19190136328) (cropped).jpg', 'Siège de la Banque centrale européenne', 19),
        // prettier-ignore
        p('Q195141', 'Römerberg', 'monument', ['monuments', 'history', 'photo'], 50.11028, 8.68222, 2, 'Le Römerberg est la place centrale du quartier médiéval de Francfort-sur-le-Main (Allemagne). Il est notamment bordé par les maisons de l\'hôtel de Ville, le Römer.', 'Roemerberg-ffm-033.jpg', 'Römerberg (Francfort)', 15),
        // prettier-ignore
        p('Q896039', 'Maison de Goethe', 'museum', ['museums', 'history'], 50.1111, 8.6775, 2, 'La maison de Goethe ou Goethe-Haus, dans le quartier d\'Innenstadt de Francfort-sur-le-Main était jusqu\'en 1796 la résidence de la famille Goethe et donc du jeune Goethe.', 'Frankfurt Am Main-Goethe-Haus-Ansicht am Grossen Hirschgraben.jpg', 'Maison de Goethe (Francfort-sur-le-Main)', 14),
        // prettier-ignore
        p('Q220036', 'Zoo de Francfort-sur-le-Main', 'zoo', ['funParks', 'family', 'nature'], 50.11558, 8.70314, 2, 'Le zoo de Francfort (Zoo Frankfurt) est un parc zoologique allemand situé en Hesse, à Francfort-sur-le-Main. Fondé en 1858, il est le deuxième plus ancien du pays, après le jardin zoologique de Berlin.', 'Frankfurt Zoogesellschaftshaus.20150405.jpg', 'Zoo de Francfort-sur-le-Main', 14),
        // prettier-ignore
        p('Q553189', 'Ange de Francfort', 'monument', ['monuments', 'history', 'photo'], 50.1168, 8.68525, 2, 'L\'Ange de Francfort (en allemand Frankfurt Engel) est un mémorial de la ville de Francfort-sur-le-Main, dans le Sud-Ouest de l\'Allemagne, dédié aux personnes homosexuelles persécutées durant la période nazie puis durant les années 1950 et 1960, en vertu de…', 'Frankfurter Engel.jpg', 'Ange de Francfort', 12),
        // prettier-ignore
        p('Q456994', 'Museum für Moderne Kunst', 'museum', ['museums', 'history'], 50.11182, 8.6844, 2, 'Le Museum für Moderne Kunst (ou MMK) est un musée d\'art moderne et contemporain situé à Francfort-sur-le-Main. Il a ouvert en 6 juin 1991.', 'Museum fuer Moderne Kunst Portalseite.jpg', 'Museum für Moderne Kunst', 12),
        // prettier-ignore
        p('Q885179', 'Musée allemand de l\'architecture', 'museum', ['museums', 'history'], 50.10498, 8.67731, 2, 'Le Musée allemand de l\'architecture ou DAM (Deutsches Architekturmuseum) est un centre d\'architecture et un musée situé sur le Museumsufer de Francfort-sur-le-Main.', 'Deutsches Architekturmuseum, Frankfurt.jpg', 'Musée allemand de l\'architecture', 11),
        // prettier-ignore
        p('Q555113', 'Frankfurter Büro Center', 'monument', ['monuments', 'history', 'photo'], 50.1114, 8.66444, 2, 'Le Frankfurter Büro Center ou FBC est un gratte-ciel de 142 m situé dans le quartier d\'affaires de Francfort-sur-le-Main, en Allemagne. Il se trouve au milieu d\'un ensemble de 5 gratte-ciel, à l\'est du Westendtower et à l\'ouest de la Tour Trianon.', 'Fbc-ffm001.jpg', 'Frankfurter Büro Center', 9),
        // prettier-ignore
        p('Q198418', 'Musée des arts appliqués', 'museum', ['museums', 'art'], 50.10639, 8.68139, 2, 'Le musée des arts appliqués (en allemand : Museum angewandte Kunst) est situé à Francfort-sur-le-Main, en Allemagne. Il expose plus de 30 000 objets représentant des arts décoratifs européen et asiatique.', 'M-fak-ffm001.jpg', 'Musée des arts appliqués (Francfort)', 9),
        // prettier-ignore
        p('Q321239', 'Synagogue de Westend de Francfort-sur-le-Main', 'church', ['monuments', 'history'], 50.12111, 8.66444, 2, 'La synagogue de Westend (Westendsynagoge en allemand), construite entre 1908 et 1910, est la plus grande synagogue de Francfort-sur-le-Main et le centre spirituel de la vie communautaire juive de la ville.', 'Frankfurt Am Main-Westendsynagoge-Ansicht Freiherr-vom-Stein-Strasse-20080725.jpg', 'Synagogue de Westend de Francfort-sur-le-Main', 9),
        // prettier-ignore
        p('Q471336', 'Garden Towers', 'monument', ['monuments', 'history', 'photo'], 50.11167, 8.6725, 2, 'Les Garden Towers sont un ensemble de gratte-ciel situés dans la ville de Francfort-sur-le-Main, en Allemagne. Le complexe des Garden Towers comporte deux tours : Tour A, 25 étages, 127 m de hauteur. Tour B, 14 étages.', 'Garden Towers Frankfurt.jpg', 'Garden Towers', 8),
        // prettier-ignore
        p('Q1823966', 'Liebieghaus', 'museum', ['museums', 'history'], 50.1019, 8.67167, 2, 'La Liebieghaus est une villa de la fin du XIXe siècle située dans le quartier Sachsenhausen, à Francfort, en Allemagne. Il abrite un musée de sculptures, la Städtische Galerie Liebieghaus, qui est incluse dans la Museumsufer, la rive sud de la rivière Main.', 'Liebieghaus Galerieflügel Haupteingang.jpg', 'Liebieghaus', 8),
        // prettier-ignore
        p('Q1954640', 'Musée de la communication de Francfort', 'museum', ['museums', 'history'], 50.10438, 8.67587, 2, 'Le musée de la communication de Francfort est un musée consacré à la communication ouvert dans la ville allemande de Francfort-sur-le-Main.', 'Museum-fuer-kommunikation-ffm006.jpg', 'Musée de la communication de Francfort', 8),
        // prettier-ignore
        p('Q830533', 'Taunusturm', 'monument', ['monuments', 'history', 'photo'], 50.11056, 8.67306, 2, 'La Taunusturm (ou Hochhaus Kaiserkarree) est un gratte-ciel dans la ville de Francfort-sur-le-Main. Il se trouve dans le quartier d\'affaires de Bankenviertel. Il a été achevé fin 2014. Le toit atteint 170 m.', 'Frankfurt Taunusturm.20140417.jpg', 'Taunusturm', 8),
        // prettier-ignore
        p('Q449607', 'Tour Gallileo', 'monument', ['monuments', 'history', 'photo'], 50.1094, 8.67111, 2, 'La Tour Gallileo est un gratte-ciel de la ville de Francfort-sur-le-Main, en Allemagne. Elle se trouve dans le quartier de la gare, au Gallusanlage 7.', 'Gallileo-ffm001.jpg', 'Tour Gallileo', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('zurich');
    return {
      city: {
        key: 'zurich',
        name: 'Zurich',
        aliases: ['zurich', 'zuerich'],
        center: { latitude: 47.3779, longitude: 8.5412 },
        timezone: 'Europe/Zurich',
      },
      places: [
        // prettier-ignore
        p('Q207623', 'Stade du Letzigrund', 'monument', ['sport', 'monuments'], 47.38279, 8.5038, 3, 'Le stade du Letzigrund () est un stade situé à Zurich. Il accueille chaque année le meeting d\'athlétisme de la Weltklasse qui fait partie de la Diamond League. Ce stade aura été le théâtre de 27 records du monde et aura vu défiler les plus grands de ce sport.', 'Stade du Letzigrund.JPG', 'Stade du Letzigrund', 43),
        // prettier-ignore
        p('Q684948', 'Grossmünster', 'church', ['monuments', 'history'], 47.37016, 8.54396, 3, 'Le Grossmünster est une église d\'architecture romane de culte protestant (Églises réformées) située dans la vieille ville de Zurich.', 'Grossmünster - Limmatquai - Wühre 2018-09-05 15-58-02.jpg', 'Grossmünster', 30),
        // prettier-ignore
        p('Q685038', 'Kunsthaus de Zurich', 'museum', ['museums', 'art'], 47.37028, 8.54806, 2, 'Le Zürich Kunsthaus (littéralement en allemand : maison de l\'art de Zurich) est le musée des beaux-arts de la ville de Zurich. Il se situe dans le centre-ville, et donne sur la place dite Heimplatz, à la limite du quartier historique du Niederdorf.', 'Kunsthaus Zürich.jpg', 'Kunsthaus de Zurich', 26),
        // prettier-ignore
        p('Q691896', 'Musée national de Zurich', 'museum', ['museums', 'history'], 47.3792, 8.53972, 2, 'Le Musée national de Zurich, officiellement Musée national Zurich (en allemand : Landesmuseum Zürich), est un musée situé à Zurich (Suisse), à côté de la gare centrale. Il fait partie des Musées nationaux suisses.', 'Schweizerisches Landesmuseum in Zürich.jpg', 'Musée national de Zurich', 25),
        // prettier-ignore
        p('Q690944', 'Fraumünster', 'church', ['monuments', 'history'], 47.36974, 8.54134, 2, 'L\'église de Fraumünster se trouve au cœur de la ville de Zurich en Suisse. Elle est célèbre pour ses vitraux signés Marc Chagall et Augusto Giacometti.', 'Iglesia de Fraumünster, Zúrich, Suiza, 2023-03-05, DD 21.jpg', 'Fraumünster', 19),
        // prettier-ignore
        p('Q666331', 'Fondation et Collection Emil G. Bührle', 'museum', ['museums', 'history'], 47.3528, 8.56167, 2, 'La Fondation et Collection Emil G. Bührle est une collection privée d\'art à Zurich. La fondation a été créée en 1960 par la famille du collectionneur d\'art Emil Georg Bührle après son décès en 1956.', 'Sammlung Bührle.jpg', 'Fondation et Collection Emil G. Bührle', 17),
        // prettier-ignore
        p('Q668300', 'Museum Rietberg', 'museum', ['museums', 'history'], 47.35889, 8.53028, 2, 'Le museum Rietberg est un musée des beaux-arts de la ville de Zurich, il se situe dans le parc de la Villa Wesendonck. Le musée contient une importante collection d\'œuvres africaines, islamiques et asiatiques.', 'Zuerich Villa Wesendonck.jpg', 'Museum Rietberg', 16),
        // prettier-ignore
        p('Q666565', 'Cimetière de Fluntern', 'monument', ['monuments', 'history', 'photo'], 47.38334, 8.57235, 2, 'Le cimetière de Fluntern est un cimetière de Suisse.', 'Elias Canetti tomb-stone.jpg', 'Cimetière de Fluntern', 15),
        // prettier-ignore
        p('Q220109', 'Zoo de Zurich', 'zoo', ['funParks', 'family', 'nature'], 47.385, 8.57306, 2, 'Le Zoo de Zurich est un parc zoologique suisse situé dans le quartier de Fluntern du 7e arrondissement de Zurich.', 'ZooZürich Eingang.jpg', 'Zoo de Zurich', 14),
        // prettier-ignore
        p('Q690687', 'Église Saint-Pierre de Zurich', 'church', ['monuments', 'history'], 47.371, 8.54083, 2, 'L\'église Saint-Pierre, appelée en allemand St. Peter, est une église située au centre de la ville de Zurich, en Suisse.', 'Iglesia de San Pedro, Zúrich, Suiza, 2023-03-05, DD 19.jpg', 'Église Saint-Pierre de Zurich', 13),
        // prettier-ignore
        p('Q689858', 'Mahmud-Moschee', 'church', ['monuments', 'history'], 47.35514, 8.57494, 2, 'La Mahmud-Moschee (mosquée de Mahmoud), située sur la Forchstrasse à Zurich, est la plus ancienne mosquée de Suisse, construite en 1962 par la Communauté musulmane Ahmadiyya. C\'est l\'une des quatre mosquées suisses à être dotées d\'un minaret.', 'Mahmud Moschee1.jpg', 'Mahmud-Moschee', 11),
        // prettier-ignore
        p('Q668213', 'Musée du design de Zurich', 'museum', ['museums', 'history'], 47.3828, 8.53637, 2, 'Le musée du design de Zurich, appelé en allemand Museum für Gestaltung Zürich, est un musée consacré au design industriel, à la communication visuelle, à l\'architecture et à l\'artisanat, situé dans la ville suisse de Zurich.', 'Gewerbeschule - Museum für Gestaltung 2011-08-08 14-24-26.jpg', 'Musée du design de Zurich', 11),
        // prettier-ignore
        p('Q638236', 'Centre Le Corbusier', 'museum', ['museums', 'history'], 47.35635, 8.55112, 2, 'Le Centre Le Corbusier est un bâtiment situé dans la ville suisse de Zurich.', 'Centre Le Corbusier - Blatterwiese 2013-04-01 17-16-47 ShiftN.jpg', 'Centre Le Corbusier', 10),
        // prettier-ignore
        p('Q22984572', 'FIFA Museum', 'museum', ['museums', 'history'], 47.36358, 8.53178, 2, 'Le FIFA Museum est un musée situé à Zurich, en Suisse, en face du siège de la FIFA. Il a ouvert ses portes le 28 février 2016.', 'FIFA World Football Museum logo.svg', 'FIFA Museum', 10),
        // prettier-ignore
        p('Q537986', 'Paradeplatz', 'monument', ['monuments', 'history', 'photo'], 47.3697, 8.53889, 2, 'La Paradeplatz (en français, Place de la parade, des armes) est une place à Zurich en Suisse.', 'Zürich Paradeplatz.jpg', 'Paradeplatz (Zurich)', 10),
        // prettier-ignore
        p('Q477189', 'Wasserkirche', 'church', ['monuments', 'history'], 47.36961, 8.5433, 2, 'La Wasserkirche est l\'une des principales églises de la ville de Zurich, en Suisse.', 'Helmhaus-Wasserkirche - Limmat - Stadthausquai 2014-05-23 13-41-23.JPG', 'Wasserkirche', 10),
        // prettier-ignore
        p('Q683345', 'Prime Tower', 'monument', ['monuments', 'history', 'photo'], 47.386, 8.5165, 2, 'La Prime Tower, est un gratte-ciel de 126 mètres de hauteur et de 36 étages situé à Zurich, sur les lieux de l\'ancienne usine de la Maag-Zahnräder & -Maschinen Aktiengesellschaft.', 'Industriequartier - Prime Tower 2011-08-08 13-48-24 ShiftN2.jpg', 'Prime Tower', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('geneva');
    return {
      city: {
        key: 'geneva',
        name: 'Genève',
        aliases: ['geneve', 'geneva', 'genf'],
        center: { latitude: 46.2, longitude: 6.15 },
        timezone: 'Europe/Zurich',
      },
      places: [
        // prettier-ignore
        p('Q594846', 'Palais des Nations', 'monument', ['monuments', 'history', 'photo'], 46.22651, 6.14084, 3, 'Le palais des Nations est un complexe de bâtiments construits entre 1929 et 1937 au sein du parc de l\'Ariana à Genève (Suisse). Il sert de siège à la Société des Nations (SDN) jusqu\'en 1946, puis est occupé par l\'Organisation des Nations unies (ONU).', 'UN Building A Southern Lawn.jpg', 'Palais des Nations', 36),
        // prettier-ignore
        p('Q666516', 'Cathédrale Saint-Pierre de Genève', 'church', ['monuments', 'history'], 46.20111, 6.14861, 2, 'La cathédrale protestante Saint-Pierre de Genève est depuis 1535 l\'église protestante principale de Genève (Suisse). Auparavant, elle fut pendant mille ans (dès la fin du IVe siècle) l\'église cathédrale de l\'évêque de Genève.', 'Façade de la cathédrale Saint-Pierre de Genève 2009-07-11.jpg', 'Cathédrale Saint-Pierre de Genève', 25),
        // prettier-ignore
        p('Q371872', 'Monument international de la Réformation', 'monument', ['monuments', 'history', 'photo'], 46.20025, 6.14595, 2, 'Le Monument international de la Réformation, généralement connu sous le nom de Mur des réformateurs, se situe à Genève (Suisse).', 'Groupe central du Monument international de la Réformation 2019-06-06.jpg', 'Monument international de la Réformation', 20),
        // prettier-ignore
        p('Q671822', 'Musée Ariana', 'museum', ['museums', 'history'], 46.22544, 6.13893, 2, 'Le Musée Ariana est un musée suisse de la céramique et du verre, situé à Genève, dans le parc homonyme. Le palais des Nations, siège de l\'Office des Nations unies à Genève se dresse à deux pas, sur l\'emprise du parc originel du musée.', 'Musee Ariana 1 Geneve.JPG', 'Musée Ariana', 14),
        // prettier-ignore
        p('Q663025', 'Muséum d\'histoire naturelle de Genève', 'museum', ['museums', 'history'], 46.19861, 6.15778, 2, 'Le Muséum d\'histoire naturelle de Genève (abrégé MHNG) est le musée d\'histoire naturelle de la ville de Genève, et le plus grand de Suisse.', 'Muséum d\'histoire naturelle de Genève - entrée.jpg', 'Muséum d\'histoire naturelle de Genève', 14),
        // prettier-ignore
        p('Q667858', 'Fondation Martin Bodmer', 'museum', ['museums', 'history'], 46.2153, 6.1806, 2, 'La fondation Martin Bodmer est une bibliothèque et un musée privés situés sur le territoire de la commune genevoise de Cologny, en Suisse. Elle conserve une grande collection de manuscrits autographes et d\'imprimés.', 'Fondation Martin Bodmer.jpg', 'Fondation Martin Bodmer', 13),
        // prettier-ignore
        p('Q683406', 'Musée international de la Croix-Rouge et du Croissant-Rouge', 'museum', ['museums', 'history'], 46.22722, 6.13694, 2, 'Le Musée international de la Croix-Rouge et du Croissant-Rouge est un musée situé à Genève (Suisse). Il pose une question centrale : en quoi l’action humanitaire nous concerne-t-elle toutes et tous, ici et maintenant ?', 'Geneva redcc museum entrance.jpg', 'Musée international de la Croix-Rouge et du Croissant-Rouge', 12),
        // prettier-ignore
        p('Q665815', 'Cimetière des Rois', 'monument', ['monuments', 'history', 'photo'], 46.20194, 6.13639, 2, 'Le cimetière des Rois, ou cimetière de Plainpalais, est un cimetière de la ville de Genève où sont enterrés, sur 28 000 m2, certains magistrats genevois ainsi que des personnalités ayant contribué à la renommée de la ville.', 'Cimetière des Rois, allée centrale, Genève.jpg', 'Cimetière des Rois', 11),
        // prettier-ignore
        p('Q1094083', 'Monument Brunswick', 'monument', ['monuments', 'history', 'photo'], 46.20856, 6.14895, 2, 'Le monument Brunswick est un mausolée situé dans la ville suisse de Genève.', 'Monument Brunswick 2019-05-30 (1).jpg', 'Monument Brunswick', 11),
        // prettier-ignore
        p('Q1955752', 'Musée d\'ethnographie de Genève', 'museum', ['museums', 'history'], 46.1978, 6.13731, 2, 'Le musée d\'ethnographie de Genève (abrégé MEG) est un musée suisse situé dans le quartier de Plainpalais, à Genève. Consacré à l\'ethnographie, il est lauréat du prix du musée européen 2017.', 'Musée d\'ethnographie de Genève (32665256617).jpg', 'Musée d\'ethnographie de Genève', 11),
        // prettier-ignore
        p('Q670519', 'Villa Diodati', 'monument', ['monuments', 'history', 'photo'], 46.22024, 6.1833, 2, 'La villa Diodati est une résidence située au bord du Léman dans la commune genevoise de Cologny, en Suisse.', 'Villa diodati 2008.07.27 rg 5.JPG', 'Villa Diodati', 11),
        // prettier-ignore
        p('Q673396', 'Musée Rath', 'museum', ['museums', 'history'], 46.2017, 6.14354, 2, 'Le musée Rath est un musée suisse situé à Genève.', 'Musée Rath Genève 7.jpg', 'Musée Rath', 10),
        // prettier-ignore
        p('Q3364136', 'Parc de La Grange', 'park', ['nature', 'family'], 46.20732, 6.16774, 2, 'Le parc La Grange est un parc public de 213 097 m2 situé en ville de Genève, plus précisément sur la rive gauche du lac Léman.', 'Roseraie parc la grange.jpg', 'Parc de La Grange', 10),
        // prettier-ignore
        p('Q665394', 'Basilique Notre-Dame de Genève', 'church', ['monuments', 'history'], 46.20871, 6.142, 2, 'La basilique Notre-Dame de Genève est le principal lieu de culte catholique de Genève, l\'ancienne cathédrale Saint-Pierre étant devenue temple protestant. L\'édifice a le statut de basilique mineure depuis 1954.', 'Notre Dame in Geneva.jpg', 'Basilique Notre-Dame de Genève', 9),
        // prettier-ignore
        p('Q678043', 'Mosquée de Genève', 'church', ['monuments', 'history'], 46.22361, 6.12194, 2, 'La mosquée de Genève est située au chemin Colladon, dans le quartier du Petit-Saconnex, près des organisations internationales à Genève. C\'est la plus grande mosquée de Suisse romande.', 'Mosquée de Genève, extérieur-1.jpg', 'Mosquée de Genève', 9),
        // prettier-ignore
        p('Q2333715', 'Palais Wilson', 'monument', ['monuments', 'history', 'photo'], 46.2149, 6.151, 2, 'Le palais Wilson est un ancien hôtel de Genève qui abrite le siège du Haut-Commissariat des Nations unies aux droits de l\'homme. Le palais Wilson est situé sur la rive droite du lac Léman, au long du quai Wilson.', 'Geneve Palais Wilson 2011-07-29 12 55 33 PICT3624.JPG', 'Palais Wilson', 9),
        // prettier-ignore
        p('Q3507981', 'Synagogue Beth-Yaacov de Genève', 'church', ['monuments', 'history'], 46.20282, 6.14088, 2, 'La synagogue Beth-Yaacov de Genève, connue initialement sous le nom de « Grande synagogue de Genève », est située au n°7 de la place de la Synagogue.', 'Beth Yaacov Place Sud.JPG', 'Synagogue Beth-Yaacov de Genève', 9),
        // prettier-ignore
        p('Q677516', 'Jardin botanique de Genève', 'park', ['nature', 'family'], 46.22508, 6.14659, 2, 'Le Jardin botanique de Genève, anciennement Conservatoire et Jardin botaniques de la ville de Genève (CJBG), est un des plus importants jardins botaniques au monde, abritant un herbier de plus de six millions d’échantillons, une bibliothèque de plus de 120…', 'Botanical Garden Geneva 2006 804.JPG', 'Jardin botanique de Genève', 8),
        // prettier-ignore
        p('Q3329535', 'Musée d\'Art moderne et contemporain', 'museum', ['museums', 'art'], 46.1992, 6.1376, 2, 'Le musée d’Art moderne et contemporain, dont l\'acronyme est « MAMCO », est un musée d’art contemporain de Suisse. Il est situé dans le quartier des Bains, au centre de Genève.', 'Musée d\'art moderne et contemporain (MAMCO).jpg', 'Musée d\'Art moderne et contemporain (Genève)', 8),
        // prettier-ignore
        p('Q2728848', 'Synagogue Hekhal Haness', 'church', ['monuments', 'history'], 46.1963, 6.1644, 2, 'La synagogue Hekhal Haness (בית הכנסת היכל הנס) est une synagogue située dans le quartier de Malagnou à Genève (Suisse). Elle est le plus grand des six lieux de culte juifs de la ville.', 'Synagogue Hekhal Haness.JPG', 'Synagogue Hekhal Haness', 8),
        // prettier-ignore
        p('Q2561402', 'Victoria Hall', 'monument', ['localCulture', 'monuments'], 46.2014, 6.1411, 2, 'Le Victoria Hall est une salle de concert de Genève (Suisse) consacrée à la musique classique. Elle se trouve à proximité du Grand Théâtre et du conservatoire de musique. Le Victoria Hall et sa salle de concert ont entièrement brûlé le 16 septembre 1984.', 'Genève Victoria Hall 2011-08-08 17 48 29 PICT3685.JPG', 'Victoria Hall', 8),
        // prettier-ignore
        p('Q1083364', 'Jardin anglais', 'park', ['nature', 'family'], 46.204, 6.152, 2, 'Le Jardin anglais est un jardin public situé au bord du lac Léman à Genève (Suisse).', 'Jardin Anglais, Geneva.jpg', 'Jardin anglais (Genève)', 42),
        // prettier-ignore
        p('Q3152229', 'Les Délices', 'museum', ['museums', 'history'], 46.2076, 6.1334, 2, 'Les Délices (anciennement Institut et musée Voltaire ou Musée Voltaire) est une institution culturelle localisée dans le parc des Délices à Genève (Suisse) et spécialisée dans l\'étude de l\'écrivain français Voltaire.', 'Institut Musee Voltaire Geneve.JPG', 'Les Délices', 7),
        // prettier-ignore
        p('Q3397476', 'Pont du Mont-Blanc', 'monument', ['monuments', 'history', 'photo'], 46.2059, 6.1487, 2, 'Le pont du Mont-Blanc est un pont routier sur le Rhône, situé dans le canton de Genève, en Suisse.', 'Pont du Mont Blanc Geneve.jpg', 'Pont du Mont-Blanc', 7),
        // prettier-ignore
        p('Q3364247', 'Parc des Bastions', 'park', ['nature', 'family'], 46.2, 6.145, 2, 'Le parc des Bastions est un espace public situé au centre de Genève.', 'Parc des Bastions 2007-09-06.jpg', 'Parc des Bastions', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('oslo');
    return {
      city: {
        key: 'oslo',
        name: 'Oslo',
        aliases: ['oslo'],
        center: { latitude: 59.9133, longitude: 10.7389 },
        timezone: 'Europe/Oslo',
      },
      places: [
        // prettier-ignore
        p('Q644464', 'Citadelle d\'Akershus', 'monument', ['monuments', 'history', 'photo'], 59.9065, 10.7362, 3, 'La citadelle d\'Akershus (Akershus slott og festning en norvégien classique) se situe à Oslo en Norvège, au bord du fjord d\'Oslo et juste à côté de la mairie (rådhus).', 'OSLO-NO-02 05 ubt.jpeg', 'Citadelle d\'Akershus', 37),
        // prettier-ignore
        p('Q844926', 'Musée Munch', 'museum', ['museums', 'art'], 59.90583, 10.75528, 3, 'Le musée Munch est un musée à Oslo (Norvège) consacré au travail et à la vie du peintre Edvard Munch.', 'Musée Munch.jpg', 'Musée Munch', 37),
        // prettier-ignore
        p('Q1063209', 'Cathédrale d\'Oslo', 'church', ['monuments', 'history'], 59.91232, 10.74696, 3, 'La cathédrale d\'Oslo (en norvégien : Oslo domkirke) est l\'église principale et le siège du diocèse luthérien d\'Oslo de l\'Église de Norvège, ainsi que l\'église paroissiale du centre-ville de la capitale. L\'édifice actuel date de la fin du XVIIe siècle.', 'Oslo Cathedral.jpg', 'Cathédrale d\'Oslo', 33),
        // prettier-ignore
        p('Q863932', 'Palais royal d\'Oslo', 'monument', ['monuments', 'history', 'photo'], 59.91691, 10.72757, 3, 'Le palais royal d\'Oslo, construit dans la première moitié du XIXe siècle pour le roi de Suède et de Norvège Charles III Jean, est la résidence officielle du monarque norvégien.', 'Slottet i Oslo 1.jpg', 'Palais royal d\'Oslo', 33),
        // prettier-ignore
        p('Q1132918', 'Musée national', 'museum', ['museums', 'art'], 59.91139, 10.73028, 2, 'Le Musée national – en forme longue Musée national de l\'Art, de l\'Architecture et du Design (en norvégien : Nasjonalmuseet for kunst, arkitektur og design) – est un musée fondé en 2003 et établi à Oslo, en Norvège.', 'Nasjonalmuseet logo.svg', 'Musée national (Oslo)', 27),
        // prettier-ignore
        p('Q941250', 'Musée du Fram', 'museum', ['museums', 'history'], 59.90333, 10.69944, 2, 'Le musée du Fram (norvégien : Frammuseet) est un musée ayant pour sujet les expéditions norvégiennes d\'exploration polaire.', 'Fram Museum in Oslo.JPG', 'Musée du Fram', 26),
        // prettier-ignore
        p('Q1415972', 'Musée du Kon-Tiki', 'museum', ['museums', 'history'], 59.9035, 10.698, 2, 'Le musée du Kon-Tiki (norvégien : Kon-Tiki Museet) est un musée établi à Bygdøy, dans les environs d\'Oslo en Norvège, au sein d\'une zone abritant également d\'autres musées comme le musée du Fram, le musée folklorique norvégien, le musée des navires vikings…', 'The Kon-Tiki Museum, Oslo.jpg', 'Musée du Kon-Tiki', 24),
        // prettier-ignore
        p('Q937521', 'Musée folklorique norvégien', 'museum', ['museums', 'history'], 59.90691, 10.68596, 2, 'Le musée folklorique norvégien (norvégien : Norsk Folkemuseum) est un musée en plein air présentant l\'habitat traditionnel des différentes régions de la Norvège.', 'Norsk folkemuseum 0.jpg', 'Musée folklorique norvégien', 24),
        // prettier-ignore
        p('Q3330707', 'Galerie nationale d\'Oslo', 'museum', ['museums', 'art'], 59.91614, 10.73754, 2, 'La Galerie nationale (en norvégien : Nasjonalgalleriet) est un musée d\'art, situé à Oslo en Norvège. Elle fait désormais partie depuis 2003 du Musée national de l\'art, de l\'architecture et du design de Norvège.', 'Nasjonalgalleriet oslo.jpg', 'Galerie nationale d\'Oslo', 20),
        // prettier-ignore
        p('Q1552134', 'Cathédrale Saint-Olaf d\'Oslo', 'church', ['monuments', 'history'], 59.91816, 10.74414, 2, 'La cathédrale Saint-Olaf (en norvégien : St. Olav Domkirke) est un édifice religieux catholique de la ville d\'Oslo (Norvège).', 'St. Olav domkirke, Oslo.jpg', 'Cathédrale Saint-Olaf d\'Oslo', 18),
        // prettier-ignore
        p('Q1069938', 'Cimetière de Notre-Sauveur', 'monument', ['monuments', 'history', 'photo'], 59.92111, 10.74444, 2, 'Le cimetière de Notre-Sauveur (Vår Frelsers gravlund) est un cimetière du centre historique d\'Oslo (à l\'époque Christiania), fondé en 1808, après une famine et une épidémie de choléra. Il devient ensuite rapidement le cimetière des notabilités de la ville.', 'VFG SouthernSection01.JPG', 'Cimetière de Notre-Sauveur', 16),
        // prettier-ignore
        p('Q2297840', 'Sognsvann', 'monument', ['monuments', 'history', 'photo'], 59.9752, 10.7278, 2, 'Sognsvann est un lac au nord d\'Oslo, en Norvège. Sa circonférence est de 3,3 km.', 'Sognsvann.jpg', 'Sognsvann', 14),
        // prettier-ignore
        p('Q745748', 'Synagogue d\'Oslo', 'church', ['monuments', 'history'], 59.92581, 10.74329, 2, 'La constitution norvégienne a interdit aux Juifs de s\'établir en Norvège jusqu\'en 1851, quand ce bannissement fut levé sous l\'impulsion du poète national norvégien Henrik Wergeland.', 'Synagogue Oslo.jpg', 'Synagogue d\'Oslo', 13),
        // prettier-ignore
        p('Q761048', 'Musée d\'Art contemporain Astrup-Fearnley', 'museum', ['museums', 'art'], 59.90694, 10.72167, 2, 'Le musée d\'art contemporain Astrup Fearnley (en norvégien : Astrup Fearnley Museet for Moderne Kunst) est un musée privé d\'art contemporain situé à Oslo, en Norvège, fondé et ouvert au public en 1993 et installé depuis 2012 dans un nouveau bâtiment dû à…', 'Astrup Fearnley 009.JPG', 'Musée d\'Art contemporain Astrup-Fearnley', 12),
        // prettier-ignore
        p('Q1334270', 'Musée de la marine', 'museum', ['museums', 'history'], 59.9025, 10.6985, 2, 'Le musée norvégien de la marine (norvégien : Norsk Maritimt Museum), connu précédemment sous le nom de Norsk Sjøfartsmuseum, fondé en 1914, se situe sur la péninsule de Bygdøy à Oslo, en Norvège, au sein d\'une zone abritant également d\'autres musées comme…', 'Norwegian Maritime Museum oslo main-entrance.jpg', 'Musée de la marine (Norvège)', 12),
        // prettier-ignore
        p('Q4584729', 'Lutvann', 'monument', ['monuments', 'history', 'photo'], 59.9125, 10.87722, 2, 'Le Lutvann est un lac situé dans la zone de loisirs d\'Østmarka à Oslo, en Norvège. Il couvre une superficie de 0,39 km2, à 205 m d\'altitude.', 'Lutvann.jpg', 'Lutvann', 9),
        // prettier-ignore
        p('Q1477794', 'Abbaye de Hovedøya', 'church', ['monuments', 'history'], 59.89611, 10.72806, 2, 'L\'abbaye de Hovedøya est une ancienne abbaye cistercienne norvégienne, dont il ne reste que les fondations et quelques ruines dans le cadre charmant de l\'île homonyme. Hovedøya est l\'une des îles du fjord d\'Oslo et la plus proche de la capitale norvégienne.', 'Hovedoya monastery.jpg', 'Abbaye de Hovedøya', 8),
        // prettier-ignore
        p('Q3133285', 'Youngstorget', 'monument', ['monuments', 'history', 'photo'], 59.91494, 10.74883, 2, 'Youngstorget est une place d\'Oslo (Norvège). Elle concentre les sièges du Parti travailliste norvégien, du Parti libéral et du syndicat LO. Le fond de la place est barré par l\'ancien poste de police et des commerces au dessous.', 'Youngstorget panorama.jpg', 'Youngstorget', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('helsinki');
    return {
      city: {
        key: 'helsinki',
        name: 'Helsinki',
        aliases: ['helsinki', 'helsingfors'],
        center: { latitude: 60.1708, longitude: 24.9375 },
        timezone: 'Europe/Helsinki',
      },
      places: [
        // prettier-ignore
        p('Q1292442', 'Suomenlinna', 'monument', ['monuments', 'history', 'photo'], 60.14361, 24.98444, 3, 'Le Suomenlinna (en finnois), ou Sveaborg (en suédois), ou Viapori (ancien nom finnois) est une forteresse maritime habitée, construite sur huit îles d\'Helsinki, capitale de la Finlande. Elle est classée sur la liste du patrimoine mondial par l\'UNESCO.', 'Suomenlinna.jpg', 'Suomenlinna', 52),
        // prettier-ignore
        p('Q738015', 'Cathédrale luthérienne d\'Helsinki', 'church', ['monuments', 'history'], 60.17042, 24.95244, 3, 'La cathédrale d\'Helsinki (Helsingin tuomiokirkko en finnois et Helsingfors domkyrka en suédois) est une cathédrale de l\'Église évangélique-luthérienne de Finlande située au centre d\'Helsinki, la capitale finlandaise.', 'Helsinki July 2013-27a.jpg', 'Cathédrale luthérienne d\'Helsinki', 49),
        // prettier-ignore
        p('Q332219', 'Stade olympique d\'Helsinki', 'monument', ['sport', 'monuments'], 60.18694, 24.92722, 3, 'Le stade olympique d\'Helsinki (en finnois et en suédois : Olympiastadion) situé dans le quartier de Töölö, à environ 2 km du centre-ville d\'Helsinki est le plus grand stade en Finlande. C\'est le stade principal des Jeux olympiques d\'été de 1952.', 'Olympiastadion 2 2020-08-12.jpg', 'Stade olympique d\'Helsinki', 42),
        // prettier-ignore
        p('Q754507', 'Musée d\'Art Ateneum', 'museum', ['museums', 'art'], 60.17, 24.94417, 3, 'Le musée d\'Art Ateneum (finnois : Ateneumin taidemuseo) est un des principaux musées d\'art de Finlande, situé au centre de Helsinki sur la place de la Gare centrale. Il conserve la plus grande collection d\'art classique de Finlande.', 'Ateneumin taidemuseo, Helsinki.jpg', 'Musée d\'Art Ateneum', 31),
        // prettier-ignore
        p('Q1418136', 'Musée national de Finlande', 'museum', ['museums', 'history'], 60.175, 24.93194, 2, 'Le musée national de Finlande (en finnois : Kansallismuseo, en suédois : Nationalmuseum) est un musée présentant l\'histoire et la culture de la Finlande, des temps préhistoriques à nos jours en exposant des objets et en mettant en perspective l\'histoire…', 'Kansallismuseo Helsinki.jpg', 'Musée national de Finlande', 29),
        // prettier-ignore
        p('Q1329554', 'Place du Sénat', 'monument', ['monuments', 'history', 'photo'], 60.16944, 24.9525, 2, 'La place du Sénat (en finnois Senaatintori, en suédois Senatstorget) est une place carrée au centre d\'Helsinki, en Finlande. Elle présente la particularité de réunir les fonctions politique, religieuse, scientifique et commerciale.', null, 'Place du Sénat (Helsinki)', 50),
        // prettier-ignore
        p('Q1132809', 'Église Temppeliaukio d\'Helsinki', 'church', ['monuments', 'history'], 60.17306, 24.92528, 2, 'L’église Temppeliaukio (finnois : Temppeliaukion kirkko), située à l\'est du Cimetière de Hietaniemi, est une église moderne en pierre et béton armé, située dans le quartier Etu-Töölö d\'Helsinki, la capitale finlandaise.', 'Temppeliaukio Church.jpg', 'Église Temppeliaukio d\'Helsinki', 27),
        // prettier-ignore
        p('Q1355001', 'Cathédrale Ouspenski', 'church', ['monuments', 'history'], 60.1685, 24.9602, 2, 'La cathédrale de la Dormition, cathédrale de l\'Assomption, cathédrale Ouspensky ou cathédrale Ouspenski, est la cathédrale du diocèse orthodoxe de la capitale finlandaise Helsinki au sein de l\'Église orthodoxe de Finlande.', 'Uspenski Cathedral Helsinki.jpg', 'Cathédrale Ouspenski', 26),
        // prettier-ignore
        p('Q1633361', 'Kiasma', 'museum', ['museums', 'art'], 60.17167, 24.93694, 2, 'Le musée d\'art contemporain Kiasma (en finnois : Nykytaiteen museo Kiasma) est un musée d\'art contemporain situé dans le quartier de Kluuvi d\'Helsinki, Finlande.', 'Kiasma 2.jpg', 'Kiasma', 25),
        // prettier-ignore
        p('Q108560166', 'Théâtre national de Finlande', 'monument', ['localCulture', 'monuments'], 60.1809, 24.94449, 2, 'Le Théâtre national de Finlande (en finnois : Suomen Kansallisteatteri), créé en 1872, est situé sur la place de la Gare d\'Helsinki. C\'est le plus ancien théâtre en langue finnoise.', 'Teatro Nacional de Finlandia, Helsinki, Finlandia, 2012-08-14, DD 02.JPG', 'Théâtre national de Finlande', 25),
        // prettier-ignore
        p('Q31204', 'Cathédrale Saint-Henri d\'Helsinki', 'church', ['monuments', 'history'], 60.15917, 24.95417, 2, 'Cette cathédrale Saint-Henri (en finnois : Pyhän Henrikin katedraali) est la cathédrale catholique d\'Helsinki en Finlande. Située dans le quartier d\'Ullanlinna, elle est dédiée à saint Henri, évêque d\'Uppsala.', 'Saint Henry\'s Cathedral (Helsinki) - DSC04328.JPG', 'Cathédrale Saint-Henri d\'Helsinki', 22),
        // prettier-ignore
        p('Q608346', 'Palais présidentiel', 'monument', ['monuments', 'history', 'photo'], 60.16833, 24.95625, 2, 'Le palais présidentiel d\'Helsinki (en finnois : Presidentinlinna, en suédois : Presidentens slott), est l\'une des résidences officielles du président de la République de Finlande, située à Helsinki.', 'The Presidential Palace, Helsinki, Finland 01.jpg', 'Palais présidentiel (Helsinki)', 22),
        // prettier-ignore
        p('Q2972543', 'Cimetière de Hietaniemi', 'monument', ['monuments', 'history', 'photo'], 60.1694, 24.91778, 2, 'Le cimetière de Hietaniemi (en finnois : Hietaniemen hautausmaa, en suédois : Sandudds begravningsplats) est situé principalement dans la pésinsule de Hietaniemi dans la section de Lapinlahti sauf sa partie septentrionale qui est située dans Etu-Töölö à…', 'Hietaniemen hautausmaa ilmasta.jpg', 'Cimetière de Hietaniemi', 21),
        // prettier-ignore
        p('Q1635596', 'Linnanmäki', 'themePark', ['funParks', 'family'], 60.18833, 24.94028, 2, 'Linnanmäki est un parc d\'attractions situé dans le quartier d\'Alppiharju à Helsinki, en Finlande.', 'Logo Linnanmäki.png', 'Linnanmäki', 21),
        // prettier-ignore
        p('Q1418002', 'Opéra national de Finlande', 'monument', ['localCulture', 'monuments'], 60.18167, 24.92972, 2, 'L\'Opéra national de Finlande (en finnois : Suomen kansallisooppera, en suédois : Finlands nationalopera), situé dans le quartier de Taka-Töölö à Helsinki, au bord de la baie de Töölö est le principal opéra de Finlande.', 'Kansallisooppera ilmasta.JPG', 'Opéra national de Finlande', 20),
        // prettier-ignore
        p('Q1418116', 'Musée de l\'architecture finlandaise', 'museum', ['museums', 'history'], 60.16317, 24.9475, 2, 'Le Musée de l\'architecture finlandaise (en finnois : Suomen rakennustaiteen museo) est un musée d\'Helsinki consacré à l\'architecture.', 'Kasarmikatu 24 Helsinki.jpg', 'Musée de l\'architecture finlandaise', 17),
        // prettier-ignore
        p('Q2981697', 'Église du Kallio', 'church', ['monuments', 'history'], 60.18423, 24.94933, 2, 'L’église du Kallio (en finnois : Kallion kirkko) est une église en granit gris construite de 1908 à 1912 dans le quartier du Kallio à Helsinki.', 'Kallio church, Helsinki 2004-06.jpg', 'Église du Kallio', 17),
        // prettier-ignore
        p('Q926046', 'Théâtre suédois', 'monument', ['localCulture', 'monuments'], 60.16738, 24.9437, 2, 'Le Théâtre suédois (en suédois : Svenska Teatern, en finnois : Ruotsalainen Teatteri), est un théâtre de langue suédoise situé sur Erottaja et Pohjoisesplanadi à Helsinki en Finlande.', 'Svenska Teatern.jpg', 'Théâtre suédois', 16),
        // prettier-ignore
        p('Q220045', 'Parc zoologique de Korkeasaari', 'zoo', ['funParks', 'family', 'nature'], 60.17453, 24.98434, 2, 'Le parc zoologique de Korkeasaari (finnois : Korkeasaaren eläintarha) est un parc zoologique situé dans l\'île de Korkeasaari à Helsinki en Finlande.', 'Observation Tower Helsinki Zoo.jpg', 'Parc zoologique de Korkeasaari', 15),
        // prettier-ignore
        p('Q1698940', 'Église Saint-Jean d\'Helsinki', 'church', ['monuments', 'history'], 60.16181, 24.94472, 2, 'L\'église Saint-Jean (finnois: Johanneksenkirkko, suédois: Johanneskyrkan) à Helsinki, Finlande est une église luthérienne dessinée par l\'architecte suédois Adolf Melander dans un style néogothique.', 'Johanneksenkirkko (Helsinki) St. John\'s Church (Helsinki) 01.jpg', 'Église Saint-Jean d\'Helsinki', 15),
        // prettier-ignore
        p('Q1393952', 'Musée Sinebrychoff', 'museum', ['museums', 'art'], 60.1625, 24.9325, 2, 'Le musée Sinebrychoff (en finnois : Sinebrychoffin taidemuseo) est situé sur Bulevardi dans le quartier Punavuori à Helsinki. C\'est le seul musée contemporain exposant de l\'art européen ancien. Il est l\'une des composantes de la Galerie nationale de Finlande.', 'Sinebrychoffin taidemuseo.jpg', 'Musée Sinebrychoff', 14),
        // prettier-ignore
        p('Q7797830', 'Statue des Trois Forgerons', 'monument', ['monuments', 'history', 'photo'], 60.16868, 24.9411, 2, 'La Statue des Trois Forgerons (en finnois : Kolmen sepän patsas) ou les trois forgerons (en finnois : Kolme seppää) est une statue érigée dans le quartier de Kluuvi au centre-ville d\'Helsinki en Finlande.', 'Kolmen sepän patsas.JPG', 'Statue des Trois Forgerons', 14),
        // prettier-ignore
        p('Q1530985', 'Théâtre d\'Alexandre', 'monument', ['localCulture', 'monuments'], 60.16333, 24.93306, 2, 'Le théâtre d\'Alexandre (en finnois : Aleksanterin teatteri, en suédois : Alexandersteatern) est un théâtre construit en 1876 dans le quartier de Kamppi à Helsinki en Finlande.', 'Alexander Theater.JPG', 'Théâtre d\'Alexandre', 14),
        // prettier-ignore
        p('Q283140', 'Musée de la Guerre', 'museum', ['museums', 'history'], 60.1459, 24.9893, 2, 'Le musée de la Guerre (en finnois : Sotamuseo) est un musée, situé dans le quartier de Kruununhaka, à Helsinki, en Finlande, dédié aux forces armées finlandaises et à l\'histoire militaire de la Finlande.', 'Maneesi2013.JPG', 'Musée de la Guerre (Helsinki)', 13),
        // prettier-ignore
        p('Q3129969', 'Palais du Conseil d\'État', 'monument', ['monuments', 'history', 'photo'], 60.1694, 24.95444, 2, 'Le Palais du gouvernement (finnois : Valtioneuvoston linna, suédois : Statsrådsborgen) situé place du Sénat à Helsinki, est le bâtiment hébergeant le gouvernement finlandais.', 'Valtioneuvoston linna 2.jpg', 'Palais du Conseil d\'État', 13),
        // prettier-ignore
        p('Q644390', 'Grand magasin Stockmann', 'shopping', ['shopping'], 60.16833, 24.94222, 2, 'Le Grand magasin Stockmann (en finnois : Stockmannin Helsingin keskustan tavaratalo) est situé dans la zone délimitée par Mannerheimintie, Aleksanterinkatu, Keskuskatu et Pohjoisesplanadi, dans le quartier Kluuvi d\'Helsinki, en Finlande.', 'Stockmann, Helsinki 2013.jpg', 'Grand magasin Stockmann', 12),
        // prettier-ignore
        p('Q4349514', 'Musée d\'Art moderne d\'Espoo', 'museum', ['museums', 'art'], 60.17861, 24.79417, 2, 'Le Musée d\'art moderne d\'Espoo (finnois : Espoon modernin taiteen museo, sigle Emma) est un musée d\'art moderne situé à Espoo en Finlande.', 'EMMA from outside.jpg', 'Musée d\'Art moderne d\'Espoo', 11),
        // prettier-ignore
        p('Q2031357', 'Musée municipal d’Helsinki', 'museum', ['museums', 'history'], 60.16869, 24.95197, 2, 'Le musée municipal d’Helsinki (en finnois : Helsingin kaupunginmuseo) est un musée d\'histoire situé à Helsinki. Le musée présente l\'histoire de la ville d’Helsinki.', 'Sofiankatu 4 Helsinki.jpg', 'Musée municipal d’Helsinki', 11),
        // prettier-ignore
        p('Q3041034', 'Parc central d\'Helsinki', 'park', ['nature', 'family'], 60.22306, 24.91917, 2, 'Le parc central d\'Helsinki (en finnois : Helsingin keskuspuisto, en suédois : Helsingfors centralpark) est le plus grand parc de la ville d’Helsinki. Le Parc a une superficie d\'environ 700 hectares.', 'Keskuspuisto.jpg', 'Parc central d\'Helsinki', 11),
        // prettier-ignore
        p('Q3130332', 'Place de la gare centrale d\'Helsinki', 'monument', ['monuments', 'history', 'photo'], 60.17111, 24.94389, 2, 'La place de la gare centrale d\'Helsinki (en finnois : Rautatientori, en suédois : Järnvägstorget) est une place située au centre d\'Helsinki, à côté de la gare centrale d\'Helsinki.', null, 'Place de la gare centrale d\'Helsinki', 11),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('warsaw');
    return {
      city: {
        key: 'warsaw',
        name: 'Varsovie',
        aliases: ['varsovie', 'warsaw', 'warszawa'],
        center: { latitude: 52.2323, longitude: 21.0084 },
        heart: { latitude: 52.24972, longitude: 21.01222 },
        timezone: 'Europe/Warsaw',
      },
      places: [
        // prettier-ignore
        p('Q179693', 'Stade national de Varsovie', 'monument', ['sport', 'monuments'], 52.23944, 21.04556, 3, 'Le stade national de Varsovie (en polonais : Stadion Narodowy), connu également sous le nom de PGE Narodowy pour des raisons de parrainage, est le plus grand stade polonais multi-usages.', 'SNVarsovieLogo.png', 'Stade national de Varsovie', 51),
        // prettier-ignore
        p('Q167566', 'Palais de la culture et de la science', 'monument', ['monuments', 'history', 'photo'], 52.23167, 21.00639, 3, 'À Varsovie, le Palais de la culture et de la science (en polonais : Pałac Kultury i Nauki, abrégé en PKiN) est un gratte-ciel stalinien édifié dans le Śródmieście entre 1952 et 1955.', 'Warszawa Pałac Kultury i Nauki 2009.jpg', 'Palais de la culture et de la science (Varsovie)', 49),
        // prettier-ignore
        p('Q756098', 'Palais royal de Varsovie', 'monument', ['monuments', 'history', 'photo'], 52.24778, 21.01417, 3, 'Le palais royal de Varsovie (en polonais : Zamek Królewski w Warszawie) était la résidence officielle des rois de Pologne à Varsovie. Détruit en 1944, il a été reconstruit pendant les années 1970.', 'Warsaw Royal Castle01.jpg', 'Palais royal de Varsovie', 40),
        // prettier-ignore
        p('Q1139084', 'Vieille Ville', 'neighborhood', ['photo', 'shopping'], 52.24972, 21.01222, 3, 'La Vieille Ville (polonais : Stare Miasto) est le plus vieux quartier historique de Varsovie dont il est le centre historique. Il est limité par les rues : Wybrzeże Gdańskie, Grodzka, Mostowa et Podwale.', 'Plac Zamkowy w Warszawie widziany z wieży kościoła św. Anny.JPG', 'Vieille Ville (Varsovie)', 75),
        // prettier-ignore
        p('Q153306', 'Musée national de Varsovie', 'museum', ['museums', 'history'], 52.23167, 21.02472, 3, 'Le musée national de Varsovie (en polonais : Muzeum Narodowe w Warszawie), abrégé officiellement MNW, est un musée national à Varsovie, l\'un des plus grands musées en Pologne et le plus grand dans la capitale.', 'Facade NMW 04.jpg', 'Musée national de Varsovie', 35),
        // prettier-ignore
        p('Q958585', 'Colonne de Sigismond', 'monument', ['monuments', 'history', 'photo'], 52.24725, 21.01339, 2, 'La colonne de Sigismund (en polonais: Kolumna Zygmunta), est un monument de Varsovie, situé sur la Plac Zamkowy (place du palais royal), dans la vieille ville.', 'Kolumna Zygmunta III Wazy 2020.jpg', 'Colonne de Sigismond (Varsovie)', 27),
        // prettier-ignore
        p('Q429069', 'Musée de l\'Histoire des Juifs polonais', 'museum', ['museums', 'history'], 52.24944, 20.99306, 2, 'Le musée de l\'Histoire des Juifs polonais (en polonais : Muzeum Historii Żydów Polskich) est construit sur le site symbolique du ghetto de Varsovie. La première pierre du bâtiment en pierre et verre a été posée en 2007.', 'Muzeum Historii Żydów Polskich.png', 'Musée de l\'Histoire des Juifs polonais', 26),
        // prettier-ignore
        p('Q345276', 'Palais Łazienki', 'monument', ['monuments', 'history', 'photo'], 52.21512, 21.03582, 2, 'Le palais Łazienki (polonais : Pałac Łazienkowski, ou Pałac na Wyspie, ou Pałac na Wodzie) est un palais situé à Varsovie en Pologne, plus précisément dans le parc Łazienki (arrondissement de Śródmieście).', 'Warszawa - Pałac Łazienkowski (13).jpg', 'Palais Łazienki', 26),
        // prettier-ignore
        p('Q608932', 'Palais Koniecpolski', 'monument', ['monuments', 'history', 'photo'], 52.24278, 21.01583, 2, 'Le palais présidentiel de Varsovie (en polonais : Pałac Prezydencki w Warszawie), situé rue du Faubourg-de-Cracovie dans le centre-ville de Varsovie, est le siège et la résidence officielle du président de la république de Pologne depuis 1994.', 'Warszawa Pałac Prezydencki 2011.jpg', 'Palais Koniecpolski', 24),
        // prettier-ignore
        p('Q28320872', 'Varso Tower', 'monument', ['monuments', 'history', 'photo'], 52.22863, 20.99918, 2, 'La Varso Tower est un gratte-ciel à Varsovie, le plus haut de l\'Union européenne, avec 310 m de hauteur. La tour est dessinée par le cabinet Foster and Partners et construite par l\'entreprise HB Reavis.', '09-05-2022 Warszawa Varso od strony Śródmieścia.jpg', 'Varso Tower', 24),
        // prettier-ignore
        p('Q645474', 'Palais du Belvédère', 'viewpoint', ['viewpoints', 'photo'], 52.21306, 21.02778, 2, 'Le palais du Belvédère est un palais de style néoclassique, situé à Varsovie, la capitale de la Pologne, à quelques kilomètres au sud du Palais royal.', 'Belweder (2).JPG', 'Palais du Belvédère (Varsovie)', 23),
        // prettier-ignore
        p('Q1393493', 'Palais de Saxe', 'monument', ['monuments', 'history', 'photo'], 52.24111, 21.01139, 2, 'Le palais de Saxe était l\'un des bâtiments les plus emblématiques du Varsovie de l\'avant-guerre, situé sur la place Piłsudski. Il a été détruit en 1944, le seul vestige restant étant la tombe du Soldat inconnu. Sa reconstruction est prévue pour 2030.', 'Obel2.jpg', 'Palais de Saxe', 22),
        // prettier-ignore
        p('Q1049868', 'Warsaw Trade Tower', 'monument', ['monuments', 'history', 'photo'], 52.23556, 20.98306, 2, 'Le Warsaw Trade Tower est un gratte-ciel situé à Varsovie en Pologne. Il abrite le siège polonais de l\'assureur français Axa. Les architectes sont l\'agence américaine RTKL et l\'agence polonaise Hermanowicz.', 'Warszawa foto br8.jpg', 'Warsaw Trade Tower', 22),
        // prettier-ignore
        p('Q168886', 'Cimetière de Powązki', 'monument', ['monuments', 'history', 'photo'], 52.2508, 20.9706, 2, 'Le cimetière de Powązki (en polonais : Cmentarz Powązkowski, dit Stare Powązki, ‘Vieux Powązki‘) est un cimetière à Varsovie, situé au 14 rue Powązkowska.', 'Brama św. Honoraty Cmentarz Powązkowski w Warszawie 2019.jpg', 'Cimetière de Powązki', 21),
        // prettier-ignore
        p('Q429007', 'Monument aux héros du ghetto', 'monument', ['monuments', 'history', 'photo'], 52.24972, 20.99389, 2, 'Le monument aux héros du ghetto, également appelé en français mais de façon imprécise mémorial du ghetto de Varsovie, est un monument du centre-ville de Varsovie, la capitale polonaise.', 'Monument to the Ghetto Heroes, Warsaw.JPG', 'Monument aux héros du ghetto', 21),
        // prettier-ignore
        p('Q1440735', 'Église Sainte-Croix de Varsovie', 'church', ['monuments', 'history'], 52.23861, 21.01667, 2, 'L\'église Sainte-Croix (en polonais : kościół Świętego Krzyża) est une église catholique dans le centre (Śródmieście ) de Varsovie.', 'Church of Holy Cross in Warsaw.PNG', 'Église Sainte-Croix de Varsovie', 21),
        // prettier-ignore
        p('Q574328', 'Musée de l\'Insurrection de Varsovie', 'museum', ['museums', 'history'], 52.23222, 20.98083, 2, 'Le musée de l’Insurrection de Varsovie (en polonais Muzeum Powstania Warszawskiego) est un musée consacré à l’insurrection de Varsovie de 1944.', 'Musée de l\'Insurrection de Varsovie.svg', 'Musée de l\'Insurrection de Varsovie', 20),
        // prettier-ignore
        p('Q1756534', 'Château d\'Ujazdów', 'monument', ['monuments', 'history', 'photo'], 52.21944, 21.03083, 2, 'Le château d\'Ujazdów (en polonais : Zamek Ujazdowski) est un édifice historique situé à Varsovie, capitale de la Pologne.', 'Zamek Ujazdowski w Warszawie 2021.jpg', 'Château d\'Ujazdów', 19),
        // prettier-ignore
        p('Q3692546', 'Musée Frédéric-Chopin', 'museum', ['museums', 'history'], 52.23665, 21.02296, 2, 'Le musée Frédéric-Chopin (en polonais : Muzeum Fryderyka Chopina) ou simplement le musée Chopin est un musée biographique situé à Varsovie. Créé en 1954, il est consacré au compositeur et pianiste romantique Frédéric Chopin.', 'Chopin Museum in Warsaw 03.JPG', 'Musée Frédéric-Chopin', 19),
        // prettier-ignore
        p('Q156555', 'Palais Staszic', 'monument', ['monuments', 'history', 'photo'], 52.2375, 21.01806, 2, 'Le palais Staszic (en polonais : Pałac Staszica, IPA : [pawat͡s staʂit͡sa]) est un édifice situé au 72 rue Nowy Świat, dans l\'arrondissement de Śródmieście à Varsovie. C\'est le siège de l\'Académie polonaise des sciences.', 'Staszic Palace (22226p).jpg', 'Palais Staszic', 19),
        // prettier-ignore
        p('Q1095476', 'Palais de Kazimierz', 'monument', ['monuments', 'history', 'photo'], 52.24056, 21.02028, 2, 'Le palais de Kazimierz (en polonais : Pałac Kazimierzowski) est un édifice historique situé à Varsovie en Pologne. Construit à l\'origine au XVIIe siècle, il est reconstruit entre 1945 et 1954.', 'Kazimierz Palace.JPG', 'Palais de Kazimierz', 18),
        // prettier-ignore
        p('Q497026', 'Cathédrale Saint-Florian de Varsovie', 'church', ['monuments', 'history'], 52.25167, 21.0306, 2, 'La cathédrale Saint-Florian ou plus précisément cathédrale Saint-Michel-Archange-et-Saint-Florian est l’église cathédrale du diocèse de Varsovie-Praga, située Ulica Floriańska (n° 3), dans l\'arrondissement Praga-Północ de Varsovie.', 'Bazylika katedralna św. Michała Archanioła i św. Floriana Męczennika w Warszawie 2022.jpg', 'Cathédrale Saint-Florian de Varsovie', 17),
        // prettier-ignore
        p('Q693608', 'Musée de l\'Armée polonaise', 'museum', ['museums', 'history'], 52.2323, 21.02567, 2, 'Le musée de l\'Armée polonaise de Varsovie (en polonais Muzeum Wojska Polskiego w Warszawie) est un musée consacré à l\'histoire militaire de la Pologne.', 'Zbroje husarskie.JPG', 'Musée de l\'Armée polonaise', 17),
        // prettier-ignore
        p('Q220261', 'Parc zoologique de Varsovie', 'zoo', ['funParks', 'family', 'nature'], 52.25778, 21.02222, 2, 'Le jardin zoologique de Varsovie (polonais : Ogród Zoologiczny w Warszawie) est le zoo de la ville de Varsovie en Pologne. Il héberge près de 4000 animaux issus de 530 espèces différentes.', 'ZOO-logoWarsaw.JPG', 'Parc zoologique de Varsovie', 16),
        // prettier-ignore
        p('Q206212', 'Citadelle de Varsovie', 'museum', ['museums', 'history'], 52.265, 21, 2, 'La citadelle de Varsovie est la première partie (chronologiquement) de la forteresse de Varsovie, l\'un des complexes d\'architecture défensive les plus imposants et les mieux conservés en Pologne.', 'Warszawa Cytadela (dron2).jpg', 'Citadelle de Varsovie', 14),
        // prettier-ignore
        p('Q1956218', 'Musée d\'Art moderne de Varsovie', 'museum', ['museums', 'art'], 52.23319, 21.00883, 2, 'Le Musée d’Art moderne de Varsovie (ou MSN pour Muzeum Sztuki Nowoczesnej) est créé en 2005 et ouvre en 2008.', 'Museum of Modern Art in Warsaw logo.svg', 'Musée d\'Art moderne de Varsovie', 14),
        // prettier-ignore
        p('Q2915221', 'Synagogue Nożyk', 'church', ['monuments', 'history'], 52.23611, 21.00111, 2, 'La synagogue Nożyk (en polonais : Synagoga Nożyków) de Varsovie, située 6, rue Twarda, est la seule synagogue de Pologne actuellement en activité qui ait survécu à la Seconde Guerre mondiale.', 'Synagoga Nożyków w Warszawie 2020.jpg', 'Synagogue Nożyk', 14),
        // prettier-ignore
        p('Q4569133', 'Église de l\'Assomption-de-la-Bienheureuse-Vierge-Marie-et-Saint-Joseph de Varsovie', 'church', ['monuments', 'history'], 52.24333, 21.01556, 2, 'L’église de l’Assomption-de-la-Bienheureuse-Vierge-Marie-et-Saint-Joseph (appelée en polonais Kościół Wizytek) est une église carmelite située Ulica Krakowskie Przedmieście nos 52/54, arrondissement de Śródmieście, à Varsovie en Pologne.', 'Kościół pokarmelicki Warszawa 2016.JPG', 'Église de l\'Assomption-de-la-Bienheureuse-Vierge-Marie-et-Saint-Joseph de Varsovie', 14),
        // prettier-ignore
        p('Q2118294', 'Avenue de Jérusalem', 'neighborhood', ['photo', 'shopping'], 52.23, 21.01167, 2, 'Aleje Jerozolimskie est une avenue de l\'arrondissement de Śródmieście à Varsovie.', 'Aleje Jerozolimskie w Warszawie 2015.JPG', 'Avenue de Jérusalem', 13),
        // prettier-ignore
        p('Q1801296', 'Église de la Visitation-de-la-Bienheureuse-Vierge-Marie de Varsovie', 'church', ['monuments', 'history'], 52.25417, 21.00917, 2, 'L\'église de la Visitation-de-la-Bienheureuse-Vierge-Marie (en polonais Kościół Nawiedzenia Najświętszej Marii Panny) est une église catholique située ulica Przyrynek à Nowe Miasto, arrondissement de Śródmieście, à Varsovie.', 'Kościół Nawiedzenia Najświętszej Marii Panny w Warszawie 2017.jpg', 'Église de la Visitation-de-la-Bienheureuse-Vierge-Marie de Varsovie', 13),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('santorini');
    return {
      city: {
        key: 'santorini',
        name: 'Santorin',
        aliases: ['santorin', 'santorini', 'thira'],
        center: { latitude: 36.388, longitude: 25.4598 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q15819881', 'Cathédrale Saint-Jean-Baptiste de Firá', 'church', ['monuments', 'history'], 36.42053, 25.43081, 2, 'La cathédrale Saint-Jean-Baptiste (grec moderne : Καθεδρικός Ναός Αγίου Ιωάννη του Βαπτιστή), également connue sous le nom de Ntómo (grec moderne : Ντόμο ; italien : Domo), est une église catholique située dans la ville de Firá, sur l\'île de Santorin, en…', 'The Catholic Cathedral (dedicated to St. John the Baptist) situated in the Catholic quarter of Fira, Fira, Santorini island (Thira), Greece.jpg', 'Cathédrale Saint-Jean-Baptiste de Firá', 15),
        // prettier-ignore
        p('Q16895556', 'Musée préhistorique de Théra', 'museum', ['museums', 'history'], 36.4166, 25.4331, 2, 'Le Musée préhistorique de Théra (en grec moderne : Μουσείο Προϊστορικής Θήρας) est situé à Fira, sur l\'île de Santorin, dans les Cyclades, en Grèce. Il est construit sur le site de l\'ancienne église Ypapanti, détruite lors du tremblement de terre de 1956.', 'Prähistorisches Museum Thira 01.jpg', 'Musée préhistorique de Théra', 13),
        // prettier-ignore
        p('Q15104260', 'Profítis Ilías', 'viewpoint', ['viewpoints', 'photo'], 36.37, 25.46444, 2, 'Le Profítis Ilías (grec moderne : Προφήτης Ηλίας, « Prophète Élie ») est une colline de Grèce, point culminant de l\'archipel de Santorin et de son île principale Thíra avec 567 mètres d\'altitude.', 'Emporeio001.jpg', 'Profítis Ilías (Santorin)', 6),
        // prettier-ignore
        p('Q16329594', 'Monastère du Prophète Élie', 'church', ['monuments', 'history'], 36.36852, 25.46347, 2, 'Le monastère du Prophète Élie (en grec moderne : Μονή Προφήτη Ηλία, Moní Profíti Ilía) est un monastère orthodoxe situé sur l\'île de Théra, à Santorin, en Grèce. Il est situé dans la partie sud-est de l\'île, sur le mont Profítis Ilías, à 567 mètres d\'altitude.', 'Προφήτης Ηλίας 2016-08-10 19.32.36.jpg', 'Monastère du Prophète Élie', 5),
        // prettier-ignore
        p('Q25161949', 'Plage Rouge', 'beach', ['beaches', 'water'], 36.34732, 25.39459, 2, 'La plage Rouge est une plage de sable volcanique située sur l\'île de Santorin dans l\'archipel des Cyclades en Grèce. La plage est connue pour son sable rougeâtre, et est réputée pour être une attraction touristique populaire.', 'Red Beach - Panorama - Santorini - Grecia - agosto 2018.jpg', 'Plage Rouge (Santorin)', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('mykonos');
    return {
      city: {
        key: 'mykonos',
        name: 'Mykonos',
        aliases: ['mykonos'],
        center: { latitude: 37.45, longitude: 25.33 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q3556988', 'Musée archéologique de Délos', 'museum', ['museums', 'history'], 37.40083, 25.26917, 2, 'Le Musée archéologique de Délos (en grec moderne : Αρχαιολογικό Μουσείο Δήλου) est un musée installé sur l\'île de Délos, dans le sud de la mer Égée, en Grèce. Le musée est connu pour sa vaste collection de statues découvertes sur le site antique.', 'Exterior del Museu Arqueològic de Delos.JPG', 'Musée archéologique de Délos', 11),
        // prettier-ignore
        p('Q1472325', 'Fteliá', 'monument', ['monuments', 'history', 'photo'], 37.461, 25.37542, 2, 'Fteliá (en grec moderne : Φτελιά) est un site archéologique situé sur une plage de l\'île de Mykonos, en Grèce.', 'Ftelia Bay, Mykonos, 060363.jpg', 'Fteliá', 7),
        // prettier-ignore
        p('Q3669454', 'Église de la Panagía Paraportianí', 'church', ['monuments', 'history'], 37.4471, 25.3257, 2, 'L\'église de la Panagía Paraportianí (en grec moderne : Εκκλησία της Παναγίας της Παραπορτιανής, « Notre-Dame de la porte latérale ») est une église chrétienne orthodoxe du XVe siècle, de style byzantin-cycladique, située à Mykonos (ville), dans l\'archipel…', 'Mykonos Panagias Paraportiani.jpg', 'Église de la Panagía Paraportianí', 7),
        // prettier-ignore
        p('Q4785417', 'Musée archéologique de Mykonos', 'museum', ['museums', 'history'], 37.45, 25.32972, 2, 'Le musée archéologique de Mykonos est un musée situé sur l\'île de Mykonos, en Grèce. Ses collections comprennent des pièces datant de la période préhistorique à la période hellénistique.', 'Entrance to AM of Mykonos, 143546.jpg', 'Musée archéologique de Mykonos', 6),
        // prettier-ignore
        p('Q12882680', 'Monastère de la Panagía Tourlianí', 'church', ['monuments', 'history'], 37.4475, 25.39194, 2, 'Le monastère de la Panagía Tourlianí (grec moderne : Μοναστήρι Παναγίας Τουρλιανής) est un monastère orthodoxe situé sur l\'île de Mýkonos, en Grèce. Il est situé au centre du village d\'Áno Merá, dans la partie centrale de l\'île.', 'Monastery of Panagia Tourliani 10.jpg', 'Monastère de la Panagía Tourlianí', 5),
        // prettier-ignore
        p('Q15178241', 'Musée maritime de la mer Égée', 'museum', ['museums', 'history'], 37.4453, 25.3284, 2, 'Le musée maritime égéen est un musée maritime situé à Mykonos, en Grèce. Le fondateur et président du musée, George M. Drakopoulos, a reçu l\'Athens Academy Award et le World Ship Trust\'s Award for Individual Achievement pour la fondation du musée.', 'Mykonos Bougainvillée.JPG', 'Musée maritime de la mer Égée', 5),
        // prettier-ignore
        p('Q27663946', 'Temple d\'Artémis', 'monument', ['monuments', 'history', 'photo'], 37.40083, 25.26639, 2, 'Le temple d\'Artémis ou Artémision est un temple grec antique, dédié à Artémis, situé à Délos.', 'Temple Artemis Delos 0502236.jpg', 'Temple d\'Artémis (Délos)', 4),
        // prettier-ignore
        p('Q27663912', 'Temple d\'Isis', 'monument', ['monuments', 'history', 'photo'], 37.3975, 25.27083, 2, 'Le temple d\'Isis est un ancien temple dédié à Isis sur l\'île de Délos en Grèce.', 'Delos Isistempel 01.jpg', 'Temple d\'Isis (Délos)', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('ibiza');
    return {
      city: {
        key: 'ibiza',
        name: 'Ibiza',
        aliases: ['ibiza', 'eivissa'],
        center: { latitude: 38.98, longitude: 1.43 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q2942557', 'Cathédrale d\'Ibiza', 'church', ['monuments', 'history'], 38.90667, 1.43667, 2, 'La cathédrale de la Vierge des Neiges est le principal édifice catholique de la ville d\'Ibiza et le siège du diocèse d\'Ibiza.', '20230717 164928 Cathedral in Eivissa (Ibiza).jpg', 'Cathédrale d\'Ibiza', 15),
        // prettier-ignore
        p('Q2274441', 'Parc naturel de Ses Salines', 'park', ['nature', 'family'], 38.80756, 1.41687, 2, 'Le parc naturel de Ses Salines d\'Ibiza et de Formentera (en catalan Parc natural de ses Salines) est un espace naturel protégé des Îles Baléares en Espagne. Il comporte une partie terrestre sur les deux îles et une partie marine.', 'Ibiza ses salines2327.jpg', 'Parc naturel de Ses Salines', 10),
        // prettier-ignore
        p('Q1822057', 'Site archéologique de Sa Caleta', 'monument', ['monuments', 'history', 'photo'], 38.86778, 1.32972, 2, 'Le site archéologique de Sa Caleta désigne des vestiges situés sur un promontoire rocheux à Sa Caleta, à environ dix kilomètres à l\'ouest de la ville d\'Ibiza, dans les îles Baléares, en Espagne. Les Phéniciens ont établi une colonie vers environ 650 av.', 'Phoenician Settlement remains, Sa Caleta, Ibiza 28 May 2012 (2).JPG', 'Site archéologique de Sa Caleta', 8),
        // prettier-ignore
        p('Q4890409', 'Sa Caleta', 'beach', ['beaches', 'water'], 38.86889, 1.33472, 2, 'Sa Caleta est une baie et plage de la municipalité de Sant Josep de sa Talaia, dans le sud de l\'ile d\'Ibiza, dans les îles Baléares, en Espagne. Le site archéologique de Sa Caleta y est situé.', 'Cala Sa Caleta.JPG', 'Sa Caleta', 5),
        // prettier-ignore
        p('Q18345859', 'Phare de Punta Moscater', 'monument', ['monuments', 'history', 'photo'], 39.1177, 1.53321, 2, 'Le Phare de Punta Moscater est un phare situé proche de Sant Joan de Labritja sur la côte nord de l\'île d\'Ibiza, dans l\'archipel des Îles Baléares (Espagne).', 'Lighthouse portinatx eivissa 2003 05.jpg', 'Phare de Punta Moscater', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('tenerife');
    return {
      city: {
        key: 'tenerife',
        name: 'Tenerife',
        aliases: ['tenerife'],
        center: { latitude: 28.2686, longitude: -16.6056 },
        timezone: 'Atlantic/Canary',
      },
      places: [
        // prettier-ignore
        p('Q38954', 'Teide', 'monument', ['monuments', 'history', 'photo'], 28.2728, -16.6423, 5, 'Le Teide (en espagnol el Teide) est un stratovolcan situé sur l\'île de Tenerife, dans l\'archipel des îles Canaries, à l\'ouest des côtes de l\'Afrique du Nord.', 'Roque Cinchado und Teide (Zuschnitt).jpg', 'Teide', 103),
        // prettier-ignore
        p('Q34562', 'Cathédrale de La Laguna', 'church', ['monuments', 'history'], 28.489, -16.3164, 3, 'La cathédrale de Notre-Dame des Remèdes (Catedral de Nuestra Señora de los Remedios en espagnol), également connue sous le nom cathédrale de La Laguna (Catedral de La Laguna en espagnol) est la cathédrale catholique de l\'île de Tenerife, avec une belle…', 'La Laguna 2022 - main facade.jpg', 'Cathédrale de La Laguna', 40),
        // prettier-ignore
        p('Q34485', 'Basilique de la Candelaria', 'church', ['monuments', 'history'], 28.35123, -16.3707, 3, 'La Basilique et le Royale Sanctuaire Marial de Notre-Dame de la Candelaria (Basílica y Real Santuario Mariano de Nuestra Señora de la Candelaria en espagnol), également connue sous le nom Basilique de la Candelaria (Basílica de la Candelaria en espagnol)…', 'Basílica de Nuestra Señora de la Candelaria, Candelaria, Tenerife, España, 2012-12-12, DD 02.jpg', 'Basilique de la Candelaria', 32),
        // prettier-ignore
        p('Q1870391', 'Loro Parque', 'zoo', ['funParks', 'family', 'nature'], 28.40838, -16.56424, 2, 'Le Loro Parque (en espagnol le parc perroquet) est un parc zoologique situé dans l\'archipel espagnol des Canaries, sur l\'île de Tenerife, à la périphérie de Puerto de la Cruz.', 'Bâtiments loro parque.jpg', 'Loro Parque', 22),
        // prettier-ignore
        p('Q599116', 'Église Notre-Dame-de-la-Conception de Santa Cruz de Tenerife', 'church', ['monuments', 'history'], 28.46444, -16.24889, 2, 'L’église Notre-Dame-de-la-Conception (espagnol : iglesia de Nuestra Señora de la Concepción) est l\'église principale de la ville de Santa Cruz de Tenerife dans les îles Canaries (Espagne).', 'Iglesia de Nuestra Señora de la Concepción, Santa Cruz de Tenerife, España, 2012-12-15, DD 06.jpg', 'Église Notre-Dame-de-la-Conception de Santa Cruz de Tenerife', 19),
        // prettier-ignore
        p('Q63368', 'Sanctuaire royal du Santísimo Cristo de La Laguna', 'church', ['monuments', 'history'], 28.49361, -16.3125, 2, 'Le sanctuaire royal du Santísimo Cristo de La Laguna est une église de la ville de San Cristóbal de La Laguna à Tenerife dans les îles Canaries (Espagne). L\'église fut construite en 1580 par ordre d\'Alonso Fernández de Lugo (conquérant de l\'île).', 'La Laguna BW 1.JPG', 'Sanctuaire royal du Santísimo Cristo de La Laguna', 18),
        // prettier-ignore
        p('Q1042740', 'Château de San Andrés', 'monument', ['monuments', 'history', 'photo'], 28.50489, -16.1909, 2, 'Le château de San Andrés, en espagnol Castillo de San Andrés, est une ancienne forteresse militaire située dans le village de San Andrés, dans la municipalité de Santa Cruz de Tenerife (Îles Canaries, Espagne).', 'Castillo o Torre de San Andrés.jpg', 'Château de San Andrés', 17),
        // prettier-ignore
        p('Q1451968', 'Musée de la Nature et de l\'Homme', 'museum', ['museums', 'history'], 28.4639, -16.2495, 2, 'Le Musée de la Nature et de l\'Homme (MNH, Museo de la Naturaleza y el Hombre en espagnol), inauguré au milieu des années 1990, est un projet d\'exposition qui appartient à l\'« Organisme autonome des musées et centres du Cabildo de Tenerife », dont le siège…', 'Fachada del Museo de la Naturaleza y el Hombre, Santa Cruz de Tenerife.JPG', 'Musée de la Nature et de l\'Homme', 17),
        // prettier-ignore
        p('Q2013047', 'Observatoire du Teide', 'monument', ['monuments', 'history', 'photo'], 28.3, -16.50972, 2, 'L\'observatoire du Teide (Observatorio del Teide en espagnol) est un observatoire astronomique situé sur le Teide, sur l\'île de Tenerife (îles Canaries), et géré par l\'Institut d\'astrophysique des Canaries.', 'Obs 1.jpg', 'Observatoire du Teide', 15),
        // prettier-ignore
        p('Q2414727', 'Plage de Las Teresitas', 'beach', ['beaches', 'water'], 28.50944, -16.18528, 2, 'La plage de Las Teresitas, en espagnol playa de Las Teresitas, est une plage de la municipalité de Santa Cruz de Tenerife, sur l\'île de Tenerife (îles Canaries, Espagne).', 'Playa de Las Teresitas en Santa Cruz.jpg', 'Plage de Las Teresitas', 15),
        // prettier-ignore
        p('Q1024943', 'Église de la Concepción', 'church', ['monuments', 'history'], 28.49042, -16.32028, 2, 'L\'église Nuestra Señora de la Concepción (Église Notre-Dame de la Concepción) est une église de la ville de San Cristóbal de La Laguna à Tenerife dans les îles Canaries (Espagne). Elle fut la première paroisse créée à Tenerife.', 'Torre de la Concepción. La Laguna, Tenerife. España, Spain.jpg', 'Église de la Concepción (San Cristóbal de La Laguna)', 15),
        // prettier-ignore
        p('Q1843206', 'Siam Park', 'waterPark', ['funParks', 'family', 'water'], 28.07176, -16.72657, 2, 'Siam Park est un parc aquatique situé à Tenerife dans les îles Canaries, en Espagne. Le parc est axé sur un thème d\'inspiration thaïlandaise. Il est la propriété de l\'homme d\'affaires allemand Wolfgang Kiessling.', 'Siam-Park-Logo.jpg', 'Siam Park', 14),
        // prettier-ignore
        p('Q1454573', 'Temple maçonnique de Santa Cruz de Tenerife', 'monument', ['monuments', 'history', 'photo'], 28.46877, -16.25276, 2, 'Le temple maçonnique de Santa Cruz de Tenerife (Templo Masónico de Santa Cruz de Tenerife) est un bâtiment situé dans la ville de Santa Cruz de Tenerife dans les Îles Canaries en Espagne.', 'Santacruzmasontemple03.jpg', 'Temple maçonnique de Santa Cruz de Tenerife', 14),
        // prettier-ignore
        p('Q2073408', 'Château de San Juan Bautista', 'monument', ['monuments', 'history', 'photo'], 28.45542, -16.25239, 2, 'Le château de San Juan Bautista, en espagnol Castillo de San Juan Bautista, aussi appelé Château Noir, est une ancienne forteresse militaire située dans la ville de Santa Cruz de Tenerife (îles Canaries, Espagne).', 'Castillo de San Juan Bautista-Santa Cruz de Tenerife.jpg', 'Château de San Juan Bautista', 13),
        // prettier-ignore
        p('Q1143245', 'Cueva del Viento', 'monument', ['monuments', 'history', 'photo'], 28.34358, -16.69857, 2, 'La cueva del Viento (« grotte du Vent » en français) forme avec la cueva del Sobrado et quelques autres entrées connexes, le plus grand tube volcanique de l’Union européenne et considéré comme le 6e plus grandes cavités dans la lave après les cinq situés à…', 'At Cueva del Viento 2023 023.jpg', 'Cueva del Viento', 12),
        // prettier-ignore
        p('Q1772649', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 28.46701, -16.24733, 2, 'La place d\'Espagne (espagnol : Plaza de España) est la plus grande place des îles Canaries, et est située dans le centre de la ville de Santa Cruz de Tenerife, en Espagne, à quelques mètres au nord de l\'auditorium de Tenerife, et elle est la plaque…', 'Plaza de España(Santa Cruz de Tenerife).jpg', 'Place d\'Espagne (Santa Cruz de Tenerife)', 12),
        // prettier-ignore
        p('Q5757552', 'Château de San Felipe', 'monument', ['monuments', 'history', 'photo'], 28.41417, -16.55833, 2, 'Le château de San Felipe, en espagnol Castillo de San Felipe, est une ancienne forteresse militaire située dans la municipalité de Puerto de la Cruz (Tenerife, îles Canaries, Espagne). Le château est l\'un des quatre anciens forts qui défendaient la ville.', 'Castillo San Felipe, Puerto de la Cruz, Tenerife, España, 2012-12-13, DD 02.jpg', 'Château de San Felipe (Puerto de la Cruz)', 9),
        // prettier-ignore
        p('Q3198233', 'Château de San Miguel', 'monument', ['monuments', 'history', 'photo'], 28.37306, -16.76611, 2, 'Le château de San Miguel, en espagnol Castillo de San Miguel, est une ancienne forteresse militaire située dans le village de Garachico (Tenerife, îles Canaries, Espagne).', 'Gara15.jpg', 'Château de San Miguel (Garachico)', 8),
        // prettier-ignore
        p('Q3393454', 'Monument naturel du Roque de Garachico', 'monument', ['monuments', 'history', 'photo'], 28.3797, -16.7626, 2, 'Le Roque de Garachico est un îlot canarien localisé sur la côte nord de l\'île de Tenerife (Canaries, Espagne), appartenant à la commune de Garachico.', 'Tenerife - Roque Garachico 02.jpg', 'Monument naturel du Roque de Garachico', 8),
        // prettier-ignore
        p('Q2886105', 'Musée archéologique de Puerto de la Cruz', 'museum', ['museums', 'history'], 28.41694, -16.5525, 2, 'Le Musée Archéologique de Puerto de la Cruz (espagnol : Museo Arqueológico de Puerto de la Cruz) est un musée archéologique situé dans la ville de Puerto de la Cruz à Tenerife, dans les Îles Canaries, en Espagne.', 'Archaeological Museum of Puerto de la Cruz 02.jpg', 'Musée archéologique de Puerto de la Cruz', 8),
        // prettier-ignore
        p('Q177566', 'Jardin d\'acclimatation de La Orotava', 'park', ['nature', 'family'], 28.41139, -16.53583, 2, 'Le Jardin d\'acclimatation de La Orotava est un jardin botanique situé à Puerto de la Cruz sur l\'île de Tenerife dans l\'archipel des îles Canaries (Espagne).', 'Botanico 2005.jpg', 'Jardin d\'acclimatation de La Orotava', 7),
        // prettier-ignore
        p('Q6063121', 'Parc naturel de la Corona Forestal', 'park', ['nature', 'family'], 28.25, -16.53333, 2, 'Le parc naturel de la Corona Forestal est un parc naturel situé sur l\'île de Tenerife, dans les Îles Canaries en Espagne.', 'Pinar y Teide.jpg', 'Parc naturel de la Corona Forestal', 7),
        // prettier-ignore
        p('Q4729518', 'Église de Tous-les-Saints de Puerto de la Cruz', 'church', ['monuments', 'history'], 28.40944, -16.54833, 2, 'L’église de Tous-les-Saints (en espagnol : Iglesia Anglicana de Todos los Santos) est une église anglicane située dans la ville de Puerto de la Cruz sur l\'île de Tenerife (îles Canaries, Espagne).', 'Puerto IglesiaInglesa 01.jpg', 'Église de Tous-les-Saints de Puerto de la Cruz', 6),
        // prettier-ignore
        p('Q15809316', 'Phare de Punta Abona', 'monument', ['monuments', 'history', 'photo'], 28.14806, -16.42694, 2, 'Le phare de Punta Abona est un phare situé sur la côte sud-est, dans la commune d\'Arico et à l\'extrémité de Punta Abona, sur l\'île de la Tenerife, dans les Îles Canaries (Espagne).', 'Faro de punta abona 2018.JPG', 'Phare de Punta Abona', 5),
        // prettier-ignore
        p('Q3739807', 'Phare de Punta del Hidalgo', 'monument', ['monuments', 'history', 'photo'], 28.57637, -16.32878, 2, 'Le phare de Punta del Hidalgo est un phare situé sur la commune de San Cristóbal de La Laguna à l\'extrémité de Punta del Hidalgo, sur l\'île de la Tenerife, dans les Îles Canaries (Espagne).', 'PuntaHidalgo Lighthouse.jpg', 'Phare de Punta del Hidalgo', 5),
        // prettier-ignore
        p('Q4891034', 'Théâtre Guimerá', 'monument', ['localCulture', 'monuments'], 28.46591, -16.2505, 2, 'Le théâtre Guimerá est un situé dans la ville de Santa Cruz de Tenerife à Tenerife (îles Canaries). Consacré, entre autres fonctions, aux représentations théâtrales, il est le théâtre le plus ancien des Canaries, inauguré en 1851.', 'Teatro Guimera.jpg', 'Théâtre Guimerá', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('gran-canaria');
    return {
      city: {
        key: 'gran-canaria',
        name: 'Grande Canarie',
        aliases: ['grande canarie', 'gran canaria', 'las palmas'],
        center: { latitude: 27.9667, longitude: -15.6 },
        timezone: 'Atlantic/Canary',
      },
      places: [
        // prettier-ignore
        p('Q1385934', 'Cathédrale des Canaries', 'church', ['monuments', 'history'], 28.1007, -15.41516, 2, 'La cathédrale des Canaries ou cathédrale Sainte-Anne (en espagnol : catedral de Canarias ou catedral de Santa Ana) est une cathédrale catholique située dans la ville de Las Palmas de Gran Canaria sur la plaza Santa Ana, dans la communauté autonome des Îles…', 'Catedral Santa Ana.jpg', 'Cathédrale des Canaries', 20),
        // prettier-ignore
        p('Q368857', 'Monument naturel de la Caldeira de Bandama', 'monument', ['monuments', 'history', 'photo'], 28.0292, -15.4578, 2, 'Le monument naturel de la Caldeira de Bandama est une aire protégée de type monument naturel classée site d\'importance communautaire, créée en 1987 dans les îles Canaries (Espagne).', 'Caldera de Bandama 01.jpg', 'Monument naturel de la Caldeira de Bandama', 12),
        // prettier-ignore
        p('Q1303386', 'Jardín Botánico Canario Viera y Clavijo', 'park', ['nature', 'family'], 28.06361, -15.46333, 2, 'Le Jardín Botánico Canario Viera y Clavijo, également connu sous le nom de Jardín Canario, est un jardin botanique situé sur l’île espagnole de Grande Canarie.', 'Jardín canario 12.JPG', 'Jardín Botánico Canario Viera y Clavijo', 11),
        // prettier-ignore
        p('Q128508347', 'Monument naturel du ravin de Guayadeque', 'monument', ['monuments', 'history', 'photo'], 27.9327, -15.4857, 2, 'Le monument naturel du ravin de Guayadeque est une aire protégée de type monument naturel classée site d\'importance communautaire, créée en 1991 dans les îles Canaries (Espagne).', 'Barrango Guayadeque hacia el mar.JPG', 'Monument naturel du ravin de Guayadeque', 11),
        // prettier-ignore
        p('Q3426178', 'Plage de Las Canteras', 'beach', ['beaches', 'water'], 28.14, -15.43611, 2, 'La plage de Las Canteras est la plage urbaine principale de la ville de Las Palmas de Grande Canarie. Fréquentée toute l\'année, elle est la plage préférée de la plupart des habitants de la ville et des touristes.', 'Canteras 5335 Pan (46886275114).jpg', 'Plage de Las Canteras', 10),
        // prettier-ignore
        p('Q910282', 'Palmitos Park', 'zoo', ['funParks', 'family', 'nature'], 27.83528, -15.61611, 2, 'Palmitos Park est un jardin botanique et parc zoologique espagnol situé dans l\'archipel des Canaries, sur l\'île de Grande Canarie.', 'Palmitos Park-entrance.jpg', 'Palmitos Park', 9),
        // prettier-ignore
        p('Q3739792', 'Phare de Maspalomas', 'monument', ['monuments', 'history', 'photo'], 27.73528, -15.59889, 2, 'Le phare de Maspalomas est un phare situé à Maspalomas dans la municipalité de San Bartolomé de Tirajana, à l\'extrémité sud de l\'île de Grande Canarie (Espagne).', 'Maspalomas 01.jpg', 'Phare de Maspalomas', 9),
        // prettier-ignore
        p('Q6063119', 'Parc naturel de Tamadaba', 'park', ['nature', 'family'], 28.03496, -15.72448, 2, 'Le parc naturel de Tamadaba est une aire protégée de type parc naturel classée zone spéciale de conservation et site d\'importance communautaire, créée en 1987 dans les Îles Canaries (Espagne).', 'Parque Natural de Tamadaba 15.JPG', 'Parc naturel de Tamadaba', 8),
        // prettier-ignore
        p('Q11073223', 'Parc naturel de Pilancones', 'park', ['nature', 'family'], 27.87649, -15.62952, 2, 'Le parc naturel de Pilancones est une aire protégée de type parc naturel classée zone spéciale de conservation et site d\'importance communautaire, créée en 1987 dans les Îles Canaries (Espagne).', 'Ayagaures.jpg', 'Parc naturel de Pilancones', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('crete');
    return {
      city: {
        key: 'crete',
        name: 'Crète',
        aliases: ['crete', 'heraklion', 'la canee', 'chania'],
        center: { latitude: 35.2, longitude: 25 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q916136', 'Spinalónga', 'monument', ['monuments', 'history', 'photo'], 35.27337, 25.74577, 3, 'Spinalónga (grec moderne : Σπιναλόγκα) est un îlot forteresse situés en Crète, à l’entrée ouest du golfe de Mirabello, face à la ville d’Eloúnda, non loin d’Ágios Nikólaos dans le district régional du Lassíthi.', '20090620 Spinalogka Elounta panoramic view from the mountain.jpg', 'Spinalónga', 40),
        // prettier-ignore
        p('Q541696', 'Monastère d\'Arkadi', 'church', ['monuments', 'history'], 35.30994, 24.62933, 2, 'Le monastère d’Arkadi est un monastère orthodoxe situé sur un plateau fertile à 23 km au sud-est de Réthymnon, sur l\'île de Crète (en Grèce).', 'MoniArkadiou1.JPG', 'Monastère d\'Arkadi', 23),
        // prettier-ignore
        p('Q1136193', 'Gortyne', 'monument', ['monuments', 'history', 'photo'], 35.06313, 24.94681, 2, 'Gortyne (en grec ancien Γόρτυ(v)ς ou Γόρτυνα / Gortu(n)s ou Gortuna, qui sera transcrit en latin Gortus, Gortun ou Gortuna) est une ancienne cité grecque (polis) dans le sud de la partie centrale de la Crète, sur les bords du fleuve Léthée et au pied du…', 'Gortyn 5.jpg', 'Gortyne', 22),
        // prettier-ignore
        p('Q636972', 'Musée archéologique d\'Héraklion', 'museum', ['museums', 'history'], 35.33944, 25.13722, 2, 'Le musée archéologique d’Héraklion (en grec moderne : Αρχαιολογικό Μουσείο Ηρακλείου) est l\'un des principaux musées de Grèce. Il dépend directement du Directorat général des antiquités au ministère grec de la culture.', 'Building of the Archaeological Museum of Heraklion, 061381.jpg', 'Musée archéologique d\'Héraklion', 21),
        // prettier-ignore
        p('Q2942217', 'Cathédrale Saint-Ménas d\'Héraklion', 'church', ['monuments', 'history'], 35.33761, 25.13094, 2, 'La cathédrale Saint-Ménas (ou Hagios Minas, en grec moderne : Άγιος Μηνάς), située à Héraklion, sur l\'île grecque de Crète, est un édifice religieux orthodoxe appartenant à l’Église de Crète.', 'Catedral (Heraclion).jpg', 'Cathédrale Saint-Ménas d\'Héraklion', 20),
        // prettier-ignore
        p('Q603920', 'Forteresse d\'Héraklion', 'monument', ['monuments', 'history', 'photo'], 35.34461, 25.13689, 2, 'La forteresse de Koules (en grec moderne : Κούλες) est une construction vénitienne gardant l\'entrée du port d\'Héraklion, en Crète.', null, 'Forteresse d\'Héraklion', 19),
        // prettier-ignore
        p('Q864878', 'Lac de Kournás', 'monument', ['monuments', 'history', 'photo'], 35.33028, 24.27556, 2, 'Le lac de Kournás (en grec moderne : Λίμνη Κουρνά) est un lac de Crète en Grèce, situé près du village de Kournás, dans le district régional de La Canée. Situé à 5 km de la côte nord de l\'île, près de Georgioúpoli, sa circonférence est de 3,5 km.', 'Duck in Kournas lake, Chania.jpg', 'Lac de Kournás', 17),
        // prettier-ignore
        p('Q609669', 'Forteresse de Frangokastello', 'monument', ['monuments', 'history', 'photo'], 35.1822, 24.2339, 2, 'La forteresse de Frangokástello (grec moderne : Φρούριο Φραγκοκάστελλο — « Phrourio Phrangokastello »), également connue sous le nom italien de Castelfranco, initialement appelée Ágios Nikítas (grec moderne : Άγιος Νικήτας), est un forteresse située dans…', 'Frangokastello R03.jpg', 'Forteresse de Frangokastello', 16),
        // prettier-ignore
        p('Q4292348', 'Mosquée Hassan Pacha', 'church', ['monuments', 'history'], 35.5173, 24.0178, 2, 'La mosquée Hassan Pacha (en grec moderne Τζαμί του Κιουτσούκ Χασάν (Dzami tou Kioutsouk Khasan), appelée également mosquée du bord de mer (en grec moderne : Γιαλί Τζαμί (Yali Dzami), du turc « Yalı Camii », littéralement Mosquée de la rive) ou encore…', 'Mosque harbour Chania 2.jpg', 'Mosquée Hassan Pacha (La Canée)', 13),
        // prettier-ignore
        p('Q4426010', 'Cathédrale Saint-Tite', 'church', ['monuments', 'history'], 35.34012, 25.13474, 2, 'La cathédrale Saint-Titus (grec moderne : Καθεδρικός Ναός Αγίου Τίτου), également connue sous le nom d\'église Saint-Tite, est une église orthodoxe située à Héraklion, en Crète.', 'Outside church Hagios Titos Heraklion.jpg', 'Cathédrale Saint-Tite', 12),
        // prettier-ignore
        p('Q25394719', 'Plage de Préveli', 'beach', ['beaches', 'water'], 35.15222, 24.47389, 2, 'La plage de Préveli (en grec moderne : Φοινικόδασος της Πρέβελης, Finikodasos tis Prevelis) est une plage située sur la côte sud de l\'île grecque méditerranéenne de Crète.', 'Preveli beach 01.jpg', 'Plage de Préveli', 12),
        // prettier-ignore
        p('Q4785399', 'Musée archéologique de La Canée', 'museum', ['museums', 'history'], 35.517, 24.03772, 2, 'Le musée archéologique de La Canée est un musée archéologique situé à La Canée, sur l\'île de Crète, en Grèce.', 'Archaeological Museum of Chania.jpg', 'Musée archéologique de La Canée', 11),
        // prettier-ignore
        p('Q4204518', 'Musée historique de Crète', 'museum', ['museums', 'history'], 35.34181, 25.13117, 2, 'Le musée historique de Crète est fondé par la Société des études historiques crétoises, en 1953. Il est installé dans un bâtiment néoclassique d\'une grande valeur architecturale, la maison A. & M.', 'Historical Museum of Crete Front 2016.jpg', 'Musée historique de Crète', 11),
        // prettier-ignore
        p('Q10300170', 'Église Saint-Nicolas de La Canée', 'church', ['monuments', 'history'], 35.5164, 24.02219, 2, 'L\'église Saint-Nicolas de La Canée (en grec moderne : Ιερός Ναός Αγίου Νικολάου, en italien : San Nicolo), à l\'époque ottomane appelée aussi Mosquée du Souverain (en turc : Hünkâr Camii, en grec moderne : Χιουγκιάρ Τζαμισί) est une église située à La Canée…', 'Chania ag nikolaos.jpg', 'Église Saint-Nicolas de La Canée', 9),
        // prettier-ignore
        p('Q2598833', 'Musée maritime de Crète', 'museum', ['museums', 'history'], 35.51808, 24.01583, 2, 'Le musée maritime de Crète (ou musée maritime de La Canée) se trouve dans le port crétois de La Canée en Grèce. Il se situe dans la forteresse Firkas. Il a ouvert en 1973.', 'Replica Minoan ship.jpg', 'Musée maritime de Crète', 8),
        // prettier-ignore
        p('Q108554947', 'Mosquée du sultan Ibrahim', 'church', ['monuments', 'history'], 35.37236, 24.47119, 2, 'La mosquée Ibrahim Han (grec moderne : Τζαμί του Ιμπραήμ Χαν; turc : İbrahim Han Camii), également connue sous le nom de mosquée du sultan Ibrahim (grec moderne : Τζαμί του Σουλτάνου Ιμπραήμ), est une mosquée ottomane historique située dans la ville de…', 'Sultan Ibrahim tzami from S.JPG', 'Mosquée du sultan Ibrahim', 7),
        // prettier-ignore
        p('Q6980521', 'Musée d\'histoire naturelle de Crète', 'museum', ['museums', 'history'], 35.3419, 25.1266, 2, 'Le Musée d\'histoire naturelle de Crète est un musée grec situé dans une ancienne centrale électrique d\'Héraklion en Crète.', 'Musée histoire naturelle de Crète à Héraklion.JPG', 'Musée d\'histoire naturelle de Crète', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('rhodes');
    return {
      city: {
        key: 'rhodes',
        name: 'Rhodes',
        aliases: ['rhodes', 'rodos'],
        center: { latitude: 36.1667, longitude: 28 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q931371', 'Palais des grands maîtres', 'monument', ['monuments', 'history', 'photo'], 36.4457, 28.2241, 2, 'Le Palais des grands maîtres de Rhodes ou palais des chevaliers est un édifice monumental et fortifié situé sur l\'île de Rhodes. Forteresse byzantine à l\'origine, il a été agrandi et adapté par l\'Ordre de Saint-Jean de Jérusalem au début du XIVe siècle.', null, 'Palais des grands maîtres', 23),
        // prettier-ignore
        p('Q2381941', 'Mosquée Süleymaniye de Rhodes', 'church', ['monuments', 'history'], 36.444, 28.2243, 2, 'La mosquée Süleymaniye ou mosquée de Soliman (Τζαμί του Σουλεϊμάν) est un édifice ottoman dans la ville grecque de Rhodes. Elle a été commanditée par le sultan Soliman le Magnifique en 1522, au lendemain de la prise de la cité par les Turcs ottomans.', 'Rhodos, the Mosque of Suleiman, Rhodes city 01.jpg', 'Mosquée Süleymaniye de Rhodes', 15),
        // prettier-ignore
        p('Q2920386', 'Synagogue Kahal Shalom', 'church', ['monuments', 'history'], 36.4422, 28.2304, 2, 'La synagogue Kahal Shalom, en grec moderne : Συναγωγή Καχάλ Σαλόμ, en hébreu : בית הכנסת קהל קדוש שלום / Beit HaKnesset Kahal Kadosh Shalom, signifiant en français : Synagogue de la Sainte Congrégation de la Paix, est une synagogue sépharade, située à La…', 'Rosi, Kahal Shalom Synagogue, int. 01.JPG', 'Synagogue Kahal Shalom', 13),
        // prettier-ignore
        p('Q16538434', 'Cathédrale Saint-François-d\'Assise de Rhodes', 'church', ['monuments', 'history'], 36.4393, 28.225, 2, 'La cathédrale Saint-François d\'Assise (en grec moderne : Εκκλησία του Αγ. Φραγκίσκου της Ασίζης), également appelée cathédrale catholique de Rhodes, est une église catholique romaine située dans la ville de Rhodes, en Grèce.', 'Francis of Assisi in Rhodes P8220653.JPG', 'Cathédrale Saint-François-d\'Assise de Rhodes', 12),
        // prettier-ignore
        p('Q31833', 'Aquarium de Rhodes', 'aquarium', ['funParks', 'family'], 36.4571, 28.2207, 2, 'L\'aquarium de Rhodes est un aquarium grec situé à Rhodes. C\'est la partie ouverte au public et la principale source de revenus de la station hydrobiologique de Rhodes du Centre hellénique de Recherches marines (Ελληνικoύ Κέντρoυ Θαλασσίων Ερευνών ).', 'Holothurie Détail Rhodes.jpg', 'Aquarium de Rhodes', 11),
        // prettier-ignore
        p('Q3557443', 'Acropole de Rhodes', 'monument', ['monuments', 'history', 'photo'], 36.4402, 28.2109, 2, 'L\'acropole de Rhodes (grec moderne : Ακρόπολη της Ρόδου) est une acropole de la Grèce antique datant de l’époque classique (Ve – IIIe siècle av. J.-C.) et située en Grèce, à trois kilomètres du centre de Rhodes, dans l\'île du même nom.', 'Acropolis of Rhodes overview.JPG', 'Acropole de Rhodes', 10),
        // prettier-ignore
        p('Q27061866', 'Forteresse de Feraklos', 'monument', ['monuments', 'history', 'photo'], 36.17, 28.09889, 2, 'La forteresse de Feraklos (en grec moderne : Kάστρο Φεράκλου, « château de Feraklos ») ou Feraklou (Φερακλού) et Faraklenon (Φαρακλενόν), est une forteresse médiévale en ruine située sur une haute colline surplombant le village de Charaki sur la côte est…', 'Charaki, Feraklos Castle (10).jpg', 'Forteresse de Feraklos', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('corfu');
    return {
      city: {
        key: 'corfu',
        name: 'Corfou',
        aliases: ['corfou', 'corfu', 'kerkyra'],
        center: { latitude: 39.6667, longitude: 19.75 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q824940', 'Mon Repos', 'museum', ['museums', 'history'], 39.6061, 19.9258, 2, 'Mon Repos est un ancien palais de la famille royale grecque situé dans l\'île de Corfou.', 'Corfu Mon Repos R01.jpg', 'Mon Repos (Corfou)', 15),
        // prettier-ignore
        p('Q536865', 'Angelókastro', 'monument', ['monuments', 'history', 'photo'], 39.6784, 19.6872, 2, 'L’Angelókastro (en grec moderne : Αγγελόκαστρο et en vénitien : Castel Sant’Angelo, « château du saint ange ») est un château byzantin situé près de Paleokastrítsa, sur l\'île de Corfou. Portail de l’histoire militaire Portail de la Grèce', 'Angelokastro (Corfu).jpg', 'Angelókastro', 13),
        // prettier-ignore
        p('Q2654754', 'Temple d\'Artémis à Corfou', 'monument', ['monuments', 'history', 'photo'], 39.607, 19.918, 2, 'Le temple d\'Artémis à Corfou est un temple grec de l\'époque archaïque construit vers 590-580 av. J.-C. dans l\'actuelle banlieue de Garitsa, à Corfou, en Grèce, qui était alors une colonie de Corinthe.', 'Temple of Artemis in Corfu (northeast view).jpg', 'Temple d\'Artémis à Corfou', 13),
        // prettier-ignore
        p('Q12878610', 'Cathédrale Saints-Jacques-et-Christophe de Corfou', 'church', ['monuments', 'history'], 39.6236, 19.9226, 2, 'La cathédrale Saint-Jacques et Saint-Christophe de Corfou, également appelée cathédrale catholique de Corfou, (en grec moderne : Καθεδρικός Ναός Αγίου Χριστοφόρου και Ιακώβου Κέρκυρας) est une église catholique romaine de la ville de Corfou, sur l\'île du…', 'Corfu Catholic Cathedral R01.jpg', 'Cathédrale Saints-Jacques-et-Christophe de Corfou', 12),
        // prettier-ignore
        p('Q606185', 'Vieux Fort', 'monument', ['monuments', 'history', 'photo'], 39.62339, 19.92895, 2, 'Le Vieux Fort (en grec moderne : Παλαιό Φρούριο et en vénitien : Fortezza Vecchia), aussi appelé Palaio Frourio, est une forteresse vénitienne située dans la ville de Corfou.', 'Kerkyrapalaiofrourio.JPG', 'Vieux Fort (Corfou)', 12),
        // prettier-ignore
        p('Q603447', 'Fort Neuf', 'monument', ['monuments', 'history', 'photo'], 39.62539, 19.91708, 2, 'Le Fort Neuf, Nouvelle Citadelle ou Nouveau Fort (en grec moderne : Νέο Φρούριο et en vénitien : Fortèsa Nova) est une forteresse vénitienne située dans la ville de Corfou, dans la nord-ouest de la vieille ville.', 'Corfou-ville-nouvelle citadelle.jpg', 'Fort Neuf', 11),
        // prettier-ignore
        p('Q4785398', 'Musée archéologique de Corfou', 'museum', ['museums', 'history'], 39.6188, 19.9219, 2, 'Le musée archéologique de Corfou (en grec moderne : Αρχαιολογικό Μουσείο Κέρκυρας), à Corfou, en Grèce, abrite et expose des artéfacts provenant d\'anciennes collections privées et de fouilles archéologiques effectuées à Corfou.', 'Museu Arqueològic de Corfú, exterior.JPG', 'Musée archéologique de Corfou', 9),
        // prettier-ignore
        p('Q276900', 'Musée d\'Art byzantin Antivouniotissa', 'museum', ['museums', 'art'], 39.62744, 19.92288, 2, 'Le musée d\'art byzantin Antivouniotissa est un musée d\'art religieux à Corfou, en Grèce, situé dans une ancienne église du XVe siècle dans la vieille ville de Corfou.', 'Mouseio Antivouniotissas.PNG', 'Musée d\'Art byzantin Antivouniotissa', 8),
        // prettier-ignore
        p('Q7126255', 'Palais de Saint-Michel et Saint-Georges', 'monument', ['monuments', 'history', 'photo'], 39.62583, 19.92469, 2, 'Le palais de Saint-Michel et Saint-Georges (en anglais : Palace of St. Michael and St. George) est un palais situé dans la ville de Corfou, en Grèce. Il a été construit par Thomas Maitland, alors haut-commissaire des îles Ioniennes.', 'ΑΝΑΚΤΟΡΟ ΚΕΡΚΥΡΑ.xcf', 'Palais de Saint-Michel et Saint-Georges', 8),
        // prettier-ignore
        p('Q17329340', 'Cathédrale de la Panagía Spileótissa', 'church', ['monuments', 'history'], 39.62584, 19.92128, 2, 'La cathédrale de la Panagía Spileótissa (grec moderne : Μητροπολιτικός Ναός Παναγίας Σπηλαιώτισσας), également connue sous le nom de cathédrale Sainte-Théodora (grec moderne : Μητροπολιτικός Ναός Αγίας Θεοδώρας), est une cathédrale orthodoxe située dans le…', '20140417 corfu291 Orthodox metropolitan cathedral of Corfu.jpg', 'Cathédrale de la Panagía Spileótissa', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('madeira');
    return {
      city: {
        key: 'madeira',
        name: 'Madère',
        aliases: ['madere', 'madeira', 'funchal'],
        center: { latitude: 32.75, longitude: -17 },
        timezone: 'Atlantic/Madeira',
      },
      places: [
        // prettier-ignore
        p('Q856866', 'Cap Girão', 'monument', ['monuments', 'history', 'photo'], 32.63806, -17, 2, 'Le Cap Girão (en portugais : Cap du Retour) est une falaise sur la côte sud de l\'île de Madère, située à proximité de Câmara de Lobos. Sa hauteur est indiquée entre 560 et 589 m, ce qui en fait une des plus hautes d\'Europe et du monde.', 'Cabo Girao.jpg', 'Cap Girão', 16),
        // prettier-ignore
        p('Q1004331', 'Cathédrale Notre-Dame-de-l\'Assomption de Funchal', 'church', ['monuments', 'history'], 32.64833, -16.90833, 2, 'La cathédrale Notre-Dame-de-l\'Assomption de Funchal (en portugais : Sé Catedral de Nossa Senhora da Assunção), est un édifice religieux situé à Funchal, à Madère, au Portugal. Elle se trouve dans la freguesia de Sé, nommé en référence à cet édifice religieux.', 'Sé Catedral de Nossa Senhora da Assunção - Funchal.jpg', 'Cathédrale Notre-Dame-de-l\'Assomption de Funchal', 16),
        // prettier-ignore
        p('Q3138597', 'Parc naturel de Madère', 'park', ['nature', 'family'], 32.75, -17, 2, 'Le parc naturel de Madère (portugais : Parque Natural da Madeira) est une vaste réserve biologique située à Madère, où l\'on trouve une faune et une flore endémique unique au monde.', 'Levada do Furado Madeira.jpg', 'Parc naturel de Madère', 9),
        // prettier-ignore
        p('Q12029520', 'Couvent Santa Clara', 'church', ['monuments', 'history'], 32.65056, -16.91306, 2, 'Le couvent Santa Clara (en portugais : Convento de Santa Clara) est un couvent de l\'ordre des Pauvres Dames ou Clarisses, situé à Funchal, à Madère, au Portugal.', 'Santa Clara Monastry.jpg', 'Couvent Santa Clara (Funchal)', 5),
        // prettier-ignore
        p('Q5436129', 'Phare de Câmara de Lobos', 'monument', ['monuments', 'history', 'photo'], 32.647, -16.97564, 2, 'Le phare de Câmara de Lobos est un phare situé sur la jetée du port de la municipalité de Câmara de Lobos sur l\'île de Madère (Archipel de Madère - Portugal). Il est géré par l\'autorité maritime nationale du Portugal à Oeiras (Grand Lisbonne)', 'Camara de Lobos.jpg', 'Phare de Câmara de Lobos', 5),
        // prettier-ignore
        p('Q5436123', 'Phare de Ponta de São Jorge', 'monument', ['monuments', 'history', 'photo'], 32.83459, -16.90627, 2, 'Le phare de Ponta de São Jorge est un phare situé dans la freguesia de São Jorge de la municipalité de Santana sur l\'île de Madère (Archipel de Madère - Portugal). Il est géré par l\'autorité maritime nationale du Portugal à Oeiras (Grand Lisbonne).', '2010-03-03 14 03 06 Portugal-São Jorge.jpg', 'Phare de Ponta de São Jorge', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('algarve');
    return {
      city: {
        key: 'algarve',
        name: 'Algarve',
        aliases: ['algarve', 'faro', 'albufeira', 'lagos'],
        center: { latitude: 37.0144, longitude: -7.9353 },
        timezone: 'Europe/Lisbon',
      },
      places: [
        // prettier-ignore
        p('Q648397', 'Cathédrale de Faro', 'church', ['monuments', 'history'], 37.01333, -7.93472, 2, 'La cathédrale de Faro est une cathédrale située à Faro, au Portugal. Elle domine le centre de la vieille ville. Elle est l\'église principale du diocèse de Faro.', 'FaroKesklinn.jpg', 'Cathédrale de Faro', 12),
        // prettier-ignore
        p('Q1971757', 'Château de Silves', 'monument', ['monuments', 'history', 'photo'], 37.19099, -8.43791, 2, 'Le château de Silves est un château portugais dont on pense que les premières fortifications ont été construites sur un ancien castro lusitanien, par les Romains ou les Wisigoths.', 'Silves - Portugal (52157551779).jpg', 'Château de Silves', 12),
        // prettier-ignore
        p('Q1548495', 'Pont international sur le Guadiana', 'monument', ['monuments', 'history', 'photo'], 37.2377, -7.4188, 2, 'Le pont international sur le Guadiana est un pont à haubans qui relie l\'Espagne (Ayamonte) et le Portugal (Castro Marim) et qui fut inauguré en 1991.', 'Puente Internacional 397.jpg', 'Pont international sur le Guadiana', 9),
        // prettier-ignore
        p('Q8342497', 'Château de Paderne', 'monument', ['monuments', 'history', 'photo'], 37.15705, -8.20055, 2, 'Le château de Paderne (en portugais : Castelo de Paderne) est une fortification du XIIe siècle située dans la freguesia de Paderne à Albufeira, dans l\'Algarve au Portugal.', 'Paderne Castle 26 Nov 2007 (9).JPG', 'Château de Paderne', 8),
        // prettier-ignore
        p('Q2526003', 'Ruines romaines de Cerro da Vila', 'monument', ['monuments', 'history', 'photo'], 37.08027, -8.12061, 2, 'Cerro da Vila, également connu sous le nom de ruines romaines de Cerro da Vila est un site archéologique romain situé à proximité de la station balnéaire de Vilamoura, paroisse civile de Quarteira, municipalité de Loulé. dans la région de l\'Algarve, au sud…', 'Cerro da Vila Roman Ruins Saturday 20 November 2010.JPG', 'Ruines romaines de Cerro da Vila', 6),
        // prettier-ignore
        p('Q1907600', 'Église Saint-Laurent d\'Almancil', 'church', ['monuments', 'history'], 37.08917, -8.03111, 2, 'L’église de Saint-Laurent des Bois (São Lourenço dos Matos) est située dans la ville d\'Almancil, municipalité de Loulé au Portugal.', 'Igreja de São Lourenço (Almancil).JPG', 'Église Saint-Laurent d\'Almancil', 6),
        // prettier-ignore
        p('Q5050374', 'Château de Castro Marim', 'monument', ['monuments', 'history', 'photo'], 37.21873, -7.44158, 2, 'Le château de Castro Marim est une ancienne fortification militaire médiévale située dans la freguesia de Castro Marim, sur le territoire de la municipalité de Castro Marim (district de Faro, Portugal).', 'Castelo de Castro Marim - Portugal (22227633216).jpg', 'Château de Castro Marim', 5),
        // prettier-ignore
        p('Q379447', 'Église de Santa Maria do Castelo', 'church', ['monuments', 'history'], 37.12529, -7.65189, 2, 'L\'église de Santa Maria do Castelo est une église située dans la municipalité de Tavira, elle-même localisée dans la région de l\'Algarve, au Portugal. L\'édifice date du XIIIe siècle et aurait été construit sur les fondations d\'une ancienne mosquée.', 'TaviraCasteloChurch-CCBY.jpg', 'Église de Santa Maria do Castelo', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bordeaux');
    return {
      city: {
        key: 'bordeaux',
        name: 'Bordeaux',
        aliases: ['bordeaux'],
        center: { latitude: 44.8379, longitude: -0.5795 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q656738', 'Cathédrale Saint-André de Bordeaux', 'church', ['monuments', 'history'], 44.83778, -0.57778, 2, 'La cathédrale primatiale Saint-André de Bordeaux, située sur la place Pey-Berland, est le lieu de culte le plus imposant de Bordeaux, ville du département français de la Gironde en région Nouvelle-Aquitaine.', 'Cathédrale St André Bordeaux 2.jpg', 'Cathédrale Saint-André de Bordeaux', 23),
        // prettier-ignore
        p('Q2887024', 'Basilique Saint-Michel de Bordeaux', 'church', ['monuments', 'history'], 44.8344, -0.5649, 2, 'La basilique Saint-Michel de Bordeaux est la deuxième plus grande église catholique de la ville de Bordeaux, dans le sud-ouest de la France. Bâtie du XIVe siècle au XVIe siècle, elle est caractéristique du style gothique flamboyant.', 'Bordeaux - Basilique Saint-Michel - Vue générale.jpg', 'Basilique Saint-Michel de Bordeaux', 15),
        // prettier-ignore
        p('Q518582', 'Château Haut-Brion', 'monument', ['monuments', 'history', 'photo'], 44.81425, -0.61268, 2, 'Le château Haut-Brion est le domaine viticole le plus réputé du vignoble des Graves. Il est situé dans l\'aire d\'appellation du pessac-léognan, sur les communes de Pessac (siège social) et de Talence, dans l\'agglomération de Bordeaux.', 'Haut Brion exterior.jpg', 'Château Haut-Brion', 14),
        // prettier-ignore
        p('Q1316358', 'Grande synagogue de Bordeaux', 'church', ['monuments', 'history'], 44.83361, -0.57389, 2, 'La grande synagogue de Bordeaux est le principal lieu de culte israélite de Bordeaux.', 'Synagogue Bx 4.jpg', 'Grande synagogue de Bordeaux', 14),
        // prettier-ignore
        p('Q1773424', 'Pont de pierre', 'monument', ['monuments', 'history', 'photo'], 44.83847, -0.56278, 2, 'Le pont de pierre de Bordeaux est un pont à voûtes en maçonnerie franchissant la Garonne à Bordeaux, commune française du département de la Gironde. Il permet de relier le centre-ville au quartier de La Bastide, sur la rive droite.', 'Bordeaux Église Saint-Michel Flèche Saint-Michel Vue sur le Pont de Pierre 1.jpg', 'Pont de pierre (Bordeaux)', 13),
        // prettier-ignore
        p('Q2887041', 'Basilique Saint-Seurin de Bordeaux', 'church', ['monuments', 'history'], 44.84321, -0.58572, 2, 'La basilique Saint-Seurin de Bordeaux est une basilique mineure, érigée par Pie IX, construite à Bordeaux au début du XIe siècle.', 'Saint-Seurin 7SC1988EC.jpg', 'Basilique Saint-Seurin de Bordeaux', 12),
        // prettier-ignore
        p('Q3390346', 'Place de la Bourse', 'monument', ['monuments', 'history', 'photo'], 44.84146, -0.57005, 2, 'La place de la Bourse, initialement place Royale, est une place de Bordeaux (Gironde).', 'Bordeaux, France December 17, 2016 (49556985143).jpg', 'Place de la Bourse (Bordeaux)', 60),
        // prettier-ignore
        p('Q1431600', 'Place des Quinconces', 'monument', ['monuments', 'history', 'photo'], 44.84556, -0.57361, 2, 'La place des Quinconces est l\'une des principales places du centre-ville de Bordeaux en France. Elle accueille des fêtes foraines et des foires en tout genre grâce à sa grande superficie.', 'Grande Roue Bordeaux (127782377).jpeg', 'Place des Quinconces', 11),
        // prettier-ignore
        p('Q3396576', 'Pont Jacques-Chaban-Delmas', 'monument', ['monuments', 'history', 'photo'], 44.85853, -0.55159, 2, 'Le pont Jacques-Chaban-Delmas, à Bordeaux, est un pont levant franchissant la Garonne entre le pont de pierre et le pont d\'Aquitaine.', 'Pont Jacques-Chaban-Delmas levé 03.JPG', 'Pont Jacques-Chaban-Delmas', 11),
        // prettier-ignore
        p('Q774600', 'Pont d\'Aquitaine', 'monument', ['monuments', 'history', 'photo'], 44.87984, -0.53664, 2, 'Le pont d\'Aquitaine est un pont suspendu situé sur la rocade de Bordeaux, dans le département de la Gironde et la région Nouvelle-Aquitaine. Il relie les villes de Lormont et de Bordeaux par-dessus la Garonne.', 'Pont d aquitaine-edit.jpg', 'Pont d\'Aquitaine', 10),
        // prettier-ignore
        p('Q2718147', 'Observatoire de Bordeaux', 'monument', ['monuments', 'history', 'photo'], 44.8349, -0.526, 2, 'L’observatoire astronomique de Bordeaux est l\'une des unités de l\'Observatoire aquitain des Sciences de l\'Univers (OASU), fédération régionale de laboratoires de recherche destinés à l\'étude de la planète et de l\'univers.', 'Bordeaux observatory grand équatorial telescope img 4099.jpg', 'Observatoire de Bordeaux', 9),
        // prettier-ignore
        p('Q3329534', 'Musée d\'Aquitaine', 'museum', ['museums', 'history'], 44.83558, -0.57509, 2, 'Le musée d’Aquitaine, situé à Bordeaux , regroupe des collections d’objets et de documents consacrés à l\'histoire de Bordeaux et de la région Aquitaine, depuis la Préhistoire jusqu’à l’époque contemporaine.', 'Musée Aquitaine.JPG', 'Musée d\'Aquitaine', 8),
        // prettier-ignore
        p('Q16964634', 'Cité du Vin', 'museum', ['museums', 'history'], 44.8623, -0.55032, 2, 'La Cité du Vin est un lieu d\'exposition sur le thème du vin situé à Bordeaux (quartier de Bacalan). Son inauguration a lieu le 31 mai 2016 en présence d\'Alain Juppé et de François Hollande, et son ouverture au public a lieu le 1er juin 2016.', '©ANAKA-2024-HD-citeExt2.jpg', 'Cité du Vin', 45),
        // prettier-ignore
        p('Q954262', 'Tour Pey-Berland', 'church', ['monuments', 'history'], 44.83762, -0.57656, 2, 'La tour Pey-Berland, du nom de l\'archevêque Pey Berland, est située à Bordeaux. Elle est le campanile de la cathédrale Saint-André. Elle fait l’objet d’un classement au titre des monuments historiques par la liste de 1862.', 'Bordeaux - Tour Pey-Berland.jpg', 'Tour Pey-Berland', 7),
        // prettier-ignore
        p('Q2945071', 'CAPC - musée d\'Art contemporain de Bordeaux', 'museum', ['museums', 'art'], 44.8481, -0.5718, 2, 'Le CAPC - Musée d\'Art contemporain de Bordeaux, anciennement Centre d\'arts plastiques contemporains, est un musée consacré à l\'art contemporain et conceptuel, inauguré en 1984 à Bordeaux.', 'CAPC, Bordeaux, July 2014 (09).JPG', 'CAPC - musée d\'Art contemporain de Bordeaux', 6),
        // prettier-ignore
        p('Q1064990', 'Monument aux Girondins', 'monument', ['monuments', 'history', 'photo'], 44.8453, -0.57472, 2, 'Le monument aux Girondins, situé à Bordeaux place des Quinconces, a été élevé entre 1894 et 1901, à la mémoire des députés girondins victimes de la Terreur. Les Bordelais le nomment couramment « colonne des Girondins » ou « monument des Girondins ».', 'Le monument aux Girondins (Bordeaux).JPG', 'Monument aux Girondins', 6),
        // prettier-ignore
        p('Q2055979', 'Passerelle Eiffel', 'monument', ['monuments', 'history', 'photo'], 44.83194, -0.55194, 2, 'La « passerelle Eiffel » ou « passerelle Saint-Jean » est un ancien pont métallique ferroviaire situé sur la Garonne à Bordeaux.', 'Bordeaux la passerelle Eiffel.JPG', 'Passerelle Eiffel', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('strasbourg');
    return {
      city: {
        key: 'strasbourg',
        name: 'Strasbourg',
        aliases: ['strasbourg'],
        center: { latitude: 48.5734, longitude: 7.7521 },
        heart: { latitude: 48.5817, longitude: 7.75056 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q745460', 'Cathédrale Notre-Dame de Strasbourg', 'church', ['monuments', 'history'], 48.5817, 7.75056, 3, 'La cathédrale Notre-Dame de Strasbourg (en alsacien de Strasbourg : Liebfråiminschter z\'Stroosburi ou Stroosburjer Minschter ; en allemand: Liebfrauenmünster zu Straßburg ou Straßburger Münster) est une cathédrale gothique située à Strasbourg, en Alsace.', 'Strasbourg Cathedral Exterior - Diliff.jpg', 'Cathédrale Notre-Dame de Strasbourg', 48),
        // prettier-ignore
        p('Q1895943', 'Grande Île de Strasbourg', 'neighborhood', ['photo', 'shopping'], 48.58312, 7.74786, 2, 'La Grande Île de Strasbourg est une île centrale du centre-ville historique de Strasbourg, entourée par la rivière Ill au sud et d\'un de ses bras (le fossé du Faux-Rempart) au nord, qui se séparent en aval du barrage Vauban et se rejoignent à hauteur du…', 'Grande Île de Strasbourg (crop).jpg', 'Grande Île de Strasbourg', 25),
        // prettier-ignore
        p('Q465591', 'Palais de l\'Europe', 'monument', ['monuments', 'history', 'photo'], 48.595, 7.77194, 2, 'Le Palais de l\'Europe est un bâtiment situé à Strasbourg, siège du Conseil de l\'Europe.', 'Council of Europe Palais de l\'Europe.JPG', 'Palais de l\'Europe', 19),
        // prettier-ignore
        p('Q965606', 'Petite France', 'neighborhood', ['photo', 'shopping'], 48.58092, 7.74063, 2, 'La Petite France ou Französel (en alsacien) est, avec la Grande Île de Strasbourg, un quartier pittoresque du centre historique de Strasbourg en Alsace, autour des canaux de l\'Ill.', 'Grande Île de Strasbourg et Petite France.jpg', 'Petite France (Strasbourg)', 16),
        // prettier-ignore
        p('Q630461', 'Bibliothèque nationale et universitaire', 'monument', ['monuments', 'history', 'photo'], 48.58722, 7.75611, 2, 'La Bibliothèque nationale et universitaire de Strasbourg (BNU) est une bibliothèque française ayant le statut d\'établissement public à caractère administratif.', 'Bibliothèque Nationale et Universitaire de Strasbourg (48801090856).png', 'Bibliothèque nationale et universitaire (Strasbourg)', 15),
        // prettier-ignore
        p('Q1535963', 'Musée des Beaux-Arts de Strasbourg', 'museum', ['museums', 'art'], 48.58111, 7.75222, 2, 'Le musée des Beaux-Arts de Strasbourg se trouve dans le palais Rohan situé à côté de la cathédrale.', 'Le Palais des Rohans.jpg', 'Musée des Beaux-Arts de Strasbourg', 15),
        // prettier-ignore
        p('Q1785858', 'Église Saint-Thomas de Strasbourg', 'church', ['monuments', 'history'], 48.57971, 7.74528, 2, 'L’église Saint-Thomas de Strasbourg (aussi appelée Thomaskirche en allemand) est située place Saint-Thomas dans le centre historique de la ville à proximité du quartier de la Petite France.', 'Strasbourg Église St Thomas janvier 2015.jpg', 'Église Saint-Thomas de Strasbourg', 14),
        // prettier-ignore
        p('Q845468', 'Musée d\'Art moderne et contemporain de Strasbourg', 'museum', ['museums', 'art'], 48.5794, 7.7361, 2, 'Le musée d\'Art moderne et contemporain de Strasbourg (MAMCS) a été inauguré par Catherine Trautmann, alors ministre de la Culture et ancien maire de Strasbourg, en décembre 1998.', 'Mamcs-côtéPetiteFrance.jpg', 'Musée d\'Art moderne et contemporain de Strasbourg', 13),
        // prettier-ignore
        p('Q1561438', 'Palais Rohan', 'monument', ['monuments', 'history', 'photo'], 48.581, 7.752, 2, 'Le palais Rohan se situe dans le centre-ville de Strasbourg, Bas-Rhin, à côté de la cathédrale. Il abrite aujourd\'hui trois musées, le musée des Arts décoratifs, le musée des Beaux-Arts et le Musée archéologique.', 'Palais Rohan Jan 2020 (cropped).jpg', 'Palais Rohan (Strasbourg)', 13),
        // prettier-ignore
        p('Q661723', 'Maison Kammerzell', 'monument', ['monuments', 'history', 'photo'], 48.58194, 7.74972, 2, 'La maison Kammerzell /kʰa.məʁ.tse:l/ – aussi appelée s\'Kammerzellhüs en dialecte strasbourgeois – est un monument historique de la ville de Strasbourg, archétype de la maison alsacienne à colombage du XVIe siècle, située au n° 16 de la place de la Cathédrale.', '16 Place de la Chathédrale Strasbourg 20200124 002.jpg', 'Maison Kammerzell', 12),
        // prettier-ignore
        p('Q3338708', 'Neustadt', 'neighborhood', ['photo', 'shopping'], 48.5872, 7.7538, 2, 'La Neustadt – littéralement « nouvelle ville » en allemand – , parfois appelée « quartier impérial », est l\'extension et la modernisation de la ville de Strasbourg réalisée par les autorités allemandes pendant la période du Reichsland Elsass-Lothringen.', 'Palais Rhin Strasbourg 6.jpg', 'Neustadt (Strasbourg)', 12),
        // prettier-ignore
        p('Q2423937', 'Bâtiment Louise-Weiss', 'monument', ['monuments', 'history', 'photo'], 48.59738, 7.76958, 2, 'Le bâtiment Louise-Weiss, aussi appelé immeuble du Parlement européen nº 4 (IPE 4), est le siège du Parlement européen (le Parlement de l\'Union européenne ou UE) situé à Strasbourg en France.', 'Inauguration EYE2014 Parlement européen Strasbourg 9 mai 2014.jpg', 'Bâtiment Louise-Weiss', 11),
        // prettier-ignore
        p('Q2716513', 'Horloge astronomique de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.58201, 7.75144, 2, 'L\'horloge astronomique de la cathédrale Notre-Dame de Strasbourg est un chef-d\'œuvre de la Renaissance, considéré à l\'époque comme faisant partie des sept merveilles de l\'Allemagne. Elle est classée monument historique depuis le 15 avril 1987.', 'Strasbourg Cathedral Astronomical Clock - Diliff.jpg', 'Horloge astronomique de Strasbourg', 11),
        // prettier-ignore
        p('Q1504491', 'Église Saint-Paul de Strasbourg', 'church', ['monuments', 'history'], 48.5861, 7.75971, 2, 'L’église Saint-Paul de Strasbourg (« Paulskirche » en allemand) est située à l\'intersection des quais Zorn et Mullenheim, au confluent de l\'Aar et de l\'Ill.', 'Église réformée Saint-Paul @ Strasbourg (44894771264).jpg', 'Église Saint-Paul de Strasbourg', 11),
        // prettier-ignore
        p('Q2212725', 'Église Saint-Pierre-le-Vieux de Strasbourg', 'church', ['monuments', 'history'], 48.58278, 7.73972, 2, 'L\'église Saint-Pierre-le-Vieux est une église ancienne située dans la ville Strasbourg. C\'est un simultaneum, un édifice de culte voué conjointement aux confessions protestante et catholique. Édifiée de 1381 à 1428, l\'église passe à la Réforme en 1529.', 'Side view of Saint-Pierre-le-Vieux (day).jpg', 'Église Saint-Pierre-le-Vieux de Strasbourg', 11),
        // prettier-ignore
        p('Q3330600', 'Musée historique de Strasbourg', 'museum', ['museums', 'history'], 48.58, 7.75083, 2, 'Le musée historique de la ville de Strasbourg est un musée consacré à l\'histoire de la ville. Il est situé au no 2 de la rue du Vieux-Marché-aux-Poissons, au bord de l\'Ill, entre la place de la Cathédrale et celle du Corbeau.', 'FR-67-Strasbourg29.JPG', 'Musée historique de Strasbourg', 10),
        // prettier-ignore
        p('Q1534869', 'Église protestante Saint-Pierre-le-Jeune de Strasbourg', 'church', ['monuments', 'history'], 48.58556, 7.74639, 2, 'L’église protestante Saint-Pierre-le-Jeune est un édifice de culte luthérien situé à Strasbourg dans le département français du Bas-Rhin en région Grand Est. Elle se situe place Saint-Pierre-le-Jeune dans le centre historique de la ville.', 'Strasbourg - église St. Pierre le jeune protestant - 1.jpg', 'Église protestante Saint-Pierre-le-Jeune de Strasbourg', 10),
        // prettier-ignore
        p('Q3115094', 'Grande mosquée de Strasbourg', 'church', ['monuments', 'history'], 48.57306, 7.73717, 2, 'La grande mosquée de Strasbourg se trouve dans le quartier du Heyritz à Strasbourg en Alsace. Inaugurée en 2012, elle remplace une salle de prière installée depuis 1982 dans une ancienne usine.', 'Strasbourg la grande mosquée 2013 b.jpg', 'Grande mosquée de Strasbourg', 9),
        // prettier-ignore
        p('Q847007', 'Musée de l\'Œuvre Notre-Dame', 'museum', ['museums', 'history'], 48.5809, 7.75138, 2, 'Le musée de l’Œuvre Notre-Dame est un musée de Strasbourg consacré aux arts à Strasbourg et dans les territoires du Rhin supérieur (Alsace, pays de Bade, Suisse rhénane, Palatinat) depuis le haut Moyen Âge jusqu’au rattachement de Strasbourg à la France,…', 'Strasbourg place du Château Maison de l\'Œuvre Notre-Dame octobre 2013 01.jpg', 'Musée de l\'Œuvre Notre-Dame', 9),
        // prettier-ignore
        p('Q1955722', 'Musée des Arts décoratifs de Strasbourg', 'museum', ['museums', 'art'], 48.58111, 7.75222, 2, 'Le musée des Arts décoratifs de Strasbourg est un musée consacré aux arts décoratifs, installé au rez-de-chaussée de l’ancienne résidence des princes-évêques de la métropole alsacienne, le palais Rohan.', 'Paul Hannong Strassburg.jpg', 'Musée des Arts décoratifs de Strasbourg', 9),
        // prettier-ignore
        p('Q1753950', 'Place Kléber', 'monument', ['monuments', 'history', 'photo'], 48.58333, 7.74611, 2, 'La place Kléber (en allemand : Kleberplatz ; en alsacien : Klewerplàtz) est la principale place publique du centre-ville de Strasbourg.', 'Place Kléber on a rainy day.jpg', 'Place Kléber', 9),
        // prettier-ignore
        p('Q740045', 'Église Saint-Guillaume de Strasbourg', 'church', ['monuments', 'history'], 48.58208, 7.75778, 2, 'L’église Saint-Guillaume (également appelée Wilhelmerkirche en allemand) est une église luthérienne à Strasbourg, en France. La paroisse est membre de l\'Union des Églises protestantes d\'Alsace et de Lorraine.', 'Strasbourg - Wilhelmskirche.jpg', 'Église Saint-Guillaume de Strasbourg', 9),
        // prettier-ignore
        p('Q571330', 'Église Saint-Nicolas de Strasbourg', 'church', ['monuments', 'history'], 48.5783, 7.74833, 2, 'L\'église Saint-Nicolas de Strasbourg est située quai Saint-Nicolas dans le quartier du Finkwiller. Bordant l\'Ill, elle se trouve dans le centre historique de la ville.', 'Strasbourg Tram.JPG', 'Église Saint-Nicolas de Strasbourg', 9),
        // prettier-ignore
        p('Q2212718', 'Église catholique Saint-Pierre-le-Jeune de Strasbourg', 'church', ['monuments', 'history'], 48.58833, 7.74889, 2, 'L\'église catholique Saint-Pierre-le-Jeune est un édifice de style néo-roman et néo-byzantin situé à Strasbourg dans le département français du Bas-Rhin en région Grand Est.', 'Église catholique St Pierre Jeune Strasbourg 6.jpg', 'Église catholique Saint-Pierre-le-Jeune de Strasbourg', 9),
        // prettier-ignore
        p('Q220280', 'Musée zoologique de la ville de Strasbourg', 'museum', ['museums', 'history'], 48.5829, 7.7648, 2, 'Le Musée zoologique de la ville de Strasbourg présente des collections de zoologie appartenant à la Ville de Strasbourg. Longtemps géré par du personnel universitaire, il fait aujourd\'hui partie intégrante du réseau des musées de la Ville de Strasbourg.', 'Musée zoologique de Strasbourg.JPG', 'Musée zoologique de la ville de Strasbourg', 8),
        // prettier-ignore
        p('Q643186', 'Palais du Rhin', 'monument', ['monuments', 'history', 'photo'], 48.5876, 7.7526, 2, 'Le palais du Rhin, ancien palais impérial, se situe à Strasbourg sur la place de la République qu’il domine de son imposant dôme.', 'Palais Rhin Strasbourg 6.jpg', 'Palais du Rhin', 8),
        // prettier-ignore
        p('Q2335112', 'Église Sainte-Aurélie de Strasbourg', 'church', ['monuments', 'history'], 48.58139, 7.73333, 2, 'L’église Sainte-Aurélie de Strasbourg est située rue Martin-Bucer dans le quartier de la Gare. C\'est une église protestante luthérienne de la confession d\'Augsbourg.', 'Strasbourg église Sainte-Aurélie avril 2015.jpg', 'Église Sainte-Aurélie de Strasbourg', 8),
        // prettier-ignore
        p('Q692407', 'Église Sainte-Madeleine de Strasbourg', 'church', ['monuments', 'history'], 48.58, 7.75472, 2, 'L’église Sainte-Madeleine (appelée également Magdalenenkirche en allemand) est bâtie au début du XXe siècle sur des vestiges datant du XIVe siècle. Reconstruite à l\'identique après la Seconde Guerre mondiale, elle se situe dans le centre-ville de Strasbourg.', 'Église Ste Madeleine (Strasbourg).jpg', 'Église Sainte-Madeleine de Strasbourg', 8),
        // prettier-ignore
        p('Q584771', 'Église du Temple-Neuf de Strasbourg', 'church', ['monuments', 'history'], 48.58328, 7.74842, 2, 'L\'église du Temple Neuf est une église du culte protestant, rattachée à l’Union des Églises protestantes d\'Alsace et de Lorraine (UEPAL), située sur la Grande Île de Strasbourg.', 'Absolute temple neuf 01.jpg', 'Église du Temple-Neuf de Strasbourg', 8),
        // prettier-ignore
        p('Q758467', 'Aubette', 'monument', ['monuments', 'history', 'photo'], 48.58389, 7.74569, 2, 'Le bâtiment de l\'Aubette de Strasbourg est un long immeuble de facture classique, fermant la face nord de la place Kléber, la place centrale de Strasbourg. Ancien bâtiment militaire puis centre de loisirs, il fut construit de 1765 à 1778.', 'Strasbourg Aubette février 2014.jpg', 'Aubette (Strasbourg)', 7),
        // prettier-ignore
        p('Q649614', 'Église Saint-Étienne de Strasbourg', 'church', ['monuments', 'history'], 48.58333, 7.75583, 2, 'L’église Saint-Étienne de Strasbourg se situe place Saint-Étienne, dans l’enceinte du collège épiscopal du même nom, dans le centre historique de la ville. Elle fait l’objet d’un classement au titre des monuments historiques depuis 1862.', 'Église Saint-Étienne de Strasbourg août 2018.jpg', 'Église Saint-Étienne de Strasbourg', 7),
        // prettier-ignore
        p('Q2845867', 'Ancienne douane de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.57947, 7.74969, 2, 'L’ancienne douane de Strasbourg - aussi appelée s\'Kaafhüs en dialecte strasbourgeois - est un bâtiment situé dans le centre historique de la ville sur la Grande Île.', 'Strasbourg l\'Ancienne Douane en 2013.JPG', 'Ancienne douane de Strasbourg', 6),
        // prettier-ignore
        p('Q782003', 'Musée archéologique de Strasbourg', 'museum', ['museums', 'history'], 48.58111, 7.75222, 2, 'Le musée archéologique de la ville de Strasbourg est l\'un des plus importants musées d’archéologie de France dans le domaine des « Antiquités nationales » après le musée d\'archéologie nationale de Saint-Germain-en-Laye, près de Paris.', 'Cour intérieure Palais des Rohan Strasbourg.jpg', 'Musée archéologique de Strasbourg', 6),
        // prettier-ignore
        p('Q663612', 'Opéra national du Rhin', 'monument', ['localCulture', 'monuments'], 48.5858, 7.75206, 2, 'L\'Opéra national du Rhin (OnR) ou simplement l\'Opéra du Rhin est une institution lyrique et chorégraphique française issue de la fusion en 1972 des ensembles de Strasbourg, Mulhouse et Colmar, fusion initiée par le comédien, metteur en scène et adjoint à…', 'Opera-national-rhin-logo.jpg', 'Opéra national du Rhin', 6),
        // prettier-ignore
        p('Q5412477', 'Palais des droits de l\'homme', 'monument', ['monuments', 'history', 'photo'], 48.59694, 7.77472, 2, 'Le Palais des droits de l\'homme est un édifice inauguré en 1995 à Strasbourg en France, conçu par l\'architecte britannique Richard Rogers pour accueillir la Cour européenne des droits de l\'homme.', 'Cour européenne des droits de l\'homme (Strasbourg) (2).jpg', 'Palais des droits de l\'homme', 6),
        // prettier-ignore
        p('Q3361224', 'Palais universitaire de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.5848, 7.76242, 2, 'Le palais universitaire de Strasbourg, familièrement appelé « palais u », est un bâtiment de style néo-Renaissance, construit entre 1879 et 1884 sous la direction de l\'architecte Otto Warth et inauguré par l\'empereur Guillaume Ier de Prusse en 1884.', 'Palais Universitaire, Strasbourg.jpg', 'Palais universitaire de Strasbourg', 6),
        // prettier-ignore
        p('Q2885001', 'Barrage Vauban', 'monument', ['monuments', 'history', 'photo'], 48.57944, 7.73806, 2, 'Le barrage Vauban, aussi appelé « Grande Écluse de fortification », est un pont-écluse classé monument historique situé à Strasbourg. On lui a donné d\'autres noms au cours de l\'histoire : écluse aux farines, pont-casemate.', 'Strasbourg Barrage Vauban après restauration 2012-01.jpg', 'Barrage Vauban', 5),
        // prettier-ignore
        p('Q655668', 'Cabinet des estampes et des dessins de Strasbourg', 'museum', ['museums', 'art'], 48.57497, 7.79057, 2, 'Le cabinet des estampes et des dessins de Strasbourg est une collection d\'arts graphiques faisant partie des Musées de la Ville de Strasbourg.', 'Strasbourg-Cabinet des Estampes et des Dessins.jpg', 'Cabinet des estampes et des dessins de Strasbourg', 5),
        // prettier-ignore
        p('Q1088203', 'Château de Pourtalès', 'monument', ['monuments', 'history', 'photo'], 48.6082, 7.8001, 2, 'Le château de Pourtalès (en alsacien : \'s Renouards Guet) s\'élève dans le parc du même nom, au nord-est de la Robertsau, l\'ancien faubourg maraîcher de la ville de Strasbourg.', 'Strasbourg Pourtalès 02.JPG', 'Château de Pourtalès', 5),
        // prettier-ignore
        p('Q3115137', 'Grande synagogue de la Paix', 'church', ['monuments', 'history'], 48.59024, 7.7567, 2, 'La grande synagogue de la Paix est un édifice cultuel et culturel consistorial juif qui accueille également un centre communautaire, siège de la communauté israélite de Strasbourg, et du grand-rabbinat du Bas-Rhin.', 'Strasbourg synagogue de la Paix février 2014.jpg', 'Grande synagogue de la Paix', 5),
        // prettier-ignore
        p('Q3389735', 'Hôtel de Hanau', 'monument', ['monuments', 'history', 'photo'], 48.58464, 7.75069, 2, 'L\'hôtel de Hanau est un monument historique situé place Broglie à Strasbourg, dans le département français du Bas-Rhin. C\'est aujourd\'hui l\'hôtel de ville de Strasbourg.', 'Strasbourg Hôtel de Hanau.jpg', 'Hôtel de Hanau', 5),
        // prettier-ignore
        p('Q2743795', 'Jardin botanique de l\'université de Strasbourg', 'park', ['nature', 'family'], 48.58294, 7.76806, 2, 'Le jardin botanique de l\'université de Strasbourg est un jardin botanique fondé en 1619 au sein de l\'ancienne Académie protestante de la ville, devenu deux ans plus tard université de Strasbourg.', 'Observatoire-Strasbourg.JPG', 'Jardin botanique de l\'université de Strasbourg', 5),
        // prettier-ignore
        p('Q15952911', 'Palais des Fêtes de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.5909, 7.74935, 2, 'Le palais des Fêtes, à l\'origine Sängerhaus en allemand aussi appelé Gsangverein par métonymie en alsacien, est une salle de spectacle strasbourgeoise de 1 200 places située dans le quartier de la Neustadt.', 'Strasbourg PalaisFêtes 01.jpg', 'Palais des Fêtes de Strasbourg', 5),
        // prettier-ignore
        p('Q3361167', 'Palais du Gouverneur militaire de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.5851, 7.75188, 2, 'Le palais du Gouverneur militaire de Strasbourg — aussi appelé hôtel du Gouverneur — est un bâtiment construit en 1754 à Strasbourg, classé en partie en 1931.', 'Strasbourg hotZweibrucken16.jpg', 'Palais du Gouverneur militaire de Strasbourg', 5),
        // prettier-ignore
        p('Q3389841', 'Place Gutenberg', 'monument', ['monuments', 'history', 'photo'], 48.58164, 7.74893, 2, 'La place Gutenberg (en alsacien Guteberriplatz ; en allemand Gutenbergplatz) est située dans la Grande Île de Strasbourg. Elle fut aménagée vers 1100.', 'Strasbourg place Gutenberg novembre 2013 04.jpg', 'Place Gutenberg', 5),
        // prettier-ignore
        p('Q3390435', 'Place de la République', 'monument', ['monuments', 'history', 'photo'], 48.58726, 7.75397, 2, 'La place de la République est située dans le quartier de la Neustadt (« nouvelle ville » en allemand) à Strasbourg.', 'Espace vert de la Place de la République, Strasbourg.jpg', 'Place de la République (Strasbourg)', 5),
        // prettier-ignore
        p('Q3397780', 'Ponts couverts', 'monument', ['monuments', 'history', 'photo'], 48.57989, 7.73953, 2, 'Les ponts couverts de Strasbourg constituent un ensemble de trois ponts enjambant l\'Ill au cœur du quartier de la Petite France. Entre les XIIIe et XVIIIe siècles, il y avait à cet endroit quatre ponts couverts.', null, 'Ponts couverts (Strasbourg)', 5),
        // prettier-ignore
        p('Q960259', 'Église Saint-Maurice de Strasbourg', 'church', ['monuments', 'history'], 48.58472, 7.77056, 2, 'L’église Saint-Maurice de Strasbourg se situe place Arnold, en bordure de l\'avenue de la Forêt-Noire, dans la Neustadt. Ancienne église de garnison catholique, elle est construite à la fin du XIXe siècle lors de l\'annexion.', 'Eglise Saint-Maurice de Strasbourg (26865233607).jpg', 'Église Saint-Maurice de Strasbourg', 5),
        // prettier-ignore
        p('Q739957', 'Le Vaisseau', 'experience', ['family', 'nature'], 48.57286, 7.77222, 2, 'Le Vaisseau est un centre de culture scientifique, technique et industrielle (CCSTI) situé à Strasbourg. Destiné aux enfants et jeunes de 3 à 15 ans, il dépend de la Collectivité européenne d\'Alsace.', null, 'Le Vaisseau', 4),
        // prettier-ignore
        p('Q3329373', 'Musée Tomi-Ungerer – Centre international de l\'illustration', 'museum', ['museums', 'history'], 48.58569, 7.75514, 2, 'Le musée Tomi-Ungerer – Centre international de l\'illustration, situé à Strasbourg, regroupe un fonds important de dessins, archives, jouets et revues donnés à sa ville natale par l\'artiste français Tomi Ungerer (1931-2019).', 'Strasbourg Musée Tomi Ungerer décembre 2012.JPG', 'Musée Tomi-Ungerer – Centre international de l\'illustration', 4),
        // prettier-ignore
        p('Q19963129', 'Mère Kinzig', 'monument', ['monuments', 'history', 'photo'], 48.57321, 7.8112, 2, 'La statue de la Mère Kinzig (en allemand : Mutter Kinzig) est située dans la ville allemande de Kehl. Faite en fonte, elle date de 1861. Elle représente une jolie femme nue, qui a été qualifiée de « plus belle fille de Kehl ».', 'Kehl Mutter Kinzig.jpg', 'Mère Kinzig', 4),
        // prettier-ignore
        p('Q14627749', 'Neue Bau', 'monument', ['monuments', 'history', 'photo'], 48.581, 7.74827, 2, 'Le Neue Bau est un monument historique du XVIe siècle, situé à Strasbourg. Il s\'agissait à l\'origine d\'une extension de l\'Hôtel de Ville. Il abrite aujourd\'hui la Chambre de commerce et d\'industrie de Strasbourg et celle régionale d’Alsace.', 'Strasbourg place Gutenberg Chambre de commerce et d\'industrie novembre 2013.jpg', 'Neue Bau', 4),
        // prettier-ignore
        p('Q15952921', 'Palais épiscopal de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.5846, 7.75321, 2, 'Le Palais épiscopal est un monument historique situé à Strasbourg, dans le département français du Bas-Rhin.', 'Strasbourg Eveché01.JPG', 'Palais épiscopal de Strasbourg', 4),
        // prettier-ignore
        p('Q3364190', 'Parc de l\'Orangerie', 'park', ['nature', 'family'], 48.59188, 7.776, 2, 'Le parc de l\'Orangerie est un parc public de la ville de Strasbourg. Il est situé en face du Palais de l’Europe et proche des autres institutions européennes dans le quartier de l\'Orangerie, au sein de la Neustadt. Sa superficie est de 26 hectares.', 'Absolute Pavillon Joséphine 01.jpg', 'Parc de l\'Orangerie', 4),
        // prettier-ignore
        p('Q2055982', 'Passerelle Mimram', 'monument', ['monuments', 'history', 'photo'], 48.56917, 7.80361, 2, 'La passerelle Mimram ou des Deux-Rives est une passerelle pour piétons et cyclistes qui relie les deux parties du jardin des Deux Rives situées de chaque côté du Rhin, entre la ville française de Strasbourg et la ville allemande de Kehl.', 'PasserelleMimram-J2R-RemiLEBLOND.jpg', 'Passerelle Mimram', 4),
        // prettier-ignore
        p('Q21295403', 'Place Broglie', 'monument', ['monuments', 'history', 'photo'], 48.58514, 7.75042, 2, 'La place Broglie (en allemand : Broglieplatz ; en dialecte alsacien aussi Bröjel ou Rossmärik) est une voie de Strasbourg.', 'Place broglie.JPG', 'Place Broglie', 4),
        // prettier-ignore
        p('Q3390470', 'Place de la Cathédrale', 'monument', ['monuments', 'history', 'photo'], 48.5815, 7.7502, 2, 'La place de la Cathédrale de Strasbourg (en allemand Münsterplatz, en dialecte alsacien Müensterplatz) est une des principales places de la ville. Elle se situe aux alentours de la cathédrale Notre-Dame.', '16 Place de la Chathédrale Strasbourg 20200124 005.jpg', 'Place de la Cathédrale (Strasbourg)', 4),
        // prettier-ignore
        p('Q1424061', 'Église Saint-Jean de Strasbourg', 'church', ['monuments', 'history'], 48.5844, 7.74028, 2, 'L’église Saint-Jean de Strasbourg est une église catholique dédiée à saint Jean Baptiste. Elle se trouve quai Saint-Jean dans le quartier de la Gare. L\'édifice fait l\'objet d\'une inscription au titre des monuments historiques depuis le 21 février 1946.', 'Église Saint-Jean-Baptiste Strasbourg 20230528 0177.jpg', 'Église Saint-Jean de Strasbourg', 4),
        // prettier-ignore
        p('Q17500421', 'Église de Tous-les-Saints de Strasbourg', 'church', ['monuments', 'history'], 48.59027, 7.78668, 2, 'L’église de Tous-les-Saints est une église orthodoxe russe situé à Strasbourg, en France. Elle est située dans le quartier du Conseil des XV au bord du canal de la Marne au Rhin.', 'Église orthodoxe de tous les saints de Strasbourg mai 2020.jpg', 'Église de Tous-les-Saints de Strasbourg', 4),
        // prettier-ignore
        p('Q15940346', 'Château Klinglin', 'monument', ['monuments', 'history', 'photo'], 48.53233, 7.71553, 2, 'Le château Klinglin est un monument historique situé à Illkirch-Graffenstaden, dans le département français du Bas-Rhin. Le château a été détruit pendant la Révolution. Il ne subsiste que le parc et le bâtiment de l\'orangerie.', 'Illkirch rteLyon 106 (2).JPG', 'Château Klinglin', 3),
        // prettier-ignore
        p('Q16964729', 'Château Vodou', 'museum', ['museums', 'history'], 48.58045, 7.72864, 2, 'Le Château Vodou (ou Château musée Vodou) est situé à Strasbourg dans le département du Bas-Rhin en Alsace.', 'Musée Vodou collection Arbogast Strasbourg mai 2014-02.jpg', 'Château Vodou', 3),
        // prettier-ignore
        p('Q3079006', 'Forêt de la Robertsau', 'park', ['nature', 'family'], 48.617, 7.817, 2, 'La forêt de la Robertsau est l\'une des deux forêts rhénanes — l\'autre étant la forêt du Neuhof — entourant la ville de Strasbourg en Alsace. Elle se trouve au nord de la ville, en bordure du Rhin.', 'Forêt de la Robertsau-Allée de la Digue.JPG', 'Forêt de la Robertsau', 3),
        // prettier-ignore
        p('Q3162543', 'Jardin des Deux-Rives', 'park', ['nature', 'family'], 48.5693, 7.8029, 2, 'Le jardin des Deux-Rives (allemand : Garten der zwei Ufer) est un parc public transfrontalier entre la ville de Strasbourg en France et la ville de Kehl en Allemagne. Il est situé de part et d\'autre du Rhin avec une passerelle pour relier les deux parties.', 'PasserelleMimram-J2R-RemiLEBLOND.jpg', 'Jardin des Deux-Rives', 3),
        // prettier-ignore
        p('Q3391658', 'Planétarium de Strasbourg', 'experience', ['family', 'nature'], 48.5833, 7.76778, 2, 'Le Planétarium du Jardin des Sciences est un planétarium situé dans le quartier de la Neustadt à Strasbourg, plus précisément au cœur du campus historique. Il dépend du Jardin des Sciences de l\'Université de Strasbourg.', 'Planétarium - crédit photo jds-unistra.jpg', 'Planétarium de Strasbourg', 3),
        // prettier-ignore
        p('Q1789295', 'Synagogue de Wolfisheim', 'church', ['monuments', 'history'], 48.58333, 7.66733, 2, 'La synagogue de Wolfisheim, située rue du Milieu, a été construite en 1894 en grès des Vosges et a été préservée de la destruction pendant la Seconde Guerre mondiale.', 'Synagogue de Wolfisheim.JPG', 'Synagogue de Wolfisheim', 3),
        // prettier-ignore
        p('Q1101504', 'Église Saint-Louis de Strasbourg', 'church', ['monuments', 'history'], 48.57833, 7.74556, 2, 'L’église Saint-Louis de Strasbourg est située rue Saint-Louis, dans le quartier du Finkwiller. De style baroque, elle est affectée au culte catholique.', 'Strasbourg-Eglise Saint-Louis (1).jpg', 'Église Saint-Louis de Strasbourg', 3),
        // prettier-ignore
        p('Q3586133', 'Église réformée du Bouclier', 'church', ['monuments', 'history'], 48.58064, 7.74418, 2, 'L\'église réformée du Bouclier – parfois appelée « temple du Bouclier » – est une église de culte protestant réformé située en plein cœur de Strasbourg. Elle est rattachée à l’Union des Églises protestantes d\'Alsace et de Lorraine (UEPAL).', 'Strasbourg église réformée du Bouclier août 2013.jpg', 'Église réformée du Bouclier', 3),
        // prettier-ignore
        p('Q2943268', 'Cave historique des hospices de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.57578, 7.74639, 2, 'La cave historique des hospices de Strasbourg est une cave à vin médiévale de 1 200 m2 du XIVe siècle, du vignoble d\'Alsace, construite entre 1393 et 1395, dans l\'enceinte de l\'hôpital civil de Strasbourg, inscrit aux monuments historiques depuis 1929.', 'Wine Cellar (31618900010).jpg', 'Cave historique des hospices de Strasbourg', 2),
        // prettier-ignore
        p('Q18380188', 'Chapelle de la Toussaint', 'church', ['monuments', 'history'], 48.58735, 7.74537, 2, 'La chapelle de la Toussaint est située dans l\'enceinte de la clinique de la Toussaint dans la rue du même nom (quartier des Halles) à Strasbourg.', 'Strasbourg ChToussaint 01.JPG', 'Chapelle de la Toussaint (Strasbourg)', 2),
        // prettier-ignore
        p('Q18379997', 'Chapelle des Diaconesses de Strasbourg', 'church', ['monuments', 'history'], 48.57701, 7.7439, 2, 'La chapelle des Diaconesses ou chapelle du Diaconat est située rue Sainte-Élisabeth dans le quartier du Finkwiller à Strasbourg. Cette chapelle sert aux Diaconesses de Strasbourg.', 'Strasbourg chapelle des Diaconnesses février 2014 02.jpg', 'Chapelle des Diaconesses de Strasbourg', 2),
        // prettier-ignore
        p('Q2972449', 'Cimetière Nord de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.61, 7.7748, 2, 'Le Cimetière Nord est un cimetière situé dans le quartier de la Robertsau à Strasbourg.', 'Cimetière Nord de Strasbourg (7).jpg', 'Cimetière Nord de Strasbourg', 2),
        // prettier-ignore
        p('Q206263', 'Citadelle de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.57735, 7.77334, 2, 'La citadelle de Strasbourg est un ouvrage de fortification militaire construit à Strasbourg sous la direction de Vauban et Jacques Tarade entre 1681 et 1685, après l’annexion de la ville par le royaume de France en 1681.', 'Citadelle de Strasbourg - plan relief 1863.jpg', 'Citadelle de Strasbourg', 2),
        // prettier-ignore
        p('Q771407', 'Lac du Baggersee', 'park', ['nature', 'family'], 48.54333, 7.74528, 2, 'Le lac du Baggersee est un lac artificiel situé sur la commune d\'Illkirch-Graffenstaden, à 5 km du centre-ville de Strasbourg. Le lac est une ancienne gravière aménagée et dotée d\'une plage.', 'Baggersee, view to the northern part - panoramio.jpg', 'Lac du Baggersee', 2),
        // prettier-ignore
        p('Q14628592', 'Maison des Tanneurs', 'monument', ['monuments', 'history', 'photo'], 48.58144, 7.74182, 2, 'La Maison des Tanneurs est une maison à colombages alsacienne située dans le quartier de la Petite France à Strasbourg. Érigée en 1572, lors de la Renaissance strasbourgeoise, elle est classée aux monuments historiques depuis le 7 mars 1927.', 'Miroir parfait.JPG', 'Maison des Tanneurs (Strasbourg)', 2),
        // prettier-ignore
        p('Q4917235', 'Mikvé de Bischheim', 'monument', ['monuments', 'history', 'photo'], 48.6147, 7.7553, 2, 'Le mikvé de Bischheim est un monument historique situé à Bischheim, dans le département français du Bas-Rhin.', 'Miqvé de la Cour des Boecklin.jpg', 'Mikvé de Bischheim', 2),
        // prettier-ignore
        p('Q3330101', 'Musée de minéralogie de Strasbourg', 'museum', ['museums', 'history'], 48.5835, 7.76318, 2, 'Le Musée de minéralogie de Strasbourg est un musée de minéralogie français installé depuis 1890 sur le site de l\'ancienne université impériale et aujourd\'hui au cœur du campus central de Strasbourg.', 'Musée de minéralogie-Strasbourg.jpg', 'Musée de minéralogie de Strasbourg', 2),
        // prettier-ignore
        p('Q16509945', 'Parc de l\'Étoile', 'park', ['nature', 'family'], 48.57357, 7.75467, 2, 'Le parc de l’Étoile est un parc public de la ville de Strasbourg, situé au centre de la place du même nom, dans le nord du quartier de Neudorf. Il fait le lien entre le Neudorf et le centre-ville.', 'Strasbourg panorama place de l\'Etoile janvier 2013 02.jpg', 'Parc de l\'Étoile', 2),
        // prettier-ignore
        p('Q3364343', 'Parc du Contades', 'park', ['nature', 'family'], 48.59072, 7.75825, 2, 'Le parc du Contades est un parc public de la ville de Strasbourg. Situé dans la Neustadt, il a été créé en 1764 par le Maréchal Louis Georges Érasme de Contades sur l’emplacement d’un ancien champ de tir (« Schiessrain »).', 'Contades strasbourg.JPG', 'Parc du Contades (Strasbourg)', 2),
        // prettier-ignore
        p('Q3390585', 'Place du Château', 'monument', ['monuments', 'history', 'photo'], 48.58138, 7.75142, 2, 'La place du Château (en allemand standard et en dialecte alsacien Schlossplatz) est située dans la Grande Île de Strasbourg. Construite en 1215, elle change plusieurs fois de nom.', 'Place du Château @ Observatory @ Cathédrale Notre-Dame de Strasbourg @ Strasbourg (31708509068).jpg', 'Place du Château (Strasbourg)', 2),
        // prettier-ignore
        p('Q3508011', 'Synagogue consistoriale de la rue Sainte-Hélène', 'church', ['monuments', 'history'], 48.58197, 7.74483, 2, 'La première synagogue consistoriale de Strasbourg était un édifice religieux, situé 14 rue Sainte-Hélène, au cœur de la cité.', 'Strasbourg synagogue rue Sainte Hélène extérieur 1890.jpg', 'Synagogue consistoriale de la rue Sainte-Hélène (Strasbourg 1834-1898)', 2),
        // prettier-ignore
        p('Q14627731', 'Bains municipaux de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.58353, 7.75974, 2, 'Les Bains municipaux de Strasbourg sont un établissement municipal de bains publics installé boulevard de la Victoire dans le quartier de la Neustadt à Strasbourg.', 'Bains municipaux (Strasbourg).jpg', 'Bains municipaux de Strasbourg', 1),
        // prettier-ignore
        p('Q26904321', 'Cité-jardin Ungemach', 'park', ['nature', 'family'], 48.5969, 7.76516, 2, 'La cité-jardin Ungemach est une cité-jardin créée au début des années 1920 et située dans le quartier du Wacken, au nord de Strasbourg.', 'Cité-jardin Ungemach-Strasbourg(13).jpg', 'Cité-jardin Ungemach', 1),
        // prettier-ignore
        p('Q14627758', 'Enceinte de Strasbourg', 'monument', ['monuments', 'history', 'photo'], 48.57333, 7.75222, 2, 'L\'enceinte de Strasbourg est un ensemble de constructions militaires (murs crénelés, fossés, tours, bastions, forts) destiné à protéger la ville d\'une attaque ennemie.', 'Absolute Strasbourg 1644 Merian 01.jpg', 'Enceinte de Strasbourg', 1),
        // prettier-ignore
        p('Q16303725', 'Musée Adolf-Michaelis', 'museum', ['museums', 'history'], 48.58478, 7.76242, 2, 'Le musée Adolf-Michaelis — ou gypsothèque de Strasbourg — est un musée qui conserve la collection de l’institut d’archéologie classique de l’université de Strasbourg.', 'Logo Musée Adolphe Michaelis.png', 'Musée Adolf-Michaelis', 1),
        // prettier-ignore
        p('Q16510049', 'Parc du Heyritz', 'park', ['nature', 'family'], 48.57281, 7.74548, 2, 'Le parc du Heyritz est un parc public de la ville de Strasbourg, situé à proximité de l\'hôpital civil et de la place de l’Étoile et bordé par le bassin de l\'Hôpital.', 'Heyritz 6.JPG', 'Parc du Heyritz', 1),
        // prettier-ignore
        p('Q16964737', 'Passerelle de l\'Abreuvoir', 'monument', ['monuments', 'history', 'photo'], 48.58139, 7.75472, 2, 'La passerelle de l\'Abreuvoir est un petit pont métallique qui enjambe l\'Ill à Strasbourg, dans le quartier de la Krutenau. Reliant la ruelle de l\'Abreuvoir au quai des Bateliers, en face du no 34, elle est réservée aux piétons et aux cyclistes.', 'Strasbourg passerelle de l\'Abreuvoir août 2013.jpg', 'Passerelle de l\'Abreuvoir', 1),
        // prettier-ignore
        p('Q3389724', 'Place Benjamin-Zix', 'monument', ['monuments', 'history', 'photo'], 48.58134, 7.74217, 2, 'La place Benjamin-Zix est une place de Strasbourg, située dans le quartier de la Petite France.', 'Strasbourg-Place Benjamin-Zix.jpg', 'Place Benjamin-Zix', 1),
        // prettier-ignore
        p('Q3390204', 'Place d\'Austerlitz', 'monument', ['monuments', 'history', 'photo'], 48.57786, 7.75347, 2, 'La Place d\'Austerlitz est située à Strasbourg, dans le quartier de la Bourse, qui est englobé dans le quartier Bourse - Esplanade - Krutenau, au sud de la Grande Île.', 'Strasbourg place d\'Austerlitz février 2014-3.jpg', 'Place d\'Austerlitz', 1),
        // prettier-ignore
        p('Q3390305', 'Place de l\'Homme-de-Fer', 'monument', ['monuments', 'history', 'photo'], 48.58417, 7.74472, 2, 'La place de l’Homme-de-Fer (en alsacien Isernemannsplatz, en allemand Eisernermannsplatz) est une place du centre-ville de Strasbourg, située à l’extrémité nord de la place Kléber.', null, 'Place de l\'Homme-de-Fer', 1),
        // prettier-ignore
        p('Q16670302', 'Place des Bateliers', 'monument', ['monuments', 'history', 'photo'], 48.58094, 7.75581, 2, 'La place des Bateliers, est une place de la ville de Strasbourg, en France.', null, 'Place des Bateliers', 1),
        // prettier-ignore
        p('Q15712293', 'Place du Corbeau', 'monument', ['monuments', 'history', 'photo'], 48.57925, 7.75138, 2, 'La place du Corbeau est une place de Strasbourg.', '2011.09.17.155201 View south cathedral Strasbourg.jpg', 'Place du Corbeau', 1),
        // prettier-ignore
        p('Q3390643', 'Place du Marché-Gayot', 'monument', ['monuments', 'history', 'photo'], 48.5825, 7.75306, 2, 'La place du Marché-Gayot (en alsacien : Am Verbrennte Hof, « près de la cour brûlée ») est une des places emblématiques des quartiers historiques de Strasbourg classés en 1988 par l\'UNESCO au titre du patrimoine mondial de l\'humanité sous l\'appellation «…', 'Absolute Pl Marche Gayot 01.JPG', 'Place du Marché-Gayot', 1),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('toulouse');
    return {
      city: {
        key: 'toulouse',
        name: 'Toulouse',
        aliases: ['toulouse'],
        center: { latitude: 43.6045, longitude: 1.444 },
        timezone: 'Europe/Paris',
      },
      places: [
        // prettier-ignore
        p('Q738044', 'Stadium de Toulouse', 'monument', ['sport', 'monuments'], 43.5833, 1.43406, 3, 'Le Stadium de Toulouse, précédemment appelé Stadium municipal, est la plus grande enceinte sportive de Toulouse. Ses 33 150 places assises en font le treizième stade français en 2016.', 'Stadium-Lory.jpg', 'Stadium de Toulouse', 42),
        // prettier-ignore
        p('Q1094325', 'Cité de l\'espace', 'museum', ['museums', 'history'], 43.58696, 1.49316, 2, 'La Cité de l\'espace est un centre de culture scientifique français, inaugurée à Toulouse (Haute-Garonne) en juin 1997. Il est orienté vers l\'espace et la conquête spatiale, consacré autant à l\'astronomie qu\'à l\'astronautique.', 'CiteEspace-horiz.png', 'Cité de l\'espace', 28),
        // prettier-ignore
        p('Q1010268', 'Basilique Saint-Sernin de Toulouse', 'church', ['monuments', 'history'], 43.60849, 1.44213, 2, 'La basilique Saint-Sernin est le plus important édifice religieux catholique de Toulouse, chef-lieu de la région Occitanie. Elle se situe au cœur de la place du même nom.', 'Basilique Saint-Sernin de Toulouse - exposition ouest-1-.jpg', 'Basilique Saint-Sernin de Toulouse', 24),
        // prettier-ignore
        p('Q2737833', 'Cathédrale Saint-Étienne de Toulouse', 'church', ['monuments', 'history'], 43.5999, 1.4504, 2, 'La cathédrale Saint-Étienne de Toulouse est une cathédrale catholique romaine du centre historique de Toulouse, dans le département de la Haute-Garonne en France. Elle a donné son nom au quartier qui l\'entoure. On ne connaît pas les origines de la cathédrale.', 'Façade de la cathédrale Saint-Étienne de Toulouse.jpg', 'Cathédrale Saint-Étienne de Toulouse', 20),
        // prettier-ignore
        p('Q422', 'Muséum de Toulouse', 'museum', ['museums', 'history'], 43.59415, 1.4494, 2, 'Le muséum d\'histoire naturelle de Toulouse (MHNT) est un musée d’histoire naturelle et d’ethnologie situé dans le Jardin des Plantes de Toulouse, quartier de Busca-Montplaisir. Ses collections représentent environs deux millions et demi d\'items.', 'Logo museum 100px.gif', 'Muséum de Toulouse', 19),
        // prettier-ignore
        p('Q2013009', 'Observatoire de Toulouse', 'monument', ['monuments', 'history', 'photo'], 43.61233, 1.46278, 2, 'L\'observatoire de Toulouse est un observatoire astronomique français, fondé en 1733 dans la ville de Toulouse par l\'académie des sciences, inscriptions et belles-lettres de Toulouse.', 'Observatoire de Toulouse.jpg', 'Observatoire de Toulouse', 17),
        // prettier-ignore
        p('Q2887166', 'Basilique Notre-Dame de la Daurade', 'church', ['monuments', 'history'], 43.60083, 1.43972, 2, 'La basilique Notre-Dame de la Daurade, dite aussi Sainte-Marie de la Daurade, est une église toulousaine ayant titre de basilique mineure. Elle se situe le long des quais de la Garonne, près de la place et du port du même nom.', '31 - Toulouse - Basilique de la Daurade - Façade.jpg', 'Basilique Notre-Dame de la Daurade', 15),
        // prettier-ignore
        p('Q1376', 'Musée Saint-Raymond', 'museum', ['museums', 'history'], 43.60787, 1.44112, 2, 'Le musée Saint-Raymond, musée d\'Archéologie de Toulouse, ou plus simplement musée Saint-Raymond, anciennement musée des Antiques, est le musée archéologique de Toulouse ouvert en 1892.', 'Musée Saint-Raymond - Toulouse.jpg', 'Musée Saint-Raymond', 14),
        // prettier-ignore
        p('Q2759640', 'Couvent des Jacobins de Toulouse', 'church', ['monuments', 'history'], 43.60389, 1.44021, 2, 'Le couvent des Jacobins de Toulouse est un édifice religieux situé dans le centre de la ville de Toulouse, en France, à mi-chemin entre le Capitole et la Garonne, juste à côté du lycée Pierre-de-Fermat.', 'Couvent des Jacobins de Toulouse.jpg', 'Couvent des Jacobins de Toulouse', 12),
        // prettier-ignore
        p('Q1460090', 'Pont Neuf', 'monument', ['monuments', 'history', 'photo'], 43.59944, 1.43972, 2, 'Le pont Neuf est un pont de Toulouse sur la Garonne, il relie la place du Pont-Neuf à la rue de la République. Construit aux XVIe et XVIIe siècles il est, en dépit de son nom, le plus vieux pont de la ville franchissant la Garonne.', 'Le Pont-Neuf de Toulouse.jpg', 'Pont Neuf (Toulouse)', 10),
        // prettier-ignore
        p('Q3580780', 'Église Notre-Dame du Taur', 'church', ['monuments', 'history'], 43.6056, 1.44291, 2, 'L\'église Notre-Dame du Taur est un édifice religieux catholique, qui se trouve au no 12 bis rue du Taur, entre la place du Capitole et la basilique Saint-Sernin, dans le centre-ville de Toulouse.', '31 - Eglise Notre-Dame du Taur - Facade.jpg', 'Église Notre-Dame du Taur', 10),
        // prettier-ignore
        p('Q167182', 'Musée Georges-Labit', 'museum', ['museums', 'history'], 43.59112, 1.45846, 2, 'Le musée Georges-Labit est un musée municipal de Toulouse consacré aux arts asiatiques.', 'Musée Georges Labit.jpg', 'Musée Georges-Labit', 9),
        // prettier-ignore
        p('Q3162611', 'Jardin japonais de Toulouse', 'park', ['nature', 'family'], 43.6119, 1.43234, 2, 'Le jardin japonais Pierre-Baudis de Toulouse est un parc classé jardin remarquable de France se situant au nord du centre-ville de Toulouse en France, dans le quartier Compans-Caffarelli.', 'Lac et pavillon du thé.jpg', 'Jardin japonais de Toulouse', 7),
        // prettier-ignore
        p('Q2968376', 'Le Château d\'eau', 'monument', ['monuments', 'history', 'photo'], 43.59869, 1.43693, 2, 'Le Château d’eau est une tour en briques située à la jonction du cours Dillon et du Pont-Neuf, à Toulouse.', 'Chateau d\'eau Laganne.jpg', 'Le Château d\'eau', 7),
        // prettier-ignore
        p('Q1520861', 'Pont des Catalans', 'monument', ['monuments', 'history', 'photo'], 43.60346, 1.42803, 2, 'Le pont des Catalans est un pont toulousain traversant la Garonne. C\'est un pont en arc et pierre et béton armé inauguré en 1908. On doit sa construction à l\'architecte Paul Séjourné.', 'Pont des Catalans nuit.JPG', 'Pont des Catalans', 7),
        // prettier-ignore
        p('Q3162572', 'Jardin des Plantes', 'park', ['nature', 'family'], 43.5929, 1.4511, 2, 'Le jardin des Plantes est un jardin public de Toulouse, chef-lieu de la région Occitanie, dans le Midi de la France. Il s\'agissait d\'un jardin des plantes et il en a conservé le nom mais pas le statut.', '(Toulouse) \'La Femme au paon\' by Falguière, \'Jardin des plantes\'.jpg', 'Jardin des Plantes (Toulouse)', 6),
        // prettier-ignore
        p('Q3230368', 'Les Abattoirs', 'museum', ['museums', 'art'], 43.6009, 1.42954, 2, 'Les Abattoirs, Musée - Frac Occitanie Toulouse est une institution culturelle d\'art moderne et contemporain située à Toulouse.', 'Les abattoirs - Musée d\'art moderne de Toulouse.jpg', 'Les Abattoirs', 6),
        // prettier-ignore
        p('Q3100560', 'Ponts-Jumeaux', 'monument', ['monuments', 'history', 'photo'], 43.61111, 1.41944, 2, 'L\'appellation Ponts-Jumeaux désigne différentes entités liées à Toulouse : un ensemble de trois ponts inscrits au titre des monuments historiques, un quartier de Toulouse, un échangeur autoroutier et un ancien stade.', 'Ponts-Jumeaux Toulouse.jpg', 'Ponts-Jumeaux', 6),
        // prettier-ignore
        p('Q3580740', 'Église Notre-Dame de la Dalbade', 'church', ['monuments', 'history'], 43.59763, 1.44247, 2, 'L’église Notre-Dame de la Dalbade est un lieu de culte catholique qui se situe rue de la Dalbade dans le quartier des Carmes à Toulouse en France. Il ne faut pas la confondre avec la basilique de la Daurade sur le quai du même nom.', 'Façade de Notre-Dame de la Dalbade.jpg', 'Église Notre-Dame de la Dalbade', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bologna');
    return {
      city: {
        key: 'bologna',
        name: 'Bologne',
        aliases: ['bologne', 'bologna'],
        center: { latitude: 44.5, longitude: 11.35 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q810103', 'Basilique San Petronio de Bologne', 'church', ['monuments', 'history'], 44.49278, 11.34361, 2, 'La basilique San Petronio (Basilica di San Petronio en italien) est une basilique d\'architecture gothique située sur la Piazza Maggiore à Bologne en Italie. Elle est dédiée à saint Pétrone, évêque au Ve siècle devenu saint patron de la ville.', 'Bologna italy basilica di San Petronio.jpg', 'Basilique San Petronio de Bologne', 22),
        // prettier-ignore
        p('Q994471', 'Fontaine de Neptune', 'monument', ['monuments', 'history', 'photo'], 44.49428, 11.34268, 2, 'La fontaine de Neptune (italien : fontana del Nettuno), ou le Géant, est une fontaine allégorique monumentale de style maniériste du XVIe siècle, de la Piazza del Nettuno à Bologne, en Émilie-Romagne, en Italie, dédiée au dieu Neptune de la mythologie…', 'Fontana del Nettuno, Bologna.jpg', 'Fontaine de Neptune (Bologne)', 19),
        // prettier-ignore
        p('Q634917', 'Piazza Maggiore', 'monument', ['monuments', 'history', 'photo'], 44.5, 11.35, 2, 'La Piazza Maggiore (la « Grande Place »),(« Piâza Mażåur » en Bolonais) est la principale place de Bologne, autour de laquelle se trouvent les plus importants édifices de la ville datant de la période médiévale.', 'Bologna-vista02.jpg', 'Piazza Maggiore', 18),
        // prettier-ignore
        p('Q1103550', 'Pinacothèque nationale de Bologne', 'museum', ['museums', 'art'], 44.49771, 11.35354, 2, 'La pinacothèque nationale de Bologne (italien : Pinacoteca nazionale di Bologna est le musée principal de la ville de Bologne, en Émilie-Romagne.', 'Pinacoteca nazionale di bologna 00.JPG', 'Pinacothèque nationale de Bologne', 16),
        // prettier-ignore
        p('Q810107', 'Basilique Santo Stefano de Bologne', 'church', ['monuments', 'history'], 44.49216, 11.34885, 2, 'La basilique Santo Stefano (en français : Saint-Étienne) de Bologne (Émilie-Romagne, Italie), élevée à son origine hors les murs de la ville romaine de Bononia, à la croisée de la via Æmilia et de la via Flaminia minore — aujourd’hui en plein centre-ville,…', 'Veduta dell\'abbazia di Santo Stefano, Bologna.jpg', 'Basilique Santo Stefano de Bologne', 12),
        // prettier-ignore
        p('Q157818', 'Palais des Notaires', 'monument', ['monuments', 'history', 'photo'], 44.49346, 11.34251, 2, 'Le palais des Notaires (en italien, Palazzo dei Notai) est un édifice historique situé sur la Piazza Maggiore à Bologne. Il fut construit en 1381 par la société des Notaires dans le but d\'en faire leur siège.', 'Palazzo dei Notai.01.jpg', 'Palais des Notaires', 10),
        // prettier-ignore
        p('Q3671680', 'Cimetière monumental de la chartreuse de Bologne', 'monument', ['monuments', 'history', 'photo'], 44.4964, 11.3095, 2, 'Le cimetière monumental de la chartreuse de Bologne (en italien, Cimitero monumentale della Certosa di Bologna ) est un cimetière de Bologne en Italie.', 'Entrata Certosa Bologna.JPG', 'Cimetière monumental de la chartreuse de Bologne', 9),
        // prettier-ignore
        p('Q1476981', 'Palais de l\'Archiginnasio', 'monument', ['monuments', 'history', 'photo'], 44.4922, 11.3435, 2, 'Le palais de l\'Archiginnasio (en italien : Palazzo dell\'Archiginnasio) est un édifice de style Renaissance datant du XVIe siècle situé à Bologne en Émilie-Romagne, Italie du nord.', 'BO-Archiginnasio.jpg', 'Palais de l\'Archiginnasio', 9),
        // prettier-ignore
        p('Q16511590', 'Tour Asinelli', 'monument', ['monuments', 'history', 'photo'], 44.4942, 11.3467, 2, 'La tour Asinelli (en italien : torre degli Asinelli) est une tour de Bologne, en Italie. Avec sa tour jumelle Garisenda, elles sont l\'un des symboles de la ville.', '2tours bologne 082005.jpg', 'Tour Asinelli', 9),
        // prettier-ignore
        p('Q3671020', 'Basilique Saint-Martin de Bologne', 'church', ['monuments', 'history'], 44.49725, 11.34659, 2, 'La basilique Saint-Martin-Majeur (en italien : basilica di San Martino Maggiore), ou simplement basilique Saint-Martin, se dresse sur la piazza San Martino, dans le centre historique de Bologne. La paroisse est dirigée par les pères carmélites.', 'San martino maggiore, bologna 01.JPG', 'Basilique Saint-Martin de Bologne', 8),
        // prettier-ignore
        p('Q672894', 'Basilique San Francesco', 'church', ['monuments', 'history'], 44.495, 11.33528, 2, 'La basilique San Francesco est une basilique mineure franciscaine du quartier nord-ouest de Bologne, près des fortifications dei Torresotti (actuelle Porta Nova) et qui date du XIIIe siècle. Sa façade donne sur la piazza de Marchi.', 'Chiesa di S. Francesco, Bologna. Facciata.jpg', 'Basilique San Francesco (Bologne)', 8),
        // prettier-ignore
        p('Q1084955', 'Palais Magnani', 'monument', ['monuments', 'history', 'photo'], 44.5075, 11.35138, 2, 'Le palais Magnani est l\'un des palais de la ville de Bologne.', 'Palazzo Magnani, Bologna, Italia.jpg', 'Palais Magnani', 8),
        // prettier-ignore
        p('Q1021897', 'Basilique Santa Maria dei Servi', 'church', ['monuments', 'history'], 44.4917, 11.3526, 2, 'La basilique Santa Maria dei Servi est une basilique catholique de Bologne, en Italie.', 'BO-chiesadeiservi.jpg', 'Basilique Santa Maria dei Servi (Bologne)', 7),
        // prettier-ignore
        p('Q3330623', 'Musée international et bibliothèque de la Musique', 'museum', ['museums', 'history'], 44.4927, 11.3501, 2, 'Le musée international et bibliothèque de la Musique de Bologne est l\'aboutissement d’un projet culturel engagé par la municipalité avec la contribution du Cabinet présidentiel et du ministère de la Culture.', 'Museomusicalogo.jpg', 'Musée international et bibliothèque de la Musique (Bologne)', 7),
        // prettier-ignore
        p('Q23946718', 'Palais Davia Bargellini', 'monument', ['monuments', 'history', 'photo'], 44.49226, 11.35189, 2, 'Le palais Davia Bargellini est un palais de style baroque situé sur la Strada Maggiore, dans le centre de Bologne, en Italie. Il accueille actuellement le musée Davia Bargellini.', 'Palazzo Bargellini, Bologna.jpg', 'Palais Davia Bargellini', 7),
        // prettier-ignore
        p('Q18386174', 'Palais Malvezzi Campeggi', 'monument', ['monuments', 'history', 'photo'], 44.49583, 11.34918, 2, 'Le palais Malvezzi Campeggi (Palazzo Malvezzi Campeggi) est un palais Renaissance situé Via Zamboni, à l\'angle sud-ouest de la Via Marsala, au centre de Bologne. Il est situé en face de la basilique San Giacomo Maggiore et juste au nord-est du palais Magnani.', 'Bologna, palazzo malvezzi campeggi 01.JPG', 'Palais Malvezzi Campeggi', 7),
        // prettier-ignore
        p('Q28772011', 'Palais Pepoli', 'monument', ['monuments', 'history', 'photo'], 44.49256, 11.34667, 2, 'Le Palazzo Pepoli (communément appelé Palazzo Pepoli Vecchio pour le distinguer du Palazzo Pepoli Campogrande) est un bâtiment historique situé dans le centre de Bologne près des deux tours, via Castiglione.', 'Museo della storia di Bologna abc2.jpg', 'Palais Pepoli', 7),
        // prettier-ignore
        p('Q3890540', 'Palais municipal', 'monument', ['monuments', 'history', 'photo'], 44.50091, 11.37082, 2, 'Le palais municipal (Palazzo Municipale en italien), appelé initialement le Palazzo del Corte de Ferrare est situé sur la Piazza del Municipio.', 'Ferrara Palazzo Municipale.jpg', 'Palais municipal (Ferrare)', 7),
        // prettier-ignore
        p('Q3685212', 'San Michele in Bosco', 'church', ['monuments', 'history'], 44.4809, 11.34206, 2, 'San Michele in Bosco est un complexe religieux à Bologne, en Italie, qui comprend l’église du même nom et un monastère olivétain.', 'BO-Bologna-1954-San-Michele-in-Bosco.jpg', 'San Michele in Bosco', 7),
        // prettier-ignore
        p('Q16251602', 'Arco del Meloncello', 'monument', ['monuments', 'history', 'photo'], 44.49012, 11.31098, 2, 'L\'Arco del Meloncello est une structure rococo du XVIIIe siècle à Bologne, qui forme un portique piéton au-dessus de la route (d\'où une arche) ; il fait partie du Portico di San Luca, une longue arcade qui abritait le chemin allant de la cathédrale de…', 'Meloncello.jpg', 'Arco del Meloncello', 6),
        // prettier-ignore
        p('Q18129123', 'Palais Albergati', 'monument', ['monuments', 'history', 'photo'], 44.48994, 11.33478, 2, 'Le Palazzo Albergati est un palais Renaissance situé dans le centre de Bologne, en Italie.', 'Palazzo Albergati Bologna.JPG', 'Palais Albergati', 6),
        // prettier-ignore
        p('Q18129129', 'Palais de la Caisse d\'épargne', 'monument', ['monuments', 'history', 'photo'], 44.49165, 11.34598, 2, 'Le Palais de la Caisse d\'épargne de Bologne (en italien : Palazzo della Cassa di Risparmio) est un édifice de style éclectique de la fin du XIXe siècle situé au cœur de Bologne, entre la Via Farini et la Piazza Minghetti.', 'Palazzo di Residenza della Cassa di Risparmio di Bologna, Bologna (26077931373).jpg', 'Palais de la Caisse d\'épargne (Bologne)', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('turin');
    return {
      city: {
        key: 'turin',
        name: 'Turin',
        aliases: ['turin', 'torino'],
        center: { latitude: 45.0667, longitude: 7.7 },
        heart: { latitude: 45.07105, longitude: 7.6855 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q62149', 'Juventus Stadium', 'monument', ['sport', 'monuments'], 45.10944, 7.64111, 3, 'Le Juventus Stadium, également connu sous le nom commercial Allianz Stadium, est un stade de football situé dans la ville italienne de Turin, dans le Piémont, qui accueille les matchs à domicile de la Juventus Football Club.', 'Juventus v Real Madrid, Champions League, Stadium, Turin, 2013.jpg', 'Juventus Stadium', 52),
        // prettier-ignore
        p('Q19877', 'Musée égyptologique de Turin', 'museum', ['museums', 'history'], 45.06833, 7.68444, 3, 'Le musée égyptien de Turin (en italien : Museo egizio), ou « musée des Antiquités égyptiennes de Turin », possède l\'une des plus importantes collections égyptologiques du monde.', 'Museo Egizio di Torino - Logo (Italia, 2015).svg', 'Musée égyptologique de Turin', 36),
        // prettier-ignore
        p('Q958699', 'Cathédrale Saint-Jean-Baptiste de Turin', 'church', ['monuments', 'history'], 45.07332, 7.68544, 3, 'La cathédrale Saint-Jean-Baptiste de Turin (en Italien : Cattedrale di San Giovanni Battista) est la principale église de Turin, en Italie. Elle a également été appelée église métropolitaine Saint-Jean de Turin.', 'Duomo (Turin) 01.jpg', 'Cathédrale Saint-Jean-Baptiste de Turin', 33),
        // prettier-ignore
        p('Q1145261', 'Basilique de Superga', 'church', ['monuments', 'history'], 45.08083, 7.76778, 3, 'La basilique de Superga est une basilique mineure de Turin, œuvre de l\'architecte baroque italien Filippo Juvarra.', 'Basilica di Superga (Turin).jpg', 'Basilique de Superga', 31),
        // prettier-ignore
        p('Q19824', 'Palais royal', 'monument', ['monuments', 'history', 'photo'], 45.0727, 7.686, 3, 'Le palais royal de Turin (en italien, Palazzo Reale di Torino), est un édifice historique italien de la ville de Turin dans le Piémont. Il fait partie de l\'ensemble des résidences de la famille royale de Savoie, classées au patrimoine mondial depuis 1997.', 'Torino - Palazzo Reale - 1.jpg', 'Palais royal (Turin)', 30),
        // prettier-ignore
        p('Q19826', 'Palais Madame', 'monument', ['monuments', 'history', 'photo'], 45.07105, 7.6855, 2, 'Le palais Madame (en italien, Palazzo Madama) est un palais situé à Turin (Piémont, Italie).', 'Palazzo Madama, Torino crop.jpg', 'Palais Madame (Turin)', 22),
        // prettier-ignore
        p('Q19829', 'Palais Carignan', 'monument', ['monuments', 'history', 'photo'], 45.06889, 7.68611, 2, 'Le palais Carignan (en italien : Palazzo Carignano) est un palais baroque situé à Turin, au Piémont en Italie.', 'Torino Palazzo Carignano Esterno 1.jpg', 'Palais Carignan', 21),
        // prettier-ignore
        p('Q19830', 'Château du Valentino', 'monument', ['monuments', 'history', 'photo'], 45.05433, 7.68553, 2, 'Le château du Valentino (en italien : Castello del Valentino) est un château de la ville de Turin, dans la région du Piémont en Italie. Il est situé sur les rives du Pô, dans le parc du Valentino.', 'Valentino castle.jpg', 'Château du Valentino', 19),
        // prettier-ignore
        p('Q2245152', 'Galerie de Savoie', 'museum', ['museums', 'art'], 45.07405, 7.68612, 2, 'La galerie de Savoie (en italien : Galleria Sabauda), à Turin, est un musée d\'art moderne et l\'une des principales et prestigieuses pinacothèques d\'Italie.', '3324TorinoGalleriaSabauda.jpg', 'Galerie de Savoie', 18),
        // prettier-ignore
        p('Q183202', 'Teatro Regio', 'monument', ['localCulture', 'monuments'], 45.0705, 7.68804, 2, 'Le Teatro Regio (Théâtre royal) de Turin compte parmi les plus prestigieuses scènes d\'opéra d\'Italie. Il dispose de 1500 places assises et est situé sur la grande place Castello de Turin.', 'Teatro Regio - sala 2005b.jpg', 'Teatro Regio (Turin)', 17),
        // prettier-ignore
        p('Q19874', 'Musée national du cinéma', 'museum', ['museums', 'history'], 45.06954, 7.69323, 2, 'Le musée national du cinéma (italien : Museo Nazionale del Cinema - Fondazione Maria Adriana Prolo) est un musée consacré à l\'histoire du cinéma italien et international situé dans le centre historique de Turin, en Piémont.', 'Mole Antonelliana in Turin.jpg', 'Musée national du cinéma', 16),
        // prettier-ignore
        p('Q115695', 'Observatoire astronomique de Turin', 'monument', ['monuments', 'history', 'photo'], 45.04129, 7.76513, 2, 'L\'Observatoire astronomique de Turin (en italien : Osservatorio Astronomico di Torino), connu sous le nom de Pino Torinese, est un observatoire astronomique situé dans la ville de Pino Torinese située à côté de la ville de Turin en Italie.', 'Pino torinese osservatorio edificio storico.jpg', 'Observatoire astronomique de Turin', 15),
        // prettier-ignore
        p('Q19850', 'Château de Moncalieri', 'monument', ['monuments', 'history', 'photo'], 45.00217, 7.68722, 2, 'Le château de Moncalieri (en italien : Castello di Moncalieri), est un édifice historique italien, situé dans la ville de Moncalieri dans le Piémont.', 'Castle of Moncalieri (1).jpg', 'Château de Moncalieri', 13),
        // prettier-ignore
        p('Q1895577', 'Sanctuaire Marie-Auxiliatrice de Turin', 'church', ['monuments', 'history'], 45.08083, 7.67583, 2, 'Le sanctuaire Marie-Auxiliatrice de Turin est une basilique mineure de l’Église catholique située à Turin, au nord de l\'Italie. Elle est dédiée à Marie Auxiliatrice (c\'est-à-dire « qui vient en aide »).', '3256TorinoSMariaAusiliatrice.jpg', 'Sanctuaire Marie-Auxiliatrice de Turin', 12),
        // prettier-ignore
        p('Q19833', 'Villa della Regina', 'museum', ['museums', 'history'], 45.05804, 7.708, 2, 'La villa della Regina ou Vigna di Madama est un palais de la ville de Turin en Italie. Elle fut construite par la maison de Savoie au XVIIe siècle.', 'Torino Villa della Regina Esterno Est 02.jpg', 'Villa della Regina', 12),
        // prettier-ignore
        p('Q975240', 'Pinacothèque Agnelli', 'museum', ['museums', 'art'], 45.03306, 7.66611, 2, 'La Pinacothèque Giovanni et Marella Agnelli, ou Pinacoteca Giovanni e Marella Agnelli, est un musée de peinture, situé à Turin, en Italie, dans le quartier historique de Fiat, le Lingotto.', 'La Pinacothèque Giovanni et Marella Agnelli au Lingotto (Turin) (2861118854).jpg', 'Pinacothèque Agnelli', 10),
        // prettier-ignore
        p('Q1054755', 'Porte Palatine', 'monument', ['monuments', 'history', 'photo'], 45.075, 7.68472, 2, 'La porte Palatine est un monument ancien de Turin, en Italie. Une partie de sa structure date de l\'époque romaine et le reste de l\'époque médiévale.', 'Porta Palatina Torino.JPG', 'Porte Palatine', 10),
        // prettier-ignore
        p('Q3508094', 'Synagogue de Turin', 'church', ['monuments', 'history'], 45.06027, 7.68214, 2, 'La synagogue de Turin, située place Primo Levi, anciennement via Pie V, dans le quartier San Salvario, à proximité de la gare de Turin-Porta-Nuova, a été inaugurée en 1884, gravement endommagée lors des bombardements de 1942, et reconstruite en 1949.', 'Synagogue de Turin (Torino).JPG', 'Synagogue de Turin', 10),
        // prettier-ignore
        p('Q2836365', 'Musée de l\'Automobile de Turin', 'museum', ['museums', 'history'], 45.03185, 7.67348, 2, 'Le Musée national de l\'Automobile de Turin - MAUTO, dédié à l\'origine à Carlo Biscaretti di Ruffia l\'est maintenant à Gianni Agnelli.', 'Torino-MuseoAutomobile (LogoSuVetrata).jpg', 'Musée de l\'Automobile de Turin', 9),
        // prettier-ignore
        p('Q3902167', 'Place Carlo-Felice', 'monument', ['monuments', 'history', 'photo'], 45.0636, 7.6796, 2, 'La place Carlo-Felice (en italien : Piazza Carlo Felice), est une grande place située face à la gare de Turin-Porta-Nuova à Turin en Italie.', 'Porta Nuova Piazza Carlo Felice Torino.JPG', 'Place Carlo-Felice', 8),
        // prettier-ignore
        p('Q868498', 'Église Gran Madre di Dio de Turin', 'church', ['monuments', 'history'], 45.0622, 7.6991, 2, 'L\'église Gran Madre di Dio est une église de style néoclassique située à Turin en face de la place Vittorio Veneto, sur le côté est du pont Vittorio Emanuele I.', 'Chiesa della Gran Madre di Dio (Torino) 03.jpg', 'Église Gran Madre di Dio de Turin', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('verona');
    return {
      city: {
        key: 'verona',
        name: 'Vérone',
        aliases: ['verone', 'verona'],
        center: { latitude: 45.4333, longitude: 10.9833 },
        heart: { latitude: 45.44325, longitude: 10.9971 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q641556', 'Arènes de Vérone', 'monument', ['monuments', 'history', 'photo'], 45.43889, 10.99444, 3, 'Les arènes de Vérone (en italien : Arena di Verona), aussi appelées l\'amphithéâtre de Vérone, sont un amphithéâtre romain situé dans le centre historique de Vérone (province de Vénétie, dans le nord de l\'Italie).', 'Arena-XE3F2406a.jpg', 'Arènes de Vérone', 42),
        // prettier-ignore
        p('Q540546', 'Pont de pierre', 'monument', ['monuments', 'history', 'photo'], 45.44778, 11, 2, 'Le pont de pierre ou Ponte Pietra est un pont routier romain, restauré à la fin du XIIIe siècle, qui franchit le fleuve Adige à Vérone, au nord de la ville.', 'Verona (119277577).jpeg', 'Pont de pierre (Vérone)', 24),
        // prettier-ignore
        p('Q2713844', 'Cathédrale Santa Maria Matricolare de Vérone', 'church', ['monuments', 'history'], 45.44705, 10.99685, 2, 'La cathédrale Sainte-Marie-Matricolare (en italien : Cattedrale di Santa Maria Matricolare), appelée aussi Duomo di Verona, est la cathédrale du diocèse de Vérone en Vénétie, dans le nord-est de l\'Italie. Elle se trouve dans le centre-ville de Vérone.', 'Vérone - Cathédrale Santa Maria Matricolare - Vue générale.jpg', 'Cathédrale Santa Maria Matricolare de Vérone', 21),
        // prettier-ignore
        p('Q1763642', 'Basilique Saint-Zénon de Vérone', 'church', ['monuments', 'history'], 45.4425, 10.97917, 2, 'La basilique Saint-Zénon, appelée aussi en italien San Zeno Maggiore ou San Zenone, est une église de style roman construite à Vérone, dans la région de Vénétie. Cette basilique a connu de nombreuses vicissitudes au cours des siècles.', 'Basilica di San Zeno 10.jpg', 'Basilique Saint-Zénon de Vérone', 20),
        // prettier-ignore
        p('Q1049016', 'Castelvecchio', 'monument', ['monuments', 'history', 'photo'], 45.43972, 10.98777, 2, 'Le Castelvecchio, contraction des mots italiens castello (château) et vecchio (vieux), est le monument en brique rouge le plus important de l\'architecture civile du Moyen Âge à Vérone.', 'Castelvecchio VR.jpg', 'Castelvecchio', 15),
        // prettier-ignore
        p('Q2717102', 'Piazza delle Erbe', 'monument', ['monuments', 'history', 'photo'], 45.44325, 10.9971, 2, 'La piazza delle Erbe est la plus ancienne place de Vérone en Vénétie (Italie). Elle est située à l\'emplacement de l\'ancien forum romain et constitue le cœur historique et architectural de la ville.', 'Piazza delle Erbe - Palazzo Maffei (Verona).jpg', 'Piazza delle Erbe (Vérone)', 15),
        // prettier-ignore
        p('Q1153879', 'Arco dei Gavi', 'monument', ['monuments', 'history', 'photo'], 45.4401, 10.98877, 2, 'L\'Arco dei Gavi est un arc de triomphe antique situé à Vérone, Italie du Nord. Il s’agit d’un cas très rare d’arc honorifique et monumental à usage privé dans l’architecture romaine.', 'Arco Gavi.jpg', 'Arco dei Gavi', 14),
        // prettier-ignore
        p('Q1056360', 'Piazza Bra', 'monument', ['monuments', 'history', 'photo'], 45.43861, 10.99278, 2, 'La piazza Bra, nommée plus simplement par les Véronais la Bra (du véronais Braida, terme lui-même issu du lombard breit, « large ») est la principale place de la ville italienne de Vérone, dans la province de Vérone, en Vénétie.', 'Piazza Bra, Verona.jpg', 'Piazza Bra', 14),
        // prettier-ignore
        p('Q1809027', 'Pont Scaliger', 'monument', ['monuments', 'history', 'photo'], 45.44028, 10.98722, 2, 'Le pont Scaliger (Ponte Scaligero ou Ponte di Castel Vecchio), est un pont médiéval fortifié qui franchit l\'Adige à Vérone. Il fait partie du Castel Vecchio. Sa grande arche de 48,70 m détint en son temps le record d\'ouverture pour un pont en arc.', 'Castelvecchio - Verona - Italy - 2026 - 03.jpg', 'Pont Scaliger', 13),
        // prettier-ignore
        p('Q1063320', 'Porta Borsari', 'monument', ['monuments', 'history', 'photo'], 45.44194, 10.9933, 2, 'La porta Borsari est une porte monumentale romaine du Ier siècle, autrefois, entrée principale de la ville fortifiée de Vérone dans la région de Vénétie.', 'Porta Borsari (Verona).jpg', 'Porta Borsari', 13),
        // prettier-ignore
        p('Q1819804', 'Tour des Lamberti', 'monument', ['monuments', 'history', 'photo'], 45.44295, 10.99775, 2, 'La Tour des Lamberti, Torre dei Lamberti en italien, est une tour médiévale faisant partie du palazzo della Ragione (ou palazzo del Comune) située sur la Piazza delle Erbe dans le centre historique de Vérone, dans le nord-est de l’Italie.', 'Lamberti.jpg', 'Tour des Lamberti', 13),
        // prettier-ignore
        p('Q3673253', 'Église Santa Maria Antica', 'church', ['monuments', 'history'], 45.44367, 10.99907, 2, 'L’église Santa Maria Antica est une église catholique romaine de Vérone de style roman datant de 1185.', 'Panorama Arche Scaligere.jpg', 'Église Santa Maria Antica', 8),
        // prettier-ignore
        p('Q3661293', 'Maison de Juliette', 'museum', ['museums', 'history'], 45.44198, 10.99868, 2, 'La maison de Juliette à Vérone (Casa di Giulietta di Verona en italien) est un musée de 1905 dans un logis seigneurial du XIIe siècle, avec son célèbre balcon reconstitué, à Vérone en Vénétie en Italie, où aurait pu se dérouler la tragédie théâtrale Roméo…', 'Casa Giulietta.jpg', 'Maison de Juliette', 7),
        // prettier-ignore
        p('Q2885181', 'Palais Bevilacqua', 'monument', ['monuments', 'history', 'photo'], 45.44093, 10.99162, 2, 'Le Palazzo Bevilacqua est un palais Renaissance de Vérone situé sur le Corso Cavour et attribué à l\'architecte Michele Sanmicheli.', 'Palazzo Bevilacqua.jpg', 'Palais Bevilacqua', 7),
        // prettier-ignore
        p('Q3889774', 'Palais Canossa', 'monument', ['monuments', 'history', 'photo'], 45.44042, 10.98958, 2, 'Le Palais Canossa est un palais de Vérone, situé Corso Cavour.', 'Palazzo Canossa.jpg', 'Palais Canossa (Vérone)', 7),
        // prettier-ignore
        p('Q21263209', 'Synagogue de Vérone', 'church', ['monuments', 'history'], 45.44214, 10.99681, 2, 'La synagogue de Vérone est un lieu de culte juif situé au cœur du centre historique de Vérone, non loin de la Piazza delle Erbe, dans la zone où se trouvait autrefois l\'ancien ghetto de Vérone.', 'Verona Synagogue 2023 KW 02.jpg', 'Synagogue de Vérone', 7),
        // prettier-ignore
        p('Q3890693', 'Palais Pompei', 'monument', ['monuments', 'history', 'photo'], 45.43836, 11.00231, 2, 'Le Palazzo Pompei est un bâtiment Renaissance situé à Vérone, dont la construction a été commandée par la famille Lavezzola au célèbre architecte de la Renaissance Michele Sanmicheli.', 'PalazzoPompeiVR.jpg', 'Palais Pompei', 6),
        // prettier-ignore
        p('Q1052661', 'Église Santa Maria in Organo de Vérone', 'church', ['monuments', 'history'], 45.44694, 11.00278, 2, 'Santa Maria in Organo est une église catholique romaine à Vérone, dans le nord de l\'Italie.', '716VeronaSMariaInOrgano.JPG', 'Église Santa Maria in Organo de Vérone', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('pisa');
    return {
      city: {
        key: 'pisa',
        name: 'Pise',
        aliases: ['pise', 'pisa'],
        center: { latitude: 43.7167, longitude: 10.4 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q39054', 'Tour de Pise', 'museum', ['museums', 'history'], 43.72301, 10.39662, 5, 'La tour de Pise (en italien : torre di Pisa) est le campanile de la cathédrale Notre-Dame de l’Assomption de Pise, en Toscane (Italie).', 'Campanile Dôme - Pise (IT52) - 2022-08-31 - 20.jpg', 'Tour de Pise', 115),
        // prettier-ignore
        p('Q750245', 'Piazza dei Miracoli', 'monument', ['monuments', 'history', 'photo'], 43.72343, 10.39478, 3, 'La Piazza dei Miracoli (« place des Miracles »), ou place de la cathédrale de Pise, est le centre religieux (Piazza del Duomo) et le lieu artistique et touristique le plus important de Pise.', 'Italy - Pisa - Leaning Tower of Pisa.jpg', 'Piazza dei Miracoli', 49),
        // prettier-ignore
        p('Q1031614', 'Campo Santo', 'monument', ['monuments', 'history', 'photo'], 43.724, 10.39495, 2, 'Le Camposanto monumentale, également connu sous le nom de Campo Santo ou ancien Camposanto, est le cimetière historique monumental de Pise, en Toscane, qui ferme le côté nord de la place où est située la cathédrale, la Piazza dei Miracoli.', 'Pisa - Camposanto monumentale 01.JPG', 'Camposanto monumentale', 19),
        // prettier-ignore
        p('Q1426967', 'Église Santa Maria della Spina', 'church', ['monuments', 'history'], 43.71524, 10.39673, 2, 'L\'église Santa Maria della Spina est une petite église italienne de style gothisant, située dans la ville de Pise, en Toscane.', 'Església de Santa Maria della Spina de Pisa.JPG', 'Église Santa Maria della Spina (Pise)', 14),
        // prettier-ignore
        p('Q1081881', 'Musée national San Matteo', 'museum', ['museums', 'art'], 43.7152, 10.40775, 2, 'Le musée national San Matteo (en italien : Museo Nazional di San Matteo) est un des musées de Pise. Il est installé dans l\'ancien couvent médiéval de San Matteo in Soarta, sur le lungarno Mediceo, sur la rive droite de l\'Arno.', 'Claustro San Matteo Pisa 08.jpg', 'Musée national San Matteo', 12),
        // prettier-ignore
        p('Q1784719', 'Piazza dei Cavalieri', 'monument', ['monuments', 'history', 'photo'], 43.71944, 10.4, 2, 'La Piazza dei Cavalieri (« place des cavaliers » au sens de chevaliers) est une place de Pise, en Toscane (Italie). C\'est, après la Piazza dei Miracoli, la plus célèbre de Pise.', 'Pisa, palazzo della carovana 00 piazza dei cavalieri.jpg', 'Piazza dei Cavalieri', 11),
        // prettier-ignore
        p('Q3504760', 'Église San Frediano', 'church', ['monuments', 'history'], 43.71796, 10.39937, 2, 'L\'église San Frediano est un édifice religieux de la ville de Pise, en Italie.', 'San Frediano, Pisa, May 2013 (01).JPG', 'Église San Frediano (Pise)', 9),
        // prettier-ignore
        p('Q428178', 'Église du Saint-Sépulcre de Pise', 'church', ['monuments', 'history'], 43.71446, 10.40349, 2, 'L\'église du Saint-Sépulcre (italien : chiesa del Santo Sepolcro) est un édifice religieux à Pise, en Toscane, en Italie.', 'Pisa - Chiesa del Santo Sepolcro, 01-edit.jpg', 'Église du Saint-Sépulcre de Pise', 9),
        // prettier-ignore
        p('Q3505115', 'Église Sainte-Catherine-d\'Alexandrie de Pise', 'church', ['monuments', 'history'], 43.72113, 10.40465, 2, 'L\'église Sainte-Catherine-d\'Alexandrie (italien : chiesa di Santa Caterina d\'Alessandria) est une église catholique romaine de style gothique située à Pise, en Toscane.', 'Santa Caterina (Pisa) 02.jpg', 'Église Sainte-Catherine-d\'Alexandrie de Pise', 8),
        // prettier-ignore
        p('Q427946', 'Parc naturel de Migliarino-San Rossore-Massaciuccoli', 'park', ['nature', 'family'], 43.72372, 10.33988, 2, 'Le parc naturel de Migliarino-San Rossore-Massaciuccoli (en italien : Parco naturale di Migliarino, San Rossore, Massaciuccoli ) est une aire naturelle protégée en Toscane, étendue sur la province de Pise et de Lucques.', 'Palude Massaciuccoli.jpg', 'Parc naturel de Migliarino-San Rossore-Massaciuccoli', 7),
        // prettier-ignore
        p('Q3506865', 'Église Saint-Michel de Borgo', 'church', ['monuments', 'history'], 43.71689, 10.40254, 2, 'L\'église Saint-Michel de Borgo est située à Borgo Stretto dans le centre historique de Pise en Toscane.', 'San Michele in Borgo, Pisa.jpg', 'Église Saint-Michel de Borgo', 7),
        // prettier-ignore
        p('Q1423910', 'Église San Paolo a Ripa d\'Arno', 'church', ['monuments', 'history'], 43.71292, 10.3935, 2, 'L\'église San Paolo a Ripa d’Arno est un édifice religieux de la ville de Pise, en Italie. L\'église est également connue localement comme le « Duomo vecchio » (vieille cathédrale).', 'Pisa - Chiesa di San Paolo a Ripa 02.JPG', 'Église San Paolo a Ripa d\'Arno', 7),
        // prettier-ignore
        p('Q3889504', 'Palais Agostini', 'monument', ['monuments', 'history', 'photo'], 43.71668, 10.39827, 2, 'Le palais Agostini (en italien Palazzo Agostini ou Palazzo dell\'Ussero ou Palazzo Rosso est un des palais Renaissance situé sur le lungarno de la rive droite de la ville de Pise.', 'Palazzo Agostini, Pisa.jpg', 'Palais Agostini', 5),
        // prettier-ignore
        p('Q55674421', 'Palais Bleu', 'museum', ['museums', 'art'], 43.71567, 10.39823, 2, 'Le palais bleu (en italien, Palazzo Blu), de son vrai nom Palazzo Giuli Rosselmini Gualandi, est un ancien palais aristocratique situé dans le centre historique de Pise en Toscane.', 'Palazzo Giuli1.JPG', 'Palais Bleu (Pise)', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('amalfi-coast');
    return {
      city: {
        key: 'amalfi-coast',
        name: 'Côte amalfitaine',
        aliases: ['cote amalfitaine', 'amalfi', 'positano', 'sorrente', 'sorrento', 'ravello'],
        center: { latitude: 40.6333, longitude: 14.6 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1241298', 'Villa des Mystères', 'monument', ['monuments', 'history', 'photo'], 40.75369, 14.47744, 2, 'La Villa des Mystères est une villa romaine antique de caractère suburbain, située à 350 m de la porte d\'Herculanum de la cité antique de Pompéi, à proximité du mur nord de cette dernière. Elle fut ensevelie par l\'éruption du Vésuve en 79 et retrouvée en 1909.', 'Villa of the Mysteries in Pompeii.jpg', 'Villa des Mystères', 27),
        // prettier-ignore
        p('Q686306', 'Cathédrale Saint-André d\'Amalfi', 'church', ['monuments', 'history'], 40.63444, 14.60306, 2, 'La cathédrale Saint-André-Apôtre (cattedrale di Sant\'Andrea ou Duomo di Amalfi en italien) est la plus importante église de la commune d\'Amalfi, en Campanie (Italie). Elle est dédiée au premier apôtre André.', 'Amalfi BW 2013-05-15 10-09-21.jpg', 'Cathédrale Saint-André d\'Amalfi', 21),
        // prettier-ignore
        p('Q2015116', 'Amphithéâtre de Pompéi', 'monument', ['monuments', 'history', 'photo'], 40.75125, 14.49497, 2, 'L\'amphithéâtre de Pompéi fut construit vers 80 av. J.-C. Situé dans l\'angle sud-est de l\'enceinte de Pompéi. C\'est l\'un des plus anciens amphithéâtres permanents du monde romain.', 'Pompeii, Italy, Pompeii stadium.jpg', 'Amphithéâtre de Pompéi', 17),
        // prettier-ignore
        p('Q980745', 'Sanctuaire Notre-Dame-du-Rosaire de Pompéi', 'church', ['monuments', 'history'], 40.75, 14.50056, 2, 'Le sanctuaire de la Bienheureuse-Vierge-du-Saint-Rosaire de Pompéi, composé principalement de la basilique de Pompéi, est une église cathédrale et basilique catholique romaine de Pompéi en Italie. C\'est la cathédrale de la prélature territoriale de Pompéi.', 'Pompei duomo.jpg', 'Sanctuaire Notre-Dame-du-Rosaire de Pompéi', 17),
        // prettier-ignore
        p('Q2699249', 'Temple d\'Apollon', 'monument', ['monuments', 'history', 'photo'], 40.74919, 14.48442, 2, 'Le temple d\'Apollon est un édifice cultuel de la cité antique de Pompéi en Italie. Dans la partie sud-ouest de la ville, il est construit au IIe siècle av.', 'Pompei (5630368311).jpg', 'Temple d\'Apollon (Pompéi)', 16),
        // prettier-ignore
        p('Q2738834', 'Cathédrale de Salerne', 'church', ['monuments', 'history'], 40.68008, 14.76042, 2, 'La cathédrale de Salerne ou cathédrale Sainte-Marie-des-Anges-Saint-Matthieu-et-Saint-Grégoire VII (en italien : Duomo di Salerno ou cattedrale primaziale metropolitana di Santa Maria degli Angeli, San Matteo e San Gregorio VII) est la cathédrale en style…', 'Salerno 2013-05-17 09-37-10.jpg', 'Cathédrale de Salerne', 14),
        // prettier-ignore
        p('Q542944', 'Villa de Poppée', 'monument', ['monuments', 'history', 'photo'], 40.757, 14.453, 2, 'La Villa de Poppée ou Villa Poppaea est une villa romaine se trouvant entre Naples et Sorrente, dans l\'actuelle province de Naples, dans le sud de l\'Italie ; elle fut construite vers le Ier siècle.', 'Oplontis Peristyl room32.jpg', 'Villa de Poppée', 14),
        // prettier-ignore
        p('Q5915068', 'Maison de Julia Félix', 'monument', ['monuments', 'history', 'photo'], 40.7519, 14.4933, 2, 'La maison de Julia Félix, ou praedia de Julia Félix (le mot latin praedia désigne un domaine ou un terrain), est une grande propriété romaine située sur la via dell\'Abbondanza, à Pompéi.', 'Praedia di Giulia Felice (2).jpg', 'Maison de Julia Félix', 13),
        // prettier-ignore
        p('Q2068666', 'Cathédrale de Sorrente', 'church', ['monuments', 'history'], 40.6253, 14.3731, 2, 'La cathédrale des Saints-Philippe-et-Jacques (en italien : cattedrale dei Santi Filippo e Giacomo) est une église catholique romaine de Sorrente, en Italie. Il s\'agit de la cathédrale de l\'archidiocèse de Sorrente-Castellammare di Stabia.', 'Cattedrale - panoramio (11).jpg', 'Cathédrale de Sorrente', 9),
        // prettier-ignore
        p('Q3931701', 'Palais de Quisisana', 'monument', ['monuments', 'history', 'photo'], 40.68489, 14.48855, 2, 'Le palais de Quisisana (reggia di Quisisana en italien) est un palais royal italien construit au début du XIIIe siècle et qui a appartenu à la famille des Bourbon-Siciles.', 'Reggia di Quisisana 014.JPG', 'Palais de Quisisana', 8),
        // prettier-ignore
        p('Q828374', 'Villa Cimbrone', 'monument', ['monuments', 'history', 'photo'], 40.6434, 14.61039, 2, 'La Villa Cimbrone est une villa historique située à Ravello, sur la Côte amalfitaine au sud de l\'Italie. Elle remonte au moins au XIe siècle. Elle est célèbre par son belvédère panoramique, la Terrazza dell\'Infinito (Terrasse de l\'Infini).', 'Ravello-Villa Cimbrone.jpg', 'Villa Cimbrone', 8),
        // prettier-ignore
        p('Q2942616', 'Cathédrale de Castellammare di Stabia', 'church', ['monuments', 'history'], 40.6948, 14.4805, 2, 'La cathédrale de Castellammare di Stabia, de son nom complet cocathédrale Notre-Dame-de-l\'Assomption-et-Saint-Catelle est une église catholique romaine de Castellammare di Stabia, en Italie.', 'Catedral Castellammare fachada 04.JPG', 'Cathédrale de Castellammare di Stabia', 7),
        // prettier-ignore
        p('Q2942798', 'Cathédrale de Sarno', 'church', ['monuments', 'history'], 40.8278, 14.6116, 2, 'La cathédrale de Sarno est une église catholique romaine de Sarno, en Italie. Il s\'agit d\'une cocathédrale du diocèse de Nocera Inferiore-Sarno.', 'Duomosarno.jpg', 'Cathédrale de Sarno', 7),
        // prettier-ignore
        p('Q1174435', 'Château d\'Arechi', 'monument', ['monuments', 'history', 'photo'], 40.68451, 14.75475, 2, 'Le château d\'Arechi est un château médiéval situé à 300 m d\'altitude dominant la ville de Salerne et le golfe de Salerne, province de Salerne en Campanie. La construction de cette fortification est associée au duc lombard Arigis II de Bénévent (Arechi II).', 'Castello.Arechi.JPG', 'Château d\'Arechi', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('palermo');
    return {
      city: {
        key: 'palermo',
        name: 'Palerme',
        aliases: ['palerme', 'palermo'],
        center: { latitude: 38.1167, longitude: 13.3667 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q28500', 'Stade Renzo-Barbera', 'monument', ['sport', 'monuments'], 38.15277, 13.34228, 3, 'Le stade Renzo-Barbera (en italien, Stadio Renzo Barbera) est un stade situé à Palerme en Italie. Il fut ouvert en 1932, et offre une capacité de 36 349 places.', 'Palermo FC v US Cremonese, 26 December 2023 01.jpg', 'Stade Renzo-Barbera', 43),
        // prettier-ignore
        p('Q1478407', 'Cathédrale de Palerme', 'church', ['monuments', 'history'], 38.11444, 13.35611, 3, 'La cathédrale de Palerme (italien : Duomo di Palermo, sicilien : Catidrali di Palermu), dans sa forme longue basilique cathédrale primatiale métropolitaine de l\'Assomption-de-la-Vierge-Marie (Basilica Cattedrale Metropolitana Primaziale della Santa Vergine…', 'Cattedrale di Palermo. - panoramio.jpg', 'Cathédrale de Palerme', 35),
        // prettier-ignore
        p('Q1303856', 'Cathédrale de Monreale', 'church', ['monuments', 'history'], 38.08167, 13.29194, 3, 'La cathédrale de Monreale sous le vocable de Sainte-Marie-la-Nouvelle (en italien : cattedrale di Santa Maria Nuova) de Monreale est le siège de l\'archidiocèse de Monreale en Sicile et l\'église principale de la ville.', 'Monreale Cathedral exterior BW 2012-10-09 10-23-10.jpg', 'Cathédrale de Monreale', 32),
        // prettier-ignore
        p('Q1034853', 'Chapelle palatine de Palerme', 'church', ['monuments', 'history'], 38.11053, 13.35366, 2, 'La chapelle palatine de Palerme est une chapelle catholique édifiée à l\'intérieur du palais des Normands, dans la ville sicilienne de Palerme. Elle est dédiée aux saints Pierre et Paul.', 'Cappella Palatina, Palermo. Vista dell\'interno e abside.jpg', 'Chapelle palatine de Palerme', 26),
        // prettier-ignore
        p('Q261439', 'Teatro Massimo Vittorio Emanuele', 'monument', ['localCulture', 'monuments'], 38.12028, 13.35722, 2, 'Le Teatro Massimo Vittorio Emanuele est un opéra de Palerme en Sicile, la plus vaste maison d\'opéra d\'Italie devant La Fenice, le Teatro Regio, l\'Opéra de Rome, et un des plus grands d\'Europe de cette époque, devant par exemple le Staatsoper de Vienne.', 'Il Teatro Massimo di Palermo.jpg', 'Teatro Massimo Vittorio Emanuele', 26),
        // prettier-ignore
        p('Q1644597', 'Église de la Martorana', 'church', ['monuments', 'history'], 38.11483, 13.36294, 2, 'L\'église de la Martorana, appelée aussi Santa Maria dell\'Ammiraglio (Sainte-Marie-de-l\'Amiral), située à Palerme sur la place Bellini, est une église en croix grecque qui connut des transformations importantes aux XIIIe et XIVe siècles.', 'Palermo-Martorana-bjs.jpg', 'Église de la Martorana', 26),
        // prettier-ignore
        p('Q1473825', 'Palais des Normands', 'monument', ['monuments', 'history', 'photo'], 38.11139, 13.35306, 2, 'Le palais des Normands (Palazzo dei Normanni en italien, Palazzu di li Nurmanni en sicilien) ou Palais royal est un édifice de Palerme, situé place de l\'Indépendance, qui fut tour à tour forteresse punique, fort romain, château des émirs arabes, résidence…', 'Palais des Normands.jpg', 'Palais des Normands', 24),
        // prettier-ignore
        p('Q1728834', 'Catacombes des Capucins', 'church', ['monuments', 'history'], 38.11167, 13.33917, 2, 'Les catacombes des Capucins sont situées à Palerme, en Sicile, et abritent des corps ayant fait l\'objet d\'une momification.', 'Professionalists\' Corridor.jpg', 'Catacombes des Capucins', 21),
        // prettier-ignore
        p('Q1665695', 'Quattro Canti', 'monument', ['monuments', 'history', 'photo'], 38.11568, 13.36149, 2, 'Les Quattro Canti (dont le nom officiel est Piazza Villena ou Vigliena) est une place monumentale de style baroque au centre de la vieille ville de Palerme. La place est de forme octogonale.', 'Palermo 0613 2013.jpg', 'Quattro Canti', 18),
        // prettier-ignore
        p('Q1000054', 'Palais de la Zisa', 'monument', ['monuments', 'history', 'photo'], 38.11667, 13.34111, 2, 'Le palais de la Zisa ou la Zisa est un château de la seconde moitié du XIIe siècle, situé dans la partie ouest de Palerme, en Sicile. Depuis 1991, la Zisa abrite le Musée d\'art islamique.', 'La Zisa (Palermo)-msu-1093.jpg', 'Palais de la Zisa', 17),
        // prettier-ignore
        p('Q352845', 'Grotte de l\'Addaura', 'monument', ['monuments', 'history', 'photo'], 38.1875, 13.35222, 2, 'Les grottes de l\'Addaura sont un ensemble de quatre grottes et abris naturels situés sur le versant nord du mont Pellegrino, près du village d\'Addaura, dans la commune de Palerme, en Sicile.', 'Palermo-Museo-Archeologico-bjs-11.jpg', 'Grotte de l\'Addaura', 13),
        // prettier-ignore
        p('Q17266053', 'Palais Natoli', 'monument', ['monuments', 'history', 'photo'], 38.11472, 13.35894, 2, 'Le palais Natoli (en italien, Palazzo Natoli) est un palais baroque du XVIIIe siècle situé dans le centre historique de Palerme, en Italie, donnant sur la rue S.', 'Palazzo Natoli.jpg', 'Palais Natoli', 13),
        // prettier-ignore
        p('Q1478356', 'Teatro Politeama', 'monument', ['localCulture', 'monuments'], 38.125, 13.35667, 2, 'Le Teatro Politeama de Palerme est une salle d\'opéra conçue par l\'architecte et ingénieur Giuseppe Damiani Almeyda.', 'Palermo Teatro Politeama BW 2012-10-09 16-44-27.jpg', 'Teatro Politeama (Palerme)', 13),
        // prettier-ignore
        p('Q654981', 'Église du Gesù de Palerme', 'church', ['monuments', 'history'], 38.11292, 13.36166, 2, 'L’église du Gesù est la plus importante église baroque de Palerme, en Sicile (Italie). Construite au début du XVIIe siècle, comme église de la maison professe des jésuites, elle fait partie du patrimoine artistique de la Sicile depuis 1892.', 'Lo Spasimo (Palermo) msu2017-0344.jpg', 'Église du Gesù de Palerme', 13),
        // prettier-ignore
        p('Q532823', 'Palais de la Cuba', 'monument', ['monuments', 'history', 'photo'], 38.10778, 13.3425, 2, 'La Cuba Sottana, le château de Cuba, ou plus simplement, la Cuba, est un pavillon de repos, à l’origine à l’intérieur de l’un des Sollazzi Regi des rois normands de Sicile, qui se trouve à Palerme à l’intérieur du quartier homonyme.', 'Cuba front palermo.jpeg', 'Palais de la Cuba', 12),
        // prettier-ignore
        p('Q1954237', 'Musée archéologique régional Antonino-Salinas', 'museum', ['museums', 'history'], 38.1208, 13.3605, 2, 'Le Musée archéologique régional Antonino-Salinas (en italien : Museo archeologico regionale Antonino Salinas) est un musée situé à Palerme.', 'Palermo-Museo-Archeologico-bjs-01.jpg', 'Musée archéologique régional Antonino-Salinas', 11),
        // prettier-ignore
        p('Q1255652', 'Palais Abatellis', 'museum', ['museums', 'history'], 38.11667, 13.37111, 2, 'Le palais Abatellis, également connu sous le nom de palais Patella, est situé en Sicile, à Palerme. Il se trouve dans la via Alloro, artère principale du quartier de la Kalsa, à proximité du port.', 'Palermo-Palazzo-Abatellis-bjs2007-01.jpg', 'Palais Abatellis', 10),
        // prettier-ignore
        p('Q894656', 'Jardin botanique de Palerme', 'park', ['nature', 'family'], 38.1125, 13.3725, 2, 'Le Jardin botanique de Palerme (Orto botanico di Palermo) situé à Palerme (Sicile) est une institution du département de botanique de l\'université de Palerme.', 'Orto botanico palermo.jpg', 'Jardin botanique de Palerme', 9),
        // prettier-ignore
        p('Q2047508', 'Palais chinois de Palerme', 'monument', ['monuments', 'history', 'photo'], 38.16655, 13.33037, 2, 'La Casina Cinese de Palerme, communément appelée Palazzina Cinese, est une ancienne résidence royale des Bourbons des Deux-Siciles, située en bordure du Parco della Favorita, en bordure de la réserve de Monte Pellegrino.', 'Palazzina cinese 0001.JPG', 'Palais chinois de Palerme', 9),
        // prettier-ignore
        p('Q2047539', 'Palais Comitini', 'monument', ['monuments', 'history', 'photo'], 38.11265, 13.36308, 2, 'Le palais Comitini, de son nom complet Palazzo Gravina di Comitini, est un palais baroque de Palerme. Il est situé dans la rue centrale Via Maqueda et est le siège officiel de la ville métropolitaine de Palerme (l\'ancienne province de Palerme).', 'Palazzo Gravina di Comitini.JPG', 'Palais Comitini', 7),
        // prettier-ignore
        p('Q1421391', 'Palais Riso', 'museum', ['museums', 'history'], 38.11518, 13.35994, 2, 'Le palais Riso, ou RISO, Museo d\'Arte Contemporanea della Sicilia (RISO, musée d\'Art contemporain de la Sicile, également connu sous le nom de palais Belmonte Riso), est un musée d\'art contemporain régional situé sur l\'ancien Corso Vittorio Emanuele, à…', 'Palazzo Blemonte Riso.jpg', 'Palais Riso', 6),
        // prettier-ignore
        p('Q2047617', 'Palais Sclafani', 'monument', ['monuments', 'history', 'photo'], 38.11246, 13.35678, 2, 'Le palais Sclafani, situé Piazza della Vittoria à Palerme, et bénéficiant d\'une position privilégiée, proche du palais des Normands, a été construit en 1330 par le seigneur féodal Matteo Sclafani, en concurrence avec le palais Chiaramonte que son…', 'Palermo-Palazzo-Sclafani-bjs-01.jpg', 'Palais Sclafani', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('granada');
    return {
      city: {
        key: 'granada',
        name: 'Grenade',
        aliases: ['grenade', 'granada'],
        center: { latitude: 37.1781, longitude: -3.6008 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q47476', 'Alhambra', 'monument', ['monuments', 'history', 'photo'], 37.17687, -3.58988, 5, 'L\'Alhambra (de l\'arabe Al-Hamrâ - الحَمْراء) de Grenade en Andalousie est un ensemble palatial constituant l\'un des monuments majeurs de l\'architecture arabo-musulmane.', 'Dawn Charles V Palace Alhambra Granada Andalusia Spain.jpg', 'Alhambra (Grenade)', 91),
        // prettier-ignore
        p('Q525811', 'Généralife', 'monument', ['monuments', 'history', 'photo'], 37.17694, -3.58528, 3, 'Le Généralife (en arabe : جنان العريف, lit. Jardin de l\'architecte) est le palais d\'été des princes nasrides dans l\'Alhambra de Grenade.', 'Vue du generalife.JPG', 'Généralife', 46),
        // prettier-ignore
        p('Q5419362', 'Cathédrale de l\'Incarnation de Grenade', 'church', ['monuments', 'history'], 37.176, -3.599, 3, 'La cathédrale de l\'Incarnation de Grenade est un édifice de la Renaissance, bâti à partir du XVIe siècle dans la ville espagnole de Grenade, en Andalousie.', 'Afueras de la Catedral.jpg', 'Cathédrale de l\'Incarnation de Grenade', 31),
        // prettier-ignore
        p('Q2452989', 'Porte d\'Elvira', 'monument', ['monuments', 'history', 'photo'], 37.18214, -3.59962, 2, 'La porte d\'Elvira (en espagnol : Puerta de Elvira) est une arche monumentale située à Grenade, en Andalousie (Espagne). Elle a été déclarée Bien de Interés Cultural en 1896. Elvira était le nom de la ville de Grenade avant l\'arrivée des Maures.', 'Puerta de Elvira 02.JPG', 'Porte d\'Elvira', 12),
        // prettier-ignore
        p('Q2961287', 'Chartreuse de Grenade', 'church', ['monuments', 'history'], 37.19193, -3.59943, 2, 'La chartreuse de Grenade, placée sous le vocable de Notre Dame de l\'Assomption, est un ancien monastère de chartreux sis à Grenade, en Espagne. La chartreuse a été fondée au XVIe siècle et construite en style baroque.', 'Monasterio de la Cartuja Granada.jpg', 'Chartreuse de Grenade', 11),
        // prettier-ignore
        p('Q97604504', 'Basilique Saint-Jean-de-Dieu de Grenade', 'church', ['monuments', 'history'], 37.18025, -3.60335, 2, 'La basilique Saint-Jean-de-Dieu (en espagnol : basílica de San Juan de Dios) est une basilique de la ville espagnole de Grenade en Andalousie.', 'Basílica de San Juan de Dios de frente.jpg', 'Basilique Saint-Jean-de-Dieu de Grenade', 9),
        // prettier-ignore
        p('Q1955435', 'Monastère royal de San Jerónimo', 'church', ['monuments', 'history'], 37.17911, -3.60438, 2, 'Le monastère royal de San Jerónimo de Grenade est un édifice religieux de la Renaissance formé par l\'église et le monastère situé dans la ville espagnole de Grenade, en Andalousie.', 'Iglesia de San Jerónimo vista desde parque.jpg', 'Monastère royal de San Jerónimo (Grenade)', 8),
        // prettier-ignore
        p('Q6012246', 'Mosquée de Grenade', 'church', ['monuments', 'history'], 37.18142, -3.592, 2, 'La mosquée de Grenade (en espagnol : Mezquita de Granada) est une mosquée située à Grenade, en Andalousie, Espagne. Il s\'agit de la première mosquée édifiée à Grenade depuis la Reconquista.', 'Aa mosque moske albaicin 2016.jpg', 'Mosquée de Grenade', 8),
        // prettier-ignore
        p('Q5904202', 'Huerta de San Vicente', 'museum', ['museums', 'history'], 37.17048, -3.60933, 2, 'La Casa-Museo de Federico García Lorca, populairement connue sous le nom de Huerta de San Vicente, est la résidence d\'été de la famille García Lorca, de 1926 à 1936, jusqu\'à l\'assassinat du poète pendant les premières semaines de la guerre d\'Espagne.', 'Huerta de San Vicente.jpg', 'Huerta de San Vicente', 7),
        // prettier-ignore
        p('Q30621860', 'Palacio de los Olvidados', 'museum', ['museums', 'history'], 37.1785, -3.5938, 2, 'Le Palacio de los Olvidados (Palais des Oubliés) est un musée, ouvert en 2014 et situé à Grenade, en Espagne.', 'Palacio de los Olvidados en Granada 01 (cropped).jpg', 'Palacio de los Olvidados', 7),
        // prettier-ignore
        p('Q2403860', 'Palais Castril', 'monument', ['monuments', 'history', 'photo'], 37.17895, -3.59148, 2, 'Le palais Castril (également Casa de Castril) est un palais de style Renaissance situé à Sacromonte, un quartier de la ville espagnole de Grenade en Andalousie. Aujourd\'hui, il abrite le Musée Archéologique de Grenade.', 'Museo Arqueologico de la Alhambra..JPG', 'Palais Castril', 7),
        // prettier-ignore
        p('Q727101', 'Palais de Dar al-Horra', 'monument', ['monuments', 'history', 'photo'], 37.18163, -3.59637, 2, 'Dar al-Horra est un palais nasride situé à Grenade en Espagne, construit au XVe siècle par le sultan Abu al-Hasan Ali (El viejo) en faveur de sa première femme Aïcha al-Horra, expulsée de l\'Alhambra.', 'Albaicin walls DSCF1902.jpg', 'Palais de Dar al-Horra', 7),
        // prettier-ignore
        p('Q3895888', 'Porte des Grenades', 'monument', ['monuments', 'history', 'photo'], 37.17583, -3.59306, 2, 'La puerta de las Granadas (littéralement, Porte des Grenades) ou arco de las Granades est la porte historique la plus populaire pour accéder au Bois de l\'Alhambra autour du palais de l\'Alhambra, dans la ville de Grenade, en Andalousie.', 'Puerta de las Granadas (Granada).jpg', 'Porte des Grenades', 7),
        // prettier-ignore
        p('Q5654672', 'Abbaye du Sacromonte', 'church', ['monuments', 'history'], 37.18282, -3.5772, 2, 'L\'abbaye du Sacromonte est une ancienne abbaye du XVIIe siècle, aujourd\'hui résidence de chanoines, paroisse et musée ecclésiastique, située dans le quartier collinaire du Sacromonte au nord-est de la ville andalouse de Grenade.', 'Abadía del Sacromonte III.JPG', 'Abbaye du Sacromonte', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bilbao');
    return {
      city: {
        key: 'bilbao',
        name: 'Bilbao',
        aliases: ['bilbao', 'bilbo'],
        center: { latitude: 43.2569, longitude: -2.9234 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q179199', 'Musée Guggenheim', 'museum', ['museums', 'history'], 43.26861, -2.93429, 4, 'Le musée Guggenheim de Bilbao est un musée d\'art moderne et contemporain situé à Bilbao au Pays basque espagnol qui a ouvert au public en 1997. C\'est l\'un des deux musées de la fondation Solomon R. Guggenheim.', 'Museo Guggenheim, Bilbao (31273245344).jpg', 'Musée Guggenheim (Bilbao)', 67),
        // prettier-ignore
        p('Q182864', 'Stade San Mamés', 'monument', ['sport', 'monuments'], 43.26368, -2.9481, 3, 'San Mamés est un stade de football situé à Bilbao en Espagne. Inauguré à l\'été 2013, il accueille les matchs à domicile de l\'Athletic Club. Il remplace l\'ancien stade San Mamés.', 'San Mames Barria eta Bilboko ikuspegia.jpg', 'Stade San Mamés (2013)', 41),
        // prettier-ignore
        p('Q2350964', 'Cathédrale Saint-Jacques de Bilbao', 'church', ['monuments', 'history'], 43.25694, -2.92389, 2, 'La cathédrale Saint-Jacques de Bilbao (en basque Bilboko Done Jakue katedrala, en espagnol Catedral de Santiago de Bilbao) est une cathédrale et une basilique mineure catholique romaine, siège du diocèse de Bilbao, au Pays basque espagnol.', 'Iglesia Catedral de Santiago.jpg', 'Cathédrale Saint-Jacques de Bilbao', 29),
        // prettier-ignore
        p('Q127064', 'Musée des Beaux-Arts de Bilbao', 'museum', ['museums', 'art'], 43.26528, -2.93806, 2, 'Le musée des Beaux-Arts de Bilbao est situé dans la ville de Bilbao, dans la province basque de Biscaye (nord de l\'Espagne). Il est actuellement l\'un des principaux musées de peinture et sculpture du pays.', 'Bilbao Monumento Arriaga.jpg', 'Musée des Beaux-Arts de Bilbao', 20),
        // prettier-ignore
        p('Q3121267', 'Tour Iberdrola', 'monument', ['monuments', 'history', 'photo'], 43.2675, -2.93861, 2, 'La Tour Iberdrola est un gratte-ciel de 165 mètres de hauteur dont la construction a débuté à Bilbao le 19 mars 2007 et s\'est terminée durant le premier trimestre 2011. Ce gratte-ciel remplace le projet de la Tour Foral.', 'Iberdrola Tower 2019.jpg', 'Tour Iberdrola', 15),
        // prettier-ignore
        p('Q2620707', 'Palais Chávarri', 'monument', ['monuments', 'history', 'photo'], 43.2634, -2.9356, 2, 'Le palais Chávarri (en espagnol : palacio Chávarri) est un bâtiment de style éclectique inspiré par l’architecture Renaissance flamande. Il est situé dans la ville de Bilbao, dans le Nord de l\'Espagne.', 'Bilbao - Plaza Moyúa y Palacio Chávarri (Subdelegación del Gobierno) 2.jpg', 'Palais Chávarri', 10),
        // prettier-ignore
        p('Q3042262', 'Parc Casilda Iturrizar', 'park', ['nature', 'family'], 43.26583, -2.94111, 2, 'Le parc de Doña Casilda Iturrizar aussi connu comme parc Casilda Iturrizar est un parc municipal de la ville de Bilbao, au Pays basque en Espagne.', 'Doña Casilda Iturrizar Park, Bilbao, July 2010 (05).JPG', 'Parc Casilda Iturrizar', 8),
        // prettier-ignore
        p('Q6465160', 'Pont de La Salve', 'monument', ['monuments', 'history', 'photo'], 43.26938, -2.9318, 2, 'Le pont de La Salve (espagnol : Puente de La Salve), anciennement appelé pont des Princes d\'Espagne (espagnol : Puente Príncipes de España) jusqu\'à son changement de nom en 2016, est un pont qui enjambe la ria de Bilbao, à Bilbao, en Biscaye, en Espagne.', 'Puente de La Salve, Bilbao, July 2010 (07).JPG', 'Pont de La Salve', 8),
        // prettier-ignore
        p('Q3042272', 'Musée maritime de Bilbao', 'museum', ['museums', 'history'], 43.26629, -2.94656, 2, 'Le Musée maritime de la ria de Bilbao (Museo Marítimo Ría de Bilbao en espagnol, Bilboko Itsasadarra Itsas Museoa en euskara) est un musée situé dans la ville de Bilbao, dans la province basque de Biscaye, (Espagne).', 'Itsasmuseum Bilbao.jpg', 'Musée maritime de Bilbao', 7),
        // prettier-ignore
        p('Q3397318', 'Pont de la Mairie', 'monument', ['monuments', 'history', 'photo'], 43.26306, -2.92389, 2, 'Le pont de la Mairie (Puente del Ayuntamiento en espagnol) est un pont-levis situé dans la ville biscaïenne de Bilbao (Pays basque - Espagne), qui enjambe la ria du Nervión en reliant le secteur d\'Abando, avec les terrains appartenant à l\'Elizate disparue…', 'Puente del Ayuntamiento.jpg', 'Pont de la Mairie (Bilbao)', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('cordoba');
    return {
      city: {
        key: 'cordoba',
        name: 'Cordoue',
        aliases: ['cordoue', 'cordoba'],
        center: { latitude: 37.8792, longitude: -4.7797 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q33200', 'Mosquée-cathédrale de Cordoue', 'church', ['monuments', 'history'], 37.87895, -4.77952, 4, 'La cathédrale de Cordoue, également connue sous le nom de « mosquée-cathédrale de Cordoue » (Mezquita-Catedral de Córdoba) et sous son nom canonique et officiel de cathédrale Notre-Dame-de-l\'Assomption (Catedral de Nuestra Señora de la Asunción), est un…', 'Mezquita de Córdoba desde el aire (Córdoba, España).jpg', 'Mosquée-cathédrale de Cordoue', 61),
        // prettier-ignore
        p('Q97625199', 'Tour de la Calahorra', 'monument', ['monuments', 'history', 'photo'], 37.87556, -4.77667, 2, 'La tour de la Calahorra (de Qal\'a horra, "forteresse libre" en arabe) est une forteresse d\'origine almohade située sur la rive gauche du Guadalquivir à Cordoue en Espagne.', 'Spain Andalusia Cordoba BW 2015-10-27 12-11-37.jpg', 'Tour de la Calahorra', 14),
        // prettier-ignore
        p('Q2696372', 'Tour de la Malmuerta', 'monument', ['monuments', 'history', 'photo'], 37.8917, -4.7775, 2, 'La tour de la Malmuerta (Torre de la Malmuerta) est une tour de style mudéjar située près de la Place de Cólon, au nord de la vieille ville de Cordoue en Espagne.', 'Córdoba (52018342261).jpg', 'Tour de la Malmuerta', 9),
        // prettier-ignore
        p('Q1105932', 'Porte du Pont', 'monument', ['monuments', 'history', 'photo'], 37.8778, -4.77972, 2, 'La porte du pont est une porte de style Renaissance située dans la ville de Cordoue en Espagne.', 'Puerta del Puente, Córdoba (España).JPG', 'Porte du Pont (Cordoue)', 8),
        // prettier-ignore
        p('Q97625649', 'Temple romain de Cordoue', 'monument', ['monuments', 'history', 'photo'], 37.88476, -4.77639, 2, 'Le temple romain de Cordoue est un édifice cultuel antique dans la ville espagnole de Cordoue. Ce grand temple corinthien, très similaire à la Maison carrée de Nîmes, est construit au Ier siècle apr. J.-C.', 'Temple romain 1031-R.jpg', 'Temple romain de Cordoue', 7),
        // prettier-ignore
        p('Q3818305', 'Mausolée romain de Cordoue', 'monument', ['monuments', 'history', 'photo'], 37.8851, -4.78496, 2, 'Le mausolée romain de Cordoue est une ancienne structure située dans les jardins de la Victoria, à Cordoue, en Andalousie, dans le sud de l\'Espagne.', 'Mausoleoromano.jpg', 'Mausolée romain de Cordoue', 6),
        // prettier-ignore
        p('Q7126321', 'Palais de la Merced', 'monument', ['monuments', 'history', 'photo'], 37.89032, -4.7802, 2, 'Le palais de la Merced est un bâtiment historique de Cordoue, en Andalousie, dans le Sud de l\'Espagne.', 'WLM14ES - 17102009 115059 CRDB 1196 - .jpg', 'Palais de la Merced', 6),
        // prettier-ignore
        p('Q15529756', 'Tour de Belén', 'monument', ['monuments', 'history', 'photo'], 37.87676, -4.7834, 2, 'La Tour de Belén (en espagnol, Torre de Belén), (littéralement: Tour de Bethléem) est située dans le quartier San Basilio de Cordoue, en Espagne. Elle fait partie du centre Historique de Cordoue, inscrit au Patrimoine Mondial de l\'UNESCO.', 'Torre de Belén - Córdoba (España) 01.JPG', 'Tour de Belén', 6),
        // prettier-ignore
        p('Q1108182', 'Église Saint-Laurent de Cordoue', 'church', ['monuments', 'history'], 37.88856, -4.76889, 2, 'L\'église Saint-Laurent (espagnol : iglesia de San Lorenzo) est une des églises fernandines de Cordoue (Espagne), située dans le quartier de San Lorenzo auquel elle donne son nom.', 'Exterior de la iglesia de San Lorenzo de Córdoba--3.jpg', 'Église Saint-Laurent de Cordoue', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('san-sebastian');
    return {
      city: {
        key: 'san-sebastian',
        name: 'Saint-Sébastien',
        aliases: ['saint sebastien', 'san sebastian', 'donostia'],
        center: { latitude: 43.3214, longitude: -1.9856 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q2720154', 'Plage de la Concha', 'beach', ['beaches', 'water'], 43.31562, -1.99101, 2, 'La plage de la Concha (en basque : Kontxa hondartza, en espagnol : playa de la Concha) est une plage située sur la côte basque dans la baie de la Concha, dans la ville de Saint-Sébastien (Espagne).', 'Donostia Kontxa Loretope gainetik2.JPG', 'Plage de la Concha', 24),
        // prettier-ignore
        p('Q2942904', 'Cathédrale du Bon-Pasteur de Saint-Sébastien', 'church', ['monuments', 'history'], 43.31667, -1.98167, 2, 'La cathédrale du Bon-Pasteur est l\'un des principaux sanctuaires catholiques de la ville de Saint-Sébastien, l\'une des trois principales agglomérations de la communauté autonome du Pays basque, dans la province du Guipuscoa.', 'San Sebastián Cathedral 01.jpg', 'Cathédrale du Bon-Pasteur de Saint-Sébastien', 17),
        // prettier-ignore
        p('Q2701401', 'Palais de Miramar', 'monument', ['monuments', 'history', 'photo'], 43.31456, -1.99848, 2, 'Le palais de Miramar (aussi appelé Palacio Municipal Miramar ou Palacio Real en espagnol et Miramar Jauregia en basque) est un palais de style anglais situé dans la ville de Saint-Sébastien (Espagne) construit en 1893 sur ordre de la Maison royale…', 'San Sebastian Palacio Miramar edited.jpg', 'Palais de Miramar', 11),
        // prettier-ignore
        p('Q2842138', 'Basilique Sainte-Marie-du-Chœur de Saint-Sébastien', 'church', ['monuments', 'history'], 43.32397, -1.98672, 2, 'La basilique Sainte-Marie-du-Coro (en basque : Koruko Andre Mariaren basilika et en espagnol : Basílica de Nuestra Señora del Coro) est une basilique catholique du diocèse de Saint-Sébastien en Espagne.', 'San Sebastian Basilica of Saint Mary of Coro 002 edited.jpg', 'Basilique Sainte-Marie-du-Chœur de Saint-Sébastien', 10),
        // prettier-ignore
        p('Q2032871', 'Plage d\'Ondarreta', 'beach', ['beaches', 'water'], 43.31668, -2.00187, 2, 'La plage d\'Ondarreta située sur la côte basque dans la baie de la Concha est une plage urbaine de la ville de Saint-Sébastien (Pays basque - Espagne).', 'Ondarreta Donostia 2006-07-08.JPG', 'Plage d\'Ondarreta', 10),
        // prettier-ignore
        p('Q3181342', 'Pont María Cristina', 'monument', ['monuments', 'history', 'photo'], 43.31736, -1.97831, 2, 'Le pont María Cristina est un pont sur la rivière Urumea qui traverse la ville basque de Saint-Sébastien dans le nord de l\'Espagne. Il est baptisé du nom de la reine Marie-Christine.', 'View from Tabakalera - April 2019 (6).jpg', 'Pont María Cristina', 10),
        // prettier-ignore
        p('Q3329346', 'Musée San Telmo', 'museum', ['museums', 'history'], 43.32477, -1.9853, 2, 'Le musée San Telmo est musée espagnol consacré à l\'ethnographie, à l\'histoire et à la peinture. Il est situé à Saint-Sébastien sur la plaza de Zuloaga du côté du mont Urgull, à une vingtaine de kilomètres de la frontière française.', 'San Sebastian - San Telmo 07.jpg', 'Musée San Telmo', 9),
        // prettier-ignore
        p('Q2111043', 'Plage de Zurriola', 'beach', ['beaches', 'water'], 43.32639, -1.975, 2, 'La plage de la Zurriola ou de Zurriola voire plus simplement Zurriola, aussi connue sous l\'appellation plage de Gros, située sur la côte basque est une des trois plages de la ville de Saint-Sébastien (Espagne).', 'Donostia Zurriola Ulia menditik.JPG', 'Plage de Zurriola', 9),
        // prettier-ignore
        p('Q1072981', 'Chillida-Leku', 'museum', ['museums', 'history'], 43.27865, -1.99862, 2, 'Chillida-Leku (littéralement « le lieu de Chillida », en basque) est un musée essentiellement à ciel ouvert dédiée à l\'exposition de la majeure partie des œuvres du sculpteur espagnol Eduardo Chillida.', 'Chillida-Leku.jpg', 'Chillida-Leku', 7),
        // prettier-ignore
        p('Q4846114', 'Palais d\'Aiete', 'monument', ['monuments', 'history', 'photo'], 43.30553, -1.99201, 2, 'Le palais d\'Aiete (en basque Aieteko jauregia, en espagnol Palacio de Ayete) est un palais résidentiel, situé dans le quartier du même nom de la ville de Saint-Sébastien dans le Pays basque espagnol.', 'Adierazpena Bake Etxearen aurrean.jpg', 'Palais d\'Aiete', 6),
        // prettier-ignore
        p('Q20880625', 'Cimetière de Polloe', 'monument', ['monuments', 'history', 'photo'], 43.31756, -1.96459, 2, 'Le cimetière de Polloe est un cimetière situé dans le quartier de Egia à Saint-Sébastien, capitale de la province du Guipuscoa dans le Pays basque espagnol.', 'San Sebastián - Cementerio de Polloe 001.jpg', 'Cimetière de Polloe', 5),
        // prettier-ignore
        p('Q24035293', 'Parc Lore-Baratzak', 'park', ['nature', 'family'], 43.3222, -1.95306, 2, 'Le parc Uliako Lore-Baratzak se trouve dans le quartier Ulia de Saint-Sébastien, au carrefour de la promenade du même nom et de la rue Jose A. Elósegi.', 'Lore Baratzak 2015 10 25.jpg', 'Parc Lore-Baratzak', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('alicante');
    return {
      city: {
        key: 'alicante',
        name: 'Alicante',
        aliases: ['alicante', 'alacant'],
        center: { latitude: 38.3453, longitude: -0.4831 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q429562', 'Château de Santa Barbara', 'monument', ['monuments', 'history', 'photo'], 38.349, -0.478, 2, 'Le château de Santa Barbara est un château fort qui domine la ville d\'Alicante, sur la côte méditerranéenne espagnole. Il est un haut lieu de la mémoire de l\'histoire espagnole, connu notamment en tant que prison durant la guerre d\'Espagne.', 'Castillo de Santa Barbara.jpg', 'Château de Santa Barbara (Alicante)', 15),
        // prettier-ignore
        p('Q636891', 'Musée archéologique d\'Alicante', 'museum', ['museums', 'history'], 38.35375, -0.47639, 2, 'Le musée archéologique d\'Alicante (en espagnol : Museo Arqueológico de Alicante), anciennement appelé musée archéologique provincial d\'Alicante et connu sous l\'acronyme MARQ, est situé sur la place Doctor Gómez Ulla, à Alicante en Espagne.', 'MARQ Alacant.JPG', 'Musée archéologique d\'Alicante', 13),
        // prettier-ignore
        p('Q2942405', 'Cathédrale Saint-Nicolas d\'Alicante', 'church', ['monuments', 'history'], 38.34544, -0.4825, 2, 'La cathédrale Saint-Nicolas-de-Bari est une cocathédrale de la ville d\'Alicante, dans la communauté valencienne en Espagne. Elle partage le siège du diocèse d\'Orihuela-Alicante avec la cathédrale d\'Orihuela. Elle est nommée d\'après saint Nicolas de Bari.', 'Alacant 039.jpg', 'Cathédrale Saint-Nicolas d\'Alicante', 9),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('lanzarote');
    return {
      city: {
        key: 'lanzarote',
        name: 'Lanzarote',
        aliases: ['lanzarote'],
        center: { latitude: 29.035, longitude: -13.635 },
        timezone: 'Atlantic/Canary',
      },
      places: [
        // prettier-ignore
        p('Q739109', 'Volcan de la Corona', 'monument', ['monuments', 'history', 'photo'], 29.18361, -13.48528, 2, 'Le volcan de la Corona, ou Montaña Corona, est un volcan du centre de l\'île de Lanzarote dans les îles Canaries. Culminant à 609 m d\'altitude, il est situé sur la commune de Haría et domine un vaste champ de lave, le Malpaís de la Corona.', 'Volcàn La Corona depuis le LZ-201 au dessus de Guinate.jpg', 'Volcan de la Corona', 15),
        // prettier-ignore
        p('Q1799639', 'Jardin de Cactus', 'park', ['nature', 'family'], 29.0804, -13.47628, 2, 'Le Jardin de Cactus est un parc situé dans l\'ancienne carrière de Guatiza dans la commune de Teguise au nord de l\'île de Lanzarote dans l\'archipel des Canaries.', 'Lanzarote Jardin de Cactus Kaktusgarten.jpg', 'Jardin de Cactus', 9),
        // prettier-ignore
        p('Q287592', 'Mirador del Río', 'viewpoint', ['viewpoints', 'photo'], 29.21444, -13.48111, 2, 'Le Mirador del Río est un point de vue remarquable situé à l\'extrême nord de l\'île de Lanzarote (îles Canaries). Il a été aménagé par l\'artiste et architecte César Manrique, lui-même originaire de Lanzarote.', 'Lanzarote Nov 2002 064.jpg', 'Mirador del Río', 6),
        // prettier-ignore
        p('Q6063104', 'Parc naturel de Los Volcanes', 'park', ['nature', 'family'], 29.00198, -13.67592, 2, 'Le parc naturel de Los Volcanes, en espagnol parque natural de Los Volcanes, est un parc naturel d\'Espagne situé dans les îles Canaries, sur l\'île de Lanzarote.', 'Los Hervideros - Lanzarote - LH14.jpg', 'Parc naturel de Los Volcanes', 6),
        // prettier-ignore
        p('Q2185489', 'Phare de Punta Pechiguera', 'monument', ['monuments', 'history', 'photo'], 28.85569, -13.87254, 2, 'Le phare de Punta Pechiguera ou phare de Pechiguera est un phare situé sur l\'extrémité sud-ouest de l\'île de Lanzarote, dans les Îles Canaries (Espagne).', 'Yaiza Playa Blanca - Calle Dinamarca - Faro de Pechiguera 04 ies.jpg', 'Phare de Punta Pechiguera', 6),
        // prettier-ignore
        p('Q123759189', 'Montaña Roja', 'monument', ['monuments', 'history', 'photo'], 28.86861, -13.85778, 2, 'La Montaña Roja est un volcan du sud de l\'île de Lanzarote dans les îles Canaries. Culminant à 198 m d\'altitude, il est situé sur la commune de Yaiza et domine la station balnéaire de Playa Blanca.', 'Montaña Roja depuis la Crabela.jpg', 'Montaña Roja', 4),
        // prettier-ignore
        p('Q23979455', 'Montaña Tamia', 'monument', ['monuments', 'history', 'photo'], 29.03583, -13.63722, 2, 'La Montaña Tamia est un volcan du centre de l\'île de Lanzarote dans les îles Canaries. Culminant à 551 m d\'altitude, il est situé sur la commune de Teguise.', 'Montaña Tamia vers Tao.jpg', 'Montaña Tamia', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('fuerteventura');
    return {
      city: {
        key: 'fuerteventura',
        name: 'Fuerteventura',
        aliases: ['fuerteventura'],
        center: { latitude: 28.4, longitude: -14 },
        timezone: 'Atlantic/Canary',
      },
      places: [
        // prettier-ignore
        p('Q2054008', 'Parc naturel de Corralejo', 'park', ['nature', 'family'], 28.69306, -13.84278, 2, 'Le parc natural de Corralejo (en espagnol : parque natural de Corralejo) est un parc naturel situé sur l\'île de Fuerteventura dans l\'archipel des îles Canaries (Espagne) a été créé en 1994. Il est également appelé « parc des dunes de Corralejo ».', 'Pisadas en la arena, Dunas de Corralejo, Fuerteventura, España, 2015.jpg', 'Parc naturel de Corralejo', 6),
        // prettier-ignore
        p('Q6063096', 'Parc naturel de Jandía', 'park', ['nature', 'family'], 28.09621, -14.32892, 2, 'Le parc naturel de Jandía (en espagnol : parque natural de Jandía) est un parc naturel espagnol créé le 19 juin 1987 au sud de l\'île de Fuerteventura dans les îles Canaries.', '0004451877-original.jpg', 'Parc naturel de Jandía', 5),
        // prettier-ignore
        p('Q24024922', 'Monument naturel de Malpaís de la Arena', 'monument', ['monuments', 'history', 'photo'], 28.63938, -13.92895, 2, 'Le monument naturel de Malpaís de la Arena est une aire protégée de type monument naturel classée site d\'importance communautaire, créée en 1987 dans les îles Canaries (Espagne).', 'Inland northern Fuerteventura, rock formations in Malpais de la Arena.jpg', 'Monument naturel de Malpaís de la Arena', 4),
        // prettier-ignore
        p('Q23695752', 'Parc rural de Betancuria', 'park', ['nature', 'family'], 28.42628, -14.07555, 2, 'Le parc rural de Betancuria est une aire protégée de type parc naturel classée zone spéciale de conservation et site d\'importance communautaire, créée en 1987 dans les îles Canaries (Espagne).', '16544 Hektar groß ist der Landschaftspark von Betancuria. 01.jpg', 'Parc rural de Betancuria', 4),
        // prettier-ignore
        p('Q5856442', 'Phare de Morro Jable', 'monument', ['monuments', 'history', 'photo'], 28.0461, -14.333, 2, 'Le phare de Morro Jable (aussi connu sous le nom de phare de La Entallada) est un phare situé sur la plage près de la station balnéaire de Morro Jable, sur l\'île de Fuerteventura, dans les Îles Canaries (Espagne).', 'Leuchtturm Jandia.JPG', 'Phare de Morro Jable', 4),
        // prettier-ignore
        p('Q5856468', 'Phare de Punta La Entallada', 'monument', ['monuments', 'history', 'photo'], 28.23028, -13.94861, 2, 'Le phare de Punta La Entallada (aussi connu sous le nom de phare de La Entallada) est un phare situé près du village de Las Playitas à Tuineje, sur l\'île de Fuerteventura, dans les îles Canaries (Espagne).', 'Tuineje - Calle Laurel - Faro de la Entallada 06 ies.jpg', 'Phare de Punta La Entallada', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('menorca');
    return {
      city: {
        key: 'menorca',
        name: 'Minorque',
        aliases: ['minorque', 'menorca'],
        center: { latitude: 39.9854, longitude: 4.1147 },
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q730526', 'Cathédrale de Ciutadella', 'church', ['monuments', 'history'], 40.00167, 3.8375, 2, 'La cathédrale Sainte-Marie est une cathédrale catholique située dans la ville de Ciutadella de Menorca, dans la communauté autonome des Îles Baléares, en Espagne. Elle se situe dans la partie la plus haute de la ville. Elle est le siège du diocèse de Minorque.', 'Menorca 2022 - west façade.jpg', 'Cathédrale de Ciutadella', 13),
        // prettier-ignore
        p('Q1972356', 'Naveta d\'Es Tudons', 'monument', ['monuments', 'history', 'photo'], 40.00313, 3.89156, 2, 'La Naveta d\'Es Tudons est un monument funéraire, de type naveta, situé sur la commune de Ciutadella de Menorca, sur l\'île de Minorque, dans l\'archipel des Baléares, en Espagne. L\'édifice est daté de l\'Âge du bronze.', 'Naveta dels TUDONS Menorca ( Illes Balears ) - panoramio.jpg', 'Naveta d\'Es Tudons', 10),
        // prettier-ignore
        p('Q2970599', 'Château de Saint Philippe', 'monument', ['monuments', 'history', 'photo'], 39.86528, 4.30569, 2, 'Le château de Saint-Philippe, également appelé fort Saint-Philippe ou citadelle Saint-Philippe, en catalan : Castell de Sant Felip et en espagnol : Castillo de San Felipe, est une forteresse qui gardait l\'entrée du port de Mahón, sur l\'île de Minorque.', 'A plan of St Philips Castle and fortifications in the island of Minorca.jpg', 'Château de Saint Philippe', 9),
        // prettier-ignore
        p('Q1530661', 'Parc naturel de l\'Albufera del Grao', 'park', ['nature', 'family'], 39.97639, 4.23972, 2, 'Le Parc Naturel de la Albufera del Grao (en catalan Parc Natural de s\'Albufera des Grau) est un espace naturel protégé espagnol situé au nord-est de Minorque, communauté autonome des Îles Baléares, à environ deux kilomètres de la ville de Mahón, qui a été…', 'S\'Albufera des Grau (Parc Natural de) 018.jpg', 'Parc naturel de l\'Albufera del Grao', 9),
        // prettier-ignore
        p('Q578936', 'Cala\'n Porter', 'beach', ['beaches', 'water'], 39.87681, 4.13532, 2, 'Cala en Porter, ou Cala\'n Porter en minorquin (variété du catalan), est une localité de la commune d\'Alayor, sur l\'île de Minorque, Baléares, Espagne. Cala\'n Porter est à 11 kilomètres au sud d\'Alayor.', 'Torre d\'en Galmés 4.jpg', 'Cala\'n Porter', 8),
        // prettier-ignore
        p('Q462996', 'Torre d\'en Galmés', 'monument', ['monuments', 'history', 'photo'], 39.9023, 4.115, 2, 'Torre d\'en Galmés, ou selon sa dénomination complète le village talayotique de Torre d\'en Galmés, est un site archéologique situé sur la commune d\'Alaior, sur l\'île de Minorque, dans l\'archipel des Baléares, en Espagne.', 'Cercle 6 Torre d\'en Galmés.jpg', 'Torre d\'en Galmés', 7),
        // prettier-ignore
        p('Q927907', 'Cala Morell', 'monument', ['monuments', 'history', 'photo'], 40.05762, 3.88251, 2, 'Cala Morell, ou selon sa dénomination complète le village côtier de Coll de Cala Morell, est un site archéologique situé dans la municipalité de Ciutadella de Menorca, sur l\'île de Minorque, dans l\'archipel des Baléares, en Espagne.', 'Es Coll de Cala Morell.jpg', 'Cala Morell', 6),
        // prettier-ignore
        p('Q16190024', 'Grotte d\'Es Coloms', 'monument', ['monuments', 'history', 'photo'], 39.93285, 4.03896, 2, 'La grotte d\'Es Coloms est une grotte naturelle située sur la commune d\'Es Migjorn Gran sur l\'île espagnole de Minorque. Elle a été utilisée comme espace funéraire à la période post-talayotique.', 'Cova des Coloms es Migjorn Gran.JPG', 'Grotte d\'Es Coloms', 6),
        // prettier-ignore
        p('Q5856428', 'Phare de Isla del Aire', 'monument', ['monuments', 'history', 'photo'], 39.79944, 4.29306, 2, 'Le Phare de Isla del Aire est un phare situé sur l\'îlot Île de l\'Air, face à Punta Prima sur la commune de Sant Lluís, à l\'extrémité sud de l\'île de Minorque, dans l\'archipel des Îles Baléares (Espagne).', 'Faro de la Isla del Aire.jpg', 'Phare de Isla del Aire', 5),
        // prettier-ignore
        p('Q5856471', 'Phare de Punta Nati', 'monument', ['monuments', 'history', 'photo'], 40.05006, 3.82359, 2, 'Le Phare de Punta Nati est un phare situé sur Punta Nati au nord du port de Ciutadella de Menorca, à l\'extrémité nord-ouest de l\'île de Minorque, dans l\'archipel des Îles Baléares (Espagne).', 'Faro Punta Nati JGT.jpg', 'Phare de Punta Nati', 5),
        // prettier-ignore
        p('Q2389896', 'Talatí de Dalt', 'monument', ['monuments', 'history', 'photo'], 39.8929, 4.2154, 2, 'Talatí de Dalt, ou selon sa dénomination complète le village talayotique de Talatí de Dalt, est un site archéologique situé dans la municipalité de Port Mahon, sur l\'île de Minorque, dans l\'archipel des Baléares, en Espagne.', 'Minorque Talati Dalt Taula - panoramio.jpg', 'Talatí de Dalt', 5),
        // prettier-ignore
        p('Q38500095', 'Tour de Sanitja', 'monument', ['monuments', 'history', 'photo'], 40.07349, 4.08393, 2, 'La tour de Sanitja est une tour de guet côtière du début du XIXe siècle située à Es Mercadal, sur l\'île de Minorque (Îles Baléares, Espagne). Elle est classée comme bien d\'intérêt culturel.', 'Sanitja tower.JPG', 'Tour de Sanitja', 5),
        // prettier-ignore
        p('Q11681904', 'Forteresse d\'Isabelle II', 'monument', ['monuments', 'history', 'photo'], 39.8742, 4.31306, 2, 'La forteresse d\'Isabelle II ou forteresse de la Mola est un complexe militaire espagnol situé sur la péninsule de la Mola, dans l\'entrée du port de Mahón, île de Minorque, face au château de Saint Philippe, qui protège l\'entrée au port depuis l\'autre côté…', 'Fortalesa de la Mola (Maó) - 1.jpg', 'Forteresse d\'Isabelle II', 4),
        // prettier-ignore
        p('Q15125780', 'Navetes de Rafal Rubí', 'monument', ['monuments', 'history', 'photo'], 39.90817, 4.18979, 2, 'Les navetes de Rafal Rubí sont deux monuments funéraires de type naveta, datés de l\'âge du bronze (moyen à final), localisés sur la commune d\'Alaior, sur l\'île de Minorque dans l\'archipel des Îles Baléares en Espagne.', 'Rafal Rubí northern Naveta.JPG', 'Navetes de Rafal Rubí', 4),
        // prettier-ignore
        p('Q9061215', 'Son Catlar', 'monument', ['monuments', 'history', 'photo'], 39.954, 3.875, 2, 'Son Catlar, ou selon son nom complet le village talayotique de Son Catlar, est un site archéologique situé sur la commune de Ciutadella de Menorca, sur l\'île de Minorque dans l\'archipel des îles Baléares en Espagne.', 'Son Catlar Taula enclosure.jpg', 'Son Catlar', 4),
        // prettier-ignore
        p('Q1137979', 'Son Mercer de Baix', 'monument', ['monuments', 'history', 'photo'], 39.95442, 4.006, 2, 'Son Mercer de Baix, ou selon son nom complet le village naviforme de son Mercer de Baix, est un site préhistorique, situé sur la commune de Ferreries, sur l\'île de Minorque, dans l\'archipel des Baléares, en Espagne.', 'Cova des moro interior.jpg', 'Son Mercer de Baix', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('sardinia');
    return {
      city: {
        key: 'sardinia',
        name: 'Sardaigne',
        aliases: ['sardaigne', 'sardegna', 'sardinia', 'cagliari', 'olbia', 'alghero'],
        center: { latitude: 40.0865, longitude: 9.0198 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q253241', 'Su Nuraxi', 'monument', ['monuments', 'history', 'photo'], 39.70583, 8.99056, 3, 'Su Nuraxi est un site archéologique nuragique situé à l\'ouest de Barumini, dans la province de Sardaigne du Sud, en Sardaigne (Italie). Le site est constitué d\'un nuraghe complexe et d\'un village, édifiés à l\'âge du bronze.', 'Nuraghe village.JPG', 'Su Nuraxi', 36),
        // prettier-ignore
        p('Q1501051', 'Grotte de Neptune', 'monument', ['monuments', 'history', 'photo'], 40.56506, 8.16011, 2, 'Les grottes de Neptune (en catalan Coves de Neptú) sont des cavités naturelles d\'origine karstique situées sur le territoire de la commune d\'Alghero à 24 kilomètres du chef-lieu, province de Sassari, sur le versant nord-ouest de la presqu\'île du cap Caccia…', 'Grotta di nettuno sardinien.jpg', 'Grotte de Neptune (Alghero)', 23),
        // prettier-ignore
        p('Q2273465', 'Cathédrale d\'Alghero', 'church', ['monuments', 'history'], 40.5592, 8.3126, 2, 'La cathédrale d\'Alghero (en italien : duomo di Alghero ou cattedrale di Santa Maria Immacolata) est une église catholique romaine d\'Alghero, en Italie. Il s\'agit de la cathédrale du diocèse d\'Alghero-Bosa. Elle est dédiée à l\'Immaculée Conception.', 'Alghero - Katedra.jpg', 'Cathédrale d\'Alghero', 13),
        // prettier-ignore
        p('Q1189476', 'Église Notre-Dame de Mesumundu', 'church', ['monuments', 'history'], 40.587, 8.7457, 2, 'L’église Notre-Dame (en italien : Chiesa di Nostra Signora di Mesumundu) est une église située dans la commune de Siligo en Sardaigne en Italie, datant du VIe siècle et réaménagée aux Xe – XIe siècles.', 'Chiesa bizantina di Mesumundu, Siligo. Ingresso.JPG', 'Église Notre-Dame de Mesumundu', 13),
        // prettier-ignore
        p('Q728211', 'Cathédrale de Sassari', 'church', ['monuments', 'history'], 40.7267, 8.5581, 2, 'La cathédrale Saint-Nicolas de Sassari (en italien : cattedrale di San Nicola) est une église catholique située à Sassari, en Italie. Il s\'agit de la cathédrale de l\'archidiocèse de Sassari. Elle est dédiée à saint Nicolas de Myre.', 'Sassari, duomo, ext. 13.JPG', 'Cathédrale de Sassari', 12),
        // prettier-ignore
        p('Q1073495', 'Cathédrale Sainte-Marie de Cagliari', 'church', ['monuments', 'history'], 39.21889, 9.11722, 2, 'La cathédrale de Cagliari ou cathédrale Notre-Dame-de-l\'Assomption-et-Sainte-Cécile-Vierge-et-Martyre (en italien : Duomo di Cagliari ou Cattedrale di Santa Maria Assunta e di Santa Cecilia vergine e martire) est une église de la ville italienne de…', 'Cagliari kathedrale fassade01.jpg', 'Cathédrale Sainte-Marie de Cagliari', 11),
        // prettier-ignore
        p('Q473277', 'Basilique Saint-Gabin-Saint-Prote-et-Saint-Janvier de Porto Torres', 'church', ['monuments', 'history'], 40.83209, 8.40071, 2, 'La basilique Saint-Gabin-Saint-Prote-et-Saint-Janvier (italien : basilica di San Gavino, San Proto e San Gianuario ; sarde : basìlica de Santu Gavinu, Santu Protu e Santu Gianuari), ou simplement basilique Saint-Gabin et parfois qualifiée d\'église, est un…', 'San Gavino Aussenansicht.JPG', 'Basilique Saint-Gabin-Saint-Prote-et-Saint-Janvier de Porto Torres', 9),
        // prettier-ignore
        p('Q747586', 'Basilique Saint-Saturnin de Cagliari', 'church', ['monuments', 'history'], 39.21389, 9.12333, 2, 'La basilique Saint-Saturnin (italien : basilica di San Saturnino ; sarde : basìlica de Santu Sadurru) est une basilique mineure située à Cagliari, la capitale de la province italienne de la Sardaigne.', 'Visione frontale della Basilica di San Saturnino.JPG', 'Basilique Saint-Saturnin de Cagliari', 9),
        // prettier-ignore
        p('Q1151133', 'Musée archéologique national de Cagliari', 'museum', ['museums', 'history'], 39.22298, 9.11563, 2, 'Le musée archéologique national de Cagliari est le principal musée archéologique de Sardaigne.', 'Museo archeologico nazionale di Cagliari.jpg', 'Musée archéologique national de Cagliari', 7),
        // prettier-ignore
        p('Q386509', 'Tour de Saint-Pancrace', 'monument', ['monuments', 'history', 'photo'], 39.22136, 9.11671, 2, 'La tour de Saint-Pancrace (italien : torre di San Pancrazio ; sarde : turri de Santu Francau), construite pendant la domination pisane (1258-1326), est la plus haute tour de Cagliari.', 'Cagliari Castello Torre Pancrazio, Cagliari, Sardinia, Italy - panoramio.jpg', 'Tour de Saint-Pancrace', 7),
        // prettier-ignore
        p('Q3662867', 'Château de Saint-Michel', 'monument', ['monuments', 'history', 'photo'], 39.24476, 9.10972, 2, 'Le château de Saint-Michel (italien : castello di San Michele ; sarde : casteddu de Santu Miali) est un bâtiment fortifié datant de la période du judicat de Cagliari, qui se dresse sur la colline homonyme de Cagliari.', 'Castello San Michele CA.jpg', 'Château de Saint-Michel (Cagliari)', 6),
        // prettier-ignore
        p('Q3995469', 'Tour de l\'Éléphant', 'monument', ['monuments', 'history', 'photo'], 39.21796, 9.11494, 2, 'La tour de l\'Éléphant (italien : Torre dell\'Elefante) est la deuxième plus haute tour médiévale de Cagliari, après la tour de San Pancrazio.', 'Cagliari Elephant Tower.jpg', 'Tour de l\'Éléphant', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('malta');
    return {
      city: {
        key: 'malta',
        name: 'Malte',
        aliases: ['malte', 'malta', 'la valette', 'valletta'],
        center: { latitude: 35.88, longitude: 14.4 },
        timezone: 'Europe/Malta',
      },
      places: [
        // prettier-ignore
        p('Q755514', 'Hypogée de Ħal Saflieni', 'monument', ['monuments', 'history', 'photo'], 35.87133, 14.50739, 3, 'L’hypogée de Ħal Saflieni est un hypogée préhistorique situé à Malte. Les découvertes archéologiques réalisées sur le site ont contribué à définir une courte phase spécifique du Néolithique final au sein de la Préhistoire de Malte.', 'Hypogée Hal Saflieni.jpg', 'Hypogée de Ħal Saflieni', 46),
        // prettier-ignore
        p('Q613619', 'Co-cathédrale Saint-Jean de La Valette', 'church', ['monuments', 'history'], 35.89778, 14.51278, 3, 'La co-cathédrale Saint-Jean est une cathédrale catholique située à La Valette, à Malte.', 'St John\'s Co-Cathedral, Valletta 001.jpg', 'Co-cathédrale Saint-Jean de La Valette', 34),
        // prettier-ignore
        p('Q1368885', 'Palais magistral', 'monument', ['monuments', 'history', 'photo'], 35.89883, 14.51406, 2, 'Le palais magistral (en maltais Palazz Maġistrali) ou Palazz tal-Belt (Palais de la cité ou de La Valette), plus simplement Il-Palazz (le Palais) ou encore Grandmaster\'s Palace (Palais du grand maître) est un édifice monumental situé à La Valette, et la…', 'Valletta St Johns square Malta 2014 3.jpg', 'Palais magistral (Malte)', 26),
        // prettier-ignore
        p('Q1630170', 'Cathédrale Saint-Pierre-et-Saint-Paul de Mdina', 'church', ['monuments', 'history'], 35.88639, 14.40389, 2, 'La cathédrale Saint-Pierre-et-Saint-Paul de Mdina (couramment appelée « cathédrale Saint-Paul ») est une cathédrale catholique, église principale de l’archidiocèse catholique de Malte (l’un des deux diocèses de Malte) avec la co-cathédrale Saint-Jean de La…', 'St Paul\'s Cathedral Mdina.jpg', 'Cathédrale Saint-Pierre-et-Saint-Paul de Mdina', 25),
        // prettier-ignore
        p('Q742598', 'Għar Dalam', 'monument', ['monuments', 'history', 'photo'], 35.83642, 14.52803, 2, 'Għar Dalam est une grotte et un site préhistorique situé près de la ville de Birżebbuġa, dans le Sud-Est de l\'ile de Malte.', 'GharDalam-intérieur Grotte.jpg', 'Għar Dalam', 24),
        // prettier-ignore
        p('Q2207146', 'Fort Saint-Ange', 'monument', ['monuments', 'history', 'photo'], 35.89194, 14.51833, 2, 'Le Fort Saint-Ange (Fort Sant\'Angelo, anciennement Castrum Maris) est un fort militaire, édifié dans la commune de Il-Birgu au sud du Grand Harbour sur l\'île de Malte.', 'Malta-Fort-StAngelo-56.jpg', 'Fort Saint-Ange', 22),
        // prettier-ignore
        p('Q882491', 'Grotte bleue', 'monument', ['monuments', 'history', 'photo'], 35.82139, 14.45667, 2, 'La grotte bleue (blue grotto) est une grotte maritime longue de 43 m avec une profondeur allant jusqu’à 40 m, enchevêtrée avec six autres grottes successives. Elle se trouve près de Wied iż-Żurrieq au sud de Żurrieq au sud-ouest de l’île de Malte.', 'Grotto0287.JPG', 'Grotte bleue (Malte)', 22),
        // prettier-ignore
        p('Q1438745', 'Fort Saint-Elme', 'monument', ['monuments', 'history', 'photo'], 35.90194, 14.51861, 2, 'Le fort Saint-Elme (en anglais : Fort St. Elmo ; en maltais : Forti Sant’ Iermu) est une forteresse située à l\'extrémité de la péninsule de Xiberras à Malte.', 'Fort St. Elmo; Valletta, Malta.jpg', 'Fort Saint-Elme (Malte)', 21),
        // prettier-ignore
        p('Q867647', 'Citadelle de Gozo', 'monument', ['monuments', 'history', 'photo'], 36.04647, 14.23957, 2, 'La Citadelle de Gozo, aussi connue sous le nom de Castello est un ensemble de fortifications dominant la ville d\'Ir-Rabat, capitale de l\'île de Gozo appartenant à l\'archipel maltais.', 'Citadel.png', 'Citadelle de Gozo', 20),
        // prettier-ignore
        p('Q1431801', 'Fort Ricasoli', 'monument', ['monuments', 'history', 'photo'], 35.8975, 14.52583, 2, 'Le fort Ricasoli (en maltais Il-Forti Rikażli) est une fortification des chevaliers de l\'ordre de Saint-Jean de Jérusalem à Kalkara sur l\'île de Malte sur la pointe Sottile. Juste à côté, se situe le studio de cinéma Malta Film Studios.', 'Sudika Kalkara Fort Ricasoli.jpg', 'Fort Ricasoli', 19),
        // prettier-ignore
        p('Q1549852', 'Palais Saint-Antoine', 'monument', ['monuments', 'history', 'photo'], 35.89639, 14.44694, 2, 'Le palais Saint-Antoine (en maltais : Palazz ta\' Sant\'Anton ; en anglais : St Anton Palace) est un palais situé à Attard, sur l\'île de Malte.', 'Malta Attard San Anton Palace BW 2011-10-09 10-06-16.jpg', 'Palais Saint-Antoine', 17),
        // prettier-ignore
        p('Q2898298', 'Musée national d\'archéologie', 'museum', ['museums', 'history'], 35.8975, 14.51125, 2, 'Le Musée national d\'archéologie (en maltais Il-Mużew Nazzjonali tal-Arkeoloġija, en anglais National Museum of Archaeology) de Malte est situé à La Valette, dans l\'auberge hospitalière de la langue de Provence construit en 1571 en même temps que la ville…', 'Malta - Valletta - Triq ir-Repubblika + Auberge de Provence 01 ies.jpg', 'Musée national d\'archéologie (Malte)', 16),
        // prettier-ignore
        p('Q991665', 'Palais Verdala', 'monument', ['monuments', 'history', 'photo'], 35.86152, 14.40062, 2, 'Le palais Verdala (en maltais : Palazz Verdala ; en anglais : Verdala Palace) est une résidence de campagne située à Is-Siġġiewi, réalisée sur les plans de Ġlormu Cassar en 1586 à la demande du grand maître de l\'ordre de Saint-Jean de Jérusalem Hugues…', 'Building Malta.jpg', 'Palais Verdala', 16),
        // prettier-ignore
        p('Q1366489', 'Fort Manoel', 'monument', ['monuments', 'history', 'photo'], 35.90278, 14.50528, 2, 'Le Fort Manoel est une fortification qui se dresse à Malte sur l\'île Manoel, située face à la ville de Il-Gżira dans le Marsamxett Harbour au nord de La Valette et commande l\'accès de ce port ainsi qu\'au mouillage de la crique de Tas-Sliema.', 'Malta - Gzira - Manoel Island - Fort Manoel (Ferry Sliema-Valletta) 02 ies.jpg', 'Fort Manoel', 13),
        // prettier-ignore
        p('Q1017641', 'Jardins du Bosquet', 'park', ['nature', 'family'], 35.86139, 14.39889, 2, 'Les Jardins du Bosquet (en maltais : Boschetto ; en anglais : Buskett Garden) sont la seule surface boisée de l\'archipel maltais, d\'une surface d\'environ 30 ha, autour du wied il-Luq.', 'Malta - Siggiewi - Buskett Gardens+Verdala Palace (Laferla Cross) 01 ies.jpg', 'Jardins du Bosquet', 13),
        // prettier-ignore
        p('Q1738896', 'Tour Sainte-Agathe', 'monument', ['monuments', 'history', 'photo'], 35.97467, 14.34297, 2, 'La tour Sainte-Agathe (en anglais St. Agatha\'s Tower, en maltais Torri ta \'Sant\'Agata), ou plus communément appelée la Tour Rouge à cause de sa couleur, est une des tours côtières de Malte, située dans la ville d\'Il-Mellieħa.', 'St. Agatha\'s Tower-NW.JPG', 'Tour Sainte-Agathe', 12),
        // prettier-ignore
        p('Q1997378', 'Fort Saint-Michel', 'monument', ['monuments', 'history', 'photo'], 35.8844, 14.5189, 2, 'Le fort Saint Michel (en maltais Il-Forti San Mikiel et Fort St. Michael en anglais) est un fort militaire, édifié sur la presqu\'île d\'Isla au sud du Grand Port sur l\'île de Malte.', 'Senglea Land Front 1725.jpg', 'Fort Saint-Michel (Malte)', 11),
        // prettier-ignore
        p('Q6974470', 'MUŻA', 'museum', ['museums', 'art'], 35.89639, 14.51139, 2, 'Le MUŻA (acronyme de Mużew Nazzjonali tal-Arti, en français : Musée National des Arts) est un musée d\'art situé à La Valette, dans l\'auberge hospitalière d\'Italie. Inauguré en 2018, il est géré par Heritage Malta.', 'Auberge d\'Italie, Valletta 002.jpg', 'MUŻA', 11),
        // prettier-ignore
        p('Q15527073', 'Aqueduc Wignacourt', 'monument', ['monuments', 'history', 'photo'], 35.89, 14.47, 2, 'L\'Aqueduc Wignacourt est une partie du système de canalisations construit à Malte au début du XVIIe siècle afin de pourvoir en eau La Valette, la nouvelle capitale de l\'île. Il mesure 5,2 km.', 'Malta - Santa Venera - Triq il-Kbira San Guzepp + aqueduct + council 04 ies.jpg', 'Aqueduc Wignacourt', 10),
        // prettier-ignore
        p('Q810099', 'Basilique Saint-Georges de Rabat', 'church', ['monuments', 'history'], 36.044, 14.2392, 2, 'La basilique Saint-Georges, également connu sous le nom d\'église collégiale Saint-Georges (en maltais : San orġ) est une basilique catholique du diocèse de Gozo située à Rabat, sur l\'île de Gozo (Malte).', 'Basílica de San Jorge, Victoria, isla de Gozo, Malta, 2021-08-22, DD 04.jpg', 'Basilique Saint-Georges de Rabat', 9),
        // prettier-ignore
        p('Q3013993', 'Musée maritime de Malte', 'museum', ['museums', 'history'], 35.88764, 14.52083, 2, 'Le musée maritime de Malte est situé dans une ancienne installation navale à Vittoriosa, près de La Valette, sur l\'île de Malte. Il présente l\'histoire maritime de Malte depuis la Préhistoire jusqu\'à nos jours, île étroitement liée à la mer Méditerranée.', 'Malta Maritime Museum from Senglea.jpg', 'Musée maritime de Malte', 9),
        // prettier-ignore
        p('Q1234300', 'Basilique Sainte-Hélène de Birkirkara', 'church', ['monuments', 'history'], 35.9, 14.4653, 2, 'La basilique Sainte-Hélène (en maltais : Bażilika ta\' Sant\' Elena) est une basilique catholique située dans la ville de Birkirkara, à Malte.', 'Birkirkara-parish-church.jpg', 'Basilique Sainte-Hélène de Birkirkara', 8),
        // prettier-ignore
        p('Q1494719', 'Église Saint-Paul de Rabat', 'church', ['monuments', 'history'], 35.88183, 14.39929, 2, 'L\'église paroissiale Saint-Paul de Rabat (en maltais : Knisja Parrokjali ta’ San Pawl, en anglais : Parish Church of St Paul) est une importante église baroque de Rabat sur l\'île de Malte.', 'Basílica de San Pablo, Rabat, isla de Malta, Malta, 2021-08-25, DD 167.jpg', 'Église Saint-Paul de Rabat', 8),
        // prettier-ignore
        p('Q15958464', 'Église Saint-Publius de Floriana', 'church', ['monuments', 'history'], 35.89244, 14.50483, 2, 'L\'église paroissiale Saint-Publius est une église catholique située à Floriana, à Malte, dont la dédicace intervint le 15 mars 1844.', 'Iglesia de San Publius, Floriana, isla de Malta, Malta, 2021-08-25, DD 176.jpg', 'Église Saint-Publius de Floriana', 8),
        // prettier-ignore
        p('Q5680355', 'Jardins Hastings', 'park', ['nature', 'family'], 35.89722, 14.50833, 2, 'Les Jardins Hastings (en maltais: Ġnien Hastings) sont un jardin public de La Valette, la capitale de Malte.', 'Malta - Valletta - Triq il-Papa Piju V - Hastings Gardens - Monument to Lord Hastings 02 ies.jpg', 'Jardins Hastings', 6),
        // prettier-ignore
        p('Q3014352', 'Musée national des sciences naturelles de Malte', 'museum', ['museums', 'history'], 35.885, 14.4037, 2, 'Le Musée national des sciences naturelles de Malte (en maltais Mużew Nazzjonali tal-Istorja Naturali, en anglais National Museum of Natural History) est situé à Mdina, à l\'intérieur du Palais Vilhena.', 'Natural History Museum Mdina (6810109710).jpg', 'Musée national des sciences naturelles de Malte', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('cologne');
    return {
      city: {
        key: 'cologne',
        name: 'Cologne',
        aliases: ['cologne', 'koln', 'koeln'],
        center: { latitude: 50.9426, longitude: 6.959 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q4176', 'Cathédrale de Cologne', 'church', ['monuments', 'history'], 50.94135, 6.9577, 4, 'La cathédrale de Cologne (en allemand: Kölner Dom, prononcé: /ˌkœlnɐ ˈdoːm/, ? Écouter [Fiche], de son nom plus officiel Hohe Domkirche St.', 'Kölner Dom - Westfassade 2022 ohne Gerüst-0968.jpg', 'Cathédrale de Cologne', 84),
        // prettier-ignore
        p('Q151893', 'RheinEnergieStadion', 'monument', ['sport', 'monuments'], 50.93361, 6.875, 3, 'Le RheinEnergieStadion est le principal stade de Cologne en Allemagne. Il est utilisé principalement pour le football. Il est construit sur le site des 2 anciens Müngersdorfer Stadion.', 'RheinEnergieSTADION Logo.svg', 'RheinEnergieStadion', 51),
        // prettier-ignore
        p('Q696762', 'Pont Hohenzollern', 'monument', ['monuments', 'history', 'photo'], 50.94139, 6.96556, 2, 'Le pont Hohenzollern (en allemand Hohenzollernbrücke) est un pont sous arc métallique, sur le Rhin, entre Cologne et Deutz. Il est situé sur le Rhin au kilomètre 688,5.', 'Hohenzollernbrücke Köln von oben.jpg', 'Pont Hohenzollern', 26),
        // prettier-ignore
        p('Q700959', 'Musée Wallraf-Richartz', 'museum', ['museums', 'history'], 50.94257, 6.95898, 2, 'Le musée Wallraf-Richartz & Fondation Corboud (en allemand Wallraf-Richartz-Museum & Fondation Corboud) à Cologne en Allemagne est l\'une des grandes galeries de peinture d’Allemagne.', 'Koeln wallraff richartz mus.jpg', 'Musée Wallraf-Richartz', 24),
        // prettier-ignore
        p('Q836059', 'Mosquée centrale de Cologne', 'church', ['monuments', 'history'], 50.94556, 6.92833, 2, 'La mosquée centrale de Cologne est une mosquée située à Cologne en Allemagne. Elle a été construite entre 2009 et 2013.', 'DITIB-Zentralmoschee Köln - April 2015-7489.jpg', 'Mosquée centrale de Cologne', 22),
        // prettier-ignore
        p('Q703640', 'Musée Ludwig', 'museum', ['museums', 'history'], 50.94083, 6.96028, 2, 'Le musée Ludwig (Museum Ludwig) est l\'un des plus importants musées de Cologne, en Allemagne. Il contient une grande variété d\'œuvres du XXe siècle, concernant le Pop art, la photographie à l\'art abstrait ou au surréalisme.', 'Logo Museum Ludwig.svg', 'Musée Ludwig', 21),
        // prettier-ignore
        p('Q544285', 'Synagogue de la Roonstrasse', 'church', ['monuments', 'history'], 50.93212, 6.93668, 2, 'La synagogue de la Roonstrasse est un lieu de culte juif de la ville allemande de Cologne.', 'Köln synagoge pano.jpg', 'Synagogue de la Roonstrasse (1899-1938)', 16),
        // prettier-ignore
        p('Q682188', 'Basilique Saint-Géréon de Cologne', 'church', ['monuments', 'history'], 50.94333, 6.94583, 2, 'La basilique Saint-Géréon est un édifice religieux catholique de la ville de Cologne en Allemagne. Construite au XIIe siècle, elle est dédiée à saint Géréon dont elle possède les reliques.', 'Cologne, Germany. Basilica of St. Gereon.jpg', 'Basilique Saint-Géréon de Cologne', 15),
        // prettier-ignore
        p('Q55399', 'Musée du chocolat de Cologne', 'museum', ['museums', 'history'], 50.9322, 6.96427, 2, 'Le Musée du chocolat de Cologne (en allemand : Schokoladenmuseum Köln) se situe dans la ville de Cologne dans la région de la Rhénanie-du-Nord-Westphalie, à l\'ouest de l’Allemagne.', 'Stollwerck-Imhoff-Schokoladenmuseum.JPG', 'Musée du chocolat de Cologne', 14),
        // prettier-ignore
        p('Q565187', 'Église Saint-Pantaléon de Cologne', 'church', ['monuments', 'history'], 50.92861, 6.94806, 2, 'Saint-Pantaléon, située dans le Sud de la vieille ville de Cologne, est une église dont la construction remonte au premier âge roman.', 'Köln st pantaleon.jpg', 'Église Saint-Pantaléon de Cologne', 14),
        // prettier-ignore
        p('Q266866', 'Église Sainte-Ursule de Cologne', 'church', ['monuments', 'history'], 50.9458, 6.95431, 2, 'L\'église Sainte-Ursule est l\'une des douze anciennes églises et basiliques romanes de Cologne en Allemagne.', 'Köln st ursula von westen.jpg', 'Église Sainte-Ursule de Cologne', 14),
        // prettier-ignore
        p('Q694490', 'Musée du Parfum', 'museum', ['museums', 'history'], 50.938, 6.958, 2, 'Le musée du Parfum de la Maison Farina (Duftmuseum im Farina-Haus) se trouve en face de l\'hôtel de ville et proche du musée de Wallraf-Richartz & Fondation Corboud (Wallraf-Richartz Museum) à Cologne.', 'Farinahaus.jpg', 'Musée du Parfum (Cologne)', 11),
        // prettier-ignore
        p('Q869662', 'Opéra de Cologne', 'monument', ['localCulture', 'monuments'], 50.93806, 6.95167, 2, 'L’opéra de Cologne (en allemand Oper Köln ou parfois Oper der Stadt Köln) fait référence à la fois au bâtiment qu\'à la compagnie lyrique qui joue dans cet opéra à Cologne. Le bâtiment est commun avec celui du Schauspiel Köln.', 'Oper Köln (4202-04).jpg', 'Opéra de Cologne', 9),
        // prettier-ignore
        p('Q529586', 'Zoo de Cologne', 'zoo', ['funParks', 'family', 'nature'], 50.95833, 6.97333, 2, 'Le zoo de Cologne (Kölner Zoo) est un parc zoologique à Cologne en Allemagne.', 'Kölner Zoo (Flight over Cologne).jpg', 'Zoo de Cologne', 9),
        // prettier-ignore
        p('Q560033', 'Centre de documentation sur le nazisme', 'museum', ['museums', 'history'], 50.94062, 6.95018, 2, 'Le Centre de documentation sur le nazisme de la ville de Cologne (allemand : NS-Dokumentationszentrum der Stadt Köln) a été fondé le 13 décembre 1979 sur décision du Conseil municipal de Cologne et est devenu le plus grand mémorial local dédié aux victimes…', 'Logo NSDOK Koeln.svg', 'Centre de documentation sur le nazisme', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('dusseldorf');
    return {
      city: {
        key: 'dusseldorf',
        name: 'Düsseldorf',
        aliases: ['dusseldorf', 'duesseldorf'],
        center: { latitude: 51.2256, longitude: 6.7828 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q155351', 'Merkur Spiel-Arena', 'monument', ['sport', 'monuments'], 51.26154, 6.73308, 3, 'La Merkur Spiel-Arena (anciennement ESPRIT arena et LTU Arena) est un stade à toit rétractable allemand de football situé à Düsseldorf. Ce stade remplace le Rheinstadion (1925-2002).', 'Merkur-Spiel-Arena.jpg', 'Merkur Spiel-Arena', 46),
        // prettier-ignore
        p('Q896410', 'Basilique Saint-Quirin de Neuss', 'church', ['monuments', 'history'], 51.1991, 6.69321, 2, 'La basilique Saint-Quirin de Neuss (Quirinus-Münster en allemand) est l\'une des plus importantes églises romanes de la région du Rhin inférieur (Niederrhein), voire d\'Allemagne.', 'Basilica of St. Quirinus - Neuss - 01.JPG', 'Basilique Saint-Quirin de Neuss', 12),
        // prettier-ignore
        p('Q461277', 'Museum Kunstpalast', 'museum', ['museums', 'art'], 51.2343, 6.7733, 2, 'Le Museum Kunstpalast est un musée d\'art à Düsseldorf en Allemagne. Il s\'appelait jusqu\'en 2001 Kunstmuseum Düsseldorf.', 'Logo Museum Kunstpalast.svg', 'Museum Kunstpalast', 12),
        // prettier-ignore
        p('Q324658', 'Kunsthalle de Düsseldorf', 'museum', ['museums', 'history'], 51.2276, 6.77594, 2, 'La Kunsthalle de Düsseldorf, ou Städtische Kunsthalle est une salle d\'exposition d\'art, de style brutaliste en béton brut, qui se trouve en Allemagne, à Düsseldorf.', 'Kunsthalle Düsseldorf-5746.jpg', 'Kunsthalle de Düsseldorf', 9),
        // prettier-ignore
        p('Q175400', 'Château de Jägerhof', 'monument', ['monuments', 'history', 'photo'], 51.231, 6.788, 2, 'Le château de Jägerhof est un château de plaisance du XVIIIe siècle qui abrite, depuis 1987, un musée consacré à Goethe, situé à l\'ouest du parc Hofgarten, au cœur de Düsseldorf, en Allemagne.', 'Schloss Jägerhof Front.jpg', 'Château de Jägerhof', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('dresden');
    return {
      city: {
        key: 'dresden',
        name: 'Dresde',
        aliases: ['dresde', 'dresden'],
        center: { latitude: 51.05, longitude: 13.7333 },
        timezone: 'Europe/Berlin',
      },
      places: [
        // prettier-ignore
        p('Q157229', 'Église Notre-Dame de Dresde', 'church', ['monuments', 'history'], 51.05188, 13.74153, 3, 'L\'église Notre-Dame de Dresde (Dresdner Frauenkirche en allemand) est une église luthérienne de Dresde, œuvre de l\'architecte George Bähr, commencée en 1726 et achevée en 1743. On l\'a considérée comme une des plus belles églises luthériennes d\'Allemagne.', 'Dresden Germany Exterior-of-Frauenkirche-05.jpg', 'Église Notre-Dame de Dresde', 46),
        // prettier-ignore
        p('Q155107', 'Zwinger', 'monument', ['monuments', 'history', 'photo'], 51.0531, 13.7339, 3, 'Le Zwinger est un palais baroque situé à Dresde, en Allemagne. Monument architectural parmi les plus importants de la ville, il est aujourd\'hui devenu un musée.', '2006-07-30 Zwinger dresden2 (cropped sky).jpg', 'Zwinger', 41),
        // prettier-ignore
        p('Q4890', 'Gemäldegalerie Alte Meister', 'museum', ['museums', 'art'], 51.05338, 13.73466, 3, 'La Gemäldegalerie Alte Meister (Galerie de Peinture des Vieux Maîtres) est un musée d\'art des Collections nationales de Dresde situé dans le Semperbau du palais Zwinger, à Dresde, en Allemagne.', 'Dresden-Zwinger-Courtyard.11.JPG', 'Gemäldegalerie Alte Meister', 37),
        // prettier-ignore
        p('Q707407', 'Grünes Gewölbe', 'museum', ['museums', 'history'], 51.0528, 13.7361, 2, 'Grünes Gewölbe (« la Voûte verte ») est le nom allemand du musée renfermant la plus importante collection de trésors en Europe, fondée en 1723 par le prince-électeur de Saxe Frédéric Auguste II, dit Auguste le Fort.', 'Mohr mit Smaragdstufe Grünes Gewölbe Dresden.jpg', 'Grünes Gewölbe', 24),
        // prettier-ignore
        p('Q643881', 'Pont de Waldschlösschen', 'monument', ['monuments', 'history', 'photo'], 51.06389, 13.77694, 2, 'Le pont de Waldschlösschen (allemand : Waldschlösschenbrücke) est un pont sur l\'Elbe à Dresde. Il est inauguré le 24 août 2013. Le pont est construit afin de remédier aux problèmes de circulation dans le centre-ville.', 'Dresden 2014, Lingnerschloss Stadtblick 02.JPG', 'Pont de Waldschlösschen', 20),
        // prettier-ignore
        p('Q699780', 'Albertinum', 'museum', ['museums', 'art'], 51.0519, 13.7444, 2, 'L\'Albertinum est un bâtiment situé à Dresde en Allemagne, à proximité de la Terrasse Brühl (Brühlsche Terrasse) et du hall d\'exposition Lipsiusbau.', 'The Albertinum with Frauenkirche behind.jpg', 'Albertinum', 16),
        // prettier-ignore
        p('Q450445', 'Pont Auguste', 'monument', ['monuments', 'history', 'photo'], 51.05528, 13.73944, 2, 'Le pont Auguste est un pont routier franchissant l\'Elbe à Dresde, en Saxe (Allemagne). Ce pont, reconstruit pour la dernière fois entre 1907 et 1910, relie l’Innere Neustadt, au nord (rive droite) au quartier historique de la ville, au sud (rive gauche).', 'Dresden-canalettoblick-gp.jpg', 'Pont Auguste', 15),
        // prettier-ignore
        p('Q567518', 'Blaues Wunder', 'monument', ['monuments', 'history', 'photo'], 51.05361, 13.81083, 2, 'Blaues Wunder ou das blaue Wunder (en français : le « Miracle bleu » ou la « Merveille bleue ») est le nom populaire du pont de Loschwitz (Loschwitzer Brücke), à Dresde, Saxe, Allemagne, ouvert en 1893.', 'Blaues Wunder.jpg', 'Blaues Wunder', 14),
        // prettier-ignore
        p('Q571593', 'Église russe de Dresde', 'church', ['monuments', 'history'], 51.0335, 13.73129, 2, 'L’église russe Saint-Siméon (en allemand : Russische-Orthodoxe Kirche des heiligen Simeon vom wunderbaren Berge,en russe : церковь преподобного Симеона Дивногорца) est une église orthodoxe sous la juridiction du diocèse (éparchie dans la religion…', 'Russisch Orthodoxe Kirche Dresden.JPG', 'Église russe de Dresde', 14),
        // prettier-ignore
        p('Q459416', 'Musée d\'histoire militaire de Dresde', 'museum', ['museums', 'history'], 51.07844, 13.75998, 2, 'Le musée d\'histoire militaire de Dresde (Militärhistorisches Museum der Bundeswehr) est le musée le plus important des forces militaires allemandes avec le Luftwaffenmuseum der Bundeswehr de Berlin-Gatow.', 'Militärhistorisches Museum in Dresden 7.jpg', 'Musée d\'histoire militaire de Dresde', 13),
        // prettier-ignore
        p('Q446470', 'Grand Jardin de Dresde', 'park', ['nature', 'family'], 51.04423, 13.7596, 2, 'Le Grand Jardin de Dresde (Großer Garten) est un parc qui entoure le palais du Jardin de Dresde (Saxe) et qui a été dessiné pour le prince Jean-Georges III de Saxe à partir de 1676, dans le style baroque.', 'Luftbildaufnahme des Großen Gartens in Dresden.jpg', 'Grand Jardin de Dresde', 10),
        // prettier-ignore
        p('Q874373', 'Musée allemand de l\'hygiène', 'museum', ['museums', 'history'], 51.04425, 13.74664, 2, 'Le musée allemand de l\'Hygiène (Deutsche Hygiene-Museum) a été fondé en 1912 à Dresde. Il s\'oriente aujourd\'hui autour des thèmes Science, Culture et Société.', 'Deutsches Hygienemuseum, mit Plastik Ballwerfer von Richard Daniel Fabricius-9716.jpg', 'Musée allemand de l\'hygiène', 10),
        // prettier-ignore
        p('Q468137', 'Palais Japonais', 'monument', ['monuments', 'history', 'photo'], 51.05972, 13.7375, 2, 'Le palais Japonais (Japanisches Palais) est un palais situé à Dresde, en Allemagne, sur la rive de l’Elbe opposée au Zwinger.', '20080629015DR Dresden-Neustadt Japanische Palais Palaisplatz.jpg', 'Palais Japonais', 10),
        // prettier-ignore
        p('Q1257935', 'Dreikönigskirche', 'church', ['monuments', 'history'], 51.06103, 13.74297, 2, 'La Dreikönigskirche est une église protestante de Dresde, dans l\'Innere Neustadt.', 'Dresden-Dreikoenigskirche.jpg', 'Dreikönigskirche (Dresde)', 9),
        // prettier-ignore
        p('Q473848', 'Porzellansammlung', 'museum', ['museums', 'history'], 51.05222, 13.73472, 2, 'La Porzellansammlung (littéralement la « Collection de porcelaines ») est un musée situé dans le palais du Zwinger, à Dresde, Allemagne. Elle fait partie du complexe des Collections nationales de Dresde.', 'Dresden-Porzellansammlung.JPG', 'Porzellansammlung', 9),
        // prettier-ignore
        p('Q220024', 'Zoo de Dresde', 'zoo', ['funParks', 'family', 'nature'], 51.0369, 13.7539, 2, 'Le zoo de Dresde est un parc zoologique situé en Allemagne, à Dresde, à côté du Grand Jardin.', 'ZOO Dresden.JPG', 'Zoo de Dresde', 9),
        // prettier-ignore
        p('Q317663', 'Ancien cimetière catholique de Dresde', 'monument', ['monuments', 'history', 'photo'], 51.06033, 13.71929, 2, 'L\'ancien cimetière catholique (en allemand : Alter Katholischer Friedhof) est l\'un des cimetières les plus anciens de Dresde, en Saxe. Il se situe dans le quartier de Friedrichstadt, sur la rive gauche de l\'Elbe.', 'Kapelle 1 Alter Katholischer Friedhof.JPG', 'Ancien cimetière catholique de Dresde', 8),
        // prettier-ignore
        p('Q321088', 'Mathematisch-Physikalischer Salon', 'museum', ['museums', 'history'], 51.0532, 13.7328, 2, 'Le Mathematisch-Physikalischer Salon (Salon de mathématiques et de physique) est un musée situé dans le palais Zwinger, à Dresde, Allemagne. Il fait partie du complexe des Collections nationales de Dresde.', 'Dresden Mathematisch-Physikalischer Salon 04.JPG', 'Mathematisch-Physikalischer Salon', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('salzburg');
    return {
      city: {
        key: 'salzburg',
        name: 'Salzbourg',
        aliases: ['salzbourg', 'salzburg'],
        center: { latitude: 47.8025, longitude: 13.0458 },
        timezone: 'Europe/Vienna',
      },
      places: [
        // prettier-ignore
        p('Q206135', 'Red Bull Arena', 'monument', ['sport', 'monuments'], 47.8168, 12.9993, 3, 'La Red Bull Arena (EM-Stadion ) est un stade de football situé dans le quartier de Wals-Siezenheim, en bordure de Salzbourg, en Autriche.', 'Logo Red Bull Arena (New York).svg', 'Red Bull Arena (Salzbourg)', 40),
        // prettier-ignore
        p('Q679292', 'Forteresse de Hohensalzburg', 'monument', ['monuments', 'history', 'photo'], 47.79497, 13.04726, 3, 'La forteresse de Hohensalzburg (en allemand : Festung Hohensalzburg, littéralement haute forteresse de Salzbourg) est une forteresse médiévale autrichienne située à Salzbourg au sommet de la montagne Festungsberg.', 'Salzburg Festung Hohensalzburg vom Mönchsberg.jpg', 'Forteresse de Hohensalzburg', 39),
        // prettier-ignore
        p('Q258908', 'Cathédrale Saint-Rupert de Salzbourg', 'church', ['monuments', 'history'], 47.7979, 13.0466, 3, 'La cathédrale Saint-Rupert de Salzbourg (en allemand : Salzburger Dom) est une cathédrale baroque du XVIIe siècle située dans la ville de Salzbourg en Autriche. Elle est dédiée à saint Rupert de Salzbourg.', 'Salzburg cathedral frontview01.jpg', 'Cathédrale Saint-Rupert de Salzbourg', 35),
        // prettier-ignore
        p('Q688546', 'Château Mirabell', 'monument', ['monuments', 'history', 'photo'], 47.8056, 13.04194, 3, 'Le château Mirabell (en allemand : Schloss Mirabell) est un palais de style baroque situé dans la ville de Salzbourg, en Autriche. Situé dans la vieille ville, le bâtiment est classé au patrimoine mondial de l\'Unesco.', 'Salzburg - Mirabellgarten 02 - 2018-08-20.jpg', 'Château Mirabell', 30),
        // prettier-ignore
        p('Q115593', 'Château de Hellbrunn', 'monument', ['monuments', 'history', 'photo'], 47.7622, 13.0608, 2, 'Le château de Hellbrunn (en allemand : Schloss Hellbrunn) est un château et un monument historique qui se situe au sud de Salzbourg, en Autriche.', 'Hellbrunn Palace-Schloss Hellbrunn. Salzburg, Austria.jpg', 'Château de Hellbrunn', 19),
        // prettier-ignore
        p('Q3327039', 'Maison natale de Mozart', 'museum', ['museums', 'history'], 47.8, 13.04333, 2, 'La maison natale de Mozart (Mozarts Geburtshaus ou Hagenauerhaus, en allemand) est une maison-musée natale de Wolfgang Amadeus Mozart (1756-1791) du centre historique de Salzbourg en Autriche. Mozart y vécut jusqu\'à l\'age de 17 ans (en 1773).', 'Salzburg, Getreidegasse 9, Mozarts Geburtshaus.jpg', 'Maison natale de Mozart', 14),
        // prettier-ignore
        p('Q872639', 'Château de Klessheim', 'monument', ['monuments', 'history', 'photo'], 47.81833, 12.99583, 2, 'Le château de Klessheim (en allemand : Schloss Kleßheim) est un château baroque situé dans la banlieue ouest de Salzbourg en Autriche.', 'Schloss Klessheim.jpg', 'Château de Klessheim', 13),
        // prettier-ignore
        p('Q875584', 'Église de la Trinité de Salzbourg', 'church', ['monuments', 'history'], 47.8031, 13.0447, 2, 'L\'église de la Trinité (Dreifaltigkeitskirche) est l\'église la plus grande de la vieille ville de Salzbourg sur la rive droite de la Salzach, datant de l\'époque des princes-évêques. Elle fut construite par Johann Bernhard Fischer von Erlach.', 'Salzburg Dreifaltigkeitskirche vom Mönchsberg.jpg', 'Église de la Trinité de Salzbourg', 12),
        // prettier-ignore
        p('Q693876', 'Abbaye de Nonnberg', 'church', ['monuments', 'history'], 47.7961, 13.0517, 2, 'L\'abbaye de Nonnberg (littéralement « Mont-des-Nonnes ») est une abbaye de religieuses bénédictines à Salzbourg, en Autriche. Elle a été fondée vers 712 par saint Rupert de Salzbourg et sa nièce, sainte Érentrude, en fut la première abbesse.', 'Aerial image of Nonnberg Abbey (view from the south).jpg', 'Abbaye de Nonnberg', 10),
        // prettier-ignore
        p('Q14523328', 'Château de Leopoldskron', 'monument', ['monuments', 'history', 'photo'], 47.78833, 13.03861, 2, 'Le château de Leopoldskron est un palais à Salzbourg. Avec son vaste parc du château et le paysage environnant semblable à un parc, il se situe dans l\'espace vert du quartier de Riedenburg.', 'SchlossLeopoldskronWeier (cropped).jpg', 'Château de Leopoldskron', 9),
        // prettier-ignore
        p('Q220080', 'Zoo de Salzbourg', 'zoo', ['funParks', 'family', 'nature'], 47.75682, 13.06408, 2, 'Le zoo de Salzbourg (anciennement : Tiergarten Hellbrunn) est un parc zoologique situé dans le sud de la ville de Salzbourg. Aménagé comme un « géozoo », il abrite des espèces de l\'Eurasie, de l\'Amérique du Sud, de l\'Australie et de l\'Afrique.', 'Katta (Lemur catta) Breitmaulnashorn (Ceratotherium simum) Zoo Salzburg 2014 b.jpg', 'Zoo de Salzbourg', 9),
        // prettier-ignore
        p('Q1775271', 'Museum der Moderne Salzburg', 'museum', ['museums', 'history'], 47.80077, 13.0383, 2, 'Le musée d\'Art moderne de Salzbourg (en allemand : Museum der Moderne Salzburg), situé à la ville de Salzbourg, en Autriche, est un musée d\'art séparé en deux lieux : le siège principal qui a ouvert ses portes en 1983 dans le Rupertinum, un immeuble…', 'Museum Mönchsberg 2.jpg', 'Museum der Moderne Salzburg', 8),
        // prettier-ignore
        p('Q27342', 'Hangar-7', 'museum', ['museums', 'history'], 47.7937, 13.0073, 2, 'Le Hangar-7 ou Red Bull Hangar-7 est un musée de l\'aéronautique et de l\'automobile Red Bull, inauguré en 2003, sur l\'aéroport de Salzbourg-W.-A.-Mozart de Salzbourg en Autriche.', 'Aussenansicht red bull hangar-7 nacht.jpg', 'Hangar-7', 7),
        // prettier-ignore
        p('Q1248553', 'Residenzgalerie', 'museum', ['museums', 'history'], 47.7983, 13.0458, 2, 'La Residenzgalerie est un musée d\'art située dans la Résidence de Salzbourg, à Salzbourg en Autriche. Sa collection comprend notamment des œuvres de Rembrandt, Carel Fabritius, Carlo Saraceni et Hieronymous II Francken.', '2046 - Salzburg - Residenzplatz - Residenz.JPG', 'Residenzgalerie', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('innsbruck');
    return {
      city: {
        key: 'innsbruck',
        name: 'Innsbruck',
        aliases: ['innsbruck'],
        center: { latitude: 47.2667, longitude: 11.3833 },
        timezone: 'Europe/Vienna',
      },
      places: [
        // prettier-ignore
        p('Q700764', 'Château d\'Ambras', 'monument', ['monuments', 'history', 'photo'], 47.25611, 11.43444, 3, 'Le château d\'Ambras (en allemand : Schloss Ambras) constitue un ensemble en style Renaissance et se situe au sud d\'Innsbruck en Autriche. L\'histoire du château d\'Ambras est liée à celle de l\'archiduc d\'Autriche Ferdinand II.', 'Chateau ambras.jpg', 'Château d\'Ambras', 34),
        // prettier-ignore
        p('Q700208', 'Petit toit d\'or', 'museum', ['museums', 'history'], 47.2686, 11.3933, 2, 'Le Petit toit d\'or (en allemand das Goldene Dachl) est un balcon de style gothique symbole de la ville d\'Innsbruck, capitale du Tyrol autrichien. Son nom vient de son toit composé de 2657 bardeaux de cuivre dorés à l\'or fin.', '2640 - Innsbruck - Goldenes Dachl.JPG', 'Petit toit d\'or', 21),
        // prettier-ignore
        p('Q258578', 'Cathédrale Saint-Jacques d\'Innsbruck', 'church', ['monuments', 'history'], 47.2649, 11.3942, 2, 'La cathédrale Saint-Jacques (en allemand : Dom zu St. Jakob) est une cathédrale catholique romaine située dans la ville d\'Innsbruck en Autriche. Sa construction du XVIIIe siècle est de style baroque.', 'Cathedral of St. James Facade 1.jpg', 'Cathédrale Saint-Jacques d\'Innsbruck', 19),
        // prettier-ignore
        p('Q356289', 'Hofburg', 'monument', ['monuments', 'history', 'photo'], 47.26889, 11.39444, 2, 'La Hofburg est une ancienne résidence impériale et royale de l\'Autriche-Hongrie, située dans la ville d\'Innsbruck au Tyrol.', 'Innsbruck royal palace.jpg', 'Hofburg (Innsbruck)', 18),
        // prettier-ignore
        p('Q1319073', 'Alpenzoo Innsbruck', 'zoo', ['funParks', 'family', 'nature'], 47.28111, 11.39806, 2, 'L\'Alpenzoo Innsbruck (« zoo des Alpes » en français) est un parc zoologique autrichien situé à Innsbruck ne présentant que les animaux indigènes aux Alpes.', 'Innsbruck-Alpenzoo-Haupteingang.JPG', 'Alpenzoo Innsbruck', 15),
        // prettier-ignore
        p('Q262306', 'Hofkirche', 'church', ['monuments', 'history'], 47.26839, 11.39525, 2, 'La Hofkirche est une église gothique située dans la ville d\'Innsbruck en Autriche.', 'Hofkirche Innsbruck 1.jpg', 'Hofkirche (Innsbruck)', 12),
        // prettier-ignore
        p('Q564625', 'Colonne Sainte Anne', 'monument', ['monuments', 'history', 'photo'], 47.26577, 11.39419, 2, 'La colonne Sainte Anne, en allemand Annasäule, est une colonne commémorative de la ville d\'Innsbruck, dans le Tyrol, en Autriche.', 'Innsbruck Annasäule from c.N.jpg', 'Colonne Sainte Anne', 9),
        // prettier-ignore
        p('Q387643', 'Église des Jésuites d\'Innsbruck', 'church', ['monuments', 'history'], 47.2687, 11.3981, 2, 'L\'église de la Trinité, mieux connue sous le nom de Jesuitenkirche (église des Jésuites) est un édifice religieux catholique de style baroque sis au centre de la ville d\'Innsbruck dans le Tyrol en Autriche.', 'Innsbruck Jesuitenkirche.jpg', 'Église des Jésuites d\'Innsbruck', 9),
        // prettier-ignore
        p('Q109658974', 'Tiroler Landesmuseum', 'museum', ['museums', 'history'], 47.26733, 11.39773, 2, 'Le Tiroler Landesmuseum, aussi appelé Ferdinandeum en l\'honneur du comte Ferdinand de Tyrol, est un musée de situé à Innsbruck, en Autriche. Il a été fondé en 1823 par la Verein Tiroler Landesmuseum Ferdinandeum.', 'IA TirolerLandesmuseum A.jpg', 'Tiroler Landesmuseum', 8),
        // prettier-ignore
        p('Q873095', 'Abbaye de Wilten', 'church', ['monuments', 'history'], 47.2537, 11.4005, 2, 'L\'abbaye de Wilten est une abbaye de prémontrés située en Autriche au sud de la ville d\'Innsbruck dans le quartier de Wilten.', 'Stift-Wilten.01.vm.jpg', 'Abbaye de Wilten', 7),
        // prettier-ignore
        p('Q3162418', 'Jardin botanique de l\'université d\'Innsbruck', 'park', ['nature', 'family'], 47.2678, 11.3798, 2, 'Le jardin botanique de l\'université d\'Innsbruck (Botanischer Garten der Universität Innsbruck) est un jardin botanique de deux hectares administré par l\'université d\'Innsbruck en Autriche.', 'Innsbruck 2 354.jpg', 'Jardin botanique de l\'université d\'Innsbruck', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bruges');
    return {
      city: {
        key: 'bruges',
        name: 'Bruges',
        aliases: ['bruges', 'brugge'],
        center: { latitude: 51.2, longitude: 3.217 },
        timezone: 'Europe/Brussels',
      },
      places: [
        // prettier-ignore
        p('Q917183', 'Église Notre-Dame de Bruges', 'church', ['monuments', 'history'], 51.20472, 3.22444, 2, 'L\'église Notre-Dame de Bruges est un édifice religieux catholique de style gothique sis à Bruges en Belgique.', 'Church Of Our Lady Bruges.jpg', 'Église Notre-Dame de Bruges', 29),
        // prettier-ignore
        p('Q2441211', 'Beffroi de Bruges', 'monument', ['monuments', 'history', 'photo'], 51.20833, 3.22464, 2, 'Le beffroi de Bruges (en néerlandais : Belfort van Brugge ou Halletoren) est une haute tour médiévale surmontant la Halle aux draps sur la Grand-Place de la ville de Bruges, dans la province de Flandre-Occidentale en Belgique.', 'Brugge Belfort HDR.jpg', 'Beffroi de Bruges', 24),
        // prettier-ignore
        p('Q2487207', 'Frietmuseum', 'museum', ['museums', 'history'], 51.21109, 3.22393, 2, 'Le Frietmuseum (en français : « musée de la Frite ») est un musée se trouvant à Bruges (Belgique) en province de Flandre-Occidentale, dans la Saaihalle.', 'Saaihalle Brugge.jpg', 'Frietmuseum', 11),
        // prettier-ignore
        p('Q1521352', 'Château de Lophem', 'monument', ['monuments', 'history', 'photo'], 51.156, 3.203, 2, 'Le Château de Lophem ou château de Loppem (en néerlandais : Kasteel van Loppem) est situé en Belgique, à Lophem dans la commune de Zedelghem en Flandre-Occidentale.', 'Loppem chateau face 2.JPG', 'Château de Lophem', 10),
        // prettier-ignore
        p('Q1108949', 'Musée Gruuthuse', 'museum', ['museums', 'history'], 51.20528, 3.22472, 2, 'Le musée Gruuthuse est un musée situé dans la ville belge de Bruges, situé dans un ancien hôtel particulier du XVe siècle des Seigneurs de Gruuthuse, et possède la collection la plus variée des arts appliqués ou arts décoratifs de Bruges du XIIIe au XIXe…', 'Gruuthuuse Museum, Bruges.jpg', 'Musée Gruuthuse', 9),
        // prettier-ignore
        p('Q1108945', 'Place du Bourg', 'monument', ['monuments', 'history', 'photo'], 51.20861, 3.22694, 2, 'La place du Bourg (en néerlandais : Burg) est une place de la ville belge de Bruges, située dans le centre-ville.', '80 Hôtel de ville.JPG', 'Place du Bourg', 45),
        // prettier-ignore
        p('Q1109377', 'Église Sainte-Walburge de Bruges', 'church', ['monuments', 'history'], 51.21148, 3.22941, 2, 'L’église Sainte-Walburge, située dans le centre historique de la ville de Bruges (Belgique), est une église baroque du XVIIe siècle. Elle est construite de 1619 à 1643 comme église du collège des jésuites (maintenant disparu).', 'Brugge - Sint-Walburgakerk 1.jpg', 'Église Sainte-Walburge de Bruges', 9),
        // prettier-ignore
        p('Q1571519', 'Château de Tilleghem', 'monument', ['monuments', 'history', 'photo'], 51.17667, 3.1975, 2, 'Le château de Tilleghem est un château situé dans la section de Saint-Michel faisant partie de la ville belge de Bruges.', 'Kasteel Tillegem D.jpg', 'Château de Tilleghem', 8),
        // prettier-ignore
        p('Q1867854', 'Concertgebouw', 'monument', ['localCulture', 'monuments'], 51.20361, 3.21833, 2, 'Le Concertgebouw (« bâtiment de concert ») de Bruges, est un centre international de musique et des arts scéniques situé à Bruges.', 'Concertgebouwbrugge.jpg', 'Concertgebouw (Bruges)', 6),
        // prettier-ignore
        p('Q2422228', 'Lac d\'Amour', 'monument', ['monuments', 'history', 'photo'], 51.1996, 3.22406, 2, 'Le Minnewater, nom fréquemment rendu en français par lac d\'Amour, est un plan d’eau sis dans le sud du centre historique de la ville de Bruges, en Belgique flamande.', 'Lake of Love.jpg', 'Lac d\'Amour (Bruges)', 45),
        // prettier-ignore
        p('Q2519486', 'Place Jan van Eyck', 'monument', ['monuments', 'history', 'photo'], 51.21156, 3.22589, 2, 'La place Jan van Eyck (Jan van Eyckplein), anciennement place de l\'Académie (Academieplaats), est située dans le centre historique de Bruges, en Flandre-Occidentale, en Belgique.', 'Brugge Jan van Eyckplein R01.jpg', 'Place Jan van Eyck', 6),
        // prettier-ignore
        p('Q2677140', 'Boudewijn Seapark', 'themePark', ['funParks', 'family'], 51.18333, 3.21222, 2, 'Boudewijn Seapark est un parc à thème et un parc animalier belge flamand, situé dans la province de Flandre-Occidentale, à Bruges, dans le quartier Sint-Michiels. Il doit son nom au roi Baudouin.', 'Boudewijn seapark logo.jpeg', 'Boudewijn Seapark', 5),
        // prettier-ignore
        p('Q2105764', 'Gentpoort', 'monument', ['monuments', 'history', 'photo'], 51.20278, 3.23444, 2, 'La porte de Gand (en néerlandais: Gentpoort) est l\'une des quatre portes médiévales que Bruges a conservées.', 'Bruges GENTPOORT-1.jpg', 'Gentpoort', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('antwerp');
    return {
      city: {
        key: 'antwerp',
        name: 'Anvers',
        aliases: ['anvers', 'antwerpen', 'antwerp'],
        center: { latitude: 51.217, longitude: 4.4 },
        timezone: 'Europe/Brussels',
      },
      places: [
        // prettier-ignore
        p('Q595802', 'Musée Plantin-Moretus', 'museum', ['museums', 'history'], 51.21829, 4.39816, 3, 'Le musée Plantin-Moretus (Plantin-Moretusmuseum) est un musée belge consacré à l\'imprimerie fondée et dirigée au XVIe siècle par Christophe Plantin dont l\'entreprise fut continuée par ses descendants directs, dont son gendre Jan Moretus.', 'Antwerp Belgium Museum-Plantin-Moretus-05.jpg', 'Musée Plantin-Moretus', 39),
        // prettier-ignore
        p('Q5901', 'Cathédrale Notre-Dame d\'Anvers', 'church', ['monuments', 'history'], 51.22056, 4.40056, 3, 'La cathédrale Notre-Dame (en néerlandais Onze-Lieve-Vrouwekathedraal) à Anvers (Antwerpen) en Belgique, dédiée à la Vierge Marie, est la cathédrale du diocèse du même nom.', 'Antwerp - Cathedral of Our Lady.jpg', 'Cathédrale Notre-Dame d\'Anvers', 37),
        // prettier-ignore
        p('Q1471477', 'Musée royal des Beaux-Arts d\'Anvers', 'museum', ['museums', 'art'], 51.20833, 4.39472, 2, 'Le musée royal des Beaux-Arts d\'Anvers (Koninklijk Museum voor Schone Kunsten Antwerpen) fondé à Anvers en 1810, abrite une collection de peintures, sculptures et dessins du XIVe au XXe siècle.', 'Koninklijk Museum voor Schone Kunsten Antwerpen mit Ankündigung der Wiedereröffnung.jpg', 'Musée royal des Beaux-Arts d\'Anvers', 27),
        // prettier-ignore
        p('Q1646305', 'Museum aan de Stroom', 'museum', ['museums', 'history'], 51.22892, 4.40467, 2, 'Le Museum aan de Stroom (Musée sur le cours d\'eau) est un musée anversois ethnographique, anthropologique et maritime, posé au bord du bassin Bonaparte sur l\'ancien port d’Anvers et qui a nécessité un investissement de plus de 50 millions d\'euros ; il a…', 'MAS Antwerpen 2016-05 --1.jpg', 'Museum aan de Stroom', 18),
        // prettier-ignore
        p('Q220003', 'Zoo d\'Anvers', 'zoo', ['funParks', 'family', 'nature'], 51.21639, 4.42333, 2, 'Le zoo d’Anvers (en néerlandais : Zoo Antwerpen, stylisé « ZOO Antwerpen ») est un parc zoologique belge flamand situé dans le quartier de la gare de la ville d’Anvers.', 'Logozooanvers.jpg', 'Zoo d\'Anvers', 18),
        // prettier-ignore
        p('Q1699233', 'Musée Mayer van den Bergh', 'museum', ['museums', 'history'], 51.21552, 4.40532, 2, 'Le musée Mayer van den Bergh (Museum Mayer van den Bergh) est un musée anversois qui expose les œuvres du collectionneur Fritz Mayer van den Bergh (né à Anvers le 22 avril 1858 et décédé le 4 mai 1901).', 'LangeGasthuisstraat19front.jpg', 'Musée Mayer van den Bergh', 16),
        // prettier-ignore
        p('Q2098074', 'Musée de Sculpture en plein air de Middelheim', 'museum', ['museums', 'history'], 51.18167, 4.41361, 2, 'Le musée de Sculpture en plein air de Middelheim (nom officiel en néerlandais : Openluchtmuseum voor beeldhouwkunst Middelheim) est un musée de la sculpture moderne en plein air, établi sur le domaine de Middelheim à Anvers en Flandre.', 'Middelheimpark.jpg', 'Musée de Sculpture en plein air de Middelheim', 11),
        // prettier-ignore
        p('Q1083704', 'Église Saint-Jacques d\'Anvers', 'church', ['monuments', 'history'], 51.22021, 4.41056, 2, 'L\'église Saint-Jacques (en néerlandais : Sint-Jacobskerk) située à Anvers, en Belgique est un édifice religieux catholique construit sur le site d\'une auberge pour les pèlerins de Saint-Jacques-de-Compostelle.', 'Church of St. James (Sint-Jacob), Antwerp, Belgium, aerial view.jpg', 'Église Saint-Jacques d\'Anvers', 11),
        // prettier-ignore
        p('Q1573755', 'Musée d\'Art contemporain d\'Anvers', 'museum', ['museums', 'art'], 51.2114, 4.38972, 2, 'Le musée d\'Art contemporain d\'Anvers (néerlandais Museum van Hedendaagse Kunst Antwerpen, en abrégé M HKA ou MuHKA) est le musée d\'art contemporain de la ville d\'Anvers, en Belgique. C\'est l\'un des plus importants musées d\'art de Belgique.', 'Museum of Modern Art, Antwerp.jpg', 'Musée d\'Art contemporain d\'Anvers', 10),
        // prettier-ignore
        p('Q2718294', 'Synagogue hollandaise', 'church', ['monuments', 'history'], 51.20777, 4.39698, 2, 'La synagogue hollandaise d\'Anvers est ainsi nommée car elle a été construite par les descendants de Juifs venus de Hollande au début du XIXe siècle.', 'Antwerp-Synagogue.jpg', 'Synagogue hollandaise', 10),
        // prettier-ignore
        p('Q3911365', 'Fontaine de Brabo', 'monument', ['monuments', 'history', 'photo'], 51.22118, 4.39968, 2, 'La fontaine de Brabo (en néerlandais : Brabofontein) est une fontaine située à Anvers, en Belgique. Elle est surmontée d\'une statue de Silvius Brabo due au sculpteur Jef Lambeaux (1887).', '0978Brabofontein Grote Markt Antwerpen.JPG', 'Fontaine de Brabo', 9),
        // prettier-ignore
        p('Q2799943', 'Musée de la mode d\'Anvers', 'museum', ['museums', 'history'], 51.217, 4.39957, 2, 'Le musée de la mode d\'Anvers (en néerlandais : Modemuseum Antwerpen, abrégé MoMu) est un musée belge concernant la mode et situé à Anvers. Il est fondé en 2002. Le musée recueille, conserve, étudie et présente la mode belge.', 'Modemuseum Antwerpen.jpg', 'Musée de la mode d\'Anvers', 8),
        // prettier-ignore
        p('Q2154112', 'Théâtre Bourla', 'monument', ['localCulture', 'monuments'], 51.21596, 4.40735, 2, 'Le théâtre Bourla (également connu sous le nom de Bourlaschouwburg) est un théâtre situé à Anvers qui peut accueillir environ 900 personnes. Le bâtiment est conçu dans un style néoclassique sur le site de l\'ancien marché de la tapisserie Tapissierspand.', 'Antwerpen V7 (228128289).jpeg', 'Théâtre Bourla', 7),
        // prettier-ignore
        p('Q3813695', 'Maison des lettres', 'museum', ['museums', 'history'], 51.22271, 4.40447, 2, 'La Maison des lettres (en néerlandais : Letterenhuis, nom complet : Archief en Museum voor het Vlaamse Cultuurleven Letterenhuis, « Archive et musée pour la vie culturelle flamande Maison des lettres ») est un musée et un dépôt d\'archives relatif à la…', 'Amvc.jpg', 'Maison des lettres', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('rotterdam');
    return {
      city: {
        key: 'rotterdam',
        name: 'Rotterdam',
        aliases: ['rotterdam'],
        center: { latitude: 51.9167, longitude: 4.4833 },
        timezone: 'Europe/Amsterdam',
      },
      places: [
        // prettier-ignore
        p('Q330298', 'Stade Feijenoord', 'monument', ['sport', 'monuments'], 51.89389, 4.52325, 3, 'Le stade Feijenoord, ou Stadion Feijenoord en néerlandais, communément appelé De Kuip (« La Bassine » ou « La Baignoire »), est un stade de football situé au sud de Rotterdam dans le quartier d\'IJsselmonde.', 'Rotterdam feyenoord stadion 1.jpg', 'Stade Feijenoord', 45),
        // prettier-ignore
        p('Q679527', 'Musée Boijmans Van Beuningen', 'museum', ['museums', 'art'], 51.91444, 4.47306, 3, 'Le musée Boijmans Van Beuningen est le musée de peinture et beaux-arts de Rotterdam, dans la province néerlandaise de Hollande-Méridionale.', 'Museum Boijmans Van Beuningen, Rotterdam, Zuid-Holland.jpg', 'Musée Boijmans Van Beuningen', 30),
        // prettier-ignore
        p('Q1348188', 'Pont Érasme', 'monument', ['monuments', 'history', 'photo'], 51.90864, 4.48654, 2, 'Le pont Érasme (en néerlandais : Erasmusbrug) est un pont à haubans, situé dans la commune néerlandaise de Rotterdam, dans la province de Hollande-Méridionale. Il relie la rive nord et la rive sud de la nouvelle Meuse.', 'Erasmusbrug Rotterdam 2015.jpg', 'Pont Érasme', 26),
        // prettier-ignore
        p('Q969215', 'Euromast', 'monument', ['monuments', 'history', 'photo'], 51.90547, 4.46665, 2, 'L\'Euromast est une tour de Rotterdam, située dans le quartier Scheepvaart, lui-même situé dans l\'arrondissement de Rotterdam-Centre. Haute de 185 mètres, elle est la plus haute tour des Pays-Bas ouverte au public.', 'Rotterdam euromast.jpg', 'Euromast', 23),
        // prettier-ignore
        p('Q1586277', 'Mosquée Mevalan de Rotterdam', 'church', ['monuments', 'history'], 51.92119, 4.44172, 2, 'La mosquée Mevalan est un édifice religieux destiné au culte musulman, situé à Rotterdam.', 'Mevlana Moskee Rotterdam.jpg', 'Mosquée Mevalan de Rotterdam', 15),
        // prettier-ignore
        p('Q18775796', 'Zoo de Rotterdam', 'zoo', ['funParks', 'family', 'nature'], 51.92694, 4.45333, 2, 'Le zoo de Rotterdam (en néerlandais : Diergaarde Blijdorp, du nom complet officiel ; Stichting Koninklijke Rotterdamse Diergaarde ; signifiant « Fondation du zoo royal rotterdamois »), est un parc zoologique situé dans la partie nord-ouest de la ville…', 'Blijdorp entree.jpg', 'Zoo de Rotterdam', 15),
        // prettier-ignore
        p('Q922407', 'Église Saint-Laurent de Rotterdam', 'church', ['monuments', 'history'], 51.92139, 4.485, 2, 'L\'église Saint-Laurent ou la grande église (en néerlandais : Grote of Sint-Laurenskerk, littéralement « église grande ou Saint-Laurent ») est une église protestante située dans l\'arrondissement Rotterdam-Centre de la ville de Rotterdam aux Pays-Bas.', 'GraphyArchy - Wiki00008.jpg', 'Église Saint-Laurent de Rotterdam', 11),
        // prettier-ignore
        p('Q1573958', 'Cathédrale Saint-Laurent-et-Sainte-Élisabeth de Rotterdam', 'church', ['monuments', 'history'], 51.91438, 4.4577, 2, 'La cathédrale Saint-Laurent-et-Sainte-Élisabeth est une église catholique romaine située au 305, Mathenesserlaan dans l\'arrondissement centre de la ville de Rotterdam.', 'Rotterdam mathenesserlaan kathedraal.jpg', 'Cathédrale Saint-Laurent-et-Sainte-Élisabeth de Rotterdam', 10),
        // prettier-ignore
        p('Q1416985', 'Willemsbrug', 'monument', ['monuments', 'history', 'photo'], 51.91722, 4.49556, 2, 'Le Willemsbrug (en français, pont Guillaume), est un pont routier sur la nouvelle Meuse situé au nord du pont Érasme, dans le centre de Rotterdam aux Pays-Bas.', 'Rotterdam willemsbrug.jpg', 'Willemsbrug (Rotterdam)', 10),
        // prettier-ignore
        p('Q3311591', 'Musée d\'histoire naturelle de Rotterdam', 'museum', ['museums', 'history'], 51.91056, 4.47222, 2, 'Le musée d\'histoire naturelle de Rotterdam (en néerlandais : Natuurhistorisch Museum Rotterdam, abrégé en NMR) est un musée d\'histoire naturelle à Rotterdam fondé en 1927.', 'Rotterdam westzeedijk345.jpg', 'Musée d\'histoire naturelle de Rotterdam', 9),
        // prettier-ignore
        p('Q1368513', 'Mosquée Essalamm de Rotterdam', 'church', ['monuments', 'history'], 51.89861, 4.51361, 2, 'La mosquée Essalamm est un édifice religieux destiné au culte musulman, situé à Rotterdam, dans l\'arrondissement de Feijenoord. Son dôme fait 25 mètres de hauteur et les minarets une hauteur de 50 mètres.', 'Essalam.jpg', 'Mosquée Essalamm de Rotterdam', 7),
        // prettier-ignore
        p('Q361792', 'Institut d\'architecture des Pays-Bas', 'museum', ['museums', 'history'], 51.91444, 4.47083, 2, 'L\'Institut d\'architecture des Pays-Bas (en néerlandais : Nederlands Architectuurinstituut, ou NAi) est un musée national consacré à l\'architecture et l\'urbanisme situé dans la ville de Rotterdam aux Pays-Bas.', 'Nederlands Architectuurinstituut (NAi).jpg', 'Institut d\'architecture des Pays-Bas', 6),
        // prettier-ignore
        p('Q1872824', 'Jardins et arboretum de Trompenburg', 'park', ['nature', 'family'], 51.91917, 4.51806, 2, 'Les jardins et arboretum de Trompenburg se situent à Rotterdam, dans la province néerlandaise de Hollande-Méridionale. Ils forment le jardin botanique et arboretum de la ville.', 'Arboretum Trompenburg PICT0340.jpg', 'Jardins et arboretum de Trompenburg', 6),
        // prettier-ignore
        p('Q1180002', 'Koningshavenbrug', 'monument', ['monuments', 'history', 'photo'], 51.91337, 4.49888, 2, 'Le Koningshavenbrug (littéralement, en néerlandais : le pont du port du Roi), communément appelé De Hef est un ancien pont levant ferroviaire, situé sur le Koningshaven à Rotterdam, entre l\'île Noordereiland et l\'arrondissement Feijenoord.', 'De Hef.jpg', 'Koningshavenbrug', 6),
        // prettier-ignore
        p('Q62088324', 'Musée Chabot', 'museum', ['museums', 'art'], 51.91444, 4.475, 2, 'Le musée Chabot est un musée d\'art logé dans une villa reconnue comme monument national, dans le parc des Musées à Rotterdam, entre le musée Boijmans Van Beuningen et l\'Institut d\'architecture des Pays-Bas.', 'Rotterdam museumpark11.jpg', 'Musée Chabot', 6),
        // prettier-ignore
        p('Q2399655', 'Parc des Musées', 'park', ['nature', 'family'], 51.9125, 4.47389, 2, 'Le parc des Musées (en néerlandais : Museumpark) est un parc de Rotterdam, situé entre le musée Boijmans Van Beuningen, le Westersingel, le Westzeedijk et le complexe du centre médical Érasme, un centre hospitalier universitaire affilié à l\'université…', 'Museumpark Rotterdam.jpg', 'Parc des Musées', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('luxembourg');
    return {
      city: {
        key: 'luxembourg',
        name: 'Luxembourg',
        aliases: ['luxembourg'],
        center: { latitude: 49.6116, longitude: 6.1338 },
        timezone: 'Europe/Luxembourg',
      },
      places: [
        // prettier-ignore
        p('Q1348719', 'Cathédrale Notre-Dame de Luxembourg', 'church', ['monuments', 'history'], 49.60964, 6.13131, 2, 'La cathédrale Notre-Dame de Luxembourg (en allemand Kathedrale unserer lieben Frau in Luxemburg, en luxembourgeois Kathedral Notre-Dame vu Lëtzebuerg), est un édifice religieux catholique sis à Luxembourg-Ville.', 'Luxembourg City Eurotrip (133169443).jpeg', 'Cathédrale Notre-Dame de Luxembourg', 24),
        // prettier-ignore
        p('Q585990', 'Fort Thüngen', 'monument', ['monuments', 'history', 'photo'], 49.616, 6.13819, 2, 'Le fort Thüngen est un édifice militaire du Luxembourg situé au parc Dräi Eechelen (mots luxembourgeois ; en allemand : Drei Eicheln, en français Trois Glands). Il fait partie des fortifications de la ville de Luxembourg.', 'Fuerte Thüngen, ciudad de Luxemburgo, Luxemburgo, 2023-12-16, DD 148.jpg', 'Fort Thüngen', 21),
        // prettier-ignore
        p('Q1205254', 'Palais grand-ducal', 'monument', ['monuments', 'history', 'photo'], 49.61089, 6.13283, 2, 'Le palais grand-ducal de la ville de Luxembourg est un édifice style Renaissance du XVIe siècle et la résidence en ville du grand-duc, chef d\'État du Luxembourg depuis 1890. Il se trouve au centre de la vieille ville, non loin de la place Guillaume II.', 'Palacio Gran Ducal de Luxemburgo.jpg', 'Palais grand-ducal', 21),
        // prettier-ignore
        p('Q365643', 'Pont Adolphe', 'monument', ['monuments', 'history', 'photo'], 49.60826, 6.12688, 2, 'Le pont Adolphe (luxembourgeois : Adolphe-Bréck ou Nei Bréck, allemand : Adolphe-Brücke) est situé à Luxembourg-Ville, dans le sud du Luxembourg.', 'Adolphe Bridge post 2017 renovation works - 7 August 2018.jpg', 'Pont Adolphe', 18),
        // prettier-ignore
        p('Q2585886', 'Nationalmusée um Fëschmaart', 'museum', ['museums', 'history'], 49.61194, 6.13306, 2, 'Le Nationalmusée um Fëschmaart (Musée national d\'archéologie, d\'histoire et d\'art, en luxembourgeois : Nationalmusée fir Archeologie, Geschicht a Konscht, en allemand : Nationalmuseum für Archäologie, Geschichte und Kunst et abrégé MNAHA), est un musée…', 'Luxembourg, MNAHA 2023 (101).jpg', 'Nationalmusée um Fëschmaart', 16),
        // prettier-ignore
        p('Q1552790', 'Luxembourg American Cemetery and Memorial', 'monument', ['monuments', 'history', 'photo'], 49.61222, 6.18528, 2, 'Le cimetière américain de Luxembourg (en anglais : Luxembourg American Cemetery and Memorial) est un cimetière militaire américain situé à Luxembourg-Hamm. Il est administré par l\'American Battle Monuments Commission.', 'Luxembourg American Cemetery.jpg', 'Luxembourg American Cemetery and Memorial', 15),
        // prettier-ignore
        p('Q1955758', 'Musée d\'Art moderne Grand-Duc Jean', 'museum', ['museums', 'art'], 49.6171, 6.1399, 2, 'Le musée d’Art moderne Grand-Duc Jean (forme abrégée : Mudam) est un musée luxembourgeois consacré aux arts modernes, situé dans le quartier du Kirchberg, à Luxembourg.', 'Drei Eicheln mit Mudammuseum.jpg', 'Musée d\'Art moderne Grand-Duc Jean', 15),
        // prettier-ignore
        p('Q359860', 'Pont Grande-Duchesse Charlotte', 'monument', ['monuments', 'history', 'photo'], 49.61778, 6.13083, 2, 'Le pont Grande-Duchesse Charlotte (en luxembourgeois Groussherzogin-Charlotte-Bréck, en allemand Großherzogin-Charlotte-Brücke) est situé à Luxembourg-Ville, dans le sud du Luxembourg.', 'Luxembourg, Pont G-D Charlotte (1a).jpg', 'Pont Grande-Duchesse Charlotte', 13),
        // prettier-ignore
        p('Q334068', 'Abbaye de Neimënster', 'church', ['monuments', 'history'], 49.60952, 6.13588, 2, 'L\'abbaye de Neumünster, officiellement dénommée abbaye de Neimënster depuis 2014, est un ancien monastère de moines bénédictins sis dans le quartier de Grund à Luxembourg, au Grand-Duché de Luxembourg.', 'Abadía Neumünster, ciudad de Luxemburgo, Luxemburgo, 2023-12-16, DD 66-68 HDR.jpg', 'Abbaye de Neimënster', 9),
        // prettier-ignore
        p('Q3246798', 'Église des Saints-Apôtres-Pierre-et-Paul de Luxembourg', 'church', ['monuments', 'history'], 49.61417, 6.11917, 2, 'L\'église des Saints-Apôtres-Pierre-et-Paul est la première église orthodoxe russe au Luxembourg. Elle est sous la juridiction du diocèse d\'Europe occidentale de l\'Église orthodoxe russe hors frontières et est située rue Jean-Pierre Probst, à Luxembourg.', 'Luxembourg Russian Orthodox Church 02.jpg', 'Église des Saints-Apôtres-Pierre-et-Paul de Luxembourg', 9),
        // prettier-ignore
        p('Q2375191', 'Synagogue de Luxembourg', 'church', ['monuments', 'history'], 49.60972, 6.12166, 2, 'La synagogue de Luxembourg est un monument religieux de la capitale du Luxembourg.', 'Luxembourg City Synagogue 01a.jpg', 'Synagogue de Luxembourg', 8),
        // prettier-ignore
        p('Q1414793', 'Place d\'Armes', 'monument', ['monuments', 'history', 'photo'], 49.61111, 6.12889, 2, 'La place d\'Armes (luxembourgeois : Plëss ou Plëss d\'Arem) est une place dans la ville de Luxembourg, la capitale du Grand-Duché de Luxembourg.', 'Place d\'Armes Luxembourg.jpg', 'Place d\'Armes (Luxembourg)', 7),
        // prettier-ignore
        p('Q2970684', 'Château de Septfontaines', 'monument', ['monuments', 'history', 'photo'], 49.6257, 6.10507, 2, 'Le château de Septfontaines, situé au cœur de la ville de Luxembourg, est l\'ancienne résidence seigneuriale des frères Boch érigée au XVIIIe siècle. Elle faisait partie du site de la manufacture de porcelaine Villeroy & Boch.', 'Septfontaines Rollingergrund.JPG', 'Château de Septfontaines (Luxembourg)', 6),
        // prettier-ignore
        p('Q15107302', 'Musée Dräi Eechelen', 'museum', ['museums', 'history'], 49.61652, 6.13917, 2, 'Le musée Dräi Eechelen (soit en traduction littérale depuis le luxembourgeois : Musée des trois glands) est un musée situé dans le quartier Kirchberg de Luxembourg-Ville, Luxembourg.', 'Fort Thüngen - Musée Dräi Eechelen 2017-04.jpg', 'Musée Dräi Eechelen', 6),
        // prettier-ignore
        p('Q359872', 'Place Guillaume II', 'monument', ['monuments', 'history', 'photo'], 49.61083, 6.13028, 2, 'La place Guillaume II (luxembourgeois : Knuedler) est une place centrale dans la ville de Luxembourg.', 'Luxembourg pl Guillaume Knuedler vers rue Reine 01.jpg', 'Place Guillaume II', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('lucerne');
    return {
      city: {
        key: 'lucerne',
        name: 'Lucerne',
        aliases: ['lucerne', 'luzern'],
        center: { latitude: 47.05, longitude: 8.3 },
        timezone: 'Europe/Zurich',
      },
      places: [
        // prettier-ignore
        p('Q25225', 'Kapellbrücke', 'monument', ['monuments', 'history', 'photo'], 47.05172, 8.30763, 3, 'Le pont dit Kapellbrücke (plus connu en français sous le nom de « pont de Lucerne ») est un pont de bois et une attraction touristique majeure de la ville de Lucerne en Suisse.', 'Kapellbrücke Dawn.jpg', 'Kapellbrücke', 32),
        // prettier-ignore
        p('Q688214', 'Lion de Lucerne', 'monument', ['monuments', 'history', 'photo'], 47.05833, 8.31056, 2, 'Le Lion de Lucerne (en allemand : Löwendenkmal) est une sculpture située à Lucerne, en Suisse.', 'Lion Monument.jpg', 'Lion de Lucerne', 24),
        // prettier-ignore
        p('Q16940', 'Rotsee', 'monument', ['monuments', 'history', 'photo'], 47.07014, 8.3147, 2, 'Le Rotsee (parfois écrit Rootsee) est un lac naturel de Suisse, situé dans le canton de Lucerne. De forme rectangulaire, il mesure environ 2,5 kilomètres de long pour 250 mètres de large.', 'Rotsee.jpg', 'Rotsee', 16),
        // prettier-ignore
        p('Q675515', 'Église des Jésuites de Lucerne', 'church', ['monuments', 'history'], 47.05065, 8.30515, 2, 'L\'ancienne église des Jésuites (Jesuitenkirche) ou église Saint-François-Xavier est une église catholique baroque, sise dans la vieille ville de Lucerne en Suisse alémanique.', 'Luzern Jesuitenkirche.jpg', 'Église des Jésuites de Lucerne', 15),
        // prettier-ignore
        p('Q670595', 'Musée suisse des transports', 'museum', ['museums', 'history'], 47.05278, 8.33583, 2, 'Le Musée suisse des Transports à Lucerne est non seulement un musée des transports et de la communication éclectique, mais également le musée le plus visité de Suisse.', 'Verkehrshaus4.jpg', 'Musée suisse des transports', 14),
        // prettier-ignore
        p('Q680284', 'Spreuerbrücke', 'monument', ['monuments', 'history', 'photo'], 47.0519, 8.30174, 2, 'Le Spreuerbrücke est un pont couvert en bois de la ville de Lucerne (Suisse) datant de 1408. Il est nommé aussi « Pont de la Danse des Morts » par ses 67 panneaux de Kaspar Meglinger (1626-1635) qui en font partie intégrante.', 'Spreuerbruecke Delsener.jpg', 'Spreuerbrücke', 9),
        // prettier-ignore
        p('Q665311', 'Palais de la culture et des congrès de Lucerne', 'museum', ['museums', 'history'], 47.0506, 8.31212, 2, 'Le palais de la culture et des congrès (en allemand : Kultur- und Kongresszentrum Luzern, abrégé en KKL) est un édifice culturel multifonctionnel, construit à Lucerne selon les plans de Jean Nouvel.', 'Luzern asv2022-10 Kultur- und Kongresszentrum.jpg', 'Palais de la culture et des congrès de Lucerne', 8),
        // prettier-ignore
        p('Q895178', 'Panorama Bourbaki', 'museum', ['museums', 'history'], 47.05705, 8.31127, 2, 'Le Panorama Bourbaki est une peinture cylindrique de 10 mètres de haut sur 35,6 mètres de diamètre (112 mètres de développement), conservée dans un musée consacré à Lucerne en Suisse.', 'Bourbaki Panorama.jpg', 'Panorama Bourbaki', 8),
        // prettier-ignore
        p('Q691880', 'Château de Meggenhorn', 'monument', ['monuments', 'history', 'photo'], 47.03526, 8.3562, 2, 'Le château de Meggenhorn, appelé en allemand Schloss Meggenhorn, est un château situé sur le territoire de la commune lucernoise de Meggen, en Suisse.', 'Schloss Meggenhorn.jpg', 'Château de Meggenhorn', 6),
        // prettier-ignore
        p('Q18221786', 'Musée Richard-Wagner', 'museum', ['museums', 'history'], 47.04118, 8.32814, 2, 'Le musée Richard-Wagner, appelé en allemand Richard Wagner Museum, est un musée consacré au compositeur Richard Wagner et situé dans la ville suisse de Lucerne.', 'Tribschen-Wagner-Museum-Klavier-Raum.jpg', 'Musée Richard-Wagner (Lucerne)', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('split');
    return {
      city: {
        key: 'split',
        name: 'Split',
        aliases: ['split'],
        center: { latitude: 43.51, longitude: 16.44 },
        timezone: 'Europe/Zagreb',
      },
      places: [
        // prettier-ignore
        p('Q322287', 'Palais de Dioclétien', 'monument', ['monuments', 'history', 'photo'], 43.50806, 16.43972, 3, 'Le palais de Dioclétien (en croate : Dioklecijanova palača) est la résidence impériale fortifiée construite par l\'empereur romain Dioclétien sur la côte dalmate pour s\'y retirer après son abdication volontaire en 305.', 'View of Diocletian\'s Palace, Split 01.jpg', 'Palais de Dioclétien', 50),
        // prettier-ignore
        p('Q1258998', 'Salone', 'monument', ['monuments', 'history', 'photo'], 43.53944, 16.48306, 3, 'Salone (grec ancien : Σάλωνα) est une ancienne cité romaine, autrefois capitale de la Dalmatie, aujourd\'hui champ de ruines situé dans la municipalité de Solin (Croatie), à environ 5 km de Split.', 'Episcopal Center (Salona) 03.jpg', 'Salone', 33),
        // prettier-ignore
        p('Q1268475', 'Cathédrale Saint-Domnion de Split', 'church', ['monuments', 'history'], 43.50809, 16.44049, 2, 'La cathédrale Saint-Domnion (en croate : Katedrala svetog Dujma) est une cathédrale catholique dédiée à Domnion de Salone, située à l\'intérieur du palais de Dioclétien dans la ville de Split du comitat de Split-Dalmatie en Croatie.', 'Croatia-01187 - Diocletian\'s Mausoleum (9551299006).jpg', 'Cathédrale Saint-Domnion de Split', 29),
        // prettier-ignore
        p('Q1291166', 'Théâtre national croate de Split', 'monument', ['localCulture', 'monuments'], 43.51111, 16.43694, 2, 'Le Théâtre national croate de Split (en croate : Hrvatsko Narodno Kazalište - HNK u Splitu) est situé dans la ville de Split en Croatie. Il a été fondé en 1893. Le théâtre est situé sur la place Gaje Bulat à Split.', 'Split - Hrvatsko narodno kazalište Split (49019241531).jpg', 'Théâtre national croate de Split', 19),
        // prettier-ignore
        p('Q1789113', 'Marjan', 'park', ['nature', 'family'], 43.5083, 16.41917, 2, 'Marjan est une colline dominant la ville de Split, située dans le comitat de Split-Dalmatie. Elle est recouverte d\'une dense forêt méditerranéenne et entièrement entourée par la mer.', 'Marjan hill, Split.jpg', 'Marjan (Split)', 16),
        // prettier-ignore
        p('Q1259993', 'Aqueduc de Dioclétien', 'monument', ['monuments', 'history', 'photo'], 43.52412, 16.4895, 2, 'L\'aqueduc de Dioclétien (en croate : Dioklecijanov akvadukt) est un ancien aqueduc romain situé près de Split (en latin : Spalatum), en Croatie.', 'Bridge of the Diocletian aqueduct in Split.jpg', 'Aqueduc de Dioclétien', 14),
        // prettier-ignore
        p('Q12629316', 'Église de la Sainte-Trinité de Split', 'church', ['monuments', 'history'], 43.5209, 16.4358, 2, 'L\'Église de la Sainte-Trinité (en croate : Crkva sv. Trojstva) est une église catholique pré-romane située à Split, en Croatie.', 'Crkva sv. trojice.jpg', 'Église de la Sainte-Trinité de Split', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('zagreb');
    return {
      city: {
        key: 'zagreb',
        name: 'Zagreb',
        aliases: ['zagreb'],
        center: { latitude: 45.8131, longitude: 15.9773 },
        timezone: 'Europe/Zagreb',
      },
      places: [
        // prettier-ignore
        p('Q312220', 'Cathédrale de Zagreb', 'church', ['monuments', 'history'], 45.8145, 15.98005, 3, 'La cathédrale Notre-Dame-de-l\'Assomption, Saint-Étienne et Saint-Ladislas est la cathédrale catholique de la ville de Zagreb en Croatie. Elle est située dans la ville haute, au cœur du quartier de Kaptol.', 'Zagreb Cathedral 01.jpg', 'Cathédrale de Zagreb', 40),
        // prettier-ignore
        p('Q268151', 'Théâtre national croate', 'monument', ['localCulture', 'monuments'], 45.80944, 15.97, 3, 'Le Théâtre national croate (en croate, Hrvatsko narodno kazalište, HNK) de Zagreb est un théâtre fondé en 1840. La compagnie d\'opéra a été fondée en 1870. Sa capacité actuelle est de 671 places.', 'Teatro Nacional, Zagreb, Croacia, 2014-04-13, DD 03.JPG', 'Théâtre national croate (Zagreb)', 31),
        // prettier-ignore
        p('Q1637186', 'Église Saint-Marc de Zagreb', 'church', ['monuments', 'history'], 45.81646, 15.97353, 2, 'L\'église Saint-Marc est une église paroissiale de Gradec (une partie de la Ville Haute Zagreb) en Croatie. Elle est située place Saint-Marc, dans la ville haute (Gorni Grad en croate).', 'St Marks Church Zagreb.jpg', 'Église Saint-Marc de Zagreb', 28),
        // prettier-ignore
        p('Q1954595', 'Musée des relations rompues', 'museum', ['museums', 'history'], 45.81517, 15.97358, 2, 'Le musée des relations rompues, musée des cœurs brisés, musée des séparations ou musée des séparations amoureuses (croate : muzej prekinutih veza) est un musée situé à Zagreb, capitale de la Croatie, plus précisément au numéro 2 de la rue Ćirila i Metoda.', 'Museum of Broken Relationships logo.svg', 'Musée des relations rompues', 27),
        // prettier-ignore
        p('Q1262136', 'Cimetière de Mirogoj', 'monument', ['monuments', 'history', 'photo'], 45.83569, 15.98444, 2, 'Le cimetière de Mirogoj ([mîrɔɡɔːj]) est un cimetière situé à Zagreb, la capitale de la Croatie.', 'Mirogoj Cemetery Front.jpg', 'Cimetière de Mirogoj', 25),
        // prettier-ignore
        p('Q377002', 'Place Ban-Jelačić', 'monument', ['monuments', 'history', 'photo'], 45.81306, 15.97722, 2, 'La place Ban-Jelačić (en croate, Trg Bana Jelačića) est la place centrale de Zagreb, la capitale de la Croatie. Elle est nommée en l\'honneur du Ban Josip Jelačić.', 'Zagreb (29255640143).jpg', 'Place Ban-Jelačić', 25),
        // prettier-ignore
        p('Q220113', 'Parc zoologique de Zagreb', 'zoo', ['funParks', 'family', 'nature'], 45.82278, 16.02194, 2, 'Le parc zoologique de Zagreb (Zoološki vrt grada Zagreba) est un parc zoologique croate situé au sein du parc Maksimir de Zagreb. Il est l\'un des trois zoos de Croatie.', 'Maksimir zoo entrance.jpg', 'Parc zoologique de Zagreb', 21),
        // prettier-ignore
        p('Q1013127', 'Medvedgrad', 'monument', ['monuments', 'history', 'photo'], 45.8694, 15.94056, 2, 'Le château de Medvedgrad (en hongrois: Medvevár) est un ancien château fort en ruine situé à 10 km au nord de Zagreb, en Croatie, au sein du massif montagneux de Medvednica.', 'Stari grad Medvedgrad - Zagreb 02.jpg', 'Medvedgrad', 16),
        // prettier-ignore
        p('Q1936046', 'Musée Mimara', 'museum', ['museums', 'art'], 45.80833, 15.96694, 2, 'L\'institution publique de la collection d\'art d\'Ante et Wiltrud Topić Mimara, plus connue sous le nom de musée Mimara (en croate : Muzej Mimara), ouvert en 1987, est un musée d’art situé dans la ville de Zagreb en Croatie, abritant la collection de Wiltrud…', 'Museo Mimara, Zagreb, Croacia, 2014-04-20, DD 01.JPG', 'Musée Mimara', 16),
        // prettier-ignore
        p('Q18889320', 'Basilique du Sacré-Cœur de Zagreb', 'church', ['monuments', 'history'], 45.80889, 15.98241, 2, 'La basilique du Sacré-Cœur (en croate : Bazilika Srca Isusova) est un édifice religieux catholique sis à Zagreb, la capitale de Croatie.', 'Bazilika Srca Isusovog, Zagreb.jpg', 'Basilique du Sacré-Cœur de Zagreb', 15),
        // prettier-ignore
        p('Q1275381', 'Cathédrale de la Transfiguration de Zagreb', 'church', ['monuments', 'history'], 45.81265, 15.9739, 2, 'La cathédrale de la Transfiguration de Zagreb, la capitale de la Croatie, est le siège de la métropole de Zagreb et de Ljubljana de l\'Église orthodoxe serbe.', 'Záhřeb, pravoslavný chrám 4.jpg', 'Cathédrale de la Transfiguration de Zagreb', 15),
        // prettier-ignore
        p('Q3503103', 'Musée d\'art contemporain de Zagreb', 'museum', ['museums', 'art'], 45.77881, 15.98186, 2, 'Le Musée d\'art contemporain (en croate : Muzej suvremene umjetnosti, souvent abrégé en MSU) est un musée d\'art contemporain situé sur l\'avenue Dubrovnik à Zagreb en Croatie. C\'est le musée le plus grand et le plus moderne du pays.', 'Msu-museum-contemporary-art-zagreb-2.jpg', 'Musée d\'art contemporain de Zagreb', 15),
        // prettier-ignore
        p('Q391613', 'Pavillon des arts de Zagreb', 'museum', ['museums', 'art'], 45.80722, 15.97861, 2, 'Le pavillon des arts de Zagreb (en croate : Umjetnički paviljon u Zagrebu) est une galerie d\'art située à Zagreb, en Croatie, sur la place Tomislav Ier. Le projet a été lancé en 1895 par le peintre croate Vlaho Bukovac.', 'Pabellón del Arte, Zagreb, Croacia, 2014-04-20, DD 05.JPG', 'Pavillon des arts de Zagreb', 15),
        // prettier-ignore
        p('Q8366704', 'Musée d\'histoire naturelle de Croatie', 'museum', ['museums', 'history'], 45.81712, 15.97231, 2, 'Le musée d\'histoire naturelle de Croatie (en croate : Hrvatski prirodoslovni muzej) est le plus ancien et le plus grand musée d\'histoire naturelle du pays, ainsi que l\'institution principale pour la recherche, la préservation et la collection en histoire…', 'Hrvatski prirodoslovni muzej.jpg', 'Musée d\'histoire naturelle de Croatie', 14),
        // prettier-ignore
        p('Q2986837', 'Tour Lotrščak', 'monument', ['monuments', 'history', 'photo'], 45.81457, 15.97331, 2, 'La Tour Lotrščak (croate : Kula Lotrščak) est une tour fortifiée située à Zagreb en Croatie, dans une partie ancienne de la ville appelée Gradec ou Gornji Grad (Ville Haute).', 'Kula Lotrscak 0707.JPG', 'Tour Lotrščak', 14),
        // prettier-ignore
        p('Q949401', 'Ilica', 'neighborhood', ['photo', 'shopping'], 45.81449, 15.93728, 2, 'Ilica est une des rues les plus anciennes et les plus longues de Zagreb, capitale croate.', 'Straße Ilica in Zagreb.jpg', 'Ilica (Zagreb)', 13),
        // prettier-ignore
        p('Q612619', 'Place Nikola Šubić Zrinski', 'monument', ['monuments', 'history', 'photo'], 45.81028, 15.97806, 2, 'La place Nikola Šubić Zrinski est une place arborée de Zagreb, en Croatie. Portail de l’architecture et de l’urbanisme Portail de la Croatie', 'Zagreb areal view (5).jpg', 'Place Nikola Šubić Zrinski', 13),
        // prettier-ignore
        p('Q348076', 'Parc Maksimir', 'park', ['nature', 'family'], 45.82964, 16.02047, 2, 'Le parc Maksmir est le plus ancien parc public de la capitale de la Croatie, Zagreb, dans l\'arrondissement du même nom. D\'une superficie de 316 ha, le parc est fondé en 1787 et ouvert au public en 1794.', 'Zagreb - Maksimirsko jezero u travnju.JPG', 'Parc Maksimir', 10),
        // prettier-ignore
        p('Q1258421', 'Galerie Strossmayer des maîtres anciens', 'museum', ['museums', 'art'], 45.80912, 15.97851, 2, 'La galerie Strossmayer des maîtres anciens (croate : Strossmayerova galerija starih majstora) est un musée des beaux-arts de Zagreb, en Croatie ; il rassemble la collection léguée à la ville en 1884 par l\'évêque Josip Juraj Strossmayer.', 'Croatian Academy of Science and Arts.JPG', 'Galerie Strossmayer des maîtres anciens', 9),
        // prettier-ignore
        p('Q603560', 'Porte de pierre', 'monument', ['monuments', 'history', 'photo'], 45.8158, 15.9753, 2, 'La Porte de pierre (en croate : Kamenita vrata) est un point de repère de la ville haute de Zagreb en Croatie. Elle a été construite entre 1242 et 1266 et a pris son aspect actuel au XVIIIe siècle.', 'Stone Gate (Kamenita Vrata).jpg', 'Porte de pierre (Zagreb)', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('ljubljana');
    return {
      city: {
        key: 'ljubljana',
        name: 'Ljubljana',
        aliases: ['ljubljana'],
        center: { latitude: 46.0514, longitude: 14.506 },
        timezone: 'Europe/Ljubljana',
      },
      places: [
        // prettier-ignore
        p('Q2075156', 'Château de Ljubljana', 'monument', ['monuments', 'history', 'photo'], 46.04889, 14.5083, 3, 'Le château de Ljubljana (en slovène : Ljubljanski grad) est un château situé au sommet de la colline du centre-ville de Ljubljana en Slovénie.', 'Ljubljanski grad-dvorisce.JPG', 'Château de Ljubljana', 31),
        // prettier-ignore
        p('Q1236564', 'Cathédrale Saint-Nicolas de Ljubljana', 'church', ['monuments', 'history'], 46.05071, 14.50824, 2, 'La cathédrale Saint-Nicolas (en slovène : Stolnica svetega Nikolaja) est une cathédrale située à Ljubljana, capitale de la Slovénie.', 'StNicholas-Ljubljana.JPG', 'Cathédrale Saint-Nicolas de Ljubljana', 28),
        // prettier-ignore
        p('Q1520466', 'Bibliothèque nationale et universitaire de Slovénie', 'monument', ['monuments', 'history', 'photo'], 46.04694, 14.50389, 2, 'La Bibliothèque nationale et universitaire de Slovénie (en slovène, Narodna in univerzitetna knjižnica), à Ljubljana, est la bibliothèque la plus importante de Slovénie.', null, 'Bibliothèque nationale et universitaire de Slovénie', 25),
        // prettier-ignore
        p('Q660029', 'Pont des Dragons', 'monument', ['monuments', 'history', 'photo'], 46.0519, 14.5102, 2, 'Le pont des Dragons (slovène : Zmajski most) est un pont routier traversant la rivière Ljubljanica dans la ville de Ljubljana en Slovénie. Le pont est situé au nord-est de la place Vodnik, au pied du château de Ljubljana.', 'Ljubljana Drachenbrücke 03.jpg', 'Pont des Dragons', 24),
        // prettier-ignore
        p('Q676315', 'Tromostovje', 'monument', ['monuments', 'history', 'photo'], 46.05108, 14.5062, 2, 'Tromostovje (« trois ponts » en slovène) est un ensemble de trois ponts enjambant la Ljubljanica à Ljubljana, la capitale de la Slovénie.', 'COVID-19 pandemic in Slovenia (Ljubljana downtown, center).jpg', 'Tromostovje', 24),
        // prettier-ignore
        p('Q338245', 'Žale', 'monument', ['monuments', 'history', 'photo'], 46.07078, 14.53186, 2, 'Žale (slovène : Centralno pokopališče Žale) est le plus grand cimetière de Ljubljana et de Slovénie. Il est situé dans le quartier de Bežigrad. Il a été conçu par Jože Plečnik entre 1937 et 1940.', 'Žale - panoramio (6).jpg', 'Žale', 23),
        // prettier-ignore
        p('Q1953536', 'Galerie nationale de Slovénie', 'museum', ['museums', 'art'], 46.05361, 14.5, 2, 'La galerie nationale de Slovénie, en slovène : Narodna galerija, est un musée d\'art situé à Ljubljana en Slovénie. Il présente des œuvres du Moyen Âge au début du XXe siècle.', 'NationalGallery-Ljubljana.JPG', 'Galerie nationale de Slovénie', 22),
        // prettier-ignore
        p('Q12034073', 'Marché central de Ljubljana', 'market', ['markets', 'localFood'], 46.05143, 14.50857, 2, 'Le marché central de Ljubljana (en slovène : Osrednja ljubljanska tržnica) est un marché couvert situé à Ljubljana, en Slovénie.', 'Ljubljana - Central Market.jpg', 'Marché central de Ljubljana', 32),
        // prettier-ignore
        p('Q3436372', 'Zoo de Ljubljana', 'zoo', ['funParks', 'family', 'nature'], 46.05261, 14.47187, 2, 'Le zoo de Ljubljana (en slovène : Živalski vrt Ljubljana), est un parc zoologique située à Ljubljana, en Slovénie. Il est considéré comme le zoo national et est ouvert toute l\'année.', 'Ljubljana zoo - exit.jpg', 'Zoo de Ljubljana', 20),
        // prettier-ignore
        p('Q1785618', 'Église de l\'Annonciation de Ljubljana', 'church', ['monuments', 'history'], 46.05184, 14.506, 2, 'L\'église de l\'Annonciation (en slovène : Frančiškanska cerkev Marijinega oznanjenja) est une église franciscaine située sur la place Prešeren à Ljubljana en Slovénie.', 'Ljubljana BW 2014-10-09 12-18-49.jpg', 'Église de l\'Annonciation de Ljubljana', 20),
        // prettier-ignore
        p('Q2428528', 'Tivoli', 'park', ['nature', 'family'], 46.05389, 14.49667, 2, 'Le parc Tivoli est le principal parc public de la capitale de la Slovénie, Ljubljana. Il est situé dans le district central, entre les districts de Šiška et Rožnik.', 'Grad Tivoli-Ljubljana.JPG', 'Tivoli (Ljubljana)', 18),
        // prettier-ignore
        p('Q4178650', 'Nebotičnik', 'monument', ['monuments', 'history', 'photo'], 46.05319, 14.50361, 2, 'Nebotičnik (en français : le gratte-ciel) est un gratte-ciel situé dans le centre de Ljubljana, en Slovénie, et l\'un des points de repère les plus reconnaissables de la ville. Il se trouve à l\'angle de l\'avenue de Slovénie et de la rue Štefanova.', 'Neboticnik Tower 2.jpg', 'Nebotičnik', 17),
        // prettier-ignore
        p('Q5160826', 'Place du Congrès', 'monument', ['monuments', 'history', 'photo'], 46.05007, 14.50369, 2, 'La place du Congrès (Kongresni trg, en slovène) est l\'une des places principales de Ljubljana, capitale de la Slovénie.', 'Congress Square - view from the castle (8554806919).jpg', 'Place du Congrès (Ljubljana)', 15),
        // prettier-ignore
        p('Q7541826', 'Opéra de Ljubljana', 'monument', ['localCulture', 'monuments'], 46.05259, 14.50065, 2, 'L\'Opéra de Ljubljana (en slovène : Opera ou ljubljanska operna hiša) est un opéra de Ljubljana, la capitale de la Slovénie. Il héberge l\'Opéra national et le Ballet national slovène.', 'Slovensko narodno gledališče Opera in balet Ljubljana (Ljubljana Opera and Ballet, Slovenia).jpg', 'Opéra de Ljubljana', 13),
        // prettier-ignore
        p('Q7314417', 'Place de la République', 'monument', ['monuments', 'history', 'photo'], 46.05025, 14.50011, 2, 'La place de la République (en slovène : Trg republike), d\'abord appelée place de la Révolution, est la plus grande place de Ljubljana, la capitale de la Slovénie. Elle a été dessinée après la Seconde Guerre mondiale par Edvard Ravnikar.', 'Trg republike v gradnji.JPG', 'Place de la République (Ljubljana)', 12),
        // prettier-ignore
        p('Q3701603', 'Fontaine Robba', 'monument', ['monuments', 'history', 'photo'], 46.05004, 14.50699, 2, 'La fontaine Robba (slovène : Robbov vodnjak), également connue depuis la première moitié du XXe siècle sous le nom de Fontaine des Trois Fleuves de la Carniole (Vodnjak treh kranjskih rek), est une fontaine située devant la mairie de Ljubljana, capitale de…', 'Robbafountain.jpg', 'Fontaine Robba', 10),
        // prettier-ignore
        p('Q3666739', 'Musée slovène d\'histoire naturelle', 'museum', ['museums', 'history'], 46.05222, 14.49944, 2, 'Le Musée slovène d\'histoire naturelle est un musée d\'histoire naturelle situé à Ljubljana.', 'Mammuth skeleton.jpg', 'Musée slovène d\'histoire naturelle', 9),
        // prettier-ignore
        p('Q5138810', 'Pont des Cordonniers', 'monument', ['monuments', 'history', 'photo'], 46.04839, 14.50557, 2, 'Le pont des Cordonniers (en slovène : Čevljarski most ou Šuštarski most) est un pont piétonnier traversant la rivière Ljubljanica à Ljubljana, la capitale de la Slovénie. Il relie deux grands quartiers de la Ljubljana médiévale.', 'Ljubljanica near Cobblers\' Bridge.JPG', 'Pont des Cordonniers', 9),
        // prettier-ignore
        p('Q6660933', 'Funiculaire du château de Ljubljana', 'monument', ['monuments', 'history', 'photo'], 46.05012, 14.50972, 2, 'Le funiculaire du château de Ljubljana est un funiculaire à Ljubljana, la capitale de la Slovénie. Il va de la place Krek près du marché central de Ljubljana au château de Ljubljana.', 'Funicular Ljubljana.jpg', 'Funiculaire du château de Ljubljana', 6),
        // prettier-ignore
        p('Q6438656', 'Križanke', 'monument', ['monuments', 'history', 'photo'], 46.0465, 14.50328, 2, 'Križanke est un ancien monastère situé à Ljubljana (Slovénie).', 'VajaKrizankeSORS.JPG', 'Križanke', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bratislava');
    return {
      city: {
        key: 'bratislava',
        name: 'Bratislava',
        aliases: ['bratislava'],
        center: { latitude: 48.1447, longitude: 17.1128 },
        timezone: 'Europe/Bratislava',
      },
      places: [
        // prettier-ignore
        p('Q593311', 'Château de Bratislava', 'monument', ['monuments', 'history', 'photo'], 48.14222, 17.1, 3, 'Le château de Bratislava (slovaque : Bratislavský hrad : ; allemand : Pressburger Schloss ; hongrois : Pozsonyi Vár) se situe dans le centre historique de la ville de Bratislava, la capitale de la Slovaquie.', 'Bratislava - Burg (b).JPG', 'Château de Bratislava', 46),
        // prettier-ignore
        p('Q837291', 'Pont du Soulèvement-national-slovaque', 'monument', ['monuments', 'history', 'photo'], 48.13833, 17.10444, 3, 'Le pont du Soulèvement-national-slovaque (slovaque : Most Slovenského národného povstania), généralement désigné sous le nom de Most SNP, et appelé Nový Most (« pont Neuf ») de 1993 à 2012, est un pont routier sur le Danube à Bratislava, la capitale de la…', 'Most SNP, Bratislava (by Pudelek).JPG', 'Pont du Soulèvement-national-slovaque', 35),
        // prettier-ignore
        p('Q239560', 'Cathédrale Saint-Martin de Bratislava', 'church', ['monuments', 'history'], 48.14214, 17.10478, 3, 'La cathédrale Saint-Martin est une cathédrale catholique construite aux XIVe et XVe siècles a Bratislava, la capitale de la Slovaquie. Elle est située à la frontière ouest du centre historique de la ville, au-dessous du château de Bratislava.', 'Bratislava St. Martin-03.jpg', 'Cathédrale Saint-Martin de Bratislava', 33),
        // prettier-ignore
        p('Q1093925', 'Musée national slovaque', 'museum', ['museums', 'history'], 48.1402, 17.1129, 3, 'Le Musée national slovaque (en slovaque : Slovenské národné múzeum, abrégé en SNM) est la plus importante institution d\'activité muséologique en Slovaquie. Elle se concentrant sur la recherche scientifique et l\'éducation culturelle.', 'Logo SNM.svg', 'Musée national slovaque', 30),
        // prettier-ignore
        p('Q1898406', 'Vieille ville', 'neighborhood', ['photo', 'shopping'], 48.14333, 17.1075, 2, 'Staré Mesto (allemand : Altstadt, hongrois : Óváros) est un quartier de la ville de Bratislava.', 'Stare Mesto-bratislava i-flag.svg', 'Vieille ville (Bratislava)', 29),
        // prettier-ignore
        p('Q568640', 'Palais Grassalkovitch', 'monument', ['monuments', 'history', 'photo'], 48.14944, 17.10778, 2, 'Le palais Grassalkovitch (en slovaque : Grasalkovičov palác), également appelé palais présidentiel (en slovaque : Prezidentský palác), est un bâtiment public de Bratislava, capitale de la Slovaquie.', 'Palacio Grassalkovich, Bratislava, Eslovaquia, 2020-02-01, DD 21.jpg', 'Palais Grassalkovitch', 27),
        // prettier-ignore
        p('Q579043', 'Église Sainte-Élisabeth de Bratislava', 'church', ['monuments', 'history'], 48.14341, 17.11687, 2, 'L\'église Sainte-Élizabeth de Bratislava, également connue comme « église bleue », est un sanctuaire catholique de la ville de Bratislava, capitale de la Slovaquie.', 'Blaue Kirche Bratislava.JPG', 'Église Sainte-Élisabeth de Bratislava', 24),
        // prettier-ignore
        p('Q618937', 'Pont Apollo', 'monument', ['monuments', 'history', 'photo'], 48.13722, 17.12806, 2, 'Le pont Apollo (en slovaque : Most Apollo) est un pont enjambant le Danube dans la capitale de la Slovaquie, Bratislava.', 'Most Apollo Bratislava.jpg', 'Pont Apollo', 18),
        // prettier-ignore
        p('Q1717975', 'Porte Michel', 'monument', ['monuments', 'history', 'photo'], 48.14515, 17.10684, 2, 'La Porte Michel (slovaque : Michalská brána) est la seule des quatre portes des remparts de la ville de Bratislava, en Slovaquie, ayant été conservée. Son nom dérive de celui d\'un faubourg et d\'une église consacrée à saint Michel, situés en dehors des murs.', 'Ba-michalská brána.jpg', 'Porte Michel', 17),
        // prettier-ignore
        p('Q220232', 'Zoo de Bratislava', 'zoo', ['funParks', 'family', 'nature'], 48.15778, 17.07528, 2, 'Le zoo de Bratislava (slovaque : Bratislavská zoologická záhrada) a été créé le 9 mai 1960. Actuellement, le zoo a une superficie de 96 ha, dont seulement 35 sont exploités, avec 147 espèces et 617 individus.', 'Bratislava ZOO - Entrance.jpg', 'Zoo de Bratislava', 17),
        // prettier-ignore
        p('Q938516', 'Palais primatial de Bratislava', 'monument', ['monuments', 'history', 'photo'], 48.14396, 17.10867, 2, 'Le Palais primatial ou Palais du Primat (en slovaque : Primaciálny palác) est un palais néoclassique situé dans la vieille ville de Bratislava, capitale de la Slovaquie. Il a été construit de 1778 à 1781 pour l\'archevêque József Batthyány.', 'Palacio primacial, Bratislava, Eslovaquia, 2020-02-01, DD 30.jpg', 'Palais primatial de Bratislava', 15),
        // prettier-ignore
        p('Q435423', 'Vieux pont', 'monument', ['monuments', 'history', 'photo'], 48.13836, 17.11728, 2, 'Le Vieux pont (en slovaque Starý most) aussi Červenej armády [Pont de l\'Armée rouge]) est le plus vieux pont encore en fonction sur le Danube à Bratislava en Slovaquie.', 'Stary most.jpg', 'Vieux pont (Bratislava)', 14),
        // prettier-ignore
        p('Q1736151', 'Cathédrale Saint-Sébastien de Bratislava', 'church', ['monuments', 'history'], 48.19576, 17.14304, 2, 'La cathédrale Saint-Sébastien (en slovaque : Katedrála svätého Šebastiána) est une cathédrale située à Bratislava en Slovaquie. C\'est la cathédrale de l\'ordinariat militaire slovaque. La construction commença en 2007 et fut sanctifié le 13 juin 2009.', 'Katedrála svätého Šebastiána 01.jpg', 'Cathédrale Saint-Sébastien de Bratislava', 11),
        // prettier-ignore
        p('Q2397640', 'Cathédrale de l\'Exaltation-de-la-Sainte-Croix de Bratislava', 'church', ['monuments', 'history'], 48.1478, 17.1213, 2, 'La cathédrale de l\'Exaltation-de-la-Sainte-Croix (slovaque : Chrám Povýšenia vznešeného a životodarného kríža) est une cathédrale de l\'Église grecque-catholique slovaque située à Bratislava, en Slovaquie.', 'Kostol povysenia sv. kriza.jpg', 'Cathédrale de l\'Exaltation-de-la-Sainte-Croix de Bratislava', 11),
        // prettier-ignore
        p('Q4178866', 'Fontaine de Roland', 'monument', ['monuments', 'history', 'photo'], 48.14333, 17.10833, 2, 'La Fontaine de Roland (parfois appelée Fontaine de Maximilien; en slovaque : Rolandova fontána ou Maximiliánova fontána) est la plus célèbre fontaine de Bratislava, en Slovaquie. Elle est située dans la Vieille Ville, sur la Place Principale.', 'Bratislava 079.jpg', 'Fontaine de Roland', 11),
        // prettier-ignore
        p('Q4180493', 'Mémorial de Hatam Sofer', 'monument', ['monuments', 'history', 'photo'], 48.14189, 17.09188, 2, 'Le mémorial de Hatam Sofer, anciennement vieux cimetière juif, est le lieu de sépulture et le mémorial de Hatam Sofer, un éminent rabbin orthodoxe du XIXe siècle, construit sur le site d\'un cimetière juif du XVIIe siècle à Bratislava, en Slovaquie.', 'Mauzóleum Chatama Sófera 4.jpg', 'Mémorial de Hatam Sofer', 10),
        // prettier-ignore
        p('Q7104511', 'Synagogue de la rue Heydukova', 'church', ['monuments', 'history'], 48.1469, 17.1123, 2, 'La synagogue de la rue Heydukova (slovaque : Synagóga na Heydukovej ulici), aussi appelée la synagogue orthodoxe de Bratislava (Ortodoxná synagóga v Bratislave), est la seule synagogue encore en activité à Bratislava, capitale de la Slovaquie.', 'Orthodox Synagogue, Heydukova street, Bratislava.jpg', 'Synagogue de la rue Heydukova', 10),
        // prettier-ignore
        p('Q1509153', 'Parc Janko Kráľ', 'park', ['nature', 'family'], 48.134, 17.1098, 2, 'Le parc Janko Kráľ (en slovaque : Sad Janka Kráľa) est un parc urbain situé à Bratislava, en Slovaquie. Ouvert en 1774-1776, il s\'agit du plus vieux parc public d\'Europe centrale et de l\'un des plus anciens parcs municipaux d\'Europe.', 'Sad Janka Krala, Bratislava, Slovakia.JPG', 'Parc Janko Kráľ', 8),
        // prettier-ignore
        p('Q3360956', 'Palais d\'Aspremont', 'monument', ['monuments', 'history', 'photo'], 48.15049, 17.11795, 2, 'Le palais d\'Aspremont est un palais d\'été de style rococo, situé dans le jardin médical de Bratislava au 24, rue Spitalska. Il possède l\'un des plus beaux jardins des palais de Bratislava.', 'Aspremont palace 03.jpg', 'Palais d\'Aspremont (Bratislava)', 7),
        // prettier-ignore
        p('Q4177964', 'Église Saint-Nicolas', 'church', ['monuments', 'history'], 48.14306, 17.10333, 2, 'L\'église Saint-Nicolas est une église orthodoxe de la vieille ville de Bratislava, la capitale de la Slovaquie. Elle a été construite en 1661, en dehors des murailles de la ville, ainsi elle préfigurait la future extension de Bratislava', 'St. Nicholas\' Orthodox Church, Mikulášska street, Bratislava 05.jpg', 'Église Saint-Nicolas (vieille ville de Bratislava)', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('tallinn');
    return {
      city: {
        key: 'tallinn',
        name: 'Tallinn',
        aliases: ['tallinn'],
        center: { latitude: 59.4333, longitude: 24.7306 },
        timezone: 'Europe/Tallinn',
      },
      places: [
        // prettier-ignore
        p('Q859010', 'Château de Toompea', 'monument', ['monuments', 'history', 'photo'], 59.43556, 24.73722, 3, 'Le château de Toompea (en estonien : Toompea loss) ou le château danois (en latin : Castrum Danorum) est un édifice historique situé sur la colline de calcaire de Toompea, dans le centre de Tallinn, capitale de l\'Estonie.', 'Toompea castle, June 2010.jpg', 'Château de Toompea', 42),
        // prettier-ignore
        p('Q568214', 'Cathédrale Alexandre-Nevski de Tallinn', 'church', ['monuments', 'history'], 59.43583, 24.73936, 3, 'La cathédrale Alexandre-Nevski est la cathédrale orthodoxe de Tallinn. Elle dépend de l\'Église orthodoxe d\'Estonie (patriarcat de Moscou).', 'Catedral de Alejandro Nevsky, Tallin, Estonia, 2012-08-11, DD 45.JPG', 'Cathédrale Alexandre-Nevski de Tallinn', 40),
        // prettier-ignore
        p('Q613788', 'Église Saint-Nicolas de Tallinn', 'church', ['monuments', 'history'], 59.43592, 24.74276, 3, 'L\'église Saint-Nicolas (en estonien : Niguliste kirik) est une église catholique puis luthérienne de la ville basse de Tallinn. Elle est devenue en 1984 un musée et une salle de concert dont l\'acoustique est excellente. Son clocher mesure 105 m.', 'Iglesia de San Nicolás, Tallinn, Estonia, 2012-08-05, DD 06.JPG', 'Église Saint-Nicolas de Tallinn', 36),
        // prettier-ignore
        p('Q834511', 'Église Saint-Olaf de Tallinn', 'church', ['monuments', 'history'], 59.44142, 24.74781, 3, 'L\'église Saint-Olaf (Oleviste kirik en estonien) est une église baptiste de Tallinn en Estonie, affiliée à l\'Union des Églises évangéliques libres et baptistes d\'Estonie.', 'St Olaf\'s church, Tallinn, July 2008.jpg', 'Église Saint-Olaf de Tallinn', 34),
        // prettier-ignore
        p('Q937320', 'Cathédrale Sainte-Marie de Tallinn', 'church', ['monuments', 'history'], 59.43694, 24.73917, 3, 'La cathédrale Sainte-Marie de Tallinn, de son nom complet cathédrale épiscopale de la Vierge Marie de Tallinn ou plus brièvement église du Dôme, est la cathédrale marquant le siège de l\'archevêché de Tallinn.', 'Catedral de Santa María (Toomkirik), Tallin, Estonia, 2012-08-05, DD 09.JPG', 'Cathédrale Sainte-Marie de Tallinn', 32),
        // prettier-ignore
        p('Q7722735', 'Château de Kadriorg', 'monument', ['monuments', 'history', 'photo'], 59.43844, 24.79189, 3, 'Le château de Kadriorg (estonien : Kadrioru loss), anciennement château de Catharinenthal, est un château situé à Tallinn en Estonie.', 'Tallinn asv2022-04 img18 Kadriorg Palace.jpg', 'Château de Kadriorg', 31),
        // prettier-ignore
        p('Q919611', 'Kumu', 'museum', ['museums', 'history'], 59.43631, 24.79633, 2, 'Le Kumu (contraction de Kunstimuuseum, « musée d\'art » en estonien) est le nouveau musée d\'art de Tallinn en Estonie qui a ouvert en 2006 après trois ans de travaux. L\'architecte du bâtiment est le Finlandais Pekka Vapaavuori.', 'Õhuvaade Kumule ja Kadrioru pargile (cropped).png', 'Kumu', 29),
        // prettier-ignore
        p('Q2072409', 'Place de la Liberté de Tallinn', 'monument', ['monuments', 'history', 'photo'], 59.43376, 24.74413, 2, 'La place de la Liberté (en estonien : Vabaduse väljak) est une place publique située dans la vieille ville de Tallinn en Estonie. Pendant la période soviétique, elle s’appelait place de la Victoire (estonien : Võidu väljak).', 'Freedom Square (Tallinn 2014).JPG', 'Place de la Liberté de Tallinn', 28),
        // prettier-ignore
        p('Q914562', 'Kiek in de Kök', 'monument', ['monuments', 'history', 'photo'], 59.43475, 24.74125, 2, 'Kiek in de Kök (allemand : Jette un coup d\'œil dans la cuisine) est une tour d\'artillerie située dans l\'Arrondissement de Kesklinn à Tallinn en Estonie. Elle fait partie des remparts de Tallinn .', 'Kiek in de Kök2.jpg', 'Kiek in de Kök (Tallinn)', 25),
        // prettier-ignore
        p('Q223373', 'Musée maritime estonien', 'museum', ['museums', 'history'], 59.44259, 24.74964, 2, 'Le musée maritime estonien (estonien : Eesti Meremuuseum) est un musée situé à Tallinn en Estonie.', 'Estonian Maritime Museum logo.svg', 'Musée maritime estonien', 24),
        // prettier-ignore
        p('Q621853', 'Lac Harku', 'monument', ['monuments', 'history', 'photo'], 59.41667, 24.61667, 2, 'Le lac Harku (estonien : Harku järv, anciennement Haabersti järv, Loodjärv, Argo järv) est un lac se situant dans l\'arrondissement de Haabersti, dans la ville de Tallinn, capitale de l\'Estonie.', 'Harku järv 2012.jpg', 'Lac Harku', 23),
        // prettier-ignore
        p('Q2322737', 'Cathédrale Saint-Pierre-et-Saint-Paul de Tallinn', 'church', ['monuments', 'history'], 59.43806, 24.74861, 2, 'La cathédrale Saint-Pierre-et-Saint-Paul de Tallinn est une église catholique située à Tallinn, capitale de l\'Estonie. Elle est la cathédrale du diocèse de Tallinn.', 'Tallinn St Peter and St Paul\'s Cathedral - facade.jpg', 'Cathédrale Saint-Pierre-et-Saint-Paul de Tallinn', 22),
        // prettier-ignore
        p('Q2089605', 'Fortifications de Tallinn', 'monument', ['monuments', 'history', 'photo'], 59.43694, 24.74, 2, 'Les fortifications de Tallinn (estonien : Tallinna linnamüür) sont un ensemble de murs, tours, portes et bastions construits autour de la vieille ville de Tallinn en Estonie.', 'Tornide väljak 2014.jpg', 'Fortifications de Tallinn', 46),
        // prettier-ignore
        p('Q220094', 'Zoo de Tallinn', 'zoo', ['funParks', 'family', 'nature'], 59.42072, 24.65804, 2, 'Le zoo de Tallinn (estonien : Tallinna Loomaaed) est un parc zoologique situé dans le quartier de Veskimetsa à Tallinn en Estonie. Fondé en 1939, c\'est le seul zoo d\'Estonie et le plus visité des pays Baltes.', 'Loomaaed.jpg', 'Zoo de Tallinn', 22),
        // prettier-ignore
        p('Q2304576', 'Synagogue de Tallinn', 'church', ['monuments', 'history'], 59.43861, 24.76667, 2, 'La synagogue de Tallinn (en estonien : Tallinna sünagoog), aussi connue sous le nom de synagogue Beit Bella, est un édifice religieux situé à Tallinn en Estonie.', '2-Estonie-Tallin- synagogue- Extérieur.JPG', 'Synagogue de Tallinn', 21),
        // prettier-ignore
        p('Q2034107', 'Théâtre dramatique d\'Estonie', 'monument', ['localCulture', 'monuments'], 59.4347, 24.7489, 2, 'Le Théâtre dramatique d\'Estonie (en estonien : Eesti Draamateater) est un théâtre situé dans le quartier Kesklinn à Tallinn en Estonie.', 'Teatro Dramático de Estonia, Tallinn, Estonia, 2012-08-05, DD 01.JPG', 'Théâtre dramatique d\'Estonie', 21),
        // prettier-ignore
        p('Q11883539', 'Maison des Têtes Noires de Tallinn', 'monument', ['monuments', 'history', 'photo'], 59.43881, 24.74671, 2, 'La maison de la confrérie des Têtes Noires (estonien : mustpeade vennaskonna hoone) ou maison des Têtes Noires (estonien : Mustpeade maja) est un bâtiment de Tallinn en Estonie.', 'House of the Brotherhood of Blackheads in Tallinn3.JPG', 'Maison des Têtes Noires de Tallinn', 20),
        // prettier-ignore
        p('Q1070298', 'Place de l\'Hôtel-de-Ville', 'monument', ['monuments', 'history', 'photo'], 59.43722, 24.74528, 2, 'La place de l\'Hôtel-de-Ville (estonien : Raekoja plats) est la place de l\'hôtel de ville de Tallinn en Estonie.', 'Tallinn Raekoja plats (1).JPG', 'Place de l\'Hôtel-de-Ville (Tallinn)', 19),
        // prettier-ignore
        p('Q1253709', 'Place de la chanson de Tallinn', 'monument', ['monuments', 'history', 'photo'], 59.44504, 24.80627, 2, 'Le place de la chanson de Tallinn (en estonien : Tallinna lauluväljak) est une scène musicale en plein air située à Tallinn en Estonie.', 'Estonia - Flickr - Jarvis-4.jpg', 'Place de la chanson de Tallinn', 18),
        // prettier-ignore
        p('Q646974', 'Hydroaéroport de Tallinn', 'museum', ['museums', 'history'], 59.45517, 24.737, 2, 'L\'hydro-aéroport (estonien : Lennusadam) est un Musée maritime situé à Tallinn en Estonie. Il est une des composantes du musée maritime estonien.', 'Lennuadam Sea Plane Museum.jpg', 'Hydroaéroport de Tallinn', 17),
        // prettier-ignore
        p('Q16409050', 'Musée de l\'architecture estonienne', 'museum', ['museums', 'history'], 59.44037, 24.75648, 2, 'Le musée de l\'architecture estonienne (estonien : Eesti Arhitektuurimuuseum) est un musée situé dans le quartier de Rotermann de Kesklinn à Tallinn en Estonie.', 'Tallinn asv2022-04 img47 Architecture Museum.jpg', 'Musée de l\'architecture estonienne', 17),
        // prettier-ignore
        p('Q2064821', 'Musée de l\'histoire estonienne', 'museum', ['museums', 'history'], 59.4525, 24.8104, 2, 'Le musée de l\'histoire estonienne (estonien : Eesti Ajaloomuuseum) est un musée situé dans le quartier Vanalinn à Tallinn en Estonie.', 'Museo Estonio de Historia, Tallin, Estonia, 2012-08-05, DD 05.JPG', 'Musée de l\'histoire estonienne', 16),
        // prettier-ignore
        p('Q625590', 'Musée des Occupations', 'museum', ['museums', 'history'], 59.43265, 24.73943, 2, 'Le musée des Occupations (estonien : Okupatsioonide muuseum) est un musée de Tallinn en Estonie.', null, 'Musée des Occupations', 16),
        // prettier-ignore
        p('Q3743127', 'Château de Glehn', 'monument', ['monuments', 'history', 'photo'], 59.3878, 24.6536, 2, 'Le château de Glehn (estonien : Glehni loss) ou manoir de Mustamäe est un édifice construit dans la seconde moitié du XIXe siècle dans le quartier Hiiu du district de Nõmme au sud de la ville de Tallinn en Estonie.', 'Glehni loss.jpg', 'Château de Glehn', 13),
        // prettier-ignore
        p('Q11704264', 'Théâtre Estonia', 'monument', ['localCulture', 'monuments'], 59.43472, 24.75083, 2, 'Le théâtre Estonia (en estonien : Estonia teatrihoone) est un bâtiment proche du parc Tammsaare dans le quartier Kesklinn à Tallinn en Estonie.', null, 'Théâtre Estonia', 12),
        // prettier-ignore
        p('Q15528754', 'Musée estonien des sapeurs-pompiers', 'museum', ['museums', 'history'], 59.43511, 24.76387, 2, 'Le musée estonien des sapeurs-pompiers est un musée consacré à la présentation du l\'histoire et du patrimoine liés à la lutte contre les incendies en Estonie.', 'Raua tn tuletõrjehoone.jpg', 'Musée estonien des sapeurs-pompiers', 10),
        // prettier-ignore
        p('Q12104147', 'Théâtre de marionnettes et musée NUKU', 'museum', ['museums', 'history'], 59.43824, 24.74326, 2, 'L\'Eesti Noorsooteater auparavant ENSV Riiklik Nukuteater , Eesti Nukuteater , Eesti Nuku- ja Noorsooteater , NUKU teater est un théâtre de marionnettes situé à Tallinn.', 'Tallinn Lai tn 1 1095-3.jpg', 'Théâtre de marionnettes et musée NUKU', 10),
        // prettier-ignore
        p('Q4404493', 'Jardin du roi du Danemark', 'park', ['nature', 'family'], 59.43554, 24.74087, 2, 'Le Jardin du roi du Danemark (estonien : Taani kuninga aed) est un espace vert à Toompea, la vieille ville de Tallinn.', 'Taani kuninga aiad Neitsitorni poole.jpg', 'Jardin du roi du Danemark', 9),
        // prettier-ignore
        p('Q16413289', 'Musée estonien du Théâtre et de la Musique', 'museum', ['museums', 'history'], 59.43481, 24.74522, 2, 'Le musée estonien du Théâtre et de la Musique (estonien : Eesti Teatri- ja Muusikamuuseum) est un musée situé à Kesklinn à Tallinn en Estonie.', 'Assauwe torn Myyrivahe tänaval, vaade Harju tänava poolt, 8. august 2011.jpg', 'Musée estonien du Théâtre et de la Musique', 9),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('riga');
    return {
      city: {
        key: 'riga',
        name: 'Riga',
        aliases: ['riga'],
        center: { latitude: 56.9489, longitude: 24.1064 },
        timezone: 'Europe/Riga',
      },
      places: [
        // prettier-ignore
        p('Q1133059', 'Cathédrale protestante de Riga', 'church', ['monuments', 'history'], 56.94917, 24.10444, 3, 'La cathédrale de Riga ou cathédrale du Dôme de Riga est la cathédrale protestante de Riga, en Lettonie. Elle est construite à proximité de la Daugava, et est considérée comme la plus grande des églises médiévales des pays baltes.', 'Riga Dom-Düna.jpg', 'Cathédrale protestante de Riga', 42),
        // prettier-ignore
        p('Q337179', 'Monument de la Liberté', 'monument', ['monuments', 'history', 'photo'], 56.95156, 24.11322, 3, 'Le Monument de la Liberté (letton : Brīvības piemineklis), situé à Riga en Lettonie, est un mémorial érigé en l\'honneur des soldats morts au combat durant la guerre d\'indépendance lettone (1918-1920).', '0873 LVA Riga freedom monument SE.jpg', 'Monument de la Liberté', 42),
        // prettier-ignore
        p('Q1133733', 'Bibliothèque nationale de Lettonie', 'monument', ['monuments', 'history', 'photo'], 56.94103, 24.09653, 3, 'La Bibliothèque nationale de Lettonie (en letton : Latvijas Nacionālā bibliotēka, LNB), est la principale bibliothèque de Lettonie qui détient le dépôt légal dans le pays. Elle possède 4,5 millions de livres et documents associés dans 50 langues différentes.', 'National Bibliothek Lettlands 1.jpg', 'Bibliothèque nationale de Lettonie', 40),
        // prettier-ignore
        p('Q322183', 'Château de Riga', 'monument', ['monuments', 'history', 'photo'], 56.95095, 24.10064, 3, 'Le château de Riga, situé à Riga, capitale de la Lettonie, au bord de la Daugava, est une forteresse qui fait office de résidence officielle et de lieu de travail du président de la République lettone, depuis 1995.', 'Riga Castle seen across the river Daugava .jpg', 'Château de Riga', 40),
        // prettier-ignore
        p('Q727809', 'Église Saint-Pierre', 'church', ['monuments', 'history'], 56.9475, 24.10944, 3, 'L\'église Saint-Pierre est une église évangélique luthérienne de Riga, la capitale de Lettonie, dont elle est l\'un des symboles les plus connus. Les premiers documents en faisant mention datent de 1209. Sa tour mesure 123,5 m, dont 64,5 m pour la flèche.', 'St. Peter\'s Church.JPG', 'Église Saint-Pierre (Riga)', 46),
        // prettier-ignore
        p('Q74736', 'Maison des Têtes noires de Riga', 'monument', ['monuments', 'history', 'photo'], 56.9471, 24.1069, 3, 'La maison des Têtes noires (Melngalvju nams en letton, Schwarzhäupterhaus en allemand) est une célèbre maison médiévale située à Riga, capitale de la Lettonie.', 'House of Blackheads and St. Peter\'s Church Tower, Riga, Latvia - Diliff.jpg', 'Maison des Têtes noires de Riga', 50),
        // prettier-ignore
        p('Q830319', 'Tour TV Riga', 'monument', ['monuments', 'history', 'photo'], 56.92396, 24.13703, 3, 'La tour TV et radio de Riga (Rīgas radio un televīzijas tornis) à Riga, Lettonie, est la plus grande structure des pays baltes et même de l’Union européenne. Elle a été construite entre 1979 et 1986. La tour commença à émettre en 1986.', 'Skylines of Riga by Nasta Faley.jpg', 'Tour TV Riga', 34),
        // prettier-ignore
        p('Q1370465', 'Musée national des arts de Lettonie', 'museum', ['museums', 'art'], 56.95578, 24.11312, 2, 'Le musée national des arts de Lettonie (en letton : Latvijas Nacionālais mākslas muzejs) présente la plus riche collection d\'art national de Lettonie.', 'Buildings in riga 04.jpg', 'Musée national des arts de Lettonie', 27),
        // prettier-ignore
        p('Q654904', 'Cathédrale Saint-Jacques de Riga', 'church', ['monuments', 'history'], 56.95083, 24.10472, 2, 'La cathédrale Saint-Jacques (en letton : Rīgas Svētā Jēkaba katedrāle) est la cathédrale catholique de l\'archidiocèse de Riga construite dans le quartier du Vieux Riga à Riga en Lettonie.', 'Riga - Sv. Jēkaba Katedrāles - panoramio.jpg', 'Cathédrale Saint-Jacques de Riga', 26),
        // prettier-ignore
        p('Q1586390', 'Musée de l\'occupation de la Lettonie', 'museum', ['museums', 'history'], 56.94709, 24.10636, 2, 'Le Musée de l\'occupation de la Lettonie (letton : Latvijas Okupācijas muzejs) est un musée et un établissement d\'enseignement historique situé à Riga, en Lettonie.', 'Latvijas Okupācijas muzejs.png', 'Musée de l\'occupation de la Lettonie', 26),
        // prettier-ignore
        p('Q282196', 'Trois Frères', 'monument', ['monuments', 'history', 'photo'], 56.95033, 24.10428, 2, 'Les Trois Frères (Trīs brāļi en letton) sont trois immeubles de Riga, en Lettonie. Il s\'agit du complexe d\'habitation le plus ancien de la ville.', 'TrzechBraci.jpg', 'Trois Frères (Riga)', 21),
        // prettier-ignore
        p('Q1550015', 'Cathédrale de la Nativité de Riga', 'church', ['monuments', 'history'], 56.95391, 24.11554, 2, 'La cathédrale de la Nativité (en letton : Rīgas Kristus Piedzimšanas pareizticīgo katedrāle) à Riga en Lettonie est la cathédrale orthodoxe du diocèse (ou éparchie). Elle est vouée à la Nativité du Seigneur. Elle se trouve au bord du parc de l\'Esplanade.', 'Catedral de la Natividad de Cristo, Riga, Letonia, 2012-08-07, DD 03.JPG', 'Cathédrale de la Nativité de Riga', 20),
        // prettier-ignore
        p('Q190670', 'Marché central de Riga', 'market', ['markets', 'localFood'], 56.94371, 24.1149, 2, 'Le marché central de Riga (en letton : Rīgas Centrāltirgus) est situé à Riga en Lettonie.', 'Riga Central Market Hall.jpg', 'Marché central de Riga', 19),
        // prettier-ignore
        p('Q317508', 'Pont Vanšu', 'monument', ['monuments', 'history', 'photo'], 56.95111, 24.09528, 2, 'Le pont Vanšu (en letton : Vanšu tilts) anciennement pont Gorki (en letton : Gorkija tilts) est un pont qui traverse la rivière Daugava à Riga, capitale de la Lettonie.', 'Рига (Латвия) Вантовый мост - panoramio (2).jpg', 'Pont Vanšu (Rīga)', 18),
        // prettier-ignore
        p('Q186097', 'Tour Poudrière de Riga', 'monument', ['monuments', 'history', 'photo'], 56.95125, 24.10867, 2, 'La Tour Poudrière (en letton : Pulvertornis) de Riga, en Lettonie, est située dans le centre historique de la ville. Elle faisait à l\'origine partie du système défensif de la ville.', 'Torre del Polvorín, Riga, Letonia, 2012-08-07, DD 01.JPG', 'Tour Poudrière de Riga', 18),
        // prettier-ignore
        p('Q1846214', 'Synagogue de Riga', 'church', ['monuments', 'history'], 56.94583, 24.11056, 2, 'La synagogue de Riga ou synagogue Peitav (en letton: Peitavas iela), située 6-8 rue Peitavas à Riga, en Lettonie, est la seule synagogue de Riga ayant échappé à la destruction pendant les périodes d\'occupation nazie puis soviétiques.', '5-Riga Syna-DSC04895.JPG', 'Synagogue de Riga', 17),
        // prettier-ignore
        p('Q2533242', 'Maison du Chat', 'monument', ['monuments', 'history', 'photo'], 56.95018, 24.10885, 2, 'La maison du Chat (en letton : Kaķu nams) est un immeuble réalisé à Riga en Lettonie en 1909 par l\'architecte Friedrich Scheffel comprenant des éléments du style Art nouveau.', 'Building in Riga 4.JPG', 'Maison du Chat', 14),
        // prettier-ignore
        p('Q2568547', 'Église Saint-Jean de Riga', 'church', ['monuments', 'history'], 56.94752, 24.11081, 2, 'L\'église Saint-Jean (en letton : Svētā Jāņa baznīca; en allemand : Johanneskirche) est une église évangélique-luthérienne de Riga, capitale de la Lettonie.', 'St John\'s, Riga.jpg', 'Église Saint-Jean de Riga', 14),
        // prettier-ignore
        p('Q2564167', 'Cimetière boisé de Riga', 'monument', ['monuments', 'history', 'photo'], 56.98722, 24.14944, 2, 'Le cimetière boisé de Riga (en letton : Rīgas Meža kapi) est un cimetière boisé au nord de Riga, capitale de Lettonie. Il se situe entre les voisinages de Mežaparks et Čiekurkalns. Son territoire est divisé en deux sections et mesure 85 hectares.', 'J. Chakstes piemineklis.JPG', 'Cimetière boisé de Riga', 13),
        // prettier-ignore
        p('Q1954623', 'Musée des arts étrangers', 'museum', ['museums', 'art'], 56.94995, 24.10509, 2, 'Le musée de la bourse de Riga (en letton : Mākslas muzejs Rīgas Birža, en anglais : Art Museum Riga Bourse) abrite les collections d\'art étranger. Entre 1920 (date de son ouverture) jusqu\'en 2011, il est situé dans l\'aile sud du château de Riga.', 'Rīgas birža.jpg', 'Musée des arts étrangers', 13),
        // prettier-ignore
        p('Q4394568', 'Théâtre russe de Riga', 'monument', ['localCulture', 'monuments'], 56.94895, 24.10966, 2, 'Le théâtre russe de Riga ou théâtre russe Michael Tchekhov (en letton : Mihaila Čehova Rīgas Krievu teātris) est un théâtre à Riga en Lettonie.', 'Russisches Theater in Riga 2018.jpg', 'Théâtre russe de Riga', 13),
        // prettier-ignore
        p('Q458599', 'Palais de la Culture et de la Science', 'monument', ['monuments', 'history', 'photo'], 56.94306, 24.12194, 2, 'Le Palais de la Culture et de la Science est un gratte-ciel de 107,6 mètres édifié à Riga entre 1951 et 1958 qui abrite l\'Académie des sciences de Lettonie.', 'Вид на академию - panoramio.jpg', 'Palais de la Culture et de la Science (Riga)', 12),
        // prettier-ignore
        p('Q1854781', 'Jardin de Wöhrmann', 'park', ['nature', 'family'], 56.95172, 24.11859, 2, 'Le jardin de Wöhrmann (en letton : Vērmanes dārzs, en allemand : Wöhrmanns Garten ou Wöhrmmanscher Park) est le jardin public le plus ancien de Riga en Lettonie. Le jardin est délimité par les rues Tērbatas, Elizabetes, Krišjāņa Barona et Merķeļa.', 'Vērmanes dārzs ziemā, skats no augšas.jpg', 'Jardin de Wöhrmann', 11),
        // prettier-ignore
        p('Q2041341', 'Pont de pierre', 'monument', ['monuments', 'history', 'photo'], 56.94472, 24.10139, 2, 'Le pont de pierre (en letton : Akmens tilts) est un pont qui traverse le fleuve Daugava à Riga, capitale de la Lettonie.', 'Riga akmens tilts stone bridge.jpg', 'Pont de pierre (Riga)', 11),
        // prettier-ignore
        p('Q2041385', 'Pont ferroviaire de Riga', 'monument', ['monuments', 'history', 'photo'], 56.94222, 24.10667, 2, 'Le pont ferroviaire (en letton : Dzelzceļa tilts) est un pont qui traverse la rivière Daugava à Riga, capitale de la Lettonie.', 'Riga-Blick von Petrikirche03.jpg', 'Pont ferroviaire de Riga', 10),
        // prettier-ignore
        p('Q2917011', 'Jardin botanique de l\'Université de Lettonie', 'park', ['nature', 'family'], 56.95118, 24.05989, 2, 'Le Jardin botanique de l\'Université de Lettonie (letton : Latvijas Universitātes botāniskais dārzs) est un jardin botanique établi au sein de l\'Université de Lettonie. Il est situé sur la rive gauche de la Daugava à Riga en Lettonie.', 'Botāniskais dārzs - panoramio.jpg', 'Jardin botanique de l\'Université de Lettonie', 9),
        // prettier-ignore
        p('Q4306301', 'Musée de l\'histoire ferroviaire letton', 'museum', ['museums', 'history'], 56.9409, 24.0945, 2, 'Le musée de l\'histoire du chemin de fer letton (letton : Latvijas dzelzceļa vēstures muzejs) est une institution se trouvant à Riga des chemins de fer lettons.', 'Rail Museum, Riga, Latvia.jpg', 'Musée de l\'histoire ferroviaire letton', 9),
        // prettier-ignore
        p('Q4345252', 'Parc de la Victoire', 'park', ['nature', 'family'], 56.93944, 24.08528, 2, 'Le Parc de la Victoire (en letton : Uzvaras parks) est un parc de Riga, capitale de la Lettonie. Il se trouve sur la rive gauche du fleuve Daugava, le long du boulevard Aleksandra Grīna bulvāris dans le voisinage d\'Āgenskalns.', 'Pavasaris uzvaras parka - panoramio.jpg', 'Parc de la Victoire (Riga)', 8),
        // prettier-ignore
        p('Q4345233', 'Parc Kronvald', 'park', ['nature', 'family'], 56.95694, 24.105, 2, 'Le parc Kronvald (letton : Kronvalda parks) est un parc public du centre de Riga en Lettonie.', 'Centrs, Centra rajons, Rīga, Latvia - panoramio (199).jpg', 'Parc Kronvald', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('vilnius');
    return {
      city: {
        key: 'vilnius',
        name: 'Vilnius',
        aliases: ['vilnius'],
        center: { latitude: 54.683, longitude: 25.267 },
        heart: { latitude: 54.68583, longitude: 25.28778 },
        timezone: 'Europe/Vilnius',
      },
      places: [
        // prettier-ignore
        p('Q1281237', 'Cathédrale de Vilnius', 'church', ['monuments', 'history'], 54.68583, 25.28778, 3, 'La cathédrale de Vilnius (lituanien : Vilniaus katedra) ou basilique archicathédrale Saint-Stanislas-et-Saint-Ladislas de Vilnius (Vilniaus Šv. Stanislovo ir Šv.', 'Vilnius, la Cathédrale (1).JPG', 'Cathédrale de Vilnius', 34),
        // prettier-ignore
        p('Q1497616', 'Tour de Ghédimin', 'monument', ['monuments', 'history', 'photo'], 54.68667, 25.29083, 3, 'La tour de Ghédimin, ou de Gediminas, est la seule partie restante du château de Vilnius, en Lituanie. Elle est située sur la colline du même nom, ou colline du château.', 'Vilnius Gediminas tower.jpg', 'Tour de Ghédimin', 31),
        // prettier-ignore
        p('Q937212', 'Porte de l\'Aurore', 'monument', ['monuments', 'history', 'photo'], 54.67389, 25.2889, 2, 'La porte de l\'Aurore (en lituanien : Aušros vartai, en polonais : Ostra Brama, soit la Porte aigüe ou étroite) est un lieu de pèlerinage catholique situé dans le centre historique de Vilnius.', 'Ausros vartai.jpg', 'Porte de l\'Aurore', 27),
        // prettier-ignore
        p('Q1577652', 'Palais présidentiel de Vilnius', 'monument', ['monuments', 'history', 'photo'], 54.683, 25.286, 2, 'Le palais présidentiel (lituanien : Prezidentūra), situé dans la vieille ville de Vilnius, est la résidence officielle du président de la Lituanie.', 'President Palace courtyard (7932238026).jpg', 'Palais présidentiel de Vilnius', 25),
        // prettier-ignore
        p('Q937290', 'Église Sainte-Anne de Vilnius', 'church', ['monuments', 'history'], 54.68318, 25.29328, 2, 'L\'église Sainte-Anne est une église catholique, située dans la vieille ville de Vilnius, rue Mairono. De style gothique tardif, elle constitue l\'un des monuments les plus représentatifs du centre historique.', 'St. Anne\'s Church Exterior 1, Vilnius, Lithuania - Diliff.jpg', 'Église Sainte-Anne de Vilnius', 25),
        // prettier-ignore
        p('Q1407353', 'Tour de Vilnius', 'monument', ['monuments', 'history', 'photo'], 54.68711, 25.21461, 2, 'La tour de télévision de Vilnius (en lituanien : Vilniaus televizijos bokštas) est une tour de radiodiffusion haute de 326,5 m, située à Vilnius, la capitale de la Lituanie.', 'Lazdynai - panoramio.jpg', 'Tour de Vilnius', 21),
        // prettier-ignore
        p('Q1790447', 'Musée national de Lituanie', 'museum', ['museums', 'history'], 54.68722, 25.28917, 2, 'Le musée national de Lituanie (lituanien : Lietuvos nacionalinis muziejus), créé en 1952, est un musée historique parrainé par l\'État lituanien qui comprend plusieurs structures importantes ainsi qu’une vaste collection de documents écrits et d\'artéfacts.', null, 'Musée national de Lituanie', 20),
        // prettier-ignore
        p('Q83238', 'Trois Croix', 'monument', ['monuments', 'history', 'photo'], 54.68674, 25.29755, 2, 'Les Trois Croix sont un monument de Vilnius, situé en haut du mont des Trois Croix, sur la rive droite de la Vilnia.', 'The Hill of Three Crosses, Vilnius (55176284797).jpg', 'Trois Croix', 20),
        // prettier-ignore
        p('Q2657645', 'Pont Mindaugas', 'monument', ['monuments', 'history', 'photo'], 54.68889, 25.28833, 2, 'Le pont Mindaugas (en lituanien : Mindaugo tiltas) est un pont routier en arc qui franchit le Néris, et relie la seniūnija de Žirmūnai à la vieille ville de Vilnius, la capitale de la Lituanie.', 'Mindaugo tiltas by Augustas Didzgalvis.jpg', 'Pont Mindaugas', 17),
        // prettier-ignore
        p('Q1736161', 'Cathédrale orthodoxe de l\'Assomption de Vilnius', 'church', ['monuments', 'history'], 54.681, 25.292, 2, 'La cathédrale de l\'Assomption (Кафедральный собор во имя Успения Пречистой Божией Матери) est la cathédrale orthodoxe de Vilnius.', 'Vilnius HMG Orthodox church.jpg', 'Cathédrale orthodoxe de l\'Assomption de Vilnius', 16),
        // prettier-ignore
        p('Q2029084', 'Pont Vert', 'monument', ['monuments', 'history', 'photo'], 54.69139, 25.28, 2, 'Le Pont Vert de Vilnius (en lituanien Vilniaus žaliasis tiltas) est un Pont-routier traversant le Néris, dans le centre de la capitale lituanienne Vilnius. Il a été construit en 1952 pour relier le Quartier de Šnipiškės avec le centre de Vilnius.', 'Zalias tiltas by Augustas Didzgalvis.jpg', 'Pont Vert (Vilnius)', 16),
        // prettier-ignore
        p('Q1076328', 'Synagogue chorale de Vilnius', 'church', ['monuments', 'history'], 54.67611, 25.28139, 2, 'La synagogue chorale de Vilnius (en lituanien: Vilniaus choralinė sinagoga et en polonais: Synagoga Chóralna w Wilnie), également connue sous le nom de synagogue Tohorat Hakodesh (Purification du sacré) est une synagogue située à Vilnius en Lituanie.', 'Vilniaus sinagoga.jpg', 'Synagogue chorale de Vilnius', 16),
        // prettier-ignore
        p('Q323860', 'Musée des occupations et des luttes pour la liberté', 'museum', ['museums', 'history'], 54.68806, 25.27111, 2, 'Le Musée des occupations et des luttes pour la liberté (Lituanien : Okupacijų ir laisvės kovų muziejus) à Vilnius, est consacré à la présentation d\'objets et de documents datant des 50 années d\'occupation soviétique de la Lituanie.', 'Okupacijų ir laisvės kovų muziejaus logo.svg', 'Musée des occupations et des luttes pour la liberté', 15),
        // prettier-ignore
        p('Q1988894', 'Rue Pilies', 'neighborhood', ['photo', 'shopping'], 54.68472, 25.28944, 2, 'La rue Pilies (littéralement « rue du château » ; en lituanien : Pilies gatvė) est l\'une des rues principales de la vieille ville de Vilnius, capitale de la Lituanie. C\'est une rue assez courte, qui va de la place de la Cathédrale à la place de la Mairie.', '“OPEN” (53814353900).jpg', 'Rue Pilies', 15),
        // prettier-ignore
        p('Q5915642', 'Maison des Signataires', 'museum', ['museums', 'history'], 54.68222, 25.28944, 2, 'La maison des Signataires (en lituanien : Signatarų namai, anciennement connue sous le nom de Maison de Sztral) est un monument historique lituanien situé rue Pilies, dans le centre historique de Vilnius, en Lituanie.', 'House of Signatories.jpg', 'Maison des Signataires', 14),
        // prettier-ignore
        p('Q1539380', 'Église Saint-Casimir de Vilnius', 'church', ['monuments', 'history'], 54.67765, 25.28854, 2, 'L’église Saint-Casimir est un édifice religieux catholique qui est la plus ancienne église baroque de Vilnius (Lituanie).', 'Church of St. Casimir in Vilnius (Wilno).JPG', 'Église Saint-Casimir de Vilnius', 14),
        // prettier-ignore
        p('Q3581823', 'Église Saint-Ignace de Loyola', 'church', ['monuments', 'history'], 54.6827, 25.28215, 2, 'L\'église Saint-Ignace de Loyola est un édifice religieux catholique sis dans la vieille ville de Vilnius, en Lituanie.', 'Church of St Ignatius in Vilnius2.jpg', 'Église Saint-Ignace de Loyola (Vilnius)', 14),
        // prettier-ignore
        p('Q1457300', 'Cimetière d\'Antakalnis', 'monument', ['monuments', 'history', 'photo'], 54.69861, 25.32333, 2, 'Le cimetière d\'Antakalnis (en Lituanien : Antakalnio kapinės) est un cimetière boisé situé dans le seniūnija d\'Antakalnis à Vilnius. Son territoire mesure 15,60 hectares.', 'Cimetière d\'Antakalnis (7).JPG', 'Cimetière d\'Antakalnis', 13),
        // prettier-ignore
        p('Q3013998', 'Musée Juif Gaon de Vilnius', 'museum', ['museums', 'history'], 54.67389, 25.27833, 2, 'Le musée juif d\'État Gaon de Vilnius, en lituanien Valstybinis Vilniaus Gaono Žydų Muziejus (VVGŽM), en yiddish דער ווילנער גאון מלוכהשער יידישער מוזיי) est une institution consacrée à la culture et aux traditions des Juifs lituaniens (Yiddish Litwaks).', 'Žydų muziejus logo.svg', 'Musée Juif Gaon de Vilnius', 11),
        // prettier-ignore
        p('Q3504070', 'Palais Slushko', 'monument', ['monuments', 'history', 'photo'], 54.69111, 25.29722, 2, 'Le Palais Slushko (en lituanien : Sluškų rūmai, en polonais : Pałac Słuszków) à Vilnius, en Lituanie, est un palais baroque situé sur la rive gauche de la rivière Neris dans l\'ancienne banlieue d\'Antakalnis.', 'Slushko Palace.jpg', 'Palais Slushko', 10),
        // prettier-ignore
        p('Q2428485', 'Palais Vileišis', 'monument', ['monuments', 'history', 'photo'], 54.69516, 25.30544, 2, 'Le palais de Vileišis est édifice néo-baroque de Vilnius, en Lituanie, construit pour Petras Vileišis. Vileišis était un éminent ingénieur lituanien, militant politique, éditeur et philanthrope qui a commandé le palais en 1904 et supervisé sa construction.', 'Vileishis Palace1.jpg', 'Palais Vileišis', 9),
        // prettier-ignore
        p('Q12670672', 'Palais Raduškevičius', 'monument', ['monuments', 'history', 'photo'], 54.6925, 25.2814, 2, 'Le palais Raduškevičius est un bâtiment à Vilnius, en Lituanie. C\'est actuellement le siège de l\'Union des architectes lituaniens.', 'Raduszkiewicz House in Vilnius2.jpg', 'Palais Raduškevičius', 8),
        // prettier-ignore
        p('Q15123440', 'Palais Tiškevičiai', 'monument', ['monuments', 'history', 'photo'], 54.6797, 25.2783, 2, 'Le palais Tiškevičiai est un ancien palais de la vieille ville de Vilnius, près de l\'intersection des rues Trakų et Pylimo.', 'Vilnius streets 34.JPG', 'Palais Tiškevičiai', 8),
        // prettier-ignore
        p('Q3113788', 'Palais Sapieha', 'monument', ['monuments', 'history', 'photo'], 54.69861, 25.31389, 2, 'Le palais Sapieha est un palais baroque situé dans le quartier d\'Antokol (ou Antakalnis en lituanien) de Vilnius. C\'est le seul des nombreux palais de la famille princière des Sapieha qui subsistent encore à Vilnius.', 'Main façade of the Sapiegos Palace in Antakalnis eldership in Vilnius, Lithuania in 2024.jpg', 'Palais Sapieha (Vilnius)', 7),
        // prettier-ignore
        p('Q5415359', 'Palais Bžostovskiai', 'monument', ['monuments', 'history', 'photo'], 54.6817, 25.2861, 2, 'Le palais Brzostowski est un bâtiment de la vieille ville de Vilnius. En 1667, le bâtiment fut acheté par Cyprian Paweł Brzostowski, Voïvode de Trakai.', 'BrzostowskiPalace.jpg', 'Palais Bžostovskiai', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('reykjavik');
    return {
      city: {
        key: 'reykjavik',
        name: 'Reykjavik',
        aliases: ['reykjavik'],
        center: { latitude: 64.1475, longitude: -21.935 },
        timezone: 'Atlantic/Reykjavik',
      },
      places: [
        // prettier-ignore
        p('Q271466', 'Hallgrímskirkja', 'church', ['monuments', 'history'], 64.14183, -21.92679, 3, 'La Hallgrímskirkja est une église luthérienne (Église évangélique-luthérienne d\'Islande) située dans le sud-est du centre-ville de Reykjavik, en Islande.', 'Hallgrímskirkja (16282067598).jpg', 'Hallgrímskirkja', 41),
        // prettier-ignore
        p('Q177174', 'Musée phallologique islandais', 'museum', ['museums', 'history'], 64.14862, -21.93583, 3, 'Le musée phallologique islandais (en islandais : Hið íslenzka reðasafn ; en anglais : The Icelandic Phallological Museum) est un musée privé d\'Islande situé à Reykjavik, la capitale du pays.', 'Icelandic Phallological Museum, Reykjavík.JPG', 'Musée phallologique islandais', 40),
        // prettier-ignore
        p('Q945753', 'Tjörnin', 'monument', ['monuments', 'history', 'photo'], 64.1438, -21.9423, 3, 'Le Tjörnin, toponyme islandais signifiant littéralement en français « l\'étang », est un petit lac urbain d\'Islande situé au milieu de la capitale Reykjavik. On trouve sur sa rive la mairie ainsi que le Musée national des Arts (Listasafn Íslands).', 'Tjörnin, Reykjavik.jpg', 'Tjörnin', 33),
        // prettier-ignore
        p('Q116492', 'Viðey', 'park', ['nature', 'family'], 64.16609, -21.85378, 2, 'Viðey est une petite île côtière d\'Islande située à quelques centaines de mètres au nord-est du centre-ville de la capitale Reykjavik dont elle dépend administrativement.', 'Videy 085.jpg', 'Viðey', 27),
        // prettier-ignore
        p('Q626963', 'Musée national d\'Islande', 'museum', ['museums', 'history'], 64.1419, -21.94811, 2, 'Le musée national d\'Islande (en islandais : Þjóðminjasafn Íslands) est un musée situé à Reykjavik qui retrace l\'histoire du pays depuis les colonies de Vikings.', 'Nationalmuseum 20120919 2.jpg', 'Musée national d\'Islande', 24),
        // prettier-ignore
        p('Q116484', 'Tour Imagine Peace', 'monument', ['monuments', 'history', 'photo'], 64.16324, -21.85947, 2, 'La tour Imagine Peace, en islandais Friðarsúlan et en anglais Imagine Peace Tower, est un monument inauguré en 2007 sur l\'île de Viðey à Reykjavik (Islande) par Yoko Ono en hommage à son mari John Lennon.', 'Imagine Peace Tower 19.jpg', 'Tour Imagine Peace', 22),
        // prettier-ignore
        p('Q1783706', 'Harpa', 'monument', ['localCulture', 'monuments'], 64.15028, -21.9325, 2, 'Harpa est une salle de concert et un centre des congrès situé à Reykjavik, capitale de l\'Islande. Le concert inaugural a eu lieu le 4 mai 2011.', '*Das Opern- und Konzerthaus in Reykjavik. 04.jpg', 'Harpa (Reykjavik)', 21),
        // prettier-ignore
        p('Q1067075', 'Höfði', 'monument', ['monuments', 'history', 'photo'], 64.14653, -21.90637, 2, 'Höfði est une maison située à Reykjavik, en Islande, construite en 1909 et surtout connue pour avoir accueilli le sommet de Reykjavik en 1986 entre le président américain Ronald Reagan et le secrétaire général soviétique Mikhaïl Gorbatchev.', 'Höfði.jpg', 'Höfði', 21),
        // prettier-ignore
        p('Q794242', 'Cathédrale-basilique du Christ-Roi de Reykjavik', 'church', ['monuments', 'history'], 64.1475, -21.94833, 2, 'La cathédrale-basilique du Christ-Roi de Reykjavik (Basilika Krists konungs en islandais), appelée couramment « église de Landakot » (Landakotskirkja en islandais), est l’unique cathédrale catholique islandaise siège du diocèse catholique.', 'Landakotskirkja - panoramio (3).jpg', 'Cathédrale-basilique du Christ-Roi de Reykjavik', 20),
        // prettier-ignore
        p('Q1367886', 'Perlan', 'viewpoint', ['viewpoints', 'photo'], 64.12917, -21.91917, 2, 'Le Perlan, toponyme islandais signifiant littéralement en français « la perle », est un bâtiment d\'Islande situé à Reykjavik, la capitale du pays, sur la colline d\'Öskjuhlíð. Il mesure 25,7 m de haut.', 'View From Perlan Viewing Deck.jpg', 'Perlan', 20),
        // prettier-ignore
        p('Q1270853', 'Cathédrale luthérienne de Reykjavik', 'church', ['monuments', 'history'], 64.14664, -21.9394, 2, 'La cathédrale luthérienne de Reykjavik (ou simplement cathédrale de Reykjavik, en islandais : Dómkirkjan í Reykjavík), est l’unique cathédrale luthérienne islandaise siège de l\'Église d\'Islande.', 'Domkirkjan-Reykjavík-Iceland-20030526.jpg', 'Cathédrale luthérienne de Reykjavik', 16),
        // prettier-ignore
        p('Q3358410', 'Musée d\'Art de Reykjavik', 'museum', ['museums', 'art'], 64.149, -21.9406, 2, 'Le musée d\'art de Reykjavik (en islandais : Listasafn Reykjavíkur) est le plus grand musée des arts visuels créé en 1973, situé à Reykjavik, capitale de l\'Islande. Il s\'agit du plus grand musée du pays.', 'ListasafnReykjavikur.JPG', 'Musée d\'Art de Reykjavik', 14),
        // prettier-ignore
        p('Q894659', 'Jardin botanique de Reykjavik', 'park', ['nature', 'family'], 64.14083, -21.86944, 2, 'Le jardin botanique de Reykjavik (latin : Hortus Botanicus Reykjavikensis, islandais : Grasagarður Reykjavíkur) est un jardin botanique situé dans le quartier de Laugardalur à Reykjavik, en Islande.', 'Grasagarður Reykjavíkur pond.jpg', 'Jardin botanique de Reykjavik', 12),
        // prettier-ignore
        p('Q1636222', 'Kópavogskirkja', 'church', ['monuments', 'history'], 64.11222, -21.91333, 2, 'Kópavogskirkja est une église islandaise située dans la ville de Kópavogur. C\'est la plus ancienne église de la ville et l\'un de ses principaux monuments. Bâtie sur la colline de Borgarholt, elle surplombe Kópavogur, Reykjavik et la région environnante.', 'Kópavogur 09.jpg', 'Kópavogskirkja', 12),
        // prettier-ignore
        p('Q3481984', 'Musée de la ferme d\'Árbær', 'museum', ['museums', 'history'], 64.118, -21.818, 2, 'Le musée de la ferme d\'Árbær, en islandais Árbæjarsafn, est un musée en plein air d\'Islande situé à Reykjavik.', 'IMG bathhouse2.JPG', 'Musée de la ferme d\'Árbær', 10),
        // prettier-ignore
        p('Q1141052', 'Le Voyageur du Soleil', 'monument', ['monuments', 'history', 'photo'], 64.1476, -21.92231, 2, 'Le Voyageur du Soleil, en islandais : Sólfar, est une sculpture située à Reykjavik, sur le bord de l\'ancien port de la ville. Elle est réalisée en 1990 par Jón Gunnar Árnason.', 'Rocks on the coast in Reykjavík.JPG', 'Le Voyageur du Soleil', 45),
        // prettier-ignore
        p('Q356308', 'Musée d\'Art vivant', 'museum', ['museums', 'art'], 64.1456, -21.9195, 2, 'Le musée d\'art vivant (en islandais : Nýlistasafnið, abrégé en Nýló, en anglais : Living Art Museum, abrégé en LAM) est un musée d\'art contemporain situé à Reykjavik en Islande. Il a été fondé en 1978.', 'Nýló - pink.jpg', 'Musée d\'Art vivant', 9),
        // prettier-ignore
        p('Q783980', 'Austurvöllur', 'monument', ['monuments', 'history', 'photo'], 64.14718, -21.93983, 2, 'L\'Austurvöllur, odonyme islandais signifiant littéralement en français « la place de l\'Est », est la principale place d\'Islande, située dans le centre de Reykjavik, entre le port au nord et le Tjörnin au sud.', 'Austurvöllur 2023.jpg', 'Austurvöllur', 8),
        // prettier-ignore
        p('Q151294', 'Laugavegur', 'neighborhood', ['photo', 'shopping'], 64.14531, -21.9272, 2, 'La Laugavegur (ˈlœiːɣaˌvɛːɣʏr̥), odonyme islandais signifiant littéralement en français « la route des sources chaudes », est la principale artère commerciale du centre-ville de Reykjavik, en Islande, et l\'une des plus anciennes rues commerçantes de la ville.', 'Laugavegur, Reykjavik.jpg', 'Laugavegur (rue)', 8),
        // prettier-ignore
        p('Q7319496', 'Reykjavík 871±2', 'museum', ['museums', 'history'], 64.14749, -21.94268, 2, 'Reykjavík 871±2 est une exposition d\'Islande située à Reykjavik. Intégrée au musée de la ferme d\'Árbær situé à l\'extérieur du centre-ville, elle présente des éléments archéologiques datant de l\'époque viking.', 'Reykjavik 871 Grabungsgelände 1.jpg', 'Reykjavík 871±2', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bergen');
    return {
      city: {
        key: 'bergen',
        name: 'Bergen',
        aliases: ['bergen'],
        center: { latitude: 60.3826, longitude: 5.3446 },
        heart: { latitude: 60.3975, longitude: 5.32333 },
        timezone: 'Europe/Oslo',
      },
      places: [
        // prettier-ignore
        p('Q153430', 'Bryggen', 'neighborhood', ['photo', 'shopping'], 60.3975, 5.32333, 3, 'Bryggen est le nom d\'un quartier de la ville de Bergen en Norvège, quartier situé sur un quai (brygge signifie embarcadère, quai en norvégien).', 'Bryggen (6-2007).jpg', 'Bryggen', 45),
        // prettier-ignore
        p('Q257558', 'Stavkirke de Fantoft', 'church', ['monuments', 'history'], 60.33917, 5.35333, 2, 'La stavkirke de Fantoft (norvégien : Fantoft stavkirke) est une église en bois debout située à Fantoft, Bergen, Norvège. Le mot stavkirke vient du norvégien « stav » pour pieu et « kirke » pour église.', 'Fantoft stavkyrkje A.jpeg', 'Stavkirke de Fantoft', 24),
        // prettier-ignore
        p('Q819531', 'Cathédrale de Bergen', 'church', ['monuments', 'history'], 60.39386, 5.33047, 2, 'La cathédrale de Bergen (en norvégien : Domkirken i Bergen ou Bergen domkirke) se trouve en Norvège. Elle a été construite en pierre en 1150. Elle fait 60,5 mètres de long sur 20,5 de large. Son clocher culmine à 13,5 mètres.', 'Catedral, Bergen, Noruega, 2019-09-08, DD 50.jpg', 'Cathédrale de Bergen', 21),
        // prettier-ignore
        p('Q1420616', 'Fløyen', 'viewpoint', ['viewpoints', 'photo'], 60.3985, 5.34473, 2, 'Fløyen ou Fløyfjellet (à l\'origine Fløien) est la plus visitée des sept montagnes (de syv fjell en norvégien) qui entourent Bergen.', 'Fløyen.jpg', 'Fløyen', 21),
        // prettier-ignore
        p('Q301787', 'Musée de Bergen', 'museum', ['museums', 'history'], 60.38762, 5.32158, 2, 'Le musée de Bergen, du nom complet musée de l\'université de Bergen (en danois : Universitetsmuseet i Bergen, jadis nommé Bergen Museum) est le musée de l\'université de Bergen, situé à Bergen, en Norvège.', 'Insigne musei Bergense.png', 'Musée de Bergen', 17),
        // prettier-ignore
        p('Q2722290', 'Gamlehaugen', 'monument', ['monuments', 'history', 'photo'], 60.34285, 5.33643, 2, 'Gamlehaugen est la résidence de la famille royale norvégienne lorsque celle-ci séjourne à Bergen. Le bâtiment fut construit en 1900 pour le premier ministre Christian Michelsen avant de devenir propriété d\'État, résidence royale et musée en 1925.', 'Gamlehaugen in Bergen.jpg', 'Gamlehaugen', 15),
        // prettier-ignore
        p('Q386192', 'Ulriken', 'viewpoint', ['viewpoints', 'photo'], 60.37762, 5.38696, 2, 'Ulriken (642 mètres d\'altitude) est la plus haute des sept montagnes (de syv fjell en norvégien) entourant la ville de Bergen. Elle fait partie du massif de Byfjellene et est reliée à Rundemanen par Vidden, « le plateau ».', 'Ulriken.jpg', 'Ulriken', 15),
        // prettier-ignore
        p('Q583428', 'Forteresse de Bergenhus', 'monument', ['monuments', 'history', 'photo'], 60.40059, 5.31768, 2, 'La forteresse de Bergenhus, cœur historique de la kommune de Bergen, a donné son nom au bydel de Bergenhus: la maison de Bergen, le centre-ville historique.', 'Bergenhus.2.JPG', 'Forteresse de Bergenhus', 13),
        // prettier-ignore
        p('Q571683', 'Mariakirken', 'church', ['monuments', 'history'], 60.39889, 5.32361, 2, 'L\'église Sainte-Marie (Mariakirken) est une église à deux clochers de Bergen, en Norvège.', 'Maria.bg - 1.jpg', 'Mariakirken', 13),
        // prettier-ignore
        p('Q1777601', 'Lille Lungegårdsvannet', 'monument', ['monuments', 'history', 'photo'], 60.39028, 5.32833, 2, 'Lille Lungegårdsvannet («petit lac de la ferme de Lunge» en norvégien) est un lac situé dans le centre-ville de Bergen (Norvège). Il tire son nom du danois Vincens Lunge, qui y possédait un domaine.', 'Lille Lungegårdsvannet-improved.jpg', 'Lille Lungegårdsvannet', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('gothenburg');
    return {
      city: {
        key: 'gothenburg',
        name: 'Göteborg',
        aliases: ['goteborg', 'gothenburg'],
        center: { latitude: 57.7, longitude: 11.9333 },
        timezone: 'Europe/Stockholm',
      },
      places: [
        // prettier-ignore
        p('Q1413270', 'Liseberg', 'themePark', ['funParks', 'family'], 57.69562, 11.99261, 2, 'Liseberg est un parc d\'attractions situé à Göteborg en Suède. Il a été créé en 1923 et est actuellement le plus grand parc d\'attractions scandinave, attirant environ trois millions de visiteurs par an.', 'Liseberg Logotyp.svg', 'Liseberg', 29),
        // prettier-ignore
        p('Q1992004', 'Musée des Beaux-Arts de Göteborg', 'museum', ['museums', 'art'], 57.69694, 11.98, 2, 'Le musée des Beaux-Arts de Göteborg (en suédois : Göteborgs konstmuseum) est un musée à Göteborg (Suède). Il possède la plus importante collection d\'art scandinave des années 1880 et 1890 en Suède.', 'Konstmuseet Göteborg.JPG', 'Musée des Beaux-Arts de Göteborg', 22),
        // prettier-ignore
        p('Q1236650', 'Cathédrale de Göteborg', 'church', ['monuments', 'history'], 57.704, 11.965, 2, 'La cathédrale de Göteborg ou cathédrale Gustavi (Göteborgs domkyrka ou Gustavi domkyrka) est un temple de l\'Église de Suède (Église évangélique luthérienne). C\'est l\'église principale du diocèse de Göteborg.', 'Göteborgs domkyrka (december 2025, bild 1).jpg', 'Cathédrale de Göteborg', 16),
        // prettier-ignore
        p('Q378377', 'Musée de la culture mondiale', 'museum', ['museums', 'history'], 57.69472, 11.98917, 2, 'Le Musée des Cultures du Monde (Världskulturmuseet) est situé à Göteborg (Suède), à proximité de l\'Universeum et du parc Liseberg. Les architectes sont Cécile Brisac et Edgar Gonzalez.', 'Museum of World Culture Göteborg entrance.jpeg', 'Musée de la culture mondiale', 14),
        // prettier-ignore
        p('Q1481707', 'Fort de Nya Elfsborg', 'monument', ['monuments', 'history', 'photo'], 57.685, 11.83889, 2, 'Le Fort de Nya Elfsborg (en suédois Nya Älvsborgs fästning) est un fort bastionné établi sur un îlot de l\'estuaire du Göta älv. Il a été construit au XVIIe siècle pour la défense du port de Göteborg. En été, il est relié au centre de Göteborg par bateaux.', 'Älvsborgs fästning.jpg', 'Fort de Nya Elfsborg', 13),
        // prettier-ignore
        p('Q956772', 'Jardin botanique de Göteborg', 'park', ['nature', 'family'], 57.6808, 11.9546, 2, 'Le jardin botanique de Göteborg (en suédois Göteborgs botaniska trädgård) est le plus grand jardin botanique de Suède. D\'une superficie aménagée de 20 hectares environ, il présente quelque 16 000 espèces de végétaux différents.', 'Goeteborg botanisk traedgaorden.jpg', 'Jardin botanique de Göteborg', 13),
        // prettier-ignore
        p('Q2915211', 'Synagogue de Göteborg', 'church', ['monuments', 'history'], 57.70556, 11.9725, 2, 'La synagogue de Göteborg à Stora Nygatan, près de Drottningtorget, fut construite en 1855 selon les plans de l\'architecte allemand August Krüger. La synagogue dispose de 300 places assises.', 'Synagoga synagogue Goteborg Göteborg.JPG', 'Synagogue de Göteborg', 13),
        // prettier-ignore
        p('Q254996', 'Pont d\'Älvsborg', 'monument', ['monuments', 'history', 'photo'], 57.69083, 11.90139, 2, 'Le pont d\'Älvsborg (en suédois : Älvsborgsbron) est un pont suspendu près de l\'estuaire du Göta älv, dans le port de Göteborg, en Suède.', 'Älvsborgsbron.jpg', 'Pont d\'Älvsborg', 12),
        // prettier-ignore
        p('Q3288744', 'Grand Théâtre de Göteborg', 'monument', ['localCulture', 'monuments'], 57.7026, 11.9708, 2, 'Le Grand Théâtre de Göteborg, Stora Teatern, d\'abord Nya Theatern, puis Stora Teatern en 1880, plus connu sous le nom de Storan, est un bâtiment de musique et de théâtre situé dans le quartier de Lorensberg à Göteborg, inauguré en 1859.', 'Stora Teatern.jpg', 'Grand Théâtre de Göteborg', 11),
        // prettier-ignore
        p('Q606334', 'Église Oscar Fredrik', 'church', ['monuments', 'history'], 57.69667, 11.9475, 2, 'L\'église Oscar Fredrik est une église située à Göteborg, en Suède. Elle a été conçue par Helgo Zettervall et érigée dans les années 1890.', 'Oscar Fredriks kyrka 1.jpg', 'Église Oscar Fredrik', 10),
        // prettier-ignore
        p('Q2905032', 'Kungsportsavenyn', 'neighborhood', ['photo', 'shopping'], 57.6975, 11.97917, 2, 'Kungsportsavenyn (avenue de la Porte royale) est la rue principale de la ville de Göteborg, plus couramment appelée Avenyn (l\'Avenue).', 'Götaplatsen 01.JPG', 'Kungsportsavenyn', 9),
        // prettier-ignore
        p('Q1538271', 'Haga', 'neighborhood', ['photo', 'shopping'], 57.69853, 11.95634, 2, 'Haga est un quartier de la ville de Göteborg, connu pour ses maisons pittoresques en bois, son atmosphère du XIXe siècle, et ses cafés.', 'Haga Nygata, Göteborg.jpg', 'Haga (Göteborg)', 8),
        // prettier-ignore
        p('Q3107443', 'Musée Röhss', 'museum', ['museums', 'history'], 57.7, 11.97333, 2, 'Le musée Röhss (en suédois : Röhsska museet för konsthantverk och design) à Göteborg en Suède est un musée consacré au design et aux arts appliqués. Il est créé grâce aux donations de Vihelm et August Röhss et ouvre au public en 1916. Il est depuis agrandi.', 'Röhsska museet.jpg', 'Musée Röhss', 8),
        // prettier-ignore
        p('Q3107846', 'Musée municipal de Göteborg', 'museum', ['museums', 'history'], 57.70637, 11.96339, 2, 'Le musée municipal de Göteborg est situé dans une maison du XVIIIe siècle construite à l\'origine pour la Compagnie suédoise des Indes orientales dans le centre-ville de Göteborg (Suède).', 'Stadsmuseet.jpg', 'Musée municipal de Göteborg', 8),
        // prettier-ignore
        p('Q388667', 'Universeum', 'museum', ['museums', 'history'], 57.69554, 11.98952, 2, 'Universeum est un centre sur la science ouvert en 2001 à Göteborg (Suède). L\'architecte est Gert Wingårdh. L\'Universeum est divisé en six sections : Kalejdo ; Explora ; Vattnets Väg ; Akvariehallen ; Regnskogen ; Dödliga Skönheter.', 'Universeum2.JPG', 'Universeum', 8),
        // prettier-ignore
        p('Q1570303', 'Fortin à la couronne', 'monument', ['monuments', 'history', 'photo'], 57.69667, 11.95472, 2, 'Le Fortin à la Couronne (en suédois Skansen Kronan), en haut d\'un rocher du centre de Göteborg, fut érigé pendant la deuxième moitié du XVIIe siècle selon les plans d\'Erik Dahlbergh. Le Fortin à la couronne doit son nom à une couronne dorée qui le surmonte.', 'Goteborg Skansen Kronan 3.jpg', 'Fortin à la couronne', 7),
        // prettier-ignore
        p('Q3141469', 'Trädgårdsföreningen', 'park', ['nature', 'family'], 57.705, 11.97528, 2, 'Le Trädgårdsföreningen (le jardin de la Société d\'Horticulture) est un parc au centre de Göteborg, juste à côté du canal et tout près de Kungsportsavenyn. Au milieu du parc, on trouve de grandes serres, avec des plantes tropicales.', 'Palmhuset.JPG', 'Trädgårdsföreningen', 7),
        // prettier-ignore
        p('Q3293750', 'Maritiman', 'museum', ['museums', 'history'], 57.70861, 11.96, 2, 'Le Maritiman est un musée maritime situé à Göteborg en Suède présentant au public différents navires ainsi qu\'un sous-marin.', 'Göteborgs maritima centrum.jpg', 'Maritiman', 6),
        // prettier-ignore
        p('Q3288521', 'Slottsskogen', 'park', ['nature', 'family'], 57.686, 11.943, 2, 'Slottsskogen (littéralement : « la forêt du château ») est un grand parc forestier au cœur de la ville de Göteborg ouvert tous les jours à toute heure. Dans ce parc est situé le musée d\'histoire naturelle de Göteborg.', 'Slottskogen1.jpg', 'Slottsskogen', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('thessaloniki');
    return {
      city: {
        key: 'thessaloniki',
        name: 'Thessalonique',
        aliases: ['thessalonique', 'thessaloniki'],
        center: { latitude: 40.6333, longitude: 22.95 },
        timezone: 'Europe/Athens',
      },
      places: [
        // prettier-ignore
        p('Q730019', 'Basilique Saint-Dimitri de Thessalonique', 'church', ['monuments', 'history'], 40.63882, 22.94786, 3, 'La basilique Saint-Dimitri de Thessalonique est une église dédiée à saint Dimitri, patron de Thessalonique.', 'Hagios Demetrios, Thessaloniki 01-edit.jpg', 'Basilique Saint-Dimitri de Thessalonique', 35),
        // prettier-ignore
        p('Q550576', 'Tour blanche', 'monument', ['monuments', 'history', 'photo'], 40.62639, 22.94833, 3, 'La Tour blanche est un monument de Thessalonique, situé sur le front de mer et transformé en musée. La tour actuelle remplace une ancienne fortification byzantine déjà citée au XIIe siècle et reconstruite par les Ottomans pour renforcer le fort de la ville.', 'LeukosPurgos .jpg', 'Tour blanche (Thessalonique)', 32),
        // prettier-ignore
        p('Q1568660', 'Église Sainte-Sophie de Thessalonique', 'church', ['monuments', 'history'], 40.63284, 22.94709, 2, 'L\'église Sainte-Sophie (en grec moderne : Ἁγία Σοφία, Ayas Sophia : Sainte Sagesse) est l\'une des plus anciennes églises de Thessalonique.', 'Αγία Σοφία, Θεσσαλονίκη 3859.jpg', 'Église Sainte-Sophie de Thessalonique', 28),
        // prettier-ignore
        p('Q1258082', 'Arc de Galère', 'monument', ['monuments', 'history', 'photo'], 40.63224, 22.95174, 2, 'L\'arc de Galère (en grec moderne : Αψίδα του Γαλέριου), aussi appelé Kamára (Καμάρα), et la Rotonde (Ροτόντα) qui lui était liée, sont un ensemble architectural de Thessalonique datant du IVe siècle.', 'Arch of Galerius in September (3).jpg', 'Arc de Galère', 26),
        // prettier-ignore
        p('Q2658285', 'Musée archéologique de Thessalonique', 'museum', ['museums', 'history'], 40.625, 22.95389, 2, 'Le musée archéologique de Thessalonique (en grec moderne : Αρχαιολογικό Μουσείο Θεσσαλονίκης), situé à Thessalonique, dans la périphérie (région administrative) de Macédoine centrale, est l\'un des plus importants musées archéologiques grecs.', 'Macedonian Museums-89-Arx Thessaloniknhs-396.jpg', 'Musée archéologique de Thessalonique', 24),
        // prettier-ignore
        p('Q1584774', 'Église de l\'Acheiropoiètos', 'church', ['monuments', 'history'], 40.63493, 22.94799, 2, 'L’église de l\'Acheiropoiètos (en grec moderne : Παναγία Ἀχειροποίητος) est une église byzantine du Ve siècle, située à Thessalonique. Elle est située sur la rue Agia Sophia, près de l\'intersection de la rue Egnatia.', 'Abside Acheiropoietos 00559.JPG', 'Église de l\'Acheiropoiètos', 20),
        // prettier-ignore
        p('Q667472', 'Place Aristote', 'monument', ['monuments', 'history', 'photo'], 40.63246, 22.94119, 2, 'La place Aristote (grec moderne : Πλατεία Αριστοτέλους, plaˈtia aristoˈtelus) est la principale place de la ville de Thessalonique, en Grèce.', 'Aristotelous Plateia.jpg', 'Place Aristote', 18),
        // prettier-ignore
        p('Q1504317', 'Église Saint-Nicolas-l\'Orphelin de Thessalonique', 'church', ['monuments', 'history'], 40.63776, 22.95599, 2, 'L\'église Saint-Nicolas-l\'Orphelin (en grec moderne : Ναός του Αγίου Νικολάου του Ορφανού) est une église byzantine de Thessalonique (Macédoine, Grèce) datant du début du XIVe siècle.', 'Agios Nikolaos Orfanos - panoramio.jpg', 'Église Saint-Nicolas-l\'Orphelin de Thessalonique', 18),
        // prettier-ignore
        p('Q1650229', 'Église de la Panagía Chalkéon', 'church', ['monuments', 'history'], 40.63678, 22.94366, 2, 'L’église de la Panagía Chalkéon (en grec moderne : Παναγία τῶν Χαλκέων), est une église chrétienne byzantine érigée au XIe siècle à Thessalonique, en Grèce actuelle.', 'Panagia Chalkeon 5.jpg', 'Église de la Panagía Chalkéon', 18),
        // prettier-ignore
        p('Q962846', 'Monastère des Vlatades', 'church', ['monuments', 'history'], 40.64182, 22.95448, 2, 'Le monastère des Vlatades ou Moni Vlatadôn (en grec moderne : Μονή Βλατάδων) est un monastère orthodoxe patriarcal et stavropégique situé à Thessalonique en Grèce, c\'est-à-dire qu\'il dépend directement du patriarche œcuménique de Constantinople.', 'Monastery of the Vlatades 09.jpg', 'Monastère des Vlatades', 17),
        // prettier-ignore
        p('Q1018764', 'Bains byzantins de Thessalonique', 'monument', ['monuments', 'history', 'photo'], 40.64003, 22.95346, 2, 'Les bains byzantins de Thessalonique (en grec moderne : Βυζαντινά Λουτρά Θεσσαλονίκης), situés rue Théotokopoulou, dans la ville haute de Thessalonique, constituent l\'exemple le mieux préservé de l\'architecture byzantine des bains publics en Grèce.', 'Βυζαντινά λουτρά Άνω Πόλης 1800.jpg', 'Bains byzantins de Thessalonique', 16),
        // prettier-ignore
        p('Q753756', 'Maison d\'Atatürk', 'museum', ['museums', 'history'], 40.63575, 22.95431, 2, 'La maison d\'Atatürk, devenue musée Atatürk (en grec moderne : Μουσείο Ατατούρκ) est la maison de naissance du chef d\'État turc Mustafa Kemal Atatürk (1881–1938). Elle est située à Thessalonique, en Grèce.', 'Maison natale d\'Atatürk.jpg', 'Maison d\'Atatürk', 16),
        // prettier-ignore
        p('Q643773', 'Musée juif de Thessalonique', 'museum', ['museums', 'history'], 40.63527, 22.9398, 2, 'Le musée juif de Thessalonique (grec moderne : Εβραϊκό Μουσείο Θεσσαλονίκης) (judéo-espagnol ou ladino : Museo Djidio De Salonik) est un musée de Thessalonique en Macédoine-Centrale en Grèce.', 'Jewish museum thessaloniki sign.jpg', 'Musée juif de Thessalonique', 15),
        // prettier-ignore
        p('Q3563158', 'Musée de la culture byzantine', 'museum', ['museums', 'history'], 40.6239, 22.955, 2, 'Le musée de la culture byzantine (en grec moderne : Μουσείο Βυζαντινού Πολιτισμού) est un musée inauguré en 1994 à Thessalonique, dans la périphérie de Macédoine-Centrale, en Grèce.', 'Museum of Byzantine Culture, Thessaloniki, Greece (9168128342).jpg', 'Musée de la culture byzantine', 14),
        // prettier-ignore
        p('Q2331186', 'Musée de la Photographie de Thessalonique', 'museum', ['museums', 'history'], 40.63333, 22.95, 2, 'Le musée de la Photographie de Thessalonique (en grec moderne : Μουσείο Φωτογραφίας Θεσσαλονίκης) est un musée consacré à la photographie dans la ville de Thessalonique, en Macédoine-Centrale, Grèce.', 'Biennale photo 09388.JPG', 'Musée de la Photographie de Thessalonique', 13),
        // prettier-ignore
        p('Q7968493', 'Musée de la guerre de Thessalonique', 'museum', ['museums', 'history'], 40.6243, 22.9596, 2, 'Le musée de la guerre de Thessalonique est l\'un des plus importants musées militaire grecs. Il est situé à Thessalonique, dans la périphérie (région administrative) de Macédoine centrale, et a été inauguré en 2000.', 'Entrée Musée de la Guerre 01384.JPG', 'Musée de la guerre de Thessalonique', 13),
        // prettier-ignore
        p('Q1572213', 'Heptapyrgion', 'monument', ['monuments', 'history', 'photo'], 40.644, 22.962, 2, 'L\'Heptapyrgion (en grec moderne : Επταπύργιο, littéralement « le fort à sept tours »), aussi connu sous le nom turc de Yedi Kule (même sens), est une forteresse byzantine et ottomane située à l\'extrémité nord-est de l\'acropole de Thessalonique.', 'Heptapyrgion of Thessaloniki.jpg', 'Heptapyrgion', 11),
        // prettier-ignore
        p('Q852960', 'Hammam Bey', 'monument', ['monuments', 'history', 'photo'], 40.6357, 22.9453, 2, 'Le hammam Bey (en grec moderne : Μπέη Χαμάμ), également connu sous l\'appellation Bains du Paradis, est un édifice de bains turcs situé le long de la rue Egnatía à Thessalonique, au sud-est de la Panagía Chalkéon.', 'Բեյ Համամ.jpg', 'Hammam Bey', 10),
        // prettier-ignore
        p('Q3556658', 'Musée d\'art contemporain de Thessalonique', 'museum', ['museums', 'art'], 40.62733, 22.95481, 2, 'Le musée d\'art contemporain de Thessalonique (en grec moderne : Μουσείο Σύγχρονης Τέχνης Θεσσαλονίκης), parfois abrégé « MOMus Contemporain », est un musée grec situé à Thessalonique.', 'Macedonian Museums-76-Maked Sygxronhs Texnhs Thess-334.jpg', 'Musée d\'art contemporain de Thessalonique', 10),
        // prettier-ignore
        p('Q247518', 'Musée d\'art moderne de Thessalonique', 'museum', ['museums', 'art'], 40.65815, 22.93178, 2, 'Le Musée d’art moderne de Thessalonique (en grec moderne : Μουσείο Μοντέρνας Τέχνης Θεσσαλονίκης), de son nom complet « MOMus – Musée d’art moderne – Collection Costakis », est un musée grec situé dans l\'agglomération de Thessalonique.', 'Macedonian Museums-81-Krat Sygxronhs Texnhs Thess-356.jpg', 'Musée d\'art moderne de Thessalonique', 10),
        // prettier-ignore
        p('Q1954602', 'Musée de la lutte pour la libération de la Macédoine', 'museum', ['museums', 'history'], 40.63083, 22.94375, 2, 'Le musée de la lutte pour la libération de la Macédoine (en grec moderne : Μουσείο Μακεδονικού Αγώνα) occupe un bâtiment néo-classique de Thessalonique conçu par le célèbre architecte Ernst Ziller et réalisé en 1893.', 'Museum of the Greek Struggle for Macedonia 1.jpg', 'Musée de la lutte pour la libération de la Macédoine', 10),
        // prettier-ignore
        p('Q15711710', 'Marché Modiano', 'market', ['markets', 'localFood'], 40.6349, 22.9418, 2, 'Le marché Modiano (grec moderne : Αγορά Μοδιάνο) ou la stoa Modiano (στοά Μοδιάνο) est un marché couvert situé à Thessalonique, en Grèce.', 'Αγορά Μοδιάνο Ανακαινισμένη.jpg', 'Marché Modiano', 9),
        // prettier-ignore
        p('Q20717313', 'Place Eleftherías', 'monument', ['monuments', 'history', 'photo'], 40.63389, 22.93806, 2, 'La place Eleftherías, en grec moderne : Πλατεία Ελευθερίας / Platía Eleftherías, en français : place de la Liberté, est une place centrale de Thessalonique, en Grèce.', '20160520 073 thessaloniki.jpg', 'Place Eleftherías (Thessalonique)', 8),
        // prettier-ignore
        p('Q3052315', 'Zeitenlik', 'monument', ['monuments', 'history', 'photo'], 40.65444, 22.93371, 2, 'Zeitenlik (grec moderne : Ζέιτενλικ ) est un cimetière militaire situé dans l\'agglomération de Thessalonique, en Grèce.', 'Graves Zeitenlik 2.jpg', 'Zeitenlik', 8),
        // prettier-ignore
        p('Q20089958', 'Villa Mordoch', 'monument', ['monuments', 'history', 'photo'], 40.59904, 22.95444, 2, 'La Villa Mordoch (en grec moderne : Βίλα Μορντόχ) est une villa historique de Thessalonique, en Grèce, située sur l\'avenue de la Reine Olga. Elle est érigée en 1905 par Xenophón Paionídis pour le compte de Seifoulah Pacha, général de l\'armée ottomane.', 'Villa Mordoch.jpg', 'Villa Mordoch', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('paphos');
    return {
      city: {
        key: 'paphos',
        name: 'Paphos',
        aliases: ['paphos', 'pafos'],
        center: { latitude: 34.767, longitude: 32.417 },
        timezone: 'Asia/Nicosia',
      },
      places: [
        // prettier-ignore
        p('Q2505824', 'Fort de Paphos', 'monument', ['monuments', 'history', 'photo'], 34.75367, 32.40964, 2, 'Le fort de Paphos, ou château de Paphos, est situé sur le bord du port de la cité de Paphos. Construit initialement par les Byzantins, il a ensuite été utilisé par les différents occupants convoitant l\'île de Chypre.', 'Fort pafos.jpg', 'Fort de Paphos', 23),
        // prettier-ignore
        p('Q1796353', 'Tombeaux des Rois', 'monument', ['monuments', 'history', 'photo'], 34.77611, 32.40472, 2, 'Le site archéologique des Tombeaux des Rois (grec moderne : Τάφοι των Βασιλέων, turc : Kral Mezarları) est un site archéologique situé à 2 km de Paphos, entre Ktima et Kato Paphos, à l\'ouest de l’île de Chypre.', 'Tombs of the Kings (Paphos).jpg', 'Tombeaux des Rois (Paphos)', 19),
        // prettier-ignore
        p('Q12065255', 'Parc archéologique de Paphos', 'park', ['nature', 'family'], 34.75567, 32.40417, 2, 'Le parc archéologique de Paphos est situé dans la ville de Paphos à l\'ouest de Chypre. Également désigné sous le nom de Kato Paphos, on y trouve les vestiges de l’ancienne Nea Paphos, dont la divinité principale était la déesse Aphrodite.', 'Archaeological Park Paphos Cyprus 13.jpg', 'Parc archéologique de Paphos', 14),
        // prettier-ignore
        p('Q2224564', 'Saránda Kolónes', 'monument', ['monuments', 'history', 'photo'], 34.75766, 32.40964, 2, 'Saránda Kolónes (en grec moderne : Κάστρο Σαράντα Κολώνες ou château des Quarante colonnes) est une ruine d\'une forteresse médiévale à l\'intérieur du parc archéologique de Paphos. Il est situé juste au nord du port de Paphos, sur l\'île de Chypre.', 'Plan of Saranda Kolones.jpg', 'Saránda Kolónes', 10),
        // prettier-ignore
        p('Q11739828', 'Áyios Neóphytos', 'church', ['monuments', 'history'], 34.84639, 32.44639, 2, 'Le monastère Áyios Neóphytos ou Áyios Neófytos ou Saint-Néophyte (grec moderne : Ιερά Μονή Αγίου Νεοφύτου) se trouve à 15 km à l\'ouest de Paphos sur l\'île de Chypre. Ce monastère en partie troglodyte et orné de fresques est l\'un des plus connus à Chypre.', 'Agios Neophytos Monastery Cyprus 01.jpg', 'Áyios Neóphytos (monastère)', 9),
        // prettier-ignore
        p('Q18922689', 'Phare de Paphos', 'monument', ['monuments', 'history', 'photo'], 34.7606, 32.4063, 2, 'Le phare de Paphos est un phare actif situé sur la pointe de Paphos dans le District de Paphos (République de Chypre) dans le sud de l\'île de Chypre.', 'Paphos Lighthouse2.JPG', 'Phare de Paphos', 8),
        // prettier-ignore
        p('Q5117006', 'Église de la Panagía Theosképasti', 'church', ['monuments', 'history'], 34.757, 32.4159, 2, 'L’église de Panagía Theosképasti est une église byzantine de l\'Église de Chypre située au centre de la ville de Paphos, à Chypre. Il fait partie d\'un secteur inscrit sur la liste du Patrimoine Mondial de l\'UNESCO en 1980.', 'Панагия Теоскепасти. 09.2013.JPG', 'Église de la Panagía Theosképasti', 8),
        // prettier-ignore
        p('Q3329448', 'Musée archéologique de Paphos', 'museum', ['museums', 'history'], 34.7716, 32.4302, 2, 'Le musée archéologique de Paphos est un musée situé à Paphos, à Chypre. Il est composé de 5 salles d\'exposition et contient des items depuis l\'époque chalcolithique jusqu\'au Moyen Âge.', 'Archäol. Museum Pafos.JPG', 'Musée archéologique de Paphos', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('antalya');
    return {
      city: {
        key: 'antalya',
        name: 'Antalya',
        aliases: ['antalya'],
        center: { latitude: 36.9, longitude: 30.6833 },
        heart: { latitude: 36.88531, longitude: 30.70835 },
        timezone: 'Europe/Istanbul',
      },
      places: [
        // prettier-ignore
        p('Q719815', 'Pergé', 'monument', ['monuments', 'history', 'photo'], 36.96159, 30.8543, 3, 'Pergé ou Perga est une cité antique, autrefois capitale de la Pamphylie, aujourd\'hui située en Turquie, à Aksu, 17 km à l’est d’Antalya.', 'Perge city overview.jpg', 'Pergé', 35),
        // prettier-ignore
        p('Q1283114', 'Porte d\'Hadrien', 'monument', ['monuments', 'history', 'photo'], 36.88531, 30.70835, 2, 'La Porte d\'Hadrien ou Üçkapılar (« Les Trois Portes » en turc) est un arc de triomphe situé à Antalya, dans le sud de la Turquie. Construite au nom de l\'empereur romain Hadrien (117-138) qui visita la ville en 130, elle est composée de trois portes cintrées.', 'Hadrian Kapısı (4).JPG', 'Porte d\'Hadrien (Antalya)', 20),
        // prettier-ignore
        p('Q843241', 'Musée d\'Antalya', 'museum', ['museums', 'history'], 36.8856, 30.6797, 2, 'Le musée d\' Antalya ou musée archéologique d\'Antalya ( turc : Antalya Müzesi ) est l\'un des plus grands musées de Turquie, situé à Konyaalti, Antalya . Il couvre une superficie de 7 000 m2 et 5000 œuvres d\'art y sont exposées.', 'Turkey-2622 (2216327975).jpg', 'Musée d\'Antalya', 14),
        // prettier-ignore
        p('Q1589488', 'Mosquée Tekeli Mehmet Pacha', 'church', ['monuments', 'history'], 36.88649, 30.7058, 2, 'La mosquée Tekeli Mehmet Paşa est une des plus grandes mosquées ottomanes d\'Antalya, en Turquie. Elle fut construite au XVIIIe siècle dans la province de Kalekapisi.', 'Tekeli Mehmet Paşa Mosque 01.jpg', 'Mosquée Tekeli Mehmet Pacha', 12),
        // prettier-ignore
        p('Q218118', 'Tour d\'Hidirlik', 'monument', ['monuments', 'history', 'photo'], 36.88139, 30.70361, 2, 'La tour d\'Hidirlik est une tour située dans la ville d\'Antalya, près du Karaalioğlu Park, dans le sud de la Turquie. On pense que l\'Empire romain, alors au pouvoir, l\'a fait construire au IIe siècle de notre ère selon un plan carré.', 'Hıdırlık Kulesi.JPG', 'Tour d\'Hidirlik', 12),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('sofia');
    return {
      city: {
        key: 'sofia',
        name: 'Sofia',
        aliases: ['sofia'],
        center: { latitude: 42.6972, longitude: 23.3167 },
        timezone: 'Europe/Sofia',
      },
      places: [
        // prettier-ignore
        p('Q43282', 'Cathédrale Saint-Alexandre-Nevski de Sofia', 'church', ['monuments', 'history'], 42.6958, 23.333, 3, 'La cathédrale Saint-Alexandre-Nevski (en bulgare : Храм-паметник „Свети Александър Невски“, translittération internationale Hram-pametnik "Sveti Aleksandăr Nevski", littéralement « temple-monument Saint-Alexandre-Nevski ») est une cathédrale orthodoxe de…', 'Catedral de Alejandro Nevski -- 2019 -- Sofía, Bulgaria.jpg', 'Cathédrale Saint-Alexandre-Nevski de Sofia', 51),
        // prettier-ignore
        p('Q790052', 'Mosquée Bania Bachi', 'church', ['monuments', 'history'], 42.6995, 23.3226, 3, 'La mosquée Bania Bachi (en bulgare : Баня баши джамия Banya bashi dzhamiya ; en turc: Banya Başı Camii) est une mosquée bulgare se trouvant à Sofia. C\'est l\'une des plus anciennes mosquées d\'Europe, elle a été construite en 1567.', '05158-Banyabaşı Mosque, Sofia (8269331286).jpg', 'Mosquée Bania Bachi', 33),
        // prettier-ignore
        p('Q602853', 'Basilique Sainte-Sophie de Sofia', 'church', ['monuments', 'history'], 42.69651, 23.33142, 2, 'La basilique Sainte-Sophie (en bulgare : Базилика Света София) est la plus ancienne église orthodoxe de Sofia, en Bulgarie.', 'Basilica of Hagia Sofia, Bulgaria.jpg', 'Basilique Sainte-Sophie de Sofia', 25),
        // prettier-ignore
        p('Q1497827', 'Musée archéologique national', 'museum', ['museums', 'history'], 42.69633, 23.32456, 2, 'Le Musée national d\'archéologie de Bulgarie (en bulgare : Национален археологически музей, translittération scientifique internationale : Nacionalen arheologičeski muzej) est un musée situé à Sofia, en Bulgarie.', 'Sofia Archaeological museum.jpg', 'Musée archéologique national (Bulgarie)', 24),
        // prettier-ignore
        p('Q520753', 'Cathédrale Sainte-Nédélia de Sofia', 'church', ['monuments', 'history'], 42.69678, 23.32156, 2, 'La cathédrale Sainte-Nédélia (en bulgare : Света Неделя) de Sofia est une des cathédrales de l’Église orthodoxe bulgare, placée sous l’autorité directe de l’évêché de Sofia.', 'StNedelyaChurch Sofia.jpg', 'Cathédrale Sainte-Nédélia de Sofia', 23),
        // prettier-ignore
        p('Q1968325', 'Musée national d\'histoire', 'museum', ['museums', 'history'], 42.65528, 23.27083, 2, 'Le Musée national d\'histoire de Bulgarie est situé dans le quartier de Bojana du district de Vitocha à Sofia. C\'est le plus grand musée de Bulgarie.', 'Sofia - National Museum of History.jpg', 'Musée national d\'histoire (Bulgarie)', 22),
        // prettier-ignore
        p('Q1858012', 'Théâtre national Ivan-Vazov', 'monument', ['localCulture', 'monuments'], 42.69417, 23.32656, 2, 'Le Théâtre national Ivan-Vazov (en bulgare : Народен театър „Иван Вазов“, Naroden teatar “Ivan Vazov”) est un théâtre de la capitale bulgare Sofia. Il porte le nom de l\'écrivain Ivan Vazov.', 'National-theatre-Bulgaria 2022.jpg', 'Théâtre national Ivan-Vazov', 22),
        // prettier-ignore
        p('Q942127', 'Synagogue de Sofia', 'church', ['monuments', 'history'], 42.70028, 23.32101, 2, 'La synagogue de Sofia (bulgare : Софийска синагога, Sofiyska sinagoga) est la plus grande synagogue d\'Europe du Sud-est et la troisième plus grande d\'Europe. C\'est une des deux synagogues encore actives de toute la Bulgarie (avec celle de Plovdiv).', 'Sofia Synagogue 11c.jpg', 'Synagogue de Sofia', 21),
        // prettier-ignore
        p('Q2991178', 'Galerie nationale des beaux-arts', 'museum', ['museums', 'art'], 42.69633, 23.32456, 2, 'La Galerie nationale des beaux-arts de Sofia est le plus grand et le plus riche musée de Bulgarie. Il offre un panorama de l\'art bulgare moderne.', 'Royal Palace Sofia.jpg', 'Galerie nationale des beaux-arts (Sofia)', 20),
        // prettier-ignore
        p('Q2598073', 'Rotonde Saint-Georges de Sofia', 'church', ['monuments', 'history'], 42.69686, 23.32286, 2, 'La rotonde Saint-Georges est le plus ancien bâtiment préservé de Sofia. Elle date du début du IVe siècle.', 'Sofia, winter (Church of St. George, built by the Romans in the 4th century) - panoramio.jpg', 'Rotonde Saint-Georges de Sofia', 20),
        // prettier-ignore
        p('Q3269914', 'Palais national de la culture', 'monument', ['monuments', 'history', 'photo'], 42.68472, 23.31889, 2, 'Le palais national de la culture (bulgare : Национален дворец на културата), aussi connu sous ses initiales NDK (bulgare : НДК), est un palais des congrès situé dans le centre de Sofia, la capitale de la Bulgarie.', 'National Palace of Culture (23997858848).jpg', 'Palais national de la culture', 16),
        // prettier-ignore
        p('Q1138538', 'Pont aux Lions de Sofia', 'monument', ['monuments', 'history', 'photo'], 42.7049, 23.32385, 2, 'Le pont aux Lions (bulgare :; Lavov most) est un pont sur la rivière Vladaya dans le centre de Sofia, la capitale de la Bulgarie, construit en 1889 -1891 par l’architecte tchèque Václav Prošek, son frère Jozef et ses cousins Bohdan et Jiří.', 'Lavov most view 123.JPG', 'Pont aux Lions de Sofia', 16),
        // prettier-ignore
        p('Q358267', 'Pont aux Aigles', 'monument', ['monuments', 'history', 'photo'], 42.69056, 23.3375, 2, 'Le pont aux Aigles (bulgare : Орлов мост, Orlov most) est un pont sur la rivière Perlovska à Sofia, capitale de la Bulgarie, orné de quatre sculptures d’aigles protecteurs.', 'Adlerbrücke Sofia c 014.JPG', 'Pont aux Aigles', 15),
        // prettier-ignore
        p('Q190435', 'Bain minéral central de Sofia', 'monument', ['monuments', 'history', 'photo'], 42.69937, 23.32368, 2, 'Le bâtiment de l\'ancien bain minéral central de Sofia (en bulgare : Централна минерална баня) est un bain public et un établissement thermal situé dans le centre de Sofia, la capitale de la Bulgarie.', 'Sofia bathroom.jpg', 'Bain minéral central de Sofia', 13),
        // prettier-ignore
        p('Q1066518', 'Musée national d\'histoire militaire', 'museum', ['museums', 'history'], 42.68763, 23.3507, 2, 'Le musée national d\'histoire militaire (bulgare : национален военноисторически музей) est un musée situé dans le centre de Sofia, la capitale de la Bulgarie. Dépendant du ministère de la Défense, il est situé à côté de l\'académie militaire Georgi Rakovski.', 'National Museum of Military History, Bulgaria, Sofia 2012 PD 039.jpg', 'Musée national d\'histoire militaire (Sofia)', 13),
        // prettier-ignore
        p('Q6974486', 'Musée national d\'histoire naturelle de Bulgarie', 'museum', ['museums', 'history'], 42.69633, 23.32456, 2, 'Le Musée national d\'histoire naturelle (en bulgare : Национален природонаучен музей, Natsionalen prirodonauchen muzey, abrégé НПМ, NMNHS) est le musée de rang national de la Bulgarie dans le domaine de l\'histoire naturelle.', 'Natural-history-sofia-ifb.JPG', 'Musée national d\'histoire naturelle de Bulgarie', 13),
        // prettier-ignore
        p('Q2915220', 'Théâtre national d\'opéra et de ballet de Sofia', 'monument', ['localCulture', 'monuments'], 42.6975, 23.3305, 2, 'Le Théâtre national d\'opéra et de ballet de Sofia (en bulgare : Национална опера и балет) est une institution bulgare pour les représentations d\'opéra et de ballet dans la capitale bulgare Sofia.', 'National Opera Sofia 2009 20090406 003.JPG', 'Théâtre national d\'opéra et de ballet de Sofia', 13),
        // prettier-ignore
        p('Q3400970', 'Cimetière central de Sofia', 'monument', ['monuments', 'history', 'photo'], 42.71637, 23.33301, 2, 'Le cimetière central de Sofia (bulgare : Централни софийски гробища, Tsentralni sofiyski grobishta), aussi dénommé cimetière d\'Orlandovtsi (« Орландовци »), est le cimetière principal de Sofia, la capitale de la Bulgarie.', 'Central-cemetry-park-Sofia.jpg', 'Cimetière central de Sofia', 12),
        // prettier-ignore
        p('Q6489272', 'Largo', 'monument', ['monuments', 'history', 'photo'], 42.6976, 23.32334, 2, 'Le Largo de Sofia (bulgare : Ларго, forme définie Ларгото, Largoto) est un ensemble architectural situé à Sofia, capitale de la Bulgarie, construit dans les années 1950 et représentatif du classicisme stalinien.', 'Independence square, Sofia at night PD 2012 3.JPG', 'Largo (Sofia)', 12),
        // prettier-ignore
        p('Q3137068', 'Mausolée de Battenberg', 'monument', ['monuments', 'history', 'photo'], 42.6915, 23.33244, 2, 'La tombe mausolée d\'Alexandre Ier de Battenberg (bulgare : Гробница паметник „Александър І Батенберг“, Grobnitsa pametnik „Aleksandar І Batenberg“), ou mausolée de Battenberg (Мавзолей на Батенберг, Mavzoley na Batenberg) à Sofia en Bulgarie, est un…', 'Battenberg Mausoleum Sofia 7.jpg', 'Mausolée de Battenberg', 11),
        // prettier-ignore
        p('Q190675', 'Marché central de Sofia', 'market', ['markets', 'localFood'], 42.7, 23.32167, 2, 'Le marché central de Sofia (en bulgare : Централни софийски хали, Tsentralni sofiyski hali), connu sous le nom de marché central (Халите, Halite) est un marché couvert situé sur le boulevard Marie Louise, dans le centre-ville de Sofia, capitale de la…', 'CentralMarketHall-Sofia-C.jpg', 'Marché central de Sofia', 8),
        // prettier-ignore
        p('Q7937209', 'Boulevard Vitocha', 'neighborhood', ['photo', 'shopping'], 42.69133, 23.31966, 2, 'Le Boulevard Vitocha est l\'une des rues les plus importantes du centre de la capitale bulgare Sofia. Elle doit son nom aux montagnes Vitocha, visibles à tout moment depuis la rue.', '20140615 Sofia 002.jpg', 'Boulevard Vitocha', 7),
        // prettier-ignore
        p('Q980970', 'Amphithéâtre de Serdica', 'monument', ['monuments', 'history', 'photo'], 42.69722, 23.32833, 2, 'L\'amphithéâtre de Serdica (amphiteatrum serdicense, (bg) Амфитеатър на Сердика, Amfiteatar na Serdika) est un amphithéâtre romain. Il tire son nom de la ville d\'Ulpia Serdica, qui est l\'ancienne ville de Sofia, capitale de la Bulgarie.', 'Amphitheatre of Serdica - General view.jpg', 'Amphithéâtre de Serdica', 6),
        // prettier-ignore
        p('Q4306473', 'Musée d\'Art Socialiste', 'museum', ['museums', 'art'], 42.66605, 23.35783, 2, 'Le musée d\'Art socialiste, situé à Sofia, est un musée d\'art qui couvre l\'histoire de la période communiste en Bulgarie.', 'Museum of Sozart 5.jpg', 'Musée d\'Art Socialiste', 6),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('bucharest');
    return {
      city: {
        key: 'bucharest',
        name: 'Bucarest',
        aliases: ['bucarest', 'bucharest', 'bucuresti'],
        center: { latitude: 44.4134, longitude: 26.0978 },
        heart: { latitude: 44.43183, longitude: 26.10165 },
        timezone: 'Europe/Bucharest',
      },
      places: [
        // prettier-ignore
        p('Q164150', 'Palais du Parlement', 'monument', ['monuments', 'history', 'photo'], 44.4275, 26.0875, 3, 'Le palais du Parlement (en roumain : Palatul Parlamentului) situé à Bucarest en Roumanie, est un gratte-ciel stalinien (par son style socréal, non par l\'époque de sa construction) qui abrite le Parlement roumain composé de la Chambre des députés et du Sénat.', 'Avenida de la Unión, Bucarest, Rumanía, 2016-05-29, DD 57.jpg', 'Palais du Parlement (Bucarest)', 44),
        // prettier-ignore
        p('Q1428093', 'Cathédrale du salut de la nation roumaine de Bucarest', 'church', ['monuments', 'history'], 44.42611, 26.08222, 3, 'La cathédrale du salut de la nation roumaine (en roumain : Catedrala Mântuirii Neamului Românesc) est un édifice religieux de style néo-byzantin situé à Bucarest, en Roumanie et rattaché à l\'Église orthodoxe roumaine.', 'Catedrala Mântuirii Neamului (Aprilie 2025).jpg', 'Cathédrale du salut de la nation roumaine de Bucarest', 31),
        // prettier-ignore
        p('Q755457', 'Athénée roumain', 'monument', ['localCulture', 'monuments'], 44.4413, 26.0973, 3, 'L\'Athénée roumain (en roumain : Ateneul Român) est une salle de concert située dans le centre-ville historique de Bucarest, sur la Calea Victoriei et la Place Georges Enesco. L\'Athénée roumain fut inauguré en 1889.', 'AteneulRoman.jpg', 'Athénée roumain', 30),
        // prettier-ignore
        p('Q638278', 'Arc de triomphe', 'monument', ['monuments', 'history', 'photo'], 44.46728, 26.07836, 2, 'L\'Arc de triomphe (en roumain, Arcul de Triumf) est un monument situé dans la ville de Bucarest, capitale de la Roumanie.', 'Nicolae Ionescu - Pretzel vendors in uniform in front of the Triumph Arch.jpg', 'Arc de triomphe (Bucarest)', 24),
        // prettier-ignore
        p('Q1319192', 'Musée national d\'Art de Roumanie', 'museum', ['museums', 'art'], 44.43978, 26.09598, 2, 'Le musée national d\'Art de Roumanie (en roumain : Muzeul Național de Artă al României) est le plus important musée d\'art de Roumanie.', null, 'Musée national d\'Art de Roumanie', 21),
        // prettier-ignore
        p('Q2074133', 'Parc Herăstrău', 'park', ['nature', 'family'], 44.47921, 26.08169, 2, 'Le parc Herăstrău (en roumain : Parcul Herăstrău) est un parc public de la ville de Bucarest, capitale de la Roumanie.', 'Aleea Michael Jackson, Parcul Herăstrău - Toamnă.jpg', 'Parc Herăstrău', 40),
        // prettier-ignore
        p('Q1514860', 'Cathédrale patriarcale de Bucarest', 'church', ['monuments', 'history'], 44.42459, 26.09782, 2, 'La Cathédrale patriarcale de Bucarest (roumain : Catedrala Patriarhală din București), nommée aussi Cathédrale des Saints Constantin et Hélène, est une cathédrale à Bucarest.', 'Catedrala Patriarhală 2009.jpg', 'Cathédrale patriarcale de Bucarest', 19),
        // prettier-ignore
        p('Q623662', 'Musée du Paysan roumain', 'museum', ['museums', 'history'], 44.45438, 26.08368, 2, 'Le musée du Paysan roumain (en roumain Muzeul Țăranului Român) a été fondé en 1990 à Bucarest pour sauvegarder le patrimoine matériel et immatériel des arts et traditions populaires rurales roumaines, avant que les suites de l\'ouverture du rideau de fer,…', 'Exterior of the Museum of the Romanian Peasant in Bucharest.jpg', 'Musée du Paysan roumain', 19),
        // prettier-ignore
        p('Q2933758', 'Avenue de la Victoire', 'neighborhood', ['photo', 'shopping'], 44.44286, 26.09347, 2, 'L\'avenue de la Victoire (en roumain : Calea Victoriei) est une avenue du centre de Bucarest, en Roumanie.', 'Hotel Continental - Calea Victoriei.jpg', 'Avenue de la Victoire (Bucarest)', 17),
        // prettier-ignore
        p('Q1855757', 'Curtea Veche', 'monument', ['monuments', 'history', 'photo'], 44.42996, 26.10115, 2, 'Curtea Veche (la Vieille Cour princière) est la cour de l\'ancienne résidence princière. Elle se situe dans le centre (Strada Franceză, Secteur 1) de Bucarest (Roumanie).', 'Curtea Veche Bucuresti.jpg', 'Curtea Veche', 17),
        // prettier-ignore
        p('Q179283', 'Musée national d\'histoire de Roumanie', 'museum', ['museums', 'history'], 44.43153, 26.09723, 2, 'Le musée national d\'histoire de Roumanie (en roumain: Muzeul Național de Istorie a României) est un musée d\'histoire situé sur la Calea Victoriei à Bucarest, en Roumanie.', 'Museo Nacional de Historia de Rumanía, Bucarest, Rumanía, 2016-05-29, DD 63.jpg', 'Musée national d\'histoire de Roumanie', 17),
        // prettier-ignore
        p('Q5010221', 'Palais CEC', 'monument', ['monuments', 'history', 'photo'], 44.432, 26.0965, 2, 'Le Palais de la Caisse des dépôts, des consignations et d\'épargne (en roumain : Palatul Casei de Depuneri, Consemnațiuni și Economie), généralement connu sous le nom de Palais CEC (en roumain : Palatul CEC) d\'après le nom ultérieur de l\'institution est un…', 'ROM București, Calea Victoriei 0008.jpg', 'Palais CEC', 17),
        // prettier-ignore
        p('Q733838', 'Palais Cotroceni', 'monument', ['monuments', 'history', 'photo'], 44.43411, 26.06167, 2, 'Le palais Cotroceni (en roumain : Palatul Cotroceni) est la résidence officielle du président de la Roumanie depuis 1991, situé à Bucarest, capitale de la Roumanie. Édifié en 1888, le palais abrite également un musée.', 'Cotroceni Palace Garden - Bucharest 07.jpg', 'Palais Cotroceni', 17),
        // prettier-ignore
        p('Q1956214', 'Musée du Village roumain', 'museum', ['museums', 'history'], 44.47336, 26.07656, 2, 'Le musée du Village roumain (en roumain : Muzeul Național al Satului) est un écomusée en plein air qui retrace la vie rurale et les traditions paysannes de Roumanie. Il est situé à Bucarest.', 'Bucharest-Village Museum-House.jpg', 'Musée du Village roumain', 16),
        // prettier-ignore
        p('Q1163508', 'Opéra national de Bucarest', 'monument', ['localCulture', 'monuments'], 44.43586, 26.07941, 2, 'L\'opéra national de Bucarest (en roumain : Opera Națională București), est un des quatre opéras nationaux de Roumanie. Il est le plus grand théâtre lyrique dans le pays.', 'Sony Xperia Z2 5 (1) (14684415086).jpg', 'Opéra national de Bucarest', 16),
        // prettier-ignore
        p('Q1850614', 'Place de l\'Université', 'monument', ['monuments', 'history', 'photo'], 44.43555, 26.10235, 2, 'La place de l\'Université (en roumain : Piața Universității) est une place située dans le centre-ville de Bucarest.', 'Bucuresti, Romania, Piata Universitatii, BCR, B-II-m-A-18675, (Dec. 2013) (3).JPG', 'Place de l\'Université (Bucarest)', 16),
        // prettier-ignore
        p('Q1827587', 'Strada Lipscani', 'neighborhood', ['photo', 'shopping'], 44.43183, 26.10165, 2, 'La rue Lipscani (en roumain : Strada Lipscani) est une artère historique roumaine du vieux Bucarest.', 'Lipscani Street.jpg', 'Strada Lipscani', 55),
        // prettier-ignore
        p('Q3119683', 'Église du monastère Stavropoleos', 'church', ['monuments', 'history'], 44.43174, 26.09879, 2, 'L\'église du monastère Stavropoleos, située à Strada Stavropoleos à Bucarest, est une église orthodoxe, construite selon le style Brâncovenesc. Les saints-patrons sont les archanges Michael et Gabriel.', '4, Strada Stavropoleos, Bucharest (Romania).jpg', 'Église du monastère Stavropoleos', 16),
        // prettier-ignore
        p('Q592204', 'Cimetière Bellu', 'monument', ['monuments', 'history', 'photo'], 44.4028, 26.1, 2, 'Le cimetière Bellu est un des deux plus célèbres cimetières de Roumanie. L\'autre est le « joyeux cimetière de Sapânza » dans le nord du pays.', 'Eminescu grave.jpg', 'Cimetière Bellu', 15),
        // prettier-ignore
        p('Q3390456', 'Place de la Révolution', 'monument', ['monuments', 'history', 'photo'], 44.43873, 26.0975, 2, 'La place de la Révolution (en roumain : Piața Revoluției), est une place située dans le centre-ville de Bucarest.', 'Biblioteca Nationala Universitara.jpg', 'Place de la Révolution (Bucarest)', 15),
        // prettier-ignore
        p('Q2616933', 'Jardin botanique de Bucarest', 'park', ['nature', 'family'], 44.438, 26.066, 2, 'Le Jardin botanique de Bucarest est un établissement universitaire dépendant du ministère roumain de la Recherche et de l\'Enseignement supérieur. Sur 17,5 hectares, il comprend 4 000 m2 de serres et expose plus de 10 000 espèces de végétaux.', 'Liriodendron-tulipifera.jpg', 'Jardin botanique de Bucarest', 13),
        // prettier-ignore
        p('Q959632', 'Parc Cișmigiu', 'park', ['nature', 'family'], 44.437, 26.09073, 2, 'Le parc Cișmigiu est le plus ancien et le plus central jardin public de Bucarest. Il a été inauguré en 1860.', 'Cismigiu-Garden-Bucharest-3.jpg', 'Parc Cișmigiu', 13),
        // prettier-ignore
        p('Q950735', 'Place de l\'Union', 'monument', ['monuments', 'history', 'photo'], 44.428, 26.10217, 2, 'La place de l\'Union ou de l\'Unification est une place du centre de Bucarest en Roumanie.', 'Piata Unirii - Bucuresti.jpg', 'Place de l\'Union (Bucarest)', 13),
        // prettier-ignore
        p('Q3394199', 'Église Crețulescu', 'church', ['monuments', 'history'], 44.43809, 26.09664, 2, 'L\'église Crețulescu ou église Kretzulescu (en roumain : Biserica Kretzulescu ou Biserica Crețulescu) est une église orthodoxe du centre de Bucarest, en Roumanie.', 'Iglesia Kretzulescu, Bucarest, Rumanía, 2016-05-29, DD 68.jpg', 'Église Crețulescu', 13),
        // prettier-ignore
        p('Q631967', 'Boulevard de l\'Union', 'neighborhood', ['photo', 'shopping'], 44.42643, 26.10896, 2, 'Le boulevard de l\'Union ou de l\'Unification (en roumain, Bulevardul Unirii — initialement nommé Bulevardul Victoriei Socialismului soit « Boulevard de la Victoire du Socialisme »), est une artère majeure du centre de Bucarest, équivalent de la…', 'Palace balcany Unirii view.jpg', 'Boulevard de l\'Union (Bucarest)', 12),
        // prettier-ignore
        p('Q4540126', 'Palais Cantacuzène', 'monument', ['monuments', 'history', 'photo'], 44.44874, 26.08842, 2, 'Le palais Cantacuzène (Palatul Cantacuzino, en roumain) est un édifice palatial roumain construit en 1902, situé à Bucarest sur la Calea Victoriei.', 'Muzeul Naţional George Enescu - panoramio (1).jpg', 'Palais Cantacuzène', 12),
        // prettier-ignore
        p('Q2052075', 'Parc Carol', 'park', ['nature', 'family'], 44.41129, 26.09675, 2, 'Le parc Carol (en roumain, Parcul Carol I) est un parc urbain de la ville de Bucarest, en Roumanie.', 'Fantana cantacuzino.JPG', 'Parc Carol', 12),
        // prettier-ignore
        p('Q2887525', 'Place de la Victoire', 'monument', ['monuments', 'history', 'photo'], 44.45291, 26.08582, 2, 'La place de la Victoire (en roumain : Piața Victoriei) est une place de Bucarest, capitale de la Roumanie.', 'Bucharest - Piata Victoriei from 5th floor balcony 01.jpg', 'Place de la Victoire (Bucarest)', 12),
        // prettier-ignore
        p('Q2778310', 'Synagogue chorale de Bucarest', 'church', ['monuments', 'history'], 44.43106, 26.10667, 2, 'La synagogue chorale de Bucarest (en roumain : Templul Coral), située 9 strada Sf. Vineri (vendredi Saint), sector 3 (Bucarest), est la plus grande synagogue de Bucarest, en Roumanie. Construite en 1864-1866, elle a été rénovée en 1932 et 1945.', 'Bucharest - בית הכנסת הכוראלי של בוקרשט (28257630823).jpg', 'Synagogue chorale de Bucarest', 12),
        // prettier-ignore
        p('Q2916042', 'Grande synagogue de Bucarest', 'church', ['monuments', 'history'], 44.42952, 26.10861, 2, 'La Grande Synagogue de Bucarest, est une synagogue de Roumanie. Elle est érigée en 1845 par des Juifs d\'origine polonaise. Elle est rénovée successivement en 1865, 1903, 1909 puis en 1936 dans le style Rococo.', 'Sinagoga Mare, Bucureşti 01.JPG', 'Grande synagogue de Bucarest', 11),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('belgrade');
    return {
      city: {
        key: 'belgrade',
        name: 'Belgrade',
        aliases: ['belgrade', 'beograd'],
        center: { latitude: 44.82, longitude: 20.46 },
        timezone: 'Europe/Belgrade',
      },
      places: [
        // prettier-ignore
        p('Q330385', 'Église Saint-Sava de Belgrade', 'church', ['monuments', 'history'], 44.79808, 20.46855, 3, 'L\'église Saint-Sava de Belgrade (en serbe cyrillique : Храм Светог Саве у Београду ; en serbe latin : Hram Svetog Save u Beogradu) est une basilique orthodoxe serbe située à Belgrade, la capitale de la Serbie, dans la municipalité de Vračar.', 'Church of Saint Sava 4.jpg', 'Église Saint-Sava de Belgrade', 46),
        // prettier-ignore
        p('Q189419', 'Zemun', 'neighborhood', ['photo', 'shopping'], 44.8431, 20.4011, 3, 'Zemun (en serbe cyrillique : Земун) est une municipalité de Serbie située sur le territoire de la ville de Belgrade. Elle fait partie des 10 municipalités urbaines de la ville de Belgrade proprement dite.', 'Zemun View 3.JPG', 'Zemun', 40),
        // prettier-ignore
        p('Q1409017', 'Forteresse de Belgrade', 'monument', ['monuments', 'history', 'photo'], 44.82332, 20.45064, 3, 'La forteresse de Belgrade (en serbe : Beogradska tvrđava, en serbe en écriture cyrillique : Београдска тврђава) est située dans le parc de Kalemegdan à Belgrade, la capitale de la Serbie.', null, 'Forteresse de Belgrade', 32),
        // prettier-ignore
        p('Q1277393', 'Musée national de Serbie', 'museum', ['museums', 'history'], 44.81662, 20.45987, 3, 'Le musée national de Serbie (en serbe cyrillique : Народни музеј Србије ; en serbe latin : Narodni Muzej Srbije) est un musée de Belgrade, la capitale de la Serbie. Il a été créé en 1844.', 'National Museum of Serbia (DSC04612).jpg', 'Musée national de Serbie', 31),
        // prettier-ignore
        p('Q599868', 'Kalemegdan', 'park', ['nature', 'family'], 44.82442, 20.45046, 2, 'Kalemegdan (en serbe cyrillique : Калемегдан) est un quartier et le plus grand parc de Belgrade, la capitale de la Serbie. Situé dans la municipalité urbaine de Stari grad, il domine le confluent de la Save et du Danube.', 'Kalemegdan 09 park.jpg', 'Kalemegdan', 29),
        // prettier-ignore
        p('Q804208', 'Mosquée Bajrakli de Belgrade', 'church', ['monuments', 'history'], 44.82202, 20.45734, 2, 'La mosquée Bajrakli de Belgrade (en serbe cyrillique : Бајракли џамија у Београду ; en serbe latin : Bajrakli džamija u Beogradu), également connue sous le nom de Bayrakli, est une mosquée de Belgrade, la capitale de la Serbie.', 'Bajrakli džamija.jpg', 'Mosquée Bajrakli de Belgrade', 29),
        // prettier-ignore
        p('Q613201', 'Musée Nikola-Tesla', 'museum', ['museums', 'history'], 44.8051, 20.4707, 2, 'Le Musée Nikola-Tesla (en serbe cyrillique : Музеј Николе Тесле ; en serbe latin : Muzej Nikole Tesle) est un musée de Belgrade, la capitale de la Serbie. Consacré à l\'inventeur et ingénieur d\'origine serbe Nikola Tesla (1856-1943), il a été créé en 1952.', 'Museum of Nikola Tesla, Belgrade, Serbia-cropped.JPG', 'Musée Nikola-Tesla', 27),
        // prettier-ignore
        p('Q1254795', 'Église Saint-Marc de Belgrade', 'church', ['monuments', 'history'], 44.81018, 20.46859, 2, 'L\'église Saint-Marc de Belgrade (en serbe cyrillique : Црква Светог Марка у Београду ; en serbe latin : Crkva Svetog Marka u Beogradu) est une église orthodoxe serbe située à Belgrade, la capitale de la Serbie, dans la municipalité de Palilula.', 'Saint Mark church (DSC04685).jpg', 'Église Saint-Marc de Belgrade', 25),
        // prettier-ignore
        p('Q2321302', 'Ada Ciganlija', 'park', ['nature', 'family'], 44.78333, 20.4, 2, 'Ada Ciganlija (en serbe cyrillique : Ада Циганлија) est une île de Serbie située sur la Save et un quartier de Belgrade situé dans la municipalité de Čukarica.', 'Belgrade iz balona.jpg', 'Ada Ciganlija', 23),
        // prettier-ignore
        p('Q1265998', 'Cathédrale Saint-Michel de Belgrade', 'church', ['monuments', 'history'], 44.81807, 20.45225, 2, 'La cathédrale Saint-Michel de Belgrade (en serbe cyrillique : Саборна Црква Св. Архангела Михаила ; en serbe latin : Saborna crkva Sv.', 'Саборна црква у Београду DSC 0017 Saborna crkva.jpg', 'Cathédrale Saint-Michel de Belgrade', 23),
        // prettier-ignore
        p('Q1420986', 'Knez Mihailova', 'neighborhood', ['photo', 'shopping'], 44.81778, 20.45694, 2, 'Ulica Knez Mihailova ou rue du Prince Michel (en serbe cyrillique Улица Кнез Михаилова, est la principale rue piétonne de la ville de Belgrade, la capitale de la Serbie. Elle est située dans la municipalité de Stari grad.', 'Кнез Михаилова улица.jpg', 'Knez Mihailova', 40),
        // prettier-ignore
        p('Q1290510', 'Musée d\'Art contemporain de Belgrade', 'museum', ['museums', 'art'], 44.81944, 20.44222, 2, 'Le musée d\'Art contemporain de Belgrade (en serbe Музеј савремене уметности у Београду et Muzej savremene umetnosti u Beogradu ou MSU, en anglais Museum of Contemporary Art of Belgrade ou MoCAB) est un musée de Belgrade, la capitale de la Serbie.', 'Muzej savremene umetnosti logo.png', 'Musée d\'Art contemporain de Belgrade', 19),
        // prettier-ignore
        p('Q2338290', 'Musée d\'histoire de la Yougoslavie', 'museum', ['museums', 'history'], 44.78667, 20.45167, 2, 'Le musée de la Yougoslavie (en serbe cyrillique : Музеј Југославије ; en serbe latin : Muzej Jugoslavije) a été créé en 1996 à la suite d\'une décision du gouvernement de la république fédérale de Yougoslavie réunissant en une même entité le Centre mémoriel…', 'Museum of Yugoslavia.jpg', 'Musée d\'histoire de la Yougoslavie', 19),
        // prettier-ignore
        p('Q1281959', 'Musée militaire de Belgrade', 'museum', ['museums', 'history'], 44.82194, 20.45, 2, 'Le musée militaire de Belgrade (en serbe cyrillique Војни музеј Београд et en serbe latin Vojni muzej Belgrad) est un musée de Belgrade, la capitale de la Serbie.', 'Belgrade Military Museum.jpg', 'Musée militaire de Belgrade', 18),
        // prettier-ignore
        p('Q1264635', 'Skadarlija', 'neighborhood', ['photo', 'shopping'], 44.8178, 20.4643, 2, 'Skadarlija (en serbe cyrillique : Скадарлија), est une rue et un quartier de Belgrade, la capitale de la Serbie. Skadarlija est située dans la municipalité urbaine de Stari grad. En 2002, le quartier comptait 5 942 habitants.', 'Skadarlija Belgrade.jpg', 'Skadarlija', 38),
        // prettier-ignore
        p('Q585938', 'Slavija', 'monument', ['monuments', 'history', 'photo'], 44.8025, 20.4664, 2, 'Slavija (en serbe cyrillique : Славија) est une place et quartier de Belgrade, la capitale de la Serbie, situés en partie dans la municipalité de Vračar et en partie dans la municipalité de Savski venac.', 'Slavija-Beograd-trg Dimitrija Tucovica.jpg', 'Slavija (Belgrade)', 18),
        // prettier-ignore
        p('Q1291533', 'Musée ethnographique de Belgrade', 'museum', ['museums', 'history'], 44.8198, 20.45643, 2, 'Le musée ethnographique de Belgrade (en serbe cyrillique : Етнографски музеј у Београду ; en serbe latin : Etnografski muzej u Beogradu) est une institution culturelle située à Belgrade, la capitale de la Serbie.', 'Musée ethnographique de Belgrade.jpg', 'Musée ethnographique de Belgrade', 17),
        // prettier-ignore
        p('Q948346', 'Terazije', 'monument', ['monuments', 'history', 'photo'], 44.81361, 20.46111, 2, 'Terazije (en serbe cyrillique : Теразије) est une place et un quartier du centre de Belgrade, la capitale de la Serbie. Ils sont situés dans la municipalité de Stari grad.', 'Bělehrad, Terazije, křižovatka.jpg', 'Terazije', 17),
        // prettier-ignore
        p('Q2062450', 'Tašmajdan', 'park', ['nature', 'family'], 44.8092, 20.47077, 2, 'Tašmajdan (en serbe : Ташмајдан et Tašmajdan), familièrement appelé Taš, est un parc et un quartier de Belgrade, la capitale de la Serbie. Il est situé dans la municipalité de Palilula. En 2002, le quartier comptait 4 018 habitants.', 'Crkva Svetog Marka u Beogradu.jpg', 'Tašmajdan', 16),
        // prettier-ignore
        p('Q815579', 'Palais Blanc', 'monument', ['monuments', 'history', 'photo'], 44.77038, 20.44877, 2, 'Le palais Blanc (en serbe cyrillique : Бели двор ; en serbe latin : Beli dvor) est un palais serbe situé à Belgrade.', 'Beli dvor.jpg', 'Palais Blanc', 15),
        // prettier-ignore
        p('Q1520647', 'Palais royal', 'monument', ['monuments', 'history', 'photo'], 44.76861, 20.44722, 2, 'Le palais royal de Belgrade (en serbe cyrillique : Краљевски двор ; en serbe latin : Kraljevski dvor) constitue avec le palais Blanc (Beli Dvor) et d\'autres bâtiments annexes le complexe royal de Belgrade, la capitale de la Serbie.', 'KraljevskiDvor1.jpg', 'Palais royal (Belgrade)', 15),
        // prettier-ignore
        p('Q2065016', 'Topčider', 'park', ['nature', 'family'], 44.7783, 20.4442, 2, 'Topčider (en serbe cyrillique : Топчидер) est un parc, une forêt et un quartier de Belgrade, la capitale de la Serbie. Il est situé dans la municipalité de Savski venac mais s\'étend aussi sur les municipalités de Čukarica et de Rakovica.', 'Topcider2.jpg', 'Topčider', 15),
        // prettier-ignore
        p('Q383098', 'Église Ružica', 'church', ['monuments', 'history'], 44.8255, 20.4513, 2, 'L\'église Ružica (en serbe cyrillique : Црква Ружица ; en serbe latin : Crkva Ružica) est une église orthodoxe serbe située au sein de la forteresse de Belgrade, à Belgrade, en Serbie.', 'Ružica church, Belgrade, Serbia.jpg', 'Église Ružica', 15),
        // prettier-ignore
        p('Q894648', 'Jardin botanique de Jevremovac', 'park', ['nature', 'family'], 44.81581, 20.47322, 2, 'Le jardin botanique de Jevremovac (en serbe cyrillique : Ботаничка башта Јевремовац ; en serbe latin : Botanička bašta Jevremovac) situé dans le quartier de Jevremovac à Belgrade, en Serbie, où il constitue le seul jardin botanique de la ville.', 'Basta7.jpg', 'Jardin botanique de Jevremovac', 14),
        // prettier-ignore
        p('Q2338245', 'Konak de la princesse Ljubica à Belgrade', 'museum', ['museums', 'history'], 44.81711, 20.45228, 2, 'Le konak de la princesse Ljubica ou résidence de la princesse Ljubica (en serbe cyrillique : Конак кнегиње Љубице ; en serbe latin : Konak kneginje Ljubice) est un konak et un musée de Belgrade, la capitale de la Serbie.', 'Konak knjeginje Ljubice 2.JPG', 'Konak de la princesse Ljubica à Belgrade', 14),
        // prettier-ignore
        p('Q2291222', 'Musée d\'Art africain de Belgrade', 'museum', ['museums', 'art'], 44.78905, 20.43497, 2, 'Le musée d\'art africain (en serbe cyrillique : Музеј Афричке Уметности ; en serbe latin : Muzej Afričke Umetnosti) est un musée de Belgrade, la capitale de la Serbie. Il est situé dans le quartier de Senjak.', 'Музеј афричке уметности, сидро у башти.jpg', 'Musée d\'Art africain de Belgrade', 14),
        // prettier-ignore
        p('Q167017', 'Église Saint-Alexandre-Nevski de Belgrade', 'church', ['monuments', 'history'], 44.82043, 20.4661, 2, 'L\'église Saint-Alexandre-Nevski (en serbe cyrillique : Црква Александра Невског ; en serbe latin : Crkva Aleksandra Nevskog) est une église orthodoxe serbe située à Belgrade, la capitale de la Serbie, dans la municipalité urbaine de Stari grad.', 'Свјетлопис храма Светог Александра Невског у Биограду5.jpg', 'Église Saint-Alexandre-Nevski de Belgrade', 14),
        // prettier-ignore
        p('Q1775086', 'Musée de Vuk et Dositej', 'museum', ['museums', 'history'], 44.821, 20.45886, 2, 'Le musée de Vuk et Dositej (en serbe cyrillique Вуков и Доситејев музеј ; en serbe latin : Vukov i Dositejev muzej) est un musée de Belgrade, la capitale de la Serbie. Il est situé 21 rue Gospodar Jevremova, dans la municipalité de Stari grad.', 'Museum of Vuk and Dositej, Belgrade, Serbia.jpg', 'Musée de Vuk et Dositej', 13),
        // prettier-ignore
        p('Q569556', 'Nouveau cimetière de Belgrade', 'monument', ['monuments', 'history', 'photo'], 44.80865, 20.49001, 2, 'Le nouveau cimetière ou Novo groblje (en serbe cyrillique : Ново гробље) est un cimetière situé à Belgrade, la capitale de la Serbie. Il se trouve rue Ruzveltova, dans la municipalité de Zvezdara.', 'Crkva na Novom Groblju.JPG', 'Nouveau cimetière de Belgrade', 13),
        // prettier-ignore
        p('Q1453036', 'Place Nikola Pašić', 'monument', ['monuments', 'history', 'photo'], 44.81269, 20.46294, 2, 'La place Nikola Pašić est une place et un quartier de Belgrade, la capitale de la Serbie.', 'Nikole Pasica Beograd.jpg', 'Place Nikola Pašić', 13),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('kotor');
    return {
      city: {
        key: 'kotor',
        name: 'Kotor',
        aliases: ['kotor', 'bouches de kotor'],
        center: { latitude: 42.43, longitude: 18.77 },
        timezone: 'Europe/Podgorica',
      },
      places: [
        // prettier-ignore
        p('Q207468', 'Bouches de Kotor', 'viewpoint', ['viewpoints', 'photo'], 42.43334, 18.65822, 3, 'Les bouches de Kotor ou bouches de Cattaro, en monténégrin Boka Kotorska ou Boka, sont une baie ou une ria de la côte occidentale du Monténégro, débouchant sur la mer Adriatique et formée de quatre golfes que surplombent de hautes montagnes.La région…', 'Herceg Novi map.png', 'Bouches de Kotor', 52),
        // prettier-ignore
        p('Q1370044', 'Mont Lovćen', 'viewpoint', ['viewpoints', 'photo'], 42.40056, 18.82583, 3, 'Le mont Lovćen (en cyrillique serbe et monténégrin : Ловћен) est une montagne du sud-ouest du Monténégro. Il est classé en parc national d\'une superficie de 64 km2. Le mont a deux pics, le Štirovnik culminant à 1 749 mètres et le Jezerski vrh, à 1 657 mètres.', 'Lovcen-008-p1010045.jpg', 'Mont Lovćen', 35),
        // prettier-ignore
        p('Q998789', 'Perast', 'neighborhood', ['photo', 'shopping'], 42.48556, 18.69278, 3, 'Perast (en serbe cyrillique Пераст, en italien Perasto) est un village du sud-ouest du Monténégro, dans la municipalité de Kotor.', 'Widok na Perast z zachodu 01.JPG', 'Perast', 42),
        // prettier-ignore
        p('Q2265459', 'Musée national du Monténégro', 'museum', ['museums', 'history'], 42.38861, 18.92028, 2, 'Le Musée national du Monténégro (monténégrin : Narodni muzej Crne Gore) est situé à Cetinje, ancienne capitale royale du pays. Il y fut établi en 1896.', '2023 Cetinje National Museum.jpg', 'Musée national du Monténégro', 26),
        // prettier-ignore
        p('Q1538617', 'Îlot Notre-Dame-du-Rocher', 'church', ['monuments', 'history'], 42.48667, 18.68889, 2, 'Gospa od Škrpjela (Notre Dame du Rocher ou Notre Dame des Rochers en français) est une petite île artificielle de 0,38 hectare située dans les bouches de Kotor, au Monténégro face à la côte du village de Perast.', 'Kotor area Our Lady of the Rocks.JPG', 'Îlot Notre-Dame-du-Rocher', 26),
        // prettier-ignore
        p('Q966429', 'Cathédrale Saint-Tryphon de Kotor', 'church', ['monuments', 'history'], 42.42431, 18.77142, 2, 'La cathédrale Saint-Tryphon (en serbo-croate : Katedrala Svetog Tripuna - Катедрала Светог Трипунаest) est une cathédrale romane du XIIe siècle située à Kotor, au Monténégro.', 'KotorTryphon.jpg', 'Cathédrale Saint-Tryphon de Kotor', 22),
        // prettier-ignore
        p('Q12907852', 'Fortifications de Kotor', 'monument', ['monuments', 'history', 'photo'], 42.42489, 18.77104, 2, 'Les fortifications de Kotor ( italien : Cattaro) sont un système de fortification historique intégré qui protégeait la ville médiévale de Kotor contenant des remparts, des tours, des citadelles, des portes, des bastions, des forts, des citernes, un château…', 'Mura di cattaro, 05.JPG', 'Fortifications de Kotor', 20),
        // prettier-ignore
        p('Q770580', 'Monastère de Cetinje', 'church', ['monuments', 'history'], 42.38333, 18.91667, 2, 'Le monastère de Cetinje (en serbe cyrillique : Цетињски манастир) est un monastère orthodoxe serbe situé à Cetinje au Monténégro. Il est le siège de la métropole du Monténégro et du littoral, une subdivision de l\'Église orthodoxe serbe.', 'Cetinje monastery.jpg', 'Monastère de Cetinje', 15),
        // prettier-ignore
        p('Q2265468', 'Palais royal de Cetinje', 'monument', ['monuments', 'history', 'photo'], 42.3875, 18.9244, 2, 'Le Palais royal de Cetinje est situé à Cetinje, au Monténégro. Il a été pendant plus de cinquante ans le siège de la famille royale monténégrine. Devenu musée en 1926, il constitue depuis 1980 l\'un des départements du Musée national du Monténégro.', 'King Nikola\'s Palace in Cetinje.jpg', 'Palais royal de Cetinje', 12),
        // prettier-ignore
        p('Q16535581', 'Église Saint-Luc de Kotor', 'church', ['monuments', 'history'], 42.4255, 18.7712, 2, 'L\'église Saint-Luc de Kotor (en cyrillique serbe : Црква Светог Луке у Котору) située dans la ville de Kotor au Monténégro, appartient à l\'Église orthodoxe serbe. L\'architecture byzantine et gothique a été construite en 1195 sous le règne de Stefan Nemanja.', 'Cerkiew św. Łukasza w Kotorze 04.jpg', 'Église Saint-Luc de Kotor', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('tirana');
    return {
      city: {
        key: 'tirana',
        name: 'Tirana',
        aliases: ['tirana', 'tirane'],
        center: { latitude: 41.3275, longitude: 19.8186 },
        timezone: 'Europe/Tirane',
      },
      places: [
        // prettier-ignore
        p('Q798610', 'Mosquée Et\'hem Bey', 'church', ['monuments', 'history'], 41.32781, 19.81936, 2, 'La mosquée Et\'hem Bey (Xhamia e Et\'hem Beut) est un des monuments emblématiques de Tirana, capitale et principale agglomération de l\'Albanie.', 'Ethem Bey mosque, Tirana (by Pudelek).jpg', 'Mosquée Et\'hem Bey', 29),
        // prettier-ignore
        p('Q609528', 'Place Skanderbeg', 'monument', ['monuments', 'history', 'photo'], 41.32833, 19.81833, 2, 'La place Skanderbeg (Sheshi Skënderbej, Piazza Scanderbeg) est une vaste esplanade du centre de Tirana, capitale et principale agglomération de l\'Albanie.', '20180224 Statue de Skanderbeg à Tirana.jpg', 'Place Skanderbeg (Tirana)', 29),
        // prettier-ignore
        p('Q1581154', 'Musée national historique', 'museum', ['museums', 'history'], 41.32833, 19.81833, 2, 'Le musée national historique (en albanais : Muzeu Historik Kombëtar) est un établissement culturel de Tirana, capitale et principale agglomération de l\'Albanie. Situé sur la célèbre place Skanderbeg, il a été inauguré le 28 octobre 1981.', 'Muzeu Historik Kombëtar.svg', 'Musée national historique (Albanie)', 22),
        // prettier-ignore
        p('Q177335', 'Pyramide de Tirana', 'monument', ['monuments', 'history', 'photo'], 41.32302, 19.82157, 2, 'La pyramide de Tirana, anciennement musée Enver Hoxha, est le nom donné à un bâtiment situé au centre de Tirana. Il a été inauguré en 1988 sur 17 000 m2 pour abriter un musée à la mémoire de l\'ancien dirigeant de l\'Albanie communiste.', 'Pyramid of Tirana October 2023.jpg', 'Pyramide de Tirana', 21),
        // prettier-ignore
        p('Q37858697', 'Maison des Feuilles', 'museum', ['museums', 'history'], 41.32667, 19.81647, 2, 'Le Musée de la surveillance secrète (en albanais : Muzeu i Përgjimeve të Sigurimit të Shtetit), également connu sous le nom de Maison des Feuilles (Shtëpia me Gjethe) est un musée historique situé à Tirana, en Albanie.', 'Shtëpia me Gjethe.svg', 'Maison des Feuilles', 18),
        // prettier-ignore
        p('Q2474224', 'Tour de l\'Horloge', 'monument', ['monuments', 'history', 'photo'], 41.32771, 19.81966, 2, 'La Tour de l\'Horloge (en albanais : Kulla e Sahatit) est un des monuments emblématiques de Tirana, capitale et principale agglomération de l\'Albanie. Située à proximité de la place Skanderbeg, elle date de 1821.', 'Tirana - Clock Tower (by Pudelek).JPG', 'Tour de l\'Horloge (Tirana)', 18),
        // prettier-ignore
        p('Q1736146', 'Cathédrale de la Résurrection-du-Christ de Tirana', 'church', ['monuments', 'history'], 41.32647, 19.81737, 2, 'La cathédrale de la Résurrection-du-Christ (en albanais : Katedralja Ngjallja e Krishtit) est une cathédrale orthodoxe située à Tirana, la capitale de l\'Albanie, et inaugurée le 24 juin 2012.', 'Orthodoxe Kathedrale Tirana.jpg', 'Cathédrale de la Résurrection-du-Christ de Tirana', 17),
        // prettier-ignore
        p('Q1630016', 'Pont des Tanneurs', 'monument', ['monuments', 'history', 'photo'], 41.32642, 19.82605, 2, 'Le pont des tanneurs (en albanais : Ura e Tabakëve) est un pont de pierre piétonnier de la capitale albanaise Tirana, datant du XVIIIe siècle, époque où cette région était sous domination ottomane.', 'Tanners bridge, Tirana.JPG', 'Pont des Tanneurs', 17),
        // prettier-ignore
        p('Q1580877', 'Palais de la Culture', 'monument', ['monuments', 'history', 'photo'], 41.32879, 19.81932, 2, 'Le Palais de la Culture (Pallati i kulturës) est un établissement culturel situé à Tirana, capitale et principale agglomération de l\'Albanie.', 'Palacio de Cultura, Tirana, Albania, 2014-04-17, DD 11.JPG', 'Palais de la Culture (Tirana)', 16),
        // prettier-ignore
        p('Q600175', 'Cathédrale Saint-Paul de Tirana', 'church', ['monuments', 'history'], 41.32472, 19.82139, 2, 'La cathédrale Saint-Paul de Tirana (albanais : Katedralja e Shën Palit) est la cathédrale de l\'archidiocèse de Tirana-Durrës, en Albanie. Elle se trouve dans le centre-ville de la capitale Tirana, sur le boulevard Jeanne-d\'Arc (Zhan D\'Ark) qui longe la Lana.', 'Moderni katolicka katedrala v Tirane, v popredi ricka Lan.jpg', 'Cathédrale Saint-Paul de Tirana', 15),
        // prettier-ignore
        p('Q1968108', 'Musée national des beaux-arts', 'museum', ['museums', 'art'], 41.32546, 19.82021, 2, 'Le Musée national des Beaux-Arts (en albanais : Galeria Kombëtare e Arteve) est un musée national d\'art situé à Tirana, en Albanie. Le musée est sous la tutelle du ministère de l\'Économie, de la Culture et de l\'Innovation.', 'Galeria Kombëtare e Arteve.svg', 'Musée national des beaux-arts (Albanie)', 15),
        // prettier-ignore
        p('Q4135100', 'Église du Sacré-Cœur de Tirana', 'church', ['monuments', 'history'], 41.32731, 19.80944, 2, 'L\'église du Sacré-Cœur-du-Christ (albanais : Kisha e zemrës së shenjtë të Krishtit) est un édifice religieux catholique sis à l\'ouest de la place Skanderbeg, à Tirana, en Albanie.', 'Tirana church 2016.jpg', 'Église du Sacré-Cœur de Tirana', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('gdansk');
    return {
      city: {
        key: 'gdansk',
        name: 'Gdańsk',
        aliases: ['gdansk', 'danzig'],
        center: { latitude: 54.352, longitude: 18.6466 },
        timezone: 'Europe/Warsaw',
      },
      places: [
        // prettier-ignore
        p('Q517081', 'Westerplatte', 'monument', ['monuments', 'history', 'photo'], 54.4075, 18.67139, 3, 'La Westerplatte est une presqu\'île recouverte de sable et de forêts située sur la côte de la Baltique à l\'embouchure de la Vistule, à l\'entrée du canal menant au port de Gdansk en Pologne. De 1926 à 1939, elle abrita un dépôt de l\'armée polonaise.', 'Gdansk Westerplatte pomnik 2.jpg', 'Westerplatte', 38),
        // prettier-ignore
        p('Q933903', 'Église Sainte-Marie de Gdańsk', 'church', ['monuments', 'history'], 54.36667, 18.63333, 2, 'L’église Sainte-Marie ou basilique Notre-Dame-de-l\'Assomption (en polonais : Bazylika konkatedralna Wniebowzięcia Najświętszej Maryi Panny) est un édifice religieux catholique de la ville polonaise de Gdansk. Elle est cocathédrale de l\'archidiocèse de Gdańsk.', 'Bazylika Mariacka DSC01870.jpg', 'Église Sainte-Marie de Gdańsk', 29),
        // prettier-ignore
        p('Q11129717', 'Musée de la Seconde Guerre mondiale de Gdańsk', 'museum', ['museums', 'history'], 54.35583, 18.66056, 2, 'Le musée de la Seconde Guerre mondiale de Gdańsk est une institution culturelle de l’État polonais en projet depuis 2008, et dont l\'ouverture au public s\'est déroulé en 2017.', 'Museum of the Second World War in Gdańsk 2025b.jpg', 'Musée de la Seconde Guerre mondiale de Gdańsk', 22),
        // prettier-ignore
        p('Q2135657', 'Hôtel de ville de Gdańsk', 'monument', ['monuments', 'history', 'photo'], 54.34883, 18.6527, 2, 'L\'Hôtel de ville de Gdansk est une ratusz (mairie) historique, située dans la ville de Gdańsk, dans l\'arrondissement de Śródmieście.', 'Ayuntamiento Principal, Gdansk, Polonia, 2013-05-20, DD 10.jpg', 'Hôtel de ville de Gdańsk', 20),
        // prettier-ignore
        p('Q534403', 'Centre de la solidarité européenne', 'museum', ['museums', 'history'], 54.36123, 18.64942, 2, 'Le Centre de la solidarité européenne, en polonais Europejskie Centrum Solidarności, est un musée situé à Gdańsk en Pologne.', 'Zjazd KOED Gdańsk 2015 - 77.JPG', 'Centre de la solidarité européenne', 16),
        // prettier-ignore
        p('Q4845346', 'Musée maritime national de Gdańsk', 'museum', ['museums', 'history'], 54.3507, 18.659, 2, 'Le musée maritime national de Gdańsk (en polonais Narodowe Muzeum Morskie w Gdańsku), jusqu\'au 10 décembre 2013 musée maritime central de Gdańsk (Centralne Muzeum Morskie w Gdańsku) est un musée consacré à la marine, la construction des bateaux et la pêche.', 'Narodowe Muzeum Morskie logo.svg', 'Musée maritime national de Gdańsk', 16),
        // prettier-ignore
        p('Q253930', 'Grue médiévale de Gdańsk', 'monument', ['monuments', 'history', 'photo'], 54.3506, 18.6575, 2, 'La grue médiévale de Gdańsk est une grue portuaire et une porte de l\'eau classée monument historique le 18 décembre 1959.', 'Medieval crane Żuraw, Gdańsk, Pomeranian Voivodeship.jpg', 'Grue médiévale de Gdańsk', 15),
        // prettier-ignore
        p('Q764396', 'Monument aux ouvriers du chantier naval tombés en 1970', 'monument', ['monuments', 'history', 'photo'], 54.3605, 18.6492, 2, 'Le Monument aux ouvriers du chantier naval tombés en 1970 (en polonais Pomnik Poległych Stoczniowców 1970) est un monument inauguré en décembre 1980 près de l\'entrée des chantiers navals de Gdańsk, alors dénommés chantiers Lénine, à Gdańsk (Pologne).', 'Monument to the Fallen Shipyard Workers of 1970 in Gdańsk.jpg', 'Monument aux ouvriers du chantier naval tombés en 1970', 15),
        // prettier-ignore
        p('Q783294', 'Fontaine de Neptune', 'monument', ['monuments', 'history', 'photo'], 54.34856, 18.65338, 2, 'La fontaine de Neptune est une fontaine historique de Gdańsk, en Pologne, construite au XVIIe siècle à l\'initiative du maire Bartłomiej Schachmann et des autorités locales.', 'Monumento Neptuno, Gdansk, Polonia, 2013-05-20, DD 03.jpg', 'Fontaine de Neptune (Gdańsk)', 14),
        // prettier-ignore
        p('Q1426552', 'Porte Dorée', 'monument', ['monuments', 'history', 'photo'], 54.34967, 18.64802, 2, 'La Porte Dorée (en polonais: Zlota Brama; en allemand : Langgasser Tor) dans le centre de Gdańsk, (ancien nom allemand: Danzig), en Pologne, est l\'une des plus importantes attractions touristiques de la ville.', 'Golden Gate in Gdańsk.PNG', 'Porte Dorée (Gdańsk)', 14),
        // prettier-ignore
        p('Q1450669', 'Porte Verte', 'monument', ['monuments', 'history', 'photo'], 54.34794, 18.65573, 2, 'La porte Verte (en polonais : Brama Zielona, en allemand : initialement Koggentor, maintenant Grünes Tor) est située dans la vieille ville de Gdansk, en Pologne. Elle en est l\'une des plus remarquables attractions touristiques.', 'Gdańsk, Brama Zielona (WLZ14).JPG', 'Porte Verte', 14),
        // prettier-ignore
        p('Q715753', 'Cour d\'Artus', 'monument', ['monuments', 'history', 'photo'], 54.34877, 18.65337, 2, 'La Cour d\'Artus, anciennement connue sous la dénomination Junkerhof(en polonais : Dwór Artusa ; allemand : Artushof) désigne à la fois une place et un bâtiment en marquant l\'entrée, situés au centre de la ville de Gdańsk, en Pologne.', 'Corte Artus, Gdansk, Polonia, 2013-05-20, DD 03.jpg', 'Cour d\'Artus', 13),
        // prettier-ignore
        p('Q1409002', 'Forteresse de Wisłoujście', 'monument', ['monuments', 'history', 'photo'], 54.39586, 18.67914, 2, 'La forteresse de Wisłoujście, ou forteresse de Weichselmünde (en polonais Twierdza Wisłoujście, en allemand Festung Weichselmünde) est une forteresse historique située près de Gdansk, voïvodie de Poméranie, en Pologne.', 'Gdansk Wisłoujście Fortress 1.jpg', 'Forteresse de Wisłoujście', 11),
        // prettier-ignore
        p('Q1549228', 'Grand Arsenal de Gdańsk', 'monument', ['monuments', 'history', 'photo'], 54.35056, 18.64917, 2, 'Le Grand Arsenal de Gdańsk (en polonais : Wielka Zbrojownia w Gdańsku ; en allemand : Das Große Zeughaus) est un monument situé à Gdańsk, en Pologne. Il est le bâtiment maniériste laïc le plus impressionnant de la ville.', 'Gran Armería, Gdansk, Polonia, 2013-05-20, DD 12.jpg', 'Grand Arsenal de Gdańsk', 11),
        // prettier-ignore
        p('Q479323', 'Église Sainte-Catherine de Gdańsk', 'church', ['monuments', 'history'], 54.35396, 18.65088, 2, 'L\'église Sainte-Catherine de Gdańsk est la plus ancienne église de la ville de Gdańsk, en Pologne. C\'était une église protestante de 1545 jusqu\'en 1945, après quoi elle est devenue une église catholique de rite latin.', 'Iglesia de Santa Catalina, Gdansk, Polonia, 2013-05-20, DD 03.jpg', 'Église Sainte-Catherine de Gdańsk', 11),
        // prettier-ignore
        p('Q1796127', 'Chapelle royale de Gdańsk', 'church', ['monuments', 'history'], 54.34982, 18.65328, 2, 'La Chapelle Royale de Gdańsk (en polonais Kaplica Królewska) est une chapelle catholique de style baroque située dans la ville principale de Gdańsk.', 'Capilla Real, Gdansk, Polonia, 2013-05-20, DD 01.jpg', 'Chapelle royale de Gdańsk', 9),
        // prettier-ignore
        p('Q1623993', 'Porte Haute', 'monument', ['monuments', 'history', 'photo'], 54.34992, 18.64652, 2, 'La porte Haute (en polonais Brama Wyżynna) est une porte de ville de Gdańsk.', 'Puerta Alta, Gdansk, Polonia, 2013-05-20, DD 04.jpg', 'Porte Haute (Gdańsk)', 9),
        // prettier-ignore
        p('Q445876', 'Ancien hôtel de ville de Gdańsk', 'monument', ['monuments', 'history', 'photo'], 54.35389, 18.64806, 2, 'L\'ancien hôtel de ville (en allemand : Altstädtisches Rathaus) est un hôtel de ville historique de la fin du XVIe siècle situé dans la vieille ville de Gdańsk, non loin du Grand Moulin et de l\'église Saint-Joseph.', 'SM Gdańsk Ratusz Staromiejski (0) ID 635538.jpg', 'Ancien hôtel de ville de Gdańsk', 8),
        // prettier-ignore
        p('Q734863', 'Grand Moulin de Gdansk', 'monument', ['monuments', 'history', 'photo'], 54.35403, 18.65, 2, 'Le Grand Moulin (Wielki Młyn en polonais) sur l\'île de Radunia dans la vieille ville de Gdańsk est l\'un des plus grands édifices économiques du Moyen Âge.', 'SM Gdańsk Wielki Młyn (2) ID 635793.jpg', 'Grand Moulin de Gdansk', 8),
        // prettier-ignore
        p('Q2499641', 'Maison Uphagen', 'museum', ['museums', 'history'], 54.34923, 18.64927, 2, 'La Maison Uphagen est l\'un des monuments architecturaux les plus importants de Gdańsk. Elle a été construite sur Langgasse dans les années 1780.', 'Kamienica Gdańsk, ul. Długa 12 by AW.jpg', 'Maison Uphagen', 8),
        // prettier-ignore
        p('Q695682', 'Rue Longue', 'neighborhood', ['photo', 'shopping'], 54.3497, 18.6482, 2, 'La Rue Longue (en polonais : Ulica Długa, en allemand : Langgasse) dans le centre historique de la ville de Gdańsk, en Pologne, est l\'une des plus importantes attractions touristiques de la ville.', 'Gdansk DomSchumannow.JPG', 'Rue Longue (Gdańsk)', 7),
        // prettier-ignore
        p('Q455096', 'Sołdek', 'museum', ['museums', 'history'], 54.35139, 18.65889, 2, 'Le SS Sołdek est un navire minéralier polonais.', 'SS Sołdek in Gdańsk.jpg', 'Sołdek', 7),
        // prettier-ignore
        p('Q1669899', 'Église Saint-Jean de Gdańsk', 'church', ['monuments', 'history'], 54.35194, 18.656, 2, 'L\'Église Saint-Jean de Gdansk est une église gothique, autrefois église paroissiale, située dans la ville principale de Gdańsk, en Pologne. Elle est l\'un des monuments les plus précieux de la ville.', 'Danzig Johanniskirche.jpg', 'Église Saint-Jean de Gdańsk', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('siena');
    return {
      city: {
        key: 'siena',
        name: 'Sienne',
        aliases: ['sienne', 'siena', 'monteriggioni'],
        center: { latitude: 43.3333, longitude: 11.3333 },
        heart: { latitude: 43.3184, longitude: 11.33145 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q282554', 'Cathédrale Notre-Dame-de-l\'Assomption de Sienne', 'church', ['monuments', 'history'], 43.31758, 11.32869, 3, 'La cathédrale de Sienne ou cathédrale Notre-Dame-de-l\'Assomption (en italien : cattedrale di Santa Maria Assunta), appelée couramment Duomo di Siena, est la cathédrale de Sienne, en Toscane, Italie.', 'Duomo di Siena-9635.jpg', 'Cathédrale Santa Maria Assunta de Sienne', 43),
        // prettier-ignore
        p('Q1061229', 'Piazza del Campo', 'monument', ['monuments', 'history', 'photo'], 43.3184, 11.33145, 2, 'La Piazza del Campo (ou Il Campo) est la place principale de la ville de Sienne.', 'Il campo view from torre.jpg', 'Piazza del Campo', 29),
        // prettier-ignore
        p('Q810075', 'Basilique San Domenico', 'church', ['monuments', 'history'], 43.31986, 11.32669, 2, 'La basilique Saint-Dominique ou basilique San Domenico, connue également comme basilica Cateriniana (nom complet en italien : Basilica Cateriniana di San Domenico) est la plus importante église de Sienne en Toscane.', 'San Domenico Siena Apr 2008 (20) detail.JPG', 'Basilique San Domenico de Sienne', 15),
        // prettier-ignore
        p('Q2472396', 'Torre del Mangia', 'monument', ['monuments', 'history', 'photo'], 43.31822, 11.33223, 2, 'La Torre del Mangia (appellation dérivant du surnom de son premier sonneur, Giovanni di Duccio, dit le Mange gains), est une tour située à Sienne (Toscane, Italie) dont la hauteur atteint 88 m et dont la construction dura plus de 10 ans.', 'Torre Palazzo Pubblico Siena.jpg', 'Torre del Mangia', 15),
        // prettier-ignore
        p('Q1279458', 'Complexe muséal Santa Maria della Scala', 'museum', ['museums', 'art'], 43.31694, 11.32889, 2, 'Le complexe muséal Santa Maria della Scala est l\'ensemble des musées de Sienne installés dans l\'Hôpital Santa Maria della Scala, accessible depuis le parvis du Duomo.', 'Facade Santa Maria della Scala.jpg', 'Complexe muséal Santa Maria della Scala', 11),
        // prettier-ignore
        p('Q810072', 'Basilique San Clemente in Santa Maria dei Servi', 'church', ['monuments', 'history'], 43.31517, 11.33826, 2, 'La Basilique San Clemente in Santa Maria dei Servi (en italien : Basilica di San Clemente in Santa Maria dei Servi) est l\'une des basiliques de Sienne, en Toscane, située sur la colline de Valdimontone.', '2009 Sienne San Clemente in Santa Maria dei Servi.jpg', 'Basilique San Clemente in Santa Maria dei Servi', 10),
        // prettier-ignore
        p('Q3361291', 'Palazzo Chigi-Saracini', 'monument', ['monuments', 'history', 'photo'], 43.31708, 11.3309, 2, 'Le palazzo Chigi-Saracini est un palais situé au 89 de la via di Città à Sienne (Italie). Ayant appartenu au comte Galgano Lucarini Saracini, il héberge depuis 1932 l\'académie musicale Chigiana.', '475SienaPalChigiSaracini.JPG', 'Palazzo Chigi-Saracini', 10),
        // prettier-ignore
        p('Q810074', 'Basilique Saint-François', 'church', ['monuments', 'history'], 43.32232, 11.33459, 2, 'La basilique Saint-François de Sienne, située Piazza San Francesco, est le bâtiment religieux le plus imposant de la ville de Sienne en Toscane, accessible sur la place et par l\'arc éponymes.', 'SienaSanFrancesco.JPG', 'Basilique Saint-François de Sienne', 9),
        // prettier-ignore
        p('Q810070', 'Basilique de l\'Observance', 'church', ['monuments', 'history'], 43.33331, 11.33955, 2, 'La Basilique de l\'Observance (Basilica dell\'Osservanza) se situe dans la campagne proche de Sienne, sur le Colle della Capriola.', 'BasilicaDellOsservanzaSiena2.jpg', 'Basilique de l\'Observance', 8),
        // prettier-ignore
        p('Q869130', 'Museo dell\'Opera Metropolitana del Duomo', 'museum', ['museums', 'art'], 43.3177, 11.3296, 2, 'Le Museo dell\'Opera Metropolitana del Duomo (en français : Musée de l\'Œuvre de la Cathédrale) est un musée qui conserve les œuvres des artistes qui travaillèrent au cours des siècles à l\'intérieur du dôme, du baptistère et de l\'oratoire de San Bernardino…', '484SienaOperaMetropolitana.JPG', 'Museo dell\'Opera Metropolitana del Duomo', 8),
        // prettier-ignore
        p('Q925549', 'Palazzo Salimbeni', 'monument', ['monuments', 'history', 'photo'], 43.32143, 11.33078, 2, 'Le Palazzo Salimbeni ou Rocca Salimbeni ou Castellare Salimbeni est un palais de la ville de Sienne, en Toscane.', 'Palazzo Salimbeni, Siena, Headquarters of Monte dei Paschi di Siena, the worlds oldest surviving bank.jpg', 'Palazzo Salimbeni', 8),
        // prettier-ignore
        p('Q3961393', 'Synagogue de Sienne', 'church', ['monuments', 'history'], 43.34422, 11.32821, 2, 'La synagogue de Sienne, construite en 1786 dans un style néoclassique, se trouve dans le centre historique de la ville toscane, dans la ruelle delle Scotte, anciennement « piazzetta del Tempio ».', 'Sinagoga di siena, esterno 01.JPG', 'Synagogue de Sienne', 8),
        // prettier-ignore
        p('Q3748706', 'Forteresse Médicis', 'monument', ['monuments', 'history', 'photo'], 43.32228, 11.32358, 2, 'La forteresse Médicis (en italien : Fortezza Medicea, également connue sous le nom de Forte di Santa Barbara) est un édifice militaire de l\'ancienne république de Sienne construit entre 1561 et 1563 sur ordre du duc de Florence Cosme Ier de Toscane et…', 'SienaFortezzaMediceaPanorama2.jpg', 'Forteresse Médicis (Sienne)', 6),
        // prettier-ignore
        p('Q3639643', 'Biblioteca comunale degli Intronati', 'monument', ['monuments', 'history', 'photo'], 43.32048, 11.32915, 2, 'La Biblioteca comunale degli Intronati est une bibliothèque publique de la ville de Sienne en Italie. Elle a été fondée en 1758 à la suite de la donation par l\'archidiacre Sallustio Bandini de sa collection de 2 886 volumes.', 'Via della sapienza, ex-biblioteca comunale 02.JPG', 'Biblioteca comunale degli Intronati', 5),
        // prettier-ignore
        p('Q3890994', 'Palais Tolomei', 'monument', ['monuments', 'history', 'photo'], 43.32013, 11.33113, 2, 'Le palais Tolomei (en italien, Palazzo Tolomei) est un bâtiment historique situé à Sienne, sur la via Banchi di Sopra, en face de la Piazza Tolomei. Il a été construit par la famille Tolomei, devenue immensément riche dès le XIIè siècle.', 'Florence Bank in Siena (02264).jpg', 'Palais Tolomei (Sienne)', 5),
        // prettier-ignore
        p('Q3747505', 'Fontebranda', 'monument', ['monuments', 'history', 'photo'], 43.31933, 11.3277, 2, 'Fontebranda est l\'une des fontaines de la ville médiévale de Sienne, située dans le terzo de Camollia, dans la contrada de l\'Oca, près de la Porte de Fontebranda.', 'SienaFontebranda1.jpg', 'Fontebranda', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('lucca');
    return {
      city: {
        key: 'lucca',
        name: 'Lucques',
        aliases: ['lucques', 'lucca'],
        center: { latitude: 43.85, longitude: 10.5167 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1282278', 'Cathédrale Saint-Martin', 'church', ['monuments', 'history'], 43.84066, 10.50587, 2, 'La cathédrale de Lucques ou cathédrale Saint-Martin (en italien : Duomo di Lucca ou cattedrale di San Martino) est la cathédrale de la ville de Lucques, en Toscane, en Italie.', 'Dome Lucques Duomo San Martino Lucca.jpg', 'Cathédrale Saint-Martin de Lucques', 24),
        // prettier-ignore
        p('Q762111', 'San Frediano', 'church', ['monuments', 'history'], 43.84611, 10.50472, 2, 'La basilique Saint-Fridien (en italien : Basilica di San Frediano) est une des plus anciennes églises de Lucques, en Toscane, située sur la place homonyme, elle est de style roman toscan.', 'Basilica di San Frediano Lucca.jpg', 'Basilique Saint-Fridien de Lucques', 16),
        // prettier-ignore
        p('Q1067038', 'Place de l\'Amphithéâtre', 'monument', ['monuments', 'history', 'photo'], 43.84535, 10.50615, 2, 'La place de l’Amphithéâtre (italien : piazza dell\'Anfiteatro) est une place de la ville de Lucques en Italie, édifiée sur les restes d\'un ancien amphithéâtre romain du IIe siècle apr. J.-C. , à qui elle doit sa forme elliptique.', 'Lucca Piazza dell’Anfiteatro 2021.jpg', 'Place de l\'Amphithéâtre (Lucques)', 12),
        // prettier-ignore
        p('Q2265902', 'Torre Guinigi', 'monument', ['monuments', 'history', 'photo'], 43.84371, 10.50701, 2, 'La Torre Guinigi est la plus importante tour de la ville de Lucques en Toscane. Elle est accessible par la via Sant\'Andrea, au 45.', 'Torre Guinigi from Torre Torre dell\'Orologio.jpg', 'Torre Guinigi', 12),
        // prettier-ignore
        p('Q2219262', 'Musée du palais Mansi', 'museum', ['museums', 'art'], 43.84361, 10.49917, 2, 'Le musée national du palais Mansi (en italien : Museo Nazionale di palazzo Mansi) est une pinacothèque située à Lucques, en Toscane. Il est situé Via Galli Tassi 43, dans un palais acquis par la famille Mansi en 1616.', 'Palazzo mansi, cortile 02.JPG', 'Musée national du palais Mansi', 10),
        // prettier-ignore
        p('Q3330090', 'Musée de la villa Guinigi de Lucques', 'museum', ['museums', 'art'], 43.84549, 10.51244, 2, 'Le musée de la villa Guinigi de Lucques (Museo Nazionale Guinigi) est un des musées de la ville de Lucques en Toscane, situé dans une villa de la famille Guinigi.', 'Villa guinigi, esterno 02.jpg', 'Musée de la villa Guinigi de Lucques', 8),
        // prettier-ignore
        p('Q93679', 'Église Saint-François', 'church', ['monuments', 'history'], 43.84542, 10.51128, 2, 'La Basilique Saint-François de Lucques est située sur la place du même nom et était attachée à un ancien couvent.', '686LuccaSFrancesco.JPG', 'Basilique Saint-François de Lucques', 7),
        // prettier-ignore
        p('Q3361303', 'Palazzo Ducale', 'monument', ['monuments', 'history', 'photo'], 43.84143, 10.50203, 2, 'Le Palazzo Ducale, appelé aussi Palazzo della Provincia, est un des palais historiques de la ville de Lucques en Toscane.', 'PalazzoDucale-Lucca.jpg', 'Palazzo Ducale (Lucques)', 5),
        // prettier-ignore
        p('Q3360907', 'Palais Pfanner', 'monument', ['monuments', 'history', 'photo'], 43.84615, 10.5033, 2, 'Le Palais Pfanner, ou Palais Controni-Pfanner, est un palais situé dans la ville de Lucques en Toscane, en bordure de son enceinte fortifiée, les Mura di Lucca, accessible par le 33, Via degli Asili.', 'Palazzo pfanner, facciata interna.jpg', 'Palais Pfanner', 4),
        // prettier-ignore
        p('Q3902313', 'Piazza San Martino', 'monument', ['monuments', 'history', 'photo'], 43.8408, 10.50505, 2, 'La Piazza San Martino est une place au centre de la ville de Lucques, dominée principalement par la façade asymétrique de la cathédrale, dédiée à San Martino, avec son haut portique et le clocher.', 'Lucca (8189977084).jpg', 'Piazza San Martino', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('san-gimignano');
    return {
      city: {
        key: 'san-gimignano',
        name: 'San Gimignano',
        aliases: ['san gimignano'],
        center: { latitude: 43.4667, longitude: 11.05 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1097330', 'Collégiale de San Gimignano', 'church', ['monuments', 'history'], 43.46782, 11.04277, 2, 'La Collégiale Santa Maria Assunta (Sainte Marie de l\'Assomption) est le Dôme (la cathédrale) de San Gimignano, situé « Piazza del Duomo » et accessible au sommet d\'une volée de marches.', 'Duomo (San Gimignano).jpg', 'Collégiale de San Gimignano', 12),
        // prettier-ignore
        p('Q1341687', 'SanGimignano1300', 'museum', ['museums', 'art'], 43.4666, 11.04208, 2, 'SanGimignano1300 est un musée historique et artistique, situé dans le centre historique de San Gimignano, inauguré en février 2010.', 'Via Berignano.jpg', 'SanGimignano1300', 9),
        // prettier-ignore
        p('Q1014472', 'Piazza della Cisterna', 'monument', ['monuments', 'history', 'photo'], 43.46742, 11.04365, 2, 'La Piazza della Cisterna est une place située dans le centre historique de San Gimignano, en Toscane. Elle est avec la Piazza del Duomo, l\'une des deux places autour desquelles s\'est développée la ville.', 'Piazza della Cisterna in San Gimignano.jpg', 'Piazza della Cisterna', 8),
        // prettier-ignore
        p('Q1132860', 'Église Sant\'Agostino', 'church', ['monuments', 'history'], 43.4707, 11.04171, 2, 'L\'église Sant\'Agostino de San Gimignano est le second plus grande église de cette ville toscane après la collégiale.', 'San Gimignano 11.jpg', 'Église Sant\'Agostino de San Gimignano', 7),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('arezzo');
    return {
      city: {
        key: 'arezzo',
        name: 'Arezzo',
        aliases: ['arezzo'],
        center: { latitude: 43.4667, longitude: 11.8833 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q2263308', 'Cathédrale San Donato', 'church', ['monuments', 'history'], 43.467, 11.88317, 2, 'La cathédrale San Donato (Cattedrale di San Donato) est le Duomo de la ville toscane d\'Arezzo.', 'Arezzo-cattedrale05.jpg', 'Cathédrale San Donato d\'Arezzo', 18),
        // prettier-ignore
        p('Q1475948', 'Église Santa Maria della Pieve', 'church', ['monuments', 'history'], 43.46487, 11.88359, 2, 'L\'église Santa Maria della Pieve (La Pieve di Santa Maria Assunta o Santa Maria della Pieve ou encore plus simplement la Pieve) est une des églises d\'Arezzo, la plus grande et la plus caractéristique par son campanile dit campanile dalle cento buche (« des…', 'Igreja Santa Maria della Pieve Arezzo.jpg', 'Église Santa Maria della Pieve (Arezzo)', 9),
        // prettier-ignore
        p('Q3661177', 'Maison de Vasari', 'monument', ['monuments', 'history', 'photo'], 43.46895, 11.88025, 2, 'La maison de Vasari (en italien : Casa Vasari) est un bâtiment situé via XX Settembre 55 à Arezzo, résidence familiale du peintre, architecte et historien de l\'art Giorgio Vasari. Elle conserve des pièces ornées de fresques.', 'Casa vasari, ar, salone 01.JPG', 'Maison de Vasari', 8),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('volterra');
    return {
      city: {
        key: 'volterra',
        name: 'Volterra',
        aliases: ['volterra'],
        center: { latitude: 43.4, longitude: 10.866 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q2942519', 'Cathédrale Santa Maria Assunta de Volterra', 'church', ['monuments', 'history'], 43.40176, 10.85892, 2, 'La cathédrale Santa Maria Assunta (en italien Cattedrale di Santa Maria Assunta), encore appelée Dôme de Volterra (Duomo di Volterra) est un édifice religieux italien de style roman remontant au Moyen Âge (XIIe siècle), situé à Volterra en Toscane.', 'Duomo di Volterra.JPG', 'Cathédrale Santa Maria Assunta de Volterra', 12),
        // prettier-ignore
        p('Q3329188', 'Musée étrusque Guarnacci', 'museum', ['museums', 'history'], 43.40083, 10.86425, 2, 'Le musée Guarnacci est l\'un des musées de la ville de Volterra, en Toscane, situé Palazzo Maffei.', 'Museo guarnacci, buccheri.JPG', 'Musée Guarnacci', 9),
        // prettier-ignore
        p('Q3748707', 'Forteresse Médicis', 'monument', ['monuments', 'history', 'photo'], 43.39997, 10.86525, 2, 'La forteresse de Volterra (en italien : Fortezza di Volterra) est une ancienne forteresse établie sur la colline dominant la ville de Volterra, dans la province de Pise en Toscane.', 'Volterra Fortezza Medicea 001.JPG', 'Forteresse Médicis (Volterra)', 3),
        // prettier-ignore
        p('Q3361347', 'Palazzo Viti', 'museum', ['museums', 'history'], 43.40261, 10.86083, 2, 'Le Palazzo Viti (ou palazzo Incontri-Viti) est un palais de Volterra en Toscane, situé au centre de la ville médiévale, au 41, via dei Sarti.', '869VolterraPalIncontriViti.JPG', 'Palazzo Viti', 3),
        // prettier-ignore
        p('Q3181094', 'Pinacothèque communale de Volterra', 'museum', ['museums', 'art'], 43.4, 10.86417, 2, 'La pinacothèque de Volterra est le musée communal et la pinacothèque de Volterra en province de Pise de la Toscane (Italie). Il est notable par la présence de la Descente de croix de Rosso Fiorentino. Elle est située dans le Palazzo Minucci-Solaini', 'Volterra-pinacoteca.jpg', 'Pinacothèque communale (Volterra)', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('cortona');
    return {
      city: {
        key: 'cortona',
        name: 'Cortone',
        aliases: ['cortone', 'cortona'],
        center: { latitude: 43.2667, longitude: 11.9833 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q3635749', 'Église Santa Margherita', 'church', ['monuments', 'history'], 43.27654, 11.99237, 2, 'La basilique Sainte- Marguerite est une église catholique romaine de style néo-gothique, située à l\'extérieur de la ville de Cortone, en Italie, dédiée à une sainte originaire de la ville, Marguerite de Cortone.', 'Cortona, basilica di santa margherita, esterno 01.jpg', 'Basilique Sainte-Marguerite de Cortone', 6),
        // prettier-ignore
        p('Q3330320', 'Musée diocésain à Cortone', 'museum', ['museums', 'art'], 43.27213, 11.98315, 2, 'Le musée diocésain de Cortone est un musée d\'art situé sur la Piazza del Duomo 1, à Cortone, dans la province d\'Arezzo, en Toscane. Il est installé dans l\'ancienne Église del Gesù.', 'Cortona, museo diocesano, esterno 01.jpg', 'Musée diocésain (Cortone)', 5),
        // prettier-ignore
        p('Q3670043', 'Église Saint-François de Cortone', 'church', ['monuments', 'history'], 43.27524, 11.98685, 2, 'L’église Saint-François (italien : chiesa di San Francesco) est un édifice religieux catholique du XIIe siècle situé à Cortone, en Italie. Elle est construite à la demande du frère Elia Coppi.', 'Cortona, san francesco, esterno 03.jpg', 'Église Saint-François de Cortone', 4),
        // prettier-ignore
        p('Q3674002', 'Église Santa Maria delle Grazie al Calcinaio (Cortona)', 'church', ['monuments', 'history'], 43.27031, 11.98674, 2, 'L\'église Santa Maria delle Grazie al Calcinaio (en français, « église Sainte-Marie des Grâces au chaufournier ») est une église catholique située à Calcinaio en contrebas de la ville de Cortone, en province d\'Arezzo.', 'Cortona, madonna del calcinaio, esterno 03.jpg', 'Église Santa Maria delle Grazie al Calcinaio (Cortona)', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('val-dorcia');
    return {
      city: {
        key: 'val-dorcia',
        name: 'Pienza et le Val d’Orcia',
        aliases: ['pienza', 'val d orcia', 'montalcino', 'bagno vignoni', 'san quirico d orcia'],
        center: { latitude: 43.0786, longitude: 11.6789 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q217449', 'Val d\'Orcia', 'monument', ['monuments', 'history', 'photo'], 43.06667, 11.55, 3, 'Le val d\'Orcia est une vaste vallée italienne traversée par la rivière Orcia qui lui donne son nom.', 'Val d\'orcia -pienza.JPG', 'Val d\'Orcia', 41),
        // prettier-ignore
        p('Q1247143', 'Abbaye territoriale Santa Maria de Monte Oliveto Maggiore', 'church', ['monuments', 'history'], 43.17528, 11.54417, 2, 'L\'abbaye territoriale Santa Maria de Monte Oliveto Maggiore (en italien : abbazia territoriale di Monte Oliveto Maggiore ou Monteoliveto Maggiore, et en latin : Territorialis Abbatia S.', 'MonteOlivieto.jpg', 'Abbaye territoriale Santa Maria de Monte Oliveto Maggiore', 21),
        // prettier-ignore
        p('Q620729', 'Dôme de Pienza', 'church', ['monuments', 'history'], 43.07633, 11.67914, 2, 'Le Dôme de Pienza (concattedrale di Santa Maria Assunta) est l\'édifice religieux le plus important de Pienza, en province de Sienne, appartenant au diocèse de Montepulciano-Chiusi-Pienza.', 'Dom Fassade3- s.jpg', 'Dôme de Pienza', 14),
        // prettier-ignore
        p('Q1883452', 'Église San Biagio', 'church', ['monuments', 'history'], 43.09077, 11.77461, 2, 'L’église San Biagio (Chiesa di San Biagio ou, en raison de sa monumentalité, Tempio di San Biagio) est une église de culte catholique située à environ un kilomètre au sud-ouest sous les fortifications de la ville de Montepulciano, dans la province de…', 'SBiagio von SO2- s.jpg', 'Église San Biagio de Montepulciano', 12),
        // prettier-ignore
        p('Q2942726', 'Église paroissiale de Montepulciano', 'church', ['monuments', 'history'], 43.09236, 11.78084, 2, 'La cathédrale de Montepulciano est une église catholique romaine de Montepulciano, en Italie. Il s\'agit de la cathédrale du diocèse de Montepulciano-Chiusi-Pienza.', 'Duomo di montepulciano, esterno 01.jpg', 'Cathédrale de Montepulciano', 9),
        // prettier-ignore
        p('Q334276', 'Abbaye de Sant\'Antimo', 'church', ['monuments', 'history'], 42.99964, 11.51564, 2, 'L\'abbaye de Sant\'Antimo est une abbaye romane, située près de Montalcino (sur la frazione Castelnuovo dell\'Abate), en Toscane dans la province de Sienne (Italie).', 'Abbazia di Sant\'Antimo - 01.jpg', 'Abbaye de Sant\'Antimo', 7),
        // prettier-ignore
        p('Q2942724', 'Cathédrale de Montalcino', 'church', ['monuments', 'history'], 43.05875, 11.4877, 2, 'La cathédrale de Montalcino est une église catholique romaine de Montalcino, en Italie. Il s\'agit d\'une cocathédrale de l\'archidiocèse de Sienne-Colle di Val d\'Elsa-Montalcino.', 'Montalcino - Duomo di Montalcino - 2025-09-02 12-54-05 017.jpg', 'Cathédrale de Montalcino', 6),
        // prettier-ignore
        p('Q27889399', 'Forteresse médicéenne', 'monument', ['monuments', 'history', 'photo'], 43.09083, 11.77972, 2, 'La forteresse médicéenne (en italien : Fortezza Medicea) est un édifice militaire de l\'ancienne république de Sienne situé dans la commune de Montepulciano (province de Sienne) en Toscane.', 'Fortezza di Montepulciano.jpg', 'Forteresse médicéenne (Montepulciano)', 3),
        // prettier-ignore
        p('Q3388250', 'Pieve di Corsignano', 'monument', ['monuments', 'history', 'photo'], 43.07701, 11.67137, 2, 'La Pieve di Corsignano ou église Saint-Vital-et-Saint-Modeste (Pieve dei Santi Vito e Modesto en italien) est une église romane située sur le territoire de la commune italienne de Pienza, en Toscane.', 'Pieve di Corsignano.JPG', 'Pieve di Corsignano', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('montepulciano');
    return {
      city: {
        key: 'montepulciano',
        name: 'Montepulciano',
        aliases: ['montepulciano'],
        center: { latitude: 43.1, longitude: 11.7833 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1883452', 'Église San Biagio', 'church', ['monuments', 'history'], 43.09077, 11.77461, 2, 'L’église San Biagio (Chiesa di San Biagio ou, en raison de sa monumentalité, Tempio di San Biagio) est une église de culte catholique située à environ un kilomètre au sud-ouest sous les fortifications de la ville de Montepulciano, dans la province de…', 'SBiagio von SO2- s.jpg', 'Église San Biagio de Montepulciano', 12),
        // prettier-ignore
        p('Q2942726', 'Église paroissiale de Montepulciano', 'church', ['monuments', 'history'], 43.09236, 11.78084, 2, 'La cathédrale de Montepulciano est une église catholique romaine de Montepulciano, en Italie. Il s\'agit de la cathédrale du diocèse de Montepulciano-Chiusi-Pienza.', 'Duomo di montepulciano, esterno 01.jpg', 'Cathédrale de Montepulciano', 9),
        // prettier-ignore
        p('Q27889399', 'Forteresse médicéenne', 'monument', ['monuments', 'history', 'photo'], 43.09083, 11.77972, 2, 'La forteresse médicéenne (en italien : Fortezza Medicea) est un édifice militaire de l\'ancienne république de Sienne situé dans la commune de Montepulciano (province de Sienne) en Toscane.', 'Fortezza di Montepulciano.jpg', 'Forteresse médicéenne (Montepulciano)', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('chianti');
    return {
      city: {
        key: 'chianti',
        name: 'Chianti',
        aliases: ['chianti', 'greve in chianti', 'radda in chianti', 'castellina in chianti'],
        center: { latitude: 43.5833, longitude: 11.3167 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q2878647', 'Badia a Passignano', 'church', ['monuments', 'history'], 43.5773, 11.2475, 2, 'Badia a Passignano est plus précisément le lieu de l\'abbaye Saint-Michel-Archange de Passignano (en italien : l\'Abbazia di San Michele Arcangelo a Passignano), aujourd\'hui la désignation d\'une frazione de la commune de Tavarnelle Val di Pesa dans la…', 'Badiapassignao.jpg', 'Abbaye de Saint Michel (Passignano)', 8),
        // prettier-ignore
        p('Q1083021', 'Villa Medicea di Lappeggi', 'monument', ['monuments', 'history', 'photo'], 43.71417, 11.30973, 2, 'La Villa Medicea di Lappeggi (ou Appeggio ou La Peggio) est une villa médicéenne qui se situe entre les localités d\'Antella et Grassina, frazioni de Bagno a Ripoli, au proche sud-est de Florence.', 'Villa di lappeggi, 00.JPG', 'Villa Medicea di Lappeggi', 6),
        // prettier-ignore
        p('Q2970958', 'Château de Verrazzano', 'monument', ['monuments', 'history', 'photo'], 43.6016, 11.2852, 2, 'Le château de Verrazzano est situé sur la commune de Greve in Chianti en Toscane, à 348 mètres d\'altitude.', 'Verrazzano Castle.jpg', 'Château de Verrazzano', 5),
        // prettier-ignore
        p('Q952641', 'Florence American Cemetery and Memorial', 'monument', ['monuments', 'history', 'photo'], 43.69153, 11.20821, 2, 'Le cimetière américain de Florence (en anglais : Florence American Cemetery and Memorial) est un cimetière militaire américain de la Seconde Guerre mondiale, situé à 12 kilomètres au sud de Florence en Italie. 4 402 soldats américains, appartenant pour la…', 'Florence American Cemetery and Memorial 5.jpg', 'Cimetière américain de Florence', 5),
        // prettier-ignore
        p('Q672935', 'Fonte della Fata Morgana', 'monument', ['monuments', 'history', 'photo'], 43.73176, 11.27873, 2, 'La Source de la Fata Morgana est un petit bâtiment du XVIe siècle, isolé à la campagne, à proximité de Grassina dans la commune de Bagno a Ripoli, dans la Province de Florence.', 'Fonte della fata morgana, esterno 00,0.jpg', 'Fonte della Fata Morgana', 4),
        // prettier-ignore
        p('Q1634195', 'Musée Giuliano Ghelli de San Casciano', 'museum', ['museums', 'art'], 43.65761, 11.18461, 2, 'Le Musée Giuliano Ghelli ou Musée de San Casciano est un musée situé à l\'intérieur du couvent de l\'église Santa Maria del Gesù o del Suffragio à San Casciano in Val di Pesa, dans l’aire de la ville métropolitaine de Florence.', 'Museo san casciano.jpg', 'Musée Giuliano Ghelli de San Casciano', 3),
        // prettier-ignore
        p('Q3904682', 'Pieve di San Pancrazio', 'church', ['monuments', 'history'], 43.62713, 11.14079, 2, 'La piève de San Pancrazio est une église catholique située à San Pancrazio, un hameau de la municipalité de San Casciano in Val di Pesa, dans la Ville métropolitaine de Florence, dans l\'archidiocèse de Florence.', 'Pieve di San Pancrazio(San Casciano).jpg', 'Pieve di San Pancrazio', 3),
        // prettier-ignore
        p('Q370713', 'Tumulus de Montecalvario', 'monument', ['monuments', 'history', 'photo'], 43.4725, 11.2838, 2, 'Le tumulus de Montecalvario est une tombe étrusque à tumulus datant des VIIe et VIe siècles av. J.-C. et située dans la commune de Castellina in Chianti (province de Sienne) en Toscane.', 'Tombacastellinaes.jpg', 'Tumulus de Montecalvario', 3),
        // prettier-ignore
        p('Q3558673', 'Villa Medicea di Lilliano', 'monument', ['monuments', 'history', 'photo'], 43.7191, 11.3083, 2, 'La Villa Medicea di Lilliano est une villa médicéenne qui se situe sur une colline de la commune de Bagno a Ripoli, non loin de la Villa Medicea di Lappeggi.', 'Villa di lilliano 10.JPG', 'Villa Medicea di Lilliano', 3),
        // prettier-ignore
        p('Q3558676', 'Villa Medicea di Mezzomonte', 'monument', ['monuments', 'history', 'photo'], 43.7154, 11.2599, 2, 'La Villa Medicea di Mezzomonte ou Villa Corsini a Mezzomonte, est une villa médicéenne qui se situe dans une petite frazione de la campagne d\'Impruneta, en Chianti florentin.', 'Mezzomonte.jpg', 'Villa Medicea di Mezzomonte', 3),
        // prettier-ignore
        p('Q4012748', 'Villa de Mondeggi', 'monument', ['monuments', 'history', 'photo'], 43.70444, 11.31778, 2, 'La Villa de Mondeggi est une villa située au sud de Florence, à l\'intersection des territoires des communes de Bagno a Ripoli, Impruneta et Greve in Chianti.', 'Villa di Mondeggi - Facciata.jpg', 'Villa de Mondeggi', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('pistoia');
    return {
      city: {
        key: 'pistoia',
        name: 'Pistoia',
        aliases: ['pistoia'],
        center: { latitude: 43.9333, longitude: 10.9167 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q2557858', 'Dôme de Pistoie', 'church', ['monuments', 'history'], 43.93322, 10.9179, 2, 'La cathédrale de Pistoie ou cathédrale Saint-Zénon (Duomo di Pistoia ou Cattedrale di San Zeno en italien) est le principal édifice religieux de la ville de Pistoie, en Toscane. Il est situé sur la piazza del Duomo dans le centre de la ville médiévale.', 'Pistoia -Duomo, esterno-.JPG', 'Dôme de Pistoie', 19),
        // prettier-ignore
        p('Q1148335', 'Pieve Sant\'Andrea', 'church', ['monuments', 'history'], 43.93553, 10.91428, 2, 'La pieve Sant\'Andrea de Pistoia, est une église du VIIIe siècle dédiée à l\'apôtre saint André. La structure fait partie du diocèse de Pistoia.', 'Pistoia, sant\'andrea, esterno, facciata 02.jpg', 'Pieve Sant\'Andrea de Pistoia', 11),
        // prettier-ignore
        p('Q1248729', 'Cimetière militaire brésilien de Pistoia', 'monument', ['monuments', 'history', 'photo'], 43.94503, 10.94321, 2, 'Le cimetière militaire brésilien de Pistoia est un ancien cimetière militaire brésilien de la Seconde Guerre mondiale, situé dans la région Toscane en Italie. Il se trouve en périphérie de la ville de Pistoia.', 'Pistoia, Monumento votivo militare brasiliano, 1967, 02,1.jpg', 'Cimetière militaire brésilien de Pistoia', 10),
        // prettier-ignore
        p('Q3636817', 'Baptistère de Pistoia', 'church', ['monuments', 'history'], 43.93311, 10.91709, 2, 'Le baptistère de Pistoia (Battistero di San Giovanni in Corte ou Ritondo de Pistoia) se trouve dans le centre historique, piazza del Duomo, en face de la cathédrale.', 'Pistoia, antico palazzo dei Vescovi, interno, sovrapportico del duomo, veduta verso il battistero-edit.jpg', 'Baptistère de Pistoia', 7),
        // prettier-ignore
        p('Q1115358', 'Basilique de Notre-Dame de l\'humilité', 'church', ['monuments', 'history'], 43.93278, 10.91417, 2, 'La basilique de Notre-Dame-de-l\'Humilité (Basilica della Madonna dell\'Umiltàde en italien) de Pistoia en Toscane est une basilique mineure et un sanctuaire dédié à la Vierge Marie.', 'Pistoia, basilica della Madonna dell\'Umiltà (01).jpg', 'Basilique de Notre-Dame-de-l\'Humilité', 6),
        // prettier-ignore
        p('Q1115774', 'Église Saint-Jean-hors-les-murs', 'church', ['monuments', 'history'], 43.93201, 10.91649, 2, 'L\'église Saint-Jean-hors-les-murs (Chiesa di San Giovanni Fuorcivitas en italien) est un complexe religieux de style roman important dans le centre de Pistoia.', 'Pistoia, chiesa di San Giovanni Fuorcivitas (01).jpg', 'Église Saint-Jean-hors-les-murs', 5),
        // prettier-ignore
        p('Q3748713', 'Forteresse Santa Barbara', 'monument', ['monuments', 'history', 'photo'], 43.92913, 10.92263, 2, 'La forteresse Santa Barbara (en italien : Fortezza Santa Barbara), est une ancienne fortification qui est située dans la commune de Pistoia, dans la province de Pistoia en Toscane.', 'Pistoia, fortezza di santa barbara, ingresso, ponte su fossato 01.jpg', 'Forteresse Santa Barbara', 4),
        // prettier-ignore
        p('Q3670080', 'Église San Francesco de Pistoia', 'church', ['monuments', 'history'], 43.93524, 10.91219, 2, 'L’église San Francesco est un lieu de culte catholique de la ville de Pistoia, située sur la place San Francesco, et siège de la paroisse du même nom affiliée aux prêtres du Sacré-Cœur de Jésus.', 'Pistoia, san francesco, esterno 01.jpg', 'Église San Francesco de Pistoia', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('prato');
    return {
      city: {
        key: 'prato',
        name: 'Prato',
        aliases: ['prato'],
        center: { latitude: 43.88, longitude: 11.0983 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1236622', 'Cathédrale de Prato', 'church', ['monuments', 'history'], 43.88194, 11.09778, 2, 'La cathédrale de Prato ou cathédrale Saint-Étienne (en italien : cattedrale di Santo Stefano) est le Duomo de la ville de Prato dans le nord de la Toscane, en Italie. Elle est la cathédrale du diocèse de Prato.', 'Piazza del Duomo e Cattedrale Santo Stefano Prato.jpg', 'Cathédrale de Prato', 15),
        // prettier-ignore
        p('Q1089361', 'Château de l\'Empereur', 'monument', ['monuments', 'history', 'photo'], 43.87888, 11.09866, 2, 'Le château de l\'Empereur (en italien, Castello dell\'Imperatore) est un château de style souabe du XIIIe siècle situé à Prato (10 km de Florence) en Toscane (Italie).', 'Prato, Castello dell\'imperatore, da S-E.jpg', 'Château de l\'Empereur', 8),
        // prettier-ignore
        p('Q1248706', 'Sanctuaire Notre-Dame-du-Lys', 'church', ['monuments', 'history'], 43.88, 11.09833, 2, 'Le sanctuaire Notre-Dame-du-Lys (en italien : Santuario di Nostra Signora del Giglio, en lombard : Santüari d\'la Madóna del Gìgliu) est une église du XVIIe siècle située sur le territoire de la commune de Prato, dans la province de Prato en Toscane, en…', 'Madonna del Giglio sanctuary 3.jpg', 'Sanctuaire Notre-Dame-du-Lys de Prato', 8),
        // prettier-ignore
        p('Q830233', 'Museo della Deportazione e Resistenza', 'museum', ['museums', 'history'], 43.92317, 11.09251, 2, 'Le Museo e Centro di Documentazione della Deportazione e Resistenza (« musée et centre de documentation de la Déportation et de la Résistance italienne ») est un musée à Prato, en Italie, consacré à l\'histoire du fascisme, son apparition et son arrivée au…', 'Museo della Deportazione 3.JPG', 'Museo della Deportazione', 7),
        // prettier-ignore
        p('Q2946179', 'Centro per l\'arte contemporanea Luigi Pecci', 'museum', ['museums', 'art'], 43.86103, 11.10893, 2, 'Le Centro per l\'arte contemporanea Luigi Pecci ( Centre pour l\'art contemporain Luigi-Pecci) de Prato près de Florence est le plus important musée d\'art contemporain en Toscane et un centre majeur de cet art en Italie et en Europe.', 'Raggi di luce riflessi.jpg', 'Centro per l\'arte contemporanea Luigi Pecci', 5),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('livorno');
    return {
      city: {
        key: 'livorno',
        name: 'Livourne',
        aliases: ['livourne', 'livorno'],
        center: { latitude: 43.55, longitude: 10.3167 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q3961371', 'Synagogue de Livourne', 'church', ['monuments', 'history'], 43.54899, 10.30912, 2, 'La synagogue de Livourne ou Tempio Maggiore est une synagogue historique de Livourne, en Italie, construite en 1603, partiellement détruite pendant la Seconde Guerre mondiale et reconstruite sous une forme différente entre 1958 et 1962.', 'Edificio di livorno 02.JPG', 'Synagogue de Livourne', 8),
        // prettier-ignore
        p('Q3748715', 'Vieille Forteresse', 'monument', ['monuments', 'history', 'photo'], 43.55192, 10.30294, 2, 'La Vieille Forteresse (en italien : Fortezza Vecchia), est une fortification située à la limite du port de Livourne, dans la province de Livourne en Toscane.', 'Livorno, fortezza vecchia 03.jpg', 'Vieille Forteresse', 8),
        // prettier-ignore
        p('Q3949801', 'Sanctuaire de Montenero', 'monument', ['monuments', 'history', 'photo'], 43.49277, 10.34898, 2, 'Le sanctuaire Notre-Dame-des-Grâces de Livourne (en italien : santuario della Madonna delle Grazie), aussi connu sous le nom de sanctuaire de Montenero (santuario di Montenero) en raison de sa situation sur le mont Nero, est un complexe religieux de…', 'Santuario di montenero 01.JPG', 'Sanctuaire de Montenero', 6),
        // prettier-ignore
        p('Q1131717', 'Temple de la Congrégation hollandaise-allemande', 'church', ['monuments', 'history'], 43.54863, 10.31247, 2, 'Le temple de la Congrégation hollandaise-allemande, plus simplement connu comme l‘Église des Hollandais, est une église protestante situé à Livourne en Italie. Ce lieu de culte protestant témoigne du climat interculturel qui régnait à Livourne au XIXe siècle.', 'Livorno, chiesa olandese nel 2008.jpg', 'Temple de la Congrégation hollandaise-allemande', 6),
        // prettier-ignore
        p('Q3739193', 'Phare de Livourne', 'monument', ['monuments', 'history', 'photo'], 43.54378, 10.29483, 2, 'Le phare de Livourne (en italien : Faro di Livorno) est un grand phare actif situé sur le front de mer de Livourne (province de Livourne), dans la région de Toscane en Italie. Il est géré par la Marina Militare.', 'Fanale dei Pisani 2013.jpg', 'Phare de Livourne', 5),
        // prettier-ignore
        p('Q3672904', 'Église Sainte-Catherine', 'church', ['monuments', 'history'], 43.5549, 10.30823, 2, 'L\'église Sainte-Catherine de Livourne est l\'une des églises catholique de la ville de Livourne, celle dédiée à sainte Catherine de Sienne ; elle est située Piazza dei Domenicani de la Venezia Nuova, le quartier du réseau de canaux-douves de la forteresse…', 'Chiesa Santa Caterina, Livorno.jpg', 'Église Sainte-Catherine de Livourne', 5),
        // prettier-ignore
        p('Q3867777', 'Musée civique Giovanni-Fattori', 'museum', ['museums', 'art'], 43.5354, 10.3054, 2, 'Le musée civique Giovanni Fattori (en italien : Museo civico Giovanni Fattori) est un musée d\'art situé via San Jacopo in Acquaviva Livorno à Livourne, en Italie.', 'Livorno Villa Mimbelli.JPG', 'Musée civique Giovanni Fattori', 4),
        // prettier-ignore
        p('Q3673780', 'Église Santa Maria del Soccorso', 'church', ['monuments', 'history'], 43.54556, 10.31648, 2, 'L\'église Santa Maria del Soccorso (en italien : Chiesa di santa Maria del Soccorso) est un édifice religieux catholique situé piazza della Vittoria de Livourne, en Italie centrale.', 'Chiesa Santa Madonna del Soccorso, Livorno.jpg', 'Église Santa Maria del Soccorso (Livourne)', 4),
        // prettier-ignore
        p('Q3678246', 'Cisternone', 'monument', ['monuments', 'history', 'photo'], 43.55251, 10.31957, 2, 'Le Cisternone, ou Gran Conserva, est une citerne monumentale de style néoclassique construite dans la première moitié du XIXe siècle par l\'architecte Pasquale Poccianti, pour l\'approvisionnement en eau de Livourne.', 'Cisternone Livorno.jpg', 'Cisternone', 3),
        // prettier-ignore
        p('Q3516750', 'Teatro Carlo Goldoni', 'monument', ['localCulture', 'monuments'], 43.546, 10.3134, 2, 'Le théâtre Carlo-Goldoni (en italien, Teatro Carlo Goldoni) est le plus important théâtre de Livourne.', 'Teatro Goldoni, Livorno.jpg', 'Teatro Carlo-Goldoni (Livourne)', 3),
        // prettier-ignore
        p('Q3995426', 'Tour de Magnale', 'monument', ['monuments', 'history', 'photo'], 43.56596, 10.30625, 2, 'La tour de Magnale (en italien : Torre del Magnale), parfois appelée Torraccia, est une ancienne tour de guet qui se trouvait à l\'intérieur du port de Livourne dans la province de Livourne en Toscane.', 'Giovanni Fattori 024.jpg', 'Tour de Magnale', 3),
        // prettier-ignore
        p('Q3995428', 'Tour du Marzocco', 'monument', ['monuments', 'history', 'photo'], 43.56631, 10.30401, 2, 'La tour du Marzocco (en italien : Torre del Marzocco), est une ancienne tour de guet datant du XVe siècle située dans le port de Livourne, dans la province de Livourne en Toscane.', 'Torre del Marzocco, Livorno 3.jpg', 'Tour du Marzocco', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('versilia');
    return {
      city: {
        key: 'versilia',
        name: 'Viareggio et la Versilia',
        aliases: ['viareggio', 'versilia', 'forte dei marmi', 'pietrasanta'],
        center: { latitude: 43.8667, longitude: 10.2333 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q1236114', 'Lac Massaciuccoli', 'monument', ['monuments', 'history', 'photo'], 43.83333, 10.33333, 2, 'Le lac de Massaciuccoli (italien : lago di Massaciuccoli) est un lac de la province de Lucques, dans la région Toscane, en Italie.', 'Massaciuccoli lake overview.jpg', 'Lac de Massaciuccoli', 10),
        // prettier-ignore
        p('Q3716379', 'Cathédrale de Pietrasanta', 'church', ['monuments', 'history'], 43.95707, 10.2321, 2, 'La cathédrale de Pietrasanta, dite San Martino, Duomo di Pietrasanta ou Collegiata di San Martino, est un édifice religieux construit à Pietrasanta en Toscane entre 1223 et 1453.', 'Pietrasanta Duomo.jpg', 'Cathédrale de Pietrasanta', 7),
        // prettier-ignore
        p('Q4012446', 'Villa Puccini', 'monument', ['monuments', 'history', 'photo'], 43.83251, 10.30605, 2, 'La Villa Puccini est un musée situé à Torre del Lago Puccini en Italie. Il est dédié au compositeur Giacomo Puccini et est aménagé dans la villa qu\'il avait fait construire en 1899.', 'Villa puccini di torre del lago 01.JPG', 'Villa Puccini', 4),
        // prettier-ignore
        p('Q3672433', 'Église Saint-André de Viareggio', 'church', ['monuments', 'history'], 43.86737, 10.24724, 2, 'L’église Saint-André de Viareggio (en italien Chiesa di Sant’Andrea) est une église catholique située à Viareggio, en Toscane, en Italie. Antoine-Marie Pucci y a été inhumé. L’église a été élevée au statut de basilique mineure en juin 1963.', 'Viareggio, chiesa di sant\'andrea, veduta.JPG', 'Église Saint-André de Viareggio', 4),
        // prettier-ignore
        p('Q16555231', 'Phare de Viareggio', 'monument', ['monuments', 'history', 'photo'], 43.85797, 10.2373, 2, 'Le nouveau phare de Viareggio (en italien : Faro di Viareggio) est un phare actif situé à l\'entrée du port de Viareggio (province de Lucques), dans la région de Toscane en Italie. Il est géré par la Marina Militare.', 'Faro - panoramio.jpg', 'Phare de Viareggio (1993)', 3),
        // prettier-ignore
        p('Q4011827', 'Tenuta Reale', 'monument', ['monuments', 'history', 'photo'], 43.84361, 10.26611, 2, 'La villa Borbone ou Tenuta Reale, est un domaine situé dans la ville italienne de Viareggio. Elle a été construite sur le Viale dei Tigli qui relie la ville balnéaire au hameau de Torre del Lago.', 'Viareggio, villa borbone, ext. 02.JPG', 'Tenuta Reale (Viareggio)', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('elba');
    return {
      city: {
        key: 'elba',
        name: 'Île d’Elbe',
        aliases: ['ile d elbe', 'elba', 'portoferraio'],
        center: { latitude: 42.78, longitude: 10.275 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q16555250', 'Phare de Capo Focardo', 'monument', ['monuments', 'history', 'photo'], 42.75437, 10.40967, 2, 'Le phare de Capo Focardo (en italien : Faro di Capo Focardo) est un phare actif situé à la pointe sud-est du golfe de Porto Azzurro commune de l\'île d\'Elbe (province de Livourne), dans la région de Toscane en Italie.', 'Forte focardo.jpg', 'Phare de Capo Focardo', 4),
        // prettier-ignore
        p('Q16555281', 'Phare de Portoferraio', 'monument', ['monuments', 'history', 'photo'], 42.81635, 10.33406, 2, 'Le phare de Portoferraio (en italien : Faro di Portoferraio et aussi Faro del Forte Stella) est un phare actif situé sur le rempart nord de l\'ancien Fort Stella à Portoferraio, une commune de l\'île d\'Elbe (province de Livourne), dans la région de Toscane…', 'Portoferraio Lighthouse 01.jpg', 'Phare de Portoferraio', 4),
        // prettier-ignore
        p('Q4012768', 'Villa Napoleonica', 'monument', ['monuments', 'history', 'photo'], 42.78553, 10.28039, 2, 'La Villa Napoleonica (ou Villa San Martino) est l\'une des deux résidences occupées à Portoferraio par Napoléon Bonaparte pendant son exil sur l\'Île d\'Elbe, où elle était sa résidence d\'été.', 'Villa di San Martino 01.jpg', 'Villa Napoleonica', 4),
        // prettier-ignore
        p('Q3748572', 'Fort Longone', 'monument', ['monuments', 'history', 'photo'], 42.76502, 10.40243, 2, 'Le fort Longone, (en italien : Forte Longone ou Forte di Longone, également connu sous le nom de forte di San Giacomo et au XVIIe siècle sous le nom de forte Benaventano car le superviseur de la construction du fort était le cinquième comte de Benavente…', 'Forte longone 01.jpg', 'Fort Longone', 3),
        // prettier-ignore
        p('Q24937495', 'Lo Spino', 'monument', ['monuments', 'history', 'photo'], 42.74713, 10.18193, 2, 'La petite nécropole de Lo Spino est un ensemble de tombes du début de l\'Âge du fer situées sur l\'île d\'Elbe, sur le plateau surplombant Seccheto, une frazione de la commune de Campo nell\'Elba, dans la province de Livourne, en Toscane, en Italie.', 'Lo Spino (Elba).jpg', 'Lo Spino', 3),
        // prettier-ignore
        p('Q3950680', 'Sassi Ritti', 'monument', ['monuments', 'history', 'photo'], 42.74694, 10.19649, 2, 'Le petit complexe mégalithique de Sassi Ritti est situé sur l\'île d\'Elbe, non loin de San Piero in Campo, une frazione de la commune de Campo nell\'Elba, en Toscane, en Italie.', 'Sassi Ritti (Elba Island).jpg', 'Sassi Ritti', 3),
        // prettier-ignore
        p('Q3966668', 'Spiaggia di Fetovaia', 'beach', ['beaches', 'water'], 42.73282, 10.15365, 2, 'La plage de Fetovaia est une plage de l\'île d\'Elbe (Toscane) située dans la partie sud-ouest de l\'île.', 'Aerial image of Fetovaia (view from the southeast).jpg', 'Plage de Fetovaia', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('maremma');
    return {
      city: {
        key: 'maremma',
        name: 'Grosseto et la Maremme',
        aliases: ['grosseto', 'maremme', 'maremma', 'pitigliano', 'saturnia', 'monte argentario'],
        center: { latitude: 42.7722, longitude: 11.1089 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q217449', 'Val d\'Orcia', 'monument', ['monuments', 'history', 'photo'], 43.06667, 11.55, 3, 'Le val d\'Orcia est une vaste vallée italienne traversée par la rivière Orcia qui lui donne son nom.', 'Val d\'orcia -pienza.JPG', 'Val d\'Orcia', 41),
        // prettier-ignore
        p('Q949846', 'Jardin des Tarots', 'park', ['nature', 'family'], 42.4259, 11.46639, 2, 'Le jardin des Tarots (Giardino dei Tarocchi) est un environnement d’art constitué de sculptures monumentales et situé à Garavicchio de Pescia Fiorentina, une frazione de Capalbio en province de Grosseto, en Toscane.', 'Niki de saint-phalle, giardino dei tarocchi, ingresso 02.JPG', 'Jardin des Tarots', 15),
        // prettier-ignore
        p('Q546547', 'Cosa', 'monument', ['monuments', 'history', 'photo'], 42.41083, 11.28639, 2, 'Cosa est une cité antique d\'Étrurie fondée comme colonie romaine en 273 av. J.-C., située sur le littoral de la mer Tyrrhénienne, dans l\'actuelle commune italienne d\'Orbetello (frazione d\'Ansedonia) en Toscane.', 'Cosa10.jpg', 'Cosa (colonie romaine)', 11),
        // prettier-ignore
        p('Q2942679', 'Cathédrale de Grosseto', 'church', ['monuments', 'history'], 42.75995, 11.11387, 2, 'La cathédrale de Grosseto ou cathédrale Saint-Laurent (en italien : duomo di Grosseto, cattedrale di San Lorenzo), est une église catholique romaine de Grosseto, en Italie. Il s\'agit de la cathédrale du diocèse de Grosseto.', 'Duomo di grosseto, esterno 01.JPG', 'Cathédrale de Grosseto', 10),
        // prettier-ignore
        p('Q992867', 'Cathédrale de Massa Marittima', 'church', ['monuments', 'history'], 43.04969, 10.88794, 2, 'La cathédrale de Massa Marittima ou cathédrale Saint-Cerbone (en italien : cattedrale di San Cerbone) est une église catholique romaine de Massa Marittima, en Italie. Il s\'agit de la cathédrale du diocèse de Massa Marittima-Piombino.', 'Massa Marittima - Cattedrale di San Cerbone - 2025-09-06 21-10-08 001-556.jpg', 'Cathédrale de Massa Marittima', 10),
        // prettier-ignore
        p('Q2942756', 'Cathédrale de Pitigliano', 'church', ['monuments', 'history'], 42.63361, 11.66609, 2, 'La cathédrale de Pitigliano est une église catholique romaine de Pitigliano, en Italie. Il s\'agit de la cathédrale du diocèse de Pitigliano-Sovana-Orbetello.', 'Duomo di Pitigliano2.jpg', 'Cathédrale de Pitigliano', 10),
        // prettier-ignore
        p('Q2250521', 'Lagune d\'Orbetello', 'monument', ['monuments', 'history', 'photo'], 42.4375, 11.19417, 2, 'La lagune d\'Orbetello est une lagune côtière de la mer Tyrrhénienne en Toscane, dans la Maremme de la province de Grosseto.', 'Orbetello - Dettaglio laguna 2.JPG', 'Lagune d\'Orbetello', 8),
        // prettier-ignore
        p('Q334276', 'Abbaye de Sant\'Antimo', 'church', ['monuments', 'history'], 42.99964, 11.51564, 2, 'L\'abbaye de Sant\'Antimo est une abbaye romane, située près de Montalcino (sur la frazione Castelnuovo dell\'Abate), en Toscane dans la province de Sienne (Italie).', 'Abbazia di Sant\'Antimo - 01.jpg', 'Abbaye de Sant\'Antimo', 7),
        // prettier-ignore
        p('Q1511854', 'Abbaye San Salvatore', 'church', ['monuments', 'history'], 42.88237, 11.67633, 2, 'L\'abbaye Saint-Sauveur située dans la ville d\'Abbadia San Salvatore est un établissement monastique d\'origine bénédictine qui a donné son nom à cette ville en province de Sienne, sur le flanc est du mont Amiata.', 'Abbazia di s.salvatore.jpg', 'Abbaye Saint-Sauveur d\'Abbadia San Salvatore', 6),
        // prettier-ignore
        p('Q2942724', 'Cathédrale de Montalcino', 'church', ['monuments', 'history'], 43.05875, 11.4877, 2, 'La cathédrale de Montalcino est une église catholique romaine de Montalcino, en Italie. Il s\'agit d\'une cocathédrale de l\'archidiocèse de Sienne-Colle di Val d\'Elsa-Montalcino.', 'Montalcino - Duomo di Montalcino - 2025-09-02 12-54-05 017.jpg', 'Cathédrale de Montalcino', 6),
        // prettier-ignore
        p('Q3045563', 'Dôme de Sovana', 'museum', ['museums', 'history'], 42.65625, 11.64165, 2, 'Le dôme de Sovana (en italien : Duomo de Sovana ou Cattedrale dei Santi Pietro e Paolo) est la cathédrale de Sovana, frazione de la commune de Sorano, en province de Grosseto, diocèse de Pitigliano-Sovana-Orbetello.', 'Duomo di sovana, ext. 01.JPG', 'Dôme de Sovana', 6),
        // prettier-ignore
        p('Q3825918', 'Lac de Burano', 'monument', ['monuments', 'history', 'photo'], 42.40111, 11.37778, 2, 'Le lac de Burano (en italien : Lago di Burano) est une lagune côtière d\'eau saumâtre située dans la commune de Capalbio dans la province de Grosseto en Toscane. Il couvre environ 236 hectares et a une profondeur moyenne d\'un mètre.', 'Lago di Burano (GR).jpg', 'Lac de Burano', 5),
        // prettier-ignore
        p('Q3328381', 'Musée archéologique et d\'art de la Maremme', 'museum', ['museums', 'art'], 42.76153, 11.1137, 2, 'Le Musée archéologique et d\'art de la Maremme (Museo archeologico e d\'arte della Maremma) est un musée consacré largement aux vestiges étrusques, situé dans la ville de Grosseto en province de Grosseto (Italie).', 'Museo Archeologico della Maremma (Grosseto).jpg', 'Musée archéologique et d\'art de la Maremme', 5),
        // prettier-ignore
        p('Q555272', 'Poggio Civitate', 'monument', ['monuments', 'history', 'photo'], 43.1556, 11.3994, 2, 'Poggio Civitate est un site archéologique étrusque situé sur la colline du même nom sur le territoire de la commune de Murlo en Val di Merse (province de Sienne). Le site comprend également un Antiquarium où sont conservés les objets provenant des fouilles.', 'PVMurlo.jpg', 'Poggio Civitate', 5),
        // prettier-ignore
        p('Q3649992', 'Cala Violina', 'beach', ['beaches', 'water'], 42.85561, 10.77433, 2, 'Cala Violina est une crique de la Maremme Grosseto sur le territoire de la commune de Scarlino, en Toscane, qui s\'ouvre sur la mer Tyrrhénienne dans la réserve naturelle des Bandite di Scarlino.', 'Cala Violina Grosseto Tuscany.jpg', 'Cala Violina', 4),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('carrara');
    return {
      city: {
        key: 'carrara',
        name: 'Massa et Carrare',
        aliases: ['carrare', 'carrara', 'massa'],
        center: { latitude: 44.0833, longitude: 10.1 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q579763', 'Luna', 'monument', ['monuments', 'history', 'photo'], 44.064, 10.017, 2, 'Luna est le nom d\'une ancienne ville de Ligurie, au sud-est de la moderne Sarzana, sur le lieu aujourd\'hui de Luni antica (« le Luna antique »).', 'Vista sull\'area archeologica e il museo dell\'antica città di Luni.jpg', 'Luna (Étrurie)', 18),
        // prettier-ignore
        p('Q379422', 'Cathédrale de Massa', 'church', ['monuments', 'history'], 44.038, 10.1442, 2, 'La cathédrale de Massa est une église catholique romaine de Massa, en Italie. Il s\'agit de la cathédrale du diocèse de Massa Carrare-Pontremoli.', 'Massa, duomo, esterno, facciata 00,0.jpg', 'Cathédrale de Massa', 11),
        // prettier-ignore
        p('Q3716338', 'Dôme de Carrare', 'church', ['monuments', 'history'], 44.08, 10.0994, 2, 'Le dôme de Carrare (en italien : Duomo di Carrara ou Insigne Collegiata Abbazia Mitrata di Sant\'Andrea Apostolo) est la cathédrale catholique de la ville de Carrare, dans la province de Massa-Carrara et du diocèse de Massa Carrara-Pontremoli.', 'Carrara, duomo, esterno 02.jpg', 'Dôme de Carrare', 9),
        // prettier-ignore
        p('Q3662332', 'Château Malaspina', 'monument', ['monuments', 'history', 'photo'], 44.13567, 10.02118, 2, 'Le château Malaspina (en italien : Castello Malaspina), est un ancien château fortifié qui est situé dans la commune de Fosdinovo, dans la province de Massa-Carrara en Toscane.', 'Fosdinovo-castello Malaspina1.JPG', 'Château Malaspina (Fosdinovo)', 3),
        // prettier-ignore
        p('Q6741375', 'Forteresse Malaspina', 'museum', ['museums', 'history'], 44.03335, 10.14549, 2, 'La Forteresse Malaspina (en italien : Rocca Malaspina ou Castello Malaspina), est une fortification d\'origine médiévale qui, grâce à sa position privilégiée, domine la ville de Massa, située dans la province de Massa-Carrara en Toscane.', 'Massa-panorama rocca Malaspina.jpg', 'Forteresse Malaspina', 3),
        // prettier-ignore
        p('Q3889963', 'Palais Cybo-Malaspina', 'monument', ['monuments', 'history', 'photo'], 44.07847, 10.09964, 2, 'Le palais Cybo-Malaspina (en italien : Palazzo Cybo Malaspina ou Palazzo Ducale), ancien château, est un bâtiment historique de Carrare, dans la province de Massa-Carrara en Toscane. Aujourd\'hui, il abrite l\'Académie des Beaux-Arts.', 'Académie Beaux Arts - Carrare (IT52) - 2022-08-28 - 6.jpg', 'Palais Cybo-Malaspina', 3),
      ],
    };
  })(),
  (() => {
    const p = wikiPlaceFactory('tuscany');
    return {
      city: {
        key: 'tuscany',
        name: 'Toscane',
        aliases: ['toscane', 'toscana', 'tuscany'],
        center: { latitude: 43.5, longitude: 11.2 },
        timezone: 'Europe/Rome',
      },
      places: [
        // prettier-ignore
        p('Q39054', 'Tour de Pise', 'museum', ['museums', 'history'], 43.72301, 10.39662, 5, 'La tour de Pise (en italien : torre di Pisa) est le campanile de la cathédrale Notre-Dame de l’Assomption de Pise, en Toscane (Italie).', 'Campanile Dôme - Pise (IT52) - 2022-08-31 - 20.jpg', 'Tour de Pise', 115),
        // prettier-ignore
        p('Q179900', 'David', 'monument', ['monuments', 'history', 'photo'], 43.7767, 11.25945, 4, 'David est une sculpture de la Renaissance réalisée par Michel-Ange entre 1501 et 1504.', 'Michelangelo\'s David - right view 2.jpg', 'David (Michel-Ange)', 77),
        // prettier-ignore
        p('Q51252', 'Galerie des Offices', 'monument', ['monuments', 'history', 'photo'], 43.76833, 11.25528, 4, 'Le palais des Offices (Palazzo degli Uffizi en italien) est un palais de Florence, en Toscane, abritant dans la galerie des Offices l\'un des patrimoines artistiques les plus célèbres au monde, qui constitue une partie du complexe muséal officiellement…', 'Florence, Italy - panoramio (125).jpg', 'Palais des Offices', 71),
        // prettier-ignore
        p('Q191739', 'Cathédrale Santa Maria del Fiore', 'church', ['monuments', 'history'], 43.77306, 11.25694, 4, 'La cathédrale de Florence (en italien : Duomo di Firenze) ou cathédrale Sainte-Marie-de-la-Fleur (Cattedrale Santa Maria del Fiore), baptisée ainsi en rapport au lys de Florence, est la cathédrale du XIIIe siècle de l\'archidiocèse de Florence à Florence en…', 'Florence Duomo from Michelangelo hill.jpg', 'Cathédrale Santa Maria del Fiore', 69),
        // prettier-ignore
        p('Q29286', 'Palais Pitti', 'museum', ['museums', 'art'], 43.76515, 11.25001, 4, 'Le palais Pitti est un palais de style Renaissance situé à Florence, en Italie. Il a été érigé dans le quartier Oltrarno (rive ouest du fleuve Arno), non loin du Ponte Vecchio.', 'Palazzo Pitti nel tardo pomeriggio.jpg', 'Palais Pitti', 57),
        // prettier-ignore
        p('Q750245', 'Piazza dei Miracoli', 'monument', ['monuments', 'history', 'photo'], 43.72343, 10.39478, 3, 'La Piazza dei Miracoli (« place des Miracles »), ou place de la cathédrale de Pise, est le centre religieux (Piazza del Duomo) et le lieu artistique et touristique le plus important de Pise.', 'Italy - Pisa - Leaning Tower of Pisa.jpg', 'Piazza dei Miracoli', 49),
        // prettier-ignore
        p('Q208633', 'Ponte Vecchio', 'monument', ['monuments', 'history', 'photo'], 43.76799, 11.25319, 3, 'Le Ponte Vecchio est un pont bâti de Florence, en Italie. Édifié au XIVe siècle, il est à la fois la galerie marchande, la rue piétonne et le pont le plus ancien, le plus célèbre et le plus touristique de la ville, dont il est un des emblèmes.', 'Ponte Vecchio sobre el río Arno, Florencia, Italia, 2022-09-19, DD 02.jpg', 'Ponte Vecchio', 49),
        // prettier-ignore
        p('Q51177', 'Basilique Santa Croce de Florence', 'church', ['monuments', 'history'], 43.76845, 11.26274, 3, 'La basilique Santa Croce est un édifice religieux catholique située à Florence (en Italie). Sa construction commença le 3 mai 1294 sur les fondations d\'une petite église érigée en 1252 par des franciscains peu après la mort de saint François d\'Assise.', 'ITA Firenze Basilica di Santa Croce 2.jpg', 'Basilique Santa Croce de Florence', 46),
        // prettier-ignore
        p('Q271928', 'Palais de la Seigneurie', 'museum', ['museums', 'art'], 43.76944, 11.25611, 3, 'Le Palazzo Vecchio est l\'hôtel de ville de Florence, chef-lieu de la Toscane en Italie. Ce palais-forteresse, en forme de parallélépipède situé sur la Piazza della Signoria, est un des plus beaux bâtiments de la ville.', 'Piazza della signoria, palazzo vecchio, veduta 01.jpg', 'Palazzo Vecchio', 46),
        // prettier-ignore
        p('Q282554', 'Cathédrale Notre-Dame-de-l\'Assomption de Sienne', 'church', ['monuments', 'history'], 43.31758, 11.32869, 3, 'La cathédrale de Sienne ou cathédrale Notre-Dame-de-l\'Assomption (en italien : cattedrale di Santa Maria Assunta), appelée couramment Duomo di Siena, est la cathédrale de Sienne, en Toscane, Italie.', 'Duomo di Siena-9635.jpg', 'Cathédrale Santa Maria Assunta de Sienne', 43),
        // prettier-ignore
        p('Q732511', 'Baptistère Saint-Jean', 'church', ['monuments', 'history'], 43.77306, 11.255, 3, 'Le baptistère Saint-Jean-Baptiste, à Florence, est situé face à la cathédrale Santa Maria del Fiore. Dédié au saint patron de la ville de Florence, le baptistère a été élevé au rang de basilique mineure.', 'Firenze Battistero di San Giovanni Esterno 04.jpg', 'Baptistère Saint-Jean de Florence', 41),
        // prettier-ignore
        p('Q270474', 'Stade Artemio-Franchi', 'monument', ['sport', 'monuments'], 43.78082, 11.28226, 3, 'Le stade Artemio-Franchi est le plus grand stade de la ville de Florence en Italie. Il est utilisé par le club de football l\'ACF Fiorentina. Il offre une capacité de 45 809 places assises.', 'Firenze, stadio artemio franchi, campo da gioco, 10,0.jpg', 'Stade Artemio-Franchi (Florence)', 41),
        // prettier-ignore
        p('Q217449', 'Val d\'Orcia', 'monument', ['monuments', 'history', 'photo'], 43.06667, 11.55, 3, 'Le val d\'Orcia est une vaste vallée italienne traversée par la rivière Orcia qui lui donne son nom.', 'Val d\'orcia -pienza.JPG', 'Val d\'Orcia', 41),
        // prettier-ignore
        p('Q388448', 'Musée national du Bargello', 'museum', ['museums', 'art'], 43.7704, 11.25801, 3, 'Le musée national du Bargello est un musée de Florence installé depuis 1865 dans le palais du Bargello qui lui donne son nom, avec des collections de sculptures gothiques et de la Renaissance, qui sont les plus importantes d\'Italie et qui sont considérées…', 'Palazzo del bargello visto da piazza san firenze.JPG', 'Musée national du Bargello', 39),
        // prettier-ignore
        p('Q51175', 'Basilique Santa Maria Novella', 'church', ['monuments', 'history'], 43.7743, 11.24937, 3, 'L\'église Santa Maria Novella, la première basilique de Florence, en Toscane (Italie), est située sur la Piazza Santa Maria Novella.', 'Florencia - Firenze - Basilica de Santa Maria Novella - Exterior - 01.jpg', 'Basilique Santa Maria Novella', 37),
        // prettier-ignore
        p('Q856419', 'Bibliothèque Laurentienne', 'monument', ['monuments', 'history', 'photo'], 43.77466, 11.25454, 3, 'La bibliothèque Laurentienne (Biblioteca Medicea Laurenziana en italien) est une bibliothèque publique d\'État située dans l\'enceinte du monastère de la basilique San Lorenzo de Florence, contenant plus de 11 000 manuscrits et 4 500 premiers livres imprimés.', 'Medicibib.jpg', 'Bibliothèque Laurentienne', 37),
        // prettier-ignore
        p('Q573881', 'Basilique San Lorenzo', 'church', ['monuments', 'history'], 43.775, 11.25389, 3, 'La basilique San Lorenzo est l\'un des principaux lieux de culte catholique de Florence, situé sur la place du même nom dans le centre historique de la ville.', 'Florencia, Italia - panoramio (2).jpg', 'Basilique San Lorenzo de Florence', 35),
        // prettier-ignore
        p('Q888825', 'Jardin de Boboli', 'park', ['nature', 'family'], 43.7618, 11.24661, 3, 'Le jardin de Boboli (en italien : Giardino di Boboli) est un parc historique de la ville de Florence, adjacent au palais Pitti, de la Porta Romana au Forte Belvedere.', 'Jardín de Bóboli, Florencia, Italia, 2022-09-19, DD 26.jpg', 'Jardin de Boboli', 32),
        // prettier-ignore
        p('Q521619', 'Palais Strozzi', 'monument', ['monuments', 'history', 'photo'], 43.7713, 11.25239, 3, 'Le palais Strozzi (en italien, Palazzo Strozzi) est un chef-d\'œuvre de l\'architecture civile de la Renaissance italienne situé à Florence, qui donne sur la piazza Strozzi, la via Tornabuoni, la via Porta Rossa et la via degli Strozzi, une voie privée entre…', 'Palais Strozzi - Florence (IT52) - 2022-08-31 - 1.jpg', 'Palais Strozzi', 30),
        // prettier-ignore
        p('Q911047', 'Palais Medici-Riccardi', 'museum', ['museums', 'history'], 43.77529, 11.25599, 2, 'Le palais Medici-Riccardi (en italien : Palazzo Medici Riccardi) est l\'un des palais Renaissance de la ville de Florence. Il est acquis par la famille Riccardi en 1659, et appartient actuellement à la ville.', 'Palazzo Medici Riccardi.JPG', 'Palais Medici-Riccardi', 29),
        // prettier-ignore
        p('Q1061229', 'Piazza del Campo', 'monument', ['monuments', 'history', 'photo'], 43.3184, 11.33145, 2, 'La Piazza del Campo (ou Il Campo) est la place principale de la ville de Sienne.', 'Il campo view from torre.jpg', 'Piazza del Campo', 29),
        // prettier-ignore
        p('Q844337', 'Basilique San Miniato al Monte', 'church', ['monuments', 'history'], 43.75944, 11.265, 2, 'La basilique San Miniato al Monte, située dans le quartier de l\'Oltrarno, à Florence, en Toscane (Italie), est une basilique de style roman toscan élevée en hommage au premier martyr de la ville, saint Miniat, enseveli à cet emplacement au IIIe siècle,…', 'Sanminiato.jpg', 'Basilique San Miniato al Monte', 27),
        // prettier-ignore
        p('Q1282278', 'Cathédrale Saint-Martin', 'church', ['monuments', 'history'], 43.84066, 10.50587, 2, 'La cathédrale de Lucques ou cathédrale Saint-Martin (en italien : Duomo di Lucca ou cattedrale di San Martino) est la cathédrale de la ville de Lucques, en Toscane, en Italie.', 'Dome Lucques Duomo San Martino Lucca.jpg', 'Cathédrale Saint-Martin de Lucques', 24),
        // prettier-ignore
        p('Q637237', 'Musée archéologique national de Florence', 'museum', ['museums', 'history'], 43.77622, 11.26225, 2, 'Le Musée archéologique national de Florence se trouve dans un palais construit en 1620 par Giulio Parigi pour être la résidence de la princesse Marie-Madeleine d\'Autriche, sur la place Santissima Annunziata.', 'Museo archeologico nazionale, ingresso 01.JPG', 'Musée archéologique national (Florence)', 22),
        // prettier-ignore
        p('Q1247143', 'Abbaye territoriale Santa Maria de Monte Oliveto Maggiore', 'church', ['monuments', 'history'], 43.17528, 11.54417, 2, 'L\'abbaye territoriale Santa Maria de Monte Oliveto Maggiore (en italien : abbazia territoriale di Monte Oliveto Maggiore ou Monteoliveto Maggiore, et en latin : Territorialis Abbatia S.', 'MonteOlivieto.jpg', 'Abbaye territoriale Santa Maria de Monte Oliveto Maggiore', 21),
        // prettier-ignore
        p('Q1200696', 'Museo dell\'Opera del Duomo', 'museum', ['museums', 'art'], 43.7727, 11.25582, 2, 'Le museo dell\'Opera del Duomo est le musée de l\'Œuvre de la cathédrale Santa Maria del Fiore et du baptistère Saint-Jean-Baptiste dans la commune de Florence. Il accueille les traces des projets successifs et les œuvres d\'art déplacées au cours des siècles.', 'Museum Facade Opera del Duomo 2015.jpg', 'Museo dell\'Opera del Duomo (Florence)', 21),
        // prettier-ignore
        p('Q1668196', 'Musée Galilée', 'museum', ['museums', 'history'], 43.76768, 11.25602, 2, 'Le musée Galilée (autrefois Institut et musée d’histoire de la science, en italien, Istituto e Museo di Storia della Scienza) est un des musées de la ville de Florence, capitale de la Toscane (Italie). Il contient également son institut.', 'Palazzo Castellani esterno.jpg', 'Musée Galilée', 21),
        // prettier-ignore
        p('Q2418618', 'Casa Buonarroti', 'museum', ['museums', 'art'], 43.76981, 11.26359, 2, 'La Casa Buonarroti est un musée de Florence, consacré à Michel-Ange et situé dans le palazzo de la famille Buonarroti, à l\'angle de la Via Ghibellina et de la Via Buonarroti.', '3035 - Firenze - Busto sopra l\'ingresso di Casa Buonarroti - Foto Giovanni Dall\'Orto, 28-Oct-2007.jpg', 'Casa Buonarroti', 20),
        // prettier-ignore
        p('Q1031614', 'Campo Santo', 'monument', ['monuments', 'history', 'photo'], 43.724, 10.39495, 2, 'Le Camposanto monumentale, également connu sous le nom de Campo Santo ou ancien Camposanto, est le cimetière historique monumental de Pise, en Toscane, qui ferme le côté nord de la place où est située la cathédrale, la Piazza dei Miracoli.', 'Pisa - Camposanto monumentale 01.JPG', 'Camposanto monumentale', 19),
        // prettier-ignore
        p('Q2557858', 'Dôme de Pistoie', 'church', ['monuments', 'history'], 43.93322, 10.9179, 2, 'La cathédrale de Pistoie ou cathédrale Saint-Zénon (Duomo di Pistoia ou Cattedrale di San Zeno en italien) est le principal édifice religieux de la ville de Pistoie, en Toscane. Il est situé sur la piazza del Duomo dans le centre de la ville médiévale.', 'Pistoia -Duomo, esterno-.JPG', 'Dôme de Pistoie', 19),
        // prettier-ignore
        p('Q2263308', 'Cathédrale San Donato', 'church', ['monuments', 'history'], 43.467, 11.88317, 2, 'La cathédrale San Donato (Cattedrale di San Donato) est le Duomo de la ville toscane d\'Arezzo.', 'Arezzo-cattedrale05.jpg', 'Cathédrale San Donato d\'Arezzo', 18),
        // prettier-ignore
        p('Q579763', 'Luna', 'monument', ['monuments', 'history', 'photo'], 44.064, 10.017, 2, 'Luna est le nom d\'une ancienne ville de Ligurie, au sud-est de la moderne Sarzana, sur le lieu aujourd\'hui de Luni antica (« le Luna antique »).', 'Vista sull\'area archeologica e il museo dell\'antica città di Luni.jpg', 'Luna (Étrurie)', 18),
        // prettier-ignore
        p('Q631933', 'Observatoire d\'Arcetri', 'monument', ['monuments', 'history', 'photo'], 43.75059, 11.25443, 2, 'L\'Observatoire d\'Arcetri (Osservatorio Astrofisico di Arcetri) est un observatoire astronomique professionnel italien appartenant à l\'Istituto nazionale di astrofisica.', 'Osservatorio di arcetri, planetario 01.JPG', 'Observatoire d\'Arcetri', 17),
        // prettier-ignore
        p('Q2094778', 'Villa Medicea di Castello', 'monument', ['monuments', 'history', 'photo'], 43.81944, 11.22817, 2, 'La Villa Medicea di Castello est une villa médicéenne qui se situe dans la zone collinaire de Castello à Florence.', 'Villa Castello Florence Apr 2008 (37).JPG', 'Villa Medicea di Castello', 17),
        // prettier-ignore
        p('Q1348158', 'Piazzale Michelangelo', 'monument', ['monuments', 'history', 'photo'], 43.76292, 11.26516, 2, 'L\'esplanade Michel-Ange (Piazzale Michelangelo en italien) à Florence est une place en belvédère qui permet le plus fameux panorama sur toute la ville, près de son centre historique.', 'Blick auf und vom Piazzale Michelangelo (LM28908).jpg', 'Piazzale Michelangelo', 16),
        // prettier-ignore
        p('Q762111', 'San Frediano', 'church', ['monuments', 'history'], 43.84611, 10.50472, 2, 'La basilique Saint-Fridien (en italien : Basilica di San Frediano) est une des plus anciennes églises de Lucques, en Toscane, située sur la place homonyme, elle est de style roman toscan.', 'Basilica di San Frediano Lucca.jpg', 'Basilique Saint-Fridien de Lucques', 16),
        // prettier-ignore
        p('Q810075', 'Basilique San Domenico', 'church', ['monuments', 'history'], 43.31986, 11.32669, 2, 'La basilique Saint-Dominique ou basilique San Domenico, connue également comme basilica Cateriniana (nom complet en italien : Basilica Cateriniana di San Domenico) est la plus importante église de Sienne en Toscane.', 'San Domenico Siena Apr 2008 (20) detail.JPG', 'Basilique San Domenico de Sienne', 15),
        // prettier-ignore
        p('Q1236622', 'Cathédrale de Prato', 'church', ['monuments', 'history'], 43.88194, 11.09778, 2, 'La cathédrale de Prato ou cathédrale Saint-Étienne (en italien : cattedrale di Santo Stefano) est le Duomo de la ville de Prato dans le nord de la Toscane, en Italie. Elle est la cathédrale du diocèse de Prato.', 'Piazza del Duomo e Cattedrale Santo Stefano Prato.jpg', 'Cathédrale de Prato', 15),
        // prettier-ignore
        p('Q949846', 'Jardin des Tarots', 'park', ['nature', 'family'], 42.4259, 11.46639, 2, 'Le jardin des Tarots (Giardino dei Tarocchi) est un environnement d’art constitué de sculptures monumentales et situé à Garavicchio de Pescia Fiorentina, une frazione de Capalbio en province de Grosseto, en Toscane.', 'Niki de saint-phalle, giardino dei tarocchi, ingresso 02.JPG', 'Jardin des Tarots', 15),
        // prettier-ignore
        p('Q2472396', 'Torre del Mangia', 'monument', ['monuments', 'history', 'photo'], 43.31822, 11.33223, 2, 'La Torre del Mangia (appellation dérivant du surnom de son premier sonneur, Giovanni di Duccio, dit le Mange gains), est une tour située à Sienne (Toscane, Italie) dont la hauteur atteint 88 m et dont la construction dura plus de 10 ans.', 'Torre Palazzo Pubblico Siena.jpg', 'Torre del Mangia', 15),
        // prettier-ignore
        p('Q368346', 'Villa Medicea di Careggi', 'monument', ['monuments', 'history', 'photo'], 43.80792, 11.25028, 2, 'La villa Medicea di Careggi est une villa médicéenne, une des plus anciennes ayant appartenu à la famille Médicis et qui se situe sur une colline de la périphérie de Florence, le quartier Careggi.', 'Villa di careggi 01.JPG', 'Villa Medicea di Careggi', 15),
        // prettier-ignore
        p('Q620729', 'Dôme de Pienza', 'church', ['monuments', 'history'], 43.07633, 11.67914, 2, 'Le Dôme de Pienza (concattedrale di Santa Maria Assunta) est l\'édifice religieux le plus important de Pienza, en province de Sienne, appartenant au diocèse de Montepulciano-Chiusi-Pienza.', 'Dom Fassade3- s.jpg', 'Dôme de Pienza', 14),
        // prettier-ignore
        p('Q1426967', 'Église Santa Maria della Spina', 'church', ['monuments', 'history'], 43.71524, 10.39673, 2, 'L\'église Santa Maria della Spina est une petite église italienne de style gothisant, située dans la ville de Pise, en Toscane.', 'Església de Santa Maria della Spina de Pisa.JPG', 'Église Santa Maria della Spina (Pise)', 14),
        // prettier-ignore
        p('Q657629', 'Palazzo Davanzati', 'monument', ['monuments', 'history', 'photo'], 43.7702, 11.25286, 2, 'Le Palazzo Davanzati est un palais qui se trouve au 9 via di Porta Rossa à Florence en Toscane (Italie). Il héberge le Museo della Casa Fiorentina Antica.', 'Palazzo davanzati 12.JPG', 'Palazzo Davanzati', 13),
        // prettier-ignore
        p('Q1283790', 'Piazza della Repubblica', 'monument', ['monuments', 'history', 'photo'], 43.77139, 11.25389, 2, 'La Piazza della Repubblica (place de la république) est une des plus importantes places de Florence.', 'Флоренция. - panoramio (17).jpg', 'Piazza della Repubblica (Florence)', 13),
        // prettier-ignore
        p('Q206365', 'Villa Medicea di Fiesole', 'monument', ['monuments', 'history', 'photo'], 43.80572, 11.28912, 2, 'La villa Medicea di Fiesole (ou villa Medici a Fiesole) est une villa médicéenne construite par l\'architecte Michelozzo. C\'est l\'une des plus anciennes, construite entre 1451 et 1457, et la mieux conservée.', 'Villa medici di belcanto, veduta 00.JPG', 'Villa Medicea di Fiesole', 13),
        // prettier-ignore
        p('Q2942519', 'Cathédrale Santa Maria Assunta de Volterra', 'church', ['monuments', 'history'], 43.40176, 10.85892, 2, 'La cathédrale Santa Maria Assunta (en italien Cattedrale di Santa Maria Assunta), encore appelée Dôme de Volterra (Duomo di Volterra) est un édifice religieux italien de style roman remontant au Moyen Âge (XIIe siècle), situé à Volterra en Toscane.', 'Duomo di Volterra.JPG', 'Cathédrale Santa Maria Assunta de Volterra', 12),
        // prettier-ignore
        p('Q1097330', 'Collégiale de San Gimignano', 'church', ['monuments', 'history'], 43.46782, 11.04277, 2, 'La Collégiale Santa Maria Assunta (Sainte Marie de l\'Assomption) est le Dôme (la cathédrale) de San Gimignano, situé « Piazza del Duomo » et accessible au sommet d\'une volée de marches.', 'Duomo (San Gimignano).jpg', 'Collégiale de San Gimignano', 12),
        // prettier-ignore
        p('Q917483', 'Loggia del Mercato Nuovo', 'market', ['markets', 'localFood'], 43.76999, 11.25429, 2, 'La Loggia del Mercato nuovo est un lieu populaire de la ville de Florence, ainsi appelée pour la distinguer du Mercato Vecchio (Vieux marché), qui était situé sur l\'emplacement de la récente Piazza della Repubblica avant son aménagement du XIXe siècle.', 'Firenze-mercato.jpg', 'Loggia del Mercato Nuovo', 12),
        // prettier-ignore
        p('Q1081881', 'Musée national San Matteo', 'museum', ['museums', 'art'], 43.7152, 10.40775, 2, 'Le musée national San Matteo (en italien : Museo Nazional di San Matteo) est un des musées de Pise. Il est installé dans l\'ancien couvent médiéval de San Matteo in Soarta, sur le lungarno Mediceo, sur la rive droite de l\'Arno.', 'Claustro San Matteo Pisa 08.jpg', 'Musée national San Matteo', 12),
        // prettier-ignore
        p('Q1067038', 'Place de l\'Amphithéâtre', 'monument', ['monuments', 'history', 'photo'], 43.84535, 10.50615, 2, 'La place de l’Amphithéâtre (italien : piazza dell\'Anfiteatro) est une place de la ville de Lucques en Italie, édifiée sur les restes d\'un ancien amphithéâtre romain du IIe siècle apr. J.-C. , à qui elle doit sa forme elliptique.', 'Lucca Piazza dell’Anfiteatro 2021.jpg', 'Place de l\'Amphithéâtre (Lucques)', 12),
        // prettier-ignore
        p('Q2265902', 'Torre Guinigi', 'monument', ['monuments', 'history', 'photo'], 43.84371, 10.50701, 2, 'La Torre Guinigi est la plus importante tour de la ville de Lucques en Toscane. Elle est accessible par la via Sant\'Andrea, au 45.', 'Torre Guinigi from Torre Torre dell\'Orologio.jpg', 'Torre Guinigi', 12),
        // prettier-ignore
        p('Q1883452', 'Église San Biagio', 'church', ['monuments', 'history'], 43.09077, 11.77461, 2, 'L’église San Biagio (Chiesa di San Biagio ou, en raison de sa monumentalité, Tempio di San Biagio) est une église de culte catholique située à environ un kilomètre au sud-ouest sous les fortifications de la ville de Montepulciano, dans la province de…', 'SBiagio von SO2- s.jpg', 'Église San Biagio de Montepulciano', 12),
        // prettier-ignore
        p('Q379422', 'Cathédrale de Massa', 'church', ['monuments', 'history'], 44.038, 10.1442, 2, 'La cathédrale de Massa est une église catholique romaine de Massa, en Italie. Il s\'agit de la cathédrale du diocèse de Massa Carrare-Pontremoli.', 'Massa, duomo, esterno, facciata 00,0.jpg', 'Cathédrale de Massa', 11),
        // prettier-ignore
        p('Q1279458', 'Complexe muséal Santa Maria della Scala', 'museum', ['museums', 'art'], 43.31694, 11.32889, 2, 'Le complexe muséal Santa Maria della Scala est l\'ensemble des musées de Sienne installés dans l\'Hôpital Santa Maria della Scala, accessible depuis le parvis du Duomo.', 'Facade Santa Maria della Scala.jpg', 'Complexe muséal Santa Maria della Scala', 11),
        // prettier-ignore
        p('Q546547', 'Cosa', 'monument', ['monuments', 'history', 'photo'], 42.41083, 11.28639, 2, 'Cosa est une cité antique d\'Étrurie fondée comme colonie romaine en 273 av. J.-C., située sur le littoral de la mer Tyrrhénienne, dans l\'actuelle commune italienne d\'Orbetello (frazione d\'Ansedonia) en Toscane.', 'Cosa10.jpg', 'Cosa (colonie romaine)', 11),
        // prettier-ignore
        p('Q1784719', 'Piazza dei Cavalieri', 'monument', ['monuments', 'history', 'photo'], 43.71944, 10.4, 2, 'La Piazza dei Cavalieri (« place des cavaliers » au sens de chevaliers) est une place de Pise, en Toscane (Italie). C\'est, après la Piazza dei Miracoli, la plus célèbre de Pise.', 'Pisa, palazzo della carovana 00 piazza dei cavalieri.jpg', 'Piazza dei Cavalieri', 11),
        // prettier-ignore
        p('Q1148335', 'Pieve Sant\'Andrea', 'church', ['monuments', 'history'], 43.93553, 10.91428, 2, 'La pieve Sant\'Andrea de Pistoia, est une église du VIIIe siècle dédiée à l\'apôtre saint André. La structure fait partie du diocèse de Pistoia.', 'Pistoia, sant\'andrea, esterno, facciata 02.jpg', 'Pieve Sant\'Andrea de Pistoia', 11),
        // prettier-ignore
        p('Q810072', 'Basilique San Clemente in Santa Maria dei Servi', 'church', ['monuments', 'history'], 43.31517, 11.33826, 2, 'La Basilique San Clemente in Santa Maria dei Servi (en italien : Basilica di San Clemente in Santa Maria dei Servi) est l\'une des basiliques de Sienne, en Toscane, située sur la colline de Valdimontone.', '2009 Sienne San Clemente in Santa Maria dei Servi.jpg', 'Basilique San Clemente in Santa Maria dei Servi', 10),
        // prettier-ignore
        p('Q2942679', 'Cathédrale de Grosseto', 'church', ['monuments', 'history'], 42.75995, 11.11387, 2, 'La cathédrale de Grosseto ou cathédrale Saint-Laurent (en italien : duomo di Grosseto, cattedrale di San Lorenzo), est une église catholique romaine de Grosseto, en Italie. Il s\'agit de la cathédrale du diocèse de Grosseto.', 'Duomo di grosseto, esterno 01.JPG', 'Cathédrale de Grosseto', 10),
      ],
    };
  })(),
];
