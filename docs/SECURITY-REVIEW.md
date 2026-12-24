# Preview security review

Scope: workflow permissions, workspace checkout, scoped App tokens, worker publication boundary and previously validated container controls. This is a targeted source review, not an independent penetration test.

## Findings

- Automatic CI is read-only and does not inject App secrets. All three workflows share swarm-runtime concurrency. Repository-level App secrets remain a deployment risk until moved to a main-restricted swarm-operator environment and removed from repository secrets. Restrict branch writes and review workflow changes before merge.
- Worker now checks session cancellation before checkout, after checkout, after agent execution, after verification and before publication. In-flight GitHub mutations cannot be undone by cancellation; interrupted branches and PRs require reconciliation.
- Public checkout uses a clean Git environment and removes Git metadata. Private checkout is unsupported. Full Git tree mode/submodule validation and comprehensive secret scanning are outstanding.
- Publisher creates draft PRs only, never force-pushes or merges. Base movement after the initial check remains possible; human review is mandatory.
- App tokens are scoped to one repository and revoked in finally; abrupt runner termination relies on token expiry. Revocation failure is reported, not silently ignored.
- Container isolation is defense in depth, not a hardened multi-tenant security boundary. Agent-internal builds are not governed by the verification semaphore.
- Paid runtime fails closed before provider access. Independent provider-side expiry, actual billing limits and real-model validation are not implemented.

## Release decision

Offline preview only. Before merge, configure protected operator environment, remove repository-level App secrets, review branch protection and run CI on the final commit. Do not enable paid execution, untrusted arbitrary jobs or private repositories. No automatic merge or release tag.
