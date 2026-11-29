ALTER TABLE learngraph.learning_session
  DROP CONSTRAINT learning_session_state_check,
  ADD COLUMN closed_at timestamptz,
  ADD CONSTRAINT learning_session_lifecycle_check CHECK (
    (state = 'active' AND closed_at IS NULL) OR (state = 'closed' AND closed_at IS NOT NULL)
  ),
  ADD UNIQUE (owner_id, session_id, catalog_version, objective_slug, step);

CREATE TABLE learngraph.concept_edge (
  catalog_version text NOT NULL,
  dependent_slug text NOT NULL,
  prerequisite_slug text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('required', 'related')),
  rationale text NOT NULL CHECK (length(rationale) BETWEEN 1 AND 1000),
  PRIMARY KEY (catalog_version, dependent_slug, prerequisite_slug),
  FOREIGN KEY (catalog_version, dependent_slug) REFERENCES learngraph.concept,
  FOREIGN KEY (catalog_version, prerequisite_slug) REFERENCES learngraph.concept,
  CHECK (dependent_slug <> prerequisite_slug)
);
CREATE INDEX concept_edge_prerequisite_idx ON learngraph.concept_edge (catalog_version, prerequisite_slug);

CREATE TABLE learngraph.issued_question (
  owner_id uuid NOT NULL,
  session_id uuid NOT NULL,
  question_id uuid NOT NULL DEFAULT gen_random_uuid(),
  catalog_version text NOT NULL,
  objective_slug text NOT NULL,
  step integer NOT NULL,
  concept_slug text NOT NULL,
  family_id text NOT NULL CHECK (family_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  rubric_version text NOT NULL CHECK (rubric_version ~ '^reviewed-v[1-9][0-9]*$'),
  purpose text NOT NULL CHECK (purpose IN ('diagnostic', 'verification')),
  prompt text NOT NULL CHECK (length(prompt) BETWEEN 1 AND 2000),
  issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  assisted_at timestamptz,
  PRIMARY KEY (owner_id, session_id, question_id),
  UNIQUE (owner_id, session_id),
  UNIQUE (owner_id, session_id, question_id, catalog_version),
  FOREIGN KEY (owner_id, session_id, catalog_version, objective_slug, step)
    REFERENCES learngraph.learning_session (owner_id, session_id, catalog_version, objective_slug, step) ON DELETE CASCADE,
  FOREIGN KEY (catalog_version, concept_slug) REFERENCES learngraph.concept,
  CHECK (assisted_at >= issued_at)
);
CREATE INDEX issued_question_concept_idx ON learngraph.issued_question (catalog_version, concept_slug);

CREATE TABLE learngraph.attempt (
  owner_id uuid NOT NULL,
  attempt_id uuid NOT NULL DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  question_id uuid NOT NULL,
  catalog_version text NOT NULL,
  payload_digest text NOT NULL CHECK (payload_digest ~ '^[a-f0-9]{64}$'),
  result text NOT NULL CHECK (length(result) BETWEEN 1 AND 500),
  reasoning text NOT NULL CHECK (length(reasoning) <= 1200),
  assisted boolean NOT NULL,
  feedback_text text NOT NULL CHECK (length(feedback_text) BETWEEN 1 AND 2000),
  reviewed_solution text NOT NULL CHECK (length(reviewed_solution) BETWEEN 1 AND 2000),
  submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (owner_id, attempt_id),
  UNIQUE (owner_id, session_id, question_id),
  UNIQUE (owner_id, attempt_id, catalog_version),
  FOREIGN KEY (owner_id, session_id, question_id, catalog_version)
    REFERENCES learngraph.issued_question (owner_id, session_id, question_id, catalog_version) ON DELETE CASCADE
);

CREATE TABLE learngraph.evidence (
  owner_id uuid NOT NULL,
  evidence_id uuid NOT NULL DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL,
  catalog_version text NOT NULL,
  concept_slug text NOT NULL,
  assessed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  result_verdict text NOT NULL CHECK (result_verdict IN ('correct', 'partial', 'incorrect', 'ambiguous')),
  reasoning_verdict text NOT NULL CHECK (reasoning_verdict IN ('correct', 'partial', 'incorrect', 'ambiguous')),
  misconception_code text,
  excerpt text,
  PRIMARY KEY (owner_id, evidence_id),
  UNIQUE (owner_id, attempt_id, catalog_version, concept_slug),
  FOREIGN KEY (owner_id, attempt_id, catalog_version)
    REFERENCES learngraph.attempt (owner_id, attempt_id, catalog_version) ON DELETE CASCADE,
  FOREIGN KEY (catalog_version, concept_slug) REFERENCES learngraph.concept,
  CHECK ((misconception_code IS NULL AND excerpt IS NULL) OR
    (misconception_code IS NOT NULL AND length(excerpt) BETWEEN 1 AND 1200 AND excerpt IS NOT NULL AND reasoning_verdict = 'incorrect'))
);
CREATE INDEX evidence_concept_recent_idx ON learngraph.evidence (owner_id, concept_slug, assessed_at DESC, evidence_id DESC);
CREATE INDEX evidence_recent_idx ON learngraph.evidence (owner_id, assessed_at DESC, evidence_id DESC);
CREATE INDEX evidence_concept_fk_idx ON learngraph.evidence (catalog_version, concept_slug);

CREATE TABLE learngraph.session_operation (
  owner_id uuid NOT NULL,
  session_id uuid NOT NULL,
  operation_key uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('assessment', 'activity')),
  request_digest text NOT NULL CHECK (request_digest ~ '^[a-f0-9]{64}$'),
  question_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, session_id, operation_key),
  FOREIGN KEY (owner_id, session_id) REFERENCES learngraph.learning_session ON DELETE CASCADE,
  FOREIGN KEY (owner_id, session_id, question_id) REFERENCES learngraph.issued_question ON DELETE CASCADE
);

