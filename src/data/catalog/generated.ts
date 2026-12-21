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
        p('Q550', 'Avenue des Champs-Élysées', 'neighborhood', ['photo', 'shopping'], 48.86967, 2.30786, 4, 'L’avenue des Champs-Élysées (souvent abrégé les Champs-Élysées, parfois les Champs) est une voie de Paris.', 'Avenue des Champs-Élysées, Paris 3 October 2010.jpg', 'Avenue des Champs-Élysées'),
        // prettier-ignore
        p('Q64436', 'Arc de triomphe de l\'Étoile', 'monument', ['monuments', 'history', 'photo'], 48.87378, 2.29504, 4, 'L\'arc de triomphe de l\'Étoile, le plus souvent appelé simplement l\'Arc de Triomphe, est un monument de type tétrapyle situé à Paris, en un point haut à la jonction des territoires des 8e, 16e et 17e arrondissements, notamment au sommet de l\'avenue des…', 'Arc de Triomphe - Août 2026.jpg', 'Arc de triomphe de l\'Étoile'),
        // prettier-ignore
        p('Q13205', 'Stade de France', 'monument', ['sport', 'monuments'], 48.92444, 2.36, 4, 'Le Stade de France est un stade multifonction situé à Saint-Denis, dans la proche banlieue nord de Paris, dans la région Île-de-France.', 'StadeFranceNationsLeague2018.jpg', 'Stade de France'),
        // prettier-ignore
        p('Q311', 'Cimetière du Père-Lachaise', 'monument', ['monuments', 'history', 'photo'], 48.86111, 2.39417, 4, 'Le cimetière du Père-Lachaise est le plus grand cimetière parisien intra muros et l\'un des plus célèbres dans le monde. Situé dans le 20e arrondissement, accueillant 70 000 sépultures, de nombreuses personnes célèbres y sont enterrées.', 'Main gate of the Père-Lachaise Cemetery, Paris 13 June 2014.jpg', 'Cimetière du Père-Lachaise'),
        // prettier-ignore
        p('Q188190', 'Palais de l\'Élysée', 'monument', ['monuments', 'history', 'photo'], 48.87028, 2.31639, 4, 'Le palais de l\'Élysée, dit l\'Élysée et anciennement l\'Élysée-Bourbon, est un ancien hôtel particulier parisien, situé au no 55 de la rue du Faubourg-Saint-Honoré, dans le 8e arrondissement de Paris.', 'Secretary Pompeo Arrives to Meet with French Foreign Minister Le Drian in Paris (50610423656) (cropped).jpg', 'Palais de l\'Élysée'),
        // prettier-ignore
        p('Q178065', 'Centre national d\'art et de culture Georges-Pompidou', 'monument', ['monuments', 'history', 'photo'], 48.86064, 2.35224, 4, 'Le centre national d\'art et de culture Georges-Pompidou (CNAC) — communément appelé « centre Pompidou », ou plus familièrement « Beaubourg » — est une institution parisienne qui regroupe le même bâtiment futuriste de huit étages, en lieu et place de…', 'Paris Montmartre Blick aufs Centre Georges-Pompidou.jpg', 'Centre national d\'art et de culture Georges-Pompidou'),
        // prettier-ignore
        p('Q188856', 'Panthéon', 'monument', ['monuments', 'history', 'photo'], 48.8462, 2.34611, 4, 'Le Panthéon de Paris est un monument situé dans le 5e arrondissement, servant de nécropole nationale où sont inhumées des personnalités ayant marqué l’histoire de la France.', 'Panthéon, Paris 25 March 2012.jpg', 'Panthéon (Paris)'),
        // prettier-ignore
        p('Q189503', 'Place de la Concorde', 'monument', ['monuments', 'history', 'photo'], 48.86563, 2.32124, 4, 'La place de la Concorde, initialement appelée place Louis XV puis place de la Révolution de 1792 à 1795, qui s’étend sur 7,56 hectares, est la plus grande place de Paris. Elle est située dans le 8e arrondissement.', 'Place de la Concorde from the Eiffel Tower, Paris April 2011.jpg', 'Place de la Concorde'),
        // prettier-ignore
        p('Q217925', 'Champ-de-Mars', 'monument', ['monuments', 'history', 'photo'], 48.85613, 2.29803, 4, 'Le Champ-de-Mars est un vaste jardin public entièrement ouvert, situé à Paris dans le quartier du Gros-Caillou du 7e arrondissement, entre la tour Eiffel au nord-ouest et l\'École militaire au sud-est.', 'MG-Paris-Champ de Mars.jpg', 'Champ-de-Mars (Paris)'),
        // prettier-ignore
        p('Q188977', 'Hôtel des Invalides', 'monument', ['monuments', 'history', 'photo'], 48.855, 2.3125, 4, 'L\'hôtel des Invalides est un monument parisien, situé dans le 7e arrondissement, dont la construction est ordonnée par Louis XIV par l\'édit royal du 24 février 1670, pour accueillir les invalides de ses armées.', 'Hôtel des Invalides - 20150801 16h09 (10630).jpg', 'Hôtel des Invalides'),
        // prettier-ignore
        p('Q1538826', 'Musée des Arts et Métiers', 'museum', ['museums', 'history'], 48.86611, 2.35528, 3, 'Le musée des Arts et Métiers, ou MuAM, est un musée des sciences et des technologies, du Conservatoire national des arts et métiers, dans le 3e arrondissement de Paris.', 'Musée des Arts et Métiers 337.jpg', 'Musée des Arts et Métiers'),
        // prettier-ignore
        p('Q209626', 'Bois de Boulogne', 'park', ['nature', 'family'], 48.86472, 2.25083, 3, 'Le bois de Boulogne est une étendue boisée, située dans le 16e arrondissement de Paris.', 'La Défense and Bois de Boulogne from the Eiffel Tower, 11 June 2017 001.jpg', 'Bois de Boulogne'),
        // prettier-ignore
        p('Q818517', 'Jardin des Tuileries', 'park', ['nature', 'family'], 48.86389, 2.32611, 3, 'Le jardin des Tuileries, parfois appelé jardins des Tuileries au pluriel, est un parc grillagé parisien du 1er arrondissement créé au XVIe siècle, à l\'emplacement d\'anciennes tuileries qui lui ont donné son nom.', 'Grande Roue de Paris - Louvre et Jardins des Tuileries.jpg', 'Jardin des Tuileries'),
        // prettier-ignore
        p('Q329948', 'Palais-Royal', 'monument', ['monuments', 'history', 'photo'], 48.86333, 2.33694, 3, 'Le Palais-Royal, ensemble monumental (palais, jardin, galeries, théâtre) au nord du palais du Louvre dans le 1er arrondissement de Paris, est un haut lieu de l’histoire de France et de la vie parisienne.', 'Conseil d\'Etat Paris WA.jpg', 'Palais-Royal'),
        // prettier-ignore
        p('Q820892', 'Petit Palais', 'museum', ['museums', 'art'], 48.86603, 2.31456, 3, 'Le Petit Palais, construit à l\'occasion de l\'Exposition universelle de 1900 par l\'architecte Charles Girault, abrite le musée des Beaux-Arts de la ville de Paris.', 'Petit Palais Paris 2.jpg', 'Petit Palais'),
        // prettier-ignore
        p('Q271639', 'Bois de Vincennes', 'park', ['nature', 'family'], 48.82806, 2.43306, 3, 'Le bois de Vincennes est un bois situé dans le 12e arrondissement de Paris. Avec une superficie de 995 hectares, dont plus de la moitié boisée, c\'est le premier espace vert parisien, devant le bois de Boulogne à l\'ouest de la capitale.', 'Bois de Vincennes DSC03761.JPG', 'Bois de Vincennes'),
        // prettier-ignore
        p('Q28924', 'Catacombes de Paris', 'museum', ['museums', 'history'], 48.83397, 2.33245, 3, 'Les catacombes de Paris, terme utilisé pour nommer l\'ossuaire municipal, sont à l\'origine une partie des anciennes carrières souterraines situées dans le 14e arrondissement de Paris, reliées entre elles par des galeries d\'inspection.', 'Catacumbas, París, Francia, 2022-11-01, DD 117-119 HDR.jpg', 'Catacombes de Paris'),
        // prettier-ignore
        p('Q330564', 'Église de la Madeleine', 'church', ['monuments', 'history'], 48.87, 2.32444, 3, 'L’église de la Madeleine est une église paroissiale catholique située sur la place de la Madeleine, dans le 8e arrondissement de Paris.', 'Eglise de la Madeleine 2024.jpg', 'Église de la Madeleine'),
        // prettier-ignore
        p('Q335277', 'Pont Neuf', 'monument', ['monuments', 'history', 'photo'], 48.8575, 2.34167, 3, 'Le pont Neuf ou Pont-Neuf est, malgré son nom, actuellement le pont le plus ancien existant à Paris. Il traverse la Seine à la pointe ouest de l\'île de la Cité.', 'The western sides of the Île de la Cité and the Pont Neuf, 14 July 2008.jpg', 'Pont Neuf'),
        // prettier-ignore
        p('Q936633', 'Palais Bourbon', 'monument', ['monuments', 'history', 'photo'], 48.86207, 2.31868, 3, 'Le palais Bourbon est le bâtiment qui abrite depuis 1879 l\'Assemblée nationale française, situé sur le quai d\'Orsay dans le 7e arrondissement de Paris, dans l’enfilade du pont de la Concorde et de la place de la Concorde.', 'Concorde Assemblée Nationale.jpg', 'Palais Bourbon'),
        // prettier-ignore
        p('Q643520', 'Place Vendôme', 'monument', ['monuments', 'history', 'photo'], 48.8675, 2.32944, 3, 'La place Vendôme (ainsi nommée depuis 1799, après avoir porté successivement les noms de place des Conquêtes, de place Louis-le-Grand à partir de 1699 puis de place des Piques à partir de 1792) est une place de Paris, située dans le 1er arrondissement.', 'The Place Vendôme Column-Paris.jpg', 'Place Vendôme'),
        // prettier-ignore
        p('Q857276', 'Musée d\'Art moderne de Paris', 'museum', ['museums', 'art'], 48.8643, 2.2978, 3, 'Le musée d\'Art moderne de Paris (anciennement : musée d\'Art moderne de la Ville de Paris, MAMVP), ou MAM Paris, situé au 11, avenue du Président-Wilson dans le 16e arrondissement de Paris, est un musée d\'art français.', 'Musée d\'Art moderne de la Ville de Paris.jpg', 'Musée d\'Art moderne de Paris'),
        // prettier-ignore
        p('Q334186', 'Abbaye Royale de Saint-Germain-des-Prés', 'church', ['monuments', 'history'], 48.85389, 2.33444, 3, 'L\'abbaye Saint-Germain-des-Prés (Sancti Germani de pratis), qui comprend l\'actuelle église Saint-Germain-des-Prés, est une ancienne abbaye bénédictine de Paris (France), située 3 place Saint-Germain-des-Prés dans l\'actuel 6e arrondissement.', 'Paris St-Germain-des-Prés.jpg', 'Abbaye de Saint-Germain-des-Prés'),
        // prettier-ignore
        p('Q1094338', 'Cité des sciences et de l\'industrie', 'museum', ['museums', 'history'], 48.89556, 2.38806, 3, 'La Cité des sciences et de l\'industrie (CSI) est un établissement français spécialisé dans la diffusion de la culture scientifique et technique.', 'Radio telescope de la Villette.jpg', 'Cité des sciences et de l\'industrie'),
        // prettier-ignore
        p('Q743206', 'Musée Picasso', 'museum', ['museums', 'art'], 48.85973, 2.36244, 3, 'Le musée Picasso est le musée national français consacré à la vie et à l\'œuvre de Pablo Picasso ainsi qu\'aux artistes qui lui furent liés.', 'Paris 3e Hôtel Salé 640.jpg', 'Musée Picasso (Paris)'),
        // prettier-ignore
        p('Q838691', 'Muséum national d\'histoire naturelle', 'museum', ['museums', 'history'], 48.84222, 2.35611, 3, 'Le Muséum national d\'histoire naturelle (MNHN) est un établissement français d\'enseignement supérieur, de recherche et de diffusion de la culture scientifique naturaliste (sciences de la vie, sciences de la Terre, anthropologie et disciplines dérivées),…', 'Grande galerie de l\'évolution, Paris 10 April 2014.jpg', 'Muséum national d\'histoire naturelle'),
        // prettier-ignore
        p('Q167863', 'Musée du quai Branly - Jacques-Chirac', 'museum', ['museums', 'art'], 48.86083, 2.2975, 3, 'Le musée du Quai Branly - Jacques-Chirac, plus communément appelé musée du Quai Branly, anciennement musée des Arts et Civilisations d\'Afrique, d\'Asie, d\'Océanie et des Amériques avant 2016, est un musée ethnographique situé dans le 7e arrondissement de…', 'Musée du quai Branly - 20150801 16h07 (10629).jpg', 'Musée du Quai Branly - Jacques-Chirac'),
        // prettier-ignore
        p('Q295844', 'Église Saint-Sulpice de Paris', 'church', ['monuments', 'history'], 48.851, 2.33492, 3, 'L\'église Saint-Sulpice est une église paroissiale catholique située dans le quartier de l\'Odéon, dans le 6e arrondissement de Paris.', 'Paris Saint-Sulpice Fassade 4-5 A.jpg', 'Église Saint-Sulpice de Paris'),
        // prettier-ignore
        p('Q730948', 'Jardin des plantes de Paris', 'park', ['nature', 'family'], 48.84389, 2.35972, 3, 'Le jardin des plantes de Paris, ou simplement Jardin des plantes, est un parc botanique, écologique et zoologique situé dans le 5e arrondissement de Paris.', 'Paris 75005 Grande Galerie de l\'Evolution 20070804.jpg', 'Jardin des plantes de Paris'),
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
        p('Q42182', 'Palais de Buckingham', 'monument', ['monuments', 'history', 'photo'], 51.501, -0.142, 5, 'Le palais de Buckingham (en anglais : Buckingham Palace) est la résidence officielle des souverains britanniques.', 'Buckingham Palace, London - April 2009.jpg', 'Palais de Buckingham'),
        // prettier-ignore
        p('Q83125', 'Tower Bridge', 'monument', ['monuments', 'history', 'photo'], 51.50556, -0.07528, 4, 'Le Tower Bridge (en français : « pont de la Tour ») est un pont basculant britannique situé à Londres et permettant notamment le passage de la Tamise aux véhicules motorisés.', 'London - London Tower Bridge - 140806 171049.jpg', 'Tower Bridge'),
        // prettier-ignore
        p('Q160659', 'London Eye', 'viewpoint', ['viewpoints', 'photo'], 51.50333, -0.11972, 4, 'London Eye (« l\'œil de Londres »), également surnommé Millennium Wheel (« la roue du millénaire »), est une grande roue mise en place à Londres pour les festivités de l\'an 2000, au même moment que le Dôme du Millénaire de Greenwich.', 'London Eye seen from the north bank of the Thames, London.jpg', 'London Eye'),
        // prettier-ignore
        p('Q130206', 'Pont de Londres', 'monument', ['monuments', 'history', 'photo'], 51.50806, -0.08778, 4, 'Le pont de Londres (en anglais : London Bridge) est un pont britannique enjambant la Tamise au niveau de la Cité de Londres — étant l\'un des quatre ponts gérés par les services du lord-maire — pour rejoindre les quartiers de Southwark et de Newington dans…', 'London Bridge from South bank.jpg', 'Pont de Londres'),
        // prettier-ignore
        p('Q163995', 'Emirates Stadium', 'monument', ['sport', 'monuments'], 51.555, -0.10833, 4, 'L\'Emirates Stadium, référencé sous le nom d\'Arsenal Stadium pour les compétitions de l\'UEFA, est un stade de football situé dans le nord de Londres, à Highbury dans le borough londonien d\'Islington.', 'London Emirates Stadium arsenal.jpg', 'Emirates Stadium'),
        // prettier-ignore
        p('Q173882', 'Cathédrale Saint-Paul de Londres', 'church', ['monuments', 'history'], 51.51378, -0.09831, 4, 'La cathédrale Saint-Paul de Londres est la cathédrale du diocèse de Londres de l\'Église d\'Angleterre. Elle a été construite après la destruction de l\'ancien édifice lors du grand incendie de Londres de 1666.', 'St Pauls aerial (cropped).jpg', 'Cathédrale Saint-Paul de Londres'),
        // prettier-ignore
        p('Q129143', 'Trafalgar Square', 'monument', ['monuments', 'history', 'photo'], 51.50806, -0.12806, 4, 'La place de Trafalgar (en anglais : Trafalgar Square) est une place de Westminster à Londres, au Royaume-Uni.', 'Trafalgar Square, London 2 - Jun 2009.jpg', 'Trafalgar Square'),
        // prettier-ignore
        p('Q186309', 'Madame Tussauds', 'museum', ['museums', 'history'], 51.52279, -0.15517, 4, 'Le musée de Madame Tussaud, ou Madame Tussauds (sans l\'apostrophe), est un musée de cire fondé en 1835 à Londres par l\'artiste française Marie Tussaud.', 'MadameTussaudMuseumLondon.JPG', 'Madame Tussauds'),
        // prettier-ignore
        p('Q169101', '10 Downing Street', 'monument', ['monuments', 'history', 'photo'], 51.50333, -0.12778, 4, 'Le 10 Downing Street est la résidence officielle et le lieu de travail du Premier ministre du Royaume-Uni de Grande-Bretagne et d\'Irlande du Nord, situé sur Downing Street dans la Cité de Westminster, près des chambres du Parlement, au cœur de Londres.', '10 Downing Street. MOD 45155532 (cropped).jpg', '10 Downing Street'),
        // prettier-ignore
        p('Q192988', 'Observatoire royal de Greenwich', 'monument', ['monuments', 'history', 'photo'], 51.47783, -0.00139, 4, 'L\'Observatoire royal de Greenwich (en anglais Royal Observatory, Greenwich abrégé par le sigle ROG ; anciennement Royal Greenwich Observatory ou RGO) est un observatoire astronomique britannique situé dans Greenwich Park, dans la banlieue est de Londres,…', 'Royal observatory greenwich.jpg', 'Observatoire royal de Greenwich'),
        // prettier-ignore
        p('Q213322', 'Victoria and Albert Museum', 'museum', ['museums', 'art'], 51.49685, -0.17162, 4, 'Le Victoria and Albert Museum, souvent abrégé « V&A », est un musée national d\'art situé à Londres, dans le quartier de South Kensington.', 'Victoria & Albert Museum Entrance, London, UK - Diliff.jpg', 'Victoria and Albert Museum'),
        // prettier-ignore
        p('Q207385', 'Palais de Kensington', 'monument', ['monuments', 'history', 'photo'], 51.50528, -0.18833, 3, 'Le palais de Kensington (en anglais : Kensington Palace) est une résidence royale de Londres, capitale du Royaume-Uni.', 'Kensington Palace.jpg', 'Palais de Kensington'),
        // prettier-ignore
        p('Q272162', 'Palais Saint James', 'monument', ['monuments', 'history', 'photo'], 51.50472, -0.13778, 3, 'Le palais Saint James (en anglais : St. James’s Palace) est l’un des plus vieux palais de Londres. Il est situé entre Pall Mall et The Mall, juste au nord de St James’s Park.', 'St James\'s Palace, London - geograph.org.uk - 7963883.jpg', 'Palais Saint James'),
        // prettier-ignore
        p('Q674773', 'Science Museum de Londres', 'museum', ['museums', 'history'], 51.4975, -0.17472, 3, 'Le Science Museum (en français : « Musée de la science ») est un musée scientifique gratuit situé dans le quartier de Kensington à Londres et qui expose une collection de plus de 300 000 objets, instruments ou machines témoins de la science de leur temps.', 'Science Museum, Exhibition Road (cropped).jpg', 'Science Museum de Londres'),
        // prettier-ignore
        p('Q332474', 'Harrods', 'shopping', ['shopping'], 51.49959, -0.16352, 3, 'Harrods est un grand magasin de luxe, situé sur Brompton Road dans le quartier de Knightsbridge, à Londres. La société a été membre de l\'Association Internationale des Grands Magasins de 1928 à 1935.', 'HarrodsDay.jpg', 'Harrods'),
        // prettier-ignore
        p('Q739364', 'Cathédrale de Westminster', 'church', ['monuments', 'history'], 51.49583, -0.13947, 3, 'La cathédrale métropolitaine du Très-Précieux-Sang, communément dénommée cathédrale de Westminster, est la cathédrale catholique de l\'archidiocèse catholique de Westminster, siège primatial et métropolitain de l\'Église catholique en Angleterre et Pays de…', 'Westminster Cathedral London, 4th May 2024 - 53708806889.jpg', 'Cathédrale de Westminster'),
        // prettier-ignore
        p('Q216185', 'Charing Cross', 'monument', ['monuments', 'history', 'photo'], 51.5073, -0.12755, 3, 'Charing Cross est une intersection de six rues importantes de Londres : The Mall (passant sous l\'Admiralty Arch), Whitehall, The Strand, Pall Mall, Cockspur Street, et Northumberland Avenue.', 'Charing Cross station Eleanor cross.jpg', 'Charing Cross'),
        // prettier-ignore
        p('Q270263', 'Zoo de Londres', 'experience', ['family', 'nature'], 51.53556, -0.15583, 3, 'Le zoo de Londres est un parc zoologique anglais, situé dans le district de la Cité de Westminster de la capitale, Londres. Il a ouvert ses portes le 27 avril 1828, ce qui en fait le plus ancien zoo scientifique du monde.', 'Snowdon Aviary at London Zoo, England-16Aug2009.jpg', 'Zoo de Londres'),
        // prettier-ignore
        p('Q171255', 'Cutty Sark', 'museum', ['museums', 'history'], 51.48278, -0.00972, 3, 'Le Cutty Sark est un voilier clipper trois-mâts carré britannique, mis à l\'eau en 1869.', 'Cutty Sark (16719233476).jpg', 'Cutty Sark'),
        // prettier-ignore
        p('Q460735', 'West End', 'neighborhood', ['photo', 'shopping'], 51.51333, -0.12861, 3, 'Le terme West End est communément utilisé pour faire référence au West End of London, une aire urbaine de Londres largement incluse dans la cité de Westminster, mais aussi partiellement dans le borough londonien de Camden.', 'Open Happiness Piccadilly Circus Blue-Pink Hour 120917-1126-jikatu.jpg', 'West End'),
        // prettier-ignore
        p('Q739341', 'Regent\'s Park', 'park', ['nature', 'family'], 51.53222, -0.15667, 3, 'Regent\'s Park (officiellement The Regent\'s Park) est l\'un des parcs royaux de Londres.', 'Regent\'s Park London.jpg', 'Regent\'s Park'),
        // prettier-ignore
        p('Q270920', 'Royal Academy', 'museum', ['museums', 'art'], 51.50917, -0.13944, 3, 'La Royal Academy of Arts est une institution britannique dont l\'objectif est la promotion des arts visuels (peinture, gravure, sculpture, architecture…) par des expositions et l\'organisation d\'un enseignement et de débats.', 'Royal Academy Simon Fieldhouse.jpg', 'Royal Academy of Arts'),
        // prettier-ignore
        p('Q749808', 'Imperial War Museum', 'museum', ['museums', 'history'], 51.49583, -0.10861, 3, 'L’Imperial War Museum (Musée Impérial de la Guerre) est un organisme national de musées militaires britannique créé en 1917 et aujourd\'hui composé de cinq sites, dont trois à Londres.', 'Imperial War Museum. London, UK.jpg', 'Imperial War Museum'),
        // prettier-ignore
        p('Q1335201', 'St Martin-in-the-Fields', 'church', ['monuments', 'history'], 51.50889, -0.12694, 3, 'L\'église St Martin-in-the-Fields (littéralement, Saint-Martin-des-Champs) est une église anglicane située au coin nord-est de Trafalgar Square dans la Cité de Westminster, Londres. Elle est dédiée à saint Martin de Tours.', 'St martin in the fields exterior.jpg', 'St Martin-in-the-Fields (Londres)'),
        // prettier-ignore
        p('Q533697', 'Cimetière de Highgate', 'monument', ['monuments', 'history', 'photo'], 51.567, -0.147, 3, 'Le cimetière de Highgate est un cimetière situé à Highgate, un quartier du nord de Londres (Royaume-Uni).', 'Highgate Cemetery East.JPG', 'Cimetière de Highgate'),
        // prettier-ignore
        p('Q822607', 'Kensington Gardens', 'park', ['nature', 'family'], 51.50722, -0.18028, 3, 'Les Kensington Gardens, autrefois les jardins privés du palais de Kensington, sont l\'un des parcs royaux de Londres et se trouvent immédiatement à l\'ouest de Hyde Park.', 'Hyde Park Albert Memorial Jan 2006.jpg', 'Kensington Gardens'),
        // prettier-ignore
        p('Q195436', 'Tate Britain', 'museum', ['museums', 'art'], 51.49111, -0.1275, 3, 'La Tate Britain, connue de 1897 à 1932 sous le nom de National Gallery of British Art, puis de Tate Gallery de 1932 à 2000, est un musée d\'art situé dans le quartier de Millbank, dans la Cité de Westminster, à Londres, en Angleterre.', 'Tate Britain, Millbank - panoramio (1).jpg', 'Tate Britain'),
        // prettier-ignore
        p('Q1199924', 'National Maritime Museum', 'museum', ['museums', 'history'], 51.4811, -0.00556, 3, 'Le National Maritime Museum de Londres est le plus important musée maritime britannique et l\'un des plus importants au monde.', 'EH1211481 National Maritime Museum 10 (cropped).JPG', 'National Maritime Museum'),
        // prettier-ignore
        p('Q757178', 'HMS Belfast', 'museum', ['museums', 'history'], 51.50667, -0.08139, 3, 'Le HMS Belfast (C35) est un croiseur léger de classe Town de la Royal Navy. C\'est l\'un des seuls navires de la Seconde Guerre mondiale conservé par les Britanniques, il est aujourd\'hui dans le port de Londres.', 'HMS Belfast (C35) (9899954683).jpg', 'HMS Belfast'),
        // prettier-ignore
        p('Q1344889', 'Somerset House', 'monument', ['monuments', 'history', 'photo'], 51.51111, -0.11778, 3, 'La Somerset House est un grand bâtiment néo-classique situé directement au nord du Waterloo Bridge, sur la rive gauche de la Tamise, dans le centre de Londres. Il donne directement sur le Strand, l\'une des plus célèbres avenues de la capitale britannique.', 'Somerset House, Strand.jpg', 'Somerset House'),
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
        p('Q159884', 'Stade olympique de Rome', 'monument', ['sport', 'monuments'], 41.93389, 12.45472, 4, 'Le stade olympique de Rome (en italien : stadio olimpico di Roma) est un stade construit en 1953 au cœur du Foro Italico au Nord de Rome.', 'Stadio Olimpico (Roma, ITA).jpg', 'Stade olympique de Rome'),
        // prettier-ignore
        p('Q192784', 'Colonne Trajane', 'monument', ['monuments', 'history', 'photo'], 41.89583, 12.48417, 3, 'La colonne Trajane (en latin : Columna Traiani) est une colonne triomphale romaine située sur le forum de Trajan à Rome. Elle mesure 40 mètres de hauteur.', 'Trajan column (Rome) September 2015-2.jpg', 'Colonne Trajane'),
        // prettier-ignore
        p('Q223079', 'Palais du Quirinal', 'monument', ['monuments', 'history', 'photo'], 41.9, 12.4875, 3, 'Le palais du Quirinal (en italien : Palazzo del Quirinale) est un palais romain, qui se trouve sur la colline du Quirinal et qui fait face à la place du même nom, à Rome. Il est situé à l\'intérieur du complexe de rues connu sous le nom de Trident.', 'Quirinale palazzo e obelisco con dioscuri Roma.jpg', 'Palais du Quirinal'),
        // prettier-ignore
        p('Q211233', 'Esquilin', 'viewpoint', ['viewpoints', 'photo'], 41.89556, 12.49667, 3, 'L\'Esquilin (en latin : Esquilinus ou Exquilinus) est l\'une des sept collines de Rome, située à l\'est du centre historique de la ville.', 'Esquilino - tempio di Minerva medica - Horti liciniani 2059.JPG', 'Esquilin'),
        // prettier-ignore
        p('Q5786', 'Arc de Constantin', 'monument', ['monuments', 'history', 'photo'], 41.88983, 12.49061, 3, 'L’arc de Constantin est un arc de triomphe à Rome, situé entre le Colisée et le Palatin. Il se trouve de nos jours dans le rione du Celio, l\'ancienne route des triomphes.', 'Arch of Constantine (Rome) - South side, from Via triumphalis.jpg', 'Arc de Constantin'),
        // prettier-ignore
        p('Q625149', 'Mur d\'Aurélien', 'monument', ['monuments', 'history', 'photo'], 41.87329, 12.49896, 3, 'Le mur d\'Aurélien (en latin : Muri Aureliani, littéralement « les murs d\'Aurélien ») est une enceinte fortifiée construite de 271 à 282 afin de protéger la ville de Rome, capitale de l\'Empire romain, à une époque où l\'insécurité a mis fin à la période de…', 'Celio - le mura tra porta san Sebastiano e porta Ardeatina 1974.JPG', 'Mur d\'Aurélien'),
        // prettier-ignore
        p('Q216104', 'Cælius', 'viewpoint', ['viewpoints', 'photo'], 41.88359, 12.49499, 3, 'Le Cælius (en latin : Caelianus ou Caelius Mons ; en italien : Celio) est une des sept collines de Rome et se situe au sud-est du centre historique de Rome, dans l\'actuel rione de Celio.', 'Caelian Hill.jpg', 'Cælius'),
        // prettier-ignore
        p('Q719794', 'Église du Gesù', 'church', ['monuments', 'history'], 41.89583, 12.47972, 3, 'L\'église du Gesù (en italien, chiesa del Gesù) ou église de Jésus, église du Saint-Nom-de-Jésus, est un édifice religieux catholique de Rome, situé près de la piazza Venezia.', 'Jesus Church.jpg', 'Église du Gesù de Rome'),
        // prettier-ignore
        p('Q770847', 'Mausolée d\'Auguste', 'monument', ['monuments', 'history', 'photo'], 41.90611, 12.47639, 3, 'Le mausolée d\'Auguste est un monument funéraire construit à partir de 28 av. J.-C. par Auguste — alors appelé Imperator Caesar Divi Filius Octavianus — pour lui-même et les membres de la famille impériale.', 'Photographs of the Mausoleum of Augustus 14 (cropped).jpg', 'Mausolée d\'Auguste'),
        // prettier-ignore
        p('Q15124814', 'Piazza di Spagna', 'monument', ['monuments', 'history', 'photo'], 41.90595, 12.48206, 3, 'La place d\'Espagne (piazza di Spagna, en italien) est l\'une des principales places piétonnes touristiques du centre historique de Rome en Italie, située dans le quartier des boutiques de luxe de Rome, avec les via Condotti, via del Corso, via Borgognona,…', 'Scalinata della Trinità dei Monti.jpg', 'Piazza di Spagna'),
        // prettier-ignore
        p('Q753791', 'Temple de Vesta', 'monument', ['monuments', 'history', 'photo'], 41.89171, 12.48621, 3, 'Le temple de Vesta (en latin : Aedes Vestae) est un temple romain dédié à Vesta situé sur le Forum romain. Ce très ancien petit temple rond aurait été édifié, à Rome, sous le règne de Numa Pompilius, au VIIe siècle av.', 'Temple of Vesta 3D.jpg', 'Temple de Vesta (Rome)'),
        // prettier-ignore
        p('Q281330', 'Muraille Servienne', 'monument', ['monuments', 'history', 'photo'], 41.90167, 12.50167, 3, 'La muraille Servienne ou mur Servien (en latin Murus Servii Tullii, « mur de Servius Tullius ») ou encore muraille républicaine est une enceinte défensive élevée à partir du VIe siècle av. J.-C. autour des sept collines de Rome et protégeant la ville antique.', 'Servian Wall.JPG', 'Muraille Servienne'),
        // prettier-ignore
        p('Q738214', 'Basilique Saint-Laurent-hors-les-Murs', 'church', ['monuments', 'history'], 41.90253, 12.52055, 3, 'La basilique Saint-Laurent-hors-les-Murs (basilica di San Lorenzo fuori le mura en italien) est une basilique mineure de Rome.', 'Basilica of Saint Lawrence outside the Walls.jpg', 'Basilique Saint-Laurent-hors-les-Murs'),
        // prettier-ignore
        p('Q848386', 'Palais Farnèse', 'monument', ['monuments', 'history', 'photo'], 41.89469, 12.47081, 3, 'Le palais Farnèse est un palais de la Haute Renaissance à Rome, situé à Regole, sur la place Farnèse. Il est l\'un des édifices les plus importants de la Renaissance italienne.', 'Palais Farnese.jpg', 'Palais Farnèse'),
        // prettier-ignore
        p('Q318660', 'Basilique Santa Maria in Aracoeli', 'church', ['monuments', 'history'], 41.89389, 12.48333, 3, 'La basilique Santa Maria in Aracoeli (en français : basilique Sainte-Marie d\'Aracœli soit « Sainte Marie de l\'autel du ciel ») est une basilique de Rome, située au sommet du Capitole, derrière le monument à Victor-Emmanuel II.', 'Santa Maria in Aracoeli (Rome) - Facade.jpg', 'Basilique Santa Maria in Aracoeli'),
        // prettier-ignore
        p('Q746102', 'Cloaca Maxima', 'monument', ['monuments', 'history', 'photo'], 41.88889, 12.48028, 3, 'La Cloaca Maxima est un long canal, principal égout collecteur de la Rome antique.', '040227 tevere16CloacaMaxima.jpg', 'Cloaca Maxima'),
        // prettier-ignore
        p('Q622438', 'Domus aurea', 'monument', ['monuments', 'history', 'photo'], 41.89139, 12.49528, 3, 'La Domus aurea ou Maison dorée est un immense palais impérial de la Rome antique, construit pour Néron, qui couvrait une partie importante de Rome intra muros sur plusieurs dizaines d\'hectares.', 'EingangDomusAurea.jpg', 'Domus aurea'),
        // prettier-ignore
        p('Q1127325', 'Pont Milvius', 'monument', ['monuments', 'history', 'photo'], 41.93556, 12.46694, 3, 'Le pont Milvius (en italien ponte Milvio, dans l\'usage familier des Romains ponte Mollo ou ponte Molle — littéralement « pont mou » — aussi, en latin : pons Mulvius ou pons Milvius) est un pont romain en arc fortifié-porte de ville du IIe siècle av.', 'Ponte Milvio HD.jpg', 'Pont Milvius'),
        // prettier-ignore
        p('Q944814', 'Théâtre de Pompée', 'monument', ['localCulture', 'monuments'], 41.89528, 12.47361, 3, 'Le théâtre de Pompée est un théâtre romain situé au Champ de Mars, à Rome, dans l\'actuel rione du Parione, construit par le consul Pompée, « un des grands conquérants de Rome » entre 61 et 55 av. J.-C.', 'Theatre of Pompey 3D cut out.png', 'Théâtre de Pompée'),
        // prettier-ignore
        p('Q685940', 'Basilique Sainte-Croix-de-Jérusalem', 'church', ['monuments', 'history'], 41.88778, 12.51639, 3, 'La basilique Sainte-Croix-de-Jérusalem (en latin : Basilica Sanctae Crucis in Hierusalem, en italien : Basilica di Santa Croce in Gerusalemme) est une basilique catholique de Rome. C\'est l\'une des sept églises de pèlerinage de Rome.', 'Santa croce di gerusalemme at Night.jpg', 'Basilique Sainte-Croix-de-Jérusalem'),
        // prettier-ignore
        p('Q569253', 'Basilique Santa Maria degli Angeli e dei Martiri', 'church', ['monuments', 'history'], 41.90306, 12.49694, 3, 'La basilique Sainte-Marie-des-Anges-et-des-Martyrs (en italien : basilica Santa Maria degli Angeli e dei Martiri) est une basilique religieuse catholique de Rome, située place de la République, non loin de la gare de Roma Termini.', 'Basilica di Santa Maria degli Angeli e dei Martiri - 22-11-2019.jpg', 'Basilique Santa Maria degli Angeli e dei Martiri'),
        // prettier-ignore
        p('Q1229008', 'Église et couvent de la Trinité-des-Monts de Rome', 'church', ['monuments', 'history'], 41.90625, 12.48358, 3, 'L\'église de la Sainte-Trinité-des-Monts (en italien : chiesa della Santissima Trinità dei Monti) de Rome, lieu de culte catholique, est l\'une des églises nationales françaises de Rome.', 'Trinità dei Monti (Rome) - esterno.jpg', 'Église et couvent de la Trinité-des-Monts'),
        // prettier-ignore
        p('Q2266081', 'Galerie nationale d\'art ancien', 'museum', ['museums', 'art'], 41.90278, 12.48953, 2, 'La galerie nationale d’Art ancien (en italien : Gallerie nazionali d\'Arte antica) est une galerie de peintures fondée en 1895 à Rome.', 'PalaisBarberini-Facade avant du palais.JPG', 'Galerie nationale d\'Art ancien'),
        // prettier-ignore
        p('Q1492387', 'Galerie Nationale d\'Art Moderne et Contemporain', 'museum', ['museums', 'art'], 41.91705, 12.47998, 2, 'La galerie nationale d\'Art moderne et contemporain (en italien : Galleria nazionale d\'arte moderna e contemporanea) ou GNAM, est un musée national italien situé dans la villa Borghèse à Rome et ouvert en 1883.', 'Galleria nazionale d\'arte moderna - Rome, Italy - DSC05142.jpg', 'Galerie nationale d\'Art moderne et contemporain'),
        // prettier-ignore
        p('Q15055388', 'Musée national étrusque de la villa Giulia', 'museum', ['museums', 'art'], 41.91864, 12.47626, 2, 'Le Musée national étrusque de la villa Giulia (en italien, Museo Nazionale Etrusco di Villa Giulia) est un musée de Rome consacré aux civilisations étrusque et falisque. C\'est le plus grand musée étrusque du monde.', 'Villa Giulia modified.jpg', 'Musée national étrusque de la villa Giulia'),
        // prettier-ignore
        p('Q1275123', 'Musée de la Civilisation romaine', 'museum', ['museums', 'history'], 41.83152, 12.47774, 2, 'Le musée de la Civilisation romaine (italien : Museo della civiltà romana) est situé à Rome, dans le quartier de l\'EUR.', 'Roma EUR Colonnato MCR BW.jpg', 'Musée de la Civilisation romaine'),
        // prettier-ignore
        p('Q2669644', 'Musée d\'Art contemporain de Rome', 'museum', ['museums', 'art'], 41.91282, 12.50222, 2, 'Le musée d\'Art contemporain de Rome, ou MACRo (Museo di Arte contemporanea di Roma), est un musée municipal d\'art contemporain situé près de porta Pia dans le quartier Salario à Rome.', 'Macro Rome2.jpg', 'Musée d\'Art contemporain de Rome'),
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
        p('Q159848', 'Camp Nou', 'monument', ['sport', 'monuments'], 41.38083, 2.12278, 4, 'Le Camp Nou ([ˈkam ˈnɔw], « nouveau terrain » en catalan), également appelé Spotify Camp Nou par contrat de nommage depuis 2022, est un stade de football, situé à Barcelone dans le district des Corts, en Espagne.', 'Camp Nou aerial (cropped).jpg', 'Camp Nou'),
        // prettier-ignore
        p('Q336246', 'Tour Glòries', 'monument', ['monuments', 'history', 'photo'], 41.40349, 2.18952, 3, 'La tour Glòries /ˈɡɫɔɾiəs/, anciennement tour Agbar /əɡˈbaɾ/, est un gratte-ciel de Barcelone en Espagne, datant du début du XXIe siècle.', 'Torre Agbar - Barcelona, Spain - Jan 2007.jpg', 'Tour Glòries'),
        // prettier-ignore
        p('Q850593', 'La Rambla', 'monument', ['monuments', 'history', 'photo'], 41.38139, 2.17306, 3, 'La Rambla, les Ramblas ou les Rambles (prononcé en catalan : [lə(s) ˈram.bɫə(s)]) est une avenue emblématique de Barcelone qui relie la place de Catalogne, centre névralgique de la ville, au Port Vell où se dresse la colonne Christophe Colomb.', '15-10-27-Vista des de l\'estàtua de Colom a Barcelona-WMA 2791.jpg', 'La Rambla'),
        // prettier-ignore
        p('Q822881', 'Place de Catalogne', 'monument', ['monuments', 'history', 'photo'], 41.38703, 2.17008, 3, 'La place de Catalogne (en catalan : Plaça de Catalunya) est une des principales places de Barcelone, en Espagne. D\'une superficie d\'environ 5 hectares, elle relie la Vieille-ville de Barcelone et l\'Eixample.', '14-08-06-barcelona-RalfR-304.jpg', 'Place de Catalogne (Barcelone)'),
        // prettier-ignore
        p('Q746333', 'Casa Vicens', 'museum', ['museums', 'history'], 41.40349, 2.15064, 3, 'La Casa Vicens est un édifice moderniste situé à Barcelone, dans le district de Gràcia. Construit par Antoni Gaudí, c’est le premier projet majeur de l’architecte.', 'Gaudí - Casa Vicens.JPG', 'Casa Vicens'),
        // prettier-ignore
        p('Q597051', 'Palais Güell', 'monument', ['monuments', 'history', 'photo'], 41.37882, 2.17439, 3, 'Le palais Güell (en catalan : Palau Güell) est l\'une des réalisations de l\'architecte Antoni Gaudí à Barcelone qui sont inscrites depuis 1984 sur la liste du patrimoine mondial de l\'Unesco sous la dénomination « Œuvres d’Antoni Gaudí ».', 'Palau Güell, Antoni Gaudi, Barcelona 2.jpg', 'Palais Güell'),
        // prettier-ignore
        p('Q867072', 'Fondation Joan-Miró', 'museum', ['museums', 'art'], 41.36861, 2.16, 3, 'La fondation Joan-Miró, initialement baptisée Centre d\'études d\'art contemporain de Barcelone, est une institution privée qui a pour principale activité la conservation et l\'exposition d\'œuvres de Joan Miró.', 'Fundació Miró.JPG', 'Fondation Joan-Miró'),
        // prettier-ignore
        p('Q941385', 'Vieille ville de Barcelone', 'neighborhood', ['photo', 'shopping'], 41.38083, 2.17306, 3, 'La Vieille ville (en catalan : Ciutat Vella) est l\'un des dix districts (district n° I) de la ville de Barcelone (Catalogne).', 'Barcellona ramblas 2004 09.jpg', 'Vieille ville de Barcelone'),
        // prettier-ignore
        p('Q908802', 'Église Sainte-Marie-de-la-Mer de Barcelone', 'church', ['monuments', 'history'], 41.38361, 2.18194, 2, 'La basilique Sainte-Marie-de-la-Mer (en catalan : Basílica Santa Maria del Mar, en espagnol : Basílica de Santa María del Mar) est une église de Barcelone en Catalogne, située dans le quartier de la Ribera.', 'Santa Maria del Mar, Barcelona 05.jpg', 'Basilique Sainte-Marie-de-la-Mer de Barcelone'),
        // prettier-ignore
        p('Q631075', 'Arc de triomphe', 'monument', ['monuments', 'history', 'photo'], 41.39111, 2.18056, 2, 'L\'Arc de triomphe de Barcelone (Arc de Triomf de Barcelona en catalan) a été construit par l\'architecte Josep Vilaseca i Casanovas (1848-1910), en tant que porte principale de l\'Exposition universelle de 1888 situé dans le parc de la Ciutadella.', 'Arc de Triomf Barcelona.jpg', 'Arc de triomphe (Barcelone)'),
        // prettier-ignore
        p('Q616238', 'Musée du FC Barcelone', 'museum', ['museums', 'history'], 41.38039, 2.12064, 2, 'Le musée FCBarcelona Président Nuñez est le musée du FC Barcelone. Il se trouve au Camp Nou et a été inauguré le 24 septembre 1984, sous la présidence de Josep Lluís Núñez.', 'Barcelona 274.JPG', 'Musée du FC Barcelone'),
        // prettier-ignore
        p('Q1067140', 'Musée d\'art contemporain de Barcelone', 'museum', ['museums', 'art'], 41.38311, 2.16679, 2, 'Le musée d\'Art contemporain de Barcelone (Museu d\'Art Contemporani de Barcelona), ou MACBA, est un musée consacré principalement à l\'exposition d\'œuvres réalisées pendant la seconde moitié du XXe siècle.', 'Barcelona - Museu d\'Art Contemporani de Barcelona (MACBA).jpg', 'Musée d\'Art contemporain de Barcelone'),
        // prettier-ignore
        p('Q220013', 'Jardin zoologique de Barcelone', 'experience', ['family', 'nature'], 41.38788, 2.19119, 2, 'Le parc zoologique de Barcelone est un parc zoologique espagnol de Catalogne géré et administrée par la mairie de Barcelone, à travers la société anonyme Barcelona de Serveis Municipals) (B:SM).', 'Zoo de Barcelona.JPG', 'Parc zoologique de Barcelone'),
        // prettier-ignore
        p('Q301135', 'Parc de la Ciutadella', 'park', ['nature', 'family'], 41.38811, 2.18752, 2, 'Le parc de la Ciutadella est un parc situé dans le centre de Barcelone. Il fut construit sur les terrains laissés par une citadelle détruite en 1868 et qui lui donnent son nom pour l\'Exposition universelle de 1888.', 'Vista aèria Ciutadella 1960.jpg', 'Parc de la Ciutadella'),
        // prettier-ignore
        p('Q2288815', 'Colonne Christophe Colomb de Barcelone', 'monument', ['monuments', 'history', 'photo'], 41.3758, 2.17776, 2, 'La colonne Christophe Colomb est une colonne commémorative de Barcelone conçue par l\'architecte Gaietà Buïgas, élevée en 1888 en l’honneur de Christophe Colomb, sur la Rambla.', 'Monument a Colom 2.jpg', 'Colonne Christophe Colomb'),
        // prettier-ignore
        p('Q1373728', 'Observatoire Fabra', 'monument', ['monuments', 'history', 'photo'], 41.41841, 2.12405, 2, 'L\'Observatoire Fabra (catalan : Observatori Fabra) est un observatoire astronomique de Barcelone, en Catalogne, Espagne, situé à 415 mètres d\'altitude. Fondé en 1904, il est le quatrième plus ancien observatoire en activité dans le monde.', 'Observatori Fabra - Vista des del Tibidabo - 1.jpg', 'Observatoire Fabra'),
        // prettier-ignore
        p('Q2013874', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 41.37504, 2.14911, 2, 'La place d\'Espagne (en catalan : Plaça d\'Espanya) est une place publique du centre de Barcelone, située à la frontière des arrondissements de l\'Eixample et de Sants-Montjuïc. Elle est la porte d\'entrée, urbanistique et touristique, de la colline de Montjuïc.', 'Plaça d\'Espanya (Barcelona) 03.jpg', 'Place d\'Espagne (Barcelone)'),
        // prettier-ignore
        p('Q1333395', 'Els Quatre Gats', 'monument', ['monuments', 'history', 'photo'], 41.38578, 2.17367, 2, 'Els Quatre Gats (en français : Les Quatre Chats), est un célèbre ancien cabaret de Barcelone, en Catalogne, fondé en 1897 par Pere Romeu dans le quartier gothique de la ville.', '15-10-27-Els Quatre Gats-RalfR-WMA 2729.jpg', 'Els Quatre Gats'),
        // prettier-ignore
        p('Q1200948', 'Aquarium de Barcelone', 'experience', ['family', 'water'], 41.37667, 2.18417, 2, 'L\'aquarium de Barcelone (en catalan : Aquàrium de Barcelona), situé dans le port Vell de Barcelone, est le principal et unique grand aquarium de la ville et de la Catalogne.', 'Queen Angelfish 14-05-2009 15-24-48.JPG', 'Aquarium de Barcelone'),
        // prettier-ignore
        p('Q791045', 'Avinguda Diagonal', 'neighborhood', ['photo', 'shopping'], 41.39639, 2.15806, 2, 'L’avenue Diagonale (nom officiel en catalan : avinguda Diagonal) est une avenue et l\'une des principales artères de Barcelone, Catalogne, en Espagne.', 'AvingudaDiagonal.jpg', 'Avenue Diagonale'),
        // prettier-ignore
        p('Q593202', 'Dona i ocell', 'monument', ['monuments', 'history', 'photo'], 41.37781, 2.14697, 2, 'La sculpture Femme et oiseau (en catalan : dona i ocell [ˈdɔ.nə j uˈseʎ]) est une œuvre de Joan Miró de 22 mètres de haut située dans le parc Joan-Miró de Barcelone. Réalisée en 1983, C\'est la dernière œuvre de grande dimension du maître.', 'Dona i Ocell.JPG', 'Femme et Oiseau'),
        // prettier-ignore
        p('Q1046405', 'Casa Calvet', 'monument', ['monuments', 'history', 'photo'], 41.39083, 2.17306, 2, 'La casa Calvet est un bâtiment construit à Barcelone par l\'architecte catalan Antoni Gaudí.', 'Gaudí Calvet edited.jpg', 'Casa Calvet'),
        // prettier-ignore
        p('Q1321526', 'Monastère de Pedralbes', 'church', ['monuments', 'history'], 41.39556, 2.11222, 2, 'Le monastère royal de Sainte Marie de Pedralbes est un ensemble de bâtiments gothiques de Barcelone.', 'Monestir de Pedralbes. Aèria.jpg', 'Monastère de Pedralbes'),
        // prettier-ignore
        p('Q1048705', 'Château des trois dragons', 'museum', ['museums', 'history'], 41.38807, 2.18339, 2, 'Le Château des Trois Dragons (en catalan, Castell dels Tres Dragons) est le nom populaire du bâtiment moderniste construit par Lluís Domènech i Montaner en 1887-1888 pour accueillir un café-restaurant pour l\'Exposition universelle de 1888.', 'Tres Dragons 2022.jpg', 'Château des Trois Dragons'),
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
        timezone: 'Europe/Madrid',
      },
      places: [
        // prettier-ignore
        p('Q164027', 'Bernabéu', 'monument', ['sport', 'monuments'], 40.45306, -3.68835, 4, 'Le stade Bernabéu (anciennement Stade Santiago Bernabéu) est un stade de football situé à Madrid, en Espagne. Inauguré le 14 décembre 1947 et propriété du Real Madrid, sa capacité est depuis 2024 de 83 186 places.', 'Estadio Santiago Bernabéu Madrid.jpg', 'Bernabéu'),
        // prettier-ignore
        p('Q160112', 'Musée du Prado', 'museum', ['museums', 'art'], 40.41389, -3.69222, 4, 'Le musée du Prado (en espagnol : Museo Nacional del Prado) à Madrid (Espagne) est l\'une des plus grandes et des plus importantes pinacothèques du monde.', 'Museo del Prado 2016 (25185969599).jpg', 'Musée du Prado'),
        // prettier-ignore
        p('Q460889', 'Musée national centre d\'art Reina Sofía', 'museum', ['museums', 'art'], 40.40857, -3.694, 3, 'Le musée national centre d\'art Reina Sofía (en espagnol, Museo Nacional Centro de Arte Reina Sofía, abrégé en MNCARS), appelé simplement le « Reina Sofia » est un musée national espagnol d’art moderne et contemporain situé à Madrid, qui couvre la période…', 'MNCARS 05.jpg', 'Musée national centre d\'art Reina Sofía'),
        // prettier-ignore
        p('Q171517', 'Palais royal de Madrid', 'monument', ['monuments', 'history', 'photo'], 40.41795, -3.71431, 3, 'Le palais royal de Madrid (Palacio Real de Madrid) est la résidence officielle du roi d\'Espagne. Les rois actuels n\'y résident pas, demeurant plutôt au palais de la Zarzuela. Le palais royal est utilisé pour des fonctions protocolaires.', 'Palacio Real de Madrid Julio 2016 (cropped).jpg', 'Palais royal de Madrid'),
        // prettier-ignore
        p('Q849711', 'Cathédrale de l\'Almudena', 'church', ['monuments', 'history'], 40.41556, -3.71444, 3, 'La cathédrale Sainte-Marie-Royale de l\'Almudena (en espagnol : catedral de Santa María la Real de la Almudena) est la toute récente cathédrale de Madrid, capitale du royaume d\'Espagne, construite face au palais royal au cours du XXe siècle.', 'Almudena 2022 - overview.jpg', 'Cathédrale de l\'Almudena'),
        // prettier-ignore
        p('Q176251', 'Musée Thyssen-Bornemisza', 'museum', ['museums', 'art'], 40.41604, -3.69493, 3, 'Le musée national Thyssen-Bornemisza est un musée d\'art ancien, moderne et contemporain situé à Madrid (Espagne).', 'Site of the Retiro and the Prado in Madrid 49 (29684554308).jpg', 'Musée Thyssen-Bornemisza'),
        // prettier-ignore
        p('Q1123493', 'Plaza Mayor de Madrid', 'monument', ['monuments', 'history', 'photo'], 40.41546, -3.70738, 3, 'La Plaza Mayor (en français, équivalent de « grand-place ») est une place de la ville de Madrid, en Espagne.', 'Madrid, Plaza Mayor, 2016, (02).jpg', 'Plaza Mayor de Madrid'),
        // prettier-ignore
        p('Q1131807', 'Parc du Retiro', 'park', ['nature', 'family'], 40.415, -3.68389, 3, 'Le parc du Retiro est un grand parc de 125 hectares et plus de 15 000 arbres situé à Madrid. Il fut créé entre 1630 et 1640.', 'June Parc Retiro Madrid - Mythos Spain Photography 2014 - panoramio (8).jpg', 'Parc du Retiro'),
        // prettier-ignore
        p('Q427163', 'Puerta del Sol', 'monument', ['monuments', 'history', 'photo'], 40.41694, -3.70361, 3, 'La Puerta del Sol (littéralement « porte du Soleil » en espagnol) est l\'une des places les plus connues et les plus animées de Madrid, en Espagne.', 'Puerta del Sol (Madrid) 10.jpg', 'Puerta del Sol (Madrid)'),
        // prettier-ignore
        p('Q1352282', 'Musée archéologique national de Madrid', 'museum', ['museums', 'history'], 40.42365, -3.68942, 3, 'Le musée archéologique national (museo arqueológico nacional) d\'Espagne est situé à Madrid, dans le palais de la bibliothèque et des musées nationaux, à côté de la place Colomb, partageant ses locaux avec la Bibliothèque nationale d\'Espagne.', 'Museo Arqueológico Nacional (35039235760).jpg', 'Musée archéologique national de Madrid'),
        // prettier-ignore
        p('Q1367970', 'Palais de la Moncloa', 'monument', ['monuments', 'history', 'photo'], 40.44361, -3.73694, 3, 'Le palais de la Moncloa (en espagnol : Palacio de la Moncloa) est une résidence d\'État située à Madrid, en Espagne. Il constitue la résidence officielle du président du gouvernement depuis 1977.', 'Fachada Moncloa.png', 'Palais de la Moncloa'),
        // prettier-ignore
        p('Q1140249', 'Temple d\'Amon', 'monument', ['monuments', 'history', 'photo'], 40.42405, -3.71778, 2, 'Le temple d\'Amon, situé à l\'origine à Debod, aussi connu comme le temple de Debod, est un temple nubien de l\'Égypte antique, datant du IIe siècle avant notre ère, dédié au dieu égyptien Amon.', 'Templo de Debod Madrid.JPG', 'Temple d\'Amon (Debod)'),
        // prettier-ignore
        p('Q756621', 'Las Ventas', 'monument', ['monuments', 'history', 'photo'], 40.43208, -3.66328, 2, 'Les arènes de las Ventas (Plaza de toros Monumental de Las Ventas, en espagnol, souvent abrégé en Las Ventas ou La Monumental) sont les arènes principales de la ville de Madrid en Espagne.', 'Plaza de Toros de Las Ventas (Madrid) 04.jpg', 'Las Ventas'),
        // prettier-ignore
        p('Q1322403', 'Académie royale des beaux-arts Saint-Ferdinand', 'museum', ['museums', 'art'], 40.4178, -3.7007, 2, 'L\'Académie royale des beaux-arts Saint-Ferdinand ou Académie royale des beaux-arts de San Fernando (en espagnol : Real Academia de Bellas Artes de San Fernando) est un organisme culturel, membre de l\'Institut d\'Espagne, dont le siège se situe à Madrid.', 'Palacio de Goyeneche - Real Academia de Bellas Artes de San Fernando.jpg', 'Académie royale des beaux-arts Saint-Ferdinand'),
        // prettier-ignore
        p('Q1326261', 'Place d\'Espagne', 'monument', ['monuments', 'history', 'photo'], 40.42339, -3.71223, 2, 'La place d\'Espagne (en espagnol : Plaza de España) est une place située dans le centre de Madrid, en Espagne, entre la Gran Vía et la rue de la Princesse.', 'Plaza de España de Madrid - 02.jpg', 'Place d\'Espagne (Madrid)'),
        // prettier-ignore
        p('Q1141262', 'Puerta de Europa', 'monument', ['monuments', 'history', 'photo'], 40.46639, -3.68778, 2, 'La porte de l\'Europe (en espagnol : Puerta de Europa), également connue sous le nom de « tours KIO », est un ensemble de deux immeubles de bureaux situés à Madrid, capitale de l\'Espagne.', 'Castellana300308.JPG', 'Porte de l\'Europe (Madrid)'),
        // prettier-ignore
        p('Q1537446', 'Place de Cibeles', 'monument', ['monuments', 'history', 'photo'], 40.41917, -3.69306, 2, 'La place de Cybèle (en espagnol : plaza de Cibeles) est une place publique de Madrid, en Espagne.', 'Cibeles desde el Ayuntamiento (Madrid) (14203354114).jpg', 'Place de Cybèle'),
        // prettier-ignore
        p('Q1140634', 'Porte de Alcalá', 'monument', ['monuments', 'history', 'photo'], 40.42002, -3.68873, 2, 'La porte d\'Alcalá (en espagnol : Puerta de Alcalá) est un des monuments de la ville de Madrid, en Espagne. Elle est l\'une des cinq anciennes portes qui donnaient accès à la ville,', '2026. La Puerta de Alcalá (Madrid). España. Spain.jpg', 'Porte d\'Alcalá'),
        // prettier-ignore
        p('Q1592523', 'Musée Sorolla', 'museum', ['museums', 'art'], 40.4354, -3.69254, 2, 'Le musée Sorolla est un musée espagnol, situé à Madrid, dans la dernière maison habitée par le peintre Joaquín Sorolla. Il a été fondé par Clotilde García del Castillo, épouse de l\'artiste, et abrite une collection des tableaux de ce dernier.', 'Museo Sorolla (Madrid) 07.jpg', 'Musée Sorolla'),
        // prettier-ignore
        p('Q1046524', 'Casa de Campo', 'park', ['nature', 'family'], 40.42291, -3.75595, 2, 'La Casa de Campo est un jardin historique et le principal parc public de Madrid, en Espagne. Ancienne réserve de chasse pour la royauté, il s\'étend sur 1 722 hectares dans l\'ouest de la ville.', 'Casa de Campo Lago y vista.jpg', 'Casa de Campo'),
        // prettier-ignore
        p('Q970525', 'Place Colomb', 'monument', ['monuments', 'history', 'photo'], 40.42493, -3.68944, 2, 'La place Colomb (en espagnol : Plaza de Colón) est l\'une des places centrales de Madrid, en Espagne. Elle porte le nom de Christophe Colomb.', 'Plaza de Colón (Madrid) 06.jpg', 'Place Colomb (Madrid)'),
        // prettier-ignore
        p('Q2568412', 'Musée de l\'Amérique', 'museum', ['museums', 'art'], 40.43813, -3.72207, 2, 'Le musée de l\'Amérique (Museo de América en espagnol) est un musée national situé à Madrid, en Espagne, et dépendant du ministère de la Culture.', 'Museo de América de Madrid - 01.jpg', 'Musée de l\'Amérique'),
        // prettier-ignore
        p('Q1473674', 'Boulevard Castellana', 'neighborhood', ['photo', 'shopping'], 40.44389, -3.69139, 2, 'Le Paseo de la Castellana est l\'une des plus grandes et célèbres artères de Madrid.', 'Vista de Madrid - Salamanca 01.jpg', 'Paseo de la Castellana'),
        // prettier-ignore
        p('Q2268271', 'Monastère des Déchaussées royales', 'church', ['monuments', 'history'], 40.41827, -3.70619, 2, 'Le monastère des Déchaussées royales (en espagnol monasterio de las Descalzas Reales) est un monument de Madrid.', 'Monasterio de las Descalzas Reales (Madrid) 07.jpg', 'Monastère des Déchaussées royales'),
        // prettier-ignore
        p('Q9054619', 'Palais des Cortes', 'monument', ['monuments', 'history', 'photo'], 40.4164, -3.69654, 2, 'Le palais des Cortès (en espagnol : Palacio de las Cortes) est le nom du bâtiment qui abrite le Congrès des députés (Congreso de los Diputados), l\'une des deux chambres des Cortes Generales, le parlement espagnol.', 'Congreso de los Diputados (España) 17.jpg', 'Palais des Cortès'),
        // prettier-ignore
        p('Q2473884', 'Basilique Saint-François-le-Grand', 'church', ['monuments', 'history'], 40.41048, -3.71439, 2, 'La basilique royale Saint-François-le-Grand (en espagnol : Real Basílica de San Francisco el Grande) est une basilique catholique située à Madrid, en Espagne.', 'Madrid Real Basílica de San Francisco el Grande 16-03-2010 16-35-14.JPG', 'Basilique Saint-François-le-Grand de Madrid'),
        // prettier-ignore
        p('Q2193218', 'Place de l\'Orient', 'monument', ['monuments', 'history', 'photo'], 40.41806, -3.71222, 2, 'La place de l\'Orient (en espagnol : plaza de Oriente) est une place publique de Madrid, en Espagne.', 'Madrid - Royal Palace of Madrid - 20171027160239.jpg', 'Place de l\'Orient'),
        // prettier-ignore
        p('Q2369398', 'Parc de l\'Ouest', 'park', ['nature', 'family'], 40.42833, -3.72417, 2, 'Le parc de l\'Ouest est un parc de Madrid (Espagne) situé entre la route de La Corogne, la Cité universitaire et le quartier de Moncloa.', 'Madrid - parque del Oeste.jpg', 'Parc de l\'Ouest (Madrid)'),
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
        p('Q924335', 'Stedelijk Museum Amsterdam', 'museum', ['museums', 'art'], 52.35778, 4.87972, 3, 'Le Stedelijk Museum Amsterdam (ou Het Stedelijk) est une fondation d\'art moderne et d\'art contemporain de la capitale néerlandaise Amsterdam. Il est situé près du Rijksmuseum, du musée Van Gogh et du Concertgebouw, dans le quartier d\'Amsterdam Oud-Zuid.', 'De nieuwe vleugel van het Stedelijk Museum Amsterdam.jpg', 'Stedelijk Museum Amsterdam'),
        // prettier-ignore
        p('Q503319', 'Stade Olympique', 'monument', ['sport', 'monuments'], 52.34342, 4.85419, 3, 'Le stade olympique d\'Amsterdam (en néerlandais : Olympisch Stadion Amsterdam) est un stade olympique d\'Amsterdam construit par l\'architecte Jan Wils à l\'occasion des Jeux olympiques de 1928.', 'OS-Amsterdam.JPG', 'Stade olympique d\'Amsterdam'),
        // prettier-ignore
        p('Q839050', 'Place du Dam', 'monument', ['monuments', 'history', 'photo'], 52.37306, 4.89278, 3, 'La place du Dam, en abrégé le Dam (De Dam en néerlandais), est la principale place de la capitale néerlandaise Amsterdam. Ses remarquables bâtiments en font l\'un des endroits les plus connus et importants de la ville.', 'Amsterdam - Dak van de Stad (14).jpg', 'Place du Dam'),
        // prettier-ignore
        p('Q713124', 'Artis', 'experience', ['family', 'water'], 52.36611, 4.91667, 2, 'Artis, abréviation de Natura Artis Magistra (du latin signifiant « la nature nous enseigne les arts »), est le plus vieux zoo des Pays-Bas. Il abrite 700 espèces et possède un aquarium important.', 'NL-Artis-ingang.jpg', 'Artis'),
        // prettier-ignore
        p('Q1131589', 'Wereldmuseum Amsterdam', 'museum', ['museums', 'history'], 52.3625, 4.92111, 2, 'Le Wereldmuseum Amsterdam en français : « Musée du Monde Amsterdam » est un musée ethnographique situé dans l\'arrondissement d\'Amsterdam-Oost, à Amsterdam aux Pays-Bas.', 'Wereldmuseum Amsterdam (2025).jpg', 'Wereldmuseum Amsterdam'),
        // prettier-ignore
        p('Q277316', 'Musée de la maison de Rembrandt', 'museum', ['museums', 'art'], 52.36944, 4.90139, 2, 'Le musée de la maison de Rembrandt (Museum het Rembrandthuis) est une maison située sur la Jodenbreestraat, à Amsterdam, dans laquelle vécut Rembrandt de 1639 à 1656.', 'Rembrandshuis.jpg', 'Musée de la maison de Rembrandt'),
        // prettier-ignore
        p('Q1130722', 'Westerkerk', 'church', ['monuments', 'history'], 52.3745, 4.8839, 2, 'La Westerkerk (en néerlandais : « église de l\'Ouest ») est une église protestante néerlandaise située à Amsterdam, dans le district de Centrum. Bâtie entre le Prinsengracht et Keizersgracht, elle est l\'un des points de repère les plus connus du Grachtengordel.', 'Amsterdam (NL), Westerkerk -- 2015 -- 7186.jpg', 'Westerkerk (Amsterdam)'),
        // prettier-ignore
        p('Q1419675', 'Nieuwe Kerk', 'church', ['monuments', 'history'], 52.37389, 4.89194, 2, 'La Nouvelle église d\'Amsterdam (en néerlandais : Nieuwe Kerk van Amsterdam) est une église d\'Amsterdam de style gothique dont la construction commence en 1408.', 'Iglesia Nueva, Ámsterdam, Países Bajos, 2016-05-30, DD 10-12 HDR.jpg', 'Nieuwe Kerk d\'Amsterdam'),
        // prettier-ignore
        p('Q1422000', 'NEMO', 'museum', ['museums', 'history'], 52.37411, 4.91239, 2, 'NEMO est depuis l\'année 2000 le nom du musée scientifique d\'Amsterdam. Visité par environ 545 000 personnes en 2013, il est construit sur les fondations du IJ-tunnel et situé sur le Oosterdok (en français, le dock de l\'est).', 'NEMO (Amsterdam).jpg', 'NEMO (Amsterdam)'),
        // prettier-ignore
        p('Q639321', 'Place du Musée', 'monument', ['monuments', 'history', 'photo'], 52.35761, 4.88162, 2, 'La Museumplein, en français la place du Musée, est l\'une des principales places de la ville d\'Amsterdam, capitale des Pays-Bas. Elle est située dans le Museumkwartier qui fait partie de l\'arrondissement Zuid, au sud de la limite avec le centre-ville.', 'Dsc 0200 1 Jpg (151469793).jpeg', 'Museumplein'),
        // prettier-ignore
        p('Q1344400', 'Magere Brug', 'monument', ['monuments', 'history', 'photo'], 52.36359, 4.90236, 2, 'Le Magere Brug (Pont Maigre en Français) est un pont sur l\'Amstel au centre d\'Amsterdam aux Pays-Bas. Il relie les deux rives de la rivière à hauteur de la Kerkstraat, entre le Keizersgracht et le Prinsengracht.', 'Magere Brug.jpg', 'Magere Brug'),
        // prettier-ignore
        p('Q1350009', 'H\'Art Museum', 'museum', ['museums', 'art'], 52.365, 4.9025, 2, 'L’Hermitage Amsterdam est une dépendance du musée de l\'Ermitage de Saint-Pétersbourg à Amsterdam. La dépendance est située à l\'Amstelhof. Le musée a été ouvert partiellement en 2004 et complètement le 19 juin 2009.', 'Hermitage Amsterdam - Ingang.JPG', 'Musée H\'ART'),
        // prettier-ignore
        p('Q1820897', 'Musée d\'Amsterdam', 'museum', ['museums', 'history'], 52.37028, 4.89083, 2, 'Le musée d\'Amsterdam (en néerlandais : Amsterdam Museum, appelé jusqu\'en 2011 Amsterdams Historisch Museum, « musée historique d\'Amsterdam ») est le musée historique de la ville néerlandaise d\'Amsterdam.', 'Amsterdams Historisch Museum.jpg', 'Musée d\'Amsterdam'),
        // prettier-ignore
        p('Q1853707', 'Synagogue portugaise d\'Amsterdam', 'church', ['monuments', 'history'], 52.3675, 4.90528, 2, 'La Synagogue portugaise, également connue sous les noms d\'Esnoga (en judéo-espagnol אסנוגה) ou de Snoge, est une synagogue séfarade du XVIIe siècle, située à Amsterdam aux Pays-Bas. Elle est située sur le Mr.', 'EsnogaAmsterdam.jpg', 'Synagogue portugaise d\'Amsterdam'),
        // prettier-ignore
        p('Q702726', 'Musée historique juif', 'museum', ['museums', 'history'], 52.3673, 4.90384, 2, 'Le musée historique juif (Joods Historisch Museum en néerlandais) est un musée de la ville d\'Amsterdam consacré à l\'histoire, la culture et la religion du peuple juif à la fois aux Pays-Bas et dans le reste du monde.', 'Mikwe1.jpg', 'Musée historique juif'),
        // prettier-ignore
        p('Q1616123', 'Nederlands Scheepvaartmuseum', 'museum', ['museums', 'history'], 52.37139, 4.91472, 2, 'Le Scheepvaartmuseum ou Nederlands Scheepvaartmuseum Amsterdam (en français, musée maritime des Pays-Bas) est le plus grand musée au monde consacré à la navigation.', 'Nederlands Scheepvaartmuseum 2024.jpg', 'Nederlands Scheepvaartmuseum'),
        // prettier-ignore
        p('Q1568693', 'Nieuwmarkt', 'monument', ['monuments', 'history', 'photo'], 52.37257, 4.9005, 2, 'Le Nieuwmarkt (« Nouveau Marché » en néerlandais) est une place principale de la ville d\'Amsterdam située dans l\'arrondissement dit Centrum.', 'Amsterdam(iget) (15872111880).jpg', 'Nieuwmarkt'),
        // prettier-ignore
        p('Q1579642', 'Place Rembrandt', 'monument', ['monuments', 'history', 'photo'], 52.36602, 4.89664, 2, 'La Rembrandtplein, également connue en français en tant que place Rembrandt, est une place de la capitale néerlandaise Amsterdam, située dans l\'arrondissement Centrum, dans le prolongement de la Reguliersbreestraat et de l\'Amstelstraat (menant au…', 'NieuwRembrandtplein.JPG', 'Rembrandtplein'),
        // prettier-ignore
        p('Q1350750', 'Église Saint-Nicolas d\'Amsterdam', 'church', ['monuments', 'history'], 52.37653, 4.90111, 2, 'La basilique Saint-Nicolas (en néerlandais : Basiliek van de Heilige Nicolaas) est une basilique mineure catholique du centre-ville d\'Amsterdam aux Pays-Bas, située en vis-à-vis de la gare centrale d\'Amsterdam.', 'Amsterdam St Nicolaaskerk 1900.jpg', 'Basilique Saint-Nicolas d\'Amsterdam'),
        // prettier-ignore
        p('Q3329876', 'Musée de l\'érotisme', 'museum', ['museums', 'history'], 52.37658, 4.89728, 2, 'Amsterdam est la seule ville au monde à avoir deux musées de l\'érotisme, le plus grand étant celui sur le Damrak, l\'autre se trouvant dans le Red light district.', 'Sexmuseum Amsterdam 01.jpg', 'Musée de l\'érotisme (Amsterdam)'),
        // prettier-ignore
        p('Q493160', 'Ons\' Lieve Heer op Solder', 'church', ['monuments', 'history'], 52.37508, 4.89936, 2, 'Ons\' Lieve Heer op Solder (en français : Notre-Seigneur au grenier) est une église située dans des maisons particulières du XVIIe siècle situées au centre d\'Amsterdam, sur Oudezijds Voorburgwal.', 'Amsterdam - Museum Ons\' Lieve Heer op Solder - hidden church.JPG', 'Ons\' Lieve Heer op Solder'),
        // prettier-ignore
        p('Q1409805', 'Leidseplein', 'monument', ['monuments', 'history', 'photo'], 52.36413, 4.88297, 2, 'La Leidseplein (« Place de Leyde » en néerlandais) est l\'une des places principales de la capitale néerlandaise Amsterdam, située au sud-ouest du centre-ville et au nord-ouest du Rijksmuseum, dans l\'arrondissement Centre.', 'Leidseplein Amsterdam3.jpg', 'Leidseplein'),
        // prettier-ignore
        p('Q683180', 'Muntplein', 'monument', ['monuments', 'history', 'photo'], 52.36694, 4.89333, 2, 'La Muntplein, également connue en français en tant que place de la Monnaie, est une métonymie désignant le pont enjambant le Singel, à l\'endroit où il prend naissance comme prolongement de l\'Amstel, en tant que place, dans la capitale néerlandaise Amsterdam.', 'Munttoren (Amsterdam).JPG', 'Muntplein (Amsterdam)'),
        // prettier-ignore
        p('Q613854', 'Noorderkerk', 'church', ['monuments', 'history'], 52.37968, 4.88646, 2, 'La Noorderkerk (signifiant Église du nord en néerlandais) est une église située dans le quartier du Jordaan à Amsterdam. Elle est rattachée à l\'Église protestante aux Pays-Bas.', 'Noorderkerk.jpg', 'Noorderkerk'),
        // prettier-ignore
        p('Q2301532', 'Waterlooplein', 'monument', ['monuments', 'history', 'photo'], 52.36833, 4.90167, 2, 'La Waterlooplein (« Place Waterloo » en néerlandais) est l\'une des places principales de la capitale néerlandaise Amsterdam, située dans l\'arrondissement Centre, non loin des quais de la rive droite de l\'Amstel et du Blauwbrug, vers lesquels elle mène…', 'Amsterdam - Waterlooplein - Waterlooplein Market.jpg', 'Waterlooplein'),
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
        p('Q80541', 'Mosquée bleue', 'church', ['monuments', 'history'], 41.00539, 28.97682, 4, 'La Mosquée bleue ou la mosquée du sultan Ahmet (en turc : Sultan Ahmet Camii ou Sultanahmet Camii) est l\'une des mosquées historiques d\'Istanbul.', 'Exterior of Sultan Ahmed I Mosque in Istanbul, Turkey 002.jpg', 'Mosquée bleue'),
        // prettier-ignore
        p('Q170495', 'Palais de Topkapı', 'monument', ['monuments', 'history', 'photo'], 41.013, 28.984, 4, 'Le palais de Topkapı ou Topkapi (en turc : Topkapı Sarayı [top.kɑ.\'pɯ sɑ.ɾɑ.\'jɯ], en turc ottoman : طوپقپو سرايى) est un palais d\'Istanbul, en Turquie. De 1465 à 1853, il est la résidence de ville, principale et officielle, du sultan ottoman.', 'Topkapi Palace Seen From Harem.JPG', 'Palais de Topkapı'),
        // prettier-ignore
        p('Q81492', 'Nouveau complexe sportif Ali-Sami-Yen', 'monument', ['sport', 'monuments'], 41.10339, 28.991, 4, 'Le Rams Park est un stade de football situé dans le district de Sarıyer à Istanbul, en Turquie. L\'édifice est le domicile du Galatasaray SK en remplacement de son ancien stade Ali Sami Yen, qui était jugé trop petit pour un club de cette envergure.', 'Galatasaray Arena North-West Corner.jpg', 'Nouveau complexe sportif Ali-Sami-Yen'),
        // prettier-ignore
        p('Q178643', 'Mosquée Süleymaniye', 'church', ['monuments', 'history'], 41.01611, 28.96389, 4, 'La mosquée Süleymaniye ou mosquée de Soliman (en turc Süleymaniye Camii) est une mosquée impériale ottomane d\'Istanbul, conçue par l\'architecte Sinan pour le sultan Soliman le Magnifique et construite de 1550 à 1557.', 'SüleymaniyeMosqueIstanbul (cropped).jpg', 'Mosquée de Soliman'),
        // prettier-ignore
        p('Q4484', 'Pont du Bosphore', 'monument', ['monuments', 'history', 'photo'], 41.04556, 29.03403, 4, 'Le pont du Bosphore (en turc Boğaziçi Köprüsü), aussi appelé premier pont du Bosphore, et depuis le 25 juillet 2016 pont des Martyrs du 15-Juillet (en turc 15. Temmuz Şehitler Köprüsü), est l\'un des trois ponts suspendus d\'Istanbul, en Turquie.', 'Bosphorus Bridge1.JPG', 'Pont des Martyrs du 15-Juillet'),
        // prettier-ignore
        p('Q91274', 'Tour de Galata', 'monument', ['monuments', 'history', 'photo'], 41.02563, 28.97415, 4, 'La tour de Galata (en turc : Galata Kulesi) est une construction médiévale située à Istanbul dans le quartier de Galata en Turquie. La tour donne ainsi une vue sur Istanbul et comporte également un musée.', 'Istanbul asv2020-02 img48 Galata Tower.jpg', 'Tour de Galata'),
        // prettier-ignore
        p('Q274141', 'Palais de Dolmabahçe', 'monument', ['monuments', 'history', 'photo'], 41.03944, 29.00167, 3, 'Le palais de Dolmabahçe situé à Istanbul, en Turquie, sur le côté européen du Bosphore, a été la résidence du sultan de 1853 à 1922, à l\'exception d’une vingtaine d’années, entre 1889 et 1909, où fut utilisé le palais de Yıldız.', 'Palacio de Dolmabahçe, Estambul, Turquía, 2024-09-29, DD 24.jpg', 'Palais de Dolmabahçe'),
        // prettier-ignore
        p('Q736072', 'Place Taksim', 'monument', ['monuments', 'history', 'photo'], 41.03694, 28.98583, 3, 'La place Taksim (en turc : Taksim Meydanı) est une vaste place publique d\'Istanbul en Turquie. Par extension, Taksim désigne le quartier moderne qui s\'étend aux alentours, sur la rive occidentale (européenne) de la ville.', 'Istanbul Taksim.png', 'Place Taksim'),
        // prettier-ignore
        p('Q505954', 'Grand bazar d\'Istanbul', 'market', ['markets', 'localFood'], 41.01058, 28.96793, 3, 'Le Grand bazar d\'Istanbul (en turc : Kapalıçarşı, littéralement « marché couvert ») est un marché couvert situé dans le quartier d\'Eminönü dans le district de Fatih à Istanbul. Il est l\'un des plus grands et des plus anciens marchés du monde, ouvert en 1455.', 'Ворота Beyazıt .jpg', 'Grand bazar d\'Istanbul'),
        // prettier-ignore
        p('Q849489', 'Saint-Sauveur-in-Chora', 'church', ['monuments', 'history'], 41.03111, 28.93917, 3, 'Saint-Sauveur-in-Chora (turc : Kariye Müzesi, Kariye Kilisesi ou Kariye Camii soit « musée de la Chora », « église de la Chora » ou « mosquée de la Chora ») est un des plus beaux exemples d\'église byzantine.', 'Chora Church 2024.jpg', 'Saint-Sauveur-in-Chora'),
        // prettier-ignore
        p('Q848397', 'Tour de Léandre', 'monument', ['monuments', 'history', 'photo'], 41.02111, 29.00417, 3, 'La tour de Léandre (Leandros) ou tour de la jeune fille (en turc Kız Kulesi), est bâtie sur une petite île du détroit du Bosphore, au large du quartier d\'Üsküdar, à Istanbul.', 'Istanbul asv2020-02 img53 Maiden\'s Tower.jpg', 'Tour de Léandre'),
        // prettier-ignore
        p('Q644677', 'Mosquée Şehzade Mehmet', 'church', ['monuments', 'history'], 41.01379, 28.95717, 3, 'La mosquée Şehzade (Şehzade Camii, en turc) ou mosquée du prince Mehmet est une mosquée impériale ottomane, située dans le quartier Şehzadebaşı (entre Beyazıt et Zeyrek, municipalité de Fatih) sur la troisième colline d\'Istanbul en Turquie.', 'Princova mešita.jpg', 'Mosquée Şehzade Mehmet'),
        // prettier-ignore
        p('Q369967', 'Pont Fatih Sultan Mehmet', 'monument', ['monuments', 'history', 'photo'], 41.09111, 29.06139, 3, 'Le pont Fatih Sultan Mehmet, aussi appelé second pont du Bosphore (turc : Fatih Sultan Mehmet Köprüsü ou FSM Köprüsü ou 2. Boğaziçi Köprüsü), est un pont suspendu qui relie les continents européen et asiatique sur le détroit du Bosphore à Istanbul, en Turquie.', 'Fatih Sultan Mehmet Bridge1.JPG', 'Pont Fatih Sultan Mehmet'),
        // prettier-ignore
        p('Q911720', 'Mosquée neuve', 'church', ['monuments', 'history'], 41.01687, 28.97214, 3, 'La mosquée neuve ou mosquée Nouvelle (turc : Yeni Cami ou Valide Sultan Camii) est une mosquée impériale ottomane située dans le quartier d\'Eminönü à Istanbul, en Turquie.', 'Mezquita Nueva, Estambul, Turquía, 2024-09-29, DD 39-41 HDR.jpg', 'Mosquée neuve'),
        // prettier-ignore
        p('Q216511', 'Citerne Basilique', 'monument', ['monuments', 'history', 'photo'], 41.0084, 28.97792, 3, 'La Citerne Basilique, aussi connue sous le nom turc Yerebatan Sarnıcı (« la citerne enfouie sous terre »), est une gigantesque citerne souterraine de Constantinople, la capitale de l\'Empire byzantin, dont elle est l\'un des monuments les plus spectaculaires…', 'Cisterna Basílica, Estambul, Turquía, 2024-09-28, DD 58-60 HDR.jpg', 'Citerne Basilique (Yerebatan Sarnıcı)'),
        // prettier-ignore
        p('Q756189', 'Mosquée Fatih', 'church', ['monuments', 'history'], 41.01972, 28.94972, 3, 'La Mosquée Fatih (en turc : Fatih Camii) ou Mosquée du Conquérant est une mosquée impériale ottomane située dans le district de Fatih (district) en Turquie.', 'FatihMosque.jpg', 'Mosquée Fatih'),
        // prettier-ignore
        p('Q81523', 'Pont de Galata', 'monument', ['monuments', 'history', 'photo'], 41.02, 28.97306, 3, 'Le pont de Galata (en turc : Galata Köprüsü) est un pont d\'Istanbul en Turquie. Il enjambe la Corne d\'Or.', 'Galata Bridge From Tower.JPG', 'Pont de Galata'),
        // prettier-ignore
        p('Q636978', 'Musée archéologique d\'Istanbul', 'museum', ['museums', 'history'], 41.01167, 28.98139, 3, 'Le musée archéologique d\'Istanbul (en turc, İstanbul Arkeoloji Müzesi) est un musée archéologique situé dans le district d\'Eminönü à Istanbul, en Turquie, près du parc Gülhane, dans la première cour du palais de Topkapı.', 'Istanbularcheology.jpg', 'Musée archéologique d\'Istanbul'),
        // prettier-ignore
        p('Q911734', 'Palais de Yıldız', 'monument', ['monuments', 'history', 'photo'], 41.0494, 29.0111, 3, 'Le palais de Yıldız est un ensemble de constructions d\'époque ottomane, notamment des pavillons et autres villas, situé à Istanbul en Turquie.', 'İstanbul 5716.jpg', 'Palais de Yıldız'),
        // prettier-ignore
        p('Q90801', 'Rumeli Hisarı', 'monument', ['monuments', 'history', 'photo'], 41.08472, 29.05611, 3, 'Rumeli Hisarı est une forteresse située au nord du quartier de Bebek à Istanbul, en Turquie. Elle a donné le nom au quartier qui l\'entoure sur une colline de la partie rouméliote du Bosphore.', 'Twierdza Rumeli Istambuł RB1.jpg', 'Rumeli Hisarı'),
        // prettier-ignore
        p('Q952924', 'Aqueduc de Valens', 'monument', ['monuments', 'history', 'photo'], 41.01603, 28.95548, 3, 'L’aqueduc de Valens est un aqueduc romain, principale source d’approvisionnement en eau de Constantinople (aujourd’hui Istanbul en Turquie).', 'Unkapanı -İstanbul - panoramio.jpg', 'Aqueduc de Valens'),
        // prettier-ignore
        p('Q668641', 'Bazar aux épices', 'market', ['markets', 'localFood'], 41.01639, 28.97056, 3, 'Le Bazar aux épices ou Marché aux épices, appelé également Marché égyptien (en turc : Mısır Çarşısı) est un marché couvert situé dans le quartier d\'Eminönü dans le district de Fatih à Istanbul. Après le Grand Bazar, c\'est le deuxième marché couvert d\'Istanbul.', 'Spice Bazaar Istanbul Feb 2020, img 2.jpg', 'Bazar aux épices'),
        // prettier-ignore
        p('Q794349', 'Palais de Beylerbeyi', 'monument', ['monuments', 'history', 'photo'], 41.0426, 29.0399, 3, 'Le palais de Beylerbeyi (en turc : Beylerbeyi Sarayı) est un palais situé dans le quartier de Beylerbeyi, au nord du pont du Bosphore, sur la rive asiatique d\'Istanbul en Turquie.', 'Bosfor B17-35.jpg', 'Palais de Beylerbeyi'),
        // prettier-ignore
        p('Q81650', 'Anadolu Hisarı', 'museum', ['museums', 'history'], 41.08214, 29.06703, 3, 'Anadolu Hisarı (Château de l\'Anatolie) est une forteresse située à Istanbul, Turquie sur le côté asiatique du Bosphore, qui donne son nom au quartier autour de lui.', 'Anadolu Hisarı in 2024 (cropped).jpg', 'Anadolu Hisarı'),
        // prettier-ignore
        p('Q525939', 'Musée des Arts turcs et islamiques', 'museum', ['museums', 'history'], 41.00628, 28.97456, 2, 'Le Musée des Arts turcs et islamiques (en turc : Türk ve İslam Eserleri Müzesi) est un musée situé sur la place Sultanahmet dans le district de Fatih d\'Istanbul, en Turquie. Fondé en 1914, il a été le premier musée d\'art islamique de l\'Empire ottoman.', 'Turkish and Islamic Arts Museum 01.jpg', 'Musée des Arts turcs et islamiques'),
        // prettier-ignore
        p('Q15961492', 'Musée de l\'innocence', 'museum', ['museums', 'history'], 41.03093, 28.97982, 2, 'Le Musée de l\'Innocence (en turc : Masumiyet Müzesi) est un musée situé dans le quartier Çukurcuma du quartier de Beyoğlu à Istanbul, en Turquie.', 'The Museum of Innocence.jpg', 'Musée de l\'innocence (musée)'),
        // prettier-ignore
        p('Q1560106', 'Parc Gülhane', 'park', ['nature', 'family'], 41.01222, 28.98, 2, 'Le parc Gülhane (en turc : Gülhane parkı, « parc de la roseraie » en français) est un parc urbain historique du district d\'Eminönü d\'Istanbul, en Turquie. Il est situé sur les terres et en lisière du palais de Topkapı.', 'Topkapi2.JPG', 'Parc Gülhane'),
        // prettier-ignore
        p('Q1662392', 'Musée Pera', 'museum', ['museums', 'art'], 41.03181, 28.97519, 2, 'Le musée Pera (en turc : Pera Müzesi) est une galerie d\'art et un musée privé d’Istanbul, fondé en 2005 par la « Fondation Suna et İnan Kıraç », Suna Kıraç étant la benjamine des enfants du magnat de l\'automobile, Vehbi Koç (İnan Kıraç est son époux).', 'Istanbul Beyoglu Pera museum.jpg', 'Musée Pera'),
        // prettier-ignore
        p('Q1463961', 'Musée d\'art moderne d\'Istanbul', 'museum', ['museums', 'art'], 41.026, 28.98294, 2, 'Le musée d\'art moderne d\'Istanbul (Istanbul Modern) (en turc : İstanbul Modern Sanat Müzesi) est un musée d\'art contemporain situé à Istanbul en Turquie. Inauguré le 11 décembre 2004, le musée met principalement en valeur les œuvres d\'artistes turcs.', 'Outside view of the Istanbul Modern, 2022.jpg', 'Musée d\'Art moderne d\'Istanbul'),
        // prettier-ignore
        p('Q6048634', 'Parc Gezi', 'park', ['nature', 'family'], 41.03833, 28.98694, 2, 'Le parc Gezi (en turc, Gezi signifie « promenade ») est un parc urbain d\'Istanbul situé dans le quartier de Taksim. Sa suppression est envisagée par le projet de piétonnisation de la place Taksim et engendre un mouvement protestataire.', 'İstanbul - Taksim Gezi Parkı - Mart 2013 - r7.JPG', 'Parc Gezi'),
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
        p('Q133566', 'Stade Giuseppe-Meazza', 'monument', ['sport', 'monuments'], 45.47806, 9.12389, 4, 'Le stade Giuseppe-Meazza, aussi appelé le stade San Siro, est un stade de football situé dans la ville italienne de Milan (Lombardie). L’enceinte est le lieu de résidence des deux clubs de la ville : l\'AC Milan et l\'Inter.', 'Stadio Meazza 2021 3.jpg', 'Stade San Siro'),
        // prettier-ignore
        p('Q18068', 'Dôme de Milan', 'church', ['monuments', 'history'], 45.46397, 9.19058, 4, 'La cathédrale de Milan (en italien : Duomo di Milano; en lombard : Domm de Milan), officiellement la cathédrale métropolitaine de la Nativité-de-la-Sainte-Vierge-Marie (cattedrale metropolitana della Natività della Beata Vergine Maria), souvent abrégée en…', '20110724 Milan Cathedral 5260.jpg', 'Dôme de Milan'),
        // prettier-ignore
        p('Q244952', 'Église Santa Maria delle Grazie de Milan', 'church', ['monuments', 'history'], 45.46583, 9.17111, 3, 'Santa Maria delle Grazie est une église et un monastère dominicain de Milan.', '3048 - Milano - S. Maria delle Grazie - Facciata - Foto Giovanni Dall\'Orto - 6-Mar-2008.jpg', 'Église Santa Maria delle Grazie (Milan)'),
        // prettier-ignore
        p('Q23354', 'Château des Sforza', 'monument', ['monuments', 'history', 'photo'], 45.471, 9.17969, 3, 'Le château des Sforza (Castello Sforzesco en italien, Castell Sforzesch en lombard), situé dans le centre-ville de Milan en Italie, est une forteresse construite au XVe siècle par Francesco Sforza, duc de Milan, sur les ruines d\'une citadelle édifiée au…', '20110725 Castello Sforzesco Milan 5557.jpg', 'Château des Sforza'),
        // prettier-ignore
        p('Q51112', 'Galeries Victor-Emmanuel II', 'monument', ['monuments', 'history', 'photo'], 45.46564, 9.19, 3, 'La Galleria Vittorio Emanuele II est une galerie commerçante historique de prestige de style néo-classique à tendance baroque du XIXe siècle du centre de Milan.', 'Veduta della Galleria Vittorio Emanuele II da piazza del Duomo, Milano.jpg', 'Galleria Vittorio Emanuele II'),
        // prettier-ignore
        p('Q150066', 'Pinacothèque de Brera', 'museum', ['museums', 'art'], 45.47194, 9.18768, 3, 'La pinacothèque de Brera est un musée d\'art ancien et moderne de Milan (Italie), qui se trouve au 28 Via Brera, dans le quartier du même nom.', 'Milan - Pinacothèque de Brera - Cour intérieure.jpg', 'Pinacothèque de Brera'),
        // prettier-ignore
        p('Q1071570', 'Basilique Saint-Ambroise', 'church', ['monuments', 'history'], 45.4625, 9.17583, 2, 'La basilique Saint-Ambroise (en italien : Basilica di Sant\'Ambrogio, en dialecte milanais : basilega de Sant Ambroeus, ou encore basilique Martyrum) est l\'une des plus anciennes églises de Milan, en Lombardie.', 'Milan Sant\'Ambrogio 016 4923.jpg', 'Basilique Saint-Ambroise de Milan'),
        // prettier-ignore
        p('Q525297', 'Piazzale Loreto', 'monument', ['monuments', 'history', 'photo'], 45.48623, 9.21677, 2, 'Le Piazzale Loreto est une place-carrefour de Milan, situé à l\'extrémité du corso Buenos Aires, dans la zone 2, aux limites de la zone 3) et à l\'origine de viale Monza et de via Padova.', 'Milano - piazzale Loreto.jpg', 'Piazzale Loreto'),
        // prettier-ignore
        p('Q920809', 'Tour Pirelli', 'monument', ['monuments', 'history', 'photo'], 45.48479, 9.20122, 2, 'La tour Pirelli (italien : Grattacielo Pirelli), également appelée « Pirellone » (littéralement « grand Pirelli »), est un gratte-ciel de Milan, en Italie. Construit entre 1956 et 1960 sur demande d\'Alberto Pirelli, le bâtiment mesure 127,1 mètres de hauteur.', 'Mi-Milano-1959-Grattacielo-Pirelli.jpg', 'Tour Pirelli'),
        // prettier-ignore
        p('Q1190657', 'Musée Poldi-Pezzoli', 'museum', ['museums', 'art'], 45.46866, 9.19158, 2, 'Le musée Poldi Pezzoli (Museo Poldi Pezzoli) est une casa museo (« maison-musée ») située au 12 via Manzoni, au centre de la ville de Milan, près du Teatro alla Scala, inauguré officiellement le 25 avril 1881.', 'Il palazzo che ospita il Museo Poldi-Pezzoli in via Manzoni, Milano.jpg', 'Musée Poldi-Pezzoli'),
        // prettier-ignore
        p('Q963111', 'Tour Unicredit', 'monument', ['monuments', 'history', 'photo'], 45.48384, 9.18988, 2, 'La tour UniCredit (en italien : Torre UniCredit) est un gratte-ciel de Milan en Italie.', 'Milan skyline with Unicredit Tower and Bosco Verticale.jpg', 'Tour UniCredit'),
        // prettier-ignore
        p('Q810080', 'Basilique Saint-Laurent de Milan', 'church', ['monuments', 'history'], 45.45806, 9.18212, 2, 'La basilique Saint-Laurent de Milan (en italien, Chiesa di San Lorenzo Maggiore) est une église construite entre 364 et 402 et remaniée au XVIIIe siècle, dédiée à Laurent de Rome, située dans la ville de Milan en Italie.', 'Milano - Basilica san Lorenzo a porta Ticinese.jpg', 'Basilique Saint-Laurent de Milan'),
        // prettier-ignore
        p('Q1533416', 'Museo Civico di Storia Naturale de Milan', 'museum', ['museums', 'history'], 45.47278, 9.20246, 2, 'Le Museo Civico di Storia Naturale di Milano (« Musée public d’Histoire naturelle de Milan ») a été fondé en 1838.', 'Veduta del Museo civico di storia naturale di Milano.jpg', 'Museo Civico di Storia Naturale di Milano'),
        // prettier-ignore
        p('Q261233', 'Museo del Novecento', 'museum', ['museums', 'art'], 45.46341, 9.19026, 2, 'Le Museo del Novecento (en français : « musée du vingtième siècle ») est un musée d\'art moderne situé à Milan, en Italie, consacré à l\'art italien du XXe siècle.', 'Arengario da Piazzetta Reale.jpg', 'Museo del Novecento'),
        // prettier-ignore
        p('Q2705493', 'Triennale de Milan', 'museum', ['museums', 'art'], 45.47181, 9.17371, 2, 'La Triennale de Milan (en italien : Triennale Milano) est une institution culturelle et muséale italienne dont le siège se trouve au Palazzo dell\'Arte, situé dans le parc Sempione à Milan.', 'Parco Sempione (Milan), Wikimania 2016, MP 003.jpg', 'Triennale de Milan'),
        // prettier-ignore
        p('Q589462', 'Église Santa Maria presso San Satiro', 'church', ['monuments', 'history'], 45.46261, 9.18803, 2, 'L\'église Santa Maria presso San Satiro est une église paroissiale de Milan, dans la région Italienne de Lombardie.', 'Milan Santa Maria presso San Satiro 016 4771.jpg', 'Église Santa Maria presso San Satiro'),
        // prettier-ignore
        p('Q133963', 'Parco Sempione', 'park', ['nature', 'family'], 45.47333, 9.17528, 2, 'Le Parco Sempione est un espace vert d\'une superficie de 386 000 m2 situé à Milan près du château des Sforza. Construit à la fin du XIXe siècle, le parc est complètement enclos et vidéosurveillé.', 'Parco Sempione Milano.jpg', 'Parco Sempione'),
        // prettier-ignore
        p('Q1255904', 'Basilique Saint-Nazaire de Brolo', 'church', ['monuments', 'history'], 45.45879, 9.19289, 2, 'La basilique Saint-Nazaire de Brolo (en italien basilica San Nazaro in Brolo) est une église située dans le quartier Niguarda de Milan, en Italie, et consacrée à Nazaire de Milan.', 'La Basilica di San Nazaro in Brolo, Milano, veduta della Cappella Trivulzio.jpg', 'Basilique Saint-Nazaire de Brolo'),
        // prettier-ignore
        p('Q608405', 'Cimetière monumental de Milan', 'monument', ['monuments', 'history', 'photo'], 45.48577, 9.17907, 2, 'Le cimetière monumental de Milan (en italien, Cimitero monumentale di Milano) est un des cimetières de Milan en Italie, célèbre par son art funéraire.', 'Cimitero Monumentale di Milano nella sua vista esterna frontale.jpg', 'Cimetière monumental de Milan'),
        // prettier-ignore
        p('Q1156274', 'Tour Velasca', 'monument', ['monuments', 'history', 'photo'], 45.46, 9.19056, 2, 'La tour Velasca (en italien Torre Velasca), avec ses 26 étages et 106 mètres de hauteur est l\'un des gratte-ciel les plus élevés de Milan. Elle est située au numéro 5 de la place homonyme, dans le centre de la capitale lombarde et au sud du Dôme.', 'Torre Velasca 01.jpg', 'Tour Velasca'),
        // prettier-ignore
        p('Q3995200', 'Allianz Tower', 'monument', ['monuments', 'history', 'photo'], 45.47761, 9.15729, 2, 'La tour Allianz ou tour Isozaki ou encore Il Dritto est un gratte-ciel de 209 mètres construit en 2015 à Milan en Italie.', 'Torre Isozaki Milano.jpg', 'Tour Allianz'),
        // prettier-ignore
        p('Q2054135', 'Gallerie di Piazza Scala', 'museum', ['museums', 'art'], 45.46735, 9.19004, 2, 'Le Gallerie di Piazza Scala est un musée d\'art moderne et contemporain situé sur la Piazza della Scala de Milan, en Italie.', 'Veduta del Palazzo della Banca Commerciale Italiana, piazza della Scala, Milano, tre quarti da sinistra.jpg', 'Gallerie di Piazza Scala'),
        // prettier-ignore
        p('Q616863', 'Palazzo Lombardia', 'monument', ['monuments', 'history', 'photo'], 45.4866, 9.1961, 2, 'Le Palazzo Lombardia (au cours de la phase de chantier, Nouveau siège de la Région Lombardie) est un complexe de bâtiments, dont une tour de 161 mètres, inauguré le 21 mars 2011, construit à Milan par l\'architecte sino-américain Ieoh Ming Pei qui s\'inscrit…', 'Palazzo Lombardia (17165328959).jpg', 'Palazzo Lombardia'),
        // prettier-ignore
        p('Q604908', 'Musée archéologique de Milan', 'museum', ['museums', 'history'], 45.46562, 9.17872, 2, 'Le musée archéologique de Milan (en italien, Civico Museo Archeologico di Milano) est un musée d\'archéologie situé à Milan en Italie.', 'Civico museo archeologico di Milano a01.jpg', 'Musée archéologique de Milan'),
        // prettier-ignore
        p('Q838986', 'Musée Bagatti Valsecchi', 'museum', ['museums', 'art'], 45.46963, 9.19527, 2, 'Le musée Bagatti Valsecchi, une demeure historique du XIXe siècle, est situé au cœur de la ville de Milan (Italie).', '20161101 Palazzo Bagatti Valsecchi, Facciata via Santo Spirito.jpg', 'Musée Bagatti Valsecchi'),
        // prettier-ignore
        p('Q947082', 'Musée des sciences et des techniques Léonard de Vinci', 'museum', ['museums', 'history'], 45.46302, 9.17124, 2, 'Le musée des sciences et des techniques Léonard de Vinci (Museo Nazionale della Scienza e della Tecnica « Leonardo da Vinci ») de Milan en Lombardie en Italie, est l\'un des plus grands et importants musées technico-scientifiques du monde.', 'Chiostri del Museo Nazionale Scienza e Tecnologia Leonardo da Vinci.jpg', 'Musée des sciences et des techniques Léonard de Vinci'),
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
        p('Q82425', 'Porte de Brandebourg', 'monument', ['monuments', 'history', 'photo'], 52.51627, 13.37772, 4, 'La porte de Brandebourg, qui se situe à l\'entrée de l\'ancien Berlin, est un symbole de la ville, mais fut pendant presque trois décennies le symbole de la division de la ville : le monument faisait partie intégrante du mur de Berlin.', 'Brandenburger Tor morgens.jpg', 'Porte de Brandebourg'),
        // prettier-ignore
        p('Q151897', 'Palais du Reichstag', 'monument', ['monuments', 'history', 'photo'], 52.51861, 13.37611, 4, 'Le palais du Reichstag est un bâtiment de Berlin en Allemagne, construit pour abriter le Reichstag (Diète du Reich) à partir de 1894 et jusqu\'à son incendie dans la nuit du 27 au 28 février 1933.', 'Reichstagsgebäude von Westen.jpg', 'Palais du Reichstag'),
        // prettier-ignore
        p('Q157298', 'Musée de Pergame', 'museum', ['museums', 'art'], 52.521, 13.396, 4, 'Le musée de Pergame (ou Pergamonmuseum en allemand) est un musée archéologique de Berlin, situé sur l’île aux Musées. Le musée propose une collection d‘antiquités, un département du Proche-Orient et un musée de l’Art islamique.', 'Pergamonmuseum Front.jpg', 'Musée de Pergame'),
        // prettier-ignore
        p('Q151356', 'Fernsehturm de Berlin', 'viewpoint', ['viewpoints', 'photo'], 52.52083, 13.40944, 4, 'La Fernsehturm de Berlin (en allemand : Berliner Fernsehturm [beːɐˈliːnɐ ˈfɛrnzeːˌtʊrm] ) est un émetteur de télévision situé au centre-ville de Berlin en Allemagne. Actuellement, elle héberge des émetteurs FM, DAB+ et TV-TNT.', 'Tv-turm - panoramio.jpg', 'Fernsehturm de Berlin'),
        // prettier-ignore
        p('Q154563', 'Berliner Dom', 'church', ['monuments', 'history'], 52.51917, 13.40111, 3, 'La cathédrale de Berlin (en allemand : Berliner Dom, ou officiellement : Oberpfarr- und Domkirche « Église paroissiale supérieure et collégiale ») est l\'église principale protestante historique de Berlin située sur l\'île aux Musées à Berlin-Mitte.', 'Berliner Dom von Humboldt-Box.jpg', 'Cathédrale de Berlin'),
        // prettier-ignore
        p('Q154828', 'Jardin zoologique de Berlin', 'experience', ['family', 'nature'], 52.50833, 13.3375, 3, 'Le jardin zoologique de Berlin (en allemand : Zoologischer Garten Berlin) est un zoo allemand, situé dans l\'arrondissement de Mitte, au sein du quartier de Tiergarten.', 'Giraffe-berlin-zoo.jpg', 'Jardin zoologique de Berlin'),
        // prettier-ignore
        p('Q152252', 'Potsdamer Platz', 'monument', ['monuments', 'history', 'photo'], 52.50894, 13.37633, 3, 'La Potsdamer Platz (« place de Potsdam ») est une place du centre de Berlin, en Allemagne.', 'PotsdamerPlatz Vogelperspektive 2004 1.jpg', 'Potsdamer Platz'),
        // prettier-ignore
        p('Q160899', 'Unter den Linden', 'neighborhood', ['photo', 'shopping'], 52.51658, 13.381, 3, 'Unter den Linden (« sous les tilleuls ») est une célèbre avenue de la ville de Berlin en Allemagne.', 'Unter den Linden von oben.jpg', 'Unter den Linden'),
        // prettier-ignore
        p('Q152783', 'Alexanderplatz', 'monument', ['monuments', 'history', 'photo'], 52.52167, 13.41361, 3, 'L\'Alexanderplatz [ʔalɛkˈsandɐˌplat͡s] est une place de Berlin. Située dans le quartier Mitte (Centre), dans la partie est de la ville, l\'Alex, comme la surnomment les Berlinois, est un des principaux centres d\'activité de Berlin.', 'Berlin - Alexanderplatz1.jpg', 'Alexanderplatz'),
        // prettier-ignore
        p('Q154996', 'Château de Charlottenbourg', 'monument', ['monuments', 'history', 'photo'], 52.52111, 13.29583, 3, 'Le château de Charlottenbourg (en allemand : Schloss Charlottenburg [ ʃlɔs ʃaʁˈlɔtn̩bʊʁk]), est un château situé dans le quartier de Charlottenbourg à Berlin. C\'est la plus ancienne résidence des Hohenzollern et le plus grand palais de Berlin.', 'Schloss Charlottenburg 2025.jpg', 'Château de Charlottenbourg'),
        // prettier-ignore
        p('Q157316', 'Neues Museum', 'museum', ['museums', 'history'], 52.5202, 13.3976, 3, 'Le Neues Museum (« Nouveau musée ») est l\'un des musées nationaux de Berlin, dans l\'île aux Musées.', 'Neues Museum - Joy of Museums.jpg', 'Neues Museum'),
        // prettier-ignore
        p('Q154987', 'Colonne de la Victoire', 'monument', ['monuments', 'history', 'photo'], 52.51451, 13.35011, 3, 'La colonne de la Victoire (Siegessäule [ˈziːɡəsˌzɔɪlə] en allemand) est une colonne monumentale qui s\'élève au centre du Großer Tiergarten, à Berlin, en Allemagne.', 'Siegessaeule Berlin09072023.png', 'Colonne de la Victoire (Berlin)'),
        // prettier-ignore
        p('Q156722', 'Altes Museum', 'museum', ['museums', 'art'], 52.51944, 13.39889, 3, 'L’Altes Museum (soit « Vieux Musée » en allemand) est un des nombreux musées de l\'île aux Musées à Berlin. Depuis sa restauration en 1966, il abrite la collection d\'œuvres antiques (Antikensammlung) des Musées Nationaux de Berlin.', 'Berlín Staré muzeum 4.jpg', 'Altes Museum'),
        // prettier-ignore
        p('Q157825', 'Bode-Museum', 'museum', ['museums', 'art'], 52.52194, 13.39472, 3, 'Le Bode-Museum est un des musées de la ville de Berlin. Il se dresse à la pointe nord de l\'île aux Musées, au bord de la Sprée, en plein centre de Berlin, à proximité du musée de Pergame. On y accède par le pont Monbijou (Monbijoubrücke en allemand).', 'Berlin Museumsinsel Fernsehturm.jpg', 'Bode-Museum'),
        // prettier-ignore
        p('Q160700', 'Mémorial aux Juifs assassinés d\'Europe', 'monument', ['monuments', 'history', 'photo'], 52.51389, 13.37889, 3, 'Le Mémorial aux Juifs assassinés d\'Europe (allemand : Denkmal für die ermordeten Juden Europas), également appelé Mémorial de l\'Holocauste (allemand : Holocaust-Mahnmal), est un monument situé au centre de Berlin, entre la porte de Brandebourg et la…', 'Berlin Holocaust-Mahnmal in Mitte 1.jpg', 'Mémorial aux Juifs assassinés d\'Europe'),
        // prettier-ignore
        p('Q165631', 'Gemäldegalerie', 'museum', ['museums', 'art'], 52.50861, 13.36472, 3, 'La Gemäldegalerie ou Galerie de peintures (Pinacothèque) est l\'un des musées d\'État de Berlin, situés dans le complexe muséal du Kulturforum ouvert en 1998.', 'Kulturforum.Berlin.Portal.jpg', 'Gemäldegalerie (Berlin)'),
        // prettier-ignore
        p('Q155210', 'Rotes Rathaus', 'monument', ['monuments', 'history', 'photo'], 52.51861, 13.40833, 3, 'Le Rotes Rathaus [ˈʀoːtəs ˈʀaːtˌhaʊ̯s] est l\'hôtel de ville de Berlin, siège du bourgmestre-gouverneur et de la chancellerie de son gouvernement, le Sénat de Berlin. Il est situé près de l\'Alexanderplatz, dans le quartier central de Mitte.', 'Ayuntamiento Rojo, Berlín, Alemania, 2026-05-02, DD 46.jpg', 'Rotes Rathaus'),
        // prettier-ignore
        p('Q162111', 'Alte Nationalgalerie', 'museum', ['museums', 'art'], 52.52081, 13.39835, 3, 'La Alte Nationalgalerie (anciennement Nationalgalerie — Galerie nationale) est un musée situé sur l\'île aux musées à Berlin.', 'AlteNationalgalerie 1a.jpg', 'Alte Nationalgalerie'),
        // prettier-ignore
        p('Q157003', 'Musée juif de Berlin', 'museum', ['museums', 'history'], 52.50231, 13.39545, 3, 'Le Musée juif de Berlin (en allemand : Jüdisches Museum Berlin) est un musée situé dans le quartier de Kreuzberg, à Berlin. Avec une surface d’exposition de 3 017,42 m2, il est le plus grand musée juif d\'Europe par sa superficie.', 'Berlin Jüdisches Museum und der Libeskind-Bau (cropped).jpg', 'Musée juif de Berlin'),
        // prettier-ignore
        p('Q317091', 'Château de Bellevue', 'monument', ['monuments', 'history', 'photo'], 52.5175, 13.35333, 3, 'Le château de Bellevue (Schloss Bellevue en allemand) est la résidence officielle du président fédéral d\'Allemagne, située au nord-ouest du parc de Großer Tiergarten sur le bord de la Spree, à proximité du palais du Reichstag, de la colonne de la Victoire…', 'Berlin - Schloss Bellevue2.jpg', 'Château de Bellevue (Berlin)'),
        // prettier-ignore
        p('Q170123', 'Cathédrale Sainte-Edwige de Berlin', 'church', ['monuments', 'history'], 52.51583, 13.39472, 3, 'La cathédrale Sainte-Edwige (en allemand : Sankt Hedwigskathedrale) est une cathédrale catholique située sur la Bebelplatz à Berlin en Allemagne. C\'est la plus ancienne église catholique de Berlin encore ouverte au culte.', 'Berlin Bebelplatz asv2018-05 img1.jpg', 'Cathédrale Sainte-Edwige de Berlin'),
        // prettier-ignore
        p('Q694020', 'Großer Tiergarten', 'park', ['nature', 'family'], 52.51667, 13.36667, 3, 'Le großer Tiergarten [ˈɡʀoːsɐ ˈtiːɐ̯ˌɡaʁtn̩] (littéralement « grand jardin aux animaux ») est un parc du centre de Berlin (à l\'ouest de la porte de Brandebourg), situé dans le quartier auquel il a donné son nom Berlin-Tiergarten dans l’arrondissement de…', 'Bln Tiergtn8.jpg', 'Großer Tiergarten'),
        // prettier-ignore
        p('Q156716', 'Pariser Platz', 'monument', ['monuments', 'history', 'photo'], 52.51639, 13.37889, 3, 'La Pariser Platz (« place de Paris ») est un espace public situé en plein centre de Berlin, dans le quartier de Mitte. Elle se trouve à l\'extrémité ouest de l\'avenue Unter den Linden, précédant ainsi la porte de Brandebourg.', 'Pariser Platz (Berlin-Mitte) msu-1602-.jpg', 'Pariser Platz'),
        // prettier-ignore
        p('Q233098', 'Musée d\'histoire naturelle de Berlin', 'museum', ['museums', 'history'], 52.5302, 13.3792, 3, 'Le musée d\'histoire naturelle de Berlin est le principal musée d\'histoire naturelle de la ville de Berlin, capitale de l\'Allemagne.', 'Berlin, Mitte, Invalidenstrasse 43, Museum für Naturkunde.jpg', 'Musée d\'histoire naturelle de Berlin'),
        // prettier-ignore
        p('Q160272', 'Kurfürstendamm', 'neighborhood', ['photo', 'shopping'], 52.50083, 13.31278, 3, 'Le Kurfürstendamm [ˌkuːɐ̯fʏʁstn̩ˈdam] (appelé aussi Ku\'damm [ˈkuːˌdam] par bérolinisme) est une avenue de Berlin en Allemagne.', 'Kurfürstendamm 2003.JPG', 'Kurfürstendamm'),
        // prettier-ignore
        p('Q170103', 'Gendarmenmarkt', 'monument', ['monuments', 'history', 'photo'], 52.51361, 13.39278, 2, 'Le Gendarmenmarkt (en français : « Place du Marché des Gendarmes ») est une place située au centre de Berlin, dans l\'arrondissement de Mitte et le quartier historique de Friedrichstadt.', 'Gendarmenmarkt 2010 11 01.jpg', 'Gendarmenmarkt'),
        // prettier-ignore
        p('Q688335', 'Musée historique allemand', 'museum', ['museums', 'history'], 52.51806, 13.39694, 2, 'Le Musée historique allemand (Deutsches Historisches Museum, DHM) est un musée créé en 1987 à Berlin-Ouest par la République fédérale d’Allemagne et consacré à l’histoire de l’Allemagne. C’est l’un des musées les plus visités de Berlin.', 'Berlin, Mitte, Unter den Linden, Zeughaus 09.jpg', 'Musée historique allemand'),
        // prettier-ignore
        p('Q637834', 'Deutsche Oper Berlin', 'monument', ['localCulture', 'monuments'], 52.51278, 13.30833, 2, 'L\'Opéra allemand de Berlin (en allemand : Deutsche Oper Berlin) est une salle d\'opéra située dans le quartier de Berlin-Charlottenbourg de la capitale allemande. Cette salle de 1865 places est l\'un des plus grands théâtres de l’État.', 'Berlin DeutscheOper asv2021-03 img1.jpg', 'Opéra allemand de Berlin'),
        // prettier-ignore
        p('Q315694', 'Französischer Dom', 'church', ['monuments', 'history'], 52.51444, 13.39222, 2, 'Le Dôme français ou la Cathédrale française (Französischer Dom), ou le Temple français de la Friedrichstadt (Französische Friedrichstadtkirche), est un temple protestant sur le Gendarmenmarkt à Berlin-Mitte.', 'Berlin, Französischer Dom -- 2013 -- 4581.jpg', 'Cathédrale française de Berlin'),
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
        p('Q131330', 'Château de Schönbrunn', 'monument', ['monuments', 'history', 'photo'], 48.18479, 16.31227, 4, 'Le château de Schönbrunn est un élément significatif de la culture autrichienne. Depuis les années 1960, c\'est l\'un des sites touristiques les plus visités de Vienne. Le château de Schönbrunn est classé au patrimoine mondial de l\'Unesco depuis 1996.', 'Wien - Schloss Schönbrunn.JPG', 'Château de Schönbrunn'),
        // prettier-ignore
        p('Q211818', 'Palais du Belvédère', 'monument', ['monuments', 'history', 'photo'], 48.1934, 16.38052, 4, 'Le palais du Belvédère (en allemand Schloss Belvedere) est l\'un des plus grands palais baroques de Vienne, situé dans le troisième arrondissement (Landstrasse) de la ville. Son architecture est du style baroque. Il a été construit par Lukas von Hildebrandt.', 'Wien - Schloss Belvedere, oberes (2).JPG', 'Palais du Belvédère (Vienne)'),
        // prettier-ignore
        p('Q5943', 'Cathédrale Saint-Étienne de Vienne', 'church', ['monuments', 'history'], 48.20843, 16.37326, 4, 'La cathédrale Saint-Étienne (Stephansdom en allemand) ou officiellement cathédrale et église Saint-Étienne-et-de-Tous-les-Saints (Dom- und Metropolitankirche zu St. Stephan und allen Heiligen), est la cathédrale de Vienne, en Autriche.', 'Wien - Stephansdom (1).JPG', 'Cathédrale Saint-Étienne de Vienne'),
        // prettier-ignore
        p('Q46242', 'Hofburg', 'monument', ['monuments', 'history', 'photo'], 48.20639, 16.36528, 3, 'La Hofburg est le plus grand palais de Vienne, situé dans le 1er arrondissement de la capitale autrichienne. Il est construit progressivement depuis le XIIIe siècle.', 'Wien - Neue Hofburg.JPG', 'Hofburg'),
        // prettier-ignore
        p('Q209937', 'Opéra d\'État de Vienne', 'monument', ['localCulture', 'monuments'], 48.20333, 16.36917, 3, 'L\'opéra d\'État de Vienne (en allemand : Wiener Staatsoper) est une compagnie publique d’opéra et de ballet située à Vienne. C\'est l’un des plus prestigieux opéras du monde, et l’une des toutes premières institutions culturelles de la capitale autrichienne.', 'Staatsoper Wien DSC 5273w.jpg', 'Opéra d\'État de Vienne'),
        // prettier-ignore
        p('Q95569', 'Musée d\'Histoire de l\'art de Vienne', 'museum', ['museums', 'art'], 48.20388, 16.3616, 3, 'Le musée d\'Histoire de l\'art (en allemand : Kunsthistorisches Museum, abrégé KHM), est un musée d\'art situé à Vienne, en Autriche. Inauguré en 1891, il est considéré comme l\'un des premiers musées d\'art ancien du monde.', 'Wien Kunsthistorisches Museum.jpg', 'Musée d\'Histoire de l\'art de Vienne'),
        // prettier-ignore
        p('Q185741', 'Stade Ernst-Happel', 'monument', ['sport', 'monuments'], 48.20722, 16.42083, 3, 'Le stade Ernst-Happel (; anciennement stade du Prater), situé à Vienne dans le parc du Prater, est le plus grand stade autrichien. C\'est dans ce stade que se sont joués plusieurs matchs de la phase finale de l\'Euro 2008, notamment la finale.', 'Euro 2008 ernst happel stadium vienna 2.jpg', 'Stade Ernst-Happel'),
        // prettier-ignore
        p('Q371908', 'Albertina', 'museum', ['museums', 'art'], 48.20472, 16.36833, 3, 'Le palais Albertina à Vienne est situé dans le premier arrondissement, près du palais de la Hofburg. Aménagé en 1801 pour abriter les dessins, estampes et aquarelles réunis par le duc Albert de Saxe-Teschen, gendre de Marie-Thérèse, c\'est aujourd\'hui un musée.', 'Wien - Albertina (b).JPG', 'Albertina (musée)'),
        // prettier-ignore
        p('Q304037', 'Bibliothèque nationale autrichienne', 'museum', ['museums', 'history'], 48.20538, 16.36528, 3, 'La Bibliothèque nationale autrichienne (en allemand : Österreichische Nationalbibliothek, ÖNB) est la bibliothèque nationale de la république d\'Autriche.', 'State Hall of the Austrian National Library NightFall404 1.jpg', 'Bibliothèque nationale autrichienne'),
        // prettier-ignore
        p('Q308720', 'Burgtheater', 'monument', ['localCulture', 'monuments'], 48.21028, 16.36139, 3, 'Le Burgtheater est un théâtre de Vienne fondé en 1741. Théâtre le plus important d\'Autriche, il est considéré comme l\'une des scènes les plus importantes d\'Europe.', 'Wien - Burgtheater.JPG', 'Burgtheater'),
        // prettier-ignore
        p('Q408847', 'Église Saint-Charles-Borromée', 'church', ['monuments', 'history'], 48.19828, 16.37188, 3, 'L\'église Saint-Charles-Borromée (en allemand : Karlskirche) est une église catholique située sur la Karlsplatz dans le 4e arrondissement de Vienne, Autriche.', 'Wien - Karlskirche (1).JPG', 'Église Saint-Charles-Borromée de Vienne'),
        // prettier-ignore
        p('Q752283', 'Jardin zoologique de Schönbrunn', 'experience', ['family', 'nature'], 48.18222, 16.3025, 3, 'Le jardin zoologique de Schönbrunn est un parc zoologique autrichien situé dans la capitale, Vienne, sur les terrains du château de Schönbrunn. Il fut fondé en 1752 et est resté en activité depuis, ce qui en fait le plus ancien zoo du monde encore en activité.', 'Tiergarten Schoenbrunn Koala 1.jpg', 'Jardin zoologique de Schönbrunn'),
        // prettier-ignore
        p('Q686468', 'Rathaus', 'monument', ['monuments', 'history', 'photo'], 48.2108, 16.3574, 3, 'La Rathaus (l\'hôtel de ville) est un bâtiment officiel de la ville de Vienne qui sert de siège à la fois au conseil municipal et au Landtag de l\'État de Vienne, État fédéré de la République d\'Autriche.', 'Wien Rathaus hochauflösend.jpg', 'Rathaus (Vienne)'),
        // prettier-ignore
        p('Q493126', 'Hundertwasserhaus', 'monument', ['monuments', 'history', 'photo'], 48.2075, 16.3939, 3, 'La Hundertwasserhaus est un immeuble viennois de conception inhabituelle. Il est situé au 34-38 de la Kegelgasse, dans le 3e arrondissement (Landstraße) de Vienne. Il a été construit entre 1983 et 1985 par la commune de Vienne.', 'Wien - Hundertwasserhaus (03).JPG', 'Hundertwasserhaus'),
        // prettier-ignore
        p('Q264752', 'Prater de Vienne', 'park', ['nature', 'family'], 48.21611, 16.39556, 3, 'Le Prater est une grande étendue verte au sein de la ville de Vienne, située entre le Danube et le canal du Danube.', '13-05-24-wien-RalfR-200.jpg', 'Prater de Vienne'),
        // prettier-ignore
        p('Q686720', 'Musikverein', 'monument', ['localCulture', 'monuments'], 48.20049, 16.37274, 3, 'Le Musikverein — de son nom original en allemand Haus des Wiener Musikvereins (« Maison de l’Union musicale de Vienne ») – inauguré le 6 janvier 1870, est une salle de concert réputée pour son acoustique et considérée comme l\'une des trois plus belles…', 'Wien - Haus des Wiener Musikvereins (1).JPG', 'Musikverein (Vienne)'),
        // prettier-ignore
        p('Q374336', 'Theater an der Wien', 'monument', ['localCulture', 'monuments'], 48.19968, 16.36393, 3, 'Le Theater an der Wien est un théâtre historique de Vienne construit au début du XIXe siècle dans le style Empire sous l\'impulsion de l\'impresario Emanuel Schikaneder.', 'TheateranDerWienJakobAlt.jpg', 'Theater an der Wien'),
        // prettier-ignore
        p('Q254476', 'Église votive', 'church', ['monuments', 'history'], 48.21545, 16.3591, 3, 'L\'église votive (en allemand : Votivkirche) de Vienne est une église catholique de style néogothique.', 'Wien - Votivkirche (a).JPG', 'Église votive (Vienne)'),
        // prettier-ignore
        p('Q80495', 'Millennium Tower', 'monument', ['monuments', 'history', 'photo'], 48.24, 16.38694, 2, 'La Millennium Tower de Vienne est un gratte-ciel de Vienne, en Autriche. D’une hauteur de 202 mètres, les bureaux occupent sa surface jusqu’à 171 mètres de hauteur. Une partie de la tour est occupée par un centre commercial, des restaurants et un cinéma.', 'Wien - Millennium Tower (1).JPG', 'Millennium Tower (Vienne)'),
        // prettier-ignore
        p('Q700751', 'Musée d\'histoire militaire de Vienne', 'museum', ['museums', 'history'], 48.18536, 16.38739, 2, 'Le musée d\'Histoire militaire (en allemand : Heeresgeschichtliches Museum, HGM) de Vienne est le musée de référence de la Bundesheer autrichienne.', 'Arsenal Heeresgeschichtliches Museum Mittelbau-DSC 8010w.jpg', 'Musée d\'Histoire militaire de Vienne'),
        // prettier-ignore
        p('Q265129', 'Palais de la Sécession', 'museum', ['museums', 'art'], 48.2004, 16.36593, 2, 'Le palais de la Sécession a été construit à Vienne, en Autriche, par Joseph Maria Olbrich en 1897.', 'Wien - Secessionsgebäude.JPG', 'Palais de la Sécession'),
        // prettier-ignore
        p('Q686544', 'Tour du Danube', 'viewpoint', ['viewpoints', 'photo'], 48.24023, 16.41003, 2, 'La Tour du Danube (Donauturm en allemand) est une tour destinée aux radio-télécommunications de 252 mètres de haut située à Vienne, près du parc du Danube (Donaupark en allemand).', 'Donauturm 20120714.JPG', 'Tour du Danube'),
        // prettier-ignore
        p('Q697527', 'Gazomètres de Vienne', 'monument', ['localCulture', 'monuments'], 48.18489, 16.41997, 2, 'Les Gazomètres de Vienne sont quatre anciens réservoirs à gaz, situés à Simmering, 11e district de Vienne en Autriche. Ils avaient à l\'origine chacun une capacité de stockage de 90 000 m3 et faisaient partie de l\'usine à gaz de Vienne.', 'Simmering (Wien) - Gasometer (2).JPG', 'Gazomètres de Vienne'),
        // prettier-ignore
        p('Q478455', 'MAK – Musée autrichien d’arts appliqués / art contemporain', 'museum', ['museums', 'art'], 48.20767, 16.38137, 2, 'Le MAK – Musée autrichien d’arts appliqués / art contemporain est un musée d’arts décoratifs sur le Stubenring 1 dans le centre-ville de Vienne.', 'M.A.K. Vienna June 2006 017.jpg', 'Musée des arts appliqués (Vienne)'),
        // prettier-ignore
        p('Q699943', 'Museumsquartier', 'museum', ['museums', 'art'], 48.20333, 16.35889, 2, 'Le MuseumsQuartier Wien (MQ) est, à Vienne en Autriche, un complexe culturel, installé dans les anciennes écuries impériales. Il s\'étend sur 9, ce qui en fait l\'un des plus grands complexes culturels au monde.', 'MuseumsQuartier Wien Sept 2020 1.jpg', 'Museumsquartier'),
        // prettier-ignore
        p('Q59435', 'Musée Leopold', 'museum', ['museums', 'art'], 48.20265, 16.35914, 2, 'Le musée Leopold (en allemand : Leopold Museum) est un musée de Vienne en Autriche, ouvert en 2001. Le musée abrite la plus grande collection mondiale de tableaux d\'Egon Schiele.', 'Wien 07 Leopold Museum a.jpg', 'Musée Leopold'),
        // prettier-ignore
        p('Q253663', 'Stadttempel', 'church', ['monuments', 'history'], 48.21165, 16.37483, 2, 'Le Stadttempel (« Temple de la ville » en allemand) est la synagogue principale de Vienne. Il se trouve au 4 Seitenstettengasse dans le premier arrondissement viennois, l\'Innere Stadt, d\'où le nom qu\'on lui donne parfois de "Seitenstettentempel".', 'Stadttempel Vienna September 2006 010.jpg', 'Stadttempel'),
        // prettier-ignore
        p('Q372676', 'Musée des techniques de Vienne', 'museum', ['museums', 'history'], 48.19093, 16.31803, 2, 'Le musée des Techniques de Vienne (Technisches Museum Wien en allemand, abrégé en TMW) est un musée consacré à l’histoire des techniques avec un intérêt particulier pour le développement technologique des pays alpins.', 'Wien - Technisches Museum (2).JPG', 'Musée des Techniques de Vienne'),
      ],
    };
  })(),
];
