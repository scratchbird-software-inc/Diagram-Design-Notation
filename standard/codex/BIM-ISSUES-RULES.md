# BIM issue coordination (`bim.issues@1`)

Catalogue entry C155, "BIM issue coordination" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **BCF issue-package content for topics, comments, referenced components and viewpoints and snapshots; unsupported attachments kept as opaque items with a report**; excluded: **full 3D BIM editing, clash detection or silent loss of unsupported BCF content**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids. No relation role is added: what a topic holds is held by the topic, so that each item can carry its own words and be written in the same compact form as everything else.
`bim.issues@1` draws **an issue record in the form of a BCF issue list**, written in DDN: the **topics**, and for each its **comments**, its **referenced components**, its **viewpoints** and its **attachments**, with a **report of the unsupported content**. It records **what the author wrote** and counts it. It reads **no BCF package and writes none**, reads **no geometry**, finds **no clash**, edits **no model** and has **no built-in status, priority or type word**.

**Where this file is narrower than the wave 11 scope text (the scope text is a proposal; the catalogue wording above is the authority):**
- *Reading and writing BCF 3.0 packages (a zip with XML and snapshots) is not in this version.* The catalogue wording names "exchange"; this version builds the type that draws the record, authored in DDN. The package reader and writer are a separate piece of work with its own limits (a zip reader, an XML reader and a converter change) and are an open item, not dropped silently.
- The scope text gives a component a `name`; here **the name of a component is the title of its element**, as the text of a comment is the title of its element, so that one thing has one place. A viewpoint and an attachment may also have a title, a label for the row.
- The scope text calls the topic's own words "status, priority and type"; here the keys are `status`, `priority`, `topic_type`. Of the topic's fields **the title, the status, the creator and the created time are required** (a missing one is a warning while drafting and an error in a review); `priority`, `topic_type`, `assigned_to` and `due` are optional. The title, creator and created time follow the fields a BCF topic must have; the status is required here because the topics are grouped by it.
- The scope text does not say how a time is written. Here a time is `YYYY-MM-DD`, `YYYY-MM-DDThh:mm` or `YYYY-MM-DDThh:mm:ss`, a **real calendar date** (year 1000 to 9999), **no zone** (a `Z` or an offset is an error): with no zone there is no comparison of two zones to get wrong.
- IFC GUIDs are text. **Only the length (exactly 22 characters) and the BCF alphabet `0-9 A-Z a-z _ $` are checked**; nothing decodes a GUID or looks for the component in a model.
- The "no silent loss" rule is read as: **every piece of text the author wrote is drawn or listed under the picture**, and every attachment marked `supported no` is in the report Unsupported content with its reason. A field written on an item of a kind that does not read it (a `note` on a comment, an `author` on a component) is an error and is listed under the picture with its value, so that it is not lost. A topic over the limit of 40 is not drawn as a card but is listed, and its items stand in the tables like every other (see the limits).

## The elements

| Item | Drawn as |
|---|---|
| `container` (with `kind` `topic`, optional) | A **topic**: a card in the band of its status, with its title, priority, type, assignee, creator, created time, due time, the days from created to due and the counts of what it holds. Topics are numbered T1, T2, ... **in the order written** |
| `object` with `kind` `comment`, written **inside a topic** | A **comment**: a row of the table of comments (its topic, time, author and the text, which is the title) |
| `object` with `kind` `component`, written **inside a topic** | A **referenced component**: a row of the table of components (its topic, the GUID, the name, which is the title, and how many topics name that GUID) |
| `object` with `kind` `viewpoint`, written **inside a topic** | A **viewpoint**: a row of the table of viewpoints (its topic, an optional title, the snapshot file name and an optional note) |
| `object` with `kind` `attachment`, written **inside a topic** | An **attachment**: a row of the table of attachments (its topic, an optional title, the file, whether it is supported, yes or no, and a reason); one marked `no` is also in the report Unsupported content |
| `note` | A note of the drawing. It stands to the right |

No role was added. A topic inside a topic, an object inside an object, and any object outside every topic are errors.

## Settings

