# Skills

How the agents work: one folder for each role or procedure, each with a `SKILL.md`.

| Skill | Who reads it |
|---|---|
| `coordinator` | the project's coordinator: what to work on, in which order, and by whom |
| `portfolio-manager` | the portfolio manager: which projects to invest in, maintain, pause or advance next |
| `classify` | the coordinator, for each bead: how difficult, what it needs at least, whether to split it |
| `diagnose` | the coordinator and the portfolio manager: what is holding an outcome back, and the next useful step |
| `decision-analysis` | both, when uncertainty could change an important choice |
| `allocate-effort` | the portfolio manager, when projects compete for the same capacity |
| `lanes` | the coordinator, to divide work between developers; `lane-audit` checks the result |
| `developer` | a developer, from a bead to a merged branch |
| `reviewer` | the reviewer of one branch |
| `engineering-quality` | the developer and the reviewer: what a good change is, when a test earns its place, how to weigh `fp` |
| `critical-review` | the same two: how to challenge a change and check whether a concern is real |
| `ops` | the agent that does the forge and live checks others can't |
| `inbox` | the coordinator and the portfolio manager: how to ask the operator something |
| `artifacts` | anybody showing a page or pictures to a person |

**This folder stands alone, so that it can become a repository of its own.** Nothing in it names a machine, an address,
a secret, a person or a model provider's key, and nothing links out of it. What differs between installations (which
models there are, where the forge is, how many developers may run) comes from the agent's task, which
the installation's manifests write. CI checks this (`skills/check`).

The skills expect these tools in the agent's box: `bd` (Beads), `mf` (microforge), `git`, `fp` (footprint) and wicket's
own tools. The skills name each other by name, so the harness must load this
folder (pi: `--skill <folder>`). A script or page of a skill is named by its path in that skill's folder.
