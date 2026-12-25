/** Tous les tests de `engine.test.ts`, une deuxième fois, avec des voyages chiffrés de bout en bout. */
(globalThis as { sealedSync?: boolean }).sealedSync = true;
// eslint-disable-next-line @typescript-eslint/no-require-imports -- le réglage ci-dessus doit passer avant
require('./engine.test');
