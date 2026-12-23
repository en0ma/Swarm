# Swarm

Reusable issue-driven coding infrastructure. One ephemeral GitHub Actions runner, concurrent isolated Pi workers, shared remote inference gateway and GitHub Issues as durable state.

## Infrastructure preview

Verified: 44 automated tests, three concurrent isolated Pi agents using simulated inference, scoped GitHub App authentication, real draft PR publication, live issue reconciliation and approval-based admission with durable leases.

Evidence: [validation](https://github.com/en0ma/Swarm/actions/runs/51380347192), [draft PR](https://github.com/en0ma/swarm-canary/pull/1), [queue canary](https://github.com/en0ma/Swarm/issues/3).

Not production-ready: paid inference, arbitrary live tasks, private checkout, complete secret scanning and independent provider expiry remain unverified. No automatic merge.

## Operator quickstart

1. Register a disposable target in projects/ using the canary configuration as a reference.
2. Install a scoped GitHub App on that target only.
3. Configure App credentials as Actions secrets.
4. Open the Swarm Actions workflow and select validate, inspect or approve. Approval does not execute a task.
5. Review draft deliverables manually.

See [operator guide](docs/OPERATOR.md), [architecture](docs/ARCHITECTURE.md), [remote inference](docs/REMOTE-INFERENCE.md) and [release checklist](docs/RELEASE.md).

## Local validation

Node.js 22.18 or newer: npm test. On a non-root Linux Docker host: bash scripts/validate-container.sh.

The development workflow includes repository-specific canaries. Do not copy its credentials or enable its mutation steps in another repository. Adapt the project registry and trusted operator configuration first.
