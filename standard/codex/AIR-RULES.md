# AI risk assessment (`air.risk@1`)

Catalogue entry C106, "AI risk assessment". `air.risk@1` draws **one AI risk assessment record**: the AI system and its purpose, its lifecycle stages, the stakeholders, the risks the author identified (each tied to
stakeholders and a lifecycle stage), the evaluations done, the response chosen, and the author's mapping of each risk to framework functions such as the four functions of the NIST AI RMF (Govern, Map, Measure, Manage).
It records **what the author wrote**. It never judges the system safe, fair or legally compliant, never assigns a risk score, never supplies or validates the framework's catalogue, and never says that the list of
risks is complete.

## What this version covers, and what it does not

The catalogue entry says "AI-risk records connecting system purpose, lifecycle, stakeholders, risks, evaluations and responses; NIST AI RMF mappings" and excludes "Automatic legal compliance, fairness
certification or a universal model-risk score". DDN is a notation, so **this profile writes down a record; it does not assess anything**. The system name, the purpose, the stage names, the stakeholders, the
risk statements, the framework mappings (for example `MAP 1.1; MEASURE 2.5`), the evaluations and the actions are **text the author writes, drawn as written**. Nothing is checked against a framework.

**Not in version 1:** any risk scoring or tiering, fairness or bias metrics, legal compliance claims or mapping to a specific law, certification, the NIST AI RMF catalogue itself or its profiles, model cards or
datasheets, monitoring data, and incident handling (the incident profiles cover it).

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band, the strip of stages, the stakeholder chips, the table, the caption |
| `object` element with `x_air.kind stakeholder` | A **stakeholder**: one chip, in the order written |
| `object` element with `x_air.kind risk`, or no kind | A **risk**: one row of the table, numbered in the order written |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a risk |

No role was added: `object` already means "a plain box". The record has no relation: the risk row names its stakeholders by title.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** `air_system`, `air_purpose`, `air_stages` and `air_note` are all prefixed, because `scale` (owned by the
gantt chart) and other plain words are used by other profiles. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `air_system` | text | The name of the AI system as written. Drawn in the header band. Required |
| `air_purpose` | text | The intended purpose as written. Drawn in the header band under the name. Required |
| `air_stages` | text | Optional. The author's ordered lifecycle stage names separated by semicolons, for example `design; data; training; evaluation; deployment; operation`. With it a strip of boxes is drawn and the stage of every risk is checked; without it no strip is drawn and the stage text of a risk is drawn as written without checking (a risk with no stage still has a warning) |
| `air_note` | text | Optional. A note as written. Drawn in the band under the purpose |

On a stakeholder or a risk (`metadata.x_air`), all optional, all text as written: `kind` (`stakeholder` or `risk`; a missing kind is accepted as `risk`, any other word is an error and the element is still drawn as a
risk), and for a stakeholder `interest`; for a risk `stakeholders` (a list of stakeholder titles separated by semicolons), `stage`, `framework`, `evaluation`, `response`, `action`, `status` and `note`. The title of
the element is the stakeholder or the risk statement.

## The lists and the words

`air_stages` and `stakeholders` are split at **every semicolon**, each item trimmed, empty items dropped. A stage matches a name of `air_stages` when the two are equal **ignoring capital letters, spaces at both
ends and repeated spaces**. A stakeholder name matches a stakeholder element when the two are equal **ignoring capital letters and spaces at both ends**. The `response` is one of the fixed lowercase words
`mitigate`, `accept`, `transfer`, `avoid`, `monitor`; the `status` is one of `open`, `in progress`, `done`. These two are compared exactly (after trimming), so another capital letter is another word.

## The record

From top to bottom: the **header band** (the system in bold, the purpose, the note smaller); when `air_stages` is written the **strip of stages** (one box for each name in the order written, left to right,
an arrow between neighbours; it is the same for every risk and is **not** highlighted for a risk); the **stakeholder chips** (title, and the interest in a smaller line); the **table** with the columns **No.**,
**Risk**, **Stakeholders**, **Stage**, **Framework**, **Evaluation**, **Response**, **Action** and **Status**; and the **caption**. The Stakeholders cell lists the names as written in the risk, one to a line. The
Response cell is a **chip** holding the word: white, with an outline and a dot of one colour for each word (a pale fill with light text would vanish on a dark theme). A response that is not one of the five words
is drawn in a grey chip as written. The Status cell shows the status as written (blank when missing). Rows grow to hold every word; nothing is cut.

## The only derived values

The **risk numbers** 1, 2, 3 in the order written, and the **caption** `n risks: m mitigate, a accept, t transfer, v avoid, o monitor; s stakeholders`. A count of zero is left out of the list of responses;
`1 risk` and `1 stakeholder` for one; a risk with a missing or unknown response is in `n` only. There is no score, rank, level, "high/medium/low", percentage, coverage or completeness statement, and no
statement that a list of risks is complete.

## Diagnostics

| Code | When |
|---|---|
| `DDN-AIR-SYSTEM` | No `air_system` or no `air_purpose`: a warning while drafting, an error in a review |
| `DDN-AIR-KIND` | An unknown `x_air.kind`: an error |
| `DDN-AIR-RESPONSE` | An unknown response word: an error. A missing response: a warning while drafting, an error in a review |
| `DDN-AIR-STAKEHOLDER` | A risk that names a stakeholder that no stakeholder element has: an error. A risk with no stakeholders: a warning |
| `DDN-AIR-STAGE` | A risk with no stage: a warning. When `air_stages` is written, a risk stage that is not one of the names is an error. Without `air_stages` a stage that is written is drawn as written and not checked |
| `DDN-AIR-STAGES` | `air_stages` repeats a name: an error |
| `DDN-AIR-EVALUATION` | A risk with the response `accept` or `monitor` and no evaluation ("response chosen without an evaluation"): a warning |
| `DDN-AIR-ACTION` | A risk with the response `mitigate`, `transfer` or `avoid` and no action: a warning |
| `DDN-AIR-STATUS` | A status that is not `open`, `in progress` or `done`: an error. A missing status is allowed |
| `DDN-AIR-DUPLICATE` | Two stakeholders or two risks with the same title (compared ignoring capitals and extra spaces): a warning |
| `DDN-AIR-EMPTY` | No risk: a warning |

There is deliberately **no diagnostic about the number of risks or stakeholders, about coverage of any framework, or about any score**: the author chooses what to write down.
