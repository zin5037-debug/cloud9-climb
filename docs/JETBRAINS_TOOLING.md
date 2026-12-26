# Which JetBrains tools did we use, and what did each one do?

> **STATUS: PENDING — complete this during the real build.**
> The hackathon rules require every submission to be built with at least one
> JetBrains tool and the text description to state **what each tool did**.
> Only keep statements below that are backed by a real session in
> `docs/jetbrains-session-log.md` (and by the committed `.junie/` / `.air/` /
> `.idea/` evidence). Never write a tool you did not actually use.

## Required by the rules (as of 2026-12-26)

- “Your project must be built using at least one JetBrains tool: a JetBrains
  IDE (such as IntelliJ IDEA, PyCharm, WebStorm, Rider or DataGrip),
  JetBrains Air (standalone app, IDE plugin, web or CLI) or AI Coding Agent
  Junie.”
- “we encourage committing your .idea, .junie or .air folder as supporting
  evidence.”
- “Note: For Category 3, Rider is highly recommended for game development.”
  — our game is a browser Canvas 2D game with no game engine, so **WebStorm**
  is the primary IDE (Rider is on the table via the All Products Pack but is
  not required; say so honestly in the write-up).

## Planned roles (confirm, then edit to match reality)

| Tool | What it is planned to do | Real evidence to link |
|---|---|---|
| **WebStorm** | Main IDE for the whole project: project config, JS inspections, refactoring, run configurations, debugging, test view | screenshots, `.idea/` (project files, run configs) |
| **JetBrains Air** (in WebStorm) | Orchestrate the coding agents on this task; review diffs alongside the code; run agent sessions in parallel | `.air/`, `docs/jetbrains-session-log.md` entries, Air panel screenshot |
| **AI Coding Agent Junie** (JetBrains AI Ultimate) | Implementation passes: e.g. sky renderer, HUD, storage tests, balance simulator — each session recorded with prompt → diff → review | session log + commit references |
| **JetBrains AI Ultimate code** (hackathon registration) | 2 months of AI credits to run the cloud agents during the build | registration email (keep private) |

## Draft text for the submission form (edit after the build)

> **WebStorm** was our main development environment for the JavaScript/Canvas
> code base: project setup, code inspections and refactors, the run
> configuration that serves the game locally, and the test runner for
> `tests/tests.html`.
>
> **JetBrains Air** in WebStorm was our agent workspace: we ran … (describe
> the real sessions: how many tasks, which agents, what was accepted/rejected).
>
> **Junie** (through JetBrains AI Ultimate) implemented … (list real,
> verifiable tasks, with commit hashes).
>
> We also committed `.idea/`, `.air/` and `.junie/` as supporting evidence of
> the workflow.

## What NOT to write

- Do not claim Rider, Godot/Unity, or any other tool we did not run.
- Do not claim “100 % written by Junie” or any percentage unless it is
  actually measured.
- Do not paste personal account details (emails, license keys, phone numbers).
