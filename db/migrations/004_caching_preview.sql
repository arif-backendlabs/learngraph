-- Generated from content/v1/entry.json and content/v2/caching.json by node scripts/seed.mjs.
-- Publish the expanded preview alongside the original catalog.
SET LOCAL standard_conforming_strings = on;

INSERT INTO learngraph.catalog (version, source_digest) VALUES ('catalog-v2', '88afb4a7564b33dc2c27788611c4be256ba3a85a4c1dabd8d43356f97d4a1770');
INSERT INTO learngraph.concept (catalog_version, concept_slug, label, description) VALUES
  ('catalog-v2', 'hash', 'Hash functions and positions', 'Map keys and node tokens into the same bounded set of positions.'),
  ('catalog-v2', 'cache-change', 'Cache-node addition or removal', 'Predict changes to cache routing when a node joins or leaves.'),
  ('catalog-v2', 'cache-assignment', 'Cache-node assignment', 'Route a key to its owner on the configured cache ring.'),
  ('catalog-v2', 'ownership', 'Key ownership', 'Identify the clockwise interval owned by a token.'),
  ('catalog-v2', 'traversal', 'Clockwise ring traversal', 'Find the first token clockwise from the key.'),
  ('catalog-v2', 'wraparound', 'Wraparound', 'Continue past the end of the ring from its beginning.');
INSERT INTO learngraph.concept_edge (catalog_version, dependent_slug, prerequisite_slug, kind, rationale) VALUES
  ('catalog-v2', 'cache-change', 'cache-assignment', 'required', 'To predict what changes, first determine how keys are assigned to cache nodes.'),
  ('catalog-v2', 'cache-assignment', 'ownership', 'required', 'A cache client using consistent hashing routes a key to the token that owns it.'),
  ('catalog-v2', 'ownership', 'traversal', 'required', 'An owner is the first token reached clockwise from a key.'),
  ('catalog-v2', 'traversal', 'wraparound', 'required', 'Clockwise traversal can cross zero before it finds the next token.'),
  ('catalog-v2', 'wraparound', 'hash', 'required', 'Node and key positions must share a bounded ring for wraparound to apply.');
INSERT INTO learngraph.objective (catalog_version, objective_slug, title, summary) VALUES
  ('catalog-v2', 'consistent-hashing', 'Consistent hashing', 'Learn how a hash ring assigns keys to nodes and why the ring helps when nodes change.'),
  ('catalog-v2', 'distributed-caching', 'Distributed caching', 'Predict how consistent hashing changes key routing when a cache node joins.');
INSERT INTO learngraph.objective_step (catalog_version, objective_slug, step_no, concept_slug, lesson) VALUES
  ('catalog-v2', 'consistent-hashing', '1', 'hash', '{"title":"Place a key on the ring","summary":"Hash keys and node tokens into the same range. Treat those positions as a circle. A key goes to the first node at or clockwise from its position.","example":{"introduction":"Take a ring numbered 0 through 99 with nodes at 10, 30 and 70. A key hashes to position 25.","steps":["Put the key at position 25. The node positions stay fixed.","Move clockwise toward higher positions. The first node you reach is 30, so it owns this key."]},"hint":"Scan for the first node at or above the key position. If you pass the last node, continue from the start of the ring."}'),
  ('catalog-v2', 'distributed-caching', '1', 'cache-change', '{"title":"Route keys after a cache node joins","summary":"When a new node joins a cache ring, it takes ownership of the keys just after its predecessor through its own position. Other keys keep their owners when the old tokens stay fixed.","example":{"introduction":"A ring runs from 0 through 99 with cache nodes at 15, 45 and 75. A new node joins at 35.","steps":["The predecessor of 35 is 15. Node 35 takes the positions after 15 through 35 from node 45.","Key 28 now routes to 35. Key 42 still routes to 45. A change in routing can cause a cache miss."]},"hint":"Locate the new node and its immediate predecessor. Follow the ring clockwise between them."}');
