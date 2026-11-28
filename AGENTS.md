# LearnGraph repository instructions

The human operator is the sole developer and project owner. They retain responsibility for product decisions, architecture approvals, code reviews and submission.

## Workflow for substantial tasks

1. Read this file and the relevant [project documentation](docs/PRODUCT_CONTEXT.md).
2. Identify the task ID and lifecycle stage using the [lifecycle roadmap](docs/LIFECYCLE_ROADMAP.md).
3. Inspect the existing repository and preserve valid work.
4. Define the scope and acceptance criteria.
5. Identify risks, assumptions and unresolved decisions.
6. Execute only the approved scope.
7. Run validation appropriate to the changes.
8. Inspect the resulting changes against the acceptance criteria.
9. Update the [Codex Evidence Pack](codex-evidence/README.md) with actual work and results.
10. Present the changes and limitations for human review.
11. Prepare a meaningful Git commit after human approval.

## Engineering and evidence rules

- Ask the human operator to approve important decisions. Wait for explicit direction before entering another lifecycle stage.
- Distinguish proposed functionality from implemented functionality. Document assumptions and limitations.
- Record evidence from actual work. Use `PENDING_HUMAN_INPUT` or `NOT_RECORDED` when information is unavailable.
- Record the model and reasoning effort with their actual source. Keep future recommendations out of execution evidence.
- Claim a test passed only after a successful run. Record deployment results and human feedback or approvals only when observed or provided.
- Preserve authentic incremental Git history. Never manufacture commits or other evidence.
- Keep credentials, API keys, other secrets and private reasoning traces out of files, commits and evidence.

The [task evidence template](codex-evidence/templates/TASK_EVIDENCE.md) defines the required record for every substantial task.
