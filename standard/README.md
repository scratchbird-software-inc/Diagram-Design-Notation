# Adopted SBN contracts

Current language: **sbnd_v1.00**. Utility API: **1.0**. The reconciled codex and adopted ABI govern this implementation; historical proposal/evidence wording in imported specification chapters does not establish new product qualification.

## What is stable

<!--stability-->
| Part | Version | State | What to know |
| --- | --- | --- | --- |
| [Language](language/09-language-reference.md) | `sbnd_v1.00` | **Baseline** | How SBN is written: declarations, properties, data, includes. |
| [Codex](codex/CONTRACT.md) | `sbnd_v1.00` | **Baseline** | Properties, roles and defaults. It has the version of the language. New ones are added. |
| [Profile contracts](codex/profile-contracts.json) | one for each type, such as `mindmap.basic@1` | **Baseline** | What each diagram type allows. New types are added. A changed default needs a new version. |
| [Notes files](language/13-sbnn-text.md) | `sbnn_v1.00` | **Baseline** | Optional files that hold long text. |
| [Animation specification](language/14-sbna-animation.md) | `sbna_v1.00` | **Baseline** | Optional files that animate a diagram step by step. |
| [Rendering specification](presentation/rendering-foundations.md) | none of its own yet | **Draft for review** | How every diagram is drawn. Each chapter is checked against the reference viewer and lists its open points. |
| [Conformance set](conformance/README.md) | `sbn-conformance-cases-1` | **Draft for review** | It follows the rendering specification: when a rule changes, its cases change. Write down which commit you tested against. |
| [Utility APIs](utilities/README.md) | `1.0` | **Mixed** | Each name of the browser API is marked `@stable`, `@experimental` or `@internal`. Use only the stable ones if you cannot follow every release. |
| [Reference implementation libraries](../project/sbn/README.md) | `0.0.0` | **Pre-release** | They are not in any package registry yet. |

- **Baseline:** Build on it. Until release 1.0 it can still change, and a change may mean that older files must be edited. Changes are in the changelog.
- **Draft for review:** Written and tested, but not yet approved. Details may change.
- **Mixed:** Each name says for itself whether it is stable.
- **Pre-release:** For trying out. Any part may change.
<!--/stability-->

## What is here

- [Language reference](language/09-language-reference.md), [grammar](language/10-grammar.ebnf), [consolidated examples](language/examples/consolidated/README.md).
- [Normalized values and defaults](codex/CONTRACT.md), [properties](codex/PROPERTIES.md), [machine schema](codex/sbn.schema.json).
- [Core elements](codex/CORE.md), [relations](codex/RELATIONS.md), [roles and profiles](codex/PROFILES.md), [<!--count:profiles-->249<!--/count--> profile contracts](codex/profile-contracts.json) (<!--count:profiles.native-->4<!--/count--> native and <!--count:profiles.optional-->245<!--/count--> optional, in <!--count:packs-->19<!--/count--> packs).
- [Viewer/designer/verifier specification](utilities/README.md), [core ABI](utilities/contracts/core.d.ts), [scene ABI](utilities/contracts/scene.d.ts), [browser ABI](utilities/contracts/browser.d.ts).
- [Rendering rules](presentation/rendering-foundations.md), [layout](layout/connector-routing.md) and the [conformance set](conformance/README.md) (<!--count:cases-->2895<!--/count--> cases).
- [All-profile reference](../website/reference/profiles.html), [views and workareas](../website/guide/language.html), [bounded profile coverage](../docs/SBN/PROFILE-COVERAGE.md).

The shipped browser-facing [reference](../website/reference/index.html) is generated from these contracts. See [documentation](../docs/README.md) for implemented behavior and explicit release limits. These are open SBN specifications.

**Licence.** Everything in this directory, the notation, is under the PostgreSQL License: free to use, copy, modify and distribute for any purpose, with the copyright notice kept. See [LICENSE](LICENSE). The how-to-build and how-to-use documentation elsewhere in the repository is under the same licence (see [NOTICE.md](../NOTICE.md)). The source code, including the viewer, designer and verifier, is GPL-2.0-or-later. This is not legal advice.
