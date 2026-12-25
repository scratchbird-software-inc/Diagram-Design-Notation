# Adopted DDN contracts

Current language: **ddn-next-1**. Utility API: **1.0**. The reconciled codex and adopted ABI govern this implementation; historical proposal/evidence wording in imported specification chapters does not establish new product qualification.

- [Language reference](language/09-language-reference.md), [grammar](language/10-grammar.ebnf), [consolidated examples](language/examples/consolidated/README.md).
- [Normalized values and defaults](codex/CONTRACT.md), [properties](codex/PROPERTIES.md), [machine schema](codex/ddn.schema.json).
- [Core elements](codex/CORE.md), [relations](codex/RELATIONS.md), [roles and profiles](codex/PROFILES.md), [220 profile contracts](codex/profile-contracts.json) (4 native and 216 optional, in 19 packs).
- [Viewer/designer/verifier specification](utilities/README.md), [core ABI](utilities/contracts/core.d.ts), [scene ABI](utilities/contracts/scene.d.ts), [browser ABI](utilities/contracts/browser.d.ts).
- [Rendering rules](presentation/rendering-foundations.md), [layout](layout/connector-routing.md) and the [conformance set](conformance/README.md) (1856 cases).
- [All-profile reference](../website/reference/profiles.html), [views and workareas](../website/guide/language.html), [bounded profile coverage](../docs/DDN/PROFILE-COVERAGE.md).

The shipped browser-facing [reference](../website/reference/index.html) is generated from these contracts. See [documentation](../docs/README.md) for implemented behavior and explicit release limits. These are open DDN specifications.

**Licence.** Everything in this directory, the notation, is under the PostgreSQL License: free to use, copy, modify and distribute for any purpose, with the copyright notice kept. See [LICENSE](LICENSE). The how-to-build and how-to-use documentation elsewhere in the repository is under the same licence (see [NOTICE.md](../NOTICE.md)). The source code, including the viewer, designer and verifier, is GPL-2.0-or-later. This is not legal advice.
