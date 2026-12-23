# Integrated worker contract

The worker connects disposable checkout, before/after snapshots, agent callback, independent verification callback and trusted GitHub publisher. Verification must not change the proposed patch. Cleanup runs even on failure. The integration test uses a fake agent and fake GitHub API. Live Docker/Pi callbacks, pinned image, credential setup, project registry loading and durable lease persistence are still required. Do not use untrusted callbacks on the host. No production workflow activation.
