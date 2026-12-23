# Infrastructure preview release checklist

## Verified
- Single workflow job and shared runtime concurrency group.
- 44 automated tests and three isolated Pi workers sharing simulated inference.
- Real scoped App authentication and draft PR publication.
- Live issue reconciliation and approval/lease admission.

## Before merging
- Review development PR #1 and its latest CI.
- Keep automatic merging and paid inference disabled.
- Confirm the default-branch operator form exposes inspect and approve.
- Protect trusted branches and restrict secret-bearing workflow changes.

## Before real inference
- Validate RunPod endpoint, model tool calling and actual pricing.
- Enforce input/output budget and cancellation; verify independent resource expiry where applicable.
- Build an immutable worker image and test the actual agent-to-publisher pipeline.
- Run a narrowly scoped disposable canary with explicit operator authorization.
- Verify recovery after cancellation, timeout and partial publication.

## Before production
- Complete secret scanning, Git tree/mode validation, private checkout and credential revocation.
- Validate multi-project execution, resource contention and dependency recovery.
- Benchmark cost and quality against a single-agent baseline.

No release tag or merge is implied by this checklist. Human review is required.
