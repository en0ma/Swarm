# Scheduling contract

GitHub Issues are the durable task backlog. Actions is an execution engine, not the task queue.

## Development

Batch changes and explicitly dispatch validation only when no Swarm workflow is queued, pending, or running. Do not dispatch per commit. Keep the shared swarm-runtime concurrency group as a safety lock, not FIFO scheduling. Manual dispatch requires the workflow to exist on the default branch; select the development branch when dispatching. Until then, the new validation workflow cannot be assumed dispatchable. Existing runs are not cancelled by changing triggers.

## Runtime

Select and lease tasks only after runner allocation. Start remote inference only after admission and successful preflight. Keep one bounded session with local concurrent agents. Persist outcomes before exit. Never automatically retry uncertain publication or spending. No per-issue workflow dispatch.

## Future admission automation

A trusted dispatcher must inspect queued, pending and active runs, coalesce wakeups and handle races; a read-before-dispatch check alone is not atomic. The concurrency group remains a backstop. No extra runner is introduced for admission. This automation is not yet implemented.

Runner availability is controlled by GitHub; manual dispatch does not guarantee immediate allocation.
