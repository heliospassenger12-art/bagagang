# Skills Claude Code installés dans ce projet

Ces skills sont des **copies figées** rangées dans `.claude/skills/`. Claude Code les charge tout seul
quand le projet est ouvert. Ce sont uniquement des fichiers de documentation (`.md`) : aucun script,
aucun « hook », aucune permission pré-accordée.

## Règles suivies avant d'installer

1. Chaque fichier copié a été lu en entier (audit du 13 décembre 2026 ; du 26 décembre pour Trail of Bits).
2. Seuls les fichiers texte `.md` et la licence ont été copiés. Exclus : images, fichiers `agents/openai.yaml`
   (réglages pour un autre outil), scripts.
3. Contrôle automatique après copie : aucun lien symbolique, aucun caractère invisible, aucun bloc encodé,
   aucun `curl | sh`, `rm -rf`, `sudo`, ni clé `allowed-tools` / `hooks`.
4. Dans les skills Expo, le paragraphe « Submitting Feedback » (proposition d'envoyer un rapport à Expo avec des
   détails du projet) a été retiré : rien ne sort du projet.

En cas de contradiction, **`CLAUDE.md` l'emporte** sur un skill (ex. : le projet utilise Reanimated 4 et AsyncStorage).

## Provenance

| Skill | Dépôt d'origine | Version (commit) | Licence |
| --- | --- | --- | --- |
| expo-router | github.com/expo/skills | 6ec5639dbb | MIT |
| expo-native-ui | github.com/expo/skills | 6ec5639dbb | MIT |
| expo-design-system | github.com/expo/skills | 6ec5639dbb | MIT |
| expo-animation | github.com/expo/skills | 6ec5639dbb | MIT |
| expo-data-fetching | github.com/expo/skills | 6ec5639dbb | MIT |
| react-native-best-practices | github.com/callstackincubator/agent-skills | 59e9d17446 | MIT |
| react-native-testing | github.com/callstack/react-native-testing-library | e2d987e3a7 | MIT |
| supabase-postgres-best-practices | github.com/supabase/agent-skills | c9be0e931b | MIT |
| choreograph (ajouté le 15 décembre 2026) | github.com/emilkowalski/skills | 8660acef23 | MIT |
| supabase-rls-policies | github.com/github/awesome-copilot | 661f6a79af | MIT |
| gdpr-compliant | github.com/github/awesome-copilot | 661f6a79af | MIT |
| expo-security-permissions | github.com/itsoltech/agents | d1832b5b35 | MIT |
| fp-check (ajouté le 26 décembre 2026) | github.com/trailofbits/skills | c8b882174a | CC BY-SA 4.0 |
| sharp-edges (ajouté le 26 décembre 2026) | github.com/trailofbits/skills | c8b882174a | CC BY-SA 4.0 |

Les deux skills de Trail of Bits sont raccourcis : agents, déclencheurs automatiques (`hooks.json` de `fp-check`, qui se serait
lancé à la fin de chaque réponse), `allowed-tools` et guides des autres langages retirés.

Plugins officiels Anthropic activés dans `.claude/settings.json` (Claude Code propose de les installer à
l'ouverture du projet) : `feature-dev` et `pr-review-toolkit` (marketplace `claude-plugins-official`).

## Mettre à jour un skill

Ne pas utiliser `npx skills add` (copie tout le dépôt sans contrôle). Télécharger la nouvelle version à part,
relire les fichiers, puis remplacer le dossier du skill. Les skills volontairement **non installés** et la raison
sont listés dans le `README.md` du projet.

## Assistants (sous-agents)

`.claude/agents/haiku-collecte.md` et `sonnet-verif.md` (28 décembre 2026) : textes du guide « graph » de damyx.ai, donné par le propriétaire et lu en
entier. Lecture seule (fichiers et web), aucune commande, aucune écriture. Ajouté par nous : jamais de `.env` ni de clé, rien de personnel dans une
recherche. Pour annuler : supprimer ces deux fichiers et la partie « Qui fait quoi » de `CLAUDE.md`.

## L'équipe du business plan

`.claude/agents/equipe-*.md` et `.claude/skills/equipe/` (29 décembre 2026) : écrits pour ce projet, à la demande du propriétaire. Sept rôles (livre,
partenaires, société, boutique, communication, voyageurs, contrôle), des règles communes (`REGLES.md`) et la réunion d'équipe (`/equipe`). Seul
`equipe-communication` peut écrire des fichiers et lancer des commandes, dans le dossier temporaire, pour fabriquer les vidéos ; les autres lisent. Aucun
ne crée de compte, ne signe, ne paie, ne publie ni ne contacte quelqu'un. Ce dépôt étant public, la stratégie et les chiffres n'y sont pas : ils sont dans
les documents privés du propriétaire. Pour annuler : supprimer ces fichiers et la ligne « Business plan » de `CLAUDE.md`.
