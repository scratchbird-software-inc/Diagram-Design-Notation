# Rendering conformance set

**Status: first cut, written for the owner's review.** It lets a program that draws DDN prove that it draws what the reference
code draws. The reference code is the standard viewer's presentation package; the rules are in `standard/presentation/`
(`rendering-foundations.md` and the chapters that follow it).

## What is in it

| Path | Contents |
| --- | --- |
| `ddn/NNN-name.ddn` | one small DDN file per case; the view is named `view` |
| `scenes/NNN-name.scene.json` | the scene the reference code draws from that file |
| `widths.json` | the width of every string the cases ask to measure, in Inter |
| `cases.json`, `index.md` | the list of cases: what each shows and which rule it exercises |

There are 769 cases: the first 100 (cases 001 to 100) are text on a card, the 13 named shapes and their variants, tables, role glyphs, connector routing (straight,
offset, around an obstacle, pairs, fans, crossings, a diamond, curved, authored waypoints and sides), connector labels,
arrowheads, the layout algorithms and group titles; cases 101 to 112 are sequence diagrams (`rendering-sequence.md`) and cases 113 to 120 are timing diagrams (`rendering-timing.md`) cases 121 to 131 are railroad syntax diagrams (`rendering-railroad.md`) cases 132 to 139 are Chen diagrams (`rendering-chen.md`) cases 140 to 147 are fishbone diagrams (`rendering-fishbone.md`), cases 148 to 154 are tree profiles and cases 155 to 160 are event models (`rendering-trees.md`); case 161 is a timing duration span and case 162 a long group title cut with an ellipsis, both added later. Cases 163 to 179 are mind maps (`rendering-mindmap.md`) and cases 180 to 186 are rack elevations (`rendering-rack.md`). Cases 187 to 208 are bar charts (`rendering-chart-common.md`, `rendering-chart-bar.md`). Cases 209 to 226 are line, area and point charts, trends and layers (`rendering-chart-line.md`). Cases 227 to 249 are pie, donut, funnel and gauge charts (`rendering-chart-pie.md`). Cases 250 to 265 are radar, parallel-coordinate and candlestick charts (`rendering-chart-radar.md`). Cases 266 to 282 are histogram, Pareto and waterfall charts (`rendering-chart-quality.md`). Cases 283 to 305 are sample charts: the histogram, density, Q–Q and quantile dots (`rendering-chart-samples.md`); cases 306 to 319 are distribution charts: box, violin, dot plot and beeswarm (`rendering-chart-distributions.md`); cases 320 to 340 are hierarchy charts: treemap, trees, sunburst, circle packing and packed bubbles (`rendering-chart-hierarchy.md`); cases 341 to 352 are link charts: Sankey, arc, force and edge bundle (`rendering-chart-links.md`); cases 353 to 370 are dense charts: heatmap, density heatmap, calendar and word cloud (`rendering-chart-dense.md`); cases 371 to 374 are added by the chart review of 2026-12-10 (a candlestick unit title, rounded Pareto names, and the zero line of a waterfall and of a line); cases 375 to 377 belong to part B of the review (an error interval on a grouped bar, a one-slice donut, a one-group sunburst); cases 378 to 383 belong to part C (a violin group of one value, packings of a zero weight, a heatmap and a calendar that fail with a message, a word cloud with omitted words); cases 384 to 386 are gauge bands (`rendering-chart-pie.md`, section 6). Cases 387 to 398 are extruded charts (`rendering-chart-extruded.md`): bars with a default, a declared and a per-bar depth, negative and grouped bars, areas, a pie, a donut, a treemap, a depth of 0 and a depth that is not allowed. Cases 399 to 438 are matrices (`rendering-matrices.md`): RACI, CRUD, relationships, the heatmap with its scales, the strategy matrices and the story map. Cases 439 to 464 are timelines (`rendering-timelines.md`): bars, milestones, time zones, the fiscal and business calendars, dependencies and errors. Cases 465 to 499 are maps (`rendering-maps.md`): outlines in each projection, the graticule, the antimeridian and the horizon, plans in plain coordinates, choropleths, symbols and the errors. Cases 500 to 529 are panels and canvases (`rendering-panels.md`): the grid, the six canvases, the pyramid, the Venn diagram, the journey map, a composed panel and the errors. Cases 530 to 558 are the grid settings (`rendering-grid.md`): fixed, auto and fill columns, widths and maximums, wrapping, rows, padding, headers, fonts, alignment, stripes, borders, overrides and errors, and the five-forces canvas. Cases 559 to 584 put record tables and matrices on the grid (`rendering-grid.md`, sections 10 to 12): auto, fixed and filling columns, header and stripes, alignment, merged cells, the old column settings, overrides and errors. Cases 585 to 597 put the label column of a timeline on the grid (`rendering-grid.md`, section 13): wrapping, stripes, a header, fixed and capped widths, alignment, overrides and errors; the other timeline cases moved with the new layout of the label column. Cases 598 to 613 are the gantt chart (`rendering-grid.md`, section 14): the tree and its columns, collapsing, the shape and colour of the bars, weighted progress, milestones, a dependency to a hidden task, and the errors. Cases 614 to 624 are the gantt axis and routes: the weekly scale and its first day, its fallbacks, today, and elbow dependencies. Cases 625 to 630 are dark themes on drawn surfaces (`vision-aids.md`): a matrix, a table, a grid of panels and a canvas under a dark theme, a matrix under the high-contrast dark theme, and a pale colour the file chose. Cases 631 to 638 are Kanban boards (`rendering-kanban.md`): three columns, a column over its limit and one at its limit, blocked cards, a card in no column, a done column with a long title, empty columns and a note. Cases 639 to 649 are flow metrics (`rendering-flow-metrics.md`): a board of items in every status, no item finished, the oldest item, waiting items, a same-day item, a window start, an item after the cutoff, an item with an error in its dates, no cutoff, a long span and the night theme. Cases 650 to 663 are resource load (`rendering-resource-load.md`): a team over five weeks, a load at capacity and one over it, assignments stacked in lanes, an assignment clipped to the range and one outside it, an error in the dates, day, week and month buckets, an assignment under no resource, a resource with no capacity, no range, a note and the night theme. Cases 664 to 676 are dataset lineage (`rendering-lineage.md`): a chain with version and owner, a diamond, the observed, declared and inferred lines, a link with a transform, day and source, a link with only a source and day, the connector title as caption, a link with no confidence, a cycle, a day that is not real, a dataset with no links and the night theme. Cases 677 to 692 are incident timelines (`rendering-incident.md`): a small complete incident, an open one, each kind and each state, a rejected hypothesis, two entries at the same time, a runbook line, an entry out of order, a time that cannot be read, long titles, an entry with no kind, times with offsets, no header, no entries, a note and the night theme. Cases 693 to 706 are SIPOC tables (`rendering-sipoc.md`): a full table, a process of two steps and one of nine, an empty column and a column no container names, the start and end captions, links between adjacent columns and a link that is not drawn, two containers for one column, long titles, columns written in another order, an entry in no column, a note and the night theme. Cases 707 to 722 are PDCA cycles (`rendering-pdca.md`): a complete loop, the PDSA variant, a Check entry that meets its target and one that does not, a target to stay under, a target or an observed value alone, an observed value that is not a number, an empty stage, a container with no stage, two containers for one stage, an entry in no stage, the three decision words and an unknown one, long titles, a note and the night theme. Cases 723 to 737 are DMAIC projects (`rendering-dmaic.md`): a complete project with passed and open gates, a passed gate after an open one, a measure with its baseline, target and unit, a baseline or a target alone, a target that is not a number, an empty phase, a container with no phase, two containers for one phase, a passed gate with nothing to review, the five kinds, an entry in no phase, long titles and gate notes, a note and the night theme. Cases 738 to 753 are eight disciplines reports (`rendering-eight-disciplines.md`): a complete report, the three statuses, the seven kinds, verified and unverified causes with the count, actions with no verified cause, a done fix with no validation, a later discipline done early, a report with no team member, an active discipline with no entries, a container with no discipline, two containers for one discipline, an unknown discipline, an entry in no discipline, long titles, a note and the night theme. Cases 754 to 769 are why-trees (`rendering-five-whys.md`): a single chain, competing explanations, the three statuses, evidence and action nodes with notes and owners, a chain of seven levels, a supported why with no evidence, an action under an unsupported why, two problems, a loop, a node with two parents, a node with no parent, no problem, a status on evidence, long titles, a note and the night theme. Each diagram
family chapter adds its own cases.

