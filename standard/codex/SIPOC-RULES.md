# SIPOC table (`sipoc.table@1`)

Catalogue entry C078, "SIPOC". `sipoc.table@1` draws a one-page table that **sets the boundary of a process before anyone
draws its detail**: who supplies it, what goes in, the main steps, what comes out and who receives it. SIPOC is the five
words Suppliers, Inputs, Process, Outputs, Customers. Everything shown is something the author wrote. Nothing is inferred,
nothing is measured and no process is run.

## What this version covers, and what it does not

The catalogue entry covers SIPOC records linking suppliers, inputs, the process boundary, outputs and customers. This
version covers one process on one page, with those five columns, the events that start and end the process and optional links
between entries of neighbouring columns. It is not a complete process execution or quality-management system.

## The table and its entries

| Item | Drawn as |
|---|---|
| The view | **The table.** Its options give the two boundary captions (below) |
| `container` element with `x_sipoc.column` | One of the **five columns** |
| `object` element written indented under a column | An **entry** in that column |
| `assoc` connector between two entries | A **link** (adjacent columns only) |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. As in `kanban.board@1` (and `block.grid@1`), **an element indented under a container is in that container**
(the profile's `nested_children`: `container` to `object`), and the entries stack in the order written.

The five columns are always drawn left to right in this fixed order, whatever order the containers are written in:

| `x_sipoc.column` | Heading | Line under the heading |
|---|---|---|
| `supplier` | Suppliers | Who gives us what we need |
| `input` | Inputs | What we need to start |
| `process` | Process | The main steps, in order |
| `output` | Outputs | What the process produces |
| `customer` | Customers | Who receives the outputs |

The headings and the lines are the same plain words in every file. A column container's own title is not drawn.

## Settings

View options (`projection.options`), both text, both optional, neither judged:

| Option | Meaning |
|---|---|
| `starts_when` | The event that starts the process. Drawn as a small caption `Starts when: ...` above the steps |
| `ends_when` | The event that ends the process. Drawn as a small caption `Ends when: ...` below the steps |

On a column container (`metadata.x_sipoc`): `column`, one of the five words above (text).
On an entry (`metadata.x_sipoc`): `note`, a short text drawn in small type under the entry's title.

## What is drawn

- The **five headings** in boxes along the top.
- The **Process** column as a chain of **numbered steps**, top to bottom, in the order written: the written order is the step
  order. The other four columns are plain boxes, stacked in the order written.
- A column with no entries shows a dashed box saying `None written`.
- The two **captions** above and below the chain, when the options are given.
- A **link** is a thin line with a dot at each end, drawn across the gap between two **neighbouring** columns (Suppliers
  and Inputs, Inputs and Process, Process and Outputs, Outputs and Customers), from the side of one entry to the side of the
  other. The usual use is an input to its supplier, or an output to its customer. **Version 1 draws a link only between
  adjacent columns.** A link between other columns is a warning and is not drawn, so that no line ever crosses a column.
- An entry in no column is listed under the table, marked `(no column)`. A container that cannot be a column is listed
  there too, with the reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-sipoc.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-SIPOC-COLUMN` | error; for a column name that is only missing, an error in a review and a warning while drafting | a container has no `x_sipoc.column` (missing), or a name that is not one of the five (error), or two containers name the same column (error; their entries are drawn together in that column), or an entry is in two columns (error), or an entry is in no container (missing) |
| `SBN-SIPOC-EMPTY` | warning | a column has no entries, or no container names it |
| `SBN-SIPOC-STEPS` | warning | the Process column has 1 or 2 steps, or more than 8 (a process with no steps gives only the empty-column warning) |
| `SBN-SIPOC-LINK` | warning | a link does not join entries of adjacent columns, or an end of it is in no column |

**Drafts.** A column name or a column placing that is missing is an **error when the file is checked as finished** (review
level) and a **warning while it is a draft**, so that a new container or entry, not yet filled in, can still be edited (the
convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1` and `incident.timeline@1`). The picture is the same
either way.

**Why 3 to 8 steps.** A SIPOC keeps the process high level. Fewer than 3 steps is usually a sign that something was left out;
more than 8 is usually a detailed flow in the wrong diagram.

## Not included in this version

- **Swim lanes or detailed step flow.** Use a flow diagram or BPMN for that. The steps here are a numbered list, not a flow:
  no arrows join them.
- **Measures or targets** for outputs.
- **Voice-of-the-customer and requirements capture.**
- **Several processes on one page.** One view is one process.
- Links between columns that are not neighbours.

Gallery example: `website/examples/basics/155-sipoc-table.sbnd`.
