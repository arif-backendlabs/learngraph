import "server-only";

import type { Evidence } from "@/domain/learning/assessment";

export const freshnessMs = 60 * 24 * 60 * 60 * 1000;
export type PolicyEvidence = Evidence & { family: string };
export type ReasonCode = "relevant-gap" | "relevant-insufficient" | "relevant-unassessed" | "prerequisite-supported";

export function recommendWraparound(records: PolicyEvidence[], now: number) {
  const relevant = records.filter(({ concept }) => concept === "wraparound").sort((a, b) =>
    b.assessedAt.localeCompare(a.assessedAt) || b.id.localeCompare(a.id));
  const fresh = relevant.filter(({ assessedAt }) => now < Date.parse(assessedAt) + freshnessMs);
  const adverse = fresh.findIndex(({ resultVerdict, reasoningVerdict, misconception }) =>
    resultVerdict === "incorrect" || (reasoningVerdict === "incorrect" && !!misconception));
  const qualifying = new Map<string, PolicyEvidence>();
  for (const record of adverse < 0 ? fresh : fresh.slice(0, adverse)) {
    if (record.resultVerdict === "correct" && record.reasoningVerdict === "correct" && !record.assistance) {
      if (!qualifying.has(record.family)) qualifying.set(record.family, record);
      if (qualifying.size === 2) {
        const records = [...qualifying.values()];
        return { code: "prerequisite-supported", records, recheckAt: expiration(records) } as const;
      }
    }
  }
  if (adverse >= 0) {
    const records = [fresh[adverse], ...qualifying.values()];
    return { code: "relevant-gap", records, recheckAt: expiration(records) } as const;
  }
  if (relevant.length) {
    const records = [relevant[0]];
    return { code: "relevant-insufficient", records, recheckAt: fresh.length ? expiration(records) : null } as const;
  }
  return { code: "relevant-unassessed", records: [], recheckAt: null } as const;
}

function expiration(records: PolicyEvidence[]) {
  return new Date(Math.min(...records.map(({ assessedAt }) => Date.parse(assessedAt))) + freshnessMs);
}

export const reasons: Record<ReasonCode, string> = {
  "relevant-gap": "The saved assessment shows a possible gap in crossing zero on the ring. Caching uses the same step when a new node takes over keys across zero.",
  "relevant-insufficient": "The saved assessment leaves current wraparound understanding uncertain. Caching uses wraparound when a new node takes over keys across zero.",
  "relevant-unassessed": "There is no saved wraparound assessment. Caching uses wraparound when a new node takes over keys across zero.",
  "prerequisite-supported": "Two recent, unaided responses to different exercises support your wraparound reasoning. You can continue to caching.",
};
