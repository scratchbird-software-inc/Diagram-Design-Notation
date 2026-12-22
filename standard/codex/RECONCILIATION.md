# Reconciliation ledger

The owner requested completion using the existing version and inference of the remainder. The baseline is runtime 0.8.0 and the existing surface/profile/unified-model packs. The effective new language/default contract is the already selected unreleased `ddn-next-1`.

| Earlier schema or ambiguity | Reconciled contract | Authority |
|---|---|---|
| `workareas` collection | One optional workarea per physical file; entry-file workarea alone active | Owner |
| View-local duplicate declaration names | File-unique names; file-qualified external references; independent repeatable display titles | Owner |
| Two design states; Accepted derived | Four user-set states; acceptance event/history and separate computed evidence validity | Owner |
| Generic Document separate from views | Document is an output-oriented view; Publication remains a capture job | Owner |
| Unfinished `typed_metadata` / `profile_options` delegates | Exact core/role/target/profile dispatch with closed property keys | Requested reconciliation |
| Generic column widths and inferred missing cells | Alignment, percentage, character minimum, line cap; null/empty distinction | Owner |
| Incomplete over-allocation rule | Progressive cap of tied leaders; automatic/equal remainder; rightmost explicit remainder | Owner |
| Table clipping/growth fallback | Shaded table-presence square when constraints cannot fit; ellipsis for capped text | Owner |
| General defaults can drift | Fixed versioned codex; new version required for changed standards | Owner |
| Native entity presumed complete SQL schema | Title-only/freeform valid; completeness follows purpose/profile | Owner |
| Separate/dynamic data loosely specified | Typed source/data/snapshot records, stable keys and coherent revisions | Language contract plus inference |
| Customer/Order example incorrectly used `owns` | Use `assoc`; retained `owns` responsibility targets remain unchanged | Existing endpoint contract |
| Missing CSV/dashboard output forms | Explicit document formats and bounded recipes | Owner |
| Property-less unknown extension records | Declared namespace/version/schema with typed data; no unqualified escape bag | Inferred closure |
| `x_mindmap.lines` absent from schema inventory | Added retained renderer setting, default 10 | Existing renderer/test evidence |
| `x_ui.commands` (authorization, validation, concurrency, failure, audit) and `x_ui.bindings` (control to field), carried over from `ui-contract@0.1` | Removed (2026-12-03): commands describe application behaviour, not the drawing; bindings duplicate `bind`. Neither was drawn, read or used | Owner |
| `x_custody`, `x_reconciliation`, `x_protocol`, `x_affinity`, `x_report`, `x_erp`, `x_constraint`, `x_workflow`, `x_boundary` (custody, retries, placement, report cutoffs, SQL bindings, enforcement, hidden state machines, boundary bindings) | Removed (2026-12-03): they record how software or an organisation behaves, and nothing draws them. A drawing shows such things with a state diagram, a rule, a requirement or a note | Owner |
| `x_affinity` (returns, 2026-12) | Added again with a new meaning and a drawing: the metadata of `affinity.record@1` (catalogue C031): `kind`, `note` on a group and `kind`, `also`, `pin`, `contributor` on a note. The family removed on 2026-12-03 (row above) was different and was never drawn; this one is drawn and checked. See `AFFINITY-RULES.md` | Owner (brief for `affinity.record@1`) |
| `x_ngt` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `ngt.record@1` (catalogue C032): `kind` on a private list and `kind`, `by`, `clarification`, `ranks` on an idea, with the view options `question`, `ranking_scale` and `participants`. The option is `ranking_scale` because `scale` is already the gantt option. See `NGT-RULES.md` | Owner (brief for `ngt.record@1`) |
| `x_mvote` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `mvote.record@1` (catalogue C033): `kind` on a round and `kind`, `voter`, `votes` on an item or a ballot, with the view options `question` (shared with the brainstorm and nominal group records) and `allowance`. See `MVOTE-RULES.md` | Owner (brief for `mvote.record@1`) |
| `x_ooo` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `ooo.record@1` (catalogue C036): `kind`, `stage` and `note` on a stage and `who` and `note` on an entry, with the view options `prompt` (shared with the brainstorm record) and `minutes`. See `OOO-RULES.md` | Owner (brief for `ooo.record@1`) |
| `x_check` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `check.sheet@1` (catalogue C065): `kind`, `group`, `note` and `counts` on a category row, with the view options `sheet` and `check_columns` (not `columns`, a name already taken by another option) and `period` (shared with the OKR tree). See `CHECK-RULES.md` | Owner (brief for `check.sheet@1`) |
| `x_spc` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `spc.chart@1` (catalogue C066): `label`, `value` and `note` on a point, with the view option `spc_baseline` (not `baseline`, a name already taken by the chart axes) and `unit` (shared with the burndown chart). See `SPC-RULES.md` | Owner (brief for `spc.chart@1`) |
| `x_qfd` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `qfd.house@1` (catalogue C067): `kind`, `weight`, `unit`, `direction`, `note` and `links` on a need or a characteristic and `correlation` on the `assoc` connect between two characteristics, with the view option `qfd_strengths` (not `scale`, a name already taken by the gantt chart). See `QFD-RULES.md` | Owner (brief for `qfd.house@1`) |
| `x_kano` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `kano.model@1` (catalogue C068): `kind` and `note` on a feature (container) and `kind`, `functional`, `dysfunctional`, `who` and `note` on a response (object), with the view option `kano_table` (the author's classification table; not `scale` or `columns`, names already taken by other profiles). See `KANO-RULES.md` | Owner (brief for `kano.model@1`) |
| `x_spag` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `spag.diagram@1` (catalogue C070): `kind` on a place (object) and `kind`, `path`, `order` and `note` on a step (assoc), with the view options `spag_unit`, `spag_scale` and `spag_note` (prefixed because `unit`, `scale`, `baseline` and `columns` are names already taken by other profiles). See `SPAG-RULES.md` | Owner (brief for `spag.diagram@1`) |
| `x_qplan` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `qplan.sheet@1` (catalogue C071): `kind`, `number`, `owner`, `note` and the four semicolon lists `characteristics`, `methods`, `criteria`, `evidence` on a step (object), with the view options `plan` and `qplan_scope` (prefixed so that it cannot be mistaken for the options named scope elsewhere). See `QPLAN-RULES.md` | Owner (brief for `qplan.sheet@1`) |
| `x_adr` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `adr.log@1` (catalogue C087): `number`, `status`, `date`, `context`, `decision`, `alternatives` (a semicolon list), `rationale` and `consequences` on a record (object), with the view options `adr_log` and `adr_note` (prefixed: note is also a role name). See `ADR-RULES.md` | Owner (brief for `adr.log@1`) |
| `x_tm` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `tm.model@1` (catalogue C104): `kind`, `type`, `note`, `category`, `target`, `status`, `mitigations` and `evidence` on an asset or a threat (object), `kind` on a trust boundary (container) and `kind`, `name`, `data` and `protocol` on a data flow (assoc), with the view options `tm_checklist`, `tm_scope` and `tm_review` (prefixed: scope and review are also used elsewhere). See `TM-RULES.md` | Owner (brief for `tm.model@1`) |
| `x_csf` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `csf.profile@1` (catalogue C105): `kind`, `outcome`, `function`, `category`, `current`, `target`, `evidence`, `action` and `note` on an outcome (object), with the view options `csf_profile`, `csf_levels` and `csf_note` (prefixed so that they cannot be mistaken for another profile's options). See `CSF-RULES.md` | Owner (brief for `csf.profile@1`) |
| `x_air` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `air.risk@1` (catalogue C106): `kind` (stakeholder or risk), `interest`, `stakeholders`, `stage`, `framework`, `evaluation`, `response`, `action`, `status` and `note` on a stakeholder or a risk (object), with the view options `air_system`, `air_purpose`, `air_stages` and `air_note` (prefixed so that they cannot be mistaken for another profile's options). See `AIR-RULES.md` | Owner (brief for `air.risk@1`) |
| `x_cte` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `cte.map@1` (catalogue C107): `kind` (control or evidence), `id`, `version`, `scope`, `owner`, `review` (control), `date`, `source` (evidence) and `note` on a control or an evidence item (object), and `coverage` on a mapping (`sysml.trace`), with the view options `cte_map`, `cte_scope` and `cte_note` (prefixed so that they cannot be mistaken for another profile's options). See `CTE-RULES.md` | Owner (brief for `cte.map@1`) |
| `x_rrp` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `rrp.plan@1` (catalogue C108): `kind` (plan), `id`, `response`, `owner`, `trigger`, `actions`, `before`, `after`, `accepted_by`, `evidence`, `status` and `note` on a risk response plan (object), with the view options `rrp_plan`, `rrp_levels` and `rrp_note` (prefixed so that they cannot be mistaken for another profile's options). See `RRP-RULES.md` | Owner (brief for `rrp.plan@1`) |
| `x_pm` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `pm.record@1` (catalogue C110): `kind` (`event`, `factor` or `action`; missing is a warning while drafting and an error in a review), `time`, `source`, `category`, `evidence`, `owner`, `due`, `status`, `addresses` and `note` on the entries of a postmortem record (object), with the view options `pm_title`, `pm_incident`, `pm_summary`, `pm_impact` and `pm_note` (prefixed so that they cannot be mistaken for another profile's options). See `PM-RULES.md` | Owner (brief for `pm.record@1`) |
| `x_req` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `req.board@1` (catalogue C112): `kind` (`request`; a missing kind is accepted), `id`, `requester`, `owner`, `needs` and `provided` (lists separated by semicolons), `stage` (one of the names in `req_stages`), `evidence` and `note` on the entries of a request record (object), with the view options `req_board`, `req_stages` and `req_note` (prefixed so that they cannot be mistaken for another profile's options). See `REQ-RULES.md` | Owner (brief for `req.board@1`) |
| `x_mon` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `mon.board@1` (catalogue C113): on a source (object; `kind` `source` or no kind) `value`, `unit`, `age`, `observed`, `warn`, `crit`, `bad` (`above` or `below`), `min`, `max` and `note`; on an event (object; `kind` `event`) `time`, `source`, `severity` (`info`, `warning` or `critical`) and `note`; with the view options `mon_board`, `mon_asof`, `mon_stale` and `mon_note` (prefixed so that they cannot be mistaken for another profile's options). See `MON-RULES.md` | Owner (brief for `mon.board@1`) |
| `x_chg` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `chg.log@1` (catalogue C114): on a change (object; `kind` `change` or no kind) `id`, `type`, `affected` (a semicolon list), `plan`, `criteria` and `met` (semicolon lists), `approvals` (a semicolon list of records `Who: decision`, split at the last colon; the decision is `approved`, `rejected` or `deferred`), `status` (`proposed`, `approved`, `scheduled`, `implemented`, `closed` or `cancelled`), `outcome` (`successful`, `partial`, `failed` or `rolled back`), `result` and `note`; with the view options `chg_log` and `chg_note` (prefixed so that they cannot be mistaken for another profile's options). See `CHG-RULES.md` | Owner (brief for `chg.log@1`) |
| `x_slr` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `slr.review@1` (catalogue C116): on an objective (object; `kind` `objective` or no kind) `id`, `service`, `window`, `measure`, `unit`, `target` (a finite number), `goal` (`atleast` or `atmost`), then either `observed` (a finite number) or the pair `good` and `total` (the observation is then good / total x 100), `min`, `max` (the gauge range) and `note`; with the view options `slr_review`, `slr_agreement` and `slr_note` (prefixed so that they cannot be mistaken for another profile's options). See `SLR-RULES.md` | Owner (brief for `slr.review@1`) |
| `x_sup` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `sup.record@1` (catalogue C117): on an entry (object) `kind` (`commitment`, `issue` or `handoff`), `id`, `party` (who made a commitment), `raised` (who raised an issue), `from` and `to` (the two parties of a handoff), `commitment` (the id of the commitment an issue or handoff concerns), `due` and `time` (text as written, never parsed), `status` (a fixed word for the kind), `evidence`, `agreed` (`both`, `buyer`, `supplier` or `none`) and `note`; with the view options `sup_record`, `sup_buyer`, `sup_supplier` and `sup_note` (prefixed so that they cannot be mistaken for another profile's options). See `SUP-RULES.md` | Owner (brief for `sup.record@1`) |
| `x_val` (new, 2026-12) | New metadata family, never in an earlier codex: the metadata of `val.plan@1` (catalogue C098): on an element (object) `kind` (`stakeholder` or `scenario`), `id`, `concern` (of a stakeholder), `stakeholders`, `criteria` and `met` (lists separated by semicolons), `observed`, `result` (`not run`, `passed`, `failed` or `inconclusive`) and `note`; with the view options `val_plan`, `val_use` and `val_note` (prefixed so that they cannot be mistaken for another profile's options). See `VAL-RULES.md` | Owner (brief for `val.plan@1`) |
| `x_protocol_role`, `x_zone`, `x_detail_steps` | Removed (2026-12-03): free text or lists with no stated purpose; nothing read or used them | Owner |
| `x_interaction`, `x_sequence`, `x_row_height`, `x_phases` (layout), `x_source_fraction`, `x_target_fraction` (route) | Removed (2026-12-03): no metadata slot on layout or route records referred to them, so no file could set them. Connector end positions are `route.source_fraction` / `route.target_fraction` in appearance | Owner |
| `x_sticky`, `x_art`, `x_link`, `x_mindmap` | Removed (2026-12-03): nothing drew them. Paper colour, pins and tape are a use's `background` and `decorations`; artwork is an `asset` shown as a `background` image; a reference to another file uses the reference's own `file`; `x_mindmap.lines` (row above) capped the visible body rows of a mind-map entity in the proof of concept, but the current renderer has no row cap and nothing read it | Owner |

The generated [machine ledger](reconciliation.json) preserves all 249 advertised baseline property dispositions and 47 structured baseline entries. Source baseline IDs remain attached to each surviving shared property binding. Core and retained role contracts preserve their catalogue mappings; no NO-GO item is changed to GO by this reconciliation.

The following choices are inferred and frozen for this candidate, rather than attributed to the owner:

- Cell defaults: left/top, automatic percentage, minimum 1 character and maximum 6 displayed lines. The owner's `19:6` was a notation example.
- Character measurement: default-font zero advance and line-height. Pixel remainders use descending fractional remainder, ties left-to-right.
- Paper recipes: A4 portrait for PDF/DOCX/ODT; content extent for flow/data outputs; the general publication figure default is retained.
- Normalized JSON separates reference names from titles and core payloads from retained metadata. It is not another source notation users need to learn.
- Previously open metadata records receive explicit typed fields based on retained validators, plus bounded inferred shapes where the old contract had none. Real arbitrary application data remains a typed JSON value under a declared data/schema boundary.
- Templates normalize parameterized property settings into their own settings map; expansion validates the resulting target property.
- The reference harness checks command transitions and supplied verification evidence but does not authenticate the user or replace the product verifier.

Historical packs remain intact as evidence. Their generated schemas must not be loaded alongside this pack as competing authorities. The maintained project source has not been changed.

## Complete-profile implementation reconciliation — 23 October 2026

The owner's request to finish all 151 bounded profiles exposed missing carriers in the consolidated schema for already-retained behavior. The adopted `ddn.schema.json`, property codex, compiled implementation and portable consumer schema now agree on quality histogram/Pareto/waterfall/boxplot transforms, explicit histogram boundaries, overlay arrangement, typed waterfall step bindings, business-calendar holidays, explicit matrix category labels and band boundaries, Equal Earth, and numeric gauge versus text link-target bindings.

Canonical spellings remain probability/drop/boxplot/linear/iqr; historical spellings do not become aliases. Explicit supported chart marks dispatch independently of a profile's default. Conditional defaults omit identity-only chart settings for the retained nonidentity quality transforms. Existing default values and public utility ABI declarations are unchanged.

[Implementation decisions and exact representations](../../docs/DDN/IMPLEMENTATION-DECISIONS.md) provide the reviewed detail. The two new property records are P06622 (`view_definition.calendar.holidays`) and P06623 (`document.calendar.holidays`). Updated source digests record these intentional amendments; they do not assert commercial product or release qualification.

## Paper and stationery extension — 23 October 2026

The owner's paper-shadow, push-pin, paper-clip, note-pad and sticky-note samples
extend presentation in the same unreleased `ddn-next-1` candidate. The existing
canonical nullable `shadow` object now accepts a silhouette, opacity and lift;
its supplied members can be omitted using documented context defaults. Scalar
`shadow centre` is a short spelling for its `kind` member, while structured and
null shadow notation remain unchanged.

P06625 adds shared-definition shadow settings. P06626–P06635 add `style.paper`
and `decorations` on definitions, appearances, views, placed views and documents.
P06636 exposes the existing `background.color` setting on shared definitions,
with absence preserving existing plain appearance. Note/pad surfaces use a
contextual `#fff59d` standard colour beneath explicit CSS/default/file colours.
No property IDs are renumbered. The codex property count is reconciled to its
actual rows, including the previously added P06624 publication collection.
[Paper and stationery](PAPER-AND-STATIONERY.md) defines defaults, bounds, CSS hooks
and source examples. These are visual attachments, not additional semantic
types, collaboration votes or acceptance signals.

## Background texture extension — 23 October 2026

P06637–P06642 add nullable `background.texture` to workareas, definitions,
appearances, view definitions, placed views and documents. The five bounded
record members select paper/linen/grid/dots, colour, opacity, scale and seed.
There are now 6,642 property bindings and 743 structured member entries. No
existing IDs or defaults change. [Background textures](BACKGROUND-TEXTURES.md)
defines the versioned member defaults, cascade and local vector rendering.

## New-document modes — 25 October 2026

Owner-requested P06651 `workarea.mode` adds explicit `standalone` to the unreleased contract. Omitted `mode` resolves to `workarea`, preserving existing behavior and every prior default. Standalone exposes one view/document from the entry-file include closure; its extent follows the view and has no surrounding workarea navigation. More than one view is structurally invalid; unfinished zero-view draft/in-progress documents remain editable but cannot pass review. Included workarea settings remain inactive. This is an opt-in extension, not a reinterpretation of existing files or a commercial permission capability.

## Fixed dashboard surfaces, 25 October 2026

The owner added a surface-layout choice before diagram type: dynamic and TV dashboards in open DDN, with physical-page and presentation choices shown unavailable for Weaver. [View surfaces](VIEW-SURFACES.md) freezes the pixel presets and inference for font/scale/paint defaults. The six new view properties are opt-in; existing dynamic rendering and publication page settings remain unchanged.
*Superseded 2026-12-04 (owner):* the unavailable physical-page and presentation choices were removed; DDN's tools offer
only what DDN itself supports. See [View surfaces](VIEW-SURFACES.md).
