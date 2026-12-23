/**
 * FICHIER GÉNÉRÉ par docs/parcs/gen.py : ne pas le modifier à la main.
 * Grands parcs de loisirs d’Europe (parcs d’attractions, parcs aquatiques, zoos, aquariums) connus d’au moins 8
 * Wikipédia, lus sur Wikidata (CC0). Ils servent à proposer un parc LOIN d’une ville (plus de 25 km).
 * Étoiles = notoriété (nombre de langues de Wikipédia). Texte = début de l’article Wikipédia fr (CC BY-SA 4.0).
 * Photo = fichier Commons de la fiche Wikidata. Ni prix, ni horaires, ni adresse, ni durée : ces sources ne les donnent pas.
 */
import type { Place } from '@/domain/places';

import { wikiPlaceFactory } from './build';

/** Jour du relevé sur Wikidata. */
export const FAR_PARKS_DATE = '2026-12-23';

const p = wikiPlaceFactory('parcs');

export const FAR_PARKS: readonly Place[] = [
  // prettier-ignore
  p('Q1319073', 'Alpenzoo Innsbruck', 'zoo', ['funParks', 'family', 'nature'], 47.2806, 11.3981, 2, 'L\'Alpenzoo Innsbruck (« zoo des Alpes » en français) est un parc zoologique autrichien situé à Innsbruck ne présentant que les animaux indigènes aux Alpes.', 'Innsbruck-Alpenzoo-Haupteingang.JPG', 'Alpenzoo Innsbruck'),
  // prettier-ignore
  p('Q460607', 'Haus des Meeres', 'aquarium', ['funParks', 'family'], 48.1977, 16.3529, 2, 'La Haus des Meeres (HdM, en français : Maison de la Mer) est un aquarium public situé à Vienne, en Autriche. Il se trouve dans le parc Esterhazy, au centre du quartier de Mariahilf.', 'Haus des Meeres 2026, Wien 3.jpg', 'Haus des Meeres'),
  // prettier-ignore
  p('Q752283', 'Jardin zoologique de Schönbrunn', 'zoo', ['funParks', 'family', 'nature'], 48.18222, 16.3025, 3, 'Le jardin zoologique de Schönbrunn est un parc zoologique autrichien situé dans la capitale, Vienne, sur les terrains du château de Schönbrunn. Il fut fondé en 1752 et est resté en activité depuis, ce qui en fait le plus ancien zoo du monde encore en activité.', 'Kaiserpavillon1.jpg', 'Jardin zoologique de Schönbrunn'),
  // prettier-ignore
  p('Q220080', 'Zoo de Salzbourg', 'zoo', ['funParks', 'family', 'nature'], 47.75682, 13.06408, 2, 'Le zoo de Salzbourg (anciennement : Tiergarten Hellbrunn) est un parc zoologique situé dans le sud de la ville de Salzbourg. Aménagé comme un « géozoo », il abrite des espèces de l\'Eurasie, de l\'Amérique du Sud, de l\'Australie et de l\'Afrique.', 'Nashoernersalzburg.JPG', 'Zoo de Salzbourg'),
  // prettier-ignore
  p('Q888402', 'Bobbejaanland', 'themePark', ['funParks', 'family'], 51.20111, 4.905, 2, 'Bobbejaanland est un parc d\'attractions familial situé à Lichtaart, en Belgique.', 'Bobbejaanland entry.jpg', 'Bobbejaanland'),
  // prettier-ignore
  p('Q2154395', 'Pairi Daiza', 'zoo', ['funParks', 'family', 'nature'], 50.58472, 3.88722, 2, 'Pairi Daiza est un parc zoologique belge wallon situé dans la province de Hainaut, à Brugelette. Fondé en 1994, il s\'est d\'abord appelé Paradisio de son ouverture jusqu\'en 2010. Il est la propriété d’Éric Domb, fondateur du parc, et de Marc Coucke.', 'Paradisio Indo 2.JPG', 'Pairi Daiza'),
  // prettier-ignore
  p('Q1414854', 'Plopsaland Belgium', 'themePark', ['funParks', 'family'], 51.07972, 2.59694, 2, 'Plopsaland Belgium, anciennement Plopsaland De Panne ou Plopsaland La Panne, est un parc d\'attractions belge situé à Adinkerque dans la commune de La Panne, dans la Province de Flandre-Occidentale. Le parc est ouvert sous ce nom depuis le 29 avril 2000.', null, 'Plopsaland Belgium'),
  // prettier-ignore
  p('Q489313', 'Walibi Belgium', 'themePark', ['funParks', 'family'], 50.69861, 4.59056, 2, 'Walibi Belgium (nom original Walibi) est un parc d\'attractions conçu par l\'homme d\'affaires belge Eddy Meeùs (membre de la famille Meeùs) et qui a été inauguré le 26 juillet 1975.', 'Walibi Belgium Entrée pour les 50 ans.jpg', 'Walibi Belgium'),
  // prettier-ignore
  p('Q220003', 'Zoo d\'Anvers', 'zoo', ['funParks', 'family', 'nature'], 51.21639, 4.42333, 2, 'Le zoo d’Anvers (en néerlandais : Zoo Antwerpen, stylisé « ZOO Antwerpen ») est un parc zoologique belge flamand situé dans le quartier de la gare de la ville d’Anvers.', 'Antwerpen Zoo Entrance 1.jpg', 'Zoo d\'Anvers'),
  // prettier-ignore
  p('Q220009', 'Zoo de Bâle', 'zoo', ['funParks', 'family', 'nature'], 47.54734, 7.57876, 2, 'Le Zoo de Bâle, surnommé Zolli par les bâlois, est un parc zoologique suisse situé dans le quartier Bachletten de la ville de Bâle. Fondé en 1874, par la ville de Bâle et la Société ornithologique de Bâle, c\'est le plus ancien du pays.', 'Basel 032.jpg', 'Zoo de Bâle'),
  // prettier-ignore
  p('Q220109', 'Zoo de Zurich', 'zoo', ['funParks', 'family', 'nature'], 47.385, 8.57306, 2, 'Le Zoo de Zurich est un parc zoologique suisse situé dans le quartier de Fluntern du 7e arrondissement de Zurich.', 'Zoo Zürich Kaeng Krachan Elefantenpark 2.JPG', 'Zoo de Zurich'),
  // prettier-ignore
  p('Q3562223', 'Zoo d\'Ostrava', 'zoo', ['funParks', 'family', 'nature'], 49.8456, 18.3251, 2, 'Le zoo d\'Ostrava est un zoo municipal situé dans le sud-est d\'Ostrava, en République tchèque. Il ouvre officiellement le 26 octobre 1951.', '2016-02-25 Zoo Ostrava.jpg', 'Zoo d\'Ostrava'),
  // prettier-ignore
  p('Q2698060', 'Zoo de Dvůr Králové', 'zoo', ['funParks', 'family', 'nature'], 50.43028, 15.80139, 2, 'Le zoo de Dvůr Králové est un jardin zoologique de 72 ha situé à Dvůr Králové nad Labem, en République tchèque.', 'Dvůr Králové nad Labem from air 3.jpg', 'Zoo de Dvůr Králové'),
  // prettier-ignore
  p('Q220086', 'Zoo de Prague', 'zoo', ['funParks', 'family', 'nature'], 50.11694, 14.40611, 2, 'Le zoo de Prague est un parc zoologique tchèque situé dans le district de Troja, au nord de Prague, à côté du château de Troja. Il a été fondé en 1931 dans le but « d\'avancer l\'étude de la zoologie, de protéger la faune sauvage et d\'éduquer le public ».', 'Zoo Praha.JPG', 'Zoo de Prague'),
  // prettier-ignore
  p('Q8079417', 'Zoo de Ústí nad Labem', 'zoo', ['funParks', 'family', 'nature'], 50.6641, 14.0612, 2, 'Le parc zoologique de Ústí nad Labem est un zoo situé au bord de Krásné Brezno, à proximité du centre-ville de Ústí nad Labem en République tchèque.', 'ZOO Ústí n L - Dolní vstup 03.jpg', 'Zoo de Ústí nad Labem'),
  // prettier-ignore
  p('Q520675', 'Erlebnispark Tripsdrill', 'themePark', ['funParks', 'family'], 49.0353, 9.0525, 2, 'Erlebnispark Tripsdrill est un parc d\'attractions situé à Cleebronn, dans le Bade-Wurtemberg. Il est considéré comme le plus vieux parc d\'attractions d\'Allemagne et est toujours détenu et géré par la même famille.', 'Trippsdrill.jpg', 'Erlebnispark Tripsdrill'),
  // prettier-ignore
  p('Q159144', 'Europa-Park', 'themePark', ['funParks', 'family'], 48.26833, 7.72083, 3, 'Europa-Park est un parc d\'attractions à thèmes et un complexe de loisirs situé à Rust dans l\'eurodistrict de Strasbourg Ortenau en Allemagne, à égale distance des villes de Fribourg-en-Brisgau et Strasbourg.', '2008-04-26-DSC 1978-c-Europapark.jpg', 'Europa-Park'),
  // prettier-ignore
  p('Q571557', 'Hansa-Park', 'themePark', ['funParks', 'family'], 54.0755, 10.7802, 2, 'Hansa Park est un parc à thème situé à Sierksdorf, dans le land de Schleswig-Holstein en Allemagne, non loin de Lübeck. Autoproclamé « unique parc allemand face à la mer », il est situé le long de la Mer Baltique.', 'Hansapark1.jpg', 'Hansa-Park'),
  // prettier-ignore
  p('Q702179', 'Heide Park', 'themePark', ['funParks', 'family'], 53.0253, 9.879, 2, 'Heide Park Resort est un parc d\'attractions situé à Soltau, en Basse-Saxe, en Allemagne. D\'une superficie totale de plus de 850 000 m2, c\'est le plus grand parc d\'attractions du pays. Il appartient au groupe Merlin Entertainments.', 'Heide Park Eingang.jpg', 'Heide Park'),
  // prettier-ignore
  p('Q154828', 'Jardin zoologique de Berlin', 'zoo', ['funParks', 'family', 'nature'], 52.50833, 13.3375, 3, 'Le jardin zoologique de Berlin (en allemand : Zoologischer Garten Berlin) est un zoo allemand, situé dans l\'arrondissement de Mitte, au sein du quartier de Tiergarten.', 'Giraffe-berlin-zoo.jpg', 'Jardin zoologique de Berlin'),
  // prettier-ignore
  p('Q702771', 'Jardin Zoologique de Berlin-Friedrichsfelde', 'zoo', ['funParks', 'family', 'nature'], 52.50028, 13.5325, 2, 'Le parc zoologique de Berlin-Friedrichsfelde (en allemand, Tierpark Berlin) est l\'un des deux parcs zoologiques de Berlin, situé dans l\'arrondissement de Lichtenberg, au sein du quartier de Friedrichsfelde, à l\'est de la ville.', 'Elefanten im Tierpark Friedrichsfelde (Berlin).jpg', 'Parc zoologique de Berlin-Friedrichsfelde'),
  // prettier-ignore
  p('Q220103', 'Le Zoo Vert De Wuppertal', 'zoo', ['funParks', 'family', 'nature'], 51.2397, 7.11222, 2, 'Le zoo de Wuppertal (« Zoologischer Garten Wuppertal ») est un parc zoologique allemand, créé à la fin du XIXe siècle dans la ville de Wuppertal, à Elberfeld plus précisément.', 'Empfangsgebäude Zoo Wuppertal.jpg', 'Zoo de Wuppertal'),
  // prettier-ignore
  p('Q3178547', 'Legoland Deutschland', 'themePark', ['funParks', 'family'], 48.42444, 10.29972, 2, 'Legoland Deutschland est un parc d\'attractions Legoland situé à Guntzbourg en Allemagne, ouvert en 2002.', '2017-07-04 Legoland Deutschland Günzburg (175).jpg', 'Legoland Deutschland'),
  // prettier-ignore
  p('Q525190', 'Ozeaneum', 'aquarium', ['funParks', 'family'], 54.3156, 13.0969, 2, 'L\'Ozeaneum est le plus grand musée de la mer d\'Allemagne. Situé dans la ville de Stralsund, il a été récompensé par un prix environnemental suédois, l\'International Environmental Award.', 'Stralsund, am Hafen (2013-07-11), by Klugschnacker in Wikipedia (129).JPG', 'Ozeaneum'),
  // prettier-ignore
  p('Q869894', 'Parc animalier de la lande de Lunebourg', 'zoo', ['funParks', 'family', 'nature'], 53.2367, 10.0443, 2, 'Le parc animalier de la lande de Lunebourg (en allemand : Wildpark Lüneburger Heide) est un parc animalier près de Nindorf, commune de Hanstedt, dans le Land de Basse-Saxe en l\'Allemagne.', 'Schöne Aussicht im Wildpark Lüneburger Heide.jpg', 'Parc animalier de la lande de Lunebourg'),
  // prettier-ignore
  p('Q819530', 'Phantasialand', 'themePark', ['funParks', 'family'], 50.8, 6.87944, 2, 'Phantasialand est un parc à thèmes situé sur la commune allemande de Brühl, en Rhénanie-du-Nord-Westphalie, à une dizaine de kilomètres de Cologne.', 'Phantasialand Brühl.JPG', 'Phantasialand'),
  // prettier-ignore
  p('Q565945', 'Plopsaland Deutschland', 'themePark', ['funParks', 'family'], 49.3197, 8.29472, 2, 'Plopsaland Deutschland, anciennement Holiday Park, est un parc d\'attractions qui se situe près de Haßloch, dans le land de Rhénanie-Palatinat en Allemagne.', 'Rollercoaster expedition geforce holiday park germany.jpg', 'Plopsaland Deutschland'),
  // prettier-ignore
  p('Q502326', 'Tierpark Hagenbeck', 'zoo', ['funParks', 'family', 'nature'], 53.59639, 9.93778, 2, 'Le Tierpark Hagenbeck (anciennement Hagenbecks Tierpark) est un parc zoologique allemand situé à Hambourg, au sein de l\'arrondissement de Hamburg-Eimsbüttel, dans le quartier de Stellingen. Il fut fondé en 1907 par Carl Hagenbeck.', 'Ehemaliger Haupteingang Hagenbeck.jpg', 'Tierpark Hagenbeck'),
  // prettier-ignore
  p('Q511276', 'Tropical Islands', 'waterPark', ['funParks', 'family', 'water'], 52.0375, 13.74861, 2, 'Tropical Islands Resort est un parc aquatique tropical artificiel au Brandebourg en Allemagne. On dit qu’il s’agit de la plus grande piscine tropicale d’intérieur dans le monde. Il peut accueillir près de 7 000 visiteurs par jour.', '20-05-13-Tropical-Islands-0883 1-RalfR.jpg', 'Tropical Islands'),
  // prettier-ignore
  p('Q679067', 'Wilhelma', 'zoo', ['funParks', 'family', 'nature'], 48.805, 9.205, 2, 'Le Wilhelma (en allemand, Die Wilhelma, ), ou plus précisément le jardin botanique et zoologique Wilhelma, faisait partie à l\'origine d\'un ensemble royal associé au parc de Rosenstein qui entoure un château à Stuttgart, Allemagne.', 'Zanth, Karl Ludwig von, Ansicht der Wilhelma von 1855.jpg', 'Wilhelma'),
  // prettier-ignore
  p('Q529586', 'Zoo de Cologne', 'zoo', ['funParks', 'family', 'nature'], 50.95833, 6.97333, 2, 'Le zoo de Cologne (Kölner Zoo) est un parc zoologique à Cologne en Allemagne.', 'Kölner Zoo (Flight over Cologne).jpg', 'Zoo de Cologne'),
  // prettier-ignore
  p('Q220024', 'Zoo de Dresde', 'zoo', ['funParks', 'family', 'nature'], 51.0369, 13.7539, 2, 'Le zoo de Dresde est un parc zoologique situé en Allemagne, à Dresde, à côté du Grand Jardin.', 'ZOO Dresden.JPG', 'Zoo de Dresde'),
  // prettier-ignore
  p('Q220029', 'Zoo de Duisbourg', 'zoo', ['funParks', 'family', 'nature'], 51.4353, 6.80528, 2, 'Le zoo de Duisbourg est un parc zoologique allemand situé en Rhénanie-du-Nord-Westphalie dans la partie nord de la forêt de Duisbourg. Fondé le 12 mai 1934, il présente plus de 2 000 animaux d\'environ 280 espèces, sur une surface de 15,5 ha.', 'Netzgiraffen - Reticulated giraffe - Giraffa camelopardalis reticulata.jpg', 'Zoo de Duisbourg'),
  // prettier-ignore
  p('Q220036', 'Zoo de Francfort-sur-le-Main', 'zoo', ['funParks', 'family', 'nature'], 50.1156, 8.70314, 2, 'Le zoo de Francfort (Zoo Frankfurt) est un parc zoologique allemand situé en Hesse, à Francfort-sur-le-Main. Fondé en 1858, il est le deuxième plus ancien du pays, après le jardin zoologique de Berlin.', 'Exotarium, Zoo Frankfurt.jpg', 'Zoo de Francfort-sur-le-Main'),
  // prettier-ignore
  p('Q220033', 'Zoo de Hanovre', 'zoo', ['funParks', 'family', 'nature'], 52.38054, 9.77106, 2, 'Le zoo de Hanovre (en allemand Zoo Hannover) est un parc animalier situé à Hanovre.', 'Hannover Zoo.jpg', 'Zoo de Hanovre'),
  // prettier-ignore
  p('Q220265', 'Zoo de Karlsruhe', 'zoo', ['funParks', 'family', 'nature'], 48.9978, 8.40167, 2, 'Le zoo de Karlsruhe (Zoologischer Garten Karlsruhe) est un parc zoologique allemand situé dans le Land de Bade-Wurtemberg, à Karlsruhe.', 'Zoo de Karlsruhe - Entrée.jpg', 'Zoo de Karlsruhe'),
  // prettier-ignore
  p('Q220055', 'Zoo de Leipzig', 'zoo', ['funParks', 'family', 'nature'], 51.34842, 12.3706, 2, 'Le zoo de Leipzig est un parc zoologique allemand situé en Saxe, à Leipzig. Ouvert le 9 juin 1878, ce qui en fait un des plus vieux d\'Europe, il s\'étend sur 26 hectares. Il est membre de l\'Association mondiale des zoos et aquariums(WAZA).', 'Leipzig - Zoo - Gründer-Garten - Eingang 03 ies.jpg', 'Zoo de Leipzig'),
  // prettier-ignore
  p('Q686220', 'Zoo de Nuremberg', 'zoo', ['funParks', 'family', 'nature'], 49.44737, 11.14482, 2, 'Le zoo de Nuremberg est un parc zoologique allemand situé en Bavière, à l\'est de la ville de Nuremberg. Il a ouvert ses portes en 1912. Avec ses 67 hectares, il est l\'un des plus vastes d\'Allemagne.', 'Tiergarten Nuernberg Eingang.jpg', 'Zoo de Nuremberg'),
  // prettier-ignore
  p('Q31828', 'Aquarium national du Danemark', 'aquarium', ['funParks', 'family'], 55.638, 12.656, 2, 'L’aquarium national du Danemark, Den Blå Planet (en danois : Den Blå Planet, Danmarks Akvarium), est un aquarium public situé à Kastrup dans la banlieue de Copenhague. C’est le plus grand aquarium public d’Europe du Nord.', 'Ocean tanken.jpg', 'Aquarium national du Danemark'),
  // prettier-ignore
  p('Q496893', 'Bakken', 'themePark', ['funParks', 'family'], 55.7761, 12.5739, 2, 'Bakken (ou Dyrehavsbakken, parc aux cerfs de Bakken) est un parc d\'attractions situé à Klampenborg (commune de Gentofte) au Danemark, au nord de Copenhague. C’est l’un des plus vieux parcs au monde toujours en activité.', 'Dyrehavsbakken.jpg', 'Bakken'),
  // prettier-ignore
  p('Q892017', 'BonbonLand', 'themePark', ['funParks', 'family'], 55.26056, 11.86333, 2, 'BonbonLand est un parc d\'attractions situé à Holme-Olstrup, au Danemark, à 45 minutes de Copenhague. Ouvert en 1992, par Michale Spangsberg, le parc proposait à l’origine la visite de l’usine de bonbons de la marque danoise, alors propriétaire.', 'BonBon-Lands indgang.jpg', 'BonbonLand'),
  // prettier-ignore
  p('Q593464', 'Djurs Sommerland', 'themePark', ['funParks', 'family'], 56.42478, 10.54992, 2, 'Djurs Sommerland est un parc d\'attractions ainsi qu\'un parc aquatique situé à Nimtofte, dans le Djursland au Danemark. Le parc a ouvert ses portes en 1981.', 'Piraten at Djurs Sommerland.jpg', 'Djurs Sommerland'),
  // prettier-ignore
  p('Q125316', 'Fårup Sommerland', 'themePark', ['funParks', 'family'], 57.27056, 9.64778, 2, 'Fårup Sommerland est un parc d\'attractions ainsi qu\'un parc aquatique situé à Fårup, dans la commune de Jammerbugt au Danemark.', 'Fårup Sommerland.jpg', 'Fårup Sommerland'),
  // prettier-ignore
  p('Q110289', 'Jardins de Tivoli', 'themePark', ['funParks', 'family'], 55.67361, 12.56833, 3, 'Les jardins de Tivoli (en danois : Københavns Tivoli) sont une des attractions majeures au centre actuel de Copenhague, au Danemark.', 'CopenhagenTivoliEntrance.jpg', 'Jardins de Tivoli'),
  // prettier-ignore
  p('Q1063513', 'Legoland Billund', 'themePark', ['funParks', 'family'], 55.73556, 9.12611, 2, 'Legoland Billund est un parc d\'attractions Legoland situé à Billund au Danemark, ouvert le 7 juin 1968. Il compte plus de 50 millions de visiteurs depuis son ouverture. Le parc propose de nombreuses attractions regroupées en neuf zones thématiques.', 'LegoBillundTowerView.jpg', 'Legoland Billund'),
  // prettier-ignore
  p('Q3253024', 'Zoo d\'Aalborg', 'zoo', ['funParks', 'family', 'nature'], 57.0368, 9.8982, 2, 'Le zoo d\'Aalborg est un zoo situé près du centre d\'Aalborg, au Danemark. Il accueille chaque année environ 375 000 visiteurs. Le zoo s\'étend sur 8 ha et abrite plus de 1 500 animaux appartenant à 126 espèces.', 'Aalborg zoo entrance.jpg', 'Zoo d\'Aalborg'),
  // prettier-ignore
  p('Q220057', 'Zoo de Copenhague', 'zoo', ['funParks', 'family', 'nature'], 55.67278, 12.52139, 2, 'Le zoo de Copenhague (danois : København Zoo) est un parc zoologique danois situé dans la municipalité de Frederiksberg, enclavée au sein de la capitale, Copenhague.', 'Copenhagen Zoo Tower and camel.jpg', 'Zoo de Copenhague'),
  // prettier-ignore
  p('Q1200948', 'Aquarium de Barcelone', 'aquarium', ['funParks', 'family'], 41.37667, 2.18417, 2, 'L\'aquarium de Barcelone (en catalan : Aquàrium de Barcelona), situé dans le port Vell de Barcelone, est le principal et unique grand aquarium de la ville et de la Catalogne.', 'Queen Angelfish 14-05-2009 15-24-48.JPG', 'Aquarium de Barcelone'),
  // prettier-ignore
  p('Q3571276', 'Dinópolis', 'themePark', ['funParks', 'family'], 40.33292, -1.08053, 2, 'Dinópolis est un parc à thème, culturel, scientifique et de loisirs, consacré à la paléontologie et au monde des dinosaures. Il est situé à Teruel, dans le sud de l\'Aragon, en Espagne.', 'Dinópolis Teruel.jpg', 'Dinópolis'),
  // prettier-ignore
  p('Q28963407', 'Ferrari Land', 'themePark', ['funParks', 'family'], 41.08545, 1.15229, 2, 'Ferrari Land est un parc à thèmes espagnol situé au sud-ouest de Barcelone sur la commune de Salou, dans la province de Tarragone, sur la Costa Daurada. Il ouvre ses portes le 7 avril 2017. Il fait partie du complexe de loisirs PortAventura World.', 'Entrée de Ferrari Land.jpg', 'Ferrari Land'),
  // prettier-ignore
  p('Q2961111', 'Isla Mágica', 'themePark', ['funParks', 'family'], 37.40833, -6.00028, 2, 'Isla Mágica est un parc à thèmes situé à Séville, dans la communauté autonome d\'Andalousie, en Espagne. Il a été formé en profitant de certaines installations de l\'Exposition universelle de 1992 .', 'Entrada a Isla Mágica.JPG', 'Isla Mágica'),
  // prettier-ignore
  p('Q220013', 'Jardin zoologique de Barcelone', 'zoo', ['funParks', 'family', 'nature'], 41.38788, 2.19119, 2, 'Le parc zoologique de Barcelone est un parc zoologique espagnol de Catalogne géré et administrée par la mairie de Barcelone, à travers la société anonyme Barcelona de Serveis Municipals) (B:SM).', 'Zoo de Barcelona.JPG', 'Parc zoologique de Barcelone'),
  // prettier-ignore
  p('Q2447851', 'L\'Oceanogràfic', 'aquarium', ['funParks', 'family'], 39.45287, -0.34805, 2, 'L\'Oceanogràfic est un océanarium espagnol situé au sein de la Cité des arts et des sciences de Valence. Inauguré en 2003, il est la propriété de celle-ci, qui est une entreprise publique de la Généralité valencienne.', 'L\'Oceanografic, Valencia, Spain 1 - Jan 07.jpg', 'L\'Oceanogràfic'),
  // prettier-ignore
  p('Q1870391', 'Loro Parque', 'zoo', ['funParks', 'family', 'nature'], 28.40833, -16.56417, 2, 'Le Loro Parque (en espagnol le parc perroquet) est un parc zoologique situé dans l\'archipel espagnol des Canaries, sur l\'île de Tenerife, à la périphérie de Puerto de la Cruz.', 'Tenerife-phil43.jpg', 'Loro Parque'),
  // prettier-ignore
  p('Q648935', 'Mini Hollywood', 'themePark', ['funParks', 'family'], 37.02038, -2.43224, 2, 'Mini Hollywood situé à Tabernas (Andalousie, Espagne) dans le désert de Tabernas est l\'un des trois villages (poblados) de western encore debout, et n\'a aujourd\'hui essentiellement que des activités touristiques avec notamment un zoo.', 'Oeste 02.jpg', 'Mini Hollywood'),
  // prettier-ignore
  p('Q910282', 'Palmitos Park', 'zoo', ['funParks', 'family', 'nature'], 27.83528, -15.61611, 2, 'Palmitos Park est un jardin botanique et parc zoologique espagnol situé dans l\'archipel des Canaries, sur l\'île de Grande Canarie.', 'Delfine Palmitos Park 2010.JPG', 'Palmitos Park'),
  // prettier-ignore
  p('Q2678981', 'Parc de la nature de Cabarceno', 'zoo', ['funParks', 'family', 'nature'], 43.35, -3.85222, 2, 'Le parc de la nature de Cabárceno est un parc zoologique espagnol situé en Cantabrie, à une quinzaine de km au sud de Santander, dans une ancienne mine de fer à ciel ouvert s\'étendant sur les territoires des municipalités de Penagos et de Vilaescusa.', 'Parque de Cabarceno.jpg', 'Parc de la nature de Cabárceno'),
  // prettier-ignore
  p('Q587612', 'Parque de Atracciones de Madrid', 'themePark', ['funParks', 'family'], 40.41278, -3.75083, 2, 'Parque de Atracciones de Madrid est un parc d\'attractions de la ville de Madrid, en Espagne, situé à la Casa de Campo, le grand parc public de la ville.', 'Entrada Parque de Atracciones de Madrid.jpg', 'Parque de Atracciones de Madrid'),
  // prettier-ignore
  p('Q781609', 'Parque Warner Madrid', 'themePark', ['funParks', 'family'], 40.23171, -3.59429, 2, 'Parque Warner Madrid (précédemment connu sous le nom de Warner Bros. Movie World Madrid et Warner Bros. Park Madrid) est un parc à thèmes situé à 25 kilomètres au sud-est de Madrid, en Espagne, dans la municipalité de San Martín de la Vega.', 'Insignia del Parque Warner, Madrid, España.jpg', 'Parque Warner Madrid'),
  // prettier-ignore
  p('Q58051219', 'PortAventura Park', 'themePark', ['funParks', 'family'], 41.08778, 1.15778, 2, 'PortAventura Park est un parc à thèmes espagnol situé au sud-ouest de Barcelone sur les communes de Vila-seca et Salou, dans la province de Tarragone, sur la Costa Daurada, et qui a ouvert ses portes le 1er mai 1995.', 'Baixada del Shambhala i Dragon Khan.jpg', 'PortAventura Park'),
  // prettier-ignore
  p('Q1843206', 'Siam Park', 'waterPark', ['funParks', 'family', 'water'], 28.07176, -16.72657, 2, 'Siam Park est un parc aquatique situé à Tenerife dans les îles Canaries, en Espagne. Le parc est axé sur un thème d\'inspiration thaïlandaise. Il est la propriété de l\'homme d\'affaires allemand Wolfgang Kiessling.', 'Siamparkentrada1.JPG', 'Siam Park'),
  // prettier-ignore
  p('Q735257', 'Terra Mítica', 'themePark', ['funParks', 'family'], 38.56028, -0.15889, 2, 'Terra Mítica est un parc à thèmes situé à Benidorm, (province d\'Alicante, en Espagne). En 1998, la Communauté valencienne souhaite son parc d\'attractions, comme PortAventura en Catalogne et Isla Mágica en Andalousie.', 'TerraMitica.JPG', 'Terra Mítica'),
  // prettier-ignore
  p('Q1994806', 'Zoo Aquarium de Madrid', 'zoo', ['funParks', 'family', 'nature'], 40.40861, -3.7625, 2, 'Le zoo aquarium de Madrid est un parc zoologique privé situé dans la capitale espagnole, Madrid, au sein de la Casa de Campo, un grand parc forestier du district de Moncloa-Aravaca.', 'OsosPardosZooMadrid.JPG', 'Zoo aquarium de Madrid'),
  // prettier-ignore
  p('Q220045', 'Korkeasaari Zoo', 'zoo', ['funParks', 'family', 'nature'], 60.175, 24.98417, 2, 'Le parc zoologique de Korkeasaari (finnois : Korkeasaaren eläintarha) est un parc zoologique situé dans l\'île de Korkeasaari à Helsinki en Finlande.', 'Helsinki 2009 PD 0257.JPG', 'Parc zoologique de Korkeasaari'),
  // prettier-ignore
  p('Q1635596', 'Linnanmäki', 'themePark', ['funParks', 'family'], 60.18833, 24.94028, 2, 'Linnanmäki est un parc d\'attractions situé dans le quartier d\'Alppiharju à Helsinki, en Finlande.', 'Linnanmäki ilmasta 27.5.2017.jpg', 'Linnanmäki'),
  // prettier-ignore
  p('Q1807595', 'Muumimaailma', 'themePark', ['funParks', 'family'], 60.47306, 22.00472, 2, 'Muumimaailma (Le monde des Moumines) est un parc d\'attractions finlandais sur le thème des personnages de romans pour la jeunesse et de dessins animés les Moumines, créés par Tove Jansson.', 'Muumitalo 3.jpg', 'Muumimaailma'),
  // prettier-ignore
  p('Q4389973', 'Parc zoologique de Ranua', 'zoo', ['funParks', 'family', 'nature'], 65.94222, 26.46833, 2, 'Le parc zoologique de Ranua (finnois : Ranuan eläinpuisto) est un parc zoologique situé à Ranua en Finlande . C\'est le parc zoologique le plus septentrional de Finlande.', 'MurMur castle 2017.jpg', 'Parc zoologique de Ranua'),
  // prettier-ignore
  p('Q1940476', 'PowerPark', 'themePark', ['funParks', 'family'], 63.22833, 22.85972, 2, 'PowerPark est un parc d\'attractions et une piste de karting situés à Alahärmä, en Finlande.', 'PowerPark.JPG', 'PowerPark'),
  // prettier-ignore
  p('Q135379', 'Santa Claus Village', 'themePark', ['funParks', 'family'], 66.54354, 25.84651, 2, 'Le village du Père Noël (finnois : Joulupukin Pajakylä) est une destination touristique dédiée au Père Noël. Il se situe dans la proche banlieue de Rovaniemi, capitale de la province de Laponie finlandaise.', 'Santa Land Rovaniemi Arctic Circle1.jpg', 'Village du Père Noël'),
  // prettier-ignore
  p('Q961917', 'Särkänniemi', 'themePark', ['funParks', 'family'], 61.50528, 23.74389, 2, 'Särkänniemi est un parc à thème finlandais situé dans la région de Pirkanmaa, à Tampere dans le quartier de Särkänniemi.', 'Särkänniemi 20150804.jpg', 'Parc de Särkänniemi'),
  // prettier-ignore
  p('Q1094325', 'Cité de l\'espace', 'themePark', ['funParks', 'family'], 43.58692, 1.49328, 2, 'La Cité de l\'espace est un centre de culture scientifique français, inaugurée à Toulouse (Haute-Garonne) en juin 1997. Il est orienté vers l\'espace et la conquête spatiale, consacré autant à l\'astronomie qu\'à l\'astronautique.', 'Maquette Ariane 5 - Cité de l\'Espace.jpg', 'Cité de l\'espace'),
  // prettier-ignore
  p('Q206521', 'Disneyland Paris', 'themePark', ['funParks', 'family'], 48.86872, 2.7818, 3, 'Disneyland Paris, anciennement Euro Disney Resort puis Disneyland Resort Paris, est un complexe touristique et urbain de 22,30 km2 (2 230 ha) situé en sa majeure partie sur les communes de Chessy et Coupvray (Seine-et-Marne), à 32 km à l\'est de Paris.', 'Disneyland Park 05, Paris 22 August 2013.jpg', 'Disneyland Paris'),
  // prettier-ignore
  p('Q1475660', 'Futuroscope', 'themePark', ['funParks', 'family'], 46.66917, 0.36889, 2, 'Le Futuroscope, ou Parc du Futuroscope, est un parc de loisirs français centré sur la technologie, la science et l\'innovation, qui propose des expériences immersives et sensorielles combinant projections d\'images et attractions à thèmes futuristes.', 'Le parc du futuroscope.JPG', 'Futuroscope'),
  // prettier-ignore
  p('Q3090513', 'Jardin d\'acclimatation', 'themePark', ['funParks', 'family'], 48.8775, 2.26306, 2, 'Le Jardin d’Acclimatation est un parc d’attractions et de loisirs familial situé près de Neuilly-sur-Seine, dans le 16e arrondissement de Paris.', 'Jardin d\'acclimatation drone 2025.jpg', 'Jardin d\'acclimatation (Paris)'),
  // prettier-ignore
  p('Q1957702', 'Ménagerie du Jardin des plantes', 'zoo', ['funParks', 'family', 'nature'], 48.84545, 2.36033, 2, 'La ménagerie du Jardin des plantes est un parc zoologique public du Muséum national d\'histoire naturelle, situé à Paris dans le 5e arrondissement.', 'Herpeto5.JPG', 'Ménagerie du Jardin des plantes'),
  // prettier-ignore
  p('Q377592', 'Parc Astérix', 'themePark', ['funParks', 'family'], 49.13528, 2.57167, 2, 'Le parc Astérix est un complexe touristique comprenant un parc à thèmes et trois hôtels, ouvert le 30 avril 1989 et géré par l\'entreprise Grévin et compagnie — une filiale de la Caisse des dépôts — depuis 2002.', 'Goudurix.JPG', 'Parc Astérix'),
  // prettier-ignore
  p('Q220123', 'Parc zoologique d\'Amnéville', 'zoo', ['funParks', 'family', 'nature'], 49.24611, 6.13917, 2, 'Le parc zoologique d’Amnéville est un parc zoologique français du Grand Est situé entre Metz et la frontière avec le Luxembourg, près d\'Amnéville.', 'Entrée zoo.jpg', 'Parc zoologique d\'Amnéville'),
  // prettier-ignore
  p('Q1969385', 'Parc zoologique de Paris', 'zoo', ['funParks', 'family', 'nature'], 48.83222, 2.41861, 2, 'Le parc zoologique de Paris, anciennement parc zoologique du bois de Vincennes, familièrement appelé zoo de Vincennes, est un parc zoologique français de 14,5 hectares, faisant partie du Muséum national d\'histoire naturelle, situé dans l\'ouest du bois de…', 'Parc Zoologique de Paris (Zoo) @ Paris (25743467773).jpg', 'Parc zoologique de Paris'),
  // prettier-ignore
  p('Q3411109', 'Puy du Fou', 'themePark', ['funParks', 'family'], 46.89333, -0.93194, 2, 'Le Puy du Fou est un complexe de loisirs français situé sur la commune des Epesses, en Vendée. Fondé en 1989 par Philippe de Villiers et présidé depuis 2004 par l\'un de ses fils, Nicolas de Villiers, il regroupe le parc et La Cinéscénie.', 'Le Secret de la Lance.jpg', 'Puy du Fou'),
  // prettier-ignore
  p('Q1479980', 'Réserve africaine de Sigean', 'zoo', ['funParks', 'family', 'nature'], 43.06813, 2.95356, 2, 'La réserve africaine de Sigean est un parc zoologique français situé sur la côte méditerranéenne, entre Narbonne et Perpignan, fondé par Paul de La Panouse et Daniel de Monfreid.', 'Sigean 2012 091.JPG', 'Réserve africaine de Sigean'),
  // prettier-ignore
  p('Q1475214', 'Vulcania', 'themePark', ['funParks', 'family'], 45.81361, 2.94028, 2, 'Vulcania ou le « Parc européen du volcanisme » est un parc à thème autour des volcans et du volcanisme, situé en France, sur la commune de Saint-Ours-les-Roches, dans le Puy-de-Dôme, à 15 km au nord-ouest de Clermont-Ferrand.', 'Vulcania exterieur 5.jpg', 'Vulcania'),
  // prettier-ignore
  p('Q220125', 'Zoo de la Palmyre', 'zoo', ['funParks', 'family', 'nature'], 45.68753, -1.16692, 2, 'Le zoo de La Palmyre est un parc zoologique français situé sur la côte atlantique de la Nouvelle-Aquitaine, en Charente-Maritime, dans la presqu\'île d\'Arvert, entre Royan et l\'Île d\'Oléron.', '563 - Zoo de la Palmyre - Les Mathes.jpg', 'Zoo de La Palmyre'),
  // prettier-ignore
  p('Q3576007', 'ZooParc de Beauval', 'zoo', ['funParks', 'family', 'nature'], 47.24763, 1.35044, 2, 'Le ZooParc de Beauval, plus couramment appelé le zoo de Beauval ou, plus simplement, Beauval, est un parc zoologique français situé à Saint-Aignan dans le département de Loir-et-Cher, en région Centre-Val de Loire.', 'Plaine africaine beauval.jpg', 'ZooParc de Beauval'),
  // prettier-ignore
  p('Q443909', 'Alton Towers', 'themePark', ['funParks', 'family'], 52.99056, -1.8925, 2, 'Alton Towers est un parc à thèmes situé dans la commune d\'Alton dans le Staffordshire (Angleterre, Royaume-Uni). Il est construit sur le site d\'une ancienne maison fortifiée. Alton Towers est une propriété de Tussauds Group, filiale de Merlin Entertainments.', 'Alton Towers - Château.jpg', 'Alton Towers'),
  // prettier-ignore
  p('Q880839', 'Blackgang Chine', 'themePark', ['funParks', 'family'], 50.58889, -1.31444, 2, 'Blackgang Chine est un lieu où l\'on trouve un ravin côtier naturel et qui est situé près de Ventnor, au sud de l\'île de Wight, en Angleterre. Le site est occupé depuis 1843 par le parc d\'attractions Blackgang Chine amusement park.', 'Blackgang Chine, IW, UK.jpg', 'Blackgang Chine'),
  // prettier-ignore
  p('Q2745160', 'Jetée de Brighton', 'themePark', ['funParks', 'family'], 50.8183, -0.13662, 2, 'La jetée de Brighton (en anglais Brighton Pier) est une estacade aménagée en complexe de loisirs, située à Brighton sur la côte sud de l\'Angleterre.', 'Brighton 2023 3.jpg', 'Jetée de Brighton'),
  // prettier-ignore
  p('Q3047891', 'Legoland Windsor', 'themePark', ['funParks', 'family'], 51.4635, -0.65114, 2, 'Legoland Windsor est un parc à thèmes Legoland situé à Windsor, dans le Berkshire, en Angleterre, dans la grande banlieue londonienne. Deuxième parc de la franchise Legoland, le parc a ouvert en 1996 sur le site du Windsor Safari Park.', 'Entrance to Legoland Windsor.jpg', 'Legoland Windsor'),
  // prettier-ignore
  p('Q578703', 'Pleasure Beach Resort', 'themePark', ['funParks', 'family'], 53.7903, -3.05556, 2, 'Pleasure Beach, Blackpool est un parc d\'attractions situé comme son nom l\'indique à Blackpool dans le Lancashire, en Angleterre. Il est l\'un des parcs à thèmes d\'Europe à avoir été distingué par un Thea Award, décerné par la Themed Entertainment Association.', 'Pepsi BM.JPG', 'Pleasure Beach, Blackpool'),
  // prettier-ignore
  p('Q3312744', 'Sea Life Londres', 'aquarium', ['funParks', 'family'], 51.5019, -0.11889, 2, 'Sea Life Londres est un aquarium situé au centre de Londres, ouvert en 1997 et propriété de Merlin Entertainments.', 'London Aquarium.001 - London.JPG', 'Sea Life Londres'),
  // prettier-ignore
  p('Q2301819', 'Thorpe Park', 'themePark', ['funParks', 'family'], 51.40472, -0.51306, 2, 'Thorpe Park, anciennement Thorpe Park Resort, est un parc d\'attractions situé dans le village de Thorpe entre les villes de Chertsey et Staines-upon-Thames à Surrey, Angleterre, à 32 km au sud de Londres, et à proximité de l\'aéroport de Londres Heathrow.', 'Nemisis inferno.jpg', 'Thorpe Park'),
  // prettier-ignore
  p('Q1284778', 'Zoo d\'Édimbourg', 'zoo', ['funParks', 'family', 'nature'], 55.9425, -3.27, 2, 'Le zoo d\'Édimbourg (en anglais, Edinburgh Zoo, et anciennement connu comme le Scottish National Zoological Park) est parc zoologique écossais à but non lucratif de 33 hectares situé dans la capitale, Édimbourg.', 'Pygoscelis papua -Edinburgh Zoo -Scotland-8a.jpg', 'Zoo d\'Édimbourg'),
  // prettier-ignore
  p('Q2112449', 'Zoo de Belfast', 'zoo', ['funParks', 'family', 'nature'], 54.656, -5.942, 2, 'Le zoo de Belfast est un parc zoologique situé à Belfast, capitale de l\'Irlande du Nord. Ouvert le 28 mars 1934, il présente aujourd\'hui plus de 1 200 animaux de 140 espèces sur 22 hectares. Il appartient à la ville de Belfast.', 'Belfast Zoo White Tiger.JPG', 'Zoo de Belfast'),
  // prettier-ignore
  p('Q3139243', 'Zoo de Chester', 'zoo', ['funParks', 'family', 'nature'], 53.22667, -2.88417, 2, 'Le zoo de Chester est un parc zoologique anglais situé sur plusieurs communes des environs de Chester, près de Liverpool, dans le Cheshire. Ouvert en 1931, il est géré par une association reconnue d\'utilité publique, la North of England zoological society.', 'Chester Zoo 2016 010 - Islands.jpg', 'Zoo de Chester'),
  // prettier-ignore
  p('Q270263', 'Zoo de Londres', 'zoo', ['funParks', 'family', 'nature'], 51.53556, -0.15583, 3, 'Le zoo de Londres est un parc zoologique anglais, situé dans le district de la Cité de Westminster de la capitale, Londres. Il a ouvert ses portes le 27 avril 1828, ce qui en fait le plus ancien zoo scientifique du monde.', 'Snowdon Aviary at London Zoo, England-16Aug2009.jpg', 'Zoo de Londres'),
  // prettier-ignore
  p('Q373187', 'Zoo de Whipsnade', 'zoo', ['funParks', 'family', 'nature'], 51.84972, -0.54417, 2, 'Le zoo de Whipsnade, anciennement connu sous le nom de Whipsnade Wild Animal Park, est un parc zoologique et parc safari anglais situé dans le Bedfordshire, à environ 60 km au nord-ouest de Londres, dans le village de Whipsnade.', 'Entrance to Whipsnade Zoo - geograph.org.uk - 6360358.jpg', 'Zoo de Whipsnade'),
  // prettier-ignore
  p('Q4453139', 'Zoo de Tbilissi', 'zoo', ['funParks', 'family', 'nature'], 41.713, 44.777, 2, 'Le zoo de Tbilissi (en géorgien : თბილისის ზოოლოგიური პარკი, t\'bilisis zoologiuri parki) est le plus ancien et le plus grand zoo de Géorgie.', 'Tbilisi zoo tiger.jpg', 'Zoo de Tbilissi'),
  // prettier-ignore
  p('Q31833', 'Aquarium de Rhodes', 'aquarium', ['funParks', 'family'], 36.4571, 28.2207, 2, 'L\'aquarium de Rhodes est un aquarium grec situé à Rhodes. C\'est la partie ouverte au public et la principale source de revenus de la station hydrobiologique de Rhodes du Centre hellénique de Recherches marines (Ελληνικoύ Κέντρoυ Θαλασσίων Ερευνών ).', 'Holothurie Détail Rhodes.jpg', 'Aquarium de Rhodes'),
  // prettier-ignore
  p('Q31529', 'Cretaquarium', 'aquarium', ['funParks', 'family'], 35.33268, 25.28247, 2, 'Cretaquarium ou aquarium de Crète est un aquarium situé dans la ville de Goúrnes en Crète, à environ 15 km à l\'est d\'Héraklion. L\'aquarium est situé sur l\'ancienne base aérienne américaine d\'Héraklion.', 'Cretaquarium entrance.jpg', 'Cretaquarium'),
  // prettier-ignore
  p('Q2917115', 'Parc attique', 'zoo', ['funParks', 'family', 'nature'], 37.98124, 23.90738, 2, 'Le parc zoologique Attique (Aττικό Ζωολογικό Πάρκο) ou parc Attique est un parc zoologique grec situé dans la périphérie de l\'Attique, à Spata-Artémis (à environ 25 km d\'Athènes).', 'Swans in Attica Zoological Park.jpg', 'Parc zoologique Attique'),
  // prettier-ignore
  p('Q220113', 'Parc zoologique de Zagreb', 'zoo', ['funParks', 'family', 'nature'], 45.8221, 16.02128, 2, 'Le parc zoologique de Zagreb (Zoološki vrt grada Zagreba) est un parc zoologique croate situé au sein du parc Maksimir de Zagreb. Il est l\'un des trois zoos de Croatie.', 'Maksimir zoo entrance.jpg', 'Parc zoologique de Zagreb'),
  // prettier-ignore
  p('Q922178', 'Parc animalier et botanique municipal', 'zoo', ['funParks', 'family', 'nature'], 47.5191, 19.0783, 2, 'La Ménagerie et Jardin des plantes métropolitain (Fővárosi Állat- és Növénykert) est le principal zoo de Budapest. Il est situé dans le Városliget (14e arrondissement), à proximité des thermes Széchenyi.', 'Hungary budapest zoo entry.jpg', 'Ménagerie et Jardin des plantes métropolitain (Budapest)'),
  // prettier-ignore
  p('Q220027', 'Zoo de Dublin', 'zoo', ['funParks', 'family', 'nature'], 53.35389, -6.30389, 2, 'Le zoo de Dublin (en irlandais : Zú Bhaile Átha Cliath) est un parc zoologique irlandais, situé dans la capitale, Dublin, au sein du Phoenix Park. Ouvert en 1831, il couvre aujourd\'hui plus de 28 hectares de ce parc.', 'Old Entrance Lodge Dublin Zoo - geograph.org.uk - 493429.jpg', 'Zoo de Dublin'),
  // prettier-ignore
  p('Q623163', 'Aquarium de Gênes', 'aquarium', ['funParks', 'family'], 44.41019, 8.92651, 2, 'L\'aquarium de Gênes (italien : Acquario di Genova) est considéré comme le plus grand aquarium d\'Italie et se classe parmi les structures les plus importantes au niveau européen pour sa vaste représentation de la biodiversité aquatique.', 'Acquario di Genova.jpg', 'Aquarium de Gênes'),
  // prettier-ignore
  p('Q864639', 'Bioparco', 'zoo', ['funParks', 'family', 'nature'], 41.91747, 12.48519, 2, 'Le Bioparco de Rome est un parc zoologique italien situé dans le Latium, à Rome, au sein du parc de la Villa Borghèse. Ouvert au public en 1911, il est le plus ancien jardin zoologique d\'Italie.', 'Ingresso bioparco 2.JPG', 'Bioparco'),
  // prettier-ignore
  p('Q1144922', 'Gardaland', 'themePark', ['funParks', 'family'], 45.45722, 10.71083, 2, 'Gardaland est un parc à thèmes italien, situé à Castelnuovo del Garda en Vénétie. Il est adjacent au lac de Garde, duquel il tire son nom.', 'Gardaland - panoramio - Emanuela Meme Giudic….jpg', 'Gardaland'),
  // prettier-ignore
  p('Q509529', 'MagicLand', 'themePark', ['funParks', 'family'], 41.76529, 12.95606, 2, 'MagicLand, anciennement appelé Rainbow Magicland, est un parc à thème italien situé dans la région de Rome, à Valmontone.', 'Magic innevato.jpg', 'MagicLand'),
  // prettier-ignore
  p('Q180878', 'Mirabilandia', 'themePark', ['funParks', 'family'], 44.33722, 12.26333, 2, 'Mirabilandia est un parc à thèmes italien. Situé dans le hameau de Savio près de la pineta de Classe et dans la commune de Ravenne, le parc porte le nom du lieu-dit de la commune correspondant à son emplacement.', 'Mirab-img0004.JPG', 'Mirabilandia'),
  // prettier-ignore
  p('Q15503298', 'Pombia Safari Park', 'zoo', ['funParks', 'family', 'nature'], 45.65, 8.63333, 3, 'Pombia Safari Park est un parc safari, zoo et parc d\'attractions situé à Pombia, Piémont, dans le Nord de l\'Italie.', 'Zuliz.JPG', 'Pombia Safari Park'),
  // prettier-ignore
  p('Q4345284', 'Zoo de Jersey', 'zoo', ['funParks', 'family', 'nature'], 49.22917, -2.07361, 2, 'Le zoo de Jersey est un parc zoologique jersiais situé au Manoir des Augrès à La Trinité sur la plus grande île de l\'archipel des îles Anglo-Normandes, l\'île de Jersey. Étendu sur 13 ha il fut fondé en 1959 par le naturaliste Gerald Durrell (1925-1995).', 'Durrell entrance Jersey.jpg', 'Zoo de Jersey'),
  // prettier-ignore
  p('Q3266986', 'Zoo de Lituanie', 'zoo', ['funParks', 'family', 'nature'], 54.90139, 23.95139, 2, 'Le Jardin zoologique lituanien (en lituanien : Lietuvos zoologijos sodas) anciennement connu sous le nom de Jardin zoologique de Kaunas (Kauno zoologijos sodas) est le plus ancien zoo scientifique de Lituanie.', 'Lietuvos zoologijos sodas.jpg', 'Zoo de Lituanie'),
  // prettier-ignore
  p('Q2392584', 'Parc Merveilleux', 'themePark', ['funParks', 'family'], 49.51147, 6.12071, 2, 'Le Parc merveilleux est un parc zoologique et de loisirs à Bettembourg, dans le sud du Luxembourg, ouvert le 17 mai 1956.', 'Eingang Park Bettembourg 01.jpg', 'Parc Merveilleux'),
  // prettier-ignore
  p('Q2984677', 'Parc zoologique de Riga', 'zoo', ['funParks', 'family', 'nature'], 57.0067, 24.16, 2, 'Le parc zoologique de Riga (letton : Rīgas Zooloģiskais dārzs) est un parc zoologique situé dans le quartier de Mežaparks à Riga en Lettonie.', 'Riga Zoo.jpg', 'Parc zoologique de Riga'),
  // prettier-ignore
  p('Q3133681', 'Zoo de Skopje', 'zoo', ['funParks', 'family', 'nature'], 42.00708, 21.41687, 2, 'Le parc zoologique de Skopje (en macédonien Зоолошка градина Скопје) est situé à Skopje, la capitale de la Macédoine du Nord. Il se trouve dans le Gradski Park, le plus grand espace vert de la ville. Il s\'étend sur 12 ha.', 'Skopje Zoo 1.jpg', 'Parc zoologique de Skopje'),
  // prettier-ignore
  p('Q618187', 'Apenheul', 'zoo', ['funParks', 'family', 'nature'], 52.21556, 5.91889, 2, 'Apenheul est un parc zoologique néerlandais situé à Apeldoorn, spécialisé dans la présentation et l\'élevage de primates.', 'Bord kassa Apenheul.jpg', 'Apenheul'),
  // prettier-ignore
  p('Q713124', 'Artis', 'zoo', ['funParks', 'family', 'nature'], 52.36611, 4.91667, 2, 'Artis, abréviation de Natura Artis Magistra (du latin signifiant « la nature nous enseigne les arts »), est le plus vieux zoo des Pays-Bas. Il abrite 700 espèces et possède un aquarium important.', 'NL-Artis-ingang.jpg', 'Artis'),
  // prettier-ignore
  p('Q390504', 'Burgers\' zoo', 'zoo', ['funParks', 'family', 'nature'], 52.00972, 5.9, 2, 'Le Burgers\' Zoo (en néerlandais : Koninklijke Burgers\' Zoo) est un parc zoologique néerlandais situé dans la province de Gueldre, à Arnhem. Ouvert en 1913, il couvre environ 45 hectares. Il est fréquenté en 2013 par 1,47 million de visiteurs.', '100 Years Burgers Zoo Arnhem at 13 April 2013 with animal statues - panoramio.jpg', 'Burgers\' zoo'),
  // prettier-ignore
  p('Q40682', 'Dolfinarium Harderwijk', 'zoo', ['funParks', 'family', 'nature'], 52.35389, 5.6175, 2, 'Le Dolfinarium Harderwijk est un delphinarium néerlandais situé dans la province de Gueldre, à Harderwijk. Fondé en 1955 par Frits den Herder, il ouvre au public en 1965.', 'Ingang8 MH.jpg', 'Dolfinarium Harderwijk'),
  // prettier-ignore
  p('Q733234', 'Efteling', 'themePark', ['funParks', 'family'], 51.65028, 5.04806, 3, 'Efteling est un parc à thèmes et complexe de loisirs néerlandais situé à Kaatsheuvel, commune de Loon op Zand, dans la province du Brabant-Septentrional.', 'Efteling The House of the Five Senses.jpg', 'Efteling'),
  // prettier-ignore
  p('Q747322', 'Madurodam', 'themePark', ['funParks', 'family'], 52.0994, 4.29756, 3, 'Madurodam est un parc de miniatures néerlandais, situé à La Haye et abritant de parfaites répliques à l\'échelle 1:25 de célèbres monuments historiques et bâtiments publics, d\'infrastructures, d\'activités industrielles ainsi que de quartiers typiques que se…', 'Madurodam pays bas.JPG', 'Madurodam'),
  // prettier-ignore
  p('Q391162', 'Walibi Holland', 'themePark', ['funParks', 'family'], 52.44, 5.7625, 2, 'Walibi Holland est un parc d\'attractions néerlandais situé à Biddinghuizen, dans la province du Flevoland. Ouvert sous sa forme actuelle en 1994, il compte plus de trente attractions et est visité par plus de 800 000 personnes annuellement.', 'Walibi Holland - Maingate.jpg', 'Walibi Holland'),
  // prettier-ignore
  p('Q18775796', 'Zoo de Rotterdam', 'zoo', ['funParks', 'family', 'nature'], 51.92694, 4.45333, 2, 'Le zoo de Rotterdam (en néerlandais : Diergaarde Blijdorp, du nom complet officiel ; Stichting Koninklijke Rotterdamse Diergaarde ; signifiant « Fondation du zoo royal rotterdamois »), est un parc zoologique situé dans la partie nord-ouest de la ville…', 'Blijdorp entree.jpg', 'Zoo de Rotterdam'),
  // prettier-ignore
  p('Q2581206', 'TusenFryd', 'themePark', ['funParks', 'family'], 59.74823, 10.77702, 2, 'TusenFryd est un parc d\'attractions situé à Vinterbro, en Norvège (à 20 km au sud d\'Oslo).', 'TusenfrydEntrance.jpg', 'TusenFryd'),
  // prettier-ignore
  p('Q23805582', 'Energylandia', 'themePark', ['funParks', 'family'], 50, 19.409, 2, 'Energylandia est un parc d\'attractions situé à Zator, en Pologne. Le parc est le plus grand du pays.', 'Energylandia - Entrance (2018).jpg', 'Energylandia'),
  // prettier-ignore
  p('Q220237', 'Jardin zoologique de Wrocław', 'zoo', ['funParks', 'family', 'nature'], 51.10471, 17.07075, 2, 'Le jardin zoologique de Wrocław (polonais : Ogród Zoologiczny we Wrocławiu) est le zoo de la ville de Wrocław en Pologne. Fondé en 1865, c\'est l\'un des plus vieux jardins zoologiques d\'Europe.', 'Wrocławskie ZOO neon fot BMaliszewska.jpg', 'Jardin zoologique de Wrocław'),
  // prettier-ignore
  p('Q7514811', 'Legendia', 'themePark', ['funParks', 'family'], 50.27376, 18.99056, 2, 'Legendia Śląskie Wesołe Miasteczko (simplifié en Legendia) est un parc de loisirs situé dans le parc régional de culture et de loisirs de Silésie, à Chorzów, en Pologne.', 'Chorzow Legendia entrance 2021.jpg', 'Legendia'),
  // prettier-ignore
  p('Q220261', 'Parc zoologique de Varsovie', 'zoo', ['funParks', 'family', 'nature'], 52.25778, 21.02222, 2, 'Le jardin zoologique de Varsovie (polonais : Ogród Zoologiczny w Warszawie) est le zoo de la ville de Varsovie en Pologne. Il héberge près de 4000 animaux issus de 530 espèces différentes.', 'Miejski Ogrod Zoologiczny w Warszawie - Ptaszarnia.JPG', 'Parc zoologique de Varsovie'),
  // prettier-ignore
  p('Q652806', 'Oceanarium de Lisbonne', 'aquarium', ['funParks', 'family'], 38.76353, -9.09375, 2, 'L\'oceanarium de Lisbonne (en portugais : Oceanário de Lisboa) est un océanarium portugais situé dans la capitale, Lisbonne.', 'Lisboa June 2014-8a.jpg', 'Oceanarium de Lisbonne'),
  // prettier-ignore
  p('Q2669590', 'Portugal dos Pequenitos', 'themePark', ['funParks', 'family'], 40.2023, -8.4344, 2, 'Portugal dos Pequenitos (traduction : « Portugal des minuscules ») est un parc thématique au Portugal, conçu et construit comme un espace ludique, pédagogique et touristique pour montrer les aspects culturels et patrimoniaux portugais.', 'Portugal dos pequenitos (2).jpg', 'Portugal dos Pequenitos'),
  // prettier-ignore
  p('Q220063', 'Zoo de Lisbonne', 'zoo', ['funParks', 'family', 'nature'], 38.74325, -9.169, 2, 'Le zoo de Lisbonne est un parc zoologique portugais situé au nord de Lisbonne, dans la freguesia de São Domingos de Benfica. Créé en 1884, il présente sur 22 hectares près de 2 000 animaux de 300 espèces.', 'Jardim Zoologico Lisboa 1.JPG', 'Zoo de Lisbonne'),
  // prettier-ignore
  p('Q927893', 'Zoo de Bucarest', 'zoo', ['funParks', 'family', 'nature'], 44.5174, 26.1039, 2, 'Le zoo de Bucarest, (en roumain : Grădina Zoologică din Bucureşti), occupe 5,85 ha dans la forêt de Băneasa, à 5 km au nord de Bucarest et près de l\'aéroport international Aurel-Vlaicu.', 'Zoo Băneasa entry.jpg', 'Zoo de Bucarest'),
  // prettier-ignore
  p('Q625610', 'Zoo de Belgrade', 'zoo', ['funParks', 'family', 'nature'], 44.82583, 20.45333, 2, 'Le zoo de Belgrade (en serbe cyrillique : Београдски врт добре наде ; en serbe latin : Beogradski vrt dobre nade) est le zoo de Belgrade, la capitale de la Serbie.', 'Белградский зоопарк, главный вход.jpg', 'Zoo de Belgrade'),
  // prettier-ignore
  p('Q25395425', 'Dream Island', 'themePark', ['funParks', 'family'], 55.6944, 37.6758, 2, 'Dream Island (en russe : Остров Мечты ; Ostrov Mechty ) est un complexe de loisirs composé principalement d\'un parc d\'attractions situé à Moscou ouvert le 29 février 2020. C\'est le plus grand parc à thème couvert d\'Europe.', 'Island of Dreams2.jpg', 'Dream Island (Russie)'),
  // prettier-ignore
  p('Q21641834', 'Moskvarium', 'aquarium', ['funParks', 'family'], 55.83306, 37.61861, 2, 'Le centre d’océanographie et de biologie marine Moskvarium (en russe : Центр Океанографии и морской биологии Москвариум) est un oceanarium qui fait partie du site de l\'Exposition des réalisations de l\'économie nationale (VDNKh) à Moscou (Russie).', 'VDNKh Moskvarium.jpg', 'Moskvarium'),
  // prettier-ignore
  p('Q613676', 'Parc zoologique de Moscou', 'zoo', ['funParks', 'family', 'nature'], 55.76194, 37.57722, 3, 'Le parc zoologique de Moscou (en russe Московский зоопарк, Moskovski zoopark) est l\'un des parcs zoologiques les plus importants de Russie. Il se trouve à Moscou. Il a été inauguré en 1864. Il présente 1 127 espèces d\'animaux et 7 755 (en 2012) individus.', 'Moscow 05-2017 img25 Zoo main entrance.jpg', 'Parc zoologique de Moscou'),
  // prettier-ignore
  p('Q4398499', 'Parc zoologique de Rostov', 'zoo', ['funParks', 'family', 'nature'], 47.2526, 39.671, 2, 'Le parc zoologique de Rostov est l\'un des plus grands zoos de Russie, couvrant près de 90 hectares. Situé à Rostov-sur-le-Don, ce zoo abrite plus de 5 000 animaux, y compris des espèces très rares comme le Tigre de Sibérie.', 'Rostov-on-Don-Zoo-Rhino.jpg', 'Parc zoologique de Rostov'),
  // prettier-ignore
  p('Q1193386', 'Zoo de Kaliningrad', 'zoo', ['funParks', 'family', 'nature'], 54.72044, 20.48737, 2, 'Le zoo de Kaliningrad a été fondé en 1896 sous le nom de Königsberger Tiergarten dans la ville allemande de Königsberg, qui en 1945 a été annexée par la Russie et a été renommée Kaliningrad.', 'ZooKaliningrad.JPG', 'Zoo de Kaliningrad'),
  // prettier-ignore
  p('Q1149264', 'Zoo Leningrad', 'zoo', ['funParks', 'family', 'nature'], 59.95353, 30.30846, 2, 'Le zoo Leningrad ou zoo de Saint-Pétersbourg (Ленинградский зоопарк en russe) est un parc zoologique russe situé à Saint-Pétersbourg.', 'Zoo SPB entrance.jpg', 'Zoo Leningrad'),
  // prettier-ignore
  p('Q260304', 'Gröna Lund', 'themePark', ['funParks', 'family'], 59.32306, 18.09611, 2, 'Gröna Lund est un parc d\'attractions situé sur l\'île de Djurgården à Stockholm, en Suède. Il a été créé en 1883 et est le plus vieux parc d\'attractions suédois. Il s\'étend sur une surface assez faible, mais contient les manèges les plus typiques.', '2020-04-26 — Gröna Lund.jpg', 'Gröna Lund'),
  // prettier-ignore
  p('Q10523918', 'High Chaparral', 'themePark', ['funParks', 'family'], 57.26333, 13.82722, 2, 'High Chaparral est un parc à thème et un écomusée créé en 1966 et situé dans la localité de Kulltorp, entre Gnosjö et Värnamo, en Suède. Il a été fondé par Bengt Erlandson, plus connu sous le pseudonyme Big Bengt.', 'High Chaparral Theme Park.JPG', 'High Chaparral'),
  // prettier-ignore
  p('Q1938567', 'Kolmårdens Djurpark', 'zoo', ['funParks', 'family', 'nature'], 58.66528, 16.46639, 2, 'Le Kolmårdens Djurpark est un parc zoologique et parc de loisirs suédois ouvert depuis 1965 et situé le long de la côte nord de la baie de Bråviken, à 18 km au nord-est de Norrköping et à 140 km au sud-ouest de Stockholm.', 'Kolmården Kolmårdens djurpark.jpg', 'Kolmårdens Djurpark'),
  // prettier-ignore
  p('Q750684', 'Le Monde d\'Astrid Lindgren', 'themePark', ['funParks', 'family'], 57.67444, 15.84361, 2, 'Le Monde d\'Astrid Lindgren (en suédois, Astrid Lindgrens Värld) est un parc à thème consacré à Astrid Lindgren, romancière suédoise auteur de livres pour enfants, notamment connue pour le personnage de Fifi Brindacier.', 'Astrid Lindgrens Värld - Entré.jpg', 'Le Monde d\'Astrid Lindgren'),
  // prettier-ignore
  p('Q1413270', 'Liseberg', 'themePark', ['funParks', 'family'], 57.69556, 11.99, 2, 'Liseberg est un parc d\'attractions situé à Göteborg en Suède. Il a été créé en 1923 et est actuellement le plus grand parc d\'attractions scandinave, attirant environ trois millions de visiteurs par an.', 'Liseberg, 20221223.jpg', 'Liseberg'),
  // prettier-ignore
  p('Q3146717', 'Skånes Djurpark', 'zoo', ['funParks', 'family', 'nature'], 55.9631, 13.53666, 2, 'Skånes Djurpark est un parc animalier situé dans la banlieue proche de Höör, à 2,5 km du centre ville. Le parc mesure 100 hectares et il est le plus grand du monde ayant des animaux « Nordiques », pour un total d’environ 85 espèces.', 'Mustela putorius-1.jpg', 'Skånes Djurpark'),
  // prettier-ignore
  p('Q2800195', 'Skara Sommarland', 'themePark', ['funParks', 'family'], 58.4042, 13.5523, 2, 'Skara Sommarland est un parc d\'attractions ainsi qu\'un parc aquatique situés à 8 km à l\'est de Skara, en Suède. Il est fondé en 1984 par l\'entrepreneur suédois Bert Karlsson sur les lieux d\'une ancienne carrière.', 'Skara sommarland2.jpg', 'Skara Sommarland'),
  // prettier-ignore
  p('Q3436372', 'Zoo de Ljubljana', 'zoo', ['funParks', 'family', 'nature'], 46.055, 14.47167, 2, 'Le zoo de Ljubljana (en slovène : Živalski vrt Ljubljana), est un parc zoologique située à Ljubljana, en Slovénie. Il est considéré comme le zoo national et est ouvert toute l\'année.', 'Alpski kozorog.JPG', 'Zoo de Ljubljana'),
  // prettier-ignore
  p('Q3077592', 'Zoo de Bojnice', 'zoo', ['funParks', 'family', 'nature'], 48.78056, 18.57694, 2, 'Le zoo de Bojnice (slovaque : Bojnická zoologická záhrada) a été créé le 1er avril 1955. Actuellement (en 2012), le zoo a une superficie de 41 ha avec 414 espèces et 2268 individus.', 'Zebras - Bojnice ZOO.jpg', 'Zoo de Bojnice'),
  // prettier-ignore
  p('Q220232', 'Zoo de Bratislava', 'zoo', ['funParks', 'family', 'nature'], 48.16222, 17.07444, 2, 'Le zoo de Bratislava (slovaque : Bratislavská zoologická záhrada) a été créé le 9 mai 1960. Actuellement, le zoo a une superficie de 96 ha, dont seulement 35 sont exploités, avec 147 espèces et 617 individus.', 'Bratislava ZOO - Entrance.jpg', 'Zoo de Bratislava'),
  // prettier-ignore
  p('Q2626523', 'Zoo de Košice', 'zoo', ['funParks', 'family', 'nature'], 48.78361, 21.20389, 2, 'Le zoo de Košice (slovaque : Košická zoologická záhrada) est considéré comme le plus grand zoo d\'Europe par sa superficie de 289 ha.', 'Kosice14Slovakia42.JPG', 'Zoo de Košice'),
  // prettier-ignore
  p('Q2859182', 'Aquarium d\'Istanbul', 'aquarium', ['funParks', 'family'], 40.96417, 28.8, 2, 'L\'aquarium d\'Istanbul (en turc : Istanbul Akvaryumu) est un aquarium situé à Istanbul qui a ouvert ses portes en avril 2011, est le plus grand aquarium thématique du monde et fait partie de l\'Association mondiale des zoos et aquariums (WAZA).', 'İstanbul Akvaryumun girişi.jpg', 'Aquarium d\'Istanbul'),
  // prettier-ignore
  p('Q1974519', 'Zoo d\'Odessa', 'zoo', ['funParks', 'family', 'nature'], 46.4675, 30.73167, 2, 'Le zoo d\'Odessa est une institution de recherche, de protection et culturelle ukrainienne. Il est classé (numéro : 51-101-5021) au Registre national des monuments immeubles d\'Ukraine depuis 1983.', 'Odessa zoo wiki.jpg', 'Zoo d\'Odessa'),
  // prettier-ignore
  p('Q2459274', 'Zoo de Kiev', 'zoo', ['funParks', 'family', 'nature'], 50.45553, 30.46473, 2, 'Le zoo de Kiev est une institution de recherche, de protection et culturelle ukrainienne. Il est classé (numéro : 80-391-1083) au Registre national des monuments immeubles d\'Ukraine depuis 1972.', 'Жирафа Киевский ЗОО.jpg', 'Zoo de Kiev'),
];
