# SBN — ScratchBird Notation

SBN is a plain-text file format for diagrams. This repository holds the standard for the format, which anyone may implement, and a free pre-release reference implementation: tools that read, check, edit and convert it.

[Website](https://scratchbird-software-inc.github.io/ScratchBird-Notation/) · [Try the designer](https://scratchbird-software-inc.github.io/ScratchBird-Notation/tools/index.html?mode=design) · [Downloads](https://scratchbird-software-inc.github.io/ScratchBird-Notation/download/) · [Wiki](https://github.com/scratchbird-software-inc/ScratchBird-Notation/wiki)

## What is here

| Path | Contents |
| --- | --- |
| [`standard/`](standard/README.md) | The notation: language, codex, rendering rules, conformance set, tool contracts |
| [`project/sbn/`](project/sbn/README.md) | The pre-release reference implementation: viewer, visual designer, verifier, converter |
| [`website/`](website/README.md) | The generated site: guides, gallery, reference, downloads |
| [`docs/`](docs/README.md) | Documentation, [build notes](docs/SBN/BUILDING.md) and [design criteria](docs/SBN/DESIGN-CRITERIA.md) |
| [`examples/embed/`](examples/embed/README.md) | Small examples that show a diagram, check a file and convert a file |

## See it working

Use the hosted website, or open [website/index.html](website/index.html) in a desktop browser. Keep the `website` folder whole. It works offline from files, with no server, account or network.

## An example

```text
erd Sales
    Customer
    Order
    connect Customer to Order
```

The verifier reports this text as valid.

## Use it in your own project

The tools are browser modules. They have no server code, and they do not fetch anything or send your data anywhere. Read the guide [Put a diagram on your page](website/guide/embed.html) and try [examples/embed/](examples/embed/README.md). The converter is one file for Node 18 or newer. It reads eleven formats: Mermaid, DOT, PlantUML, Structurizr, BPMN, GraphML, draw.io, IDS 1.0, event logs as CSV and XES, and BCF issue packages (IDS, the event logs and BCF it can also write out).

## Status

SBN is stabilising. `sbnd_v1.00` is the baseline for the notation. The tools are pre-release (version 0.0.0) and are not published to any package registry. Stability tags for the tool APIs are being added. Not everything is final; [implementation and its limits](docs/SBN/IMPLEMENTATION.md) says what is open. The 0.8 proof of concept is retired and has no compatibility mode.

## Build and test

You only need this to change the project. See [docs/SBN/BUILDING.md](docs/SBN/BUILDING.md). Build in a disposable clone. [AGENTS.md](AGENTS.md) holds the rules for AI agents.

## Licences

Two licences apply. The notation ([`standard/`](standard/LICENSE)) and the how-to-build and how-to-use documentation (this README, [CONTRIBUTING.md](CONTRIBUTING.md), [`docs/`](docs/LICENSE), the package and example READMEs and the guide pages of the website) are under the PostgreSQL License (`PostgreSQL`). The source code, the converters, the website code, the gallery pictures and the `.sbnd` sample files are [GPL-2.0-or-later](LICENSE). Fonts and icons keep their own licences. [NOTICE.md](NOTICE.md) has the full licence map. This is not legal advice.

## Help and contributing

Ask questions and report problems in the repository's issues. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you send a change, and see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md). SBN is sponsored by [ScratchBird Software Inc.](https://scratchbird.ca)
