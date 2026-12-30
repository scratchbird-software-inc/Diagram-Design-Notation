# Conditional publication (`doc.publish@1`)

Catalogue entry C129, "Conditional publication" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contracts are VW13 and VW21, the ones the entry lists. Use: "Conditional publication to explicit output profile". Included: "Conditional publication by named audience/variant rules, explicit inclusion and reference-resolution policy". Excluded: "Hidden loss of required content or inferring audience from sensitive data".
`doc.publish@1` draws **a plan for publishing one set of topics to several outputs**: **a matrix of the topics by output profile** that says *in* or *out* for each pair **with the words of the one rule that decided it**, **a table of the profiles**, and for each profile **its resolved topics, the required topics it would lose and the references it would leave unresolved**. It records **what the author wrote** and applies **one plain rule**. It is **not a publishing tool**: nothing is built, published, sent, graded or certified, a reference is drawn as authored text and is never opened, and no audience is ever inferred. A file that can be edited is a plan, not proof of what was published.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the matrix, the table of the profiles, the sections and anything not drawn |
| `container` with `kind` `profile` | An **output profile**: a column of the matrix, a row of the table of the profiles and a block |
| `object` with `kind` `topic` | A **topic**: a row of the matrix |
| connector `assoc` with `kind` `ref`, **from a topic to another topic** | A **reference**: one topic refers to another, with an optional link text |
| `note` | A note of the drawing. It stands to the right |

**Nothing is written inside a profile or a topic.** A topic is **not** written inside the profile that publishes it: a profile **chooses** topics by the rule below, so the same topic can be in several profiles. A profile has a title (the name of the output as the author words it, for example "Printed manual") and these parts, all written on the profile itself (`metadata.x_publish`):

| Part (profile) | Meaning |
|---|---|
| `kind` | `profile` (optional) |
| `audiences` | the audience words the profile serves: text, **words separated by semicolons** (`customers; installers`), at least one |
| `variants` | the variant words the profile serves (`web; print`): text, optional |
| `policy` | the **reference policy**, one of the two words `fail` and `omit` |
| `note` | a note about the profile: text, listed in the notes |

A topic has a title and these optional parts:

| Part (topic) | Meaning |
|---|---|
| `kind` | `topic` (optional) |
| `required` | `yes` or `no`; absent means `no` |
| `for` | the audience words the topic is for, separated by semicolons; **empty or absent means all audiences** |
| `variant` | the variant words the topic is for, separated by semicolons; **empty or absent means all variants** |
| `note` | a note about the topic: text |

A reference has the optional parts `kind` (`ref`) and `note` (the **link text**, drawn as written: it is never looked up). **There are no view options in version 1.**
**Words are matched ignoring capital letters and extra spaces** (each run of white space is one space). A word is drawn **as first written**. An audience is **only a word the author wrote**: the type never reads a person, a record or any personal field to find one.

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| In or out | A topic is **in** a profile when **(its `for` list is empty OR shares at least one word with the profile's `audiences`) AND (its `variant` list is empty OR shares at least one word with the profile's `variants`)**; otherwise it is **out** |
| The words of a cell | **in**: the matched audience words, in the order the topic wrote them (`audience staff, guests`), or `all audiences` when the topic's list is empty; then the same for the variant (`variant web` or `all variants`). **out**: `no audience match`, `no variant match` or both (the one or two that failed); a **required** topic that is out adds `required topic lost` |
| Topics in, required lost, unresolved | for each profile: the number of topics that are in it (`3 of 4`), the number of required topics that are out of it, and the number of unresolved references |
| Unresolved reference | in a profile, a counted reference whose **source is in** the profile and whose **target is out** of it. A reference whose source is out is **not part of that profile** and is not examined there |
| t, p, r | the number of topics drawn, of profiles drawn and of counted references (a reference between two topics is counted **once for the pair**) |

At most **6 profiles** and **40 topics** are drawn; a larger plan is an error and the rest is listed, not drawn. **The caption** reads `t topics, p profiles, r references` (`1 topic`, `1 profile`, `1 reference`).
The plan **is not scored**: no profile is better, no topic is more important than another except by the author's own `required`, and nothing is ranked.

