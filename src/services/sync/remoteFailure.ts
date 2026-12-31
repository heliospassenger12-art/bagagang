/** Échec d'un appel au serveur, avec le code Postgres ou HTTP quand il existe (ni l'un ni l'autre : pas de réseau). */
export class RemoteFailure extends Error {
  code: string | null;
  status: number | null;

  constructor(message: string, code: string | null = null, status: number | null = null) {
    super(message);
    this.name = 'RemoteFailure';
    this.code = code;
    this.status = status;
  }
}

/** Code HTTP d'une erreur du stockage, quand il est connu. */
export function statusOf(error: unknown): number | null {
  const status = (error as { statusCode?: unknown; status?: unknown }).statusCode ?? (error as { status?: unknown }).status;
  const value = Number(status);
  return Number.isFinite(value) && value > 0 ? value : null;
}
