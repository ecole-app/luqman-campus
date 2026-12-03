# Registre des traitements — fiche « Luqmân Campus » (projet, à valider par le directeur et le DPD)

Article 30 du RGPD. Brouillon préparé à partir de ce que fait l'appli ; les choix juridiques (bases légales, durées) sont à confirmer par le délégué à la protection des données.

- **Responsable du traitement** : Collège Luqmân (Saint-Étienne), représenté par son directeur. *Adresse et contact à compléter.*
- **Délégué à la protection des données (DPD)** : *à désigner ou à indiquer (point 40).*
- **Nom du traitement** : Luqmân Campus — vie scolaire, évaluation et suivi pédagogique.

## Finalités
1. Suivi de l'assiduité : appel, absences, retards, sorties, justificatifs, dépôt des téléphones.
2. Discipline : punitions, sanctions, incidents, retenues.
3. Évaluation : notes, compétences du socle, appréciations, bulletins, relevés de notes, parcours éducatifs et engagements de l'élève, anciens bulletins (PDF des années précédentes), conseils de classe, bilans de fin de cycle.
4. Vie scolaire : passages à l'infirmerie, observations, rubriques de l'appel (oublis, travail non fait, valorisations), exclusions ponctuelles de cours, suivi de l'absentéisme (actions menées auprès des familles), carnet de correspondance, emploi du temps, agenda de l'établissement, absences et remplacements des professeurs (nature de l'absence, sans motif), services des professeurs (heures, sous-matières), cahier de textes, progressions.
5. Outils pédagogiques : mode de rendu et suivi des rendus de devoirs (par élève), visas du cahier de textes, ressources en liens, banque de QCM (sans donnée d'élève).
6. Dossier de l'élève : suivi annuel, socle du brevet, résultats Pix, orientation (vœux, proposition, décision) ; stages et entreprises ; rencontres parents-professeurs.
7. Gestion des comptes du personnel et sécurité (connexion, double authentification, journal d'audit).
8. Annuaires et réglages : annuaire de l'équipe, trombinoscope des élèves, coordonnées des responsables légaux, réglages personnels de notification et d'accessibilité.

## Bases légales (proposition)
- Contrat de scolarisation avec les familles (art. 6.1.b) pour l'évaluation et le suivi scolaire.
- Obligation légale (art. 6.1.c) pour le contrôle de l'assiduité (code de l'éducation, art. L. 131-8).
- Intérêt légitime (art. 6.1.f) pour la sécurité (journal d'audit, comptes).
- Passages à l'infirmerie (données de santé, art. 9) : *base à déterminer avec le DPD* (par exemple sauvegarde des intérêts vitaux, art. 9.2.c, pour l'urgence, et consentement ou contrat pour le reste).

## Personnes concernées et données
- **Élèves** : nom, prénom, date de naissance, INE, classe, groupe, photo (si autorisée), présences, retards, sorties (qui a autorisé, qui a récupéré l'élève), punitions, sanctions, incidents, observations, passages à l'infirmerie (motif, suite), notes, compétences, appréciations (bulletin et relevé), parcours éducatifs, engagements (délégué…), anciens bulletins (PDF), suivi « vu / fait » du cahier de textes.
- **Personnel** : nom, prénom, adresse électronique, rôles, enseignements, emploi du temps, indisponibilités, absences (nature : absence, formation, sortie, mission, autre ; jamais de motif de santé), pense-bête et réglages d'accueil (privés, non journalisés), dernière connexion, actions inscrites au journal d'audit.
- **Responsables légaux** : nom, prénom, téléphones, courriel, adresse, lien avec l'élève, autorité parentale, contact d'urgence ; saisis par la vie scolaire, lisibles de la vie scolaire et du professeur principal. Les familles n'ont pas encore de compte (espace familles, phase 2). Information des familles à faire avant toute vraie saisie.

## Destinataires
- Personnel de l'établissement, selon son rôle (direction, administration, CPE, vie scolaire (assistants d’éducation), professeurs, professeur principal) : droits contrôlés par la base de données.
- Élèves et familles : espace familles (phase 2), pour leurs propres données.

## Sous-traitants et hébergement
- **Supabase** (base de données, connexion, fonction serveur) : projet hébergé en Europe (*région à vérifier : Paris ou Francfort*). Contrat de sous-traitance (DPA) à signer dans le tableau de bord Supabase.
- **GitHub Pages** (Microsoft, États-Unis) : héberge le code de l'appli (aucune donnée d'élève), mais reçoit l'adresse IP des visiteurs. À examiner avec le DPD (cadre de transfert UE–États-Unis) ou remplacer par un hébergeur européen.
- Plus aucun appel à Google : les polices sont hébergées dans l'appli.

## Durées de conservation
Voir `docs/RGPD/durees-de-conservation.md` (réglables dans l'appli, purge manuelle).

## Sécurité (article 32)
Connexion par compte nominatif ; double authentification obligatoire pour la direction, l’administration, le CPE et la vie scolaire (contrôlée par la base) ; droits par rôle appliqués par la base (sécurité au niveau des lignes) ; aucune clé secrète dans le code ; journal d'audit non modifiable ; déconnexion après 30 minutes sans activité ; données de l'appareil effacées à la déconnexion ; comptes désactivés et bannis au départ ; sauvegardes quotidiennes (offre payante) ; audit interne de sécurité (`docs/AUDIT-2026-11.md`) ; audit externe recommandé (point 40).

## Droits des personnes
Accès, rectification, limitation, opposition (selon la base légale), effacement quand il s'applique : demande au directeur. *Procédure et délai (1 mois) à préciser dans les mentions d'information.*

## Analyse d'impact (AIPD)
Probablement nécessaire (données de mineurs, données de santé, suivi à grande échelle) : à mener avec le DPD avant l'ouverture de l'espace familles (point 40).
