# Changelog

## Unreleased

- Declare the remaining functions the modular browser APIs export: the browser contract now re-exports `createRuntime` and `createVerifier` from the core contract and declares `createBrowserRuntimeOptions`, `createModularRuntimeOptions` and `createCommandService`. The modular designer API also exports `verifySourcesWithModel`. A contract test fails when a modular browser API exports an undeclared function; `getViewerHandle` is excluded as an internal viewer handle.
- Add `verifySourcesWithModel(verifier, sources, options)` to the declared browser API. It returns the verification report with the decode that was verified (`VerifiedModel`, the language package's decode result), so a host that inspects or patches the sources does not decode them again. The worker-backed browser verifier returns the decode its worker already sent to the page; the model is absent when decoding did not complete.
- Account verification memory with the exact length of the model's stable serialization (`stableStringifyLength`) instead of building that string only to measure it. The accounted figure is unchanged; on a 1.54 M-character model the step fell from about 10 ms to 3 ms.
- Reuse the runtime registry's merged registrations until a pack is installed. Every lookup had rebuilt and deep-frozen the whole registration set, and the viewer asks once per projected item, so a 30-endpoint dashboard spent about half its render time re-freezing. Rendered SVG is byte-identical; creating that workspace fell from about 2.5 s to 1.4 s and each page render from about 1.6 s to 0.5 s.
- The viewer no longer verifies on each refresh by itself. It verifies only while a designer is attached, so the designer still shows verification diagnostics for what a user edits, and a viewer alone renders already-verified DDN without paying for verification. This follows the owner's statement of the component roles (verifier: user-edited DDN; viewer: already-verified DDN; designer: creating and editing). The switch is internal to the viewer handle; the declared browser API is unchanged.
- Add `verifyDecodedSources(verifier, sources, decoded, options)` to the verifier package for callers that have already decoded the sources. It reports exactly what `verifySources` reports. It reuses the supplied result only when that result is an unmodified, completed `decodeSources` result made without `previous` over exactly the captured sources (entry, ids, text and revisions); otherwise it decodes again.
- Reduce repeated whole-model work in decoding and verification. `verify` no longer re-hashes a snapshot that `verifySources` has just built, and its cache key uses the semantic fingerprint instead of re-hashing the model. References are collected in the bundle schema pass rather than a second walk of every file. During decoding's resolve phases, reference lookups use a record index built once per bundle (`withRecordIndex` in the model package). Decoded models, diagnostics and verification reports are unchanged; on a 1.75 M-character catalog, decode took about 42% less time and `verifySources` about 32% less.
- Add `chebotko.conceptual@1` (method MT22), the Chebotko conceptual data model for Cassandra and YCQL design. It inherits `chen.binary@2`, renders with the Chen projection, requires cardinality at both ends in review, and rejects n-ary relationships. Profiles now total 152.
- Remove a stale reference to a nonexistent codex build script from the codex README.

## ddn-next-1 — 2026-10-28 public repository migration

- Replace the incompatible 0.8 proof of concept with the standalone DDN implementation developed in the DDN open-source tree.
- Adopt the current language, property/default codex, utility API 1.0, type declarations and 151 bounded profile contracts.
- Deliver read-only viewer, local visual designer and shared verifier as ESM, single-file HTML and modular offline tools.
- Replace the public website, documentation and wiki with current syntax/API material, converted examples and buildable references.
- Preserve all 163 converted original examples and 466 views, with current additions bringing the gallery to 166 examples and 474 views; preserve original conversion hashes and third-party attribution.
- Replace legacy tests and workflows with standalone boundary/type/runtime/browser/website qualification and gated Pages publishing. Retired implementation and release notes remain in Git history.

The language identifier is not a semantic package release number. Package manifests retain their upstream staging version. Chromium test evidence does not establish the full cross-browser, accessibility, performance or external-output-adapter release matrix.
