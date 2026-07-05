# KC Local Government News

An AI-assisted **local-government news service for the Kansas City metro**. Public
meeting agendas and minutes from KC-area jurisdictions are crawled, AI-summarized,
scored for priority, and delivered to journalists and citizens — every summary
linked back to its source document.

It is a rebuild of the 2021 "Local Govt Reporter" site (KC Digital Drive / Code for
KC / Beacon), driven by that project's reviewer feedback.

---

## Why

Public-meeting information across the KC metro is scattered, inconsistently
formatted, and hard to triage — citizens and reporters can't easily see *what
matters right now*. This service fixes that, under three hard principles:

1. **Every AI summary links to its source document.** Government information is
   high-cost when wrong, so summaries carry a source link *and* pass a second-pass
   anti-hallucination review (claims are checked against the original; anything
   unsupported is flagged, never silently approved).
2. **Priority scoring is transparent and user-adjustable.** Scoring starts
   rule-based (keywords + committee type), not black-box AI. Readers tune the factor
   weights with sliders.
3. **Start with 5–10 pilot jurisdictions, not all ~119.** Selection balances data
   accessibility, demand, format diversity, and legal difference (Missouri Sunshine
   Law vs. Kansas open-records law — at least one jurisdiction from each state).

## Where the data comes from

- **Sources:** each jurisdiction's public meeting platform. A scoping pass found the
  KC metro clusters into **~5 vendor platforms**.
