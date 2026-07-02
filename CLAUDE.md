# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

An AI-assisted **local-government news service for the Kansas City metro**. Public
meeting agendas/minutes from KC-area jurisdictions are crawled, AI-summarized,
scored for priority, and delivered to journalists and citizens. It is a rebuild of
the 2021 "Local Govt Reporter" site (KC Digital Drive / Code for KC / Beacon), driven
by the reviewer feedback captured in `_docs/`.

Three delivery surfaces are planned (see `_docs/background.md`):

1. **Daily/weekly briefing** — top 5–10 prioritized items, each with a source link
   (email + web).
2. **Urgent alerts** — only high-risk-tagged items (public health, disaster, large
   budget); threshold kept deliberately high to avoid alert fatigue.
3. **Topic map** — a jurisdiction × topic dashboard ("what's being discussed near me").

Platform decision: **responsive web + email first, app later.** Responsiveness was a
specific 2021 complaint and must be fixed in the rebuild.

### Design constraints that shape the work

- **Every AI summary must link to its source document.** Government info is high-cost
  when wrong; the plan mandates source links + a review pass against hallucination.
- **Priority scoring must be transparent and user-adjustable.** Factors (impact reach,
  budget size, topic risk, imminence, reversibility) are scored 0–5 and weighted; users
  tune weights via sliders. Start **rule-based** (keywords + committee type); treat AI
  scoring as secondary until validated. See `_docs/plan.md`.
- **Start with 5–10 pilot jurisdictions, not all ~119.** Selection balances data
  accessibility, demand (e.g. KCMO, Overland Park), format diversity, and legal
  differences (Missouri Sunshine Law vs. Kansas open-records law — include at least one
  jurisdiction from each state). Site format per jurisdiction is unverified — a scoping
  pass on candidate sites is required before crawler work.
- **2021 reviewer feedback** (`_docs/Local Govt Reporter Site Review Feedback 8_3_21.pdf`)
  is a concrete requirements source: group meetings by committee/council, show meeting
  purpose, link each meeting to its agenda, sort dates ascending, per-jurisdiction pages
  with a back button, contact/mailto links.

## Current state

Greenfield. **No application source code, no package manifest, and no committed web/
backend stack yet.** `_docs/` holds planning only (mostly Korean); `_scripts/` holds
Claude Code provider-switching helpers (Anthropic API / Vertex / local Ollama), _not_
app code. Node is pinned to **v24.3.0** (`.nvmrc`). When you scaffold the app, follow
the stack the `.claude/rules/` files prescribe (below) rather than inventing one.

## The rule system (read before coding)

Project conventions are **authoritative and override defaults**. They live in:

- `.claude/CLAUDE.md` — core engineering principles: correctness-first, KISS/YAGNI, SRP,
  functional core / imperative shell, strict layering (UI → Service → Domain → Infra, no
  reverse deps), <300-line modules, atomic commits, naming conventions.
- `.claude/rules/python.md` — Python stack: **uv** + `.venv` + `pyproject.toml` (never
  `pip`/`conda`/`requirements.txt`), `pytest`, raw SQL for queries (SQLAlchemy core, not
  ORM), controllers/services/repositories, `configs/` + `.env`, LangGraph for agents.
- `.claude/rules/nexjts.md` — Next.js stack (if used): App Router 16+, TypeScript strict,
  Tailwind v4 + Radix, Jotai, React Query, `next-intl`, Turborepo, `@/*` import alias,
  Server Components by default.
- `.claude/rules/docs.md` — documentation lifecycle (see below). **Contains a READ GUARD.**
- `.claude/rules/typescript.md`, `rust.md`, `BASE.md` — TS import style, Rust toolchain
  (rustup/stable), and the architect→pm→developer working cycle.

## Documentation lifecycle (enforced)

Exactly **three living root docs** — do not create per-feature variants; fold work in:

- `00.plan.md` — product intent, roadmap, architecture decisions.
- `00.tasks.md` — atomic task breakdown per phase.
- `01.status.md` — sequential progress log; one terse line per update, newest at bottom,
  append-only. Format: `<date> <area>: <what changed> (<ref>)`.

(These three do not exist yet — create them when execution starts, each with the
"completed items live in `_docs/archive/`" banner from `.claude/rules/docs.md`.)

**READ GUARD:** treat `_docs/archive/*` as cold storage — **do not read it by default.**
Open an archive file only when the user asks about history, or when a living-doc stub is
genuinely insufficient for the current task.

Completed phases are **moved** (never deleted) from the living docs into `_docs/archive/`,
leaving a one-line stub + link. Archiving is a move (soft-delete safety). Per the repo
"rm -rf" rule, to remove anything, first rename it with an `x_` prefix so a human deletes
it manually.

## Working cycle (`.claude/rules/BASE.md`)

Use `system-architect` to analyze/design and split tasks → `product-manager` to dispatch
and keep the three docs updated → `developer` to implement → `architect`/`ml-engineer` to
validate against latest conventions. Repeat until done. Agents: `developer`, `ml-engineer`,
`mock-producer`, `product-manager`, `system-architect`, `test-engineer` (`.claude/agents/`).
Per rule §18/§19: one small task at a time, simplest working version first, verify before
moving on; run tests and update docs surgically at the end.

## Commands

No build/test/lint commands exist yet — there is no package manifest. When scaffolding:

- **Python** (`.claude/rules/python.md`): `uv venv --python 3.13`, `uv add <pkg>`,
  `uv run pytest`, `uv run <script>`. Tests mirror `src/` under `tests/`.
- **Node**: `nvm use` (pins v24.3.0) before installing.

## Answer

- Answer in Korean
