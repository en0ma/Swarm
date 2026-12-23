# M4: application planning

The first stage accepts a structured plan, validates its registered project, bounds task count and text, rejects invalid dependency graphs, and sorts tasks for issue creation. Task keys are translated to actual issue numbers only after dependencies are published.

Plans are untrusted proposals. No model output may grant approval, launch agents, provision infrastructure or merge PRs. Issue creation and approval remain separate operator actions. Next: model-backed structured planning, durable idempotent issue materialization, and simulated end-to-end app acceptance.

The initial scope is one registered target repository per application plan. Cross-project execution remains supported by the existing kernel. No paid inference is enabled.
