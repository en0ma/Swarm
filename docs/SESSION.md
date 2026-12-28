# Session orchestration

Queue adapter reads structured GitHub issues and supports label transitions and comments. Session dispatches only registered project IDs, marks jobs running before invoking a worker and records draft PRs for review. Uncertain worker failure blocks instead of retrying. This is not a durable lease implementation: attempts and expiration are not persisted, label transitions are not atomic, and human edits can race. The worker callback is not connected to live Pi or publishing. Keep the existing workflow read-only. Tests use an in-memory queue and fake worker.
