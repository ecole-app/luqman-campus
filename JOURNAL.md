# Journal de travail

## 2026-11-26 — étape 0a (fondations)
- Migration `0001_fondations.sql` : rôles, droits (RLS), horodatage serveur, journal d'audit immuable, réglages par défaut.
- 19 tests de droits (`npm run test:db`), lancés aussi par GitHub Actions.
- À faire par Ahmed : créer le projet Supabase gratuit (région UE), appliquer la migration, créer 3 comptes de test (voir `docs/ETAPE-0A.md`).
- Décision : hébergement gratuit pendant toute la construction, passage payant seulement au déploiement (étape 0b).

## 2026-11-26 — Étape 0a installée sur Supabase
- Projet Supabase `luqman-campus-dev` (Central EU / Francfort, offre gratuite), organisation « Luqmân Campus ».
- Migration `0001_fondations.sql` appliquée : 4 tables (profils, user_roles, parametres, journal_audit), RLS active, 17 réglages par défaut.
- 3 comptes de test fictifs créés (gestionnaire@, direction@, prof@exemple.test), sans mot de passe.
- Journal d'audit vérifié : 24 lignes après installation.
- Reste : étape 1 (données de l'établissement). Aucune vraie donnée avant l'étape 0b.

## 2026-11-26 — Étape 1 (données de l'établissement) installée
- Migration `0002_donnees_etablissement.sql` : années scolaires (une seule active), trimestres, classes, élèves (INE unique, suppression logique), matières, enseignements (coefficient > 0). Horodatage serveur, journal d'audit et droits par ligne sur chaque table.
- Droits : le personnel lit tout, la direction et l'administration écrivent, un élève ne voit que sa propre fiche.
- Import CSV : `controler_import_eleves` (ne modifie rien, signale toutes les erreurs ligne par ligne) puis `importer_eleves` (refuse tout s'il reste une erreur). Contrôles : champs manquants, date, INE, classe inconnue, doublons dans le fichier et dans la base.
- Données fictives (`supabase/seed_etape1.sql`) : année 2026-2027, 4 classes (6e A à 3e A), 10 matières, 48 élèves.
- 37 tests (`npm run test:db`), tous verts. Installé sur `luqman-campus-dev` : 10 tables protégées.
- Prochaine étape : étape 2 (vie scolaire du quotidien).

## 2026-11-26 — Étape 1 : écrans d'administration
- Appli en ligne : https://ecole-app.github.io/luqman-campus/app/ (fichiers `app/index.html` et `app/config.js`). Onglets : élèves (liste, recherche, ajout, retrait), classes, matières et coefficients (modifiables), import CSV (aperçu, erreurs ligne par ligne, import en une fois), export CSV.
- Testé en vrai dans le navigateur : fichier de 25 lignes avec 3 erreurs volontaires → lignes 23, 24, 25 signalées, rien écrit ; fichier corrigé → 22 élèves importés ; réimport → refusé (doublons) ; coefficient modifié puis remis. Élèves d'essai retirés (base revenue à 48 élèves).
- **Accès libre temporaire** sur le projet de test (décision d'Ahmed) : scripts dans `supabase/dev_only/` (`acces_libre.sql` appliqué, `retirer_acces_libre.sql` testé par `npm run test:db`, 41 tests verts). Les profils, rôles, réglages et le journal d'audit restent protégés. **À RETIRER AVANT L'ÉTAPE 0B** : voir `docs/ETAPE-0B.md`.
- Clé publique Supabase dans `app/config.js` (autorisé et précisé dans `CLAUDE.md`) ; la clé secrète n'est jamais dans le dépôt.
- Pas encore fait : invitations par email et export au format SIECLE BEE (dépendent de la connexion sécurisée, à reprendre avec elle).

## 2026-11-26 — Démo et appli réelle réunies
- La démo (https://ecole-app.github.io/luqman-campus/) a maintenant un bouton « Démo (maquettes) / Appli réelle » dans l'en-tête : « Appli réelle » affiche la vraie appli (`app/`, branchée sur Supabase) dans la même page. Lien direct : `?mode=reel`.
- À chaque nouvelle étape terminée, son écran s'ajoute dans `app/` et apparaît donc dans « Appli réelle ».
(La page à deux versions — bouton « Démo / Appli réelle » dans l'en-tête de la démo — est **temporaire** : un seul bouton à retirer quand Ahmed le décide.)

## 2026-11-26 — Étape 2 : vie scolaire du quotidien
- Migration `0003_vie_scolaire.sql` : cours, appels, présences (présent / absent / retard / sortie / dispensé), observations, punitions, coffre à téléphones. Heures toujours celles du serveur, auteur des observations/punitions non falsifiable, retard arrondi au palier réglé (`retard_palier_min`), appels non validés remontés après `appel_delai_min` puis `appel_alerte_vs_min`. Un professeur ne fait l'appel que de ses cours ; la vie scolaire de tous.
- Retenue : le nombre d'heures est obligatoire (colonne `duree_heures`, demande d'Ahmed).
- Tests : `npm run test:db` = 69 tests, tous verts (dont droits prof/élève/vie scolaire, arrondi du retard, sortie, coffre, journal d'audit).
- Test réel dans le navigateur : 2 défauts trouvés et corrigés (droits en accès libre sur les présences ; « appels non faits » vide faute de lecture des réglages).
- Installé sur Supabase (migration + extension de l'accès libre). `dev_creer_cours_du_jour()` crée 24 cours fictifs pour aujourd'hui (bouton en mode test).
- Écrans dans `app/vie-scolaire.js` : Appel, Suivi du jour, Téléphones, Punitions. Pensé pour téléphone (gros boutons).
- **À retirer avant 0b** : `retirer_acces_libre.sql` couvre aussi l'étape 2 (testé) et supprime `dev_creer_cours_du_jour`.
- Pas encore fait : notifications push réelles (appel manquant), mode hors ligne.

## 2026-11-26 — Étape 2 approfondie (branche `etape-2-complements`, en attente d'installation)
Demande d'Ahmed : aller au bout de l'étape 2 pour ne pas y revenir. Tout fait sauf les notifications push (rien de mis en place côté envoi ; à reprendre plus tard).
- Migration `0004_vie_scolaire_complements.sql` :
  - **hors ligne** : `synchroniser_presences` accepte l'heure du téléphone, bornée (pas dans le futur, pas avant le cours, au plus `hors_ligne_tolerance_min` = 240 min en arrière), saisie marquée ;
  - **appel validé verrouillé** : seule la vie scolaire corrige (`corriger_presence`, motif obligatoire, heure réelle possible, table `corrections_presence`) ;
  - **justification** des absences et retards (vie scolaire seulement : qui, quand, justificatif reçu) ;
  - **absences prévues** (rendez-vous, sortie pédagogique…) : pré-remplies « absent justifié » dans l'appel, même s'il est déjà ouvert ;
  - **cours annulés / remplaçant** (le remplaçant fait l'appel et c'est lui qu'on relance), **groupes** (l'appel ne liste que le groupe), **jours sans cours** (`fermetures`, exclus des appels manquants) ;
  - **retenues complètes** : demande du professeur → la vie scolaire la place sur une séance → pointage présent / absent ; **sanctions** réservées à la direction (échelle réglable `sanctions_echelle`) ; **rapports d'incident** avec élèves impliqués (auteur, victime, témoin) ;
  - **infirmerie** (heures serveur, registre visible vie scolaire / direction seulement ; « récupéré par la famille » = sortie dans le cours en cours, tracée) ;
  - **observations confidentielles** (auteur + vie scolaire) ; **élèves à surveiller** (seuils réglables : retards de la période, demi-journées non justifiées du mois, téléphones) ; **statistiques d'absentéisme** par classe.
- Écrans : `app/vie-scolaire.js` (réécrit : appel hors ligne avec file d'attente, correction, annulation / remplaçant / groupe, justification, retenues) et `app/vie-scolaire-2.js` (fiche élève, tableau de bord + export CSV, incidents, infirmerie, calendrier, groupes). Appel plus compact sur téléphone (5 boutons sur une ligne).
- PWA : `sw.js` (l'appli s'ouvre sans réseau), `manifest.webmanifest`, icônes (installable sur l'écran d'accueil). Librairie Supabase intégrée au dépôt (`app/vendor/`) au lieu du CDN, et sans nouvelles tentatives automatiques (elles bloquaient 8 s par requête hors ligne).
- Tests : `npm run test:db` = 97 tests verts ; nouveau `npm run test:ecrans` = 40 tests d'écran verts (Chrome format téléphone, faux Supabase, coupure réseau simulée). Les deux tournent sur GitHub.
- **Pour installer** (depuis un ordinateur) : appliquer `0004` sur Supabase, **puis relancer `supabase/dev_only/acces_libre.sql` en entier** (0004 remet la règle d'appel par rôle, l'accès libre doit être réappliqué), puis fusionner la PR. Ensuite test réel dans le navigateur.
- Restes : notifications push ; test chronométré d'un appel de 25 élèves sur un vrai téléphone ; points ajoutés à `docs/ETAPE-0B.md` (copie hors ligne, durées de conservation, boutons selon le rôle).


## 2026-11-26 — Étape 2 approfondie installée
- Migration `0004` appliquée sur Supabase, `acces_libre.sql` relancé en entier, PR #1 fusionnée, site redéployé.
- Test réel dans le navigateur (données fictives) : les 10 onglets de la vie scolaire s'ouvrent sans erreur ; un appel a été ouvert, un absent et un retard saisis (heure posée par le serveur), puis appel validé et verrouillé (« Corriger » avec motif).
- Décisions d'Ahmed pour l'étape 3 : note ≥ 18 en jaune pétillant, note < 8 en rouge écarlate (seuils réglables, pastille lisible).
- À faire : inviter le directeur (compte GitHub Luqman42, rôle Write) sur le dépôt ; intégrer son système « Présences Luqmân » (appel des profs) ; test chronométré de 25 élèves sur téléphone ; notifications push.

## 2026-11-26 — Étape 3 : notes et compétences (prête, pas encore installée)
- Migration `0005` : évaluations (barème, coefficient, période déduite de la date, verrouillage de période), notes (note / absent / dispensé / non rendu), compétences du socle par cycle (6e = cycle 3 ; 5e–3e = cycle 4, 4 niveaux), bilans proposés (moyenne arrondie des niveaux) corrigeables par le professeur principal / la direction. Fonctions `saisir_notes`, `saisir_acquisitions`, `moyennes_matieres`, `moyennes_generales` (rang, ex æquo), `bilan_competences`.
- Décisions : notes ramenées sur 20 puis pondérées par le coefficient de l'évaluation ; moyenne générale pondérée par le coefficient de la matière ; moyenne annuelle = toutes les notes de l'année ; « non rendu » compte 0 (réglable) ; ≥ 18 jaune pétillant (inclus), < 8 rouge écarlate, seuils réglables (`note_seuil_haut`, `note_seuil_bas`).
- Visibilité (décision d'Ahmed) : par défaut chaque professeur lit les notes de ses matières, le professeur principal celles de sa classe (moyenne générale et bilans compris), la direction tout ; la vie scolaire n'y a pas accès. Réglage `notes_visibles_tout_personnel` (faux par défaut) pour ouvrir à tout le personnel : `update parametres set valeur='true' where cle='notes_visibles_tout_personnel';`. Élèves / parents : aucun accès pour l'instant (colonne `visible_familles` réservée à la phase 2).
- Écrans : onglets « Notes » (saisie rapide au clavier, enregistrement automatique, relevé de classe, export CSV, verrouillage de période) et « Compétences » (saisie par niveau, bilan, catalogue). `app/notes.js` rafraîchit lui-même la liste des enseignements depuis le serveur.
- Tests : `test:db` 130/130, `test:ecrans` 64/64. Cache du service worker : `lc-app-v5`.
- **Pour installer** : appliquer `0005` sur Supabase (éditeur SQL, depuis un ordinateur), **puis relancer `acces_libre.sql` en entier**.
- Restes : cacher les boutons selon le rôle (ETAPE-0B), notes visibles aux familles (phase 2), appréciations et bulletins (étape 4).

## 2026-11-27 — Étape 3 : socle commun aux libellés officiels
- Constat : mes libellés de D2 à D5 étaient des paraphrases et D1.2 omettait les langues régionales. Migration `0006` : textes exacts du décret n° 2015-372 du 31-3-2015 (BO n° 17 du 23-4-2015), colonnes `officiel`, `source_ref`, `source_url`. Un texte officiel ne se modifie ni ne se supprime (on peut le désactiver) ; une compétence ajoutée par le collège est toujours marquée « non officielle ».
- Programmes (pour l'étape 7) : ils changent par niveau et par année — français/maths/langues cycle 4 : BO n° 10 du 5-3-2026 (5e en 2026, 4e en 2027, 3e en 2028) ; EPS et histoire-géo cycles 2-3 : BO n° 22 du 28-5-2026 (EPS 6e : rentrée 2027, ancien programme valable en 2026-27) ; autres matières cycle 4 : BO du 30-7-2020. Principe : table des programmes officiels versionnée (BO, NOR, date, lien), fiches rattachées à un élément officiel, alerte quand un programme est remplacé, validation par la direction.
- Tests : `test:db` 133/133, `test:ecrans` 65/65. Cache `lc-app-v6`.
- **Pour installer** : appliquer `0006` dans l'éditeur SQL (pas besoin de relancer `acces_libre.sql`).

## 2026-11-27 — Étape 3 : compléments (rôles, réglages, hors ligne, graphiques)
- Migration `0007` : `mes_droits_notes()` (admin, classes dont on est prof principal, matières enseignées). L'appli cache les boutons non autorisés (réglages, verrouillage de période, correction du bilan, catalogue, création d'évaluation sur la matière d'un collègue → lecture seule). Les vrais droits restent appliqués par la base.
- Onglet Notes › **Réglages** (direction) : visibilité des notes (tout le personnel ou non), seuils jaune/rouge, « non rendu compte 0 », noms des 4 niveaux.
- **Notes hors ligne** : si le réseau coupe pendant la saisie, la note est gardée sur l'appareil (⏳) et part toute seule au retour du réseau (événement `online`, toutes les 20 s, et à l'ouverture de l'onglet). Limite : l'onglet doit avoir été ouvert avec du réseau avant la coupure.
- **Fiche élève** : courbe d'évolution des notes (/20, moyenne de classe en pointillés, points jaunes/rouges, filtre par matière) et camembert de la répartition des niveaux de compétence (réservé prof principal / direction).
- Tests : `test:db` 135/135, `test:ecrans` 77/77. Cache `lc-app-v7`, `notes.js?v=3`.
- Restes étape 3 : historique des notes modifiées (écran sur le journal d'audit), import CSV de notes, copie d'une évaluation vers une autre classe, bibliothèque d'évaluations entre professeurs (étape 7), notes visibles aux familles (phase 2), ouverture à froid de l'onglet Notes sans réseau.

## 2026-11-27 — Étape 3 : toutes les améliorations restantes
- Migration `0008` : `historique_notes` (qui a saisi / modifié / effacé quelle note, quand — lu dans le journal d'audit, visible de ceux qui voient les notes), `copier_evaluation` (même évaluation sans les notes, autre classe/matière que le professeur enseigne), bibliothèque `modeles_evaluation` + `publier_modele` / `utiliser_modele` (compétences re-liées par code selon le cycle de la classe cible).
- Écrans (Notes › évaluation) : 🕘 Historique, ⬆ Import CSV (Nom ; Prénom ; Note — reconnaissance sans accents ni majuscules, aperçu, lignes refusées expliquées), ⧉ Copier vers une autre classe, 📚 Publier dans la bibliothèque, case « Publiée aux familles » (préparée : l'espace familles est en phase 2). Nouvel onglet Notes › **Bibliothèque** avec avertissement « contenus de professeurs, pas des textes officiels ».
- **Ouverture à froid hors ligne** : l'onglet Notes garde une copie locale (réglages, périodes, compétences, droits, évaluations et notes vues) ; sans réseau il s'ouvre sur cette copie avec un bandeau, et les notes saisies partent au retour du réseau.
- Tests : `test:db` 140/140, `test:ecrans` 87/87. Cache `lc-app-v8`, `notes.js?v=4`.
- **Pour installer** : appliquer `0008` dans l'éditeur SQL, puis relancer `acces_libre.sql` en entier.
- À valider avec le directeur : qui peut retirer un modèle de la bibliothèque (aujourd'hui son auteur et l'administration) ; durée de conservation de l'historique (étape 0b).

## 2026-11-27 — Correctif : publication d'un modèle sans connexion
- Trouvé au test réel : en mode test (sans connexion) la publication dans la bibliothèque échouait (`created_by` obligatoire). Migration `0009` : auteur facultatif (rempli automatiquement dès qu'on est connecté). Test ajouté (141/141). Leçon : les tests de base simulent un utilisateur connecté, le mode test sans connexion doit avoir ses propres tests pour chaque nouvelle fonction.
- **Pour installer** : appliquer `0009` dans l'éditeur SQL.

## 2026-11-27 — Points à valider avec le directeur regroupés
- Décision d'Ahmed : tout ce qui demande l'avis du directeur est gardé pour la fin. Liste dans `docs/A-VALIDER-AVEC-LE-DIRECTEUR.md` (9 points à ce jour), à compléter à chaque étape.

## 2026-11-27 — Étape 4 : appréciations et bulletins
- Migration `0010` : `appreciations` (élève × matière × période), `elements_programme` (matière × période), `appreciations_generales` (+ mention), `bulletins_periode` (ouvert → validé → publié), `banque_phrases` (24 phrases de départ). Règles serveur : bulletin validé ou période verrouillée = seule la direction modifie ; longueur maximale ; élève de la classe ; mention dans la liste réglée. Droits : appréciation lue par qui voit les notes de la matière, écrite par son professeur ; générale et mention par le professeur principal ou la direction. Fonctions `saisir_appreciations`, `saisir_elements_programme`, `saisir_appreciation_generale`, `changer_statut_bulletin`, `suivi_appreciations`, `donnees_bulletins` (tout le bulletin d'une classe en un appel : moyennes, rang si réglé, appréciations, demi-journées d'absence et retards de la période, bilan des compétences).
- Écrans (`app/bulletins.js`) : onglet **Appréciations** (par matière avec moyenne et évolution, enregistrement automatique, compteur, 💡 proposition par règles fixes, 📋 phrases, éléments du programme ; appréciation générale + mention proposée selon les seuils ; banque de phrases) et onglet **Bulletins** (suivi du remplissage, validation/publication, aperçu, impression d'un élève ou de toute la classe — une page A4 par élève, PDF via « Enregistrer au format PDF », réglages : en-tête, longueurs, rang, mentions, seuils). Appréciations gardées sur l'appareil si le réseau coupe.
- Format calqué sur le bilan périodique du livret scolaire (arrêté du 31-12-2015). Le réglage `bulletin_afficher_rang` existait depuis l'étape 1 (vrai).
- Tests : `test:db` 154/154, `test:ecrans` 107/107. Cache `lc-app-v9`, `bulletins.js?v=1`, `notes.js?v=5`.
- **Pour installer** : appliquer `0010` dans l'éditeur SQL, puis relancer `acces_libre.sql` en entier.
- Points pour le directeur ajoutés (10 à 16) dans `docs/A-VALIDER-AVEC-LE-DIRECTEUR.md`.

## 2026-11-27 — Correctif : réglages illisibles en mode test
- Trouvé au test réel de l'étape 4 : en mode test sans connexion, la table `parametres` n'était pas ouverte ; l'appli retombait sur ses valeurs par défaut (seuils des notes, mentions vides → mention impossible à choisir). `acces_libre.sql` ouvre maintenant `parametres` en lecture/écriture (retiré par `retirer_acces_libre.sql`). Liste de mentions de secours dans l'appli. Tests 156/156, écrans 107/107. Cache `lc-app-v10`, `bulletins.js?v=2`.
- **Pour installer** : relancer `acces_libre.sql` en entier.

## 2026-11-27 — Banque de phrases : correction par les professeurs
- Chaque professeur peut maintenant **corriger** (✏️) ses phrases et les phrases de départ, plus seulement la direction. « Retirer » reste limité à ses propres phrases (direction : toutes). Migration `0011_phrases_correction_profs.sql` (politiques insert/update/delete séparées, réservées au personnel).
- Tests : `test:db` 157/157, `test:ecrans` 108/108. Cache `lc-app-v11`, `bulletins.js?v=3`.
- **Pour installer** : appliquer `0011` dans l'éditeur SQL, puis relancer `acces_libre.sql` en entier (inchangé, mais règle habituelle).

## 2026-11-27 — Étape 4, améliorations (lot 1)
- **Mise en page du bulletin réglable par la direction** (Bulletins › Aperçu › 🎛 Mettre en page) : ordre et visibilité des 8 blocs, ordre et visibilité des 4 colonnes du tableau, taille compacte, retouche libre du texte sur l'aperçu (par élève, non enregistrée, valable pour l'impression), enregistrement comme mise en page par défaut (paramètre `bulletin_mise_en_page`), retour à la mise en page standard.
- **Tableau de remplissage de toutes les classes** (direction, Bulletins › Toutes les classes) : progression par classe, reste à faire par matière et professeur, filtre « incomplètes », lien vers le suivi de la classe. RPC `suivi_toutes_classes`.
- **Historique des appréciations** (bouton 🕘 sous chaque appréciation) : RPC `historique_appreciations` lue dans le journal d'audit.
- Migration `0012_bulletins_mise_en_page_suivi_historique.sql`. Tests : `test:db` 159/159, `test:ecrans` 120/120. Cache `lc-app-v12`, `bulletins.js?v=4`.
- **Pour installer** : appliquer `0011` puis `0012` dans l'éditeur SQL, relancer `acces_libre.sql` en entier.
- **Reste du lot** (décidé avec Ahmed) : bilan de fin de cycle (6e/3e), export PDF en un seul fichier, maquette de l'IA (non branchée, décision RGPD du directeur).

## 2026-11-28 — Étape 4, améliorations (lot 2)
- **Bilan de fin de cycle** (Bulletins › Bilan de fin de cycle, 6e = fin du cycle 3, 3e = fin du cycle 4) : 8 composantes du socle × 4 niveaux, niveau proposé d'après les compétences évaluées pendant l'année (●), corrigeable (↺ pour revenir au proposé), total de points (10/25/40/50, sur 400, réglage `bilan_cycle_afficher_points`), synthèse des acquis avec 💡 Proposer, impression d'un bilan ou de la classe. Migration `0013_bilan_fin_de_cycle.sql` (tables `bilans_cycle`, `syntheses_cycle`, RPC `donnees_bilan_cycle`, `saisir_bilan_cycle`). Réservé au professeur principal et à la direction.
- **PDF unique** : boutons ⬇ « PDF de ce bulletin / de la classe » (bulletins et bilans de fin de cycle), généré dans le navigateur (html2pdf 0.10.3, MIT, vendu dans `app/vendor/`, chargé seulement au premier clic). Une page A4 par élève, mise en page du directeur respectée. Limite : le texte est une image dans le PDF (pas sélectionnable).
- **IA** : décision d'Ahmed, on ne branche pas d'IA externe (les propositions par règles suffisent). Voir point 15 de la liste du directeur.
- Tests : `test:db` 166/166, `test:ecrans` 130/130. Cache `lc-app-v13`, `bulletins.js?v=6`.
- **Pour installer** : appliquer `0013` dans l'éditeur SQL, relancer `acces_libre.sql` en entier.

## 2026-11-28 — Étape 5 : conseil de classe (mode deux écrans)
- Migration `0014_conseil_de_classe.sql` : tables `conseils` (classe × période : statut, vue projetée, élève projeté, options, révision, début/fin) et `conseil_eleves` (vu, à revoir, remarque interne), fonctions `ouvrir_conseil`, `piloter_conseil`, `noter_conseil_eleve`, `peut_animer_conseil` (direction ou professeur principal), lecture par qui voit toute la classe, journal d'audit, tables ajoutées à la publication `supabase_realtime`.
- Écran **Conseil de classe** (`app/conseil.js`) : ouverture du conseil, vues projetées Accueil / Vue de la classe (moyennes par matière avec plage min–max, répartition des moyennes, absences, aucun nom) / Élève (moyenne, évolution, rang en option, absences, mention, résultats par matière avec moyenne de la classe, appréciations, appréciation générale) / Synthèse (mentions avec noms) ; aperçu en direct de l'écran projeté ; mention et appréciation générale saisies pendant le conseil (💡 Proposer) ; remarque interne et ⚑ à revoir (jamais projetées) ; « ✓ Vu · élève suivant », flèches ← → ; chrono et compteur d'élèves vus ; terminer / rouvrir ; compte rendu interne imprimable et en PDF.
- **Écran projeté** : lien `app/?projection=<id>` sur un autre appareil (ou bouton 📺), plein écran, scène 16/9 mise à l'échelle. Suit le pilotage par Supabase Realtime, sinon relecture toutes les 4 s ; dans le même navigateur, BroadcastChannel (instantané).
- Tests : `test:db` 177/177, `test:ecrans` 150/150. Cache `lc-app-v14`, `bulletins.js?v=7`, `conseil.js?v=1`.
- **Pour installer** : appliquer `0014` dans l'éditeur SQL, relancer `acces_libre.sql` en entier.
- Points pour le directeur : 21 à 23.

## 2026-11-28 — Étape 5 : photo de l'élève au conseil de classe
- Demande d'Ahmed. Migration `0015_photos_eleves.sql` : table `photos_eleves` (image réduite dans l'appli, 300 × 375 px JPEG, 200 Ko au plus, en texte), lue par le personnel, ajoutée / changée / retirée par la direction ; pas de copie dans le journal d'audit (trop lourd).
- Conseil de classe : photo (ou initiales) à côté du nom sur l'écran projeté et au pilotage ; 📷 Ajouter / Changer / Retirer la photo ; 📷 Importer les photos de la classe en lot (fichiers reconnus par leur nom « NOM_Prénom », sans accents ni majuscules ; fichiers non reconnus signalés). L'écran projeté recharge les photos dès qu'elles changent.
- Tests : `test:db` 181/181, `test:ecrans` 154/154. Cache `lc-app-v15`, `conseil.js?v=2`.
- **Pour installer** : appliquer `0015` dans l'éditeur SQL, relancer `acces_libre.sql` en entier. Point 24 pour le directeur (droit à l'image).

## 2026-11-28 — Étape 6 : emploi du temps
- Migration `0016_emploi_du_temps.sql` : `creneaux` (grille de départ : 7 créneaux L-M-J-V, mercredi matin), `salles`, `edt_regles` (indisponibilités d'un professeur, d'une classe, d'une salle ou d'une matière ; obligatoires ou préférences pondérées 1 à 5), `edt_versions` (brouillon / publiée), `edt_seances` (créneau de départ, durée, salle, verrouillage) ; enseignements : `bloc` (durée d'une séance), `groupe_id`, `salle_id` ; réglage `edt_max_matiere_jour` (2). Fonctions `edt_donnees`, `edt_occupation`, `controler_edt` (classe/groupe, professeur, salle, indisponibilités obligatoires, séance coupée par une pause, maximum par jour), `enregistrer_edt` et `modifier_seance` (refusés en cas de conflit), `publier_edt` (crée les cours de la période hors fermetures, remplace les cours à venir d'une publication précédente sauf ceux dont l'appel est ouvert ; pas de copie de chaque cours dans le journal). Lecture par le personnel, écriture par la direction.
- Générateur `app/edt-solveur.js` (Web Worker, testable en Node) : construction par séances les plus contraintes d'abord + recuit simulé ; contraintes obligatoires jamais violées ; préférences : trous des classes (poids 10), trous des professeurs (3), même matière deux fois le même jour (4), préférences (5 × poids), journées trop chargées. Diagnostic avant génération (surcharge d'un professeur ou d'une classe, séances sans place possible, heures non indiquées, sans professeur). Séances verrouillées gardées.
- Écran **Emploi du temps** (`app/edt.js`) : Grille (par classe / professeur / salle, clic sur une séance puis sur une case verte pour la déplacer, verrouiller, changer de salle, conflits affichés, impression), Générer, Contraintes (heures et durée des séances, salle imposée, groupe ; indisponibilités et préférences ; salles ; grille horaire ; maximum par jour), Publier (avec confirmation).
- Tests : `test:db` 197/197, `test:edt` 13/13 (collège fictif de 4 classes, 109 h, gymnase le mercredi), `test:ecrans` 172/172. Cache `lc-app-v16`, `edt.js?v=1`, `edt-solveur.js?v=1`.
- **Pour installer** : appliquer `0016` dans l'éditeur SQL, relancer `acces_libre.sql` en entier. Points 25 à 27 pour le directeur.

## 2026-11-29 — Étape 6, compléments (décisions d'Ahmed)
- **Semaines A/B** : une demi-heure hebdomadaire (ex. 1,5 h) devient une heure une semaine sur deux ; deux séances « semaine A » et « semaine B » peuvent partager un créneau. Base : `edt_seances.semaine`, `edt_semaine_de(date)` (comptée depuis le lundi de référence `edt_semaine_a`, semaines de vacances non comptées), contrôle des conflits semaine par semaine, publication filtrée. Générateur : position « semaine B » pour les séances alternées. Grille : badge « Sem. A / B », semaine en cours affichée.
- **Horaires** : fixés par le directeur (Contraintes › Grille horaire, réservé à la direction) ; pas de préférence « commencer tôt ».
- **Indisponibilités** : le professeur saisit les siennes (« Mes indisponibilités »), la vie scolaire peut les saisir pour lui ; saisie tracée (« saisie par … »), nouvelles mises en avant. RLS revue sur `edt_regles`, `mes_droits_edt()`.
- **Mon emploi du temps** : un professeur arrive directement sur sa grille.
- **Échanges / reports** : la direction échange deux séances de la grille (`echanger_seances`) ; onglet **Semaine / Ma semaine** (vrais cours) : le professeur (ou la vie scolaire, la direction) reporte un cours (`reporter_cours`, date d'origine gardée) ou échange deux de ses cours (`echanger_cours`) ; conflits refusés (`conflit_cours`), plus possible après l'appel validé ; « Changements récents » pour la vie scolaire.
- Migration `0017_edt_complements.sql`. Tests : `test:db` 209/209, `test:edt` 17/17, `test:ecrans` 180/180. Cache `lc-app-v17`, `edt.js?v=2`, `edt-solveur.js?v=2`.
- **Pour installer** : appliquer `0017`, relancer `acces_libre.sql` en entier. Points 25 à 29 mis à jour pour le directeur.

## 2026-11-29 — Semaines A/B : réglage du directeur
- Décision d'Ahmed : c'est au directeur de choisir si les semaines de vacances comptent dans l'alternance A/B. Migration `0019_semaines_ab_vacances.sql` (réglage `edt_semaines_ab_vacances`, faux par défaut ; `edt_semaine_de` en tient compte). Écran : Emploi du temps › Contraintes › Semaines A/B (lundi d'une semaine A, case « les vacances comptent »).
- Numérotée 0019 car 0018 (espace pédagogique) est en cours sur sa branche : les deux sont indépendantes.
- Tests : `test:db` 210/210, `test:ecrans` 182/182. Cache `lc-app-v18`, `edt.js?v=3`.
- **Pour installer** : appliquer `0019` (pas besoin de relancer `acces_libre.sql`).

## 2026-11-29 — Étape 7 : espace pédagogique
- **Programmes officiels** vérifiés sur éduscol (tableaux « programmes à la rentrée 2026-2027 » des cycles 3 et 4) et les BO : `docs/PROGRAMMES-OFFICIELS.md`. Table `programmes_officiels` (une ligne par discipline et niveau, rentrées d'application, référence BO, NOR, lien, date de vérification) avec les changements annoncés (français, maths et LVE du cycle 4 en 4e en 2027 et en 3e en 2028 ; EPS et histoire-géographie en 6e en 2027). Texte officiel protégé (ni modification ni suppression, désactivable) ; ajouts de la direction toujours « non officiels ». `matieres.discipline` devinée (français, maths, langues, EPS…) et réglable ; en 6e, SVT/PC/technologie → sciences et technologie.
- **Progressions** (`sequences`) : programme de référence (contrôle du niveau), partie du programme, objectifs, dates, séances, composantes du socle ; soumission à la direction, validation ou reprise avec commentaire ; séquence validée modifiée → brouillon.
- **Fiches de préparation** (`fiches`) : objectifs, déroulé, matériel, durée, documents (liens web uniquement), partage dans la **bibliothèque** (copie par les collègues, avertissement « pas des textes officiels » ; les modèles d'évaluation y apparaissent aussi).
- **Cahier de textes** (`cahier_textes`) : contenu et devoirs par cours, visibles par les élèves de la classe (ou du groupe) à la fin du cours ; suit un cours reporté ; « Voir comme cet élève » ; une fiche peut remplir le cahier d'un cours.
- **Alertes** : matière non reliée, pas de programme trouvé, pas de progression, progression sur un texte qui n'est plus en vigueur, nouveau programme à la rentrée suivante.
- Migration `0018_espace_pedagogique.sql`, écran `app/pedagogie.js` (Progression, Fiches, Cahier de textes, Bibliothèque, Programmes officiels, Validation).
- Tests : `test:db` 224/224, `test:edt` 17/17, `test:ecrans` 199/199. Cache `lc-app-v19`, `pedagogie.js?v=1`.
- **Pour installer** : appliquer `0018` (0019 est déjà installée, les deux sont indépendantes), relancer `acces_libre.sql` en entier. Points 30 à 33 pour le directeur.

## 2026-11-29 — Étape 7, compléments (décisions d'Ahmed)
- **Évaluations ↔ séquences** : `evaluations.sequence_id` (même classe et matière, vérifié par la base) ; menu « Séquence » à la création / modification d'une évaluation (Notes) et rattachement depuis la Progression ; une séquence supprimée détache l'évaluation sans la supprimer.
- **Devoirs de la semaine** (`devoirs_semaine`) : onglet pour tout le personnel (vie scolaire, direction, professeurs), par classe, navigation de semaine en semaine, filtre classe / « mes cours », alerte de charge (2 évaluations ou 3 travaux le même jour), suivi vu / fait.
- **Vu / fait** (`suivi_cahier`, `marquer_cahier`, `suivi_cahier_cours`) : l'élève marque lui-même (son espace : phase 2) ; le professeur (ou le remplaçant, la direction) voit le détail et peut cocher pour un élève ; « fait » entraîne « vu » ; écriture uniquement par la fonction.
- **Fichiers joints aux fiches** (`fiches_fichiers`) : types usuels, 1,5 Mo, 5 par fiche, en base 64 dans la base ; copiés avec la fiche, jamais visibles des élèves par défaut (case « visible par les élèves » + fiche reliée au cahier) ; téléchargement depuis la fiche, la bibliothèque ou l'aperçu élève.
- **Contrôle annuel des programmes** (`verifications_programmes`, `veille_programmes`) : rappel à la direction chaque année à partir du 1er juin ; procédure dans `docs/PROGRAMMES-OFFICIELS.md`.
- Migration `0020_pedagogie_complements.sql`. Cache `lc-app-v20`, `pedagogie.js?v=2`. Points 34 à 36 pour le directeur ; point 30 complété.
- **Pour installer** : appliquer `0020`, relancer `acces_libre.sql` en entier.

## 2026-11-29 — Audit interne de sécurité et de fonctionnement
- Rapport : `docs/AUDIT-2026-11.md` (audit interne, pas un audit externe ; relecture indépendante par un agent séparé).
- Corrigé par la migration `0021_audit_securite.sql` : droits par défaut de Supabase (tables et futures fonctions ouvertes à anon), `copier_fiche` réservée au personnel, comptes désactivés sans accès aux notes ni au conseil (`voit_notes_ens`, `voit_toute_la_classe`, `peut_animer_conseil`), `edt_occupation` / `conflit_cours` / `discipline_enseignement` / `rentree_de_classe` plus appelables directement, liens web uniquement dans le cahier de textes. Appli : aucun lien autre que http(s) rendu cliquable.
- Tests : `run.mjs` simule désormais les droits par défaut de Supabase ; 7 tests « audit » (RLS partout, rien pour anon, rien par défaut pour les futurs objets, élève limité à ses lignes sur toutes les tables, 24 fonctions fermées aux élèves, compte désactivé, liens) ; contre-épreuve faite. Écrans : test d'injection de code sur tous les écrans. `test:edt` 17/17.
- Relecture indépendante (agent séparé) : 5 importants + 6 mineurs, tous prouvés ; corrigés dans la même `0021` (lignes « clés » non déplaçables sur présences, notes, appréciations… ; présences : élève du cours et pas de suppression après validation ; règles « auteur » limitées au personnel actif ; gestionnaire protégé ; fiche du cahier à soi ou partagée ; signature et commentaire de la direction non falsifiables). 6 tests de plus : `test:db` 249/249.
- Cache `lc-app-v21`, `pedagogie.js?v=3`, `notes.js?v=7`. Points 37 à 40 pour le directeur ; `docs/ETAPE-0B.md` complété.
- **Pour installer** : appliquer `0021`, puis relancer `acces_libre.sql` en entier (0021 retire à anon tous les droits sur les tables).

## 2026-11-30 — Installation de 0021 sur Supabase (projet de test)
- `0021_audit_securite.sql` (SHA-256 77c48845bc99b804…, commit 8ca8c41) puis `acces_libre.sql` (7c1cd715aab3115f…) installés via l'éditeur SQL : « Success ».
- Vérifié sur la base : 0 table sans RLS ; fonctions internes (`edt_occupation`, `conflit_cours`, `rentree_de_classe`, `cle_immuable`, `presence_garde`, `cahier_visible`, `fiche_completer`, `sequence_regles`) non appelables par anon/authenticated ; 9 verrous en place (acquisitions, appreciations, appreciations_generales, bilans_competences, elements_programme, notes, presences ×2, suivi_cahier). Essai réel (annulé) : déplacer une présence vers un autre élève → « Modification interdite ». `copier_fiche` reste ouverte en mode test (accès libre), normal.
- Vrai site : les 22 écrans et les 7 sous-onglets de l'Espace pédagogique s'ouvrent sans erreur, 84 requêtes Supabase sans aucune erreur, console propre. Aucune donnée de test créée.


## 2026-11-30 — Étape 8 : connexion sécurisée, comptes, conservation des données (RGPD)
- Migration `0022_connexion_securisee.sql` : double authentification exigée **par la base** pour gestionnaire, administrateur, direction et vie scolaire (`a_un_role` ne compte ces rôles qu'avec un jeton « aal2 » ; un rôle de professeur reste valable) ; `mon_compte`, `liste_comptes`, `peut_gerer_compte`, `creer_profil_compte`, `journaliser_compte` ; conservation : 11 réglages (`conservation_*`, `deconnexion_inactivite_min`), `purger_donnees_expirees(p_confirmer)` (bilan ou purge, rien recopié dans le journal pendant la purge, une ligne de bilan), journal purgé après sa durée (seule exception à l'immuabilité, et seulement pendant une purge).
- Fonction serveur `supabase/functions/gerer-comptes` (inviter → lien, lien de mot de passe, désactiver = bannir + inactif, réactiver, réinitialiser la 2FA) ; droits décidés par la base avec le jeton de la personne connectée ; aucune clé dans le dépôt.
- Appli : `app/connexion.js` (connexion, mot de passe oublié, invitation, 2FA avec code QR, onglets selon le rôle, Mon compte, déconnexion manuelle et après 30 min, données `lc_*` effacées, saisies hors ligne protégées, onglets Comptes et Données (RGPD)). Session : onglet seulement, sauf « Rester connecté ». Polices hébergées dans l'appli (plus de Google Fonts). Cache `lc-app-v22`.
- Tests : `test:db` 265 (2FA, comptes, purge avec contre-épreuve), `test:ecrans` (connexion en mode production, 2FA, comptes, purge, inactivité, invitation, lien expiré, XSS), `test:fonctions` 18 (Deno, faux Supabase), `test:edt` 17.
- Docs : `docs/MISE-EN-SERVICE.md` (procédure complète), `docs/RGPD/` (registre, mentions, durées avec leurs repères), `ETAPE-0B.md` mis à jour, points 41 à 47 pour le directeur.
- **Pour installer sur le projet de test** : `0022`, puis `acces_libre.sql` en entier ; déployer la fonction `gerer-comptes` ; Authentication › URL Configuration : ajouter l'adresse de l'appli dans les Redirect URLs.

## 2026-11-30 — Installation de l'étape 8 sur le projet de test
- `0022_connexion_securisee.sql` (SHA-256 6e09cb87245c4d3f…, commit 0d5663d) puis `acces_libre.sql` (7c1cd715aab3115f…) : « Success » (Supabase avertit d'« opérations destructives » à cause du mot `delete` dans la fonction de purge ; rien n'est effacé à l'installation).
- Vérifié sur la vraie base (bloc annulé) : compte direction sans code → `a_un_role(direction)` faux, `mon_compte` demande la 2FA ; avec code → vrai, `liste_comptes` = 3 comptes, bilan de purge = 0 (tout est de cette année) ; anon ne peut pas lancer la purge ; 10 durées de conservation en place.
- Fonction `gerer-comptes` déployée (éditeur du tableau de bord, code identique au dépôt : SHA-256 c934d24f64ae4c09…), « Verify JWT with legacy secret » coupé (la fonction vérifie elle-même) ; en réel : préliminaire CORS 200, sans connexion 401, faux jeton 401.
- Vrai site : 24 écrans sans erreur (dont Comptes et Données (RGPD) en mode test), 52 requêtes sans erreur, polices servies par l'appli, écran de connexion OK.
- Reste à faire par Ahmed (réglages de son compte Supabase) : Authentication › URL Configuration (Site URL + Redirect URL = adresse de l'appli) pour que les liens d'invitation ramènent à l'appli ; puis un essai réel de connexion avec un compte de test (je ne saisis pas de mot de passe).

## 2026-12-01 — Analyse de Pronote et plan de reprise
- Tour de l'espace professeur de Pronote (version web sur PC), en lecture seule : aucune donnée relevée ni enregistrée (ni fichier, ni dépôt, ni mémoire), variables du navigateur effacées.
- Décisions d'Ahmed sur chaque fonction absente ou partielle → `docs/REPRISE-PRONOTE.md` (étapes 9 à 14 + phase 2). Points 48 à 51 pour le directeur.

## 2026-12-02 — Pix ajouté au plan ; étape 9 : vie scolaire (reprise de Pronote)
- Pix (PR #26) : Campus enregistrera les résultats (attestation 6e, parcours IA 4e, certification 3e) à l'étape 13 ; point 52 (textes visant le public et le privé sous contrat, accès d'un collège hors contrat à vérifier).
- Migration `0023_vie_scolaire_reprise_pronote.sql` :
  - **Rubriques de l'appel** (`rubriques_appel`, réglables par la direction : libellé, « à surveiller » ou « valorisation », seuil, ordre, active) et **saisies** (`saisies_rubriques`) : dans un cours, réservé à qui peut faire l'appel et pour un élève du cours ; hors cours, le positif par tout le personnel, le reste par la vie scolaire ; jour et auteur fixés par le serveur ; seule la remarque se modifie. `basculer_rubrique` (rejouable, renvoie l'état réel) ; `compteurs_rubriques` depuis la date réglée (`rubriques_compteur_depuis`, sinon début de la période).
  - **Exclusion ponctuelle de cours** (`exclure_de_cours`) : rapport écrit obligatoire (≥ 10 caractères), élève du cours, une fois par cours ; c'est une punition (« à faire ») ; `accueillir_exclu` (vie scolaire, heure serveur) la passe à « faite ». Punitions depuis un cours (`punitions.cours_id`), champs d'accueil, élève, cours et case « exclusion » non falsifiables.
  - **Récapitulatif des absences** (`recap_absences`, base commune `demi_journees_absence`) : demi-journées brutes, non justifiées, à régler (pas encore traitées), heures manquées, taux, retards et minutes, maximum de demi-journées non justifiées sur un mois (repère L. 131-8 : 4 ; alerte renforcée 10), dernière action de suivi. Réglage du comptage : dès un cours manqué ou demi-journée complète. Vie scolaire : tout ; professeur principal : ses classes. `eleves_a_surveiller` suit le même comptage (colonnes inchangées).
  - **Suivi de l'absentéisme** (`suivis_absenteisme`, vie scolaire seulement) ; **carnet de correspondance** (`carnet_messages`, « pour la famille » ou « interne », « vu par la famille » réservé à la phase 2, suppression par la direction) ; `recap_rubriques`, `recap_punitions`, `cumul_punitions`, `mes_droits_vie_scolaire`. Nouvelles tables dans la purge (catégorie vie scolaire et élèves partis).
- Appli :
  - Appel : bouton « ＋ rubrique » par élève (aussi après validation) → rubriques à cocher avec compteur, **hors ligne compris** (file `lc_file`, type `rub`) ; compteurs à côté du nom (rouge au seuil) ; « Punition » et « Exclure du cours » (réseau requis, message clair sinon).
  - Nouveaux onglets : **Récapitulatifs** (Absences avec filtres, tri, export CSV protégé contre les formules, actions de suivi ; Rubriques ; Réglages des rubriques et des seuils pour la direction) et **Carnet** (message à un élève ou à toute une classe).
  - Suivi du jour : exclusions du jour, arrivée en vie scolaire, rouge après le délai réglé. Tableau de bord : punitions et sanctions par type, élèves qui cumulent. Fiche élève : rubriques et valorisations (ajout hors cours), carnet, suivi de l'absentéisme, bouton « Non justifiée » (absence réglée, motif non recevable), statut « À régler », liste des 5 motifs légitimes (art. L. 131-8).
- Relecture indépendante (agent séparé) : 4 importants + 8 mineurs, prouvés ; corrigés avant fusion : lecture des rubriques, compteurs et carnet limitée aux élèves que l'on suit (`voit_suivi_eleve` : vie scolaire, principal, professeurs de la classe, remplaçant du jour, auteur) ; une saisie ou une exclusion ne se détache plus de son cours ; exclusion figée pour le professeur (seule la vie scolaire la modifie ou l'annule) ; exclusion et rubrique refusées sur un cours annulé ; exclusion le jour du cours seulement, rubrique sur un cours des 7 derniers jours (professeur) ; date du réglage affichée sans risque d'injection ; date impossible sans blocage ; mois du maximum vide quand il n'y a rien ; suivi qui ne change pas d'élève ; file hors ligne : on ne retire que ce qui a été envoyé (présences comprises) ; texte gardé si l'enregistrement échoue ; « Cours manqués » au lieu d'« Heures manquées » ; moins de requêtes pendant l'appel. Restent à trancher : sortie pédagogique comptée comme absence, alignement du comptage de la fiche et des bulletins (point 55).
- Tests : `test:db` 295 (dont contre-épreuve : 3 protections retirées → 5 échecs), `test:ecrans` 281, `test:edt` 17. Cache `lc-app-v23`, `vie-scolaire-3.js?v=1`. Points 53 à 58 pour le directeur ; registre et durées RGPD complétés.
- **Pour installer sur le projet de test** : appliquer `0023`, puis relancer `acces_libre.sql` en entier.

## 2026-12-02 — Installation de l'étape 9 sur le projet de test
- `0023_vie_scolaire_reprise_pronote.sql` (SHA-256 bdced0f3b7c6b451…, commit 15c576d) puis `acces_libre.sql` (3ae5ba84e6b0e369…) : « Success ». Supabase a signalé des « tables sans RLS » : faux positif (la RLS est activée dans une boucle de la migration) ; exécuté tel quel puis vérifié.
- Vérifié sur la base : aucune table sans RLS (les 4 nouvelles l'ont) ; 9 rubriques ; 6 nouveaux réglages ; `rubriques_depart` et `demi_journees_absence` fermées à tous ; nouvelles tables dans la purge ; fonctions ouvertes à anon seulement par le mode test.
- Vrai site : `vie-scolaire-3.js?v=1` chargé ; Appel, Suivi du jour (exclusions), Fiche élève, Récapitulatifs (Absences, Rubriques, Réglages), Carnet, Tableau de bord, Punitions s'ouvrent sans erreur ; console propre. Aucune donnée de test créée.

## 2026-12-02 — Rôle CPE et droits de la vie scolaire
- Décisions d'Ahmed : un CPE au-dessus des assistants d'éducation ; le professeur principal garde le récapitulatif d'absences de sa classe (note de vie scolaire) mais pas l'alerte légale ; l'assistant d'éducation voit le carnet interne. Sortie pédagogique : présent à la sortie = présent, absent à une sortie obligatoire = à justifier (règle notée au point 55, pas encore codée). Adresse de l'appli pour Supabase : on attend le nom de domaine du collège.
- Migrations `0024_role_cpe.sql` (valeur « cpe » de l'énumération, seule, car Postgres interdit de s'en servir dans la même transaction) puis `0025_cpe_droits.sql` : `est_cpe()` (CPE, direction, administrateur) ; le CPE est aussi vie scolaire et personnel et doit valider la double authentification (`a_un_role`, `mon_compte`) ; suivis d'absentéisme réservés au CPE et à la direction ; `justifier_absences(…, false, …)` (« non justifiée ») et l'annulation d'une exclusion réservées au CPE et à la direction ; `recap_absences` ne donne l'alerte légale (`max_dj_nj_mois`, `mois_max`) et le dernier suivi qu'au CPE et à la direction ; `mes_droits_vie_scolaire` renvoie `cpe`.
- Appli : rôle CPE proposé dans Comptes (libellé « Assistant d'éducation (vie scolaire) » pour l'ancien rôle) ; colonnes alerte et dernière action, « + action », repère légal, export et bouton « Non justifiée » masqués pour qui n'est pas CPE ; fonction serveur `gerer-comptes` accepte le rôle. Cache `lc-app-v24`.
- `acces_libre.sql` / `retirer_acces_libre.sql` : `est_cpe` ajoutée ; le retrait rétablit `est_vie_scolaire` et `est_personnel` avec le rôle CPE.
- Tests : `test:db` 300, `test:ecrans` 283, `test:edt` 17. Point 59 pour le directeur ; points 54, 55, 58 ajustés.
- **Pour installer sur le projet de test** : appliquer `0024` seule, puis `0025`, puis relancer `acces_libre.sql` en entier ; redéployer la fonction `gerer-comptes`.

## 2026-12-02 — Étape 10 : notes et bulletins (reprise de Pronote)
- Migration `0026_notes_bulletins.sql` :
  - **Calcul de la moyenne** (`calcul_moyennes_parts`, interne ; `calcul_moyennes_ens` redéfinie, même signature) : évaluation « normal », « facultatif » (comptée seulement si elle monte la moyenne : on garde les meilleures tant qu'elles la montent), « bonus » (points au-dessus de 10 ajoutés) ou « malus » (points sous 10 retirés), × coefficient du devoir ÷ somme des coefficients comptés, borné 0–20 ; pondération de la meilleure et de la plus mauvaise note par matière (`enseignements.coef_meilleure`, `coef_pire`, devoirs normaux, au moins 2 notes ; `regler_calcul_enseignement`) ; « non rendu » d'un devoir facultatif, bonus ou malus jamais compté 0.
  - **Arrondi** réglable (`arrondir_moyenne` : pas 0.01, 0.1, 0.25, 0.5 ou 1, au plus proche ou vers le haut ; valeur illisible = centième) appliqué aux moyennes de matières puis à la moyenne générale ; **moyenne de référence** groupe (enseignement) ou classe (toute la classe dans la matière) dans `moyennes_matieres`, `donnees_bulletins`, `donnees_releve`.
  - **Sous-matières** (`sous_matieres`, coefficient ; `evaluations.sous_matiere_id`, contrôlée) : moyenne de la matière = sous-matières pondérées, sans sous-matière = partie de coefficient 1. Calcul figé (coefficients, sous-matières, pondération) dès qu'une période est verrouillée ou un bulletin validé, sauf direction (`calcul_ens_fige`).
  - **Relevé de notes** : `appreciations_releve` (professeur de la matière, élève de la classe, 300 caractères, période verrouillée = direction) ; `donnees_releve` (toutes les notes de la période, moyennes, moyenne de classe par devoir, appréciation ; principal et direction).
  - **Parcours éducatifs** (`parcours_eleves` : avenir, citoyen, santé, EAC ; professeurs de la classe ; auteur ou direction pour retirer ; figés avec le bulletin) et **engagements** (`engagements_eleves` : année posée par le serveur, pas de doublon ; vie scolaire et professeur principal) repris par `donnees_bulletins` (redéfinie : + sous-matières, parcours, engagements, arrondi, référence).
  - **Anciens bulletins** (`anciens_bulletins` : PDF en base 64 ≤ 1,5 Mo, contrôle « %PDF », direction seule pour ajouter et supprimer, lecture direction, CPE, professeur principal ; pas recopiés dans le journal d'audit).
  - Purge : relevé, parcours, engagements dans « notes » ; ces tables et les anciens bulletins dans « élèves partis ». 8 réglages ajoutés.
- Appli :
  - Notes : façon de compter (normal, facultatif, bonus, malus) et sous-matière à la création et dans « Modifier l'évaluation », étiquettes dans la liste ; panneau « Calcul de la moyenne de cette matière » (sous-matières, meilleure / plus mauvaise note) ; Réglages : arrondi et moyenne de référence.
  - Appréciations › Relevé de notes (par matière). Bulletins › Relevé de notes (aperçu, impression, PDF), Parcours et engagements (pour toute la classe ou des élèves cochés), Anciens bulletins (import multiple, élève reconnu d'après le nom du fichier, à vérifier ; téléchargement). Bulletin : lignes des sous-matières, blocs Parcours et Engagements (place par défaut gardée dans les mises en page déjà enregistrées), réglages d'affichage.
  - « 📋 Copier la liste » sur les tableaux (texte tabulé pour un tableur, sinon CSV ; formules neutralisées). Dictée vocale des appréciations (🎤), désactivée par défaut : le son peut partir vers Google ou Apple selon le navigateur (point 63).
  - Nouveau fichier `notes-bulletins.js` ; cache `lc-app-v25`.
- Relecture indépendante (agent séparé) : 3 importants + 2 mineurs, prouvés, corrigés avant fusion : en mode « classe », la moyenne de classe d'un professeur de groupe portait seulement sur ses élèves (statistiques maintenant calculées avant le filtre de droits) ; bulletin validé : façon de compter, sous-matière, coefficient, barème, date et suppression d'une évaluation réservés à la direction (`evaluation_bulletin_fige`) ; engagements datés (`debut`), repris seulement sur les bulletins des périodes qui finissent après, figés avec le bulletin (`engagement_fige`) ; calcul figé seulement si la matière a des évaluations dans une période figée (`periode_figee`), création de sous-matière toujours possible ; plusieurs « Autre engagement » avec des précisions différentes ; moyenne de classe d'un devoir limitée aux élèves de la classe. À trancher (point 61) : meilleure / plus mauvaise note sur toute la matière, « non rendu » jamais plus mauvaise note, notes encore modifiables après validation tant que la période n'est pas verrouillée.
- Tests : `test:db` 327 (contre-épreuves : protections retirées → échecs), `test:ecrans` 306, `test:edt` 17. Points 60 à 64 pour le directeur ; point 59 : le collège a un CPE. Registre et durées RGPD complétés.
- **Pour installer sur le projet de test** : `0024`, puis `0025`, puis `0026`, puis relancer `acces_libre.sql` en entier ; redéployer `gerer-comptes`.

## 2026-12-02 — Étape 11 : accueil, agenda, planning, remplacements, services
- Base (migration `0027_accueil_agenda_services.sql`) :
  - Tables : `agenda_evenements` (lecture personnel, écriture CPE / direction / admin), `absences_professeurs` (nature : absence, formation, sortie, mission, autre ; pas de motif libre ; saisie vie scolaire ; un professeur voit seulement les siennes), `reglages_utilisateur` (privé, sans journal d'audit). Colonnes `cours.suite_non_assure` (permanence, regroupement, rattrapage, autre) et `note_suite` ; déclencheur `cours_suite_coherente` (un remplaçant posé efface la suite).
  - Fonctions : `mon_planning` (400 jours max), `accueil_donnees`, `remplacements_a_traiter`, `profs_disponibles`, `declarer_suite_cours`, `services_professeurs` ; helper `est_moi(uuid)` (vrai en accès libre, restauré au retrait). `purge_regles` : absences de professeurs ajoutées à « vie scolaire ».
  - `acces_libre.sql` et `retirer_acces_libre.sql` complétés (bloc « Étape 11 »).
- Appli : nouveau fichier `accueil.js` (cache `lc-app-v26`). Onglet **Accueil** par défaut (blocs choisis et déplacés : emploi du temps avec raccourcis appel / cahier / notes / appréciations, bulletins, cahiers à remplir, remplacements, agenda, pense-bête), onglets Agenda, Planning (plusieurs semaines, export iCal sans nom d'élève), Remplacements, Services. Réglages d'accueil gardés sur l'appareil en mode test sans compte. Confirmation en deux clics (pas de `confirm()` natif).
- Bug trouvé par les tests d'écran : `accueil.js` écrasait l'onglet de l'écran projeté du conseil (`?projection=`) ; corrigé (v2).
- Corrigés aussi grâce aux tests d'écran : un message d'erreur de validation vidait le formulaire d'événement et celui d'absence (la saisie est maintenant gardée) ; une semaine sans cours n'affichait pas « Aucun cours cette semaine ».
- Relecture indépendante (agent séparé) : aucune faille grave. 2 importants corrigés (un cours rétabli garde sa « suite » → effacée par le déclencheur ; précision de suite lisible par tout le personnel → avertissement + point 73) et mineurs : réglages d'accueil en `upsert` (plus de doublon ni de bascule locale définitive), taille du JSON des réglages limitée, période du planning bornée côté appli, réponses périmées ignorées au changement de semaine, pense-bête non enregistré conservé, dimanche affiché, « à pourvoir » sans les cours déjà passés. Non corrigé : heures saisies en fuseau du navigateur (appli utilisée en France).
- Tests : `test:db` 344 (contre-épreuves faites : protections retirées → échecs), `test:ecrans` 345, `test:edt` 17.
- Points 65 à 73 pour le directeur. Registre et durées RGPD complétés.
- Pas fait : emploi du temps des salles et du matériel, affichage A/B sur plusieurs semaines dans le planning, règle « sortie pédagogique », alignement du comptage des demi-journées (point 55), vrai test sur téléphone.
- **Pour installer sur le projet de test** : `0024` (seule), puis `0025`, `0026`, `0027`, puis relancer `acces_libre.sql` en entier ; redéployer `gerer-comptes`.
- **Installé le 2-12-2026 sur le projet de test** (par Claude via le navigateur intégré) : `0024` (seule), `0025`, `0026`, `0027`, puis `acces_libre.sql` en entier ; `gerer-comptes` redéployée (seule différence : rôle `cpe` dans la liste). Contrôles : 3 tables et 7 fonctions de l'étape 11 présentes, rôle `cpe` présent, tables de l'étape 10 présentes ; le site publié sert `accueil.js?v=5`, les onglets Accueil, Agenda, Planning, Remplacements et Services s'ouvrent sans erreur et lisent la vraie base.

## 2026-12-02 — Étape 12 : cahier de textes et outils pédagogiques (côté personnel)
- Base (migration `0028_cahier_ressources_qcm.sql`) : mode de rendu sur le cahier de textes, `rendus_devoirs` (marques par élève, via fonctions `definir_rendu`, `marquer_rendu`, `rendus_cours`, `travaux_a_rendre`), `visas_cahier` (`viser_cahier`, `retirer_visa`, `etat_visas` ; direction seule écrit), `ressources_pedagogiques` (liens http/https, ouverture aux élèves à une date), `qcm_banque` + `qcm_questions` (privé / partagé, copie, 60 questions max). `purge_regles` : rendus purgés avec la vie scolaire. `acces_libre.sql` et `retirer_acces_libre.sql` complétés (bloc « Étape 12 »).
- Appli : nouveau fichier `pedagogie-2.js` (onglets Travaux à rendre, Ressources, Banque de QCM, Visas du cahier ; cache `lc-app-v27`). Impression du QCM avec ou sans corrigé.
- Pas fait (phase 2) : dépôt de copies en ligne, passation et résultats des QCM, vision élève.
- Relecture indépendante (agent séparé) : 1 important corrigé (ressources non publiées lisibles par tout le personnel → maintenant professeurs de l'enseignement + vie scolaire + direction), mineurs corrigés : « correct » strictement booléen, adresse HTTPS en majuscules, visa en double évité, cours annulés exclus des travaux à rendre, confirmation avant d'effacer les marques de rendu. Non retenus (même droits qu'avant) : `rendu_mode` modifiable directement par le professeur, marques conservées si le cahier est vidé, limite des 60 questions sans verrou.
- Tests : `test:db` 358, `test:ecrans` 368, `test:edt` 17.
- Points 74 à 77 pour le directeur. Registre et durées RGPD complétés.
- **Pour installer sur le projet de test** : `0028`, puis relancer `acces_libre.sql` en entier ; pas de fonction à redéployer.
- **Installé le 3-12-2026 sur le projet de test** (par Claude via le navigateur intégré) : `0028`, puis `acces_libre.sql` en entier ; aucune fonction à redéployer. Vérifié sur le site : les onglets Travaux à rendre, Ressources, Banque de QCM et Visas s'ouvrent sans erreur.

## 2026-12-03 — Menu regroupé en rubriques
- Les onglets du haut sont regroupés en 6 rubriques (Accueil, Vie scolaire, Élèves et classes, Notes et bulletins, Pédagogie, Administration) : une rangée de rubriques, puis les onglets de la rubrique ouverte. Cache `lc-app-v28`. Test d'écran ajouté (370).

## 2026-12-03 — Étape 13 : résultats, orientation, stages, rencontres
- Base (migration `0029_resultats_orientation_stage_rencontres.sql`) :
  - Droits : `peut_dossier_classe` / `peut_dossier_eleve` (direction, CPE, professeur principal), `est_vs_ou_pp` ; déclencheur commun `dossier_regles` (élève et année immuables, année active par défaut).
  - Tables : `suivi_annuel_eleves`, `socle_brevet` (8 composantes, 4 niveaux), `brevet_fiches`, `pix_resultats` (clés « 1.1 »…, niveaux 0 à 8), `orientation_voeux`, `orientation_decisions` (décision réservée à la direction par déclencheur), `entreprises_stage`, `stages_eleves`, `rencontres_sessions`, `rencontres_rdv` (écriture par fonctions seulement, deux index d'unicité).
  - Fonctions : `tableau_resultats`, `fiche_suivi_eleve`, `planifier_rdv`, `changer_rdv`, `retirer_rdv`, `creneaux_rencontre`. `purge_regles` complétée. `acces_libre.sql` et `retirer_acces_libre.sql` : bloc « Étape 13 ».
- Appli : nouveau fichier `suivi-eleves.js` (onglets Résultats et orientation, Stages, Rencontres ; cache `lc-app-v29`). Onglets réservés : résultats (direction, CPE, professeur principal), stages (vie scolaire, professeur principal).
- Tests : `test:db` 371 (contre-épreuves : 5 protections retirées → échecs), `test:ecrans` 389. Points 78 à 85 pour le directeur. Registre et durées RGPD complétés.
- Pas fait : import Pix Orga, épreuves du brevet, choix des créneaux par les familles, historique des classes d'une année à l'autre.
- **Pour installer** : voir l’entrée de l’étape 14 (0029 puis 0030, puis `acces_libre.sql` en entier).

## 2026-12-03 — Étape 14 : annuaires, responsables légaux, notifications, accessibilité
- Base (migration `0030_annuaires_notifications_accessibilite.sql`) :
  - Tables `responsables_legaux`, `eleve_responsables` (un seul principal par élève), `reglages_notifications` ; colonne `accessibilite` sur `reglages_utilisateur` (taille 100–160, contraste, police adaptée, animations, langue fr).
  - Fonctions : `lier_responsable`, `responsables_eleve`, `responsable_visible`, `notifications_autorisees` (réservée à soi-même, heure de Paris), `annuaire_equipe`. `purge_regles` complétée (liens avec les élèves partis ; responsables sans élève après).
  - Correctifs de l'étape 13 issus de la relecture indépendante (dans `0029`, non encore installée) : décision d'orientation ni déplaçable de phase ni supprimable hors direction, créneau avec secondes refusé, confirmation d'un rendez-vous qui garde la note, clés Pix réelles seulement.
- Appli : `annuaires.js` (onglets Équipe et trombinoscope, Responsables, Préférences ; cache `lc-app-v30`). L'accessibilité est appliquée dès le chargement depuis une copie locale.
- Points 86 à 90 pour le directeur. Registre et durées RGPD complétés.
- Pas fait : envoi des notifications, autres langues, import des responsables.
- **Pour installer sur le projet de test (PC connecté)** : `0029`, puis `0030`, puis relancer `acces_libre.sql` en entier ; pas de fonction à redéployer. **Non installé** (accès au PC coupé).

## 2026-12-03 — Corrections mineures des étapes 12 et 13
- Migration `0031_corrections_mineures.sql` : marques de rendus effacées quand le mode repasse à « aucun » ou quand la ligne du cahier disparaît ; limite de 60 questions protégée par un verrou ; dossier de l'élève écrit dans l'année active seulement (hors direction) ; suppression des entreprises de stage réservée à la vie scolaire ; rencontre non modifiable quand elle a des rendez-vous, réservation refusée dans le passé ; professeur principal obligatoirement professeur (ou direction, CPE, administrateur) ; fonction `enregistrer_orientation` (vœux, proposition et décision en un seul enregistrement, rien de vide créé).
- Appli : saisies conservées après une erreur (dossier, Pix, stages, changement de classe), erreurs de contraintes traduites ; cache `lc-app-v31`.
- Tests : `test:db` 388, `test:ecrans` 405.
- Pas corrigé (décision du directeur ou plus gros) : purge des entreprises de stage, copie en journal d'audit. Voir `docs/AMELIORATIONS.md`.
- **Pour installer** : `0031`, puis relancer `acces_libre.sql` en entier.

## 2026-12-03 — Passage sur le vrai site, dictionnaire, préférences en démo
- Vrai site (projet de test, accès libre) : tous les nouveaux onglets des étapes 12 à 14 s’ouvrent sans erreur ; responsables, entreprise, stage, dossier (suivi, socle, orientation atomique), rencontre testés puis effacés. Limite des données de démo : aucun professeur rattaché aux enseignements, donc aucun créneau de rencontre.
- Préférences sans compte (démo) : notifications indisponibles et enregistrement local expliqué (plus d’erreur Supabase). Cache `lc-app-v32`.
- Ancien écran appréciations : dictionnaire de ~180 fautes pour « Corriger » (PR 39).
- Version démo : le site actuel (accès libre) reste la démo ; la version avec connexion sera une copie séparée à l’étape 0b.

## 2026-12-03 — Accueil : disposition des cartes
- Panneau « Personnaliser » : bouton « Rétablir par défaut », grosses touches sur téléphone, message qui explique que le réglage suit le compte (même accueil sur téléphone et ordinateur) ; accès aussi depuis Préférences. Cache `lc-app-v33`. test:ecrans 409.
- Pas dans l’appli : mesure de la charge de devoirs (durée estimée, poids par jour et par classe) — voir AMELIORATIONS.

## 2026-12-03 — Design Apple
- Surcouche `app/apple.css` reprise de l’appli de programmation EPS (police système, en-tête et menu translucides, cartes arrondies, champs gris, animations douces, respect des réglages d’accessibilité). Cache `lc-app-v34`. Pas de changement de base.

## 2026-12-03 — Apparence (thèmes, polices) + tailles cohérentes
- Migration 0032 : `accessibilite` accepte `theme` (luqman, nuit, prune, ardoise, prairie) et `typo` (systeme, classique, lisible, arrondie). Polices Atkinson Hyperlegible et Nunito hébergées. Taille du texte par `zoom` (tout grandit pareil). Préférences : carte « Apparence et confort de lecture ». Cache v35. À installer : 0032 sur le projet de test.
- Non fait : thème sombre (beaucoup de couleurs écrites en dur à reprendre).

## 2026-12-03 — Design de la démo dans l’appli réelle
- `apple.css` reprend le design de la démo : barre verte pleine, menu à soulignement doré, titres Playfair, cartes arrondies, fond sable. Police par défaut = « Classique » (DM Sans + Playfair) ; « Moderne » (police de l’appareil) devient un choix. La mise à jour de l’appli installée est forcée (revalidation du cache + rechargement une fois). Cache v37.

- Finitions : barres de défilement du menu masquées, marges réduites sur téléphone. Cache v38.

## 2026-12-03 — Visuel final
- Décision d’Ahmed : la version finale doit avoir le visuel de la démo (accueil et menu). Noté dans docs/AMELIORATIONS.md, à faire avant l’étape 0b. Pas commencé.

- Démo, bouton « Corriger » : corrige aussi les accords simples (« une participations » devient « une participation ») et des fautes de « trimestre ».

## 2026-12-03 — Correcteur d’orthographe hors ligne (démo)
- Dossier `correcteur/` : dictionnaire français Hunspell (MPL-2.0, licence jointe) + nspell, chargés dans un Worker (rien ne quitte l’appareil). « Corriger » de la démo : fautes connues, accords simples, puis orthographe complète ; correction automatique seulement s’il n’y a qu’un candidat proche, sinon le mot est listé « à vérifier ». Prénoms et noms des élèves ignorés. `npm run test:correcteur` (8 tests), ajouté à la CI.
- Limite : pas de vraie grammaire (conjugaison, accord de l’adjectif ou du verbe). Option LanguageTool écartée pour l’instant (le texte partirait vers un service externe, à valider avec le directeur).
- À faire : brancher le même correcteur dans les appréciations de l’appli réelle.

## 2026-12-03 — Appréciations : trois tons + piste de progrès (appli réelle)
- Nouveau `app/appr-textes.js` : ton Encourageant / Neutre / Ferme, piste de progrès placée après chaque point négatif (travail, baisse, non rendus, absences, retards, disciplines), clôture selon le ton, prénom facultatif, formulations sans accord.
- `app/bulletins.js` : barre de ton + case « Utiliser le prénom » (mémorisés sur l'appareil), bouton « 🎚 Les 3 tons » (matière et générale) pour comparer et choisir.
- Tests : `test:textes` (15), `test:ecrans` 415/415. Cache SW v39. Aucune modification de la base.

## 2026-12-03 — Pense-bête en post-it
- Accueil : le pense-bête est un post-it jaune où l'on écrit directement ; enregistrement automatique (pause de frappe ou sortie du champ), bouton « Enregistrer » conservé. Cache SW v40. Tests écrans 416/416.

## 2026-12-07 — Correcteur hors ligne dans l'appli réelle
- `correcteur/regles.js` : règles maison de la démo (fautes fréquentes, accords simples, ponctuation) partagées.
- Appréciations (matière et générale) : bouton « ✓ Corriger » par élève, « ✓ Corriger toutes », mots inconnus listés « À vérifier » avec suggestions ; prénoms et noms des élèves ignorés. Rien ne sort de l'appareil.
- Accueil : « Aucun cours cette semaine » affiché même s'il y a des vacances dans la semaine (le test dépendait de la date).
- Cache SW v41. Tests écrans 418/418, correcteur 8/8.

## 2026-12-07 — Mode sombre
- Préférences › Apparence › « Affichage » : Clair, Sombre, Automatique (suit l'appareil, y compris en cours de route). Combinable avec les 5 thèmes, les polices et le contraste renforcé.
- `app/sombre.css` (écran seulement : impression, bulletins et PDF restent clairs ; post-it et code QR gardés lisibles).
- Migration `0033_mode_sombre.sql` (clé `mode` : clair|sombre|auto). Tant qu'elle n'est pas installée, le mode reste sur l'appareil et le reste s'enregistre.
- Cache SW v42. Tests base 390/390, écrans 421/421.

## 2026-12-07 — Charge de travail des devoirs
- Migration `0034_charge_devoirs.sql` : colonne `cahier_textes.devoirs_minutes` (5–240), paramètre `charge_devoirs_jour_max` (60), fonction `fixer_duree_devoirs`, `devoirs_semaine` renvoie `minutes` et `charge_max`.
- Cahier de textes : « Durée estimée » ; en choisissant la date ou la durée, la charge du jour pour la classe s'affiche (autres devoirs, évaluations, total, repère).
- Devoirs de la semaine : durée de chaque devoir, jauge par jour, alerte au-delà du repère. Point 91 ajouté pour le directeur.
- Cache SW v43. Tests base 391/391, écrans 424/424.

## 2026-12-07 — Visuel final comme la démo
- Menu : rangée principale (Accueil, Appel, Téléphones, Vie scolaire, Notes, Appréciations, Emploi du temps, Mon espace, Élèves, Administration) selon les droits, « Tout ▾ » toujours visible (panneau de tous les écrans par rubrique, Échap ou clic dehors pour fermer). Sous la rangée : les autres onglets de la rubrique en cours, seulement s'il y en a plusieurs.
- Accueil : « Bonjour, prénom », date et période, bannière des appels manquants, 4 chiffres du jour (absents, retards, téléphones au coffre, appels à faire), raccourcis en cartes. Les deux nouveaux blocs sont personnalisables et placés en haut même si l'ordre avait déjà été changé.
- Migration `0035_accueil_chiffres.sql` (nombres seulement, personnel ; appels manquants : les miens, ou tous pour vie scolaire et direction).
- Cache SW v44. Tests base 392/392, écrans 428/428.
- À installer sur le projet Supabase de test : 0033, 0034, 0035 (navigateur du PC non connecté pendant la session).

## 2026-12-08 — Fiches parents
- Migration `0036_fiches_parents.sql` : table `fiches_parents` (par professeur et par élève : à dire / à demander / à transmettre, « abordé »), lisible et modifiable par son seul auteur, écriture uniquement pour un élève de ses classes (`noter_fiche_parents`), fiche vide = supprimée.
- Nouvel onglet « Fiches parents » (Notes et bulletins) : choix de la classe, filtre (tous / remplies / à aborder), enregistrement automatique, case « Abordé avec la famille », impression de la liste. Point 92 pour le directeur (qui peut lire ces fiches, durée de conservation).
- Cache SW v45. Tests base 393/393, écrans 433/433. À installer sur Supabase : 0033 à 0036.

## 2026-12-08 — Migrations 0033 à 0036 installées sur le projet de test
- Installées dans l'éditeur SQL de `luqman-campus-dev` (succès) et vérifiées : 3 fonctions, colonne `devoirs_minutes`, table `fiches_parents` avec sa politique, repère de 60 min en place.

## 2026-12-09 — Accueil : l'ordre des blocs se règle en glissant
- Dans « Personnaliser l'accueil », les flèches ↑ ↓ sont remplacées par une poignée ⋮⋮ qu'on fait glisser (souris, doigt, stylet) ; le bloc suit le pointeur et l'ordre est enregistré au lâcher. Clavier conservé : poignée, puis flèches ↑ et ↓ (accessibilité).
- Pas de migration. Cache SW v46. Tests écrans 434/434 (nouveau test de glisser-déposer).

## 2026-12-12 — Phase 2, étape 15 : espace familles (parents)
- Lancé sans le retour du directeur : réglages au plus prudent (espace fermé par défaut), points 93 à 98 ajoutés à `docs/A-VALIDER-AVEC-LE-DIRECTEUR.md`.
- Migration `0037_espace_familles_parents.sql` : compte parent lié à la fiche d'un responsable (`responsables_legaux.profil_id`, colonne protégée) ; accès seulement avec l'autorité parentale, compte actif, rôle parent, élève inscrit ; réglages `familles_ouvert`, `familles_justification_en_ligne`, `familles_moyenne_classe`, `familles_voir_punitions` (+ `bulletin_publie_familles` existant).
- Lecture par fonctions seulement (aucun accès direct des parents aux tables, vérifié table par table) : `mes_enfants`, `famille_accueil`, `famille_edt`, `cahier_eleve` (ouvert aux parents), `famille_notes` (évaluations « publiées aux familles »), `famille_vie_scolaire` (appels validés), `famille_carnet` + `famille_carnet_vu`, `famille_bulletins` + `famille_bulletin` (même calcul que `donnees_bulletins`, test d'égalité ; `bilan_competences_brut` interne). Aperçu par la direction (`est_admin`), jamais d'action en aperçu.
- Justification en ligne : table `justifications_familles`, `demander_justification` (parent), `justifications_en_attente` / `traiter_justifications` (vie scolaire) ; une absence réglée ailleurs (correction, fiche élève) clôt la demande.
- Comptes : `infos_invitation_parent`, `creer_compte_parent` (adresse du compte = adresse de la fiche), `passer_compte_actif`, `peut_gerer_compte` (comptes « parent seulement » : le CPE et la direction créent, donnent un lien, réactivent ; les assistants d'éducation peuvent seulement couper) ; fonction serveur `gerer-comptes` : action `inviter_parent`, désactivation par `passer_compte_actif`.
- Relecture indépendante (agent séparé, 164 fonctions appelées en tant que parent avec les identifiants d'un autre élève) : aucune fuite ni élévation de droits. Corrigé ensuite : message du carnet figé après le « vu » et nom du parent gardé (`lu_famille_par`), lien de connexion réservé au CPE et à la direction, retenues « demandées » masquées, demandes revérifiées au traitement (autorité retirée, élève parti), pas de justification d'un cours annulé ni hors de l'année, précision gardée pour « Autre motif ».
- Appli : `app/familles.js` (onglets famille, rangée unique pour un compte parent, choix de l'enfant, aperçu de la direction, réglages familles, onglet vie scolaire « Justifications des familles ») ; Responsables : « Créer l'accès parent », nouveau lien, désactiver / réactiver. Cache SW v47.
- Tests base 411/411 (18 nouveaux, dont « un parent ne lit aucune table »), écrans 459/459 (26 nouveaux : aperçu de la direction, réglages, accès parent, justifications, connexion d’un parent).
- **Pour installer sur le projet de test** : `0037`, puis relancer `acces_libre.sql` en entier, puis redéployer `gerer-comptes`. Sur le projet de test, l'accès libre ouvre tout à tout compte : l'isolement des familles n'y est pas visible, il est vérifié par les tests (sans accès libre).

## 2026-12-24 — Audit de sécurité complet (outil Cloudflare) et corrections
- Demande d'Ahmed : audit complet de l'appli avec `cloudflare/security-audit-skill`, puis correction. Compte rendu : `docs/AUDIT-2026-12.md`. 79 constats confirmés (aucun critique ni élevé), 7 écartés, aucune clé dans l'historique du dépôt.
- Migration `0038_audit_securite_complet.sql` : double authentification exigée par la base pour tout compte qui l'a activée ; un professeur ne lit la vie scolaire que de ses classes ; INE réservé (`ine_des_eleves`) ; décisions et bulletins validés figés ; accès parents confirmés par le CPE (adresse et élèves), `rattacher_compte_parent` ; remplaçant = professeur ; `couper_sessions` et `journaliser_compte` réservées à la fonction serveur.
- Appli : nouveau fichier `app/stockage.js` (copies et files hors ligne liées au compte) ; inactivité comptée aussi appli fermée ; mot de passe actuel demandé ; liens de connexion contrôlés ; exports protégés. `gerer-comptes` : sessions fermées, `LC_APP_URL` et `LC_ORIGINES` obligatoires. Cache SW v48.
- Relecture indépendante des corrections : 12 points trouvés et corrigés (le plus gênant : l'appel du jour était bloqué dès que le bulletin était validé avant la fin du trimestre).
- Les tests de la base tournent à une date fixe (`supabase/tests/horloge.mjs`, 10-12-2026) : ils échouaient pendant les vacances, faute de trimestre en cours.
- Tests : base 431/431 (20 nouveaux), écrans 471/471 (12 nouveaux), fonction serveur 23/23, correcteur 8, appréciations 15, emploi du temps 17.
- Points 99 à 102 ajoutés à `docs/A-VALIDER-AVEC-LE-DIRECTEUR.md`.
- **Pour installer sur le projet de test** : `0037`, `0038`, puis `acces_libre.sql` en entier, secrets `LC_APP_URL` et `LC_ORIGINES`, puis redéployer `gerer-comptes`.

## 2026-12-24 — Migrations 0037 et 0038 installées sur le projet de test
- `luqman-campus-dev` : `0037`, `0038`, `acces_libre.sql` en entier, variables `LC_APP_URL` et `LC_ORIGINES`, puis `gerer-comptes` redéployée.
- Vérifié : la base peut fermer les sessions (droit de suppression sur `auth.sessions`, `couper_sessions` appelable par la clé secrète seulement), INE illisible dans la table pour un compte connecté, écrans et fonctions principales répondent en ligne, `gerer-comptes` refuse une demande sans connexion.
- Pas encore vérifié : désactiver puis réactiver un vrai compte d'essai (il faut une connexion de la direction).
- Constaté, sans lien avec l'audit : en mode test sans connexion, « Chiffres du jour » est indisponible, car `accueil_chiffres` (0035) n'est pas dans `acces_libre.sql`.
