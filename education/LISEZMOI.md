# Kambuyam Éducation

Plateforme de mise en relation entre élèves / parents et répétiteurs vérifiés au Cameroun, avec des outils gratuits de préparation aux examens.

Adresse une fois en ligne : **https://kambuyam.com/education/** (même hébergement GitHub Pages que Kambuyam Home, joignable depuis Orange Cameroun).

## Ce qu'il y a dedans
- **Trouver un prof** : recherche par matière, niveau, ville, type de cours (domicile, chez le prof, en ligne par WhatsApp/appel, petit groupe), système francophone ou anglophone, examen préparé, budget.
- **Réservation** : cours d'essai (remboursé si pas satisfait), à l'heure, pack du mois (−10 %), petit groupe (−40 % par élève). Paiement Orange Money / MTN MoMo (simulé). L'argent est gardé par Kambuyam et versé au prof après confirmation du cours.
- **Espace parent / élève** : suivi des cours, comptes-rendus du prof après chaque séance, confirmation, signalement d'un problème, avis.
- **Espace prof** : demandes à accepter/refuser, compte-rendu de cours, revenus (commission Kambuyam 10 %), prix et visibilité.
- **Espace admin** : vérification des candidatures de profs (CNI, diplôme), litiges (rembourser / payer), cours solidaires, chiffres.
- **Prépa examens** : CEP/FSLC, BEPC, GCE O Level, Probatoire, Bac, GCE A Level, concours. Compte à rebours, conseils, quiz corrigés (questions originales), répétiteurs spécialisés.
- **Planning de révision** : emploi du temps semaine par semaine selon les matières faibles, option « je révise de jour » (délestages), envoi par WhatsApp.
- **Méthodes** : 8 guides (planning, apprentissage actif, anciens sujets, délestages et connexion faible, groupe, stress et jour J, fausses épreuves sur WhatsApp, orientation).
- **Cours solidaires** : parrainage d'heures de cours (2 500 FCFA/h) pour les élèves déplacés ou privés d'école (NO, SO, Extrême-Nord…), et demande de place gratuite.
- Bilingue **français / anglais**, léger (aucune photo), fonctionne **hors connexion** une fois ouvert (service worker).

## Mode démonstration
Tant que `config.js` n'a pas d'adresse Supabase, tout fonctionne dans le navigateur (données gardées sur l'appareil). Comptes de démo sur la page Connexion. Les profils de profs et les avis sont des exemples.

## Réglages (`config.js`)
Commission (10 %), réductions pack / groupe, prix d'une heure solidaire, WhatsApp et e-mail du support.

## Prochaines étapes
1. Base de données Supabase (tables profs, réservations, comptes-rendus, avis, candidatures) avec les mêmes règles de sécurité que Kambuyam Home.
2. Paiements réels Campay (Orange Money / MTN MoMo) avec la même fonction que Home, et versement automatique aux profs.
3. SMS / WhatsApp de notification (demande, confirmation, compte-rendu).
4. Banque d'anciens sujets officiels (avec autorisation) et corrigés par les profs.
5. Recruter les premiers profs vérifiés (Douala, Yaoundé, Buea, Bamenda) avant d'enlever le mode démo.
