# Kano model (`kano.model@1`)

Catalogue entry C068, "Kano model" ("Kano paired functional/dysfunctional responses, an explicitly named classification table and aggregated categories").
`kano.model@1` draws **the record of one Kano survey** as the author wrote it: for each **feature**, the **paired answers** people gave to the functional question ("how do you feel if the feature is present?")
and the dysfunctional question ("how do you feel if it is absent?"); the **classification table** that turns each pair into a category, **written by the author**; and the **number of responses in each category** for each feature.
It records **what the author wrote**. It **never infers a preference from one answer**, **never recommends what to build**, never applies a threshold, a satisfaction coefficient or a strategy label, and **does not define the survey**.
The catalogue entry excludes "inferring customer preference from one answer or shipping an unspecified survey methodology", and so does this profile.

## The elements

| Item | Drawn as |
|---|---|
| The view | The **classification table** (a 5 x 5 grid), a key of the six category colours, one **panel** for each feature, the caption |
| `container` with `kind` `feature` | A **panel**: the feature name, its optional note, a stacked **bar** of the six category counts, the counts as text, the number of responses, the most common category, and the list of the who and note texts. Panels are in the order written |
| `object` with `kind` `response`, written inside a feature | **One response**: it is **not drawn by itself**. It adds one to the number of responses of its feature and one to the category its pair gives. Its who and note texts are drawn in the list under the feature |
| `note` | A note of the drawing. It stands to the right. It is not a feature or a response |

No role was added. `container` already means "a box that holds things" and `object` "a plain box". A response is held by its feature the way every `container` holds what is written inside it. A response written outside every feature, a feature inside a feature and an object inside an object are errors.

## Settings

The view option, written under `projection.options` of the view:

| Option | Meaning |
|---|---|
| `kano_table` | Text. **The author's classification table**: the 25 cells written as `functional/dysfunctional=category`, separated by commas, for example `like/like=questionable, like/expect=attractive, like/neutral=attractive, ...`. There is **no built-in table**: the table the profile draws and uses is the table the author wrote. (The option is called `kano_table` because `scale` belongs to the gantt chart and `columns` is taken by another profile) |

The answer words are **fixed and lowercase**: `like`, `expect`, `neutral`, `tolerate`, `dislike`. The category words are **fixed and lowercase**: `attractive`, `one-dimensional`, `must-be`, `indifferent`, `reverse`, `questionable`. Any other word, including the same word with a capital letter, is an error. The spaces at the ends of a word are ignored.

On a feature (`metadata.x_kano`): `kind` (`feature`, optional) and `note` (text, drawn under the name). The title of the container is the feature name.

On a response (`metadata.x_kano`):

| Field | Meaning |
|---|---|
| `kind` | `response` (optional). Any other word is an error; such an object is not counted and is drawn under the panels as written |
| `functional` | One of the five answer words: the answer to "how do you feel if the feature is present?" |
| `dysfunctional` | One of the five answer words: the answer to "how do you feel if the feature is absent?" |
| `who` | Text as written. Drawn as written. It is **never counted as an identity**: two responses from the same name are two responses |
| `note` | Text, drawn as written |

If the response element has a written title (`element R1 as object : Answer 4`) the title is drawn too; an element with no title shows nothing for it.

## The table text

Split at the commas (empty parts are ignored). Each part is split at its **last** equals sign into a pair and a category; the pair is split at the slash into the functional answer (the row) and the dysfunctional answer (the column). A part that does not read, a word that is not a fixed word, or a **cell written twice with different categories** is an error. Of a cell written twice the **first one written is kept**. A cell written twice with the same category is not an error. A part with an error is not used and is **drawn under the picture as written**. The table is drawn as a 5 x 5 grid, the five answers in the fixed order like, expect, neutral, tolerate, dislike as rows (functional) and as columns (dysfunctional), the category word in each written cell and a **blank** cell for a cell not written.

## The computed values (the only ones)

For each response, its **category**: the category the author's table gives for its pair of answers. Nothing else decides it. A response with no category (a wrong or missing answer word, a pair that is not in the table, or no table at all) is **counted as a response and in no category**, and is drawn as `Not classified, who: functional/dysfunctional`.

For each feature:

| Value | Meaning |
|---|---|
| The six counts | The number of classified responses in each category, in the fixed order attractive, one-dimensional, must-be, indifferent, reverse, questionable |
| `n responses` | The number of responses written in the feature (every response, classified or not; `1 response` for one) |
| `most common: category` | Written **only when exactly one category has the highest count**. `most common: tie` when two or more categories share the highest count. `no responses` for a feature with no response. `most common: none` when it has responses but none is classified |

The caption reads `f features, r responses` (`1 feature`, `1 response`): f counts the features and r the responses written inside features.

There is **no threshold, no satisfaction or dissatisfaction coefficient, no importance, no weighting of respondents, no recommendation and no label such as "must build"**. The most common category is a count, not advice.

## What is drawn

The table and its heading, the key, the panels, and the caption, stacked from the top; notes stand to the right. In a panel: the name (bold, wrapping at spaces) and note on the left; in the middle the bar and, under it, the six counts as text (`attractive 6, one-dimensional 3, ...`, zeros included, so that nothing is hidden); on the right `n responses`, the most common category and, when some response is not classified, `not classified: k`; under them the lines `Not classified, ...` and the list of `title - who: note` for the responses that have any of them.

The **bar** has one segment for each category with at least one response, left to right in the fixed order; a category with no response has no segment. The segment holds its count. **All bars share one scale**: the feature with the most responses has a bar 360 wide, so a count c is c x 360 / (the largest number of responses of a feature) wide. **A segment is never narrower than a minimum**: 24, or the width of its number plus 8 when that is more; a bar of many small categories can therefore be longer than its share, and the bar area grows to hold the longest bar. The colour of a category is a colour of its outline (kept by the night theme) with a pale fill; the number and the words are text, so the colour is never the only carrier of meaning. The exact arithmetic is in [the rendering chapter](../presentation/rendering-kano.md).

Every authored text is drawn. What has no place in the picture is written under the panels: a table part with an error, an object of another kind, a response outside every feature.

## Checks

| Code | Severity | When |
|---|---|---|
| `DDN-KANO-TABLE` | warning while drafting, error in a review | no `kano_table` is written |
| `DDN-KANO-TABLE` | error | a table part that does not read, a word that is not a fixed word, or a cell written twice with different categories |
| `DDN-KANO-ANSWER` | error | a `functional` or `dysfunctional` word that is missing or not one of the five, in a response |
| `DDN-KANO-CELL` | error | a response whose pair of valid answers is not in the author's table (not reported when no table is written, because `DDN-KANO-TABLE` already says so) |
| `DDN-KANO-KIND` | error | a container with a kind other than `feature`, or an object with a kind other than `response` |
| `DDN-KANO-OUTSIDE` | error | a response outside every feature, a feature inside a feature, or an object inside an object |
| `DDN-KANO-DUPLICATE` | warning | two features with the same title, ignoring capital letters |
| `DDN-KANO-EMPTY` | warning | no feature at all, or a feature with no response |

There is **no diagnostic about the number of responses**: a feature with one response and a feature with a thousand are both fine, and the profile says nothing about whether a sample is big enough.

## Not included in this version

Survey design (the questions, the choice of respondents, how the pairs were collected), sample-size guidance, self-stated importance, satisfaction and dissatisfaction coefficients, a built-in classification table (a table is shown in the gallery example only because the author wrote it there), weighting of respondents, inferring a preference from one answer, and recommending what to build.