**Worked numbers** (case `publish-worked`). Two profiles: Web (audiences `customers`, variants `web`, policy `omit`) and Print (audiences `customers; installers`, variants `print`, policy `fail`). Four topics: Safety notes (required, no lists), Getting started (for `customers`), Video walkthrough (for `customers`, variant `web`), Torque table (for `installers`, variant `print`). Two references: Getting started to Safety notes, Video walkthrough to Getting started.
Safety notes is in both (all audiences, all variants). Getting started is in both (audience customers). Video walkthrough is **in Web** (audience customers; variant web) and **out of Print** (the audience matches, the variant `web` is not `print`: `out: no variant match`). Torque table is **out of Web** (installers is not customers and print is not web: `out: no audience match; no variant match`) and **in Print** (audience installers; variant print). Each profile keeps **3 of 4** topics, loses no required topic and has no unresolved reference (both sources are in, and so are both targets in the profiles that keep the source). The caption is `4 topics, 2 profiles, 2 references`.

## The matrix, the table, the sections

- **Topics by profile**: one row for each topic in the order written; columns `Topic`, `Required` (`required`, `optional`, or `not read: ` and the word), `For` and `Variant` (the words separated by `; `, `all` when empty), then one column for each profile (its title) holding the cell. **Profiles**: one row for each profile in the order written; columns `Profile`, `Audiences` (`not written` when none), `Variants` (`none`), `Policy` (the word, `not written`, or `not read: ` and the word), `Topics in` (`3 of 4`), `Required lost` and `Unresolved references`.
- **How this was computed**: two fixed lines that state the rule and say that nothing is built, published, sent, graded or certified.
- **One block for each profile** (its title as the heading): `Topics (n of t): ` and the titles of the topics that are in, in the order written (`none`); `Required topics lost: ` and their titles (`none`); then `Reference problems: none` or, for each unresolved reference in the order written, `Reference problem: A refers to B, which is out. Policy fail: error.` or `Policy omit: the reference is dropped, a warning.` (`Policy not written: policy not read, a warning.`).
- **References**: `A to B` and `: link text` for each counted reference. **Notes**: `topic: note` for each topic, then `profile: note` for each profile. **Not drawn**: what is written and not counted (a topic with another kind, a profile or topic beyond the limits, a reference that is not counted and why).
- **The picture draws every authored text**; a text with no place elsewhere is in one of these lists.

## The diagnostics

Prefix `DDN-PUBLISH-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges a topic, an audience or an output.

| Code | Error (wrong value, or a loss) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `DDN-PUBLISH-KIND` | a profile with a kind other than `profile`; a topic with a kind other than `topic` (not counted); a reference with a kind other than `ref` (not counted) | | |
| `DDN-PUBLISH-TOPIC` | | | a topic with no title |
| `DDN-PUBLISH-PROFILE` | | | a profile with no title; a profile with no audience |
| `DDN-PUBLISH-REQUIRED` | a `required` that is not `yes` or `no` (the topic is taken as optional) | | |
| `DDN-PUBLISH-POLICY` | a policy that is not `fail` or `omit` | | no policy |
| `DDN-PUBLISH-WORDS` | | an empty word (`a;;b`) or a repeated word (ignoring capital letters) in a list; it is left out | |
| `DDN-PUBLISH-LINK` | a reference that does not go from a topic to another topic; a reference from a topic to itself (not counted) | | |
| `DDN-PUBLISH-LOSS` | **a required topic that a profile would drop**; the message names the topic and the profile | | |
| `DDN-PUBLISH-UNRESOLVED` | an unresolved reference under the policy `fail` | an unresolved reference under `omit` (the message names the dropped reference) or when the policy is not read | |
| `DDN-PUBLISH-DUPLICATE` | | two topics or two profiles with one title; the same reference twice (counted once) | |
| `DDN-PUBLISH-UNUSED` | | an optional topic that is in no profile (when there is a profile) | |
| `DDN-PUBLISH-OUTSIDE` | a topic or a profile written inside a profile; an element written inside a topic | | |
| `DDN-PUBLISH-EMPTY` | | no topic at all; no profile at all; a profile that keeps no topic | |
| `DDN-PUBLISH-LIMIT` | more than 6 profiles; more than 40 topics (the rest is listed, not drawn) | | |

**Nothing is dropped silently**: a required topic that a profile would drop is an error that says what would be lost and where, and an unresolved reference is reported under both policies. There is **no diagnostic** about which audiences or variants exist, how many topics a profile keeps, the words chosen or the people behind an audience.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: building, publishing, sending, grading or certifying any output; checking that a reference points at a real diagram, file or page (a reference is a topic of this plan, drawn as written); conditions other than audience and variant words (dates, product versions, roles); inferring an audience from a person, a customer record, a location or any sensitive or personal data; a policy other than `fail` and `omit`; a score or a ranking of a topic or of a profile; importing topics from another file; merging, deduplicating or diffing outputs.
