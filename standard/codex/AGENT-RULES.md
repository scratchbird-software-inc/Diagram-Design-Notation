# Agent workflow (`agent.flow@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `agent.flow@1` draws workflows of AI agents:
a start, agents, the tools, models and memory they call, human checkpoints, decisions, an end, and
hand-offs between agents. It is a drawn workflow only: nothing runs.

## Elements

| Role | Drawn as |
|---|---|
| `agent.start`, `agent.end` | Pills where the workflow begins and finishes |
| `agent.agent` | A rounded box: an AI agent carrying out a step |
| `agent.human` | A person: someone who reviews, approves or supplies input |
| `flow.decision` | A diamond: the workflow branches |
| `agent.tool` | A component box: a tool or function an agent calls |
| `agent.model` | A hexagon: a language or other model an agent calls |
| `agent.memory` | A cylinder: shared memory or a store |
| `note` | A note beside the workflow |

## Connectors

| Role | From → to | Drawn as |
|---|---|---|
| `agent.flow` | a step → the next step (start, agent, human, decision, end) | solid arrow |
| `agent.call` | an agent → the tool, model or memory it calls | dashed, arrowheads at both ends (call and result) |
| `agent.handoff` | an agent → another agent | bold arrow |

The `agent.*` roles are namespaced like other method roles (`bpmn.*`, `c4.*`) and are also known to
`sbn@1`, so they may be declared at file level.

## Placement

Steps are placed in columns by the longest path along flows and hand-offs, each on its first
predecessor's row when that place is free, so the main path is a straight line. A tool, model or
memory sits directly below the agent that first calls it. Arrows run through the gaps between
columns, each in its own lane; a flow that skips columns runs straight when its row is clear and
otherwise over a channel above the steps; captions avoid elements and other arrows.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-AGENT-START` | error | more than one start |
| `SBN-AGENT-END` | warning | no end reachable from the start along flows and hand-offs |
| `SBN-AGENT-DECISION` | warning | a decision with fewer than two outgoing flows |

Calls and hand-offs follow the endpoint rules above (anything else is an error). Starts and ends are
events, so a complete model states `content form "definition"`, as in the example.

## Not included

Running agents or tools, prompts and model parameters, cost and timing.

Gallery example: `website/examples/basics/124-agent-flow.sbnd`.
