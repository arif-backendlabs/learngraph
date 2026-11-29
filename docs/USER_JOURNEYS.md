# LearnGraph user journeys

Approved Understand user journey. The example responses below are synthetic.

## Session 1 — learn consistent hashing

1. The learner creates or opens a private profile or enters through an isolated synthetic demo profile. They choose an objective or state their own goal, such as “Understand consistent hashing for system design interviews,” and confirm the supported match.
2. LearnGraph shows a learning path covering hashing, modulo-based assignment, ring traversal, key ownership and redistribution. Prior evidence changes what the path recommends for that learner. They can inspect how concepts relate and choose a direct explanation or guided learning.
3. The learner receives an interactive explanation with a numerical example and tries a diagnostic or application question. The tutor asks for reasoning and lets the learner respond before showing a solution.
4. If the learner identifies the correct owner but explains it using the wrong rule, feedback acknowledges the correct result and flags the reasoning as a possible gap. A short walkthrough targets ownership under clockwise traversal. The learner can ask for a hint, a different explanation or to skip.
5. The learner tries a different scenario. An answer with sound reasoning adds to the evidence of ordinary clockwise traversal. A correct wraparound result with an incomplete explanation is recorded separately as insufficient evidence for that skill.
6. The learner inspects the concept status and recent evidence. Closing the session leaves the assessed evidence available to the same profile.

## Session 2 — apply it to distributed caching

1. The learner opens a separate session under the same profile and chooses an objective about key assignment when a cache node is added. The lesson assumes the client uses consistent hashing, as supported in some multi-node Memcached setups. [Amazon ElastiCache client configuration](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/BestPractices.LoadBalancing.html)
2. LearnGraph finds the earlier evidence and offers one focused wraparound check. It uses adequate evidence of ordinary traversal to move past that material.
3. The learner selects the recommended concept. They can inspect the previous response, why its reasoning left uncertainty, and the relevant path from cache-node assignment through ring traversal to wraparound.
4. On a fresh ring problem, the learner predicts which keys change owner and explains why. Sound reasoning strengthens the evidence and allows the learner to continue. An inconclusive answer can trigger a hint or a targeted explanation and a different check.
5. LearnGraph updates the evidence and concept status. The learner continues to the new caching material.

## Choice and recovery

- A learner can take a direct explanation, skip a check, ask for a different explanation, or challenge an inference by requesting reassessment. A skipped question supplies no evidence of knowledge.
- With sufficient relevant evidence, the returning learner proceeds without rechecking that concept. With missing, stale or conflicting evidence, a short verification can resolve uncertainty.
- A learner can inspect the personalized graph and history, then delete their learning history if they choose. The supported demo starts from an isolated synthetic profile and labels its content and state.

[Product requirements](PRODUCT_REQUIREMENTS.md) · [Walkthrough and acceptance checks](SUCCESS_CRITERIA.md)
