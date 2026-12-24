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
- ~~Correcteur hors ligne dans les appréciations de l’appli réelle~~ : fait le 7-12-2026 (bouton Corriger, Corriger toutes, mots à vérifier).
- ~~Visuel de la démo dans l’appli finale~~ : fait le 7-12-2026 (accueil « Bonjour » + 4 chiffres du jour + raccourcis, menu principal en une rangée + « Tout »). Reste : test sur un vrai téléphone.
- ~~Charge de travail des devoirs~~ : fait le 7-12-2026 (durée estimée dans le cahier de textes, charge du jour affichée à la saisie, total par jour et alerte dans « Devoirs de la semaine »). Repère de 60 min par jour à valider avec le directeur.
- **[C]** Accueil : glisser-déposer des cartes, nouvelles cartes (raccourcis, devoirs de la semaine).
- **[B]** Sortie pédagogique : règle propre (élèves absents du cours sans que ce soit une absence).
- **[B]** Alignement des demi-journées (point 55, **dir.**).
- **[B]** Emploi du temps en semaines A/B sur plusieurs semaines ; salles et matériel dans l'emploi du temps (conflits de salle).
- **[C]** Les heures sont affichées dans le fuseau du navigateur : forcer l'heure de Paris partout.
- **[C]** Test sur un vrai téléphone (iPhone et Android) : jamais fait, seulement des tests automatiques.

- **[C]** Passer `html2pdf` de 0.10.3 à 0.14 (librairie qui fabrique les PDF des bulletins, versions récentes de jsPDF) et `puppeteer-core` à la version 26 (tests seulement), avec contrôle visuel des PDF.
- **[B]** Politique de sécurité du contenu (CSP) : une protection de plus contre l'injection de code, à mettre avec le nouveau domaine.

## 5. Phase 2 (espace familles et élèves)
- ~~Comptes parents et espace parents en lecture~~ (étape 15, 12-12-2026) : accueil, emploi du temps, cahier de textes, notes publiées, absences avec justification en ligne, carnet avec « vu », bulletins publiés, aperçu de la direction.
- Restes de l'étape 15 : un parent qui a déjà un compte du personnel (adresse déjà utilisée) ne peut pas recevoir l'accès parent sur ce compte ; fichiers joints du cahier de textes non téléchargeables par les parents ; agenda de l'établissement (vacances, réunions) non montré aux familles ; prévenir d'une absence à venir ; thème et taille du texte (Préférences) non proposés aux parents ; badge du nombre de justifications en attente pour la vie scolaire ; comptes parents à couper automatiquement au départ de l'élève ; bulletin d'une période passée recalculé avec la classe actuelle si l'élève a changé de classe ; liens d'accès envoyés par courriel plutôt qu'affichés (quand la messagerie du collège sera branchée).
- Comptes élèves, consentements (photos), information des familles.
- Dépôt de copies par les élèves, passation des QCM (la banque existe, pas la passation).
- Communication : casier numérique, informations et sondages, discussions, rendez-vous choisis par les familles.
- Envoi réel des notifications (voir 3).

## 6. Mise en service (étape 0b) — rappel
- Retirer `supabase/dev_only/` et appliquer les migrations sur la base de production.
- Aucune vraie donnée d'élève avant : registre, information des familles, DPD (voir `docs/ETAPE-0B.md`, `docs/MISE-EN-SERVICE.md`).

## 7. De ton côté (Ahmed)
- Réglage « URL Configuration » de Supabase quand le nouveau domaine sera prêt ; premier test de connexion réel.
- Protéger `main` sur GitHub et activer la double authentification du compte ; désactiver l'inscription ouverte de Supabase.
- Passer avec le directeur les points 1 à 102 de `A-VALIDER-AVEC-LE-DIRECTEUR.md`.
- Installer sur le projet de test quand le PC est connecté : `0037`, `0038`, puis `acces_libre.sql` en entier, puis redéployer `gerer-comptes` avec les secrets `LC_APP_URL` et `LC_ORIGINES`.
