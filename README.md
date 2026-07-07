# KC Local Government News

An AI-assisted **local-government news service for the Kansas City metro**. We crawl
public meeting agendas and minutes from KC-area governments, summarize them with AI,
score each one for priority, and deliver the important ones to journalists and citizens
— **every summary linked back to its source document**.

A rebuild of the 2021 "Local Govt Reporter" site (KC Digital Drive / Code for KC /
Beacon), guided by that project's reviewer feedback.

> **This README answers three questions for the team:**
> **1. Where does the data come from? · 2. How do we score each item (and why)? ·
> 3. What comes out the other end?**

---

## 1. Where the data comes from

- **What we collect:** each government's public meeting records — committee, title,
  date, source URL — **plus the agenda / minutes documents themselves** (we extract the
  text from PDF and HTML).
- **How we reach them:** every jurisdiction runs a meeting platform. A scoping pass
  found the KC metro clusters into **~5 vendor platforms**. We built the **Legistar API**
  adapter first because it covers the largest, highest-demand cities.
- **Live today (4 jurisdictions, all Legistar):**

  | Jurisdiction | State | Law |
  |---|---|---|
  | Kansas City | MO | Missouri Sunshine Law |
  | Olathe | KS | Kansas open-records law |
  | Lee's Summit | MO | Missouri Sunshine Law |
  | Jackson County | MO | Missouri Sunshine Law |

  We deliberately include **both states** (different open-records laws) and start with a
  **5–10 pilot**, not all ~119 metro jurisdictions.
- **Freshness:** we pull the recent *publish* window (newest agendas), not a platform's
  oldest archived events — so the briefing is actually "today's news," not decade-old
  meetings.

## 2. How we score each item — and why

Every meeting gets a **priority score** so the team sees *what matters right now*
instead of a flat list. Two rules shape how we score:

- **Transparent, not a black box.** Scoring is **rule-based** — plain keyword + committee
  + date rules, fully deterministic. A journalist can inspect and challenge any score.
  (AI writes the *summary*; it does **not** decide the priority.)
- **User-adjustable.** Each reader tunes the factor weights with sliders; their tuning
  re-ranks the list live and is remembered in the browser.

### The five factors (each scored 0–5)

| Factor | What it measures | How it's scored (rule) | Why it matters |
|---|---|---|---|
| **Topic risk** | Public health, disaster, safety | keywords like *public health, disaster, emergency, police, hazard* → more hits, higher score | High-risk topics deserve the most watchdog attention (also triggers urgent alerts) |
| **Budget size** | How much public money is at stake | *budget, bond, tax, contract, million…* | Money = accountability |
| **Impact reach** | How many people are affected | city-wide signals (*ordinance, rezoning, utility, council*) raise it; narrow items (*proclamation, recognition*) drop to 1 | A rezoning affects a neighborhood; a proclamation affects no one |
| **Reversibility** | How hard the decision is to undo | *bond, sale, demolition, rezoning, permanent* raise it; routine updates drop to 1 | Irreversible decisions can't be fixed after the fact |
| **Imminence** | How soon the meeting is | days until the meeting: ≤3d → 5, ≤7d → 4, ≤14d → 3, ≤30d → 2, past → 0 | You can only act *before* the vote |

### From factors to a single ranking

The five factors are combined as a **weighted sum**. The published default weights
lean toward the highest-stakes signals:

```text
topic risk  × 1.5   ← weighted highest
reversibility × 1.25
impact reach / budget / imminence × 1.0
```

> **Why these two are weighted highest:** irreversible, high-risk decisions are exactly
> the ones a watchdog can least afford to miss. Readers can override every weight.

### Trust: every summary is source-linked and fact-checked

1. **Summarize** — a local AI model (`gemma4:12b`) writes the summary; the prompt forbids
   inventing facts.
2. **Review** — a second pass checks each claim against the original document.
   **Fail-safe:** any doubt, parse error, or contradiction → `flagged`, never shown.
   Only `approved` summaries reach readers.
