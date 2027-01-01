---
paths:
  - "src/features/expenses/**"
  - "src/features/payments/**"
  - "src/features/partners/**"
  - "src/features/chat/**"
  - "src/domain/partners.ts"
  - "src/domain/payments.ts"
  - "src/domain/balances.ts"
  - "src/domain/expense*"
  - "src/domain/splits.ts"
  - "src/domain/plannedGuests.ts"
  - "src/services/payments.ts"
  - "src/services/expenses.ts"
  - "src/services/booking.ts"
  - "src/data/partners/**"
  - "src/data/searchSites.ts"
  - "docs/legal/**"
---

# Dépenses, remboursements, partenaires et réservations, onglet Groupe

- Partenaires et réservations (`src/domain/partners.ts`, `src/data/partners/`) : tout reste GRATUIT pour l'utilisateur.
  Un lien n'est « partenaire » que si un programme est signé (`tracking` renseigné) ; sinon lien neutre, sans mention.
  Un partenariat ne change JAMAIS le classement (`rankPlaces` ne connaît pas les partenaires) ni les étoiles ; un lieu
  partenaire n'apparaît que dans UN encart séparé (`featuredPartnerPlace`), s'il est déjà parmi les suggestions et plaît
  au groupe. Toute rémunération est signalée JUSTE À CÔTÉ par `PartnerMention` ; la page `/suggestions` explique le
  classement (art. L111-7 du Code de la consommation). Aucune donnée personnelle dans un lien de réservation. Listes
  livrées VIDES : n'y ajouter un partenaire qu'à la demande du propriétaire, contrat signé. Voir `docs/legal/`.
- **Fiche d'un restaurant** (31/12, demande du propriétaire) : « Réserver une table » reste, et JUSTE DESSOUS le menu ou le site (`PlaceLinkButtons`, fiche
  `explorer.md`). Ailleurs, le site passe avant la billetterie. Une boutique de station n'a rien à réserver (`bookingCategoryFor`). Ces liens sont
  neutres : ni suivi, ni mention « Partenaire ».
- « Chercher un billet », « Chercher un logement » (30/12, `src/data/searchSites.ts`, `SearchSites`, étapes du fil encore vides) : la page d'accueil de sites connus,
  par genre puis par ordre alphabétique, selon le pays (pas de train pour New York). Rien du voyage dans l'adresse (ni ville, ni dates, ni nom), aucun prix
  recopié. C'est la seule aide à la réservation : BagaGang range, il ne vend pas.
- Remboursements PayPal / Wero (`src/domain/payments.ts`, `src/services/payments.ts`, `src/features/payments/`) :
  BagaGang ne touche JAMAIS à l'argent et n'appelle aucune API de paiement (ni compte, ni clé). L'app ouvre un lien
  PayPal.Me avec le montant (`paypal.me/<identifiant>/12.50EUR`, rien sur le payeur dans le lien) ou donne le numéro et le
  montant à coller dans Wero (euros seulement) ; le payeur confirme lui-même dans PayPal ou sa banque, puis « C'est
  payé » appelle `recordSettlement`. Seul celui qui DOIT l'argent voit « Rembourser » (`forbidden` sinon).
  Le montant est déjà rempli avec tout ce qui est dû et se change (`RepaidAmountField`, `readRepaidAmount`) : une
  partie, ou un compte rond ; le même montant part dans PayPal, Wero et les comptes. Pour un autre, ou un ami sans
  l'app : `SettleSheet` (« C'est remboursé ? »), sans PayPal ni Wero.
  `User.paypalMe` suit les règles de `User.phone` : vu des seuls compagnons de voyage, réglé par soi ou pour un
  voyageur simulé (`setUserPaypalMe`). Tests : `src/services/payments.test.ts`.

  « Dépenses » (`MyTab`) : UNE carte colorée dit où j'en suis et avec qui le régler, trois chiffres, le calcul rangé sous
  « Voir le détail », puis la liste ; une catégorie garde partout sa couleur (`CategoryBubble`). Vide : quatre catégories
  à toucher (`ExpensesEmpty`, `/expense/new?category=`). Le bouton orange s'écarte pendant qu'on descend et revient en
  remontant ou tout en bas ; à sa place, la liste s'efface sous lui (`useFabAside`) : ni montant ni bouton à moitié caché. « Groupe » : visages et « Inviter » sous le titre (`GroupBar`) ;
  vide, trois phrases qui remplissent le champ SANS rien envoyer (`ChatEmpty`). La coupure de réseau simulée est dans
  Réglages › Démonstration (`WorkshopSettings`, en développement seulement).

