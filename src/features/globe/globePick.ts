/**
 * Choisir sa destination sur le globe : la question « Où et quand ? » reste ouverte dessous, avec ce qui y est déjà rempli,
 * et reçoit l'endroit choisi.
 */
type Receiver = (destination: string) => void;

let receiver: Receiver | null = null;

/** La question ouverte écoute ; la fonction rendue arrête l'écoute. */
export function listenForPick(next: Receiver): () => void {
  receiver = next;
  return () => {
    if (receiver === next) receiver = null;
  };
}

/** `false` : personne n'attend (page du globe rechargée, par exemple). */
export function givePick(destination: string): boolean {
  if (!receiver) return false;
  receiver(destination);
  return true;
}
