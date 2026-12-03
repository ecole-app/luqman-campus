# Améliorations possibles (liste groupée)

Tout ce qui est connu et pas encore fait, regroupé par thème. Mis à jour le 3-12-2026, après les étapes 13 et 14 et la migration `0031` (corrections mineures : rendus du cahier, limite QCM, année active du dossier, suppression des entreprises, rencontres figées, professeur principal, orientation atomique, saisies conservées après erreur).
Légende : **[A]** à faire d'abord (petit, utile) · **[B]** utile, plus gros · **[C]** confort ou plus tard · **(dir.)** demande une décision du directeur (voir `A-VALIDER-AVEC-LE-DIRECTEUR.md`).

## 1. Restes de l'étape 12 (relecture, à vérifier)
- **[C]** QCM et ressources : pas de dossiers ni d'étiquettes, pas de recherche, pas d'import/export.

## 2. Restes de l'étape 13 (relecture indépendante, non corrigés)
- **[B]** `entreprises_stage` n'est dans aucune règle de purge (contacts professionnels sans limite de durée). **(dir.)** durée (point 83).
- **[C]** Journal d'audit : la copie du projet d'accompagnement et de l'orientation y reste 12 mois. À signaler au DPD.
- **[B]** Import du fichier Pix Orga ; épreuves du brevet et leurs notes ; historique des classes d'une année à l'autre ; choix des créneaux par les familles (phase 2).

## 3. Étape 14 (annuaires, responsables, préférences)
- **[B]** Notifications : aucun envoi n'existe. À faire en phase 2 (courriel ou notification du navigateur) en respectant `notifications_autorisees`.
- **[B]** Responsables : import depuis un fichier (CSV de l'établissement) ; fratries (un responsable lié à plusieurs enfants depuis la fiche) ; recherche d'un responsable existant avant d'en créer un (évite les doublons).
- **[C]** Annuaire : photos et courriels du personnel (si accord) ; filtre par matière ou par classe ; impression du trombinoscope. **(dir.)** points 86 à 90.
- **[C]** Langue : seul le français existe ; autres langues pour les familles à décider (point 49). Vraie police pour dyslexiques (OpenDyslexic) à embarquer.

## 4. Emploi du temps, calendrier et vie scolaire
- **[B]** Correcteur d'orthographe hors ligne dans les appréciations de l'appli réelle (déjà fait dans la démo, dossier `correcteur/`). Grammaire complète (LanguageTool) : possible, mais le texte partirait vers un service externe, donc à valider avec le directeur.
- **[A, voulu pour la version finale]** Visuel de la démo (maquettes) dans l'appli finale : accueil « Bonjour » avec 4 chiffres (absents, retards, téléphones au coffre, moyenne) et raccourcis, menu simplifié en une rangée (Accueil, Appel, Téléphones, Notes, Appréciations, Emploi du temps, Mon espace, puis Élèves et Administration). Le style (couleurs, titres, cartes) est déjà repris ; reste l'organisation. À faire avant la mise en service (étape 0b), Opus en effort élevé.
- **[B]** Charge de travail : durée estimée de chaque devoir (cahier de textes) et total par jour et par classe, pour éviter les semaines surchargées (existe dans Pronote, pas encore ici).
- **[C]** Accueil : glisser-déposer des cartes, nouvelles cartes (raccourcis, devoirs de la semaine).
- **[B]** Sortie pédagogique : règle propre (élèves absents du cours sans que ce soit une absence).
- **[B]** Alignement des demi-journées (point 55, **dir.**).
- **[B]** Emploi du temps en semaines A/B sur plusieurs semaines ; salles et matériel dans l'emploi du temps (conflits de salle).
- **[C]** Les heures sont affichées dans le fuseau du navigateur : forcer l'heure de Paris partout.
- **[C]** Test sur un vrai téléphone (iPhone et Android) : jamais fait, seulement des tests automatiques.

## 5. Phase 2 (espace familles et élèves)
- Comptes élèves et parents, consentements (photos), information des familles.
- Dépôt de copies par les élèves, passation des QCM (la banque existe, pas la passation).
- Communication : casier numérique, informations et sondages, discussions, rendez-vous choisis par les familles.
- Envoi réel des notifications (voir 3).

## 6. Mise en service (étape 0b) — rappel
- Retirer `supabase/dev_only/` et appliquer les migrations sur la base de production.
- Aucune vraie donnée d'élève avant : registre, information des familles, DPD (voir `docs/ETAPE-0B.md`, `docs/MISE-EN-SERVICE.md`).

## 7. De ton côté (Ahmed)
- Réglage « URL Configuration » de Supabase quand le nouveau domaine sera prêt ; premier test de connexion réel.
- Protéger `main` sur GitHub et activer la double authentification du compte ; désactiver l'inscription ouverte de Supabase.
- Passer avec le directeur les points 1 à 90 de `A-VALIDER-AVEC-LE-DIRECTEUR.md`.
- Installer les migrations en attente quand le PC est connecté : `0029`, `0030`, puis `acces_libre.sql` en entier.
