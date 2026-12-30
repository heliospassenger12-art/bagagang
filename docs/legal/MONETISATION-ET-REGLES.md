# Gagner de l'argent avec BagaGang, dans les règles

> Ce guide explique simplement ce qu'il faut faire pour que tout soit légal. Ce n'est **pas** un avis
> juridique ou comptable : avant de toucher le premier euro, faites relire ce dossier par un professionnel
> (voir « Qui peut vous aider gratuitement », en bas). Chiffres vérifiés en décembre 2026 : ils changent,
> revérifiez-les sur les sites officiels au moment de vous lancer.

## 1. Le principe

- **Tout est gratuit pour les utilisateurs**, pour toujours : aucune fonction payante, aucune commission sur
  l'argent entre amis, aucune publicité intrusive, aucune donnée vendue.
- BagaGang gagne de l'argent de **deux façons**, payées par des entreprises :
  1. **L'affiliation** : quand un groupe réserve une activité, une table, un train… par un lien partenaire,
     le site de réservation verse une commission. **Le prix payé par l'utilisateur ne change pas.**
  2. **Les lieux partenaires** : un restaurant ou une activité paie pour être **mis en avant** dans un encart
     séparé, toujours marqué « Partenaire ».
- Ce qui est déjà prêt dans l'app :
  - bouton « Billets et réservation » / « Réserver une table » sur la fiche des lieux (recherche neutre
    tant qu'aucun partenaire n'est signé, avec la phrase « BagaGang ne touche rien sur ce lien ») ;
  - « Chercher un billet » et « Chercher un logement » (étapes du voyage) : des sites connus, rangés par genre puis par ordre
    alphabétique, sans suivi ni ville ni dates dans le lien ;
  - mention « Partenaire » automatique à côté de tout lien rémunéré et de tout lieu mis en avant ;
  - page « Suggestions et partenaires » (depuis Découvrir, chaque mention « Partenaire » et les Réglages) ;
  - liste des partenaires dans `src/data/partners/index.ts`, **livrée vide** ; des tests empêchent qu'un
    lien rémunéré arrive dans l'app par erreur.

## 2. Ce que la loi demande, et comment l'app le respecte

| Règle | Ce qu'elle dit | Dans BagaGang |
| --- | --- | --- |
| Transparence des classements (art. L111-7 du Code de la consommation) | Une app qui classe des offres de tiers doit expliquer ses critères de classement dans une rubrique facile d'accès, et signaler **à côté de l'offre** tout lien commercial ou paiement qui influence ce classement. Amende possible jusqu'à 75 000 € (personne) / 375 000 € (société). | Page « Suggestions et partenaires » ; critères fixes ; un partenaire ne change **jamais** le classement (testé) ; l'encart payant est séparé et marqué « Partenaire ». |
| Publicité identifiable (loi pour la confiance dans l'économie numérique, art. 20) | Une publicité doit être reconnaissable comme telle et dire pour qui elle est faite. | Mention « Partenaire » + nom de l'entreprise + phrase qui explique la rémunération. |
| Pratiques commerciales trompeuses | Interdit de faire croire qu'un avis ou une note est indépendant s'il est payé. | Les étoiles sont un choix de la rédaction, ne s'achètent pas, et c'est écrit dans l'app. |
| Données personnelles (RGPD) | Collecter le minimum, l'expliquer, ne rien vendre sans accord. | Aucun nom, numéro ou position dans les liens de réservation ; rien ne part avant un toucher ; politique de confidentialité (modèle fourni). |
| Règles d'Apple et de Google | Publicité et liens commerciaux signalés ; politique de confidentialité obligatoire pour publier. | Fiche « Confidentialité » de l'App Store à remplir avec le modèle. |

## 3. Les étapes, dans l'ordre

> Relu le 29/12/2026 : l'article 293 B du CGI cité plus bas change de place au 1er janvier 2027. Vérifier l'article en vigueur avant
> d'écrire une facture.

1. **Créer la micro-entreprise** (gratuit, sur le guichet unique de l'INPI : formalites.entreprises.gouv.fr).
   - Activité à déclarer : à faire confirmer, mais l'apport d'affaires / l'affiliation relève en général des
     **prestations de services commerciales (BIC)**.
   - Plafond de chiffre d'affaires du régime micro pour les services : **83 600 €** par an (2026 à 2028).
   - **TVA** : pas de TVA à facturer tant que le chiffre d'affaires reste sous **37 500 €** (seuil de base,
     services), avec une tolérance jusqu'à 41 250 €. Sur les factures : « TVA non applicable, art. 293 B du CGI ».
   - Cotisations sociales : un pourcentage du chiffre d'affaires (environ 21 % pour ce type d'activité en
     2026), déclaré chaque mois ou trimestre sur autoentrepreneur.urssaf.fr. Pas de chiffre d'affaires = rien à payer.
   - Ouvrir un compte bancaire dédié (obligatoire au-delà de 10 000 € de chiffre d'affaires deux années de suite ;
     conseillé dès le début).
