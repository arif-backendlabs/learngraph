import { z } from "zod";

export const preference = z.enum(["direct", "guided"]);
export const profileInput = z.strictObject({
  adultAcknowledged: z.boolean().optional(),
  preference,
});
export const objectiveSlug = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const startInput = z.strictObject({ objectiveSlug });

export type ProfileInput = z.infer<typeof profileInput>;
export type Preference = z.infer<typeof preference>;

export type Profile = {
  mode: "live";
  adultAcknowledged: boolean;
  preference: Preference;
  historyVersion: string;
};

export type Objective = { slug: string; title: string; summary: string };
export type Lesson = {
  source: "reviewed";
  title: string;
  summary: string;
  example: { introduction: string; steps: string[] };
  hint: string;
};
export type Activity = {
  id: string;
  kind: "explanation" | "verification" | "continue" | "assessment";
  targetConcept: string;
  reasonCode: string;
  reason: string;
  conceptPath: string[];
  evidenceIds: string[];
  optional: boolean;
  controls: ("reviewed-hint" | "request-check" | "take-offer" | "skip" | "continue" | "inspect-evidence")[];
};
export type Session = {
  id: string;
  objective: Objective;
  mode: "live";
  step: number;
  revision: number;
  lifecycle: "active" | "closed";
  path: string[];
  nextActivity: Activity;
};
