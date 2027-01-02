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

## What each part is called

| Part | Name |
| --- | --- |
| SBN specification ([`standard/`](standard/README.md)) | Open notation standard |
| Browser viewer | Reference viewer |
| Visual designer | Reference designer |
| Verifier | Reference verifier |
| JavaScript libraries ([`project/sbn/packages/`](project/sbn/README.md)) | Reference implementation libraries |
| The Python tools in SBStudio, a separate project | Native SBN implementation |

"Reference" means that a tool shows how the standard works. It is not the only right way to do it, and other implementations are welcome. The tools are still pre-release.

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

**Check the licence first. There are two.**

| You want to | What applies |
| --- | --- |
| Write and share your own diagrams | Your text is yours. Icons and fonts in a picture keep their own licences. |
| Write your own reader, editor or converter from the standard | PostgreSQL License. Your program can use any licence you choose. |
| Run the SBN tools as they are | GPL-2.0-or-later. You may use them for any purpose, also at work. |
| Put the SBN libraries, or code copied from them, in software you give to others or on a web page that others open | GPL-2.0-or-later. It sets conditions on that software, also about its source code. Check them before you ship, above all if your software is closed source. |

This is not legal advice. The full map is in [NOTICE.md](NOTICE.md).

The tools are browser modules. They have no server code, and they do not fetch anything or send your data anywhere. Read the guide [Put a diagram on your page](website/guide/embed.html) and try [examples/embed/](examples/embed/README.md). The converter is one file for Node 18 or newer. It reads <!--count:formats.read:word-->eleven<!--/count--> formats: Mermaid, DOT, PlantUML, Structurizr, BPMN, GraphML, draw.io, IDS 1.0, event logs as CSV and XES, and BCF issue packages (IDS, the event logs and BCF it can also write out).

## Status

SBN is stabilising. `sbnd_v1.00` is the baseline for the notation. The tools are pre-release (version 0.0.0) and are not published to any package registry. [What is stable](standard/README.md#what-is-stable) lists every part, its version and whether it can still change. Not everything is final; [implementation and its limits](docs/SBN/IMPLEMENTATION.md) says what is open. The 0.8 proof of concept is retired and has no compatibility mode.

## Build and test

You only need this to change the project. See [docs/SBN/BUILDING.md](docs/SBN/BUILDING.md). Build in a disposable clone. [AGENTS.md](AGENTS.md) holds the rules for AI agents.

## Licences

Two licences apply. The notation ([`standard/`](standard/LICENSE)) and the how-to-build and how-to-use documentation (this README, [CONTRIBUTING.md](CONTRIBUTING.md), [`docs/`](docs/LICENSE), the package and example READMEs and the guide pages of the website) are under the PostgreSQL License (`PostgreSQL`). The source code, the converters, the website code, the gallery pictures and the `.sbnd` sample files are [GPL-2.0-or-later](LICENSE). Fonts and icons keep their own licences. [NOTICE.md](NOTICE.md) has the full licence map. This is not legal advice.

## Help and contributing

Ask questions and report problems in the repository's issues. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you send a change, and see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) and [SECURITY.md](SECURITY.md). SBN is sponsored by [ScratchBird Software Inc.](https://scratchbird.ca)
