# Event model (`event.model@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `event.model@1` draws Event Modeling: a
timeline read left to right in three bands, coloured by element type as the method publishes it. It
is a drawn model only: nothing generates code.

## Elements and connector

| Role | Band | Drawn as |
|---|---|---|
| `em.screen` | interaction | a white wireframe box with a title bar |
| `em.automation` | interaction | a grey rounded box with a gear mark |
| `em.command` | commands and read models | blue |
| `em.view` | commands and read models | green (a read model) |
| `em.event` | events | orange |
| `em.flow` | — | an arrow; the only connector type, so `as` may be omitted |
| `note` | — | a note beside the model |

The `em.*` roles are namespaced like other method roles and are also known to `sbn@1`.

## Lanes (`metadata.x_em.lane`)

Screens and automations sit in actor lanes, events in stream lanes, named by `x_em.lane` (defaults
"User", "Automation" and "Events"). Commands and read models share one lane. Lanes are ordered by
first appearance within their band.

## Time and placement

Elements are in source order, left to right. An element joins the column of the element that flows
into it when its lane is free there, so a screen, its command and its event form one vertical slice;
otherwise it starts the next column. Arrows run straight up or down within a column and through the
gaps between columns otherwise, each in its own lane.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-EM-FLOW` | error | an arrow other than screen or automation → command, command → event, event → read model, read model → screen or automation |
| `SBN-EM-COMMAND` | warning | a command that produces no event |
| `SBN-EM-VIEW` | warning | a read model fed by no event |

Events are core events, so a complete model states `content form "definition"` on them, as in the
example.

## Not included

Code or schema generation, given/when/then scenarios, and slice specifications.

Gallery example: `website/examples/basics/125-event-model.sbnd`.