## How to use it

1. **Measure.** For each entry of `widths.json`, measure the string at its size and weight in your own program, with the font
   files the standard names (`project/ddn/assets/fonts`, automatic optical size). Your width should equal the one in the file
   to within 0.01. This is the proof of section 4.1 of the foundations chapter.
2. **Draw.** For each case, read the DDN file, lay out the view and draw it, but take every text width from `widths.json` (the
   key is the font key, the size, the weight and the text), so that a different font engine cannot change the layout.
3. **Compare.** Write your scene as the same JSON (an ordered list of items, each with `target`, `layer`, `bounds`, `transform`,
   an optional `clip` and its `primitives`) and compare it with the case's scene: the same items in the same order, the same
   primitive kinds and paints, and every number equal to three decimal places. In a path's `d` only the numbers are compared;
   the letters must be the same.

A program that passes step 1 and every case of step 3 draws the graphic the reference draws for these cases.

## What a scene is

The scene of a case is the list of items of its view in drawing order (`rendering-foundations.md`, section 2). An item is one
element, relation, group frame or the view's own frame. `target` is the identifier of the DDN record it draws (the view frame has
none). Numbers are rounded to three decimal places. The scene carries no accessibility text and no hit regions.

## About the widths

The widths are from `canvas.measureText` in Chromium with text hinting **off** (`--font-render-hinting=none`), because with
hinting on, Chromium rounds every width to a whole pixel (`Alpha` at 16 px, weight 600 is 45, but the font gives 44.492). The
specification states the unrounded sum of the glyph advances. A viewer that measures in a browser with hinting on therefore
lays out slightly differently from this set; see the open points of the foundations chapter.

## Regenerating

```text
node tooling/website/build-conformance.mjs            write the DDN files and scenes (offline, from widths.json)
node tooling/website/build-conformance.mjs --check    fail if any file is out of date (part of the test suite)
node tooling/website/build-conformance.mjs --measure  measure the widths again (needs the browser tooling), then write
```

The cases are described in `tooling/website/conformance-cases.mjs`. Do not edit the generated files.

## Not covered yet

Charts, matrices, timelines, maps, the profile views with regions and their own layouts, the
visual look settings (hand-drawn, high contrast), and the export formats. The cases for them come with their chapters.
