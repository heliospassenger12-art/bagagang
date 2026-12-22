# Chiffrement de bout en bout : le plan

Préparé le 22 décembre 2026. **Rien de ce document n'est en service.** C'est un plan à valider
avant d'écrire le code et de toucher à la base en ligne.

## En deux mots

Aujourd'hui, ce qui part en ligne est protégé pendant le transport et par les règles de la base,
mais l'hébergeur (Supabase) et la titulaire du projet peuvent techniquement le lire.
« De bout en bout » veut dire : **le contenu est chiffré sur le téléphone avant de partir**, et seuls
les téléphones des participants ont la clé. Le serveur ne garde que du texte illisible.

## Ce que ça change pour les utilisateurs

- Rien à faire au quotidien : l'app chiffre et déchiffre seule.
- **Une clé perdue = des données perdues.** Personne ne peut les rendre, pas même nous. Il faut donc
  un **code de secours** (une phrase à noter) proposé à la création du compte.
- Rejoindre un voyage se fait par le **lien** d'invitation (il transporte la clé) ; un simple code
  tapé à la main ne suffit plus, sauf si un participant déjà présent « ouvre la porte ».

## Comment ça marche

1. **Une clé par voyage** (AES-256, la même famille que le chiffrement posé cette nuit sur
   l'appareil : `src/data/cipherTypes.ts`, format `bg1:`). Elle est créée sur le téléphone de la
   personne qui crée le voyage et ne part jamais en clair.
2. **Chaque participant a une paire de clés** (X25519) créée sur son téléphone : la partie publique
   est en ligne, la partie privée reste dans le coffre du téléphone.
3. **Donner la clé du voyage à quelqu'un** = la chiffrer pour sa clé publique (une petite ligne par
   participant dans une nouvelle table `trip_keys`). Deux chemins :
   - le lien d'invitation porte la clé dans sa partie finale (`#…`), que les navigateurs n'envoient
     jamais au serveur ;
   - ou un participant déjà présent la transmet au nouveau, automatiquement, à sa prochaine ouverture.
4. **Retirer quelqu'un** = nouvelle clé pour la suite (il garde ce qu'il avait déjà vu, comme
   aujourd'hui).
5. **Code de secours** : la clé privée de la personne, chiffrée par une phrase qu'elle seule connaît
   (dérivation lente, type scrypt), rangée en ligne. Nouveau téléphone = compte + phrase.

## Ce qui serait chiffré, et ce qui ne peut pas l'être

| Donnée | Chiffrée ? | Pourquoi |
|---|---|---|
| Messages, titres et notes (dépenses, programme, listes, billets), adresses, envies | Oui | Contenu personnel |
| Photos, vidéos, billets, cartes postales (fichiers) | Oui | Chiffrés avant l'envoi, par morceaux pour les vidéos |
| Montants des dépenses | Oui | Les comptes sont faits sur le téléphone |
| Qui participe à quel voyage, qui voit quoi (`owner_id`, `visibility`, `shared_with`) | Non | La base en a besoin pour appliquer les règles d'accès |
| Dates techniques (`synced_at`), tailles | Non | Nécessaires à la synchronisation |
| Prénom, e-mail du compte | Non | Connexion et invitations |

## Ce qu'il faut adapter

- **Signalement d'un message** (exigé par Apple) : le serveur ne pourra plus copier le texte
  lui-même. Le téléphone de la personne qui signale envoie le texte en clair AVEC le signalement
  (c'est la pratique des messageries chiffrées).
- **Fonctions serveur** (`organiser`, `evenements`) : elles reçoivent déjà seulement ce que le
  téléphone leur envoie (ville, mois, titres d'envies) ; rien à changer, mais c'est à dire dans la
  politique de confidentialité.
- **Transfert des éléments au départ d'un participant** : il ne touche que les colonnes d'accès,
  qui restent en clair. Rien à changer.
- **Limites de taille des lignes** : le texte chiffré est un tiers plus long ; plafonds à relever.
- **Recherche** : elle se fait déjà sur le téléphone. Rien à changer.
- **Version web** : même fonctionnement, clé privée gardée comme la clé posée cette nuit (non
  exportable). Tant que le site partage son adresse `github.io`, la protection y est plus faible :
  passer sur `bagagang.com` AVANT.

## Les briques techniques

- AES-256-GCM : déjà dans l'app et testé (`expo-crypto` sur téléphone, WebCrypto sur le site).
- X25519 et la dérivation du code de secours : **absents d'Expo Go**. Il faut une bibliothèque en
  pur JavaScript, sans module natif, connue et auditée (famille « noble »). À lire en entier avant de
  l'ajouter, comme tout nouveau paquet. Plus lent sur un vieux téléphone pour le code de secours
  (une à deux secondes, une seule fois).
- Colonnes : une colonne `sealed` (texte `bg1:…`) à côté des colonnes actuelles, puis retrait des
  anciennes une fois tous les téléphones à jour. Bascule voyage par voyage (`trips.sealed_at`),
  jamais tout d'un coup.

## Étapes proposées

1. Paires de clés + table `trip_keys` + clé dans le lien d'invitation (rien n'est encore chiffré).
2. Messages du chat chiffrés (le plus sensible, le plus simple), avec le nouveau signalement.
3. Dépenses, programme, listes, billets, envies.
4. Fichiers (photos, vidéos, billets).
5. Code de secours, puis bascule des anciens voyages.

Chaque étape : tests sur une copie locale de la base, puis accord de la propriétaire avant la base
en ligne.

## Risques à accepter en connaissance de cause

- **Perte définitive** si la personne perd son téléphone ET sa phrase de secours.
- **Assistance impossible** : on ne pourra plus regarder un voyage pour aider quelqu'un.
- Plus de code, donc plus de défauts possibles : un **audit humain externe** de cette partie est
  recommandé avant l'ouverture au public.
- Cela ne protège pas d'un téléphone déverrouillé entre de mauvaises mains (d'où le verrou de
  l'app) ni d'un participant qui recopie ce qu'il voit.

## Avis

À faire, mais **après** le test à deux téléphones et le passage du site sur `bagagang.com`. Commencer
par l'étape 1 et 2 (le chat) donne déjà l'essentiel de la protection pour un risque limité.