There are no view options.
On a topic (`metadata.x_bcf`): `kind` (`topic`, optional), `status`, `priority`, `topic_type`, `assigned_to` (the author's words, text), `creator` (text), `created` and `due` (times as above; `due` optional).
On a comment: `kind` (`comment`), the **title** (the text), `author` (text) and `at` (a time).
On a component: `kind` (`component`), the **title** (the name) and `ifc_guid` (22 characters from the BCF alphabet).
On a viewpoint: `kind` (`viewpoint`), `snapshot` (a file name as text; the file is not read), an optional title and an optional `note`.
On an attachment: `kind` (`attachment`), `file` (a file name as text; the file is not read), `supported` (one of the fixed words `yes` and `no`, lower case) and `reason` (text; required when `supported` is `no`), with an optional title.

## The derived values (the only ones)

**The counts.** Topics, comments, components, viewpoints and attachments drawn (the caption reads `t topics, c comments, k components, v viewpoints, a attachments`, with `1 topic`, `1 comment`, `1 component`, `1 viewpoint`, `1 attachment`), and the same four counts for each topic (a line on its card).
**The groups.** Topics whose status words are the same ignoring capital letters and extra white space form one band, named by the **first spelling written**; bands stand in the **order in which their statuses first appear**, and the topics with no status stand **last**, in the band `No status written`. The heading of a band reads `status: n topics`. No status word has a meaning here: nothing is called open, late or resolved.
**The order of the comments.** The comments of a topic stand in the order of their time, earliest first (a date alone is the start of that day); two comments with the same time keep the order written; a comment whose time is missing or does not read stands after all the others, in the order written. Topics stay in the order written.
**The days.** For a topic, the number of days from the date of `created` to the date of `due` (`Created to due: 14 days`): the date parts only, the time of day is not used. It may be zero or **negative**; it is a plain number and is **never judged** (a due before the created time is not a diagnostic). It is `not computed` when either time is missing or does not read.
**In topics.** For a component, the number of drawn topics that name the same GUID (compared exactly as written, capital letters count). `-` when no GUID is written.
There is **no total of the days, no average, no ranking and no ordering of topics**.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-BCF-KIND` | error | a topic `kind` other than `topic`; an element inside a topic with a kind that is not `comment`, `component`, `viewpoint` or `attachment` (not read, listed under the picture) |
| `DDN-BCF-KIND` | draft warning, review error | an element inside a topic with no kind (not read, listed) |
| `DDN-BCF-KIND` | error | a field that belongs to another kind of item: `author` or `at` on anything but a comment, `ifc_guid` on anything but a component, `snapshot` or `note` on anything but a viewpoint, `file`, `supported` or `reason` on anything but an attachment (the field is not read; it is listed under the picture with its value) |
| `DDN-BCF-TOPIC` | draft warning, review error | a topic with no title, no `status`, no `creator` or no `created` |
| `DDN-BCF-TIME` | error | a `created`, `due` or `at` that does not read as a time; the text is drawn as written |
| `DDN-BCF-COMMENT` | draft warning, review error | a comment with no text (title), no `author` or no `at` |
| `DDN-BCF-COMPONENT` | draft warning, review error | a component with no name (title) or no `ifc_guid` |
| `DDN-BCF-COMPONENT` | error | an `ifc_guid` that is not exactly 22 characters from the BCF alphabet |
| `DDN-BCF-VIEWPOINT` | draft warning, review error | a viewpoint with no `snapshot` |
| `DDN-BCF-VIEWPOINT` | warning | a `snapshot` that does not end in `.png`, `.jpg` or `.jpeg` (capital letters allowed): BCF snapshots are PNG or JPEG files; it is drawn as written |
| `DDN-BCF-ATTACHMENT` | draft warning, review error | an attachment with no `file`, no `supported`, or `supported` `no` with no `reason` |
| `DDN-BCF-ATTACHMENT` | error | a `supported` word that is not `yes` or `no` (drawn as written followed by ` (not read)`; not in the report) |
| `DDN-BCF-DUPLICATE` | warning | two topics with the same title ignoring capital letters (both drawn); the same GUID written twice in one topic (both drawn) |
| `DDN-BCF-OUTSIDE` | error | a topic inside a topic (it is read as a topic of its own, after the outer one); an object inside an object; any object outside every topic (not read, listed) |
| `DDN-BCF-LIMIT` | warning | more than 40 topics (the others are not drawn as cards, and are listed); more than 200 rows in one of the four tables (the others are listed) |
| `DDN-BCF-EMPTY` | warning | no topic |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about a due before the created time, a comment before its topic was created, a status, a priority or the number of anything.

## The limits

At most **40 topics** are drawn as cards; each of the others (from the 41st in the order written) is a line under the picture. **Their items are not affected**: the comments, components, viewpoints and attachments of every topic stand in the four tables and in the report Unsupported content, and the caption and the counts **In topics** count every topic. At most **200 rows** are drawn in each of the four tables; every row over the limit is a line under the picture with its parts (so no text is lost). The caption counts every item of every topic, including the rows over the limit.

## Not in version 1

Reading or writing a BCF package (zip, XML, snapshots as images), an image of a snapshot, any geometry or camera, clash detection, a model, a workflow or a status vocabulary (every status, priority and type is the author's word), a time zone, replies as a tree, labels, a due date that moves a topic, comparison of two records, and links to other records.

The picture and its arithmetic are in `standard/presentation/rendering-bim-issues.md`.
