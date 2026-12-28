# Validation

Run npm test on Node 22.18 or newer. On a trusted Linux Docker host run bash scripts/validate-container.sh. The image recipe pins Pi 1.5.1 from its successor npm namespace; the Node base tag and transitive npm dependencies are not yet digest/lockfile pinned, so this is not a fully reproducible production image. The smoke script uses no provider credentials or GPU. It does not prove network isolation, socket integration or actual agent execution. Publish and pin a reviewed image digest before live use.
