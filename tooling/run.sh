#!/usr/bin/env bash
set -euo pipefail
SBN_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$SBN_ROOT"
node tooling/workspace/run.mjs "$@"
