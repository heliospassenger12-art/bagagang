/** « Donner mon avis » (testeurs). */
export const feedback = {
  title: 'Mon avis',
  entry: 'Donner mon avis',
  entryA11y: 'Donner mon avis sur BagaGang, de façon anonyme',
  question: 'Ça vous plaît ?',
  reportTitle: 'Qu’est-ce qui est faux ?',
  about: 'À propos : {about}',
  moods: {
    good: 'J’adore',
    ok: 'Bof',
    bad: 'Pas du tout',
  },
  messageLabel: 'Votre message',
  messagePlaceholder: 'Une idée, un bug, ce qui manque…',
  anonymous: 'Anonyme : ni nom ni e-mail.',
  send: 'Envoyer',
  sent: 'Merci, c’est envoyé !',
  queued: 'Merci ! Envoi dès le retour du réseau.',
  empty: 'Écrivez quelques mots.',
} as const;