- **First adapter:** the **Legistar API** (verified for Kansas City MO, Olathe KS,
  Lee's Summit, Jackson County). The pilot starts with **KCMO (Missouri) + Olathe
  (Kansas)**.
- **Collected:** meeting metadata (committee, title, date, source URL) plus the
  **agenda / minutes documents** themselves (PDF and HTML text extraction).

## How it works

```text
Legistar API ──▶ ingest ──▶ score ──▶ summary ──▶ review ──▶ deliver
 meeting list    map to      rule-based  gemma4:12b   verify vs    web + email
 + doc URLs      Meeting[]    5 factors   source-      source doc   briefing
                 (pure fn)    0–5 weighted linked      APPROVED /   digest
                                          summary      FLAGGED
```

- **Score** — five factors (impact reach, budget size, topic risk, imminence,
  reversibility) each 0–5, combined as a weighted sum. Rule-based and explainable;
  weights are user-tunable.
- **Summarize** — local **`gemma4:12b`** via Ollama by default (escalatable to Claude
  for faithfulness-critical work). The prompt forbids inventing facts.
- **Review** — a second pass checks each summary claim against the source document.
  Fail-safe: on any doubt, parse error, or contradiction → `flagged`.
- **Store** — **Supabase Postgres** with raw SQL and thin repositories.

## Outcomes — three delivery surfaces

1. **Daily / weekly briefing** (web + email) — top 5–10 prioritized items, each with a
   source link. ← **current MVP**
2. **Urgent alerts** — only high-risk items (public health, disaster, large budget),
   threshold kept high to avoid alert fatigue.
3. **Topic map** — a jurisdiction × topic dashboard ("what's being discussed near me").

Platform decision: **responsive web + email first, native app later.**

## Project structure

TypeScript monorepo (Turborepo + pnpm). Dependency direction is one-way:
`apps → packages → libs`. Business logic is pure functions; all I/O lives at the edges.

```text
apps/
  web/        Next.js briefing UI (responsive, priority-weight sliders)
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

## Current status

The **briefing web surface is live end-to-end on real data**: ingest → score →
summarize → anti-hallucination review → **web UI reading live Supabase**. Email
delivery is built but deferred (see roadmap).

- ✅ Ingestion (Legistar: KCMO + Olathe), PDF/HTML extraction
- ✅ Rule-based priority scoring + tunable weight sliders
- ✅ Source-linked summaries (gemma4:12b) + anti-hallucination review pass
- ✅ Responsive briefing web UI + email digest renderer
- ✅ Supabase Postgres live + migrated; **4 Legistar jurisdictions** loaded
  (Kansas City MO, Olathe KS, Lee's Summit MO, Jackson County MO — 3,599 meetings scored)
- ✅ **Web served from live DB** — `/briefing` + per-jurisdiction pages read Supabase
  (approved summaries only; pending/flagged text never surfaces); ISR-revalidated
- ✅ Bounded, idempotent summary+review coverage (`SUMMARY_LIMIT`, skip-existing)
- ✅ `run-all` pipeline orchestrator (`score → summary → review`, one command, idempotent)
- ✅ News-freshness: ingest pulls the recent **publish** window (not the oldest events);
  briefing filters by agenda publish date (Recent / Today / Last 7 days / Upcoming)
- ✅ All three surfaces have a web presence — **①** `/briefing`, **②** `/alerts` (topic-risk
  explorer + 🚨 badge + console alert trigger), **③** `/topics` (jurisdiction × topic grid)
- ✅ Topic filter on the briefing; robustness: one bad document URL/timeout skips that item
  instead of aborting the batch

The web app now shows real KCMO + Olathe meetings, ranked, with approved AI
summaries and source links. Remaining MVP work is the **email digest** leg.

## Roadmap

**To finish the briefing MVP:**

1. ~~Swap the web `getBriefing` seam mock → live Supabase.~~ ✅ done
2. Feed the email digest from live DB top scores (5–10 items, each source-linked). *(deferred)*
3. ~~Bounded, idempotent summary + review coverage.~~ ✅ done
4. Live email send via Resend (behind `EmailPort`; console stays the default). *(deferred)*
5. ~~End-to-end verify the web chain against live DB, zero mock reads.~~ ✅ done

**Improvements / post-MVP backlog:**

- Jurisdiction pages currently show recent bounded meetings; distinguish flagged vs
  pending badges is done, but wire a dedicated "complete history" view if needed.
- Expand to 5–10 jurisdictions — 4 live on Legistar; next need CivicWeb / CivicClerk /
  OnBase adapters (per-vendor scoping + scrape) for the non-Legistar pilot sites.
- Schedule the `run-all` orchestrator (cron/CI); open decision is where it runs
  (local keeps gemma4:12b; a cloud host would escalate the LLM to Claude).
- Pipeline integration tests against a disposable DB (today only pure cores are unit-tested).
- Observability — structured run logs, per-stage counts, failure alerting.
- Retries/backoff for fetch + LLM calls; dead-letter for failed documents.
- Auth + server-side per-user weight profiles (today: browser localStorage only).
- `import 'server-only'` guard on the DB seam (defense-in-depth).
- Surface ② urgent alerts · surface ③ topic map.

## Local development

Prerequisites: [Node](https://nodejs.org) (version pinned in `.nvmrc`),
[pnpm](https://pnpm.io), [Ollama](https://ollama.com) running the `gemma4:12b` model,
and a `DATABASE_URL` in `.env` (see `.env.example`).

```bash
nvm use            # pin Node version
pnpm install       # install workspace dependencies

# Web briefing UI  →  http://localhost:3000
pnpm --filter @kc/web dev

# Database
pnpm --filter @kc/db check      # verify connection / SSL / tables
pnpm --filter @kc/db migrate    # apply schema

# Pipeline — `:dry` prints to console (no DB); the bare command persists to Postgres
pnpm --filter @kc/pipeline ingest:dry   # collect only
pnpm --filter @kc/pipeline score        # ingest + score all jurisdictions → DB
pnpm --filter @kc/pipeline summary      # summaries → DB (gemma4:12b, bounded by SUMMARY_LIMIT)
pnpm --filter @kc/pipeline review       # anti-hallucination review → DB
pnpm --filter @kc/pipeline run-all      # score → summary → review, in order (one command)

# Quality gates
pnpm turbo typecheck lint test build
```

The LLM provider is an adapter selected by env (`LLM_PROVIDER` = `ollama` |
`claude` | `vertex`); the local `gemma4:12b` model is the default.
