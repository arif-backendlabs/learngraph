import "server-only";

import type { Verdict } from "@/domain/learning/assessment";

export const wraparound = "wraparound";
export const hashingFamily = "wraparound-owner";
export const cachingFamily = "cache-add-across-zero";

const items = {
  [hashingFamily]: {
    concept: wraparound,
    purpose: "diagnostic",
    prompt: "A ring runs from 0 through 99. Nodes sit at 10, 30 and 70. A key hashes to 90. Which node owns the key, and why?",
    hint: "Check whether any node lies in the clockwise direction before the positions start over.",
    solution: "Node 10 owns the key. No node is at or above 90. Moving clockwise crosses zero and reaches node 10 first.",
  },
  [cachingFamily]: {
    concept: wraparound,
    purpose: "verification",
    prompt: "A ring runs from 0 through 99 with nodes at 10, 30 and 70. Add a node at 5. Which of these keys now route to node 5: 0, 5, 8, 25, 65, 70, 90? Explain the clockwise interval that changed owners.",
    hint: "Think about where the new node's interval starts, and whether that interval crosses zero.",
    solution: "Keys 0, 5 and 90 move to node 5 from node 10. Its new interval starts just after 70 and ends at 5, including 5 and crossing zero.",
  },
} as const;

export type Family = keyof typeof items;
export const rubricVersion = "reviewed-v1";

export function reviewedItem(family: string, rubric = rubricVersion) {
  if (rubric !== rubricVersion || !Object.hasOwn(items, family)) throw new Error("Reviewed rubric unavailable");
  return items[family as Family];
}

type Dimension = {
  concept: string;
  result: Verdict;
  reasoning: Verdict;
  misconception?: { code: string; excerpt: string };
};

function normalize(reasoning: string) {
  return reasoning.toLowerCase().replaceAll(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/[.!]$/, "");
}

// Recognize reviewed explanations conservatively. Free-form paraphrases can remain uncertain.
const wrapExplanation = /^(?:there (?:is|are) no nodes?|no nodes?(?: is| are)?) (?:at or above|at or after|at or beyond|after|greater than or equal to) 90[,.]? (?:so )?(?:(?:the (?:walk|ring)|it|moving clockwise) (?:restarts at 0|wraps around(?: to (?:0|zero))?|crosses zero)) (?:and (?:reaches|hits)|to(?: reach)?) (?:node )?10(?: first)?$/;
const nearestRule = /^(?:(?:(?:node )?\d+),? because )?(?:(?:it is|it's|you pick|we pick) )?the closest node(?: owns the key)?$/;
const circularInterval = /^(?:(?:node 5 (?:now )?owns|the (?:new )?interval (?:goes|runs)|it goes) (?:the interval )?(?:from )?)?(?:just )?after 70 (?:through|to) 5(?: inclusive|, including 5)?(?:,? (?:crossing|across|wrapping around) (?:zero|0))?$/;
const crossesZero = /^(?:(?:the (?:new )?interval|it) )?(?:crosses zero|wraps around zero|wraps around to 0)$/;

export function gradeResponse(family: Family, answer: string, reasoning: string) {
  const text = normalize(reasoning);
  const item = reviewedItem(family);
  const misconception = nearestRule.test(text) ? { code: "nearest-node", excerpt: reasoning } : undefined;
  let dimensions: Dimension[];
  if (family === hashingFamily) {
    const node = /^(?:node\s+(?:at\s+)?)?(10|30|70)$/i.exec(answer)?.[1];
    dimensions = [{
      concept: wraparound,
      result: !node ? "ambiguous" : node === "10" ? "correct" : "incorrect",
      reasoning: misconception ? "incorrect" : wrapExplanation.test(text) ? "correct" : "ambiguous",
      misconception,
    }];
  } else {
    const keys = answer.replace(/,?\s+and\s+/i, ",").split(/\s*,\s*|\s+/);
    const known = keys.every((key) => ["0", "5", "8", "25", "65", "70", "90"].includes(key)) &&
      new Set(keys).size === keys.length;
    const correct = keys.length === 3 && ["0", "5", "90"].every((key) => keys.includes(key));
    const interval = circularInterval.test(text);
    dimensions = [
      { concept: wraparound, result: !known ? "ambiguous" : correct ? "correct" : "incorrect",
        reasoning: interval ? "correct" : crossesZero.test(text) ? "partial" : "ambiguous" },
      { concept: "cache-change", result: !known ? "ambiguous" : correct ? "correct" : "incorrect",
        reasoning: interval ? "correct" : crossesZero.test(text) ? "partial" : "ambiguous" },
    ];
  }
  const primary = dimensions[0];
  const resultFeedback = {
    correct: "Your result is correct.",
    incorrect: "The reviewed answer differs from your result.",
    partial: "Your result includes part of the reviewed answer.",
    ambiguous: "The result could not be checked. Compare your answer with the reviewed solution.",
  }[primary.result];
  const reasoningFeedback = {
    correct: "Your explanation supports the wraparound step.",
    incorrect: "You used the closest-node rule. In this exercise, the first node clockwise owns the key.",
    partial: "You identified that the interval crosses zero. Explain where that interval begins and ends.",
    ambiguous: reasoning ? "The submitted explanation leaves the wraparound reasoning uncertain."
      : "The answer leaves the wraparound step unexplained.",
  }[primary.reasoning];
  return { dimensions, feedbackText: `${resultFeedback} ${reasoningFeedback}`, solution: item.solution };
}
