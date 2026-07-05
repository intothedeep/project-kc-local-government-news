// Purpose: urgent alerts page — only meetings whose topicRisk >= 4
// (URGENT_TOPIC_RISK_THRESHOLD). Server Component; data from live DB via seam.
// WHY revalidate=300: the pipeline runs periodically out-of-band; ISR surfaces
// new high-risk meetings without a full rebuild.
import type { Metadata } from 'next'
import { getUrgentAlerts } from '@/apis/getBriefing'
import { MeetingCard } from '@/components/MeetingCard'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Urgent Alerts — KC Local Gov News',
  description:
    'High-risk public meetings from KC-metro jurisdictions — public health, disaster, large budget items.',
}

export default async function AlertsPage() {
  const items = await getUrgentAlerts()

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          🚨 Urgent Alerts
        </h1>
        <p className="text-neutral-500 dark:text-neutral-400">
          High-risk meetings — public health, disaster, large budget, emergency decisions.
          Only items whose topic-risk score is 4 or 5 (out of 5) appear here.
          Threshold is deliberately high to avoid alert fatigue.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-neutral-500 dark:text-neutral-400">
            No high-risk meetings in the last 30 days. Check back after the next pipeline run.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-neutral-500 dark:text-neutral-400">
            <strong className="text-neutral-900 dark:text-neutral-100">{items.length}</strong>{' '}
            {items.length === 1 ? 'meeting' : 'meetings'} flagged as high-risk, sorted by topic-risk score.
          </p>
          <ol className="space-y-4" aria-label="Urgent alert meetings">
            {items.map((item) => (
              <li key={item.meetingId}>
                <MeetingCard item={item} showJurisdiction />
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  )
}
