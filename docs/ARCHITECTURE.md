# Architecture v1

One ephemeral GitHub-hosted runner, one concurrency group, no matrix. Issues are durable work; workflow events are wakeups. TypeScript deterministic scheduler; Pi first, OpenCode alternative. Remote OpenAI-compatible vLLM on RunPod or Beam. Project registry and DAG; accepted prerequisites only. Separate agent, build and inference slots. Checkpoint branches and reconcile PRs before retries. No auto-merge. Public control plane must never process private source or secrets in public logs/artifacts.

## Implementation gates

1. Read-only queue discovery and tests.
2. Sandboxed agent adapter and scoped inference gateway.
3. Trusted publisher, GitHub App, durable checkpoints and recovery.
4. Multi-project concurrency and budget enforcement.
5. Provider lifecycle and benchmark.

Only gate 1 is currently implemented. Worktrees are not a security boundary. Never expose host credentials or Docker socket to agents. No live execution until gates 2–3 are validated.
