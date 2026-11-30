# Étape 0b — passage en production (au déploiement, avant toute vraie donnée d'élève)

Liste à cocher. Rien de ceci n'est fait tant que l'appli ne tourne qu'avec des données fictives.
Procédure détaillée, dans l'ordre : **`docs/MISE-EN-SERVICE.md`**. Les cases marquées « code prêt » sont faites dans l'appli (étape 8) et restent à mettre en place sur le projet de production.

- [ ] **Retirer l'accès libre** du projet de test : lancer `supabase/dev_only/retirer_acces_libre.sql`, puis vérifier qu'un visiteur non connecté ne voit plus rien (`npm run test:db` couvre ce contrôle).
- [ ] Repasser l'appli en connexion obligatoire (comptes réels, double authentification pour gestionnaire, admin, direction, vie scolaire). **Code prêt** (connexion, invitations, double authentification contrôlée par la base) : reste `modeTest: false` dans `app/config.js` et la création des vrais comptes.
- [ ] Passer Supabase en offre payante avec sauvegardes quotidiennes, tester une restauration complète.
- [ ] Repartir d'une base vide : **nouveau projet Supabase de production** avec les migrations seules (plus simple et plus sûr qu'un nettoyage ; voir `docs/MISE-EN-SERVICE.md`).
- [ ] Nom de domaine du collège et HTTPS.
- [ ] Contrôle RGPD avec le directeur (mention d'information, durées de conservation, registre). **Projets prêts** dans `docs/RGPD/`.
- [ ] Vérifier qu'aucune clé secrète (service_role) n'est dans le dépôt ; seule la clé publique y figure.
- [ ] **Copie hors ligne sur les téléphones** : l'appli garde sur l'appareil la liste des élèves et les cours du jour (pour faire l'appel sans réseau). À la connexion sécurisée, vider cette copie à la déconnexion (clés `lc_*` du stockage local) et la limiter au personnel connecté. **Code prêt** (déconnexion manuelle et après 30 min d'inactivité ; saisies hors ligne non envoyées signalées).
- [ ] **Durées de conservation** (vie scolaire, infirmerie, incidents, observations confidentielles) à fixer avec le directeur et à appliquer (purge). Le journal d'audit est immuable : décider de sa durée aussi. **Code prêt** (onglet Données (RGPD), purge manuelle, journal purgé après sa durée) : reste la décision (point 41).
- [ ] **Masquer les boutons selon le rôle** une fois la connexion en place (aujourd'hui tout le monde voit tout en mode test ; le serveur refuse déjà ce qui n'est pas permis). **Onglets : code prêt** (point 42) ; boutons à l'intérieur des écrans : à affiner.
- [ ] Mettre à jour la librairie Supabase intégrée (`app/vendor/supabase-*.js`) si une nouvelle version corrige une faille.
- [ ] **Désactiver un compte = le bannir dans Supabase Auth** (et passer `actif` à faux) : cela coupe aussi les sessions ouvertes. **Code prêt** (onglet Comptes + fonction serveur `gerer-comptes`, à déployer) ; procédure dans `docs/MISE-EN-SERVICE.md`.
- [ ] Après `retirer_acces_libre.sql`, vérifier sur le vrai projet (éditeur SQL) qu'un visiteur n'a plus aucun droit : mêmes requêtes que les tests « audit » de `supabase/tests/run.mjs`.
- [ ] GitHub : double authentification obligatoire dans l'organisation, protection de la branche `main` (pull request obligatoire, tests au vert).
- [ ] Supabase : double authentification sur les comptes du tableau de bord, limite de débit de la connexion, inscription libre désactivée (comptes créés par la direction seulement).
- [ ] Décisions de l'audit (points 37 à 40 de la liste du directeur) : journal d'audit, dépôt public, attribution des rôles, audit externe et AIPD.
- [ ] Fonction serveur `gerer-comptes` déployée sur la production, réglages Authentication (inscription libre fermée, adresses de retour, durée des liens 24 h, SMTP) : `docs/MISE-EN-SERVICE.md`, partie A.
- [x] Polices de caractères hébergées dans l'appli (plus d'appel à Google Fonts) — fait à l'étape 8.
- [ ] Hébergement du code (GitHub Pages, États-Unis) : décision avec le DPD, point 45.
