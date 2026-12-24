# Remote inference activation

Paid Pod provisioning remains disabled in the runtime. The RunPod adapter is experimental; mocked HTTP tests do not establish the actual API contract.

## Required before activation

- Verify create/list/delete request and response schemas against the current provider API, including image, GPU type, port, authentication and creation timestamp.
- Use a dedicated provider account or project namespace with no unrelated workloads.
- Establish provider-enforced resource expiry or an independent, verified cleanup mechanism that survives runner termination. An in-container timer alone cannot guarantee termination of a billed Pod.
- Verify a maximum charge or explicitly document the absence of a hard provider spending cap.
- Test cleanup after lost create responses, cancellation, API outage and delayed resource visibility.
- Do not put provider credentials in worker containers.

The existing single-runner GitHub concurrency group is not an independent watchdog: a queued cleanup job may be delayed. No scheduled cleanup workflow is enabled by this change.

## Alternative

A managed scale-to-zero inference endpoint with provider-enforced request deadlines and spending limits may be preferable to raw Pods. Validate these guarantees before selecting a provider.

## Acceptance

Run a zero-cost mock lifecycle test first. A paid canary requires explicit operator approval of provider, rate, budget, expiry and target repository. Record actual billing and verify resource deletion independently.
