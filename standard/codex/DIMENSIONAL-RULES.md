# Dimensional model (`dimensional.star@1`)

Owner direction, 3 December 2026 (Phase 1, item 1.4b). `dimensional.star@1` is
the standard profile for a dimensional model: a star or snowflake schema. It is
an ERD-style diagram. Naming a view `dimensional.star@1` tells the reading
software to lay the model out as stars, to show measures, grain and hierarchy
levels in the boxes, and to draw crow's-foot marks by default.

The profile describes only what is drawn. It does not check whether a model is
good: whether every fact has a time dimension, a declared grain or measures is
the modeller's business. It does not aggregate, query or generate SQL.

The notation follows published practice: Kimball and Ross, *The Data Warehouse
Toolkit* (3rd edition, 2013) for star and snowflake schemas, grain,
role-playing, degenerate and bridge dimensions, additivity and slowly changing
dimensions; and Golfarelli, Maio and Rizzi, "The Dimensional Fact Model"
(1998) for drawing a dimension's hierarchy as a tree of levels.

## What it shows

A fact table in the centre holds the numbers being measured (sales amount,
quantity). Around it, dimension tables hold the descriptions used to group and
filter those numbers (date, product, store). Each fact row points to one row in
each dimension, so a connector is drawn *many* at the fact and *one* at the
dimension. A snowflaked dimension is split into further tables (product →
category) that sit further out. A hierarchy (day → month → quarter → year) is
the path a report follows when it rolls figures up.

## Elements and connectors

| Item | Drawn as |
|---|---|
| `fact` | A box: title; grain on one line, in italics, when given; its **measures**, then its **keys** |
| `dimension` | A box: title; its **keys**, its hierarchy **levels** (fine to coarse) with the level tree in lanes at the right edge, then other **attributes** |
| `bridge` | A box between a fact and a many-valued dimension |
| `field` | A row in its owner's box (declared as the owner's member) |
| `metric`, `aggregate`, `cube`, `materialized_view`, `semantic_model` | Context items, drawn as in native SBN |
| `ref` | Fact → dimension, dimension → snowflaked dimension, or through a bridge. Drawn with crow's-foot marks: **many** at the source and **one** at the target unless `properties.source_mark` / `properties.target_mark` say otherwise. A connector title names a role-playing dimension (for example two connectors from Sales to Date titled "order date" and "ship date") |
| `part` | From a level field to the coarser level field it rolls up to, both inside one dimension (`connect DateDim at day to DateDim at month as part`). Drawn inside the dimension's box as the level tree, not as an arrow across the diagram. A hierarchy may branch (day → week → year and day → month → quarter → year) |
| `assoc` | Any other drawn association |

## Drawn fields (`metadata.x_dim`)

All fields are optional and describe only what is drawn.

| Field | On | Meaning |
|---|---|---|
| `grain` | `fact`, `dimension`, `bridge` | Text drawn under the title, for example "one row per order line" |
| `kind` | `field` | `measure`, `key`, `level`, `attribute` or `degenerate`; chooses the group the row is drawn in. `degenerate` (a dimension value kept on the fact, such as an order number) is drawn with the keys and tagged `DD` |
| `additivity` | `field` | `additive`, `semi` or `non`. A semi-additive measure (a balance, summed across stores but not across days) is tagged `semi`; a non-additive one (a unit price or ratio) is tagged `non`. Additive measures carry no tag |
| `scd` | `field` | Slowly changing dimension type, 0 to 7, drawn as a tag such as `SCD2` |

Without `kind`, a field joined by a `part` connector is a level; otherwise a
field with a key is a key; any other fact field is a measure and any other
dimension field is an attribute.

## Layout

The default layout is `star`, a layout value available to any graph view:

- Each fact is the centre of its own star, with its dimensions on a ring around it.
- A snowflaked dimension sits further out, along the direction of the dimension it hangs from.
- With several facts (a constellation), the stars sit side by side. A dimension used by more
  than one fact (a conformed dimension) stands in a column between them, followed by the
  dimensions further out from it.
- Explicit positions still win, and a view may choose any other layout.

## Checks

| Code | When | Result |
|---|---|---|
| `SBN-DIM-LEVEL` (warning) | A `part` connector does not join two fields of the same dimension, or hierarchy levels form a cycle | The connectors are drawn as ordinary arrows instead of a level tree |

Endpoint rules: `ref` joins facts, dimensions, bridges and their fields; `part`
joins two fields; `assoc` joins any palette items.

## Example

`website/examples/basics/116-dimensional-star.sbnd` has two views: a sales star
with a snowflaked category and a role-playing date, and a constellation where
sales and inventory share conformed date, product and store dimensions.

```
element SalesFact as fact
    with
        members
            item sales_amount
            item sales_date
        metadata
            x_dim
                grain "one row per order line"
element sales_amount as field
    with
        title "amount"
        content
            parent SalesFact
            ordinal 0
        metadata
            x_dim
                kind measure

view "star" as "dimensional.star@1"
    use SalesFact
    use DateDim
    connect SalesFact to DateDim as ref
        with
            title "order date"
    connect DateDim at day to DateDim at month as part
```

## Not included

- The full Dimensional Fact Model drawing, in which each attribute is a small circle on a tree
  growing out of the fact. Level trees are drawn inside dimension boxes instead; the full DFM
  drawing could be a later profile.
- Modelling policy, aggregation, query or SQL generation.
