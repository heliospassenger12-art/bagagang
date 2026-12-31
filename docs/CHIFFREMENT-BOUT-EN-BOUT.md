# Chiffrement de bout en bout

Construit la nuit du 24 au 25 décembre 2026. **ACTIF en ligne depuis le 25 décembre 2026**
(`supabase/mise-a-jour-2026-12-25.sql` appliqué avec l'accord de la titulaire). L'app refuse de mettre un voyage en
ligne si le serveur dit ne pas savoir chiffrer.

## En deux mots

Le contenu d'un voyage est chiffré sur le téléphone avant de partir. Seuls les téléphones des
participants ont la clé. L'hébergeur (Supabase) et la titulaire du projet ne voient que du texte illisible.

## Ce que ça change pour les voyageurs

- On rejoint un voyage chiffré avec le **lien**, plus avec le code seul : le lien contient la clé.
- Un **code de secours** (24 caractères) rouvre ses voyages sur un autre téléphone. À noter : personne
  d'autre ne l'a. Code perdu : « Je ne l'ai plus », puis redemander le lien à un ami du voyage.
- Seuls les **nouveaux** voyages mis en ligne sont chiffrés. Les anciens restent comme ils sont.

## Ce qui est chiffré, ce qui se voit encore

| Donnée | Chiffrée ? |
|---|---|
| Voyage (nom, destination, dates, logement, budget), dépenses et montants, programme, listes, billets, envies, messages | Oui |
| Photos, vidéos, billets, cartes postales (les fichiers) | Oui |
| Nom de famille, téléphone, e-mail affiché, PayPal, avatar, fiche personnelle | Oui |
| Prénom et couleur | Non |
| Qui participe, qui a le droit de voir quoi, réactions et « lu », heures d'écriture | Non : la base en a besoin pour appliquer les droits |
| Devise et type de déplacement du voyage, taille des fichiers | Non |
| E-mail du compte | Non : il sert à la connexion |

## Comment ça marche

1. **Une clé par voyage** (256 bits), tirée au hasard sur le téléphone qui met le voyage en ligne.
2. **Le lien d'invitation** la transporte après le `#` : un navigateur n'envoie jamais cette partie au
   serveur. L'app l'efface aussitôt de la barre d'adresse (`inviteKey.ts`). À côté d'elle, une annonce en clair (qui invite, quel
   voyage, quand : `inviteCard.ts`) : elle suit le même chemin, et n'est qu'un texte affiché, jamais une preuve.
3. **Chaque ligne** est chiffrée (XChaCha20-Poly1305, colonne `sealed`, texte `bg2:…`) et liée à sa table,
   à son identifiant et à son voyage : le serveur ne peut ni la modifier, ni l'échanger avec une autre.
   L'auteur d'un message, la devise et les fichiers restent lisibles par la base, mais une copie scellée
   empêche de les changer.
   Les colonnes d'origine reçoivent une valeur neutre (« Voyage protégé »).
4. **Chaque fichier** a sa propre clé, tirée de celle du voyage et de son chemin (AES-256-GCM). Même format sur l'iPhone et sur
   le site (`fileSeal.ts`, `fileTransport.web.ts`) : chacun ouvre les fichiers de l'autre. Le site ne dépose que ce que
   quelqu'un d'autre voit, et jamais dans un voyage en clair.
5. **Les coordonnées** partent dans une carte chiffrée par voyage (`trip_cards`). Elle porte aussi ce que la personne dit des
   étapes du gang (« J'y vais », une autre heure) : chaque marque est fermée une seconde fois, avec une clé tirée de l'étape. Un
   participant qui ne voit pas cette étape ne peut ni lire la marque, ni savoir qu'elle existe.
6. **Le trousseau** (toutes mes clés) est en ligne, chiffré par le code de secours (`keyrings`).
7. **À la réception**, le contenu ouvert est encore vérifié (`sealedShape.ts`) : la base ne peut plus
   refuser une dépense aux parts fausses, c'est donc le téléphone qui le fait.
   Quelques champs n'existent QUE là (`SEALED_ONLY`) : qui a modifié une dépense et quand, le prénom d'un ami sans
   l'app qui l'a payée ou partagée, qui a changé l'heure d'une étape, et le budget de chaque voyage dans la fiche personnelle
   (fermée avec la clé de la personne : le gang ne le lit que si elle le montre). Le serveur n'en sait rien.
8. **Signaler un message** : le texte part avec le signalement, sans la clé du voyage.

## Quand quelqu'un part : une nouvelle clé

`supabase/mise-a-jour-2026-12-26.sql` : appliquée à la base en ligne le 25 décembre 2026. Sur une base qui ne l'a pas, l'app marche comme avant.

1. Dès le départ, la base ferme la porte : plus de lecture, liens d'invitation annulés, clé marquée « à changer ».
2. Le téléphone du **créateur** tire une nouvelle clé à sa prochaine synchronisation. Il l'envoie dans une
   enveloppe par participant restant (`src/domain/keyBoxes.ts`), fermée deux fois : par la boîte de la
   personne (X25519, le partant ne peut pas l'ouvrir) et par la clé d'avant (le serveur ne peut pas en fabriquer).
3. La clé d'avant est gardée, fermée par la nouvelle : l'ancien contenu reste lisible, y compris pour un nouveau venu.
4. Les autres téléphones suivent tout seuls (`src/services/sync/tripKeys.ts`), même après plusieurs changements.

Limites : le changement attend que le créateur ouvre BagaGang, et que chaque participant l'ait ouvert au moins
une fois depuis cette version (sinon il se retrouverait dehors). Tant qu'il attend, le
créateur voit qui relancer. Un téléphone qui n'a pas pu suivre n'envoie plus rien avec l'ancienne clé : il
demande un nouveau lien. Un partant complice d'un serveur malhonnête pourrait encore tromper un téléphone resté à
l'ancienne clé, et les anciennes clés restent acceptées en lecture. Quelqu'un qui entre et ressort entre deux
ouvertures n'est pas signalé (mais son départ change la clé).

## Limites, à connaître

- « Affiner avec l'IA » et les événements locaux envoient, quand on les demande, la ville, le mois et les
  titres d'envies à notre serveur : ce sont les seules données d'un voyage chiffré qui sortent en clair.
- Le propriétaire d'une dépense ou d'un billet (qui peut le modifier) reste géré par la base.
- « Modifiée par Léa » est écrit par l'app de Léa : une information entre amis, pas une preuve.
- Ancien voyage en clair : ses participants lisent mes coordonnées en clair, comme avant.
- Une personne partie garde ce qu'elle a déjà vu. La suite est fermée avec une nouvelle clé (voir plus bas).
- Les éléments privés utilisent la clé du voyage : un participant ne les reçoit pas, mais un serveur
  malhonnête ET un participant complice pourraient les lire.
- Le serveur pourrait resservir une ancienne version d'une ligne, ou ne rien envoyer.
- Safari peut vider un site après 7 jours de navigation sans y toucher : d'où le code de secours.
- Plus d'assistance possible sur le contenu d'un voyage. Téléphone ET code perdus, sans ami : perdu pour de bon.
- Sur le site, la protection dépend aussi de la page servie, et l'adresse `github.io` est partagée :
  passer sur `bagagang.com`.
- L'app native n'a été vérifiée que par des tests simulés.
- Un **audit humain externe** reste recommandé avant l'ouverture au public.

## Mise en service

1. Accord de la titulaire, puis `supabase/mise-a-jour-2026-12-25.sql` sur la base en ligne (rejouable sans risque).
2. Essai : un voyage neuf, un deuxième téléphone, un code de secours.
3. Passer `SEALING_REQUIRED` à `true` (`src/services/sync/vault.ts`) : l'app refusera alors de mettre un
   nouveau voyage en ligne sans chiffrement, même si le serveur prétend ne pas savoir faire.

## Vérifié

- `src/domain/sealing.test.ts`, `sealedShape.test.ts` : les briques et les contenus refusés.
- `keyBoxes.test.ts`, `keyRotation.test.ts` : nouvelle clé, retour, deux départs, réponse perdue, faux lien.
- `engineSealed.test.ts` : tous les tests de synchronisation rejoués avec le chiffrement.
- `sealedSync.test.ts` : serveur malhonnête, mauvais lien, deuxième téléphone, code perdu.
- Relecture indépendante par une autre IA (25 décembre) : 1 défaut critique et 6 graves trouvés AVANT toute mise en
  service, corrigés, chacun avec son test. Une deuxième relecture des corrections en a trouvé 8 autres (2 graves), corrigés aussi. Une troisième,
  sur le passage de l'ancienne à la nouvelle version, en a trouvé 4 de plus, corrigés.
- Ordre de mise en service : le nouveau site D'ABORD (fait), la base ENSUITE. Un onglet resté ouvert sur l'ancienne
  version ne lit pas un voyage chiffré, peut encore y supprimer un élément partagé et y déposer une photo NON chiffrée :
  chacun recharge la page avant de rejoindre un voyage chiffré. Cela ne remplace pas un audit humain.
- `supabase/tests/securite/07` et `08` : la base, sur une copie locale.
- Deux navigateurs contre une base locale : inviter, rejoindre, rouvrir avec le code ; ni le nom du
  voyage, ni la clé, ni le code de secours n'apparaissent dans les demandes envoyées.
