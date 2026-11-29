# LearnGraph problem statement

Approved Understand problem statement.

## Problem

Technically capable learners can get useful AI explanations and still have to work out what is blocking their understanding, which question to ask next, and when they can apply the concept independently. When a later topic depends on an earlier one, they may also have to reconstruct what they already demonstrated and what they still need to check.

LearnGraph asks whether a tutor can use a learner's answers to choose a relevant next activity, explain that choice, and carry the evidence into a separate learning session.

## What discovery established

- The operator, a backend software engineer learning system design, described repeat incidents over one month across consistent hashing, Kafka, load balancing and database internals. Exact frequency and time cost were unmeasured.
- In the consistent-hashing session, numerical walkthroughs helped. The operator had to ask about key ownership, redistribution and implementation choices and devised their own test by changing where a new server was inserted. They made no claim of mastery.
- In the load-balancing example, confusion about traffic routing involved gaps in networking concepts. This gives a concrete reason to explore targeted prerequisite checks.
- The operator would welcome a short, relevant check when their reasoning leaves a specific uncertainty and wants to skip it when a direct explanation better serves their goal.
- ChatGPT Study Mode documents guided questions, feedback and personalization from history where Memory is enabled. Guided instruction alone gives LearnGraph little basis for a differentiation claim. [OpenAI Study Mode](https://help.openai.com/en/articles/11780217-using-study-mode-in-chatgpt)

This is one person's experience and a review of documented alternatives. Prevalence, learner time savings and educational impact remain unmeasured. [Discovery evidence](../codex-evidence/stages/01-understand/UND-001.md)

## Initial audience and desired outcome

The approved initial competition audience is adult technical learners, including software engineers and adult computer science students. The initial pilot is limited to adults aged 18 or older. The concrete outcome is that a returning learner receives an appropriate next step with a reason tied to evidence and can attempt a fresh problem independently. [Primary persona](USER_PERSONAS.md) · [Two-session journey](USER_JOURNEYS.md)

## Hypotheses to test

1. A short diagnostic that responds to an actual error or uncertainty helps the learner spend less effort choosing their own follow-up.
2. Saved concept-level assessment evidence helps the learner resume a related topic with fewer unnecessary checks.
3. Explicit prerequisite relationships improve the relevance or explainability of the recommendation over the same tutor with the same saved assessment evidence.

The initial trial is consistent hashing followed by cache-node assignment in a distributed cache that uses consistent hashing. The functional target is an end-to-end journey and a fair comparison of recommendation approaches. Learning effectiveness requires separate evidence. [Success criteria and evaluation](SUCCESS_CRITERIA.md)
