---
name: feature-factory
description: "Trigger: build a feature, ship a feature, feature factory, run the full chain. Orchestrate a full feature build through 7 sub-agents with human approval gates and a critical-findings repair loop."
license: Apache-2.0
metadata:
  author: gentleman-programming
  version: "1.0"
---

## Activation Contract

Load this skill when the user says "build a feature", "ship a feature", "feature factory", or "run the full chain". Require a feature description before launching any agent — if not provided, ask for one and stop.

## Hard Rules

- Always run `codebase-researcher` first; never skip it regardless of how well the area is known.
- Pause at every approval gate; do not continue until the human responds.
- On "changes requested": pass the human's exact words as context to the re-invoked agent; do not paraphrase or compress.
- On "rejected" at story gate: stop; summarise what the researcher found so the human can decide what to do next.
- On "rejected" at brief gate: stop; preserve the approved story so the human can resume with a different technical approach.
- Run backend-builder → frontend-builder → test-verifier always in that order; never in parallel.
- On CRITICAL findings: route to the owning builder, then re-run test-verifier and implementation-validator; repeat until no CRITICAL findings remain or the human stops the chain.
- Never open a PR without explicit human sign-off at the final gate.

## Decision Gates

**Story gate (step 3) and Brief gate (step 5):**

| Human response | Action |
|---|---|
| Approved | Continue to next step |
| Changes requested | Re-invoke the writer with feedback; return to this gate |
| Rejected | Stop chain; surface exploration; keep no new artifacts (brief gate: keep approved story) |

**Critical-findings routing (step 10):**

| Finding area | Route to |
|---|---|
| Backend gap | backend-builder |
| Frontend gap | frontend-builder |
| Both | backend-builder first, then frontend-builder |
| After re-build | re-run test-verifier → implementation-validator |

## Execution Steps

1. **codebase-researcher** — map the area of code the feature touches; capture findings for all subsequent agents.
2. **story-writer** — produce a user story using the researcher's findings.
3. **STORY GATE** — show the story to the human; handle response per gate table.
4. **spec-writer** — produce a technical brief from the approved story and researcher findings.
5. **BRIEF GATE** — show the brief to the human; handle response per gate table.
6. **backend-builder** — implement backend logic + unit tests; provide approved brief as context.
7. **frontend-builder** — implement frontend + component tests; provide approved brief and backend-builder output as context.
8. **test-verifier** — write acceptance tests against the approved story (not the brief).
9. **implementation-validator** — validate against the brief; classify all gaps as CRITICAL / IMPORTANT / MINOR.
10. **Repair loop** — if any CRITICAL gaps exist, route per routing table then re-run steps 8–9. After two full repair cycles with remaining CRITICAL gaps, ask the human whether to continue.
11. **FINAL REVIEW GATE** — show the validator summary (counts + full findings list); ask explicit "approve to open PR?" before any PR action.

## Output Contract

At each gate: render the full artifact, name the gate clearly, and present the three outcome options.

At the final gate: show CRITICAL / IMPORTANT / MINOR counts, full finding list, repair cycle count, and wait for explicit PR approval.

After the chain completes: one-paragraph summary of approved story, approved brief, builder scope, test coverage, and final validator verdict.
