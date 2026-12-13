# Escale — comptes à créer, coûts et feuille de route

Document rédigé le 13 décembre 2026. Les prix sont des **ordres de grandeur relevés à cette date** :
vérifiez-les sur le site de chaque service avant de vous engager.
Rien de tout cela n'est nécessaire pour tester la version actuelle : elle fonctionne sans aucun compte.

## 1. Comptes et services à créer (par vous, le moment venu)

| Pour quoi faire | Service | Coût indicatif | Quand |
| --- | --- | --- | --- |
| Publier sur l'App Store, TestFlight, notifications push, cartes Wallet, Live Activities | **Apple Developer Program** | 99 $ / an (≈ 99 € / an) | Dès que l'on veut sortir d'Expo Go (version 0.2) |
| Publier sur Google Play | Google Play Console | 25 $ une seule fois | Au moment de la version Android |
| Fabriquer l'app installable dans le cloud (sans Mac) et envoyer des mises à jour | **Expo EAS** (compte Expo) | Gratuit pour démarrer (nombre limité de builds par mois, file d'attente lente) ; formule Starter ≈ 19 $ / mois + usage | Version 0.2 |
| Comptes utilisateurs, base de données, synchro entre téléphones, chat temps réel | **Supabase** | Gratuit pour développer (500 Mo de base, 1 Go de fichiers, projet mis en pause après une semaine sans activité) ; **Pro ≈ 25 $ / mois** pour une vraie utilisation | Version 0.2 |
| Stockage des photos et vidéos | Supabase Storage (inclus dans la formule Supabase) ou **Cloudflare R2** | R2 : ≈ 0,015 $ par Go et par mois, téléchargements gratuits, 10 Go offerts. Vidéo en streaming (Cloudflare Stream) : ≈ 5 $ pour 1 000 minutes stockées + 1 $ pour 1 000 minutes regardées | Version 0.2 (Supabase), R2 si les volumes grossissent |
| Chat de groupe temps réel | **Supabase Realtime** (inclus) | Inclus dans Supabase | Version 0.3 |
| Notifications push | Service push d'Expo + clé Apple (APNs) + Firebase (Android) | Gratuit (nécessite le compte Apple Developer) | Version 0.3 |
| Story Instagram en un geste, publication Instagram / Facebook | **Meta for Developers** (créer une « app » Meta) | Gratuit. La publication automatique exige une validation de l'app par Meta et des comptes Instagram professionnels | Version 0.5 |
| Partage direct et publication TikTok | **TikTok for Developers** | Gratuit. Publication publique soumise à un audit de l'app par TikTok | Version 0.5 |
| Cartes Apple Wallet générées par l'app | Certificat « Pass Type ID » (dans le compte Apple Developer) + petit serveur de signature (fonction Supabase) | Inclus dans les comptes ci-dessus | Version 0.4 |
| Cartes Google Wallet | Google Wallet API (compte émetteur à faire valider par Google) | Gratuit | Version 0.4 (Android) |
| Suivi des vols en direct (retards, portes) | AeroDataBox, FlightAware AeroAPI ou Aviationstack | AeroDataBox : petit quota gratuit puis quelques dollars par mois ; FlightAware AeroAPI : paiement à la requête, ≈ 5 $ offerts par mois ; Aviationstack : 100 requêtes gratuites par mois (usage non commercial), puis ≈ 50 $ / mois | Version 0.6 |
| Vidéo souvenir automatique | Higgsfield (votre abonnement actuel, en crédits) | Selon votre formule | Version 0.5 |
| Liens d'invitation « escale.app/rejoindre/… » | Nom de domaine | ≈ 10 à 15 € / an | Version 0.2 |

**Budget réaliste pour une première vraie version partagée avec des amis :** Apple Developer (≈ 99 € / an) + Supabase Pro
(≈ 25 $ / mois) ; le reste peut rester gratuit au début.

Je ne crée aucun de ces comptes et ne saisis aucune clé à votre place : vous les créez, puis vous fournissez les clés
dans un fichier `.env` local (jamais dans le dépôt Git).

## 2. Feuille de route

**Version 0.1 — cette version : prototype sur un seul téléphone.**
Tout fonctionne en local, avec de faux voyageurs pour tester les vues privées et partagées.

**Version 0.2 — vrais comptes et synchronisation**
- Créer le projet Supabase, appliquer `supabase/schema.sql` (les règles privé / partagé y sont déjà écrites pour la base).
- Connexion (e-mail « lien magique », « Se connecter avec Apple »), invitation des participants par lien.
- Moteur de synchronisation branché sur `db.subscribe` / `db.applyRemote` ; envoi des photos, vidéos et billets vers le stockage en ligne.
- Passage d'Expo Go à un « development build » (EAS) ; distribution aux amis par TestFlight.

**Version 0.3 — chat temps réel et notifications push**
- Transport temps réel du chat (remplace `localChatTransport`), accusés de lecture synchronisés, file d'envoi hors ligne réelle.
- Notifications push (nouveau message, dépense ajoutée, liste partagée), messages vocaux.

**Version 0.4 — billets et Wallet**
- Génération de cartes Apple Wallet (serveur de signature) et bouton « Ajouter à Wallet » actif ; Google Wallet.
- Import par transfert d'e-mail, lecture automatique des PDF (horaires, références), scan d'un QR code avec l'appareil photo.

**Version 0.5 — réseaux sociaux**
- Story Instagram en un geste, partage TikTok direct, carrousel multi-photos en un seul partage.
- Vidéo souvenir automatique (voir ci-dessous), statistiques de publication. Toujours sur action explicite.

**Version 0.6 — vols en direct**
- Suivi des vols (retard, porte, tapis bagages), rappels intelligents recalculés, Live Activities sur l'écran verrouillé.

**Version 0.7 et suivantes** : itinéraire jour par jour, carte, coffre à documents, sondages, mode hors ligne complet.

**Version 1.0 — publication** : politique de confidentialité (RGPD), fiche App Store, revue Apple, version Android sur Google Play.

Android : le code est commun. À chaque étape, prévoir un passage de vérification sur un téléphone Android.

## 3. Vidéo souvenir avec Higgsfield (plus tard)

Les visuels de cette version (icône, illustrations d'accueil, couvertures d'albums) ont été générés avec Higgsfield.
Pour la vidéo souvenir, Higgsfield propose déjà les briques utiles :

- **image vers vidéo** : animer quelques photos choisies de l'album (léger mouvement de caméra) ;
- **salle de montage** (« editing room ») : assembler les séquences sur une ligne de temps, avec des coupes calées, puis exporter en 9:16 ;
- **musique et son** : générer une bande-son libre de droits, ou choisir un son tendance pour TikTok ;
- **amélioration** : agrandir la définition, recadrer en 9:16 ou 1:1.

Parcours envisagé : l'utilisateur choisit un album → l'app propose une sélection (favoris d'abord) → les médias partent
vers un petit serveur qui pilote Higgsfield → la vidéo revient dans l'album, **privée par défaut**, et l'utilisateur décide
ensuite de la partager. Deux règles à garder : seuls les médias que l'utilisateur a le droit de diffuser sont envoyés
(`canBroadcastMedia`), et l'envoi de photos vers un service extérieur demande un accord explicite.
