-- Generated from content/v1/entry.json by node scripts/seed.mjs.
SET LOCAL standard_conforming_strings = on;

INSERT INTO learngraph.catalog (version, source_digest)
  VALUES ('catalog-v1', 'dc25478cffe0826f68db62dbf77bc48169dde5a7fb0e5d3ae606392280dfd42a');
INSERT INTO learngraph.concept (catalog_version, concept_slug, label, description)
  VALUES ('catalog-v1', 'hash', 'Hash functions and positions', 'Map keys and node tokens into the same bounded set of positions.');
INSERT INTO learngraph.objective (catalog_version, objective_slug, title, summary)
  VALUES ('catalog-v1', 'consistent-hashing', 'Consistent hashing', 'Learn how a hash ring assigns keys to nodes and why the ring helps when nodes change.');
INSERT INTO learngraph.objective_step (catalog_version, objective_slug, step_no, concept_slug, lesson)
  VALUES ('catalog-v1', 'consistent-hashing', '1', 'hash', '{"title":"Place a key on the ring","summary":"Hash keys and node tokens into the same range. Treat those positions as a circle. A key goes to the first node at or clockwise from its position.","example":{"introduction":"Take a ring numbered 0 through 99 with nodes at 10, 30 and 70. A key hashes to position 25.","steps":["Put the key at position 25. The node positions stay fixed.","Move clockwise toward higher positions. The first node you reach is 30, so it owns this key."]},"hint":"Scan for the first node at or above the key position. If you pass the last node, continue from the start of the ring."}');