CREATE TABLE learngraph.recommendation (
  owner_id uuid NOT NULL,
  session_id uuid NOT NULL,
  decision_id uuid NOT NULL DEFAULT gen_random_uuid(),
  target_concept text NOT NULL,
  concept_path text[] NOT NULL CHECK (cardinality(concept_path) BETWEEN 1 AND 12),
  reason_code text NOT NULL CHECK (reason_code IN ('relevant-gap', 'relevant-insufficient', 'relevant-unassessed', 'prerequisite-supported')),
  offer_state text NOT NULL CHECK (offer_state IN ('offered', 'taken', 'skipped', 'advanced')),
  evidence_revision bigint NOT NULL CHECK (evidence_revision >= 0),
  decided_at timestamptz NOT NULL DEFAULT now(),
  recheck_at timestamptz,
  PRIMARY KEY (owner_id, session_id),
  FOREIGN KEY (owner_id, session_id) REFERENCES learngraph.learning_session ON DELETE CASCADE
);

CREATE TABLE learngraph.recommendation_evidence (
  owner_id uuid NOT NULL,
  session_id uuid NOT NULL,
  evidence_id uuid NOT NULL,
  PRIMARY KEY (owner_id, session_id, evidence_id),
  FOREIGN KEY (owner_id, session_id) REFERENCES learngraph.recommendation ON DELETE CASCADE,
  FOREIGN KEY (owner_id, evidence_id) REFERENCES learngraph.evidence ON DELETE CASCADE
);
CREATE INDEX recommendation_evidence_evidence_idx ON learngraph.recommendation_evidence (owner_id, evidence_id);

DO $$
DECLARE relation regclass;
DECLARE ownership text;
BEGIN
  FOREACH relation IN ARRAY ARRAY[
    'learngraph.issued_question'::regclass, 'learngraph.attempt'::regclass, 'learngraph.evidence'::regclass,
    'learngraph.session_operation'::regclass, 'learngraph.recommendation'::regclass,
    'learngraph.recommendation_evidence'::regclass
  ] LOOP
    EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', relation);
    -- Referenced attempt/session policies also require the current history epoch.
    IF relation = 'learngraph.evidence'::regclass THEN
      ownership := format('EXISTS (SELECT FROM learngraph.attempt a WHERE (a.owner_id, a.attempt_id) = (%1$s.owner_id, %1$s.attempt_id))', relation);
    ELSE
      ownership := format('EXISTS (SELECT FROM learngraph.learning_session s WHERE (s.owner_id, s.session_id) = (%1$s.owner_id, %1$s.session_id))', relation);
    END IF;
    EXECUTE format('CREATE POLICY live_owner ON %s TO learngraph_app
      USING (learngraph.is_live_owner(owner_id) AND %s)
      WITH CHECK (learngraph.is_live_owner(owner_id) AND %s)', relation, ownership, ownership);
    EXECUTE format('REVOKE ALL ON %s FROM PUBLIC, anon, authenticated', relation);
  END LOOP;
END $$;

REVOKE ALL ON learngraph.concept_edge FROM PUBLIC, anon, authenticated;
GRANT SELECT ON learngraph.concept, learngraph.concept_edge TO learngraph_app;
GRANT UPDATE (evidence_revision) ON learngraph.learner_profile TO learngraph_app;
GRANT UPDATE (revision, state, closed_at) ON learngraph.learning_session TO learngraph_app;
GRANT SELECT, INSERT (owner_id, session_id, catalog_version, objective_slug, step, concept_slug, family_id, rubric_version, purpose, prompt),
  UPDATE (assisted_at) ON learngraph.issued_question TO learngraph_app;
GRANT SELECT, INSERT (owner_id, session_id, question_id, catalog_version, payload_digest, result, reasoning, assisted, feedback_text, reviewed_solution)
  ON learngraph.attempt TO learngraph_app;
GRANT SELECT, INSERT (owner_id, attempt_id, catalog_version, concept_slug, result_verdict, reasoning_verdict, misconception_code, excerpt)
  ON learngraph.evidence TO learngraph_app;
GRANT SELECT, INSERT (owner_id, session_id, operation_key, kind, request_digest, question_id)
  ON learngraph.session_operation TO learngraph_app;
GRANT SELECT, INSERT (owner_id, session_id, target_concept, concept_path, reason_code, offer_state, evidence_revision, recheck_at),
  UPDATE (reason_code, offer_state, evidence_revision, recheck_at, decided_at) ON learngraph.recommendation TO learngraph_app;
GRANT SELECT, INSERT (owner_id, session_id, evidence_id), DELETE ON learngraph.recommendation_evidence TO learngraph_app;
