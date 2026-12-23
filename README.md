# Swarm

Reusable issue-driven coding infrastructure: one ephemeral GitHub Actions runner, concurrent local workers, remote OpenAI-compatible inference. GitHub Issues are the durable queue.

## Status

Experimental foundation. Do not run against sensitive repositories until isolation and recovery are validated. No automatic merging or GPU provisioning.

## Architecture

A deterministic TypeScript kernel schedules approved issues, resolves dependencies, supervises bounded agent processes and publishes reviewable changes. Pi is the first candidate; runtime adapters remain interchangeable. See `docs/ARCHITECTURE.md`.

## Activation

Configure a private deployment for private projects. Set up a scoped GitHub App and inference endpoint before enabling live execution. The initial workflow runs validation only.
