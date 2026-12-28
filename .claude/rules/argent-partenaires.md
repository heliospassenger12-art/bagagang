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
  - "src/services/payments.ts"
  - "src/services/expenses.ts"
  - "src/services/booking.ts"
  - "src/data/partners/**"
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
- Remboursements PayPal / Wero (`src/domain/payments.ts`, `src/services/payments.ts`, `src/features/payments/`) :
  BagaGang ne touche JAMAIS à l'argent et n'appelle aucune API de paiement (ni compte, ni clé). L'app ouvre un lien
  PayPal.Me avec le montant (`paypal.me/<identifiant>/12.50EUR`, rien sur le payeur dans le lien) ou donne le numéro et le
  montant à coller dans Wero (euros seulement) ; le payeur confirme lui-même dans PayPal ou sa banque, puis « C'est
  payé » appelle `recordSettlement`. Seul celui qui DOIT l'argent voit « Rembourser » (`forbidden` sinon).
  `User.paypalMe` suit les règles de `User.phone` : vu des seuls compagnons de voyage, réglé par soi ou pour un
  voyageur simulé (`setUserPaypalMe`). Tests : `src/services/payments.test.ts`.

  « Dépenses » (`MyTab`) : UNE carte colorée dit où j'en suis et avec qui le régler, trois chiffres, le calcul rangé sous
  « Voir le détail », puis la liste ; une catégorie garde partout sa couleur (`CategoryBubble`). Vide : quatre catégories
  à toucher (`ExpensesEmpty`, `/expense/new?category=`). « Groupe » : visages et « Inviter » sous le titre (`GroupBar`) ;
  vide, trois phrases qui remplissent le champ SANS rien envoyer (`ChatEmpty`). La coupure de réseau simulée est dans
  Réglages › Démonstration (`OfflineDemoSetting`).
