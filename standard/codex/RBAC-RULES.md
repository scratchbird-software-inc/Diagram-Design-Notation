# Role-based access record (`rbac.record@1`)

Catalogue entry C158, "Role-based access record". C158 is **new**: it is the next free number after C157 (the catalogue numbers its process entries C001 to C157 in order; nothing was renumbered), and its element and relation sets are those of C119, "Role and responsibility design". `rbac.record@1` draws **one role-based access record**: the **roles** an author lists, **who holds** each role, the **resources**, and the **actions each role is recorded as permitted or denied** on each resource, shown as a role list and a matrix. It records **what the author wrote**. Nothing in SBN evaluates, grants, enforces or tests access, nothing works out effective permissions, and nothing judges whether the arrangement is safe.

## What this version covers, and what it does not

The catalogue entry includes "A record of roles, holders, resources and the actions each role is recorded as permitted or denied; drawn as a role list and a matrix" and excludes "Evaluation, enforcement, effective-permission resolution, policy simulation, conditional rules, federation, trust boundaries, audits of real systems". SBN is a notation, so **this profile writes a record down; it checks and enforces nothing**. All names, texts and words are **text the author writes, drawn as written**; the holders are names as written and are never resolved to real accounts.

**Not in version 1:** effective-permission resolution (an inheritance is drawn as recorded and is never resolved into permissions), policy evaluation or simulation, attribute-based or conditional rules, identity federation, trust boundaries between accounts or tenants, session or time limits, audits of real systems, and any claim of least privilege. There is no risk score and no measure of how powerful a role is.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band, the roles list, the matrix, the list of grants not placed and the caption |
| `object` element (`x_rbac.kind role`) | A **role**: one row of the roles list, in the order written, numbered R1, R2, R3, and one row of the matrix. Its title is the role as written |
| `object` element (`x_rbac.kind resource`) | A **resource**: one column of the matrix, in the order written, numbered S1, S2, S3. Its title is the resource or area as written |
| `object` element (`x_rbac.kind grant`) | A **grant**: its chips are drawn in the cell of its role and resource; its title is a short description as written |
| `object` element with no kind or an unknown kind | Listed under a last heading, **Kind missing or unknown**; not counted |
| `note` | A note of the drawing. It stands to the right. It is not a grant |

No role was added and the profile has no relation.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `rbac_record`, `rbac_scope` and `rbac_note` are prefixed; no existing option has any of the three names.

| Option | Type | Meaning |
|---|---|---|
| `rbac_record` | text | The name of the record as written, for example `Bakery shop systems, roles and access`. Drawn in the header band. Required |
| `rbac_scope` | text | Optional. The system or area covered, as written. Drawn in the band under the word Scope |
| `rbac_note` | text | Optional. A note as written, drawn in the band |

On an element (`metadata.x_rbac`), all optional text: `kind` (`role`, `resource` or `grant`), `id` (as written, on a role or a resource), `holders` (a semicolon list of who holds the role), `inherits` (a semicolon list of role titles the role is recorded as inheriting from), `role` and `resource` (texts matched to titles, on a grant), `actions` (a semicolon list of `read`, `write`, `delete`, `admin`, `approve`, `none`), `effect` (`allow` or `deny`; missing means `allow`) and `note`.

## Lists, matches and the matrix

A list is split at every semicolon; each item is trimmed and empty items are dropped. A grant's `role` text is **matched** to a role, and its `resource` text to a resource, ignoring capital letters and spaces at both ends (inner spaces count); with two equal titles the **first** wins. An `inherits` item is matched to a role in the same way; the Inherits cell draws `inherits:` and the title of the matched role, or the item as written when nothing matches. A grant that matches both a role and a resource is placed in the **cell** of that role (row) and that resource (column). Two grants for the same role and resource stand **in the same cell**, one block under the other in the order written. A grant whose role or resource matches nothing is placed in no cell and is drawn under the heading **Grants not placed** as written text.

A cell draws, for each grant, **one chip for each action** in the order written (one under the other), then the grant's title and note in a smaller line. An allow chip is white with a coloured outline and a coloured dot and holds the action word; a **deny** chip has a **filled square** in place of the dot and the prefix `deny` before the action word, so that it is read without colour and on every theme. The colours are one mid-tone for each word: `read` blue, `write` amber, `delete` red, `admin` violet, `approve` green, `none` grey; an unknown word, or an unknown effect, has a grey chip. The cell is left empty when there is no grant. The inheritance is **never resolved**: a role that inherits from another is not given the other's grants.

## The only derived values

The **matrix placement**, the **numbers** R1 and S1 (the place in the order written, from 1, counting every element of that kind) and the **caption** `r roles, s resources, g grants: a allow, d deny; h holders written`: r, s and g count the elements of each kind, a and d count the grants whose effect is `allow` (or missing) and `deny` (both counts are always written, also when zero), and h is the number of holders items written on all roles (each item counts, also a repeated name). A grant whose effect is neither word is counted in g only. `1 role`, `1 resource`, `1 grant` and `1 holder written` stand for one. Elements with a missing or unknown kind are counted nowhere.

## Diagnostics

| Code | When |
|---|---|
| `SBN-RBAC-RECORD` | No `rbac_record`: a warning while drafting, an error in a review |
| `SBN-RBAC-KIND` | A kind that is not `role`, `resource` or `grant`: an error. A missing kind: a warning while drafting, an error in a review |
| `SBN-RBAC-ACTION` | An action word that is not one of the six (also `Read` with a capital): an error. `none` written with another action, or a grant with no action: a warning |
| `SBN-RBAC-EFFECT` | An effect other than `allow` or `deny`: an error |
| `SBN-RBAC-ROLE` | A grant that names no role, or a role that matches no role element: a warning (never an error, also in a review) |
| `SBN-RBAC-RESOURCE` | A grant that names no resource, or a resource that matches no resource element: a warning |
| `SBN-RBAC-INHERIT` | An `inherits` title that matches no role; a role that inherits from itself; roles that inherit from each other in a cycle (reported once for each cycle, at the first role written): warnings |
| `SBN-RBAC-CONFLICT` | An allow grant and a deny grant for the same role, resource and action ("recorded both allow and deny"; reported once for each role, resource and action): a warning |
| `SBN-RBAC-DUPLICATE` | Two roles, or two resources, with the same title (ignoring capital letters and spaces at both ends): a warning |
| `SBN-RBAC-HOLDERS` | A role with no holders: a warning |
| `SBN-RBAC-EMPTY` | No role: a warning |

A grant with no action at all (a warning under `SBN-RBAC-ACTION`) is an addition of this build to the list of the brief: without it such a grant would have no chip and would say nothing. There is deliberately **no diagnostic about how powerful a role is, how many grants there are or whether the arrangement is safe**.

## Drawn labels

The column headings, the headings (`Scope`, `Roles`, `Recorded grants`, `Grants not placed`, `Kind missing or unknown`), the numbers, `inherits:`, the prefix `deny` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).

Gallery example: `website/examples/basics/201-role-based-access.sbnd`.