3. **Source link** — every item links back to its agenda/minutes, so nothing is taken on
   faith.

## 3. What comes out — three delivery surfaces

1. **Daily / weekly briefing** (web + email) — the top prioritized items, each
   source-linked. **← current MVP, live on real data.**
   - The briefing web page shows **two panes side by side**: **"Selected"** (the
     fact-checked items we'll actually deliver) and **"All recent"** (the full pool,
     50 per page) — so the team can see *what got picked vs. everything available*.
2. **Urgent alerts** — only the highest-risk items (topic risk ≥ 4: public health,
   disaster, big budget). Threshold kept high on purpose to avoid alert fatigue.
3. **Topic map** — a jurisdiction × topic dashboard: "what's being discussed near me."

Platform: **responsive web + email first, native app later** (mobile responsiveness was
a specific 2021 complaint).

**Where we are:** ingest → score → summarize → review → **web reading live Supabase** is
working end-to-end. 4 jurisdictions, 3,599 meetings scored. Email delivery is built but
not yet wired to send (see roadmap).

---

## For engineers

### Project structure

TypeScript monorepo (Turborepo + pnpm). One-way dependencies: `apps → packages → libs`.
Business logic is pure functions; all I/O lives at the edges.

```text
apps/
  web/        Next.js briefing UI (responsive, two-pane, priority sliders)
  pipeline/   ingest · score · summary · review worker (tsx)
packages/
  types/      shared domain types (Meeting, Score, Summary, …)
  domain/     pure logic — priority scoring, LlmPort interface (no side effects)
  ingest/     Legistar adapter + PDF/HTML text extraction
  llm/        Ollama adapter (summarize / tag / review prompts)
  db/         Postgres client + SQL migrations + repositories (raw SQL)
  email/      briefing digest renderer + EmailPort
libs/
  config/     .env loading + zod validation (single boundary)
```

The rule-based scorer lives in `packages/domain/src/scoring/rule-based-score.ts` — the
keyword lists are exported so anyone can audit exactly what fires each score.

### Local development

Prerequisites: [Node](https://nodejs.org) (version in `.nvmrc`), [pnpm](https://pnpm.io),
[Ollama](https://ollama.com) running `gemma4:12b`, and a `DATABASE_URL` in `.env`
(see `.env.example`).

```bash
nvm use            # pin Node version
pnpm install       # install workspace dependencies

# Web briefing UI  →  http://localhost:3000
pnpm --filter @kc/web dev

# Database
pnpm --filter @kc/db check      # verify connection / SSL / tables
pnpm --filter @kc/db migrate    # apply schema

# Pipeline — `:dry` prints to console (no DB); the bare command persists to Postgres
pnpm --filter @kc/pipeline score        # ingest + score all jurisdictions → DB
pnpm --filter @kc/pipeline summary      # summaries → DB (gemma4:12b, bounded by SUMMARY_LIMIT)
pnpm --filter @kc/pipeline review       # anti-hallucination review → DB
pnpm --filter @kc/pipeline run-all      # score → summary → review, in order (one command)

# Quality gates
pnpm turbo typecheck lint test build
```

The LLM provider is an adapter selected by env (`LLM_PROVIDER` = `ollama` | `claude` |
`vertex`); local `gemma4:12b` is the default.

### Roadmap (remaining MVP + backlog)

- **Email digest** — feed the digest from live DB and send via Resend (built, deferred).
- **More jurisdictions** — 4 live on Legistar; the non-Legistar pilot sites need
  CivicWeb / CivicClerk / OnBase adapters (per-vendor scoping).
- **Scheduling** — run the `run-all` orchestrator on cron/CI (open decision: local host
  keeps `gemma4:12b`; a cloud host would escalate the LLM to Claude).
- **Hardening** — pipeline integration tests, retries/backoff, structured run logs,
  auth + server-side weight profiles.
