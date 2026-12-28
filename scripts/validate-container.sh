#!/bin/bash
set -euo pipefail
docker build -f Dockerfile.worker -t swarm-worker:validation .
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --user 1000:1000 --tmpfs /tmp --entrypoint pi swarm-worker:validation --version
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --user 1000:1000 --tmpfs /tmp --entrypoint node swarm-worker:validation -e 'if(process.getuid()===0)process.exit(1); require("node:fs").accessSync("/opt/swarm/entry.ts");'
node scripts/socket-smoke.ts
node scripts/pi-smoke.ts
node scripts/pipeline-smoke.ts
