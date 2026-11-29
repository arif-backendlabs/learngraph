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

const output = new URL("../db/migrations/002_catalog_v1.sql", import.meta.url);
if (process.argv.includes("--check")) {
  if ((await readFile(output, "utf8")).replaceAll("\r\n", "\n") !== seed) {
    throw new Error("Reviewed seed differs from the checked-in migration");
  }
  console.log("Reviewed seed matches the migration.");
} else {
  await writeFile(output, seed);
}
