# Améliorations possibles (liste groupée)

Tout ce qui est connu et pas encore fait, regroupé par thème. Mis à jour le 3-12-2026, après les étapes 13 et 14.
Légende : **[A]** à faire d'abord (petit, utile) · **[B]** utile, plus gros · **[C]** confort ou plus tard · **(dir.)** demande une décision du directeur (voir `A-VALIDER-AVEC-LE-DIRECTEUR.md`).

## 1. Restes de l'étape 12 (relecture, à vérifier)
- **[A]** `rendu_mode` : le professeur peut le modifier directement (politique `cahier_ecriture`) sans effacer les marques de rendus déjà saisies. Ajouter un déclencheur qui vide ou signale les marques quand le mode passe à « papier » ou « aucun ».
- **[A]** Les marques de `rendus_devoirs` survivent à la suppression de la ligne du cahier : elles réapparaissent si le cahier est réécrit en « papier ». Les supprimer avec la ligne (ou clé étrangère en cascade).
- **[A]** Limite de 60 questions par QCM : contrôlée par un simple comptage, sans verrou. Deux ajouts simultanés peuvent dépasser. Verrouiller (`for update` sur la banque) dans le déclencheur.
- **[C]** QCM et ressources : pas de dossiers ni d'étiquettes, pas de recherche, pas d'import/export.

## 2. Restes de l'étape 13 (relecture indépendante, non corrigés)
- **[A]** Front, stages : changer la classe dans le formulaire réécrit le brouillon sans relire les champs (dates, tuteur, observations perdus). Même défaut dans le dossier de l'élève après une erreur d'enregistrement.
- **[A]** Front, orientation : l'enregistrement fait 3 requêtes de vœux puis la décision ; une erreur au milieu laisse un enregistrement partiel, et un enregistrement vide crée une ligne vide. Passer par une fonction unique en base.
- **[A]** Front, stages : l'erreur « plus de 60 jours » s'affiche brute (« violates check constraint »). Traduire les erreurs de contraintes.
- **[B]** Écriture sur une année passée : un professeur principal peut écrire socle, Pix ou orientation sur une année clôturée (l'année n'est remplacée que si elle est nulle). Limiter à l'année active (sauf direction).
- **[B]** Entreprises de stage : tout professeur principal peut supprimer toutes les entreprises. Réserver la suppression à la vie scolaire, ou au créateur.
- **[B]** `entreprises_stage` n'est dans aucune règle de purge (contacts professionnels sans limite de durée). **(dir.)** durée (point 83).
- **[B]** Rencontres : la vie scolaire peut changer durée, début ou classe d'une rencontre qui a déjà des rendez-vous (ils disparaissent de la grille). Interdire ces changements s'il existe des rendez-vous. Accepte aussi une rencontre dont la date est passée.
- **[B]** Professeur principal : le droit repose sur `classes.prof_principal_id` ; si un assistant d'éducation est désigné professeur principal, il obtient le dossier complet. Contrôler la désignation (rôle professeur obligatoire).
- **[C]** Journal d'audit : la copie du projet d'accompagnement et de l'orientation y reste 12 mois. À signaler au DPD.
- **[B]** Import du fichier Pix Orga ; épreuves du brevet et leurs notes ; historique des classes d'une année à l'autre ; choix des créneaux par les familles (phase 2).

## 3. Étape 14 (annuaires, responsables, préférences)
- **[B]** Notifications : aucun envoi n'existe. À faire en phase 2 (courriel ou notification du navigateur) en respectant `notifications_autorisees`.
- **[B]** Responsables : import depuis un fichier (CSV de l'établissement) ; fratries (un responsable lié à plusieurs enfants depuis la fiche) ; recherche d'un responsable existant avant d'en créer un (évite les doublons).
- **[C]** Annuaire : photos et courriels du personnel (si accord) ; filtre par matière ou par classe ; impression du trombinoscope. **(dir.)** points 86 à 90.
- **[C]** Langue : seul le français existe ; autres langues pour les familles à décider (point 49). Vraie police pour dyslexiques (OpenDyslexic) à embarquer.

## 4. Emploi du temps, calendrier et vie scolaire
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
