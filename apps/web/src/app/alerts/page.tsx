// Purpose: alerts / topic-risk explorer. Server Component fetches recent meetings
// across all risk levels; the client filters by a topic-risk threshold (All /
// >=1..>=4) with live counts, so the reader can see what exists at each level
// rather than a single hardcoded cutoff. Risk >= 4 is the "urgent" band (🚨).
// WHY revalidate=300: the pipeline runs periodically out-of-band; ISR surfaces
// new meetings without a full rebuild.
import type { Metadata } from 'next'
import { getAlertsFeed } from '@/apis/getBriefing'
import { AlertsClient } from '@/components/AlertsClient'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Alerts — KC Local Gov News',
  description:
    'Public meetings ranked by topic-risk — public health, disaster, safety, large budget items.',
}

export default async function AlertsPage() {
  const items = await getAlertsFeed()

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          🚨 Risk Alerts
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          Recent meetings by topic-risk (public health, disaster, safety, emergency
          keywords), highest first. Pick a threshold below — <strong>Risk ≥ 4</strong> is
          the urgent band; the standalone alert only fires at that level to avoid fatigue.
        </p>
      </header>

      <AlertsClient items={items} />
    </main>
  )
}
