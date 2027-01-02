# Reference implementation packages — agent instructions

Read the repository root `AGENTS.md` first; everything there applies here.
Earlier versions of this file are in Git history.

- These packages are the standalone, client-only, pre-release reference
  implementation of the current SBN language. Their displayed results are the approved rendering
  behaviour; the specification under `standard/` must describe them. Change
  both together.
- The packages implement `sbnd_v1.00` only. The retired parser is not a
  compatibility target, and no second parser or dual mode may be added.
- Core language, model and verifier packages must not depend on DOM or Node
  APIs. Browser adapters are explicit. The compiler-resolved boundary gate
  (`bash tooling/run.sh check`) enforces this.
- No server, host-side rendering, paging, collaboration, account,
  subscription or deployment code belongs in this dependency graph, and
  nothing may be imported from a commercial product's copy of SBN.
- Declarations in `packages/types` mirror `standard/utilities/contracts`.
  Run `node project/sbn/tooling/sync-contracts.mjs --check`; use `--write`
  only for a reviewed contract change. Type checks are not runtime or
  release evidence.
- Profile packs are generated: after changing the canonical codex, run
  `python3 project/sbn/packages/profiles/tools/generate.py`; every compile
  runs its `--check`.
- SBN code and original documentation and website material are
  GPL-2.0-or-later. Preserve the licence, sponsorship and third-party
  notices.
- Maintained regression suites live in `project/tests/sbn`. New exploratory
  probes, fixtures, logs, caches, browsers and builds stay in your own work
  area outside the repository.
