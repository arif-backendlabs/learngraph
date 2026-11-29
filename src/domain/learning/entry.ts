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
export type Session = {
  id: string;
  objective: Objective;
  mode: "live";
  step: number;
  revision: number;
  lifecycle: "active";
  path: string[];
  nextActivity: {
    id: string;
    kind: "explanation";
    targetConcept: string;
    reasonCode: "objective-entry";
    reason: string;
    conceptPath: string[];
    evidenceIds: string[];
    optional: false;
    controls: ["reviewed-hint"];
  };
};
