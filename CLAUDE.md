# Escale — app mobile de voyage à plusieurs

@AGENTS.md

Escale organise un voyage à plusieurs : listes (valise, to-do), dépenses partagées, albums photo/vidéo,
partage vers les réseaux sociaux, billets, planning avec rappels, chat de groupe.
iPhone d'abord, Android ensuite, avec le même code. Le propriétaire du projet n'est pas développeur
professionnel : expliquer simplement, écrire les commentaires et les textes d'interface **en français**.

## Stack

- **Expo SDK 58** (React Native 0.88, React 19, TypeScript strict), **Expo Router** (routes dans `src/app/`).
- Testée dans **Expo Go** : n'utiliser QUE des modules inclus dans Expo Go (liste = `node_modules/expo/bundledNativeModules.json`).
  Tout module natif hors de cette liste est interdit tant qu'on n'a pas de « development build ».
- État local : **Zustand** enregistré dans AsyncStorage. Backend prévu : **Supabase** (Postgres + RLS + Realtime + Storage), voir `supabase/schema.sql`.
- Tests : **Jest** (`jest-expo`). Lint : `expo lint`.

### Documentation Expo (les API changent à chaque SDK — ne pas se fier à sa mémoire)

`docs.expo.dev` n'est pas toujours joignable depuis un environnement cloud. Sources fiables, dans l'ordre :
1. Les types installés : `node_modules/<paquet>/build/*.d.ts` (vérité absolue pour la version installée).
2. La doc versionnée sur GitHub : `https://raw.githubusercontent.com/expo/expo/sdk-58/docs/pages/versions/v58.0.0/sdk/<module>.mdx`
   (ex. `sharing.mdx`, `image-picker.mdx`, `video.mdx`, `notifications.mdx`, `filesystem.mdx`) et
   `https://raw.githubusercontent.com/expo/expo/sdk-58/docs/pages/router/...` pour Expo Router.

Pièges connus du SDK 58 : `Stack` vient de `expo-router/stack`, `Tabs` de `expo-router/js-tabs`
(l'export `Tabs` de `expo-router` est déprécié) ; `expo-file-system` s'utilise avec les classes `File`, `Directory`, `Paths` ;
`expo-sharing` ne partage qu'UN fichier à la fois ; pour installer un paquet hors ligne, prendre la version dans
`node_modules/expo/bundledNativeModules.json` puis `npm install paquet@version`.

## Commandes

```bash
npx expo start          # lancer l'app (QR code à scanner avec l'iPhone)
npx expo start --tunnel # si le téléphone et l'ordinateur ne sont pas sur le même Wi-Fi
npm test                # tests unitaires
npm run typecheck       # vérification TypeScript
npm run lint            # lint
npx expo export -p ios  # vérifie que le bundle iOS se construit
```

Avant de déclarer une tâche terminée : `npm run typecheck` et `npm test` doivent passer.

## Architecture

```
src/app/         Routes Expo Router. Fichiers FINS : ils importent un écran depuis src/features et l'exportent.
src/features/    Un dossier par fonctionnalité (écrans, composants, hooks) : home, trip, checklists, expenses,
                 albums, share, chat, planning, tickets, onboarding, settings.
src/domain/      Logique métier PURE (aucun import React/Expo) + types. Tout y est testé (fichiers *.test.ts à côté).
src/data/        Base locale : db.ts (tables + hooks de lecture), session.ts (identité, préférences), ids.ts.
src/services/    Seul endroit qui ÉCRIT dans la base et qui parle aux API du téléphone (fichiers, médias,
                 partage, notifications, haptique). Fonctions async, comme de futurs appels réseau.
src/ui/          Design system : thème clair/sombre, composants réutilisables (dont le badge privé/partagé).
src/i18n/        Textes. `t('section.cle')`, dictionnaires dans src/i18n/fr/<section>.ts.
supabase/        Schéma SQL et règles RLS du futur backend (pas encore branché).
```

Sens des dépendances : `app → features → (ui, services, data, domain)` ; `services → (data, domain)` ; `domain → rien`.

### Règles de la couche données

- Les écrans **lisent** avec `useRows` / `useRow` (`src/data/db.ts`) et `useCurrentUserId` (`src/data/session.ts`).
- Les écrans **n'écrivent jamais** dans la base : ils appellent une fonction de `src/services/*` (toujours `async`).
- Une table = une interface de `src/domain/types.ts` = une future table Postgres. Ne pas ajouter de champ sans mettre à jour `supabase/schema.sql`.
- Montants : entiers en centimes (`amountMinor`). Dates : ISO UTC (`ISODateTime`) ou `YYYY-MM-DD` (`ISODate`).
- Fichiers (photos, vidéos, billets) : chemins **relatifs** via `src/services/files.ts`. Jamais d'URI absolue en base.
- `db.subscribe` / `db.applyRemote` sont les points de branchement du futur temps réel.

## Modèle privé / partagé (principe transversal, à respecter partout)

- Tout élément créé par un utilisateur porte `ownerId`, `visibility` (`'private' | 'group' | 'custom'`) et `sharedWith`.
  **Privé par défaut** (`PRIVATE` dans `src/domain/permissions.ts`). Exceptions partagées d'office : dépenses communes, chat.
- Toute liste affichée est filtrée avec `canView(item, currentUserId, trip)`. Un média hérite de la visibilité de son album (`canViewMedia`).
- Seul le propriétaire change le partage, renomme ou supprime (`canManage`). Voir = pouvoir contribuer (`canContribute`).
- L'état privé/partagé est **toujours visible** : composant `VisibilityBadge` (cadenas / personnes) sur chaque carte et en-tête,
  `VisibilityPicker` pour le modifier.
- Diffusion externe (réseaux sociaux) : passer par `canBroadcastMedia`. Rien n'est publié sans action explicite ;
  un média privé d'un autre participant n'est jamais diffusable.
- Le sélecteur « Je suis… » change `currentUserId` pour tester les vues de chaque participant (participants simulés).

## Conventions

- TypeScript strict, pas de `any` (sauf frontière avec une lib, commentée). Alias `@/` = `src/`, `@/assets/` = `assets/`.
- Composants en fonctions, un composant par fichier, nommage `PascalCase.tsx` ; hooks `useXxx`.
- Styles : `StyleSheet.create` + couleurs/espacements du thème (`useTheme()`). **Aucune couleur en dur** dans les écrans. Clair ET sombre.
- Textes : toujours via `t()` ; jamais de chaîne française en dur dans un composant.
- Accessibilité : `accessibilityLabel` + `accessibilityRole` sur tout élément tactile, zone de toucher ≥ 44 pt.
- API natives (haptique, notifications, caméra, partage…) : toujours via un service, avec `try/catch` et garde `Platform.OS === 'web'`
  pour que l'app démarre aussi dans un navigateur (utile pour les tests automatiques).
- Fonction non disponible sans compte développeur (Wallet, Story Instagram directe…) : bouton présent mais marqué « Bientôt » (`SoonBadge`).
- Animations : Reanimated ; retour haptique via `src/services/haptics.ts`.
- Commits : messages courts en français, à l'impératif (« Ajoute l'écran des dépenses »).
