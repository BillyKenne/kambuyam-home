# Kambuyam Home

Plateforme de location et de vente immobilière dans tout le Cameroun (Douala, Yaoundé, Kribi, Bafoussam…), « l'Airbnb camerounais ».
Le site est en HTML/CSS/JavaScript simple, hébergé sur **GitHub Pages** (Netlify est bloqué par Orange Cameroun). Le DNS du domaine reste géré chez Netlify. Les données (comptes, annonces, photos, réservations) sont dans **Supabase**.

## Ce que fait le site

- **Visiteurs** : recherche par ville, dates (seuls les logements libres s'affichent), voyageurs, catégorie, filtres avancés, notes des voyageurs, favoris, partage WhatsApp, signalement d'annonce.
- **Clients** : inscription (acceptation des CGU, mot de passe solide), réservation en 3 étapes avec paiement Orange Money / MTN MoMo, demandes de visite, annulation avec montant remboursé affiché, avis après le séjour, réclamations.
- **Propriétaires** : publication avec photos, demandes déjà payées à confirmer ou refuser (avec motif), revenus « à recevoir » et « déjà reçus », numéro mobile money de versement, réponse aux réclamations qui les concernent.
- **Réclamations** : dépôt avec catégorie, réservation liée et photos ; suivi en 3 étapes (reçue, en cours, résolue) ; échanges avec l'équipe et l'autre partie ; notes internes et décision côté admin.
- **Administrateur** : validation des annonces (refus avec motif), réclamations par priorité (alerte au-delà de 24 h), finances (encaissé, commissions, à reverser, à rembourser), export Excel des réservations, suspension de comptes, modération des avis, messages du formulaire de contact, réglages (WhatsApp, commission, délai d'annulation gratuite, mode de paiement) et journal des actions.
- **Paiement** : simulé tant que `payment_mode = simulation`. Les vrais paiements passent par la fonction serveur [`supabase/functions/pay`](supabase/functions/pay/index.ts) (Campay), jamais par le navigateur.

Sans configuration Supabase (`config.js` vide), le site tourne en **mode démonstration** : une base locale ([`demo-backend.js`](demo-backend.js)) imite Supabase dans le navigateur du visiteur, avec trois comptes de test en un clic (client, propriétaire, admin, mot de passe `demo1234`).

## Mise en route (une seule fois)

### 1. Créer la base dans Supabase
1. Ouvre ton projet sur supabase.com, puis **SQL Editor** › **New query**.
2. Copie tout le contenu de [`supabase/schema.sql`](supabase/schema.sql), colle-le et clique sur **Run**.

### 2. Régler les adresses du site
**Authentication** › **URL Configuration** :
- *Site URL* : `https://kambuyam.com`
- *Redirect URLs* : ajoute `https://kambuyam.com/**` et `https://billykenne.github.io/kambuyam-home/**`

### 3. Brancher le site
**Project Settings** › **API** (ou **Data API**) : copie **Project URL** et la clé **anon public** dans [`config.js`](config.js).
Ces deux valeurs sont faites pour être publiques. Ne mets **jamais** la clé `service_role` ni le mot de passe de la base dans le site.

### 4. Devenir administrateur et ajouter les annonces Soft Time
1. Sur le site, crée ton compte (Connexion › Créer un compte) et confirme ton e-mail.
2. Dans **SQL Editor**, exécute en remplaçant l'e-mail :
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'TON_EMAIL@exemple.com');
   ```
3. Exécute ensuite [`supabase/seed.sql`](supabase/seed.sql) : il ajoute les 6 logements de la Résidence Soft Time.
4. Sur le site, **Admin › Réglages** : renseigne ton numéro WhatsApp, ton téléphone et ton e-mail de contact.

### 4 bis. Activer les vrais paiements (quand le contrat Campay est signé)
1. Crée un compte marchand sur campay.net, puis une application : note **App username** et **App password**. Commence avec l'environnement de test (demo).
2. Supabase › **Edge Functions** › **Deploy a new function** › via l'éditeur : nom `pay`, colle le contenu de [`supabase/functions/pay/index.ts`](supabase/functions/pay/index.ts), déploie. Dans les réglages de la fonction, **désactive « Verify JWT »** (la fonction vérifie elle-même qui appelle).
3. Supabase › Edge Functions › **Secrets** : ajoute `CAMPAY_USERNAME`, `CAMPAY_PASSWORD` et `CAMPAY_BASE_URL` (`https://demo.campay.net/api` pour les tests, `https://www.campay.net/api` en réel).
4. Chez Campay, mets comme adresse de notification (webhook) : `https://TON-PROJET.supabase.co/functions/v1/pay?webhook=1`.
5. Sur le site, **Admin › Réglages › Paiements : Réels**. Fais un test avec un petit montant.
Les remboursements et les versements aux propriétaires se font depuis ton compte Campay ; tu les marques ensuite comme faits dans **Admin › Finances**.

### 5. Mise en ligne automatique
GitHub Pages publie la branche `main` (dossier racine) à chaque modification. Le fichier `CNAME` indique le domaine `kambuyam.com`.
DNS (chez Netlify) : 4 lignes A vers `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` et un CNAME `www` vers `billykenne.github.io`.

## Bon à savoir

- **E-mails** : Supabase envoie peu d'e-mails par heure avec son service par défaut. Avant le lancement public, branche un service d'envoi (par exemple Brevo, gratuit jusqu'à 300 e-mails par jour) dans **Authentication** › **Emails** › **SMTP Settings**.
- **Sécurité** : toutes les règles sont dans la base (supabase/schema.sql). Un client ne peut ni changer un prix, ni se déclarer payé, ni confirmer sa propre réservation. Un propriétaire ne voit que ses biens et ses clients, et ne peut confirmer qu'un séjour payé. Une annonce modifiée repasse en validation. Deux réservations confirmées ne peuvent pas se chevaucher. Limites anti-abus (10 demandes et 5 réclamations par jour et par compte). Comptes suspendables. Journal des actions. Côté site : politique de sécurité du contenu (CSP), aucun secret dans le code.
- **Mots de passe** : dans Supabase › Authentication › Providers › Email, mets la longueur minimale à 8 caractères et active la protection contre les mots de passe divulgués si ton offre le permet.
- **Commission** : 3 % par défaut, calculés par la base sur chaque réservation, à la charge du propriétaire. Modifiable dans Admin › Réglages.
- **Pages légales** : CGU et confidentialité sont des modèles : complète la raison sociale, le RCCM et le NIU, et fais-les relire par un juriste.

## Structure

```
index.html        pages du site
styles.css        apparence
app.js            fonctionnement (annonces, comptes, réservations, espaces)
config.js         connexion à Supabase
demo-backend.js   base de démonstration locale (utilisée si config.js est vide)
vendor/           bibliothèque Supabase (copie locale, version 2.119.2)
img/              logo et photos
supabase/         schema.sql (base et sécurité), seed.sql (annonces de départ), functions/pay (paiements)
```
