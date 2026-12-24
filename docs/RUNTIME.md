# Worker runtime foundation

The process supervisor bounds runtime and captured output. The offline Docker sandbox requires a digest-pinned image and drops capabilities; it is intended for verification, not live inference. Only mount a dedicated disposable checkout without Git credentials or shared Git metadata. Docker isolation is not a guarantee against hostile code.

The local gateway supports OpenAI-compatible chat completions, streaming, a per-session token, request/concurrency limits and reserved output-token allowances. These are not a monetary cap or input-token budget. Provider credentials stay in the gateway. The gateway currently binds to loopback; a network-isolated worker cannot reach it. A restricted transport and per-task authorization must be implemented before enabling Pi. No live worker is wired into the CLI yet.

Next: pin Pi, implement its adapter, establish restricted inference transport, test sandbox and gateway together, then implement trusted publishing. Keep workflow read-only until validated.
