# Adopted DDN contracts

Current language: **ddn-next-1**. Utility API: **1.0**. The reconciled codex and adopted ABI govern this implementation; historical proposal/evidence wording in imported specification chapters does not establish new product qualification.

- [Language reference](language/09-language-reference.md), [grammar](language/10-grammar.ebnf), [consolidated examples](language/examples/consolidated/README.md).
- [Normalized values and defaults](codex/CONTRACT.md), [properties](codex/PROPERTIES.md), [machine schema](codex/ddn.schema.json).
- [Core elements](codex/CORE.md), [relations](codex/RELATIONS.md), [roles and profiles](codex/PROFILES.md), [180 profile contracts](codex/profile-contracts.json).
- [Viewer/designer/verifier specification](utilities/README.md), [core ABI](utilities/contracts/core.d.ts), [scene ABI](utilities/contracts/scene.d.ts), [browser ABI](utilities/contracts/browser.d.ts).
- [All-profile reference](../website/reference/profiles.html), [views and workareas](../website/guide/language.html), [bounded profile coverage](../docs/DDN/PROFILE-COVERAGE.md).

The shipped browser-facing [reference](../website/reference/index.html) is generated from these contracts. See [documentation](../docs/README.md) for implemented behavior and explicit release limits. These are open DDN specifications; commercial Weaver implementation and platform specifications are excluded.

**Licence.** Everything in this directory is under the PostgreSQL License: free to use, copy, modify and distribute for any purpose, with the copyright notice kept. See [LICENSE](LICENSE). The viewer, designer and verifier outside this directory are GPL-2.0-or-later.
