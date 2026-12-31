# Quadrant chart (`quadrant.chart@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `quadrant.chart@1` draws the common 2×2
matrix: a square plot divided by two axes into four named quadrants, with each item placed by two
scores. It is display only: scores are written by the author, never computed.

## Elements and connectors

| Item | Drawn as |
|---|---|
| `object` | A dot at its scores, with its title beside it. This is the only element type, so `as` may be omitted (`element "Offline mode"`). |
| `note` | A note beside the plot |
| `assoc` | An optional arrow between two items (an open arrowhead at the target), for example "builds on". The only connector type, so `as` may be omitted. |

## Position (`metadata.x_quadrant`)

| Field | Meaning |
|---|---|
| `x` | 0 to 1, left to right |
| `y` | 0 to 1, bottom to top |

An item without both scores is listed under the plot, marked "(no position)", and gives the warning
`SBN-QUADRANT-POSITION`. A score outside 0–1 is an error.

## Labels (projection options)

| Option | Meaning |
|---|---|
| `x_low`, `x_high` | Labels at the left and right ends of the x axis |
| `y_low`, `y_high` | Labels at the bottom and top ends of the y axis |
| `q1` … `q4` | Quadrant names: `q1` top right, `q2` top left, `q3` bottom left, `q4` bottom right |

```
view "priorities" as "quadrant.chart@1"
    with
        projection
            options
                x_low "Low effort"
                x_high "High effort"
                y_low "Low value"
                y_high "High value"
                q2 "Quick wins"
    element "Saved searches"
        with
            metadata
                x_quadrant
                    x 0.2
                    y 0.85
```

## Not included

Computing scores from data, and charts with more than two axes.

Gallery example: `website/examples/basics/119-quadrant-chart.sbnd`.
