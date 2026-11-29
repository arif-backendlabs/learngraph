import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { z } from "zod";

const slug = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const title = z.string().min(1).max(120);
const paragraph = z.string().min(1).max(1000);
const schema = z.strictObject({
  catalogVersion: z.string().regex(/^catalog-v[1-9][0-9]*$/),
  policyVersion: z.string().regex(/^learning-v[1-9][0-9]*$/),
  objective: z.strictObject({ slug, title, summary: paragraph }),
  concept: z.strictObject({ slug, label: title, description: paragraph }),
  step: z.literal(1),
  lesson: z.strictObject({
    title,
    summary: paragraph,
    example: z.strictObject({ introduction: paragraph, steps: z.array(paragraph).min(1).max(5) }),
    hint: paragraph,
  }),
});
const cachingSchema = z.strictObject({
  catalogVersion: z.literal("catalog-v2"),
  objective: schema.shape.objective,
  concepts: z.array(schema.shape.concept).length(5),
  path: z.array(slug).length(5),
  rationales: z.array(paragraph).length(4),
  step: schema.shape.step,
  lesson: schema.shape.lesson,
}).refine(({ concepts, path }) => new Set(path).size === path.length &&
  concepts.every(({ slug }, index) => slug === path[index]), "The required path must visit its reviewed concepts once in order.");

const source = await readFile(new URL("../content/v1/entry.json", import.meta.url), "utf8");
const entry = schema.parse(JSON.parse(source));
const digest = createHash("sha256").update(JSON.stringify(entry)).digest("hex");
const sql = (...values) => values.map((value) => "'" + String(value).replaceAll("'", "''") + "'").join(", ");
const seed = `-- Generated from content/v1/entry.json by node scripts/seed.mjs.
SET LOCAL standard_conforming_strings = on;

INSERT INTO learngraph.catalog (version, source_digest)
  VALUES (${sql(entry.catalogVersion, digest)});
INSERT INTO learngraph.concept (catalog_version, concept_slug, label, description)
  VALUES (${sql(entry.catalogVersion, entry.concept.slug, entry.concept.label, entry.concept.description)});
INSERT INTO learngraph.objective (catalog_version, objective_slug, title, summary)
  VALUES (${sql(entry.catalogVersion, entry.objective.slug, entry.objective.title, entry.objective.summary)});
INSERT INTO learngraph.objective_step (catalog_version, objective_slug, step_no, concept_slug, lesson)
  VALUES (${sql(entry.catalogVersion, entry.objective.slug, entry.step, entry.concept.slug, JSON.stringify(entry.lesson))});
`;

const caching = cachingSchema.parse(JSON.parse(await readFile(new URL("../content/v2/caching.json", import.meta.url), "utf8")));
const cachingDigest = createHash("sha256").update(JSON.stringify({ entry, caching })).digest("hex");
const cachingSeed = `-- Generated from content/v1/entry.json and content/v2/caching.json by node scripts/seed.mjs.
-- Publish the expanded preview alongside the original catalog.
SET LOCAL standard_conforming_strings = on;

INSERT INTO learngraph.catalog (version, source_digest) VALUES (${sql(caching.catalogVersion, cachingDigest)});
INSERT INTO learngraph.concept (catalog_version, concept_slug, label, description) VALUES
${[entry.concept, ...caching.concepts].map((concept) => `  (${sql(caching.catalogVersion, concept.slug, concept.label, concept.description)})`).join(",\n")};
INSERT INTO learngraph.concept_edge (catalog_version, dependent_slug, prerequisite_slug, kind, rationale) VALUES
${caching.rationales.map((rationale, i) => `  (${sql(caching.catalogVersion, caching.path[i], caching.path[i + 1], "required", rationale)})`).join(",\n")},
  (${sql(caching.catalogVersion, "wraparound", entry.concept.slug, "required", "Node and key positions must share a bounded ring for wraparound to apply.")});
INSERT INTO learngraph.objective (catalog_version, objective_slug, title, summary) VALUES
  (${sql(caching.catalogVersion, entry.objective.slug, entry.objective.title, entry.objective.summary)}),
  (${sql(caching.catalogVersion, caching.objective.slug, caching.objective.title, caching.objective.summary)});
INSERT INTO learngraph.objective_step (catalog_version, objective_slug, step_no, concept_slug, lesson) VALUES
  (${sql(caching.catalogVersion, entry.objective.slug, entry.step, entry.concept.slug, JSON.stringify(entry.lesson))}),
  (${sql(caching.catalogVersion, caching.objective.slug, caching.step, caching.path[0], JSON.stringify(caching.lesson))});
`;

for (const [filename, contents] of [["002_catalog_v1.sql", seed], ["004_caching_preview.sql", cachingSeed]]) {
  const output = new URL(`../db/migrations/${filename}`, import.meta.url);
  if (process.argv.includes("--check")) {
    if ((await readFile(output, "utf8")).replaceAll("\r\n", "\n") !== contents) {
      throw new Error(`Reviewed seed differs from ${filename}`);
    }
    console.log(`Reviewed seed matches ${filename}.`);
  } else {
    await writeFile(output, contents);
  }
}
