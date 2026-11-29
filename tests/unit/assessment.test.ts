import { describe, expect, it } from "vitest";
import { activityInput, assessmentInput } from "@/domain/learning/assessment";
import { freshnessMs, recommendWraparound, type PolicyEvidence } from "@/server/learning/policy";
import { cachingFamily, gradeResponse, hashingFamily, reviewedItem } from "@/server/learning/reviewed";

const questionId = "2a12ccae-3ca2-47d6-b451-885809274a50";
const sound = "There is no node at or above 90, so the walk restarts at 0 and reaches 10.";
const reviewedInterval = "Node 5 now owns the interval after 70 through 5, crossing zero.";

describe("reviewed assessment contract", () => {
  it("canonicalizes submitted inputs and accepts missing reasoning as empty text", () => {
    expect(assessmentInput.parse({ revision: 1, questionId: questionId.toUpperCase(), result: " 10 ", reasoning: "  " }))
      .toEqual({ revision: 1, questionId, result: "10", reasoning: "" });
    const input = { revision: 1, questionId, result: "10", reasoning: "" };
    for (const invalid of [{ result: " " }, { questionId: "not-a-uuid" }, { revision: -1 }, { revision: 2 ** 31 },
      { result: "a".repeat(501) }, { reasoning: "a".repeat(1201) }, { result: "\u0000" }, { reasoning: "\ud800" },
      { ownerId: questionId }, { helpUsed: false }]) {
      expect(assessmentInput.safeParse({ ...input, ...invalid }).success, JSON.stringify(invalid)).toBe(false);
    }
    expect(activityInput.safeParse({ revision: 1, action: "hint", questionId, activityId: questionId }).success).toBe(false);
  });

  it("grades the result and reasoning independently and cites only a reviewed incorrect rule", () => {
    expect(gradeResponse(hashingFamily, "Node 10", sound).dimensions[0]).toMatchObject({ result: "correct", reasoning: "correct" });
    expect(gradeResponse(hashingFamily, "70", "").dimensions[0]).toEqual({ concept: "wraparound", result: "incorrect", reasoning: "ambiguous", misconception: undefined });
    expect(gradeResponse(hashingFamily, "10", "").dimensions[0]).toMatchObject({ result: "correct", reasoning: "ambiguous" });
    expect(gradeResponse(hashingFamily, "10", "10, because it’s the closest node").dimensions[0]).toMatchObject({
      result: "correct", reasoning: "incorrect", misconception: { code: "nearest-node", excerpt: "10, because it’s the closest node" },
    });
    expect(gradeResponse(hashingFamily, "maybe 10 or 70", "The closest node rule is wrong.").dimensions[0]).toMatchObject({
      result: "ambiguous", reasoning: "ambiguous",
    });
    expect(reviewedItem(hashingFamily).hint).not.toContain("Node 10 owns the key");
  });

  it("grades the reviewed caching transfer and distinguishes partial interval reasoning", () => {
    expect(gradeResponse(cachingFamily, "90, 0, and 5", reviewedInterval).dimensions).toEqual([
      { concept: "wraparound", result: "correct", reasoning: "correct" },
      { concept: "cache-change", result: "correct", reasoning: "correct" },
    ]);
    expect(gradeResponse(cachingFamily, "0, 5, 90", "It crosses zero.").dimensions[0].reasoning).toBe("partial");
    expect(gradeResponse(cachingFamily, "5, 8, 25", "").dimensions[0].result).toBe("incorrect");
    expect(gradeResponse(cachingFamily, "0, 5, 90, 90", reviewedInterval).dimensions[0].result).toBe("ambiguous");
  });
});

const now = Date.parse("2026-11-29T00:00:00.000Z");
function record(id: string, family: string, changes: Partial<PolicyEvidence> = {}): PolicyEvidence {
  return { id, family, concept: "wraparound", objective: "consistent-hashing", sessionId: questionId, questionId,
    prompt: "Fixture prompt", result: "10", reasoning: sound, resultVerdict: "correct", reasoningVerdict: "correct",
    assistance: false, assessedAt: new Date(now - 1000).toISOString(), source: "reviewed", uncertainty: false, disputed: false, ...changes };
}

describe("caching entry policy", () => {
  it("ignores unrelated evidence and makes no claim about earlier assessments without a relevant record", () => {
    const elsewhere = record("1", "ordinary", { concept: "in-range", resultVerdict: "incorrect" });
    expect(recommendWraparound([elsewhere], now)).toEqual({ code: "relevant-unassessed", records: [], recheckAt: null });
  });

  it("keeps one family, helped answers, and unexplained correct results below sufficient", () => {
    const earlier = record("1", hashingFamily);
    const duplicate = record("2", hashingFamily);
    const assisted = record("3", cachingFamily, { assistance: true });
    expect(recommendWraparound([earlier, duplicate, assisted], now).code).toBe("relevant-insufficient");
    const unexplained = record("4", cachingFamily, { reasoning: "", reasoningVerdict: "ambiguous" });
    expect(recommendWraparound([unexplained], now)).toMatchObject({ code: "relevant-insufficient", records: [unexplained] });
  });

  it("uses fresh independent evidence after adverse evidence and preserves it alongside an ambiguous answer", () => {
    const adverse = record("1", hashingFamily, { resultVerdict: "incorrect", reasoningVerdict: "ambiguous" });
    const positive = record("2", hashingFamily);
    const transfer = record("3", cachingFamily);
    const uncertain = record("4", cachingFamily, { reasoningVerdict: "ambiguous" });
    expect(recommendWraparound([positive, adverse], now)).toMatchObject({ code: "relevant-gap", records: [adverse, positive] });
    expect(recommendWraparound([uncertain, adverse, positive, transfer], now)).toMatchObject({
      code: "prerequisite-supported", records: [transfer, positive],
    });
    expect(recommendWraparound([positive, transfer], now + freshnessMs)).toMatchObject({ code: "relevant-insufficient", recheckAt: null });
    expect(recommendWraparound([positive, transfer, { ...adverse, id: "5" }], now).code).toBe("relevant-gap");
  });
});
