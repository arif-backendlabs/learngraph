import { z } from "zod";
import type { Activity } from "./entry";

const uuid = z.uuid().transform((value) => value.toLowerCase());
const activityId = z.union([uuid, z.literal("consistent-hashing-entry")]);
const revision = z.number().int().min(0).max(2_147_483_647);
const text = (max: number) => z.string().trim().max(max).refine(
  (value) => !value.includes("\u0000") && value.isWellFormed(), "Use valid plain text.",
);

export const assessmentInput = z.strictObject({
  revision,
  questionId: uuid,
  result: text(500).refine((value) => value.length > 0, "Enter your answer."),
  reasoning: text(1200),
});

export const activityInput = z.discriminatedUnion("action", [
  z.strictObject({ revision, action: z.literal("request-check"), activityId }),
  z.strictObject({ revision, action: z.literal("take-offer"), activityId: uuid }),
  z.strictObject({ revision, action: z.literal("skip"), activityId: uuid }),
  z.strictObject({ revision, action: z.literal("continue"), activityId }),
  z.strictObject({ revision, action: z.literal("hint"), questionId: uuid }),
  z.strictObject({ revision, action: z.literal("close") }),
]);

export const verdict = z.enum(["correct", "partial", "incorrect", "ambiguous"]);
export type Verdict = z.infer<typeof verdict>;
export type AssessmentInput = z.infer<typeof assessmentInput>;
export type ActivityInput = z.infer<typeof activityInput>;

export type Question = {
  id: string;
  concept: string;
  prompt: string;
  purpose: "diagnostic" | "verification";
  requiresReasoning: true;
  helpUsed: boolean;
  source: "reviewed";
};

export type Evidence = {
  id: string;
  concept: string;
  objective: string;
  sessionId: string;
  questionId: string;
  prompt: string;
  result: string;
  reasoning: string;
  resultVerdict: Verdict;
  reasoningVerdict: Verdict;
  assistance: boolean;
  assessedAt: string;
  source: "reviewed";
  uncertainty: boolean;
  misconception?: { code: string; excerpt: string };
  disputed: false;
};

export type Feedback = {
  attemptId: string;
  status: "completed";
  resultVerdict: Verdict;
  reasoningVerdict: Verdict;
  assisted: boolean;
  feedbackText: string;
  reviewedSolution: string;
  evidenceIds: string[];
  nextActivity: Activity;
};