2. **Compléter les documents** du dossier `docs/legal/` (mentions légales, confidentialité, conditions
   d'utilisation) avec votre nom, votre adresse ou domiciliation, votre SIRET, et les publier sur une page web
   (obligatoire pour l'App Store).
3. **S'inscrire aux programmes d'affiliation** (activités, restaurants, trains, eSIM…). Lire leurs conditions :
   certains interdisent par exemple d'acheter des mots-clés à leur nom. Une fois l'identifiant reçu, me le donner :
   je l'ajoute dans `src/data/partners/index.ts` et la mention « Partenaire » apparaît toute seule.
4. **Lieux partenaires** : contrat écrit (modèle `CONTRAT-PARTENAIRE-LIEU.md`), facture, durée définie. Je
   l'ajoute ensuite dans la liste des lieux partenaires.
5. **Tenir un livre des recettes** (obligatoire en micro-entreprise) : date, client, montant, mode de paiement.
   Les plateformes d'affiliation fournissent des relevés : les garder.
6. **Déclarer** son chiffre d'affaires à l'URSSAF à chaque échéance, et sur la déclaration de revenus annuelle.

## 4. Ce qu'on s'interdit (même si c'est tentant)

- Faire payer une fonction de l'app, ou prendre une commission sur les remboursements entre amis.
- Classer un lieu plus haut parce qu'il paie, lui donner des étoiles, ou cacher la mention « Partenaire ».
- Vendre ou transmettre des données des utilisateurs à un partenaire.
- Mettre en avant un partenaire qui ne correspond pas aux goûts du groupe ou qui est hors du rayon choisi
  (l'app le refuse d'elle-même).
- Inventer des avis, des notes ou des « places presque épuisées ».

## 5. Plus tard

- **Souvenirs imprimés** (cartes postales envoyées par la poste, livre photo) : c'est de la **vente de biens**
  (autres plafonds : 203 100 € pour le régime micro, 85 000 € pour la franchise de TVA), avec les règles de la vente
  à distance (droit de rétractation adapté aux produits personnalisés, conditions générales de vente). À préparer
  avec un professionnel le moment venu.
- Quand les partenaires viendront du serveur (Supabase), garder un historique des contrats et des dates.

## 6. Les photographes partenaires

Aujourd'hui, toutes les photos viennent de Wikimedia Commons (gratuites, auteur cité). Un photographe, ou un
office de tourisme, peut **prêter** de plus belles photos pour les destinations. Ce n'est pas une recette :
c'est un échange (ses photos contre son nom et son lien), ou un achat de licence.

- **Toujours un écrit signé** avant d'utiliser une photo : modèle `CONTRAT-PHOTOGRAPHE.md` (quelles photos,
  quels usages, quelles dates, gratuit ou payé). Un simple « oui » par message ne suffit pas.
- **Le nom du photographe est affiché** sur la photo (« Photo : … · photographe partenaire ») et dans la page
  « Suggestions et partenaires », avec son lien. Une photo ne change jamais le classement d'un lieu.
- **Jamais dans le code.** Le code de BagaGang est public sur GitHub : un fichier qu'on y dépose devient
  téléchargeable par tous, pour toujours. Les photos sous licence sont déposées dans l'espace de fichiers de
  l'app (Supabase), dans un dossier en lecture seule, créé le jour de la première licence.
- **À la fin de la licence**, l'app cesse d'elle-même de montrer la photo et revient à la photo libre.
- **À demander au photographe** : fichiers JPEG, 2 400 pixels pour le grand côté, **en hauteur de préférence**
  (les cartes sont en plein écran sur téléphone), sans signature incrustée ; le lieu et une légende par photo ;
  son accord écrit pour les personnes reconnaissables. Attention aux bâtiments récents et aux œuvres d'art
  photographiés de près : en France, la « liberté de panorama » ne couvre pas un usage commercial.
- **Par qui commencer** : les offices de tourisme (ils ont des photos libres de droits pour faire connaître
  leur destination), puis des photographes locaux. Les professionnels refusent souvent le « gratuit contre
  visibilité » : prévoir un petit forfait dès qu'il y a un budget.
- Liste dans `src/data/partners/index.ts` (`PARTNER_PHOTOS`), **livrée vide** ; un test empêche qu'une photo
  y arrive par erreur.

## 7. Qui peut vous aider gratuitement

- **La CCI** ou la **CMA** de votre département : rendez-vous gratuits pour créer une micro-entreprise.
- **Les permanences gratuites d'avocats** (mairies, maisons de la justice et du droit) pour faire relire les
  documents.
- **Un expert-comptable** : souvent un premier rendez-vous offert ; utile dès que les commissions augmentent.
- Sites officiels : service-public.gouv.fr (fiche « Franchise en base de TVA »), urssaf.fr, impots.gouv.fr,
  economie.gouv.fr/dgccrf (obligations des plateformes), cnil.fr (RGPD).
