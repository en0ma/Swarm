# Benchmark evidence

All measurements use one GitHub Actions runner. No paid inference was provisioned.

| Workload | 1 slot | 2 slots | 3 slots | Evidence |
|---|---:|---:|---:|---|
| 12 synthetic delay tasks, median of five | 483 ms | 242 ms | 161 ms | [98](https://github.com/en0ma/Swarm/actions/runs/51440185864) |
| Six warm containers, median of three batches | 920 ms | 504 ms | 391 ms | [98](https://github.com/en0ma/Swarm/actions/runs/51440185864) |
| Three isolated Pi tasks, one batch per setting | 3153 ms | 2207 ms | 1465 ms | [100](https://github.com/en0ma/Swarm/actions/runs/51441463165) |

Pi used scripted SSE responses with 100 ms artificial delay per request. Each batch used six requests and reserved 24576 output tokens; actual generated tokens and GPU throughput were not measured. Container startup medians were 150/168/185 ms; p95 170/189/208 ms.

[Recovery run 102](https://github.com/en0ma/Swarm/actions/runs/51447209153): five samples each for merged/open/closed PR, branch-only, missing and outage. One or two simulated API calls at 40 ms each; all decisions matched expectations.

## Initial deployment recommendation

- One ephemeral runner, three agent slots, one agent per project by default, three shared inference slots.
- Begin real-model canary with one agent and one small approved task; increase concurrency only after measuring GPU memory, latency, correctness and cost.
- Keep human merge, scoped installation tokens, offline worker containers, and bounded admission.
- Serialize heavy builds before allowing arbitrary verification workloads; a dedicated heavy-build semaphore is not yet implemented.
- Use hypothetical cost sensitivity script to check admission arithmetic, not as a provider quote or hard billing limit. Cost workflow [104](https://github.com/en0ma/Swarm/actions/runs/51450645211) completed successfully with 60 tests passing and zero failures.
- Provider selection, current pricing, real-model quality, actual billed usage, independent shutdown safeguards and production workflow permission separation remain release gates. No paid provider activation is authorized.

## Offline cost acceptance

Run 104 evaluated 15 hypothetical rate/budget combinations: 13 admitted within the arithmetic budget, two rejected for insufficient budget. At $0.50/hour a $0.25 budget admits 900 seconds of execution with estimated total $0.15 including startup and cleanup. At $2/hour the same budget admits 270 seconds. These are not provider quotes or measured charges. Offline M5 acceptance is complete; real-provider benchmarking remains deferred.
