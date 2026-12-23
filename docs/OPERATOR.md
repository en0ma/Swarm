# Operator task approval

Use a trusted checkout and a GitHub token scoped to the control repository. Inspection requires issues read; approval requires issues write. Never expose the token to workers.

Set GITHUB_REPOSITORY, GITHUB_TOKEN and SWARM_TRUSTED_AUTHORS (comma-separated trusted GitHub logins). Register the target project first.

1. Run `node scripts/inspect-task.ts ISSUE`.
2. Review the exact author, title, body, target and dependencies. Copy the full fingerprint.
3. Run `node scripts/approve-task.ts ISSUE FULL_SHA256`.

Approval refuses changed content, untrusted authors, unknown projects, closed issues, prior attempts and active or blocked tasks. It does not start inference. The scheduler independently rechecks the fingerprint before claiming a task.

Run mutations only while the runtime is idle. GitHub issue label updates are not atomic compare-and-swap; trusted maintainers must avoid concurrent edits. No automatic retry or merge. The scripts are CLI tools, not yet exposed as a workflow dispatch interface.

The current development workflow uses a fixed deterministic canary only; arbitrary approved issues will not execute until the live runtime is explicitly enabled.
