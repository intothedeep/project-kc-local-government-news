// Purpose: daily briefing page — all scored meetings sorted by priority DESC.
// Server Component: data fetched at build/request time from the swappable seam.
// Client state (jurisdiction filter) delegated to BriefingClient.
import type { Metadata } from 'next'
import { getBriefing, getJurisdictions } from '@/apis/getBriefing'
import { BriefingClient } from '@/components/BriefingClient'

// Re-fetch from the live DB periodically so new summaries/scores appear without
// a rebuild (the pipeline persists out-of-band).
export const revalidate = 300

export const metadata: Metadata = {
  title: 'Briefing — KC Local Gov News',
  description:
    'Priority-ranked AI summaries of public meetings from Kansas City metro jurisdictions.',
}

export default async function BriefingPage() {
  const [items, jurisdictions] = await Promise.all([getBriefing(), getJurisdictions()])

  return (
    // max-w-6xl: two-pane split needs more horizontal room than the single-column 3xl.
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          Meeting Briefing
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          Public meetings from KC-metro jurisdictions, ranked by priority score. Each summary
          links to its source document.
        </p>
      </header>

      <BriefingClient items={items} jurisdictions={jurisdictions} />
    </main>
  )
}
