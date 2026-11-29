DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'learngraph_app') THEN
    CREATE ROLE learngraph_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
  END IF;

  IF EXISTS (
    SELECT FROM pg_roles r WHERE r.rolname = 'learngraph_app'
      AND (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls
        OR EXISTS (SELECT FROM pg_auth_members m WHERE m.member = r.oid))
  ) THEN
    RAISE EXCEPTION 'learngraph_app must be a dedicated restricted role';
  END IF;
END $$;

CREATE SCHEMA learngraph;
REVOKE ALL ON SCHEMA learngraph FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA learngraph TO learngraph_app;

CREATE TABLE learngraph.catalog (
  version text PRIMARY KEY CHECK (version ~ '^catalog-v[1-9][0-9]*$'),
  source_digest text NOT NULL UNIQUE CHECK (source_digest ~ '^[a-f0-9]{64}$'),
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE learngraph.concept (
  catalog_version text NOT NULL REFERENCES learngraph.catalog,
  concept_slug text NOT NULL CHECK (concept_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (length(description) BETWEEN 1 AND 1000),
  PRIMARY KEY (catalog_version, concept_slug)
);

CREATE TABLE learngraph.objective (
  catalog_version text NOT NULL REFERENCES learngraph.catalog,
  objective_slug text NOT NULL CHECK (objective_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  summary text NOT NULL CHECK (length(summary) BETWEEN 1 AND 1000),
  PRIMARY KEY (catalog_version, objective_slug)
);

CREATE TABLE learngraph.objective_step (
  catalog_version text NOT NULL,
  objective_slug text NOT NULL,
  step_no integer NOT NULL CHECK (step_no > 0),
  concept_slug text NOT NULL,
  lesson jsonb NOT NULL CHECK (jsonb_typeof(lesson) = 'object' AND octet_length(lesson::text) <= 8192),
  PRIMARY KEY (catalog_version, objective_slug, step_no),
  FOREIGN KEY (catalog_version, objective_slug) REFERENCES learngraph.objective,
  FOREIGN KEY (catalog_version, concept_slug) REFERENCES learngraph.concept
);
CREATE INDEX objective_step_concept_idx ON learngraph.objective_step (catalog_version, concept_slug);

CREATE TABLE learngraph.learner_profile (
  owner_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('live', 'demo')),
  adult_ack_at timestamptz,
  preference text NOT NULL CHECK (preference IN ('direct', 'guided')),
  history_epoch bigint NOT NULL DEFAULT 0 CHECK (history_epoch >= 0),
  evidence_revision bigint NOT NULL DEFAULT 0 CHECK (evidence_revision >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((mode = 'live') = (adult_ack_at IS NOT NULL))
);

CREATE TABLE learngraph.learning_session (
  owner_id uuid NOT NULL REFERENCES learngraph.learner_profile ON DELETE CASCADE,
  session_id uuid NOT NULL DEFAULT gen_random_uuid(),
  catalog_version text NOT NULL,
  objective_slug text NOT NULL,
  policy_version text NOT NULL CHECK (policy_version ~ '^learning-v[1-9][0-9]*$'),
  history_epoch bigint NOT NULL CHECK (history_epoch >= 0),
  step integer NOT NULL CHECK (step > 0),
  state text NOT NULL DEFAULT 'active' CHECK (state = 'active'),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  create_key uuid NOT NULL,
  create_digest text NOT NULL CHECK (create_digest ~ '^[a-f0-9]{64}$'),
  started_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, session_id),
  UNIQUE (owner_id, create_key),
  FOREIGN KEY (catalog_version, objective_slug, step) REFERENCES learngraph.objective_step
);
CREATE INDEX learning_session_listing_idx ON learngraph.learning_session (owner_id, started_at DESC, session_id);
CREATE INDEX learning_session_step_idx ON learngraph.learning_session (catalog_version, objective_slug, step);

REVOKE ALL ON ALL TABLES IN SCHEMA learngraph FROM PUBLIC, anon, authenticated;
GRANT SELECT ON learngraph.objective, learngraph.objective_step TO learngraph_app;
GRANT SELECT, INSERT (owner_id, mode, adult_ack_at, preference), UPDATE (preference, updated_at)
  ON learngraph.learner_profile TO learngraph_app;
GRANT SELECT, INSERT (owner_id, catalog_version, objective_slug, policy_version, history_epoch, step, create_key, create_digest)
  ON learngraph.learning_session TO learngraph_app;

CREATE FUNCTION learngraph.is_live_owner(owner uuid) RETURNS boolean
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT owner::text = nullif(current_setting('request.jwt.claim.sub', true), '')
    AND owner::text = nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
    AND nullif(current_setting('request.jwt.claims', true), '')::jsonb -> 'is_anonymous' = 'false'::jsonb
$$;
REVOKE ALL ON FUNCTION learngraph.is_live_owner(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION learngraph.is_live_owner(uuid) TO learngraph_app;

ALTER TABLE learngraph.learner_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE learngraph.learner_profile FORCE ROW LEVEL SECURITY;
CREATE POLICY learner_profile_owner ON learngraph.learner_profile TO learngraph_app
  USING (learngraph.is_live_owner(owner_id) AND mode = 'live')
  WITH CHECK (learngraph.is_live_owner(owner_id) AND mode = 'live');

ALTER TABLE learngraph.learning_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE learngraph.learning_session FORCE ROW LEVEL SECURITY;
CREATE POLICY learning_session_owner ON learngraph.learning_session TO learngraph_app
  USING (
    learngraph.is_live_owner(owner_id) AND EXISTS (
      SELECT FROM learngraph.learner_profile p
      WHERE p.owner_id = learning_session.owner_id AND p.history_epoch = learning_session.history_epoch
    )
  )
  WITH CHECK (
    learngraph.is_live_owner(owner_id) AND EXISTS (
      SELECT FROM learngraph.learner_profile p
      WHERE p.owner_id = learning_session.owner_id AND p.history_epoch = learning_session.history_epoch
    )
  );
