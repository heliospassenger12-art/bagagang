# Sécurité de BagaGang

État au 18 décembre 2026, après un audit complet (base, comptes, app, version web, GitHub) et les
corrections qui ont suivi. Écrit pour être lu sans être développeur.

## En deux mots

- Vos voyages restent d'abord **sur votre téléphone**. Ne part en ligne que ce que vous partagez.
- En ligne, **la base elle-même** vérifie chaque lecture et chaque écriture : même quelqu'un qui
  parlerait directement au serveur, sans passer par l'app, ne voit que ce qu'il a le droit de voir.
- « Mes papiers » (passeport, carte d'identité) ne quittent **jamais** le téléphone.

## Ce qui protège quoi

| Sujet | Protection |
|---|---|
| Lire le voyage d'un autre | Impossible sans en être participant (règles de la base, testées). |
| Entrer dans un voyage | Seulement avec un code d'invitation fait par le serveur : 30 jours de validité, 10 essais ratés par heure au plus, annulé dès qu'une personne est retirée du voyage. |
| Élément privé | Lu par son auteur seul ; un élément « pour certains » par ces personnes seulement. Retirer un partage le fait disparaître des autres téléphones. |
| Photos, billets, vidéos en ligne | Dossier privé. Un fichier n'est lisible que par qui voit l'élément qui le cite. On ne peut ni écraser ni s'approprier le fichier d'un autre. Les fichiers devenus inutiles sont effacés automatiquement. |
| Compte | Connexion par e-mail, sans mot de passe à voler. Session rangée dans le coffre chiffré du téléphone (Trousseau iOS / Keystore Android), jamais dans une sauvegarde. |
| Lien de connexion (web) | Vérifié auprès du serveur avant d'être accepté ; si ce navigateur ne l'a pas demandé, l'app montre le compte et demande confirmation. |
| Supprimer son compte | Efface aussi ses fichiers en ligne. « Réinitialiser » oublie le compte et la session sur l'appareil. |
| Données reçues | Tout ce qui arrive du serveur est remis en forme avant d'être utilisé : une ligne trafiquée ne peut ni ouvrir un fichier du téléphone ni faire planter l'app des autres. |
| Version web | Liste blanche : la page ne charge de scripts que d'elle-même et ne parle qu'aux services prévus (base, météo, carte, photos Wikimedia). Elle refuse de s'afficher dans le cadre d'un autre site. |
| Abus | Tailles et nombres limités (lignes, fichiers de 50 Mo au plus, types de fichiers autorisés), demandes d'IA et d'événements plafonnées par jour. |
| Statistiques d'usage | Des totaux seulement (comptes, voyages, groupes, activité), jamais un contenu. Lisibles par la propriétaire dans Supabase > SQL Editor : `select * from private.usage_stats();`. Fermées à l'app et aux visiteurs (vérifié). Aucun outil de mesure extérieur. |
| Chat | Signaler et bloquer un message. Les signalements ne sont lisibles que depuis le tableau de bord. |
| Mise en ligne (GitHub) | La construction du site n'a aucun droit de publier ; seuls des outils GitHub figés (par empreinte) publient. Aucune clé secrète dans le dépôt : seule la clé « publishable », faite pour être publique. |

## Ce qui a été vérifié

- **133 tentatives d'attaque** rejouées sur une copie locale de la base (étranger, ex-participant,
  participant indélicat) : toutes refusées. Fichiers dans `supabase/tests/securite/`.
- La vraie base comparée à la copie testée : mêmes règles, mêmes fonctions, mêmes droits.
- Le conseiller de sécurité de Supabase : aucune alerte inattendue.
- 1 863 tests automatiques de l'app, dont des scénarios à deux téléphones simulés.
- Dépendances : aucune faille grave ou critique connue (7 « modérées » dans des outils de
  construction, sans correctif compatible à ce jour).

## Ce qui reste (limites honnêtes)

- Les données en ligne sont chiffrées pendant le transport et sur les disques de l'hébergeur, mais
  **pas « de bout en bout »** : l'hébergeur (Supabase) et le titulaire du projet peuvent
  techniquement les lire. C'est le cas de la plupart des apps ; il faut le savoir.
- Sur le web, la session est gardée par le navigateur (pas de coffre). Sur un ordinateur partagé :
  se déconnecter.
- Un compte supprimé peut rester utilisable jusqu'à 1 h sur un appareil déjà connecté (durée de vie
  de la session).
- Le code d'invitation figure dans l'adresse du lien : qui reçoit le lien peut entrer (c'est le but).
  Retirer quelqu'un annule les codes.
- Quelqu'un qui a quitté un voyage garde ce qui était déjà sur son téléphone, et peut encore effacer
  les fichiers qu'il avait lui-même déposés.
- Un participant peut tricher sur des détails sans gravité (cocher une case « au nom » d'un autre).
- Les fichiers d'une personne qui ne rouvre jamais l'app restent en ligne jusqu'à la suppression de
  son compte (un ménage automatique côté serveur est à prévoir).
- Offre gratuite de Supabase : pas de sauvegarde restaurable à la demande.
- Pas encore testé à deux vraies personnes, ni sur un vrai iPhone pour le coffre du téléphone.

## À faire par le propriétaire (personne d'autre ne peut le faire)

1. ✅ **Double authentification** sur Supabase, GitHub, Gmail, Proton (contact) et OVH (nom de domaine),
   faite le 18/12/2026.
2. **Révoquer le jeton Supabase** donné à l'assistant dès la fin des tests (Account → Access Tokens →
   Revoke) et retirer l'entrée `api.supabase.com` des « Secrets réseau ». Tant qu'il existe, c'est le
   plus gros risque : il donne tous les droits sur le projet.
3. ✅ Supabase → Authentication : durée de validité du code / lien de connexion à **10 minutes**
   (faite le 18/12/2026, vérifiée : 600 secondes).
4. Supabase → Database → Settings : **imposer SSL** ; plus tard, CAPTCHA à la connexion et service
   d'envoi d'e-mails dédié.
5. ✅ GitHub → Settings → Code security : **alertes Dependabot** activées (18/12/2026). Reste à
   protéger `master` (Settings → Branches).
6. ✅ **Adresse de contact publique** `contact@bagagang.com` (boîte OVH, testée le 18/12/2026).
   `bagagang@proton.me` (double validation) reste l'adresse de secours des comptes, jamais publiée.
7. Nom de domaine `bagagang.com` acheté chez OVH le 18/12/2026. Reste à y installer la version web. Aujourd'hui elle partage son
   adresse avec tout autre site du même compte GitHub.

## Pour qui modifie le code

Règles dans `CLAUDE.md`, section « Sécurité ». L'essentiel :

- nouvelle table : droits explicites, RLS, règles `_members_only` / `_keep_trip`, limite de taille ;
- nouvelle fonction SQL : fermée par défaut, `grant execute` explicite ;
- nouveau champ JSON ou fichier synchronisé : l'ajouter à `sanitizeRemoteRow` ;
- nouvel hôte réseau : l'ajouter à `scripts/web-security.mjs` ;
- après tout changement de `supabase/schema.sql` : rejouer `supabase/tests/securite/`.
