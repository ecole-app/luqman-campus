# Mise en service (étape 0b) — procédure

Ce qui est prêt dans le code (étape 8) et ce qu'il reste à faire, dans l'ordre. Rien de ceci ne se fait avec de vraies données avant la fin de la partie A.

## Ce que fait déjà l'appli
- **Connexion** par adresse et mot de passe ; « Rester connecté sur cet appareil » (sinon la session s'arrête à la fermeture de l'onglet) ; mot de passe oublié.
- **Comptes créés par invitation** : la direction crée le compte (onglet Comptes) et obtient un lien à transmettre. La personne choisit elle-même son mot de passe (12 caractères au moins, avec majuscules, minuscules et chiffres). Personne d'autre ne le connaît.
- **Double authentification** par application d'authentification (code à 6 chiffres) : **obligatoire** pour gestionnaire, administrateur, direction, CPE et vie scolaire. La base refuse leurs droits tant que le code n'est pas saisi (contrôle côté serveur, pas seulement à l'écran). Facultative pour les professeurs.
- **Onglets selon le rôle** (confort ; la base refuse de toute façon ce qui n'est pas permis).
- **Déconnexion** : manuelle (efface les données gardées sur l'appareil, clés `lc_*`), et automatique après 30 minutes sans activité (réglage `deconnexion_inactivite_min`). Le temps où l'appli est fermée ou en veille compte aussi. Les saisies faites hors ligne qui ne sont pas encore envoyées restent sur l'appareil, liées à leur auteur, après une déconnexion automatique (elles partent quand il se reconnecte) et sont signalées avant une déconnexion manuelle.
- **Désactiver un compte** : il est banni dans Supabase Auth (sessions coupées) et passé inactif dans la base (droits coupés tout de suite). Réactivation, réinitialisation de la double authentification (téléphone perdu), lien de nouveau mot de passe : onglet Comptes. Chaque action est inscrite au journal d'audit.
- **Conservation des données** (onglet Données (RGPD)) : durées réglables, bilan de ce qui dépasse, purge confirmée (taper PURGER). La purge ne recopie pas les données effacées dans le journal. Le journal lui-même est purgé après sa durée. Voir `docs/RGPD/durees-de-conservation.md`.

## A. Avant toute vraie donnée (Ahmed, avec le directeur)
1. **Décisions du directeur** : points 37 à 47 de `docs/A-VALIDER-AVEC-LE-DIRECTEUR.md`, en particulier les durées de conservation (41), la messagerie (44) et le DPD (40).
2. **Nouveau projet Supabase pour la production** (offre payante, région Europe — Paris de préférence). On garde `luqman-campus-dev` pour les essais : la production ne reçoit jamais `supabase/dev_only/`.
   - SQL Editor : appliquer **toutes** les migrations de `supabase/migrations/` (de `0001` à la dernière), dans l'ordre, une par une. Ne **jamais** lancer `supabase/dev_only/*` ni `seed_*.sql` sur la production.
   - Sauvegardes : sauvegardes quotidiennes (offre payante) ; **tester une restauration complète** sur un projet de test avant l'ouverture.
3. **Réglages Authentication du projet de production** (tableau de bord Supabase) :
   - *Sign In / Providers* : désactiver « Allow new users to sign up » (comptes créés par la direction seulement). Laisser « Email » activé.
   - *Multi-Factor* : TOTP activé (c'est le réglage par défaut).
   - *URL Configuration* : Site URL = adresse définitive de l'appli (voir point 6) ; Redirect URLs = cette même adresse (`…/app/index.html`).
   - *Email* : durée de validité des liens (« Email OTP Expiration ») portée à 86 400 s (24 h) pour laisser le temps de transmettre une invitation ; mot de passe d'au moins 12 caractères ; protection contre les mots de passe divulgués (offre payante). Activer « Require current password when updating » et « Secure password change » si le tableau de bord les propose : l'appli demande déjà le mot de passe actuel, ce réglage l'impose aussi côté serveur.
   - *SMTP* : brancher la messagerie de l'établissement (point 44). Sans elle, Supabase n'envoie presque aucun message : « Mot de passe oublié » ne marchera pas. Les liens d'invitation et de mot de passe donnés dans l'onglet Comptes marchent sans messagerie.
   - *Rate Limits* : garder les limites par défaut (tentatives de connexion).
   - Comptes du tableau de bord Supabase : double authentification pour Ahmed (et toute personne qui y a accès).
4. **Fonction serveur `gerer-comptes`** (onglet Comptes) : Edge Functions › Deploy a new function › Via editor › nom `gerer-comptes` › coller `supabase/functions/gerer-comptes/index.ts` › Deploy. Dans Settings de la fonction, **couper** « Verify JWT with legacy secret » (recommandation de Supabase : la fonction vérifie elle-même la connexion ; activé, ce réglage refuserait les jetons des nouvelles clés). Secrets (Edge Functions › Secrets) : `LC_APP_URL` = adresse de l'appli, `LC_ORIGINES` = origine du site (ex. `https://campus.exemple.fr`). **Obligatoires** : sans eux la fonction refuse de travailler. Les clés de Supabase sont fournies automatiquement à la fonction : **aucune clé à copier, rien dans le dépôt**.
5. **Premier compte (gestionnaire)** : Authentication › Users › Invite user (adresse d'Ahmed), puis, dans le SQL Editor, remplacer l'identifiant et le nom :
   ```sql
   insert into profils(id, nom, prenom) values ('<id du compte invité>', '<Nom>', '<Prénom>');
   insert into user_roles(user_id, role) values ('<id du compte invité>', 'gestionnaire');
   ```
   Ouvrir le lien reçu, choisir le mot de passe, activer la double authentification. Ensuite, tous les autres comptes se créent dans l'onglet Comptes.
6. **Adresse et hébergement de l'appli** : nom de domaine du collège avec HTTPS (GitHub Pages accepte un domaine personnalisé). **L'adresse doit être réservée à l'appli** (par exemple `campus.exemple.fr`, sans aucun autre site dessus) : le navigateur partage le stockage entre tous les sites d'une même adresse, donc `ecole-app.github.io`, où vivent d'autres applis, ne convient pas pour la production. Point 38 : dépôt public ou non.
7. **`app/config.js`** : adresse et clé **publique** du projet de production, `modeTest: false`. Cela fait une branche et une pull request, comme le reste.
8. **Hébergement** : les polices sont dans l'appli (plus d'appel à Google). Reste la question de GitHub Pages (États-Unis), point 45.
9. **RGPD** : registre (`docs/RGPD/registre-des-traitements.md`), mentions d'information (`docs/RGPD/mentions-d-information.md`) relus et signés par le directeur, avis du DPD, AIPD (point 40).
10. **GitHub** : double authentification obligatoire dans l'organisation `ecole-app`, protection de `main` (pull request et tests au vert obligatoires).
11. **Projet de test** : lancer `supabase/dev_only/retirer_acces_libre.sql` (ou mettre le projet en pause) et retirer `supabase/dev_only/` du dépôt une fois la production ouverte.

## B. Ouverture
1. Créer les comptes du personnel (onglet Comptes), envoyer les liens par la messagerie de l'établissement.
2. Import des élèves (SIECLE, onglet Import CSV), classes, enseignements, emploi du temps.
3. Vérifier avec un compte de chaque rôle : connexion, double authentification, onglets visibles, refus de ce qui n'est pas permis.
4. Vérifier dans le SQL Editor qu'un visiteur n'a aucun droit (mêmes requêtes que les tests « audit » de `supabase/tests/run.mjs`).

## C. En cours d'année
- Départ ou changement de rôle : onglet Comptes (désactiver, modifier les rôles). Téléphone perdu : « Réinitialiser 2FA ».
- Fin d'année : archiver les bulletins en PDF (dossier scolaire), faire une sauvegarde, puis purger (onglet Données (RGPD)).
- Chaque année : contrôle des programmes officiels (`docs/PROGRAMMES-OFFICIELS.md`), mise à jour de la librairie Supabase si une faille est corrigée.
- **Violation de données** (perte, vol, accès non autorisé) : prévenir aussitôt le directeur et le DPD, désactiver les comptes concernés, noter les faits. Notification à la CNIL dans les 72 heures si un risque existe pour les personnes (article 33 du RGPD), information des familles si le risque est élevé (article 34).
