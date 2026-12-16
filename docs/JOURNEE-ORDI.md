# Journée ordi — la liste pas à pas

À faire dans l'ordre. Chaque partie finit par un **✅ Test** : s'il ne marche pas, on s'arrête là.
**Si ça bloque : une capture d'écran dans la conversation, et on regarde ensemble.**

Durée : environ 1 h pour les parties 0 à 3. Les parties 4, 5 et 6 sont facultatives.

Rappel sécurité : aucune clé ne se colle dans la conversation. Les clés vont seulement dans `.env` (sur l'ordi)
ou dans les « Secrets » de Supabase.

---

## 0. Mettre le code à jour (10 min)

1. Télécharger le fichier `escale.zip` envoyé dans la conversation.
2. Si `C:\App\escale\.env` existe : le **copier sur le Bureau** (il contient vos réglages, il n'est pas dans le zip).
3. Renommer l'ancien dossier `C:\App\escale` en `C:\App\escale-ancien` (on le supprimera plus tard).
4. Décompresser le zip dans `C:\App\` : on obtient un nouveau `C:\App\escale`.
5. Remettre le `.env` du Bureau dans `C:\App\escale\` (sinon, la partie 1 le crée).
6. Ouvrir un terminal dans `C:\App\escale` et taper :
   ```
   npm install
   npx expo start
   ```
7. Scanner le QR code avec l'iPhone (appareil photo → Expo Go).

**✅ Test :** l'app s'ouvre sur l'accueil BagaGang (« Commencer »), puis demande le prénom.
Créer un voyage : 3 étapes (où et quand → qui vient → une première envie).

---

## 1. Supabase : la base en ligne (20 min)

Sur supabase.com, projet « heliospassenger12-art's Project ».

### 1a. La base

- SQL Editor → **New query**.
- **Si des tables existent déjà** (Table Editor en montre, par exemple `trips`) : coller tout le fichier
  `supabase/reinitialiser.sql` → **Run**. Supabase demande une confirmation (« destructive ») : accepter.
  Cela vide la base : normal, rien d'important n'y est encore.
- Nouvelle requête : coller tout `supabase/schema.sql` → **Run**.

**✅ Test :** « Success. No rows returned ». Dans Table Editor : `trips`, `expenses`, `feedback`… apparaissent.

### 1b. L'e-mail avec le code

Authentication → **Emails** (ou « Email Templates »). Faire la même chose dans **« Confirm signup »** ET **« Magic Link »** :

- Sujet : `Votre code BagaGang`
- Texte (tout remplacer par) :
  ```html
  <h2>Votre code BagaGang</h2>
  <p>Recopiez ce code dans l'app :</p>
  <p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
  <p>Vous n'avez rien demandé ? Ignorez simplement cet e-mail.</p>
  ```
- **Save**.

### 1c. Les deux réglages pour l'app

- Bouton **Connect** en haut (ou Project Settings → API Keys).
- Copier l'**adresse du projet** (`https://….supabase.co`) et la clé **publishable** (commence par `sb_publishable_`).
  Jamais la clé « secret », jamais le mot de passe de la base.
- Dans `C:\App\escale` : copier `.env.example` en `.env` (s'il n'existe pas), l'ouvrir avec le Bloc-notes et remplir :
  ```
  EXPO_PUBLIC_SUPABASE_URL=https://….supabase.co
  EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_…
  ```
- Enregistrer. Dans le terminal : `Ctrl + C`, puis `npx expo start -c` (le `-c` relit le `.env`).

**✅ Test :** dans l'app, Réglages → Compte → votre e-mail → un code à 6 chiffres arrive → le taper → connecté.

> Si l'e-mail n'arrive pas : regarder les spams. L'envoi gratuit de Supabase est limité à **quelques e-mails par
> heure**, et seulement vers les adresses des **membres de l'équipe Supabase**. Pour un ami : partie 3.

---

## 2. Version web pour les amis (15 min)

Elle permet à un ami de rejoindre le voyage depuis son navigateur, sans rien installer.

1. Installer **GitHub Desktop** et se connecter à son compte GitHub.
2. File → **Add local repository** → choisir `C:\App\escale`.
3. **Publish repository** : nom `bagagang`, **décocher « Keep this code private »**
   (GitHub Pages gratuit demande un dépôt public ; le `.env` n'est jamais envoyé).
4. Sur github.com, dans le dépôt :
   - Settings → **Pages** → Source : **GitHub Actions**.
   - Settings → **Secrets and variables → Actions** → onglet **Variables** → ajouter
     `EXPO_PUBLIC_SUPABASE_URL` et `EXPO_PUBLIC_SUPABASE_KEY` (les mêmes valeurs que dans `.env`).
   - Onglet **Actions** → « Version web » → **Run workflow** (il se relance aussi à chaque envoi).
5. Ajouter dans `.env` (remplacer `votre-compte`) :
   ```
   EXPO_PUBLIC_WEB_URL=https://votre-compte.github.io/bagagang
   ```
   puis relancer `npx expo start -c`.

**✅ Test :** `https://votre-compte.github.io/bagagang` s'ouvre sur l'accueil BagaGang, et
`…/bagagang/confidentialite.html` montre la politique de confidentialité (le lien à donner à Apple plus tard).

---

## 3. Test à deux (15 min)

1. Inviter l'ami dans l'équipe Supabase (Organization « Bagagang » → **Team** → Invite) : sinon il ne recevra pas
   son code (limite de l'envoi gratuit, voir 1c).
2. Sur l'iPhone : créer un voyage → « Qui vient ? » → **Créer le lien** → l'envoyer à l'ami.
3. L'ami ouvre le lien, se connecte avec son e-mail et son code, rejoint le voyage.
4. Ajouter une dépense commune sur l'iPhone.

**✅ Test :** l'ami voit la dépense en quelques secondes ; sa réponse dans le chat arrive sur l'iPhone.
Une envie **privée** de l'un n'apparaît PAS chez l'autre.

---

## 4. Facultatif — « Affiner avec l'IA » (10 min, payant à l'usage)

1. console.anthropic.com → créer une clé API. **Billing → Limits** : fixer une limite mensuelle (ex. 5 €).
2. Supabase → Edge Functions → **Deploy a new function** → **Via Editor** → nom `organiser` →
   coller tout `supabase/functions/organiser/index.ts` → **Deploy**.
3. Edge Functions → **Secrets** → ajouter `ANTHROPIC_API_KEY` = la clé.
   (Facultatif : `AI_MODEL` = `claude-haiku-5-5`, moins fin mais beaucoup moins cher.)

**✅ Test :** voyage en ligne → Envies → Organiser → **Affiner avec l'IA** → les envies reçoivent une durée et un moment.

## 5. Facultatif — événements locaux Ticketmaster (10 min, gratuit)

1. developer.ticketmaster.com → compte gratuit → **My Apps** → copier la **Consumer Key**.
2. Supabase → Edge Functions → Deploy a new function → Via Editor → nom `evenements` →
   coller tout `supabase/functions/evenements/index.ts` → **Deploy**.
3. Secrets → ajouter `TICKETMASTER_API_KEY` = la Consumer Key.

**✅ Test :** voyage en ligne dans une grande ville → Organiser → **Événements** → des concerts ou matchs avec
« Source : Ticketmaster » ; « Voir » ouvre la page officielle.

## 6. Facultatif — les 31 aéroports sans infos officielles

Pour chacun : ouvrir sur le site officiel de l'aéroport la page « Accès / Transports / Parking », tout sélectionner
(`Ctrl + A`), copier, coller dans la conversation en disant de quel aéroport il s'agit. Je vérifie mot pour mot.

Paris-CDG, Paris-Orly, Nantes, Bruxelles, Ajaccio, Bastia, Rome Fiumicino, Lisbonne, Amsterdam-Schiphol,
Copenhague, Riga, Vilnius, Varsovie-Chopin, Bratislava, Zagreb, Belgrade, Skopje, Pristina, Sofia, Chișinău,
Athènes, Stuttgart, Édimbourg, Birmingham, Milan-Malpensa, Milan-Linate, Venise, Porto, Faro, Split, Dubrovnik.

---

## À vérifier sur l'iPhone en passant

Ce que les tests automatiques ne voient pas : vibrations, notifications, appareil photo, photothèque, feuille de
partage, clavier qui cache un champ, carte, position, contacts, SMS, PDF, FaceTime/WhatsApp/CapCut.
Noter ce qui cloche (une capture suffit).