- **Une seule vérité** (30/12/2026) : à l'écran, le solde et les virements conseillés (`simplifyDebts`, le moins possible),
  JAMAIS de comptes deux à deux (« Camille me doit 5 €, je dois 8 € à Thomas ») : ils donnent d'autres montants et font
  croire qu'on doit encore. « Mon calcul » : payé − part + remboursé − reçu = solde ; « Chacun » écrit aussi les
  remboursements (`MemberStats.settlements…`). Mes virements d'abord, « Entre les autres » ensuite (`mineFirst`) ; qui
  paie et qui reçoit chacun sur sa ligne (`TransferNames`).
- **Un ami sans l'app** (`src/domain/expensePeople.ts`, `useExpenseContext`) : une personne prévue du voyage peut avoir payé
  et avoir une part ; son identifiant de personne prévue tient lieu de compte dans `paidBy` et `shares`. Comptée d'office
  dans une nouvelle dépense (l'écran écrit alors le nombre : « Entre 5 personnes »). La dépense garde son prénom
  (`Expense.guests`). AUCUN changement de la base : ces champs ne voyagent que chiffrés (`SEALED_ONLY`, fiche
  `securite-synchro.md`) ; refusé dans un voyage en ligne en clair (`canCountGuests`). Les écrans ajoutent ces amis à
  `usersById` et `people`, jamais à `trip.memberIds`. Une app plus ancienne montre « ? » avec des totaux justes.
  Citée dans les comptes, la personne ne se retire plus de la liste (`invalid`). Elle rejoint le voyage et dit « C'est
  moi » : ses comptes passent au sien (`takeMyGuestPlaces`, rejoué après chaque synchro pour une dépense arrivée en
  retard) ; elle a rejoint sans le dire : « Chacun », sa carte, « … a rejoint le voyage ? » (`giveGuestExpenses`).
- **La dépense d'un autre** : tout participant peut corriger ou supprimer une dépense commune, mais on le sait. Modifiée :
  `editedBy` / `editedAt`, écrits par `updateExpense` seulement si quelque chose a changé, lus dans la fiche (« Modifiée
  par Léa, hier à 18:05 ») et dans « Quoi de neuf ». Supprimée : la question nomme la dépense, son montant et son auteur,
  puis un message de celui qui supprime le dit dans la discussion (`removeExpense`) ; la base ne garde pas l'auteur d'une
  suppression. Rien de tout cela pour ses propres dépenses.
- **Formulaire** : « Montants » : la dernière case vide se remplit avec ce qui reste (`completeAmounts`) ; « Répartir le reste
  également » pour plusieurs cases, ou en plus de ce qui est noté (`spreadRemainder`). Catégorie : rien de choisi
  d'avance, devinée d'après le titre (`guessExpenseCategory`), « Autre » sinon ; jamais bloquante.
- **Adultes déclarés mais sans prénom** (1/01/2027, `accountPeople.ts`, `MissingPeople`) : cinq personnes dans « Qui vient ? », une seule dans les comptes, c'était une
  part fausse. Les dépenses demandent leurs prénoms (personnes prévues) ; si j'étais seul, mes dépenses communes à parts égales sont repartagées. Après le voyage,
  « À faire maintenant » dit d'abord qu'il reste un remboursement (`nextTripStep`, `owing`).
