# Infrastructure preview release checklist

## Verified
- Single workflow job and shared runtime concurrency group.
- 44 automated tests and three isolated Pi workers sharing simulated inference.
- Real scoped App authentication and draft PR publication.
- Live issue reconciliation and approval/lease admission.

- Full live issue-to-isolated-Pi-to-draft-PR delivery using simulated model responses: issue #4, target PR #2, workflow #45. One attempt, lease cleared, review state. See https://github.com/en0ma/Swarm/actions/runs/51387748517 and https://github.com/en0ma/swarm-canary/pull/2.

## Before merging
- Review development PR #1 and its latest CI.
- Keep automatic merging and paid inference disabled.
- Confirm the default-branch operator form exposes inspect and approve.
- Protect trusted branches and restrict secret-bearing workflow changes.

## Before real inference
- Validate RunPod endpoint, model tool calling and actual pricing.
- Enforce input/output budget and cancellation; verify independent resource expiry where applicable.
- Validate the immutable worker image and agent-to-publisher pipeline against real model responses (simulated end-to-end delivery already passed).
- Run a narrowly scoped disposable canary with explicit operator authorization.
- Verify recovery after cancellation, timeout and partial publication.

## Before production
- Complete secret scanning, Git tree/mode validation, private checkout and credential revocation.
- Validate multi-project execution, resource contention and dependency recovery.
- Benchmark cost and quality against a single-agent baseline.

No release tag or merge is implied by this checklist. Human review is required.

## Concurrent delivery evidence

Workflow #51 (https://github.com/en0ma/Swarm/actions/runs/51414291209) passed 47 tests and delivered issues 5, 6, 7 to draft PRs 3, 4, 5 in en0ma/swarm-canary. Peak active workers 3, shared gateway requests 6, one runner, one attempt per issue, all review with leases cleared. Simulated inference only; same target repository. Multi-repository delivery and real-model quality remain unverified.

## Multi-repository acceptance

Workflow 51426174332 (#67) passed 52 tests, zero failures, peak two concurrent agents and four simulated inference requests in one runner. Issues 8 and 9 reached review on attempt one, with draft PRs https://github.com/en0ma/swarm-canary/pull/6 and https://github.com/en0ma/swarm-canary-2/pull/1. Cross-project dependency release after actual merge remains unverified; no paid inference or automatic merges.

## Cross-project dependency acceptance

Workflow #70 (51429058170) passed 52 tests with zero failures. After human merge of swarm-canary-2 PR #1, issue 9 was automatically closed as done and dependent issue 10 delivered https://github.com/en0ma/swarm-canary/pull/7 on its first attempt. Peak one agent, two simulated inference requests. M3 functional acceptance complete; real inference and production hardening remain outstanding.

- Planner journal acceptance: run 51435588950, 60 tests passed; canonical issues 11/12 recovered, fresh issues 15/16 reused. Run 51436688498 delivered greeting module in canary PR 8 with two simulated inference calls. Operator merge verified; dependent test pending.
