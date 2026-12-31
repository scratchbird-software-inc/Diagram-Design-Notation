# Kanban board (`kanban.board@1`)

Catalogue entry C047, "Kanban workflow". `kanban.board@1` draws a Kanban board: one column for each
state of a workflow, left to right, with the cards that are in each state stacked inside it. A column
may carry a work-in-progress (WIP) limit. It is display only: nothing moves a card, nothing enforces
the limit, and a board alone is not a claim that every Kanban practice is implemented.

## Elements

| Item | Drawn as |
|---|---|
| `container` | A **column**: a titled box with a count of its cards, an optional WIP limit and a kind |
| `object` | A **card**: its title, and under it the owner, the size and a blocked marker when given |
| `note` | A note beside the board |

There are no connectors. The profile has two element types, so at the top level `as` is written
(`element "Doing" as container`); a card written inside a column needs no `as`.

## Which column a card is in

Owner choice, as in `block.grid@1`: **an element indented under a column is a card in that column.**
The decoded model records an ordinary `members` list on the column, so a `members` list written by
hand means the same. Cards stack in the order written.

This was chosen over a connector between a column and a card (a `part` relation, as a dimension's levels
use) and over a column name written on each card (as `git.history@1` names a branch). Nesting needs no
second statement per card, it cannot name a column that does not exist, and a renamed column keeps its
cards. The choice comes from the profile contract (`nested_children`: `container` → `object`).

A card written at the top level is in no column. It is listed under the board, marked "(no column)", and
gives the warning `SBN-KANBAN-NOCOLUMN`, as an unplaced item does in `quadrant.chart@1`. A card in two
columns is the error `SBN-KANBAN-COLUMN`.

## Settings (`metadata.x_kanban`)

On a column:

| Field | Meaning |
|---|---|
| `kind` | `start`, `active` or `done`. Default `active`. A `done` column has a check mark in its header; a `start` column has none (it is the state work is taken from). |
| `wip` | The WIP limit: a whole number, at least 1. Without it the column has no limit. |

On a card:

| Field | Meaning |
|---|---|
| `owner` | Initials or a name, shown at the left of the line under the title |
| `size` | Text such as `S`, `M`, `L` or `3`, shown at the right of that line. Write a number in quotes |
| `blocked` | `true` draws a red stripe down the card's left edge and the word "blocked" |

## Over the limit

When a column holds more cards than its `wip`, its count is drawn as `cards / limit` (for example
`4 / 3`) in the warning colour, and the column gives the warning `SBN-KANBAN-WIP`. A column at its limit,
or under it, shows its count without the limit as `3 / 3` or `2 / 3`: a column with a limit always shows
the limit.

```
view "sprint" as "kanban.board@1"
    element "To do" as container
        with
            metadata
                x_kanban
                    kind start
        element "Write the guide"
    element "Doing" as container
        with
            metadata
                x_kanban
                    wip 2
        element "Fix the login page"
            with
                metadata
                    x_kanban
                        owner "AB"
                        size "M"
                        blocked true
    element "Done" as container
        with
            metadata
                x_kanban
                    kind done
        element "Set up the build"
```

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-KANBAN-WIP` | warning | a column holds more cards than its `wip` |
| `SBN-KANBAN-NOCOLUMN` | warning | a card is in no column |
| `SBN-KANBAN-COLUMN` | error | a card is in two columns |

## Not included in this version

- **Transition history** (when a card moved from one column to the next).
- **Swim lanes** (rows across the columns).
- **Card dependencies** (one card waiting for another).
- Moving cards, enforcing WIP limits and measuring flow.

The drawing arithmetic is in `standard/presentation/rendering-kanban.md`.

Gallery example: `website/examples/basics/150-kanban-board.sbnd`.
