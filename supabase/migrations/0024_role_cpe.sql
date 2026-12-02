-- Luqmân Campus — rôle « cpe » (conseiller principal d'éducation).
-- Cette migration ne fait qu'ajouter la valeur : Postgres interdit de se servir d'une valeur d'énumération
-- dans la transaction qui l'a créée. Les droits du CPE sont dans 0025_cpe_droits.sql (à installer ensuite).
alter type public.role_app add value if not exists 'cpe' before 'vie_scolaire';
