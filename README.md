# Swarm

Reusable issue-driven coding infrastructure: one ephemeral GitHub Actions runner, concurrent isolated Pi workers, shared inference gateway and GitHub Issues as durable state.

## Offline infrastructure preview (release candidate)

Verified: 66 automated tests, three concurrent isolated Pi agents with scripted inference, scoped GitHub App authentication, real draft PR delivery across two repositories, dependency recovery, durable approval leases and journaled application planning. See [benchmark evidence](docs/BENCHMARKS.md) and [CI run 119](https://github.com/en0ma/Swarm/actions/runs/51518895982).

Paid inference is deliberately blocked in the live entrypoint. This is not a production coding service. Private checkout, complete secret scanning, independent provider expiration, actual model quality and billing remain unverified. No automatic merge.

## Local validation

Node.js 22.18 or newer: npm test. On a non-root Linux Docker host: bash scripts/validate-container.sh. The automatic Swarm workflow is read-only and does not inject App secrets.

## Operator setup (after merge)

1. Register a disposable target in projects/ and install a scoped GitHub App on that target only.
2. Configure the swarm-operator GitHub environment with main-only deployment restrictions; move App secrets there and remove repository-level copies.
3. Use the manual Swarm operator workflow on main for inspect, approve or preflight. Approval does not execute a task.
4. Review draft deliverables manually. Live paid execution remains blocked.

The operator workflow is repository- and owner-specific and requires adaptation for other deployments. See [operator guide](docs/OPERATOR.md), [architecture](docs/ARCHITECTURE.md), [remote inference](docs/REMOTE-INFERENCE.md) and [release checklist](docs/RELEASE.md).
