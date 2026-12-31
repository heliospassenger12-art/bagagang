# Les véhicules en 3D (« Qui est en route ? » et le radar)

Cinq véhicules : avion, train, autocar, voiture, bateau. Le moteur de la Terre les charge depuis `public/earth/vehicles/`
(un `.bin` pour la forme, un `.webp` pour la peinture ; environ 1 Mo en tout), seulement quand l'un d'eux doit s'afficher.

## Comment ils sont faits

1. **L'image de départ** : une illustration par véhicule, aux couleurs de BagaGang, faite avec Higgsfield.
2. **La forme brute** : cette image donnée à Higgsfield (Meshy T2.5, « low poly »), qui rend un modèle `.glb`.
3. **La mise au propre** : `fabriquer.cjs` repeint chaque point avec nos seules couleurs, réduit le nombre de triangles, calcule
   l'ombre des creux et range le tout dans un format compact (« BGV1 », lu par `src/earth/travellers/models.ts`).

Les modèles bruts (2 à 3 Mo chacun) ne sont pas dans le dépôt : ils se retrouvent dans l'historique Higgsfield.

| Véhicule | Fichier attendu | Image | Modèle 3D |
|---|---|---|---|
| Avion (`plane`) | `avion-a.glb` | `67c915b5-bd55-4ec7-849e-544b6aa46ad9` | `a095649c-7d1e-417e-a291-e6adce6ed31e` |
| Train (`train`) | `train-a.glb` | `d14a4656-fac2-45fa-a495-f7daef014fdb` | `4e9e115b-06ef-4658-88fe-c1dfb6e27d8f` |
| Autocar (`coach`) | `car-a.glb` | `296dbae1-31ec-4710-859f-e9cf6a41fe19` | `86ac8829-d2ab-4c82-88b1-7401d6a06165` |
| Voiture (`car`) | `voiture-a.glb` | `3408e20e-4ca1-4040-ba75-9052313716c4` | `61ca9455-6d7f-4d00-ac0d-2830c3080631` |
| Bateau (`boat`) | `bateau-a.glb` | `b24d12ed-8d34-4245-b6d0-6e9211d66da6` | `8aab9e40-ec25-40c2-ac06-712bdde7d5ac` |

## Refaire un véhicule

```bash
cd docs/vehicules
npm install                                                   # une fois ; ces outils ne vont pas dans l'app
node fabriquer.cjs <dossier des .glb> ../../public/earth/vehicles plane
node portraits.cjs plane                                      # les images de la carte « En route » (jour et nuit)
```

Puis relancer l'app et REGARDER le véhicule de jour, de nuit et de tout près.

Le portrait du train est de PROFIL pur (`eye [0, 1, 0]`) : ses roues sont sur une seule ligne, que `SkyScene` pose sur le rail (`sceneBox.ts`). Le refaire
de trois quarts le décollerait des rails.

## « BagaGang » sur les flancs

Le nom n'est PAS dans les modèles : la vue « À bord » (`src/earth/cinema/`), la carte et les portraits l'écrivent eux-mêmes, des deux
côtés, toujours dans le bon sens. Jamais sur le radar : ce sont les vrais trains et avions de compagnies. Tout est dans `src/earth/cinema/nameplate.ts` :

- **changer la police** : poser le fichier dans `public/earth/fonts/`, puis corriger `FONT` (fichier et graisse) ;
- **changer la place, la taille ou la finition** (`light` : lettres pour fond clair ; `dark` : pour fond Lagon ; `sticker` : bordées de clair) : `PLATES`, une
  ligne par véhicule (avant, hauteur, largeur, hauteur de la plaque ; la longueur du véhicule vaut 1).

Les couleurs des lettres viennent de `src/ui/brand.ts`. Ensuite : `npm run earth`, regarder les deux flancs de chaque véhicule,
puis `node portraits.cjs`, et committer `public/earth/`, `assets/earth/` et `assets/images/vehicles/`. Aucun modèle à refaire.

## Règles

- Ce sont des **dessins** : ni la vraie livrée d'une compagnie, ni son logo. « BagaGang » est le nom de l'app.
- Trois couleurs ont un rôle : la vitre (`glass`), le phare (`lamp`) et le feu arrière (`tail`) s'allument la nuit. Ne pas les
  employer ailleurs.
- Un véhicule regarde vers l'avant (`f`), sa longueur vaut 1, le sol est à zéro.
